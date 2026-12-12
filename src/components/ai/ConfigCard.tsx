/**
 * AI 界面的**配置卡片**（3.1 第一段）：一屏一个参数，从**右侧**滑入。
 *
 * ## 为什么一页只配一个参数
 *
 * 旧版把 29 家厂商的下拉、模型输入、Key、自定义地址、三个开关平铺在一张卡上。
 * 用户第一次进来要回答的是四个**串行**的问题（选谁 → 连哪 → 什么 Key → 哪个模型），
 * 而平铺把它们变成了「一屏要同时看四件事」。拆成四页之后每一屏只问一个，
 * `下一步` 是唯一的主按钮 —— 用户不需要判断「先填哪个」。
 *
 * ## 滑入方向
 *
 * 配置卡从**右**滑入；配完收回、对话从**左**展开（见 `AiStudio2`）。
 * 方向是有意义的：右 = 「去拿设置」，左 = 「回到工作」。
 *
 * ## Key 只往表单里填
 *
 * Key 存进 `lib/ai/orchestrator.ts` 的 `AiSettings`（走既有的
 * `saveAiSettings`，也就是**已有的**存储键）。本组件自己不碰存储 ——
 * 单一真相在 orchestrator 那里，与旧版 AiStudio 共用同一份配置。
 */
import { useEffect, useMemo, useState } from "react"
import { VENDORS, vendorOf, type Vendor } from "../../lib/ai/vendors"
import { saveAiSettings, type AiSettings } from "../../lib/ai/orchestrator"
import { vendorMark } from "../../lib/ai/vendorLogos"
import { readOpencodeProviders, type OpencodeProvider } from "./opencode"

/** 一页一个参数。顺序即依赖：改厂商会让后面两页的默认值变。 */
const STEPS = ["vendor", "base", "key", "model"] as const
type Step = (typeof STEPS)[number]

export type Translator = (k: string, vars?: Record<string, string | number>) => string

export interface ConfigCardProps {
  /** 已有的设置。组件只改它并回调，不自己存。 */
  settings: AiSettings
  onChange: (next: AiSettings) => void
  /** 配完 / 用户主动跳过 → 收回卡片 */
  onDone: () => void
  t: Translator
}

function storage() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

/** 厂商图标。**有 logo 用 logo，没有就用首字母** —— 缺口是常态不是异常。 */
function Mark({ v }: { v: Vendor }) {
  const mark = vendorMark(v.id)
  if (mark?.kind === "img") {
    return <img className="etd-ai-mark" src={mark.src} alt="" width={18} height={18} draggable={false} />
  }
  if (mark?.kind === "path") {
    return (
      <svg className="etd-ai-mark" viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true" focusable="false">
        <path d={mark.d} />
      </svg>
    )
  }
  const letters = v.label.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?"
  return <span className="etd-ai-mark etd-ai-mark-mono">{letters}</span>
}

/** opencode 的 provider → 能不能映射到内置厂商上。映射不上就当「自定义」。 */
function vendorForOpencode(p: OpencodeProvider): Vendor | null {
  const key = (p.id + " " + p.name).toLowerCase()
  return (
    VENDORS.find((v) => key.includes(v.id.toLowerCase().replace(/-global|-cn/, ""))) || null
  )
}

