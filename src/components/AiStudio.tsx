import { useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { specOf } from "../lib/spec"
import { readFileAsDataUrl } from "../lib/project"
import { Node } from "../node"
import type { M3Theme, Page } from "../types"
import AiLiveOverlay from "./AiLiveOverlay"
import { cancelAiLive, useAiLive } from "../lib/ai/useAiLive"
import {
  applyDesign,
  chatOnce,
  designFromImage,
  generateDesign,
  loadAiSettings,
  loadMyModels,
  loadVendorSlots,
  myModelList,
  saveAiSettings,
  saveVendorSlots,
  saveMyModels,
  withMyModel,
  withoutMyModel,
  writeNote,
  writePageDesc,
  type AiSettings,
  type DesignResult,
  type VendorSlot,
  type VendorSlots,
} from "../lib/ai/orchestrator"
import { VENDORS, VENDOR_GROUPS, fetchVendorModels, isVisionModel, vendorOf, type Vendor } from "../lib/ai/vendors"
import AiVendorPicker from "./AiVendorPicker"
import { usePrefsRuntime } from "./use-prefs-runtime"
import { actionFor, comboFromEvent } from "../lib/shortcuts"

/** 厂商覆盖面：让用户看到「27 家」这件事，而不是要展开下拉才发现 */
const VENDOR_TOTAL = VENDORS.length
const VENDOR_BY_GROUP = VENDOR_GROUPS.map((g) => ({ g, n: VENDORS.filter((v) => v.group === g).length }))

interface ChatMsg {
  role: "user" | "assistant"
  content: string
}

const storage = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

/** 预览缩略图固定宽度（px）。真机 412 宽的屏在这里按比例缩到能一眼看完 */
const THUMB_W = 104

/**
 * 生成过程中的**临时预览**：把已完整闭合的屏缩略图并排画出来。
 *
 * 三个刻意的选择：
 * 1. 只渲染 `live.pages`（`partial.ts` 抠出来的完整屏），不渲染 `live.doc` ——
 *    后者含用户原有页面，画出来会让人误以为自己的设计被改了。
 * 2. 读用户的 `m3` / `skin` 渲染，让缩略图与真正落库后的观感一致（否则预览与结果对不上）。
 * 3. `pointer-events:none` —— 这是只读浮层，点不中、也绝不参与拖拽落点判定。
 */
function LivePreview({ pages, m3, skin, pending }: { pages: Page[]; m3: M3Theme; skin: string; pending: string }) {
  if (!pages.length) {
    return (
      <div className="etd-ai-thumb-empty" style={{ fontSize: "var(--fs-11)", opacity: 0.6, padding: "10px 2px" }}>
        {pending}
      </div>
    )
  }
  return (
    <div className="etd-ai-thumbs" data-testid="ai-live-thumbs" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "2px 0 6px", pointerEvents: "none" }}>
      {pages.map((p) => {
        const k = THUMB_W / Math.max(1, p.w)
        return (
          <div key={p.id} className="etd-ai-thumb" data-testid="ai-live-thumb" style={{ flex: "0 0 auto", width: THUMB_W }}>
            <div
              className="etd-ai-thumb-screen"
              style={{
                position: "relative",
                width: p.w,
                height: p.h,
                transform: `scale(${k})`,
                transformOrigin: "0 0",
                overflow: "hidden",
                background: p.bg,
                borderRadius: 8,
              }}
            >
              {p.comps.map((c) => (
                <div key={c.id} style={{ position: "absolute", left: c.x, top: c.y, width: c.w, height: c.h }}>
                  <Node c={c} skin={skin} m3={m3} />
                </div>
              ))}
            </div>
            <div className="etd-ai-thumb-name" style={{ fontSize: "var(--fs-10)", opacity: 0.65, textAlign: "center", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {p.name}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function AiStudio() {
  const { doc, active, updateComp, commit, snapshot, begin } = useStore()
  const { t, locale } = useG11n()
  const toast = useToast()
  const live = useAiLive()
  // 「Ctrl+Enter 发送」的键位同样走注册表（默认 `Ctrl+Enter`，可改绑）
  const { settings: prefs } = usePrefsRuntime()

  const [settings, setSettings] = useState<AiSettings>(() => loadAiSettings(storage()))
  const [vendorId, setVendorId] = useState<string>(() => loadAiSettings(storage()).vendor || "openai")
  const [slots, setSlots] = useState<VendorSlots>(() => loadVendorSlots(storage()))
  const [myModels, setMyModels] = useState<VendorSlots>(() => loadMyModels(storage()))
  const [modelList, setModelList] = useState<string[]>([])
  const [modelLive, setModelLive] = useState(false)
  const [modelHint, setModelHint] = useState("")
  const [loadingModels, setLoadingModels] = useState(false)
  const [tab, setTab] = useState<"generate" | "chat" | "image">("generate")
  const [brief, setBrief] = useState("")
  const [screens, setScreens] = useState(1)
  const [busy, setBusy] = useState<"" | "gen" | "img" | "chat" | "note" | "desc">("")
  const [err, setErr] = useState("")
  const [stream, setStream] = useState("")
  const [result, setResult] = useState<DesignResult | null>(null)
  const [history, setHistory] = useState<ChatMsg[]>([])
  const [input, setInput] = useState("")
  const [image, setImage] = useState<{ dataUrl: string; mime: string; name: string } | null>(null)
  const [showKey, setShowKey] = useState(false)
  /* ── 三段式的第一段：「连接」默认折叠（2026-10）───────────────────────
     改前 29 家厂商的选择器、模型输入、Key、自定义地址、三个开关全部平铺在面板顶部 ——
     "配过一次就再也不用看"的东西占掉了最贵的位置，而下面"描述需求"才是每天要用的。
     判据是**用户当前的进度**：没填 Key 就默认展开（他必须先配），填好了就默认收起。
      收起只是视觉收起，DOM 一直在（用 grid-template-rows 0fr↔1fr 过渡）——
        不能用 display:none：那会让 E2E 与"读取模型"按钮在收起后彻底消失。 */
  const [connOpen, setConnOpen] = useState(!settings.apiKey)
  const [canRollback, setCanRollback] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const beforeRef = useRef<string>("")

  /**
   * 面板被卸载（切 tab / 关面板）时收尾：中止请求 + 丢弃临时副本。
   *
   * live 状态在模块级（面板卸载不丢），但**请求不该在没人看的时候继续跑**，
   * 临时副本也不该在用户看不到的地方留着 —— 统一回到「无 live」。
   *
   * 这里直接用模块函数而不是 `live.cancel`：hook 返回的对象每次渲染都是新的，
   * 拿它当依赖会让这个 cleanup 在每次重渲染后重新武装（React StrictMode 下等于
   * 反复 abort 一次）。模块函数引用恒定，语义也更准确。
   */
  useEffect(() => () => cancelAiLive(), [])

  const c = active.comps.find((x) => x.id === doc.selected)

  const patch = (p: Partial<AiSettings>) => {
    const next = { ...settings, ...p }
    setSettings(next)
    saveAiSettings(storage(), next)
  }

  const vendor = vendorOf(vendorId) || vendorOf("openai")!

  const persistSlot = (id: string, slot: VendorSlot) => {
    setSlots((cur) => {
      const next = { ...cur, [id]: slot }
      saveVendorSlots(storage(), next)
      return next
    })
  }

  const patchVendor = (p: Partial<VendorSlot>) => {
    const slot = { apiKey: settings.apiKey, baseUrl: settings.baseUrl, model: settings.model, ...p }
    patch({ apiKey: slot.apiKey, baseUrl: slot.baseUrl, model: slot.model, provider: vendor.kind, vendor: vendorId })
    persistSlot(vendorId, slot)
  }

  const pickVendor = (v: Vendor) => {
    const prev = vendorId
    const prevSlot = { apiKey: settings.apiKey, baseUrl: settings.baseUrl, model: settings.model }
    if (prev) persistSlot(prev, prevSlot)
    const saved = slots[v.id]
    setVendorId(v.id)
    setModelList([])
    setModelLive(false)
    setModelHint("")
    patch({
      provider: v.kind,
      vendor: v.id,
      apiKey: saved?.apiKey || "",
      baseUrl: saved?.baseUrl ?? (v.id === "custom" ? "" : v.base),
      model: saved?.model || v.def,
    })
  }

  const loadModels = async () => {
    setLoadingModels(true)
    setModelHint("")
    const res = await fetchVendorModels(vendor, settings.apiKey)
    setModelList(res.models)
    setModelLive(res.live)
    if (res.live) {
      setModelHint(t("ai.modelsFetched", { n: res.models.length }))
      if (!res.models.includes(settings.model)) patchVendor({ model: res.models.includes(vendor.def) ? vendor.def : res.models[0] })
    } else {
      setModelHint(t("ai.modelsFallback", { n: res.models.length }))
    }
    setLoadingModels(false)
  }

  const rememberModel = (id: string) => {
    const m = id.trim()
    if (!m) return
    setMyModels((cur) => {
      const next = withMyModel(cur, vendorId, m)
      saveMyModels(storage(), next)
      return next
    })
  }

  const forgetModel = (id: string) => {
    setMyModels((cur) => {
      const next = withoutMyModel(cur, vendorId, id)
      saveMyModels(storage(), next)
      return next
    })
  }

  const modelOptions = useMemo(() => {
    const set = new Set<string>()
    for (const m of modelList) set.add(m)
    for (const m of myModelList(myModels, vendorId)) set.add(m)
    if (!set.size) for (const m of vendor.models) set.add(m)
    return [...set]
  }, [modelList, myModels, vendorId, vendor.models])

  const spec = specOf(c ? c.kind : "box")
  /** 浮层上的「正在创建：xxx」—— 用户在这个阶段唯一想问的是「它到底在给我调什么」 */
  const modelTag = () => (settings.model || vendor.def || vendor.label).trim()
  const runOpts = (signal?: AbortSignal) => ({
    settings,
    doc,
    signal,
    screenW: active.w,
    screenH: active.h,
    locale,
    fetchImpl: fetch,
  })

  const friendly = (e: unknown): string => {
    const x = e as { hint?: { title?: string; detail?: string }; message?: string; name?: string }
    if (x?.name === "AbortError") return t("ai.stop")
    if (x?.hint) return (x.hint.title || "") + "：" + (x.hint.detail || "")
    return x?.message || String(e)
  }

  /** 「停止」= 中止请求 + 丢弃临时副本。用户的 doc 一个字节都不动。 */
  const stop = () => {
    abortRef.current?.abort()
    abortRef.current = null
    live.cancel()
    setBusy("")
  }

  /**
   * 确认落库。这是**唯一**写用户 doc 的路径。
   *
   * `begin()` 不可省（AGENTS.md 硬性不变量 5：批量改文档必须可撤销）——
   * 一次 AI 应用要写进整整几屏，没有撤销点就等于一次 Ctrl+Z 全丢。
   * 顺序也刻意是 `beforeRef` → `begin()` → `commit()`：`beforeRef` 必须在
   * `commit` 之前抓，否则回滚拿到的是新文档。
   */
  const applyResult = (r: DesignResult, mode: "append" | "replace-active") => {
    if (!r.ok) return
    const out = applyDesign(r.design, doc, mode)
    beforeRef.current = JSON.stringify(doc)
    setCanRollback(true)
    begin("ai-apply")
    snapshot("AI 应用前", true)
    commit(out.doc)
    // 确认过了 → 临时副本没用了，收掉 live（否则浮层一直挂在「即将完成」）
    live.clear()
    toast.show(t("app.apply") + " · " + (mode === "append" ? t("ai.applyNew") : t("ai.apply")), "ok")
  }

  /** 「拒绝」= 丢弃临时副本，不写 doc */
  const rejectResult = () => {
    setResult(null)
    setStream("")
    live.cancel()
  }

  const rollback = () => {
    if (!beforeRef.current) return
    try {
      const prev = JSON.parse(beforeRef.current)
      // 回滚本身也是一次文档覆盖：先落撤销点，Ctrl+Z 可以再「重做」这次 AI 应用
      begin("ai-rollback")
      commit(prev)
      toast.show(t("ai.rollback"), "ok")
    } catch {
      void 0
    }
    beforeRef.current = ""
    setCanRollback(false)
  }

  /**
   * 生成流程。四个阶段与 `live.phase` 一一对应：
   *
   *   begin(pendingName=厂商/模型)        → phase "streaming"，浮层亮起
   *   每段 delta → live.push(delta, doc) → phase "streaming"，**按屏**推进预览与进度
   *   流收完 + 校验通过 → settle()        → phase "confirm"，浮层停在「即将完成」等拍板
   *   用户点应用 → applyResult → begin()+commit() → clear()；点取消 → cancel()
   *
   * `doc` 每次都从最新的 store 值传给 `live.push`，因为生成期间用户可能还在改文档；
   * `liveDocFrom()` 只读它、返回新对象，所以这条链路上永远不写用户的 doc。
   */
  const runGenerate = async () => {
    if (!settings.apiKey) {
      setErr(t("ai.noKey"))
      return
    }
    setBusy("gen")
    setErr("")
    setResult(null)
    setStream("")
    const signal = live.begin(modelTag())
    try {
      const r = await generateDesign(brief, {
        ...runOpts(signal),
        screens,
        onDelta: (d, full) => {
          setStream(full)
          live.push(d, doc)
        },
      })
      // 非流式（关掉「流式输出」）时 provider 一次返回，`onDelta` 全程不回调 ——
      // 必须拿完整 raw 补一刀，否则预览永远是空的
      live.flush(r.raw, doc)
      setResult(r)
      if (!r.ok) {
        setErr(r.error || t("app.failed"))
        live.cancel()
      } else if (settings.autoApply) {
        applyResult(r, "append")
      } else {
        // 停在「待确认」：预览还在、取消还在，写不写由用户决定
        live.settle()
      }
    } catch (e) {
      setErr(friendly(e))
      live.cancel()
    } finally {
      setBusy("")
    }
  }

  /** 图生稿与一句话生成同一条链路，所以同样接 live（复用同一套按屏推进） */
  const runImage = async () => {
    if (!image) return
    if (!settings.apiKey) {
      setErr(t("ai.noKey"))
      return
    }
    setBusy("img")
    setErr("")
    setResult(null)
    setStream("")
    const signal = live.begin(modelTag())
    try {
      const r = await designFromImage(image.dataUrl, image.mime, {
        ...runOpts(signal),
        onDelta: (d, full) => {
          setStream(full)
          live.push(d, doc)
        },
      })
      live.flush(r.raw, doc)
      setResult(r)
      if (!r.ok) {
        setErr(r.error || t("app.failed"))
        live.cancel()
      } else if (settings.autoApply) {
        applyResult(r, "append")
      } else {
        live.settle()
      }
    } catch (e) {
      setErr(friendly(e))
      live.cancel()
    } finally {
      setBusy("")
    }
  }

  const runChat = async () => {
    const text = input.trim()
    if (!text) return
    if (!settings.apiKey) {
      setErr(t("ai.noKey"))
      return
    }
    const ac = new AbortController()
    abortRef.current = ac
    setBusy("chat")
    setErr("")
    const nextHistory: ChatMsg[] = [...history, { role: "user", content: text }]
    setHistory(nextHistory)
    setInput("")
    try {
      const r = await chatOnce(history, text, runOpts(ac.signal))
      setHistory([...nextHistory, { role: "assistant", content: r.text || "…" }])
      if (r.design) setResult(r.design)
    } catch (e) {
      setErr(friendly(e))
      setHistory([...nextHistory, { role: "assistant", content: "⚠ " + friendly(e) }])
    } finally {
      setBusy("")
      abortRef.current = null
    }
  }

  /**
   * 「发送」快捷键判定（默认 `Ctrl+Enter`，Cmd 同义，键位可改绑）。
   *
   *  只在这一个 textarea 的 `onKeyDown` 上生效 —— 焦点在输入框时 Canvas / App 的
   *   全局监听会自己 return，所以这里**不能**再加一条「焦点在输入框就不发」的守卫，
   *   否则 Ctrl+Enter 会被自己的守卫挡掉。
   */
  const isSendKey = (e: React.KeyboardEvent) => {
    const combo = comboFromEvent(e.nativeEvent)
    //  逐字段重建而非 `{...e.nativeEvent}` —— 修饰键是原型 getter，展开会丢字段
    const asCtrl = { key: e.key, ctrlKey: true, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: false } as KeyboardEvent
    return actionFor(combo, prefs.keys) === "ai-send" || (e.metaKey && !e.ctrlKey && actionFor(comboFromEvent(asCtrl), prefs.keys) === "ai-send")
  }

  const quickNote = async () => {
    if (!c || !settings.apiKey) {
      setErr(t("ai.noKey"))
      return
    }
    setBusy("note")
    setErr("")
    try {
      const note = await writeNote({ kind: c.kind, label: c.text || spec.label }, runOpts())
      updateComp(c.id, { note }, "ai")
    } catch (e) {
      setErr(friendly(e))
    } finally {
      setBusy("")
    }
  }

  const quickDesc = async () => {
    if (!settings.apiKey) {
      setErr(t("ai.noKey"))
      return
    }
    setBusy("desc")
    setErr("")
    try {
      const text = await writePageDesc({ name: active.name, w: active.w, h: active.h, comps: active.comps.length }, runOpts())
      toast.show(text, "info", 4000)
    } catch (e) {
      setErr(friendly(e))
    } finally {
      setBusy("")
    }
  }

  return (
    <div className="etd-sheet">
      <section className="etd-sec">
        <div className="etd-sec-head">{t("ai.title")}</div>
        {/* 三步上手：第一次用的人一眼知道从哪下手，而不是面对一张空表单。
             2026-10：这里原来挂着 8 条内联样式（`style={{display:"inline-flex",…}}`），
              与 `.etd-ai-step` 这个类名**同时存在** —— 类名是空壳，视觉全在内联里。
              内联样式会绕过令牌与归属守卫（`AGENTS.md` D4），所以视觉全部收回
              `inspector.css` 的 `.etd-ai-step*`，这里只留结构。 */}
        <ol className="etd-ai-steps">
          {[
            { k: "ai.stepPick", done: true },
            { k: "ai.stepKey", done: !!settings.apiKey },
            { k: "ai.stepModels", done: modelList.length > 0 },
          ].map((s, i) => (
            <li key={s.k} className={"etd-ai-step" + (s.done ? " on done" : "")}>
              <b>{i + 1}</b>
              {t(s.k)}
            </li>
          ))}
        </ol>

        <div className={"etd-ai-conn" + (connOpen ? " open" : "")}>
          {/* 折叠时的状态条：厂商 · 模型 · 是否已连接。收起也要能一眼看出"配好了没有"。 */}
          <button className="etd-ai-connhead" aria-expanded={connOpen} onClick={() => setConnOpen((v) => !v)}>
            <span className={"etd-ai-conndot" + (settings.apiKey ? " on" : "")} aria-hidden="true" />
            <b>{vendor.label}</b>
            <span className="etd-ai-connsub">{settings.model || "auto"}</span>
            <span className="etd-ai-connstate">{settings.apiKey ? t("ai.connected") : t("ai.notConnected")}</span>
            <svg className="etd-ai-concaret" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 18l6-6-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="etd-ai-connbody">
            <div className="etd-ai-conninner">
        <div className="etd-ins etd-ai-form">
          <label className="etd-ai-field">
            {t("ai.provider")}
            <div className="etd-ai-vendorline">
              <AiVendorPicker value={vendorId} onChange={pickVendor} />
              <span className="etd-ai-vendorcount" title={t("ai.vendorCount", { n: VENDOR_TOTAL })}>
                {t("ai.vendorCount", { n: VENDOR_TOTAL })}
              </span>
            </div>
            <span className="etd-ai-vendorgroups">
              {VENDOR_BY_GROUP.map(({ g, n }) => (
                <span key={g}>{t("ai.group." + g)} {n}</span>
              ))}
            </span>
          </label>
          <label className="etd-ai-field">
            {t("ai.model")}
            <div className="etd-model-row">
              <input
                list="etd-model-options"
                value={settings.model}
                placeholder="auto"
                onChange={(e) => { patchVendor({ model: e.target.value }); rememberModel(e.target.value) }}
              />
              <button className="etd-ai-fetch" onClick={loadModels} disabled={loadingModels} title={t("ai.fetchModels")}>
                {loadingModels ? "…" : t("ai.fetchModels")}
              </button>
            </div>
            <datalist id="etd-model-options">
              {modelOptions.map((m) => (
                <option key={m} value={m}>{isVisionModel(m) ? "◉ " + m : m}</option>
              ))}
            </datalist>
          </label>
          {modelHint && (
            <div className={"etd-ai-hint" + (modelLive ? " live" : "")}>
              <span className="etd-ai-dot" aria-hidden="true" />
              {modelHint}
            </div>
          )}
          {!!myModelList(myModels, vendorId).length && (
            <div className="etd-my-models">
              <span className="etd-my-models-h">{t("ai.myModels")}</span>
              {myModelList(myModels, vendorId).map((m) => (
                <button key={m} className={"etd-my-model" + (m === settings.model ? " on" : "")} title={m} onClick={() => patchVendor({ model: m })}>
                  <span>{m}</span>
                  <b onClick={(e) => { e.stopPropagation(); forgetModel(m) }}>×</b>
                </button>
              ))}
            </div>
          )}
          <label className="etd-ai-field">
            {t("ai.key")}
            <div className="etd-model-row">
              <input type={showKey ? "text" : "password"} value={settings.apiKey} onChange={(e) => patchVendor({ apiKey: e.target.value })} />
              <button className="etd-ai-eye" onClick={() => setShowKey((v) => !v)} title={showKey ? t("ai.hideKey") : t("ai.showKey")} aria-label={showKey ? t("ai.hideKey") : t("ai.showKey")}>
                {/* 图标用线描 SVG，不用 emoji（AGENTS.md 图标纪律：emoji 的字重 / 大小 /
                    颜色不受控，也超出「唯一批准的彩色例外 = AI 厂商 logo」）。 */}
                {showKey ? (
                  <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <path d="M6.61 6.61A18.15 18.15 0 0 0 2 12s3 8 10 8a9.74 9.74 0 0 0 5.39-1.61" />
                    <path d="m2 2 20 20" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>
          <label className="etd-ai-field">
            {t("ai.base")}
            <input value={settings.baseUrl} placeholder={t("ai.baseHint")} onChange={(e) => patchVendor({ baseUrl: e.target.value })} />
          </label>
          {/* 三个开关统一到 `.etd-ai-toggles` / `.etd-ai-toggle`：等宽列 + 统一行高。 */}
          <div className="etd-ai-toggles">
            <label className="etd-ai-toggle">
              <input type="checkbox" checked={settings.stream} onChange={(e) => patch({ stream: e.target.checked })} />
              {t("ai.stream")}
            </label>
            <label className="etd-ai-toggle">
              <input type="checkbox" checked={settings.designSystem} onChange={(e) => patch({ designSystem: e.target.checked })} />
              {t("ai.designSystem")}
            </label>
            <label className="etd-ai-toggle">
              <input type="checkbox" checked={settings.autoApply} onChange={(e) => patch({ autoApply: e.target.checked })} />
              {t("ai.autoApply")}
            </label>
          </div>
          {/* `ai.keyHint` 的文案已并入 `ai.subtitle`（事实）与 `ai.nextKey`（动作），不再显示。
              词典键保留 —— 「键不再被引用」是允许的；真要删词条，必须四语一起删。 */}
          {/* 没填 Key 时给明确的下一步，而不是让人对着空表单猜 */}
          {!settings.apiKey && (
            <div className="etd-ai-next">
              {t("ai.nextKey", { v: vendor.label })}
            </div>
          )}
          {err && <div className="etd-ai-err">{err}</div>}
        </div>
            </div>
          </div>
        </div>
      </section>

      {/*
        生成过程浮层。放在 tab 区**外面** —— 生成中用户切到「对话」「图生稿」也不该
        让进度条消失（provider 的请求还在跑，状态还是活的）。
        `live.live.active` 是唯一的开关：cancel / clear 之后它自己消失。
      */}
      {live.live.active && (
        <section className="etd-sec etd-sec-live" data-testid="ai-live-block">
          <AiLiveOverlay
            live={live.live}
            t={t}
            raw={live.raw}
            rawOpen={live.rawOpen}
            onToggleRaw={live.toggleRaw}
            onCancel={stop}
          />
          <LivePreview
            pages={live.pages}
            m3={doc.m3}
            skin={doc.theme}
            pending={t("ai.live.creating", { name: live.live.pendingName || modelTag() })}
          />
        </section>
      )}

      <section className="etd-sec">
        <div className="etd-sec-head">{t("ai.subtitle")}</div>
        <div className="etd-pillrow" style={{ marginBottom: 10 }}>
          <button className={tab === "generate" ? " on" : ""} onClick={() => setTab("generate")}>{t("ai.tabGenerate")}</button>
          <button className={tab === "chat" ? " on" : ""} onClick={() => setTab("chat")}>{t("ai.tabChat")}</button>
          <button className={tab === "image" ? " on" : ""} onClick={() => setTab("image")}>{t("ai.tabImage")}</button>
        </div>

        {tab === "generate" && (
          <div className="etd-ins">
            <label>
              {t("ai.brief")}
              <textarea rows={4} value={brief} placeholder={t("ai.briefPlaceholder")} onChange={(e) => setBrief(e.target.value)} style={{ width: "100%", borderRadius: 8, border: "1px solid rgba(0,0,0,.25)", padding: 8, fontSize: 12 }} />
            </label>
            <div className="etd-row">
              <label>
                {t("ai.screens")}
                <input type="number" min={1} max={6} value={screens} onChange={(e) => setScreens(Math.max(1, Math.min(6, Number(e.target.value) || 1)))} />
              </label>
              <label style={{ justifyContent: "flex-end" }}>
                <span style={{ fontSize: 11, opacity: 0.7 }}>{active.w}×{active.h}</span>
              </label>
            </div>
            <div className="etd-row">
              <button onClick={runGenerate} disabled={!brief.trim() || !!busy} style={{ fontWeight: 800, background: "#111", color: "#fff", border: "none" }}>
                {busy === "gen" ? <><span className="etd-spin" /> {t("ai.generating")}</> : t("ai.generate")}
              </button>
              {busy === "gen" && <button onClick={stop}>{t("ai.stop")}</button>}
            </div>
          </div>
        )}

        {tab === "chat" && (
          <div className="etd-ins">
            <div className="etd-chat">
              {!history.length && <div className="etd-bubble sys">{t("ai.chatPlaceholder")}</div>}
              {history.map((m, i) => (
                <div key={i} className={"etd-bubble " + m.role}>{m.content.length > 1200 ? m.content.slice(0, 1200) + "…" : m.content}</div>
              ))}
            </div>
            <div className="etd-row">
              <textarea rows={2} value={input} placeholder={t("ai.chatPlaceholder")} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (isSendKey(e)) { e.preventDefault(); runChat() } }} style={{ flex: 1, borderRadius: 8, border: "1px solid rgba(0,0,0,.25)", padding: 8, fontSize: 12 }} />
            </div>
            <div className="etd-row">
              <button onClick={runChat} disabled={!input.trim() || !!busy}>{busy === "chat" ? <><span className="etd-spin" /> {t("ai.thinking")}</> : t("ai.send")}</button>
              {busy === "chat" && <button onClick={stop}>{t("ai.stop")}</button>}
              <button onClick={() => setHistory([])}>{t("ai.clear")}</button>
            </div>
          </div>
        )}

        {tab === "image" && (
          <div className="etd-ins">
            <div
              className="etd-drop"
              onDragOver={(e) => {
                e.preventDefault()
                ;(e.currentTarget as HTMLElement).classList.add("over")
              }}
              onDragLeave={(e) => (e.currentTarget as HTMLElement).classList.remove("over")}
              onDrop={async (e) => {
                e.preventDefault()
                ;(e.currentTarget as HTMLElement).classList.remove("over")
                const f = e.dataTransfer.files?.[0]
                if (!f) return
                setImage({ dataUrl: await readFileAsDataUrl(f), mime: f.type || "image/png", name: f.name })
              }}
            >
              {image ? <img src={image.dataUrl} alt={image.name} /> : null}
              <div>{image ? image.name : t("ai.imageHint")}</div>
              <label style={{ display: "inline-block", marginTop: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, cursor: "pointer", textDecoration: "underline" }}>{t("ai.uploadImage")}</span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    setImage({ dataUrl: await readFileAsDataUrl(f), mime: f.type || "image/png", name: f.name })
                  }}
                />
              </label>
            </div>
            <div className="etd-row">
              <button onClick={runImage} disabled={!image || !!busy} style={{ fontWeight: 800, background: "#111", color: "#fff", border: "none" }}>
                {busy === "img" ? <><span className="etd-spin" /> {t("ai.generating")}</> : t("ai.analyze")}
              </button>
              {busy === "img" && <button onClick={stop}>{t("ai.stop")}</button>}
            </div>
          </div>
        )}
      </section>

      {(stream || result) && (
        <section className="etd-sec">
          <div className="etd-sec-head">{t("ai.tokens")} · {t("ai.cost")}</div>
          {result && (
            <div className="etd-metrics" style={{ marginBottom: 8 }}>
              <div className="etd-metric"><b>{result.design.screens.length}</b><span>screens</span></div>
              <div className="etd-metric"><b>{result.design.screens.reduce((n, s) => n + s.nodes.length, 0)}</b><span>nodes</span></div>
              <div className="etd-metric"><b>{result.usage.input + result.usage.output}</b><span>tokens</span></div>
              <div className="etd-metric"><b>{result.usage.cost === null ? "—" : "$" + result.usage.cost.toFixed(4)}</b><span>{result.usage.model}</span></div>
            </div>
          )}
          {result && !result.ok && (
            <div style={{ fontSize: 12, color: "#a11b1b", fontWeight: 700 }}>{result.error}</div>
          )}
          {result && result.issues.length > 0 && (
            <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 8 }}>
              {result.issues.slice(0, 8).map((x, i) => (
                <div key={i}>[{x.level}] {x.message}</div>
              ))}
            </div>
          )}
          {result && result.ok && (
            <div className="etd-row">
              <button onClick={() => applyResult(result, "append")} style={{ fontWeight: 700 }}>{t("ai.applyNew")}</button>
              <button onClick={() => applyResult(result, "replace-active")}>{t("ai.apply")}</button>
              <button onClick={rejectResult}>{t("ai.reject")}</button>
            </div>
          )}
          {canRollback && <div className="etd-row" style={{ marginTop: 6 }}><button onClick={rollback}>{t("ai.rollback")}</button></div>}
          {(stream || (result && result.raw)) && (
            <pre className="etd-preview-code" style={{ marginTop: 8 }}>{(stream || (result ? result.raw : "")).slice(-4000)}</pre>
          )}
        </section>
      )}

      <section className="etd-sec">
        <div className="etd-sec-head">{t("ai.title")} · quick</div>
        <div className="etd-row">
          <button onClick={quickNote} disabled={!c || !!busy} title={c ? spec.label : ""}>{busy === "note" ? "…" : t("ai.writeNote")}</button>
          <button onClick={quickDesc} disabled={!!busy}>{busy === "desc" ? "…" : t("ai.pageDesc")}</button>
        </div>
      </section>
    </div>
  )
}