export default function ConfigCard({ settings, onChange, onDone, t }: ConfigCardProps) {
  const [step, setStep] = useState<Step>("vendor")
  const [showKey, setShowKey] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState("")
  const [opencode, setOpencode] = useState<OpencodeProvider[] | null>(null)

  const vendor = useMemo(() => vendorOf(settings.vendor) || VENDORS[0], [settings.vendor])
  const idx = STEPS.indexOf(step)
  const last = idx === STEPS.length - 1

  /**
   * 「读取 opencode 模型列表」。
   *
   * 读回来的 provider 会**顺带把 base 与模型填进表单** —— 那正是用户点它的理由
   * （opencode 里已经配好过一次的东西，不必手敲第二遍）。Key 也填：
   * 同一个 Key 在两个应用里用是常态，而让用户去 opencode 的配置里翻找是多余的。
   *
   *  只读。这个函数链里没有任何写操作（见 `opencode.ts` 的文件头）。
   */
  const loadFromOpencode = async () => {
    setBusy(true)
    setHint("")
    const res = await readOpencodeProviders()
    setBusy(false)
    if (!res.providers.length) {
      setHint(t("ai2.opencode." + (res.error || "empty")))
      return
    }
    setOpencode(res.providers)
    // 取模型最多的那个：opencode 的 provider 里通常只有一个是真在用的，
    // 而「模型多」几乎等价于「那是主力的那个」。
    const best = res.providers.slice().sort((a, b) => b.models.length - a.models.length)[0]
    const known = vendorForOpencode(best)
    onChange({
      ...settings,
      vendor: known?.id || "custom",
      provider: known?.kind || "openai",
      baseUrl: best.baseUrl || known?.base || "",
      apiKey: best.apiKey || settings.apiKey,
      model: best.models[0] || settings.model,
    })
    setHint(t("ai2.opencode.ok", { n: best.models.length, v: best.name }))
    if (last) return
    setStep("model")
  }

  useEffect(() => {
    if (settings.vendor) return
    onChange({ ...settings, vendor: VENDORS[0].id, provider: VENDORS[0].kind, baseUrl: VENDORS[0].base })
    // 只在「厂商还没定」时补一次默认值
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.vendor])

  const next = () => {
    if (last) {
      saveAiSettings(storage(), settings)
      onDone()
      return
    }
    setStep(STEPS[idx + 1])
  }

  return (
    <div className="etd-ai2-card" role="dialog" aria-label={t("ai2.setupTitle")} data-testid="ai2-config">
      <header className="etd-ai2-card-head">
        <div className="etd-ai2-card-title">{t("ai2.setupTitle")}</div>
        <div className="etd-ai2-steps" role="group" aria-label={t("ai2.stepLabel")}>
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              className={"etd-ai2-step" + (i === idx ? " on" : "") + (i < idx ? " done" : "")}
              aria-current={i === idx ? "step" : undefined}
              onClick={() => setStep(s)}
            >
              <span className="etd-ai2-step-n">{i + 1}</span>
              {t("ai2.step." + s)}
            </button>
          ))}
        </div>
      </header>

      <div className="etd-ai2-card-body">
        {/* ── 1 厂商 ─────────────────────────────────────────────────── */}
        {step === "vendor" && (
          <div className="etd-ai2-vendors" data-testid="ai2-vendors">
            {VENDORS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={"etd-ai2-vendor" + (v.id === settings.vendor ? " on" : "")}
                aria-pressed={v.id === settings.vendor}
                onClick={() =>
                  onChange({
                    ...settings,
                    vendor: v.id,
                    provider: v.kind,
                    baseUrl: v.id === "custom" ? "" : v.base,
                    model: v.def,
                  })
                }
              >
                <Mark v={v} />
                <span className="etd-ai2-vendor-name">{v.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* ── 2 baseURL ──────────────────────────────────────────────── */}
        {step === "base" && (
          <label className="etd-ai2-field">
            <span className="etd-ai2-field-label">{t("ai2.baseUrl")}</span>
            <input
              value={settings.baseUrl}
              placeholder={vendor?.base || "https://…"}
              autoFocus
              onChange={(e) => onChange({ ...settings, baseUrl: e.target.value })}
            />
            <span className="etd-ai2-field-hint">{t("ai2.baseHint")}</span>
          </label>
        )}

        {/* ── 3 API Key ──────────────────────────────────────────────── */}
        {step === "key" && (
          <label className="etd-ai2-field">
            <span className="etd-ai2-field-label">{t("ai2.apiKey")}</span>
            <div className="etd-ai2-keyrow">
              <input
                type={showKey ? "text" : "password"}
                value={settings.apiKey}
                autoFocus
                autoComplete="off"
                onChange={(e) => onChange({ ...settings, apiKey: e.target.value })}
              />
              <button
                type="button"
                className="etd-ai2-eye"
                aria-pressed={showKey}
                aria-label={showKey ? t("ai2.hideKey") : t("ai2.showKey")}
                onClick={() => setShowKey((v) => !v)}
              >
                <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {showKey ? (
                    <>
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <path d="M6.61 6.61A18.15 18.15 0 0 0 2 12s3 8 10 8a9.74 9.74 0 0 0 5.39-1.61" />
                      <path d="m2 2 20 20" />
                    </>
                  ) : (
                    <>
                      <path d="M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
            <span className="etd-ai2-field-hint">{t("ai2.keyHint")}</span>
          </label>
        )}

        {/* ── 4 模型名 ───────────────────────────────────────────────── */}
        {step === "model" && (
          <div className="etd-ai2-field">
            <label className="etd-ai2-field">
              <span className="etd-ai2-field-label">{t("ai2.model")}</span>
              <input
                list="etd-ai2-models"
                value={settings.model}
                autoFocus
                onChange={(e) => onChange({ ...settings, model: e.target.value })}
              />
            </label>
            {/* 三个来源合并去重：内置清单 + 上次用过 + 刚从 opencode 读来的 */}
            <datalist id="etd-ai2-models">
              {Array.from(new Set([...(opencode?.flatMap((p) => p.models) || []), ...(vendor?.models || [])])).map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <button type="button" className="etd-ai2-import" disabled={busy} onClick={loadFromOpencode} data-testid="ai2-opencode">
            {busy ? "…" : t("ai2.opencode.read")}
            </button>
            {hint && <div className="etd-ai2-hint">{hint}</div>}
          </div>
        )}
      </div>

      <footer className="etd-ai2-card-foot">
        <button type="button" className="etd-ai2-skip" onClick={onDone}>
          {t("ai2.skip")}
        </button>
        {idx > 0 && (
          <button type="button" className="etd-ai2-back" onClick={() => setStep(STEPS[idx - 1])}>
            {t("ai2.back")}
          </button>
        )}
        <button type="button" className="etd-ai2-next" onClick={next} data-testid="ai2-next">
          {last ? t("ai2.done") : t("ai2.next")}
        </button>
      </footer>
    </div>
  )
}