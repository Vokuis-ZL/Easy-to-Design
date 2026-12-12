/**
 * 页面复刻面板。
 *
 * 四步，与 AI Website Cloner 的侦察/建库同构：
 * 抓取 → 抽结构（`clone.ts`）→ 生成（一次 JSON 请求）→ 落画布（可撤销）。
 *
 * ## 为什么留一个「粘贴 HTML」的入口
 *
 * 1. 有的站点要登录、有的直接拒绝非浏览器 UA —— 用户自己复制源码反而是最快的路；
 * 2. 没有 Tauri（纯浏览器里跑 `pnpm dev`）时 `httpFetch` 不存在，
 *    这个入口让功能仍然可用，而不是弹一句「请用桌面版」就结束。
 *
 * ## 不做什么
 *
 * 不执行 JS、不下载图片、不追求像素级一致。前两条写在 `clone.ts` 顶部，
 * 第三条写在面板的说明里 —— 用户点之前就该知道拿到的是什么。
 */
import { useState } from "react"
import type { Doc } from "../../types"
import { cloneBrief, extractPage, normalizeUrl, type PageSnapshot } from "../../lib/ai/clone"
import { cloneDesign, type AiSettings, type DesignResult } from "../../lib/ai/orchestrator"
import { httpFetch, isTauri } from "../../lib/platform"
import type { Translator } from "./ConfigCard"

type Phase = "idle" | "fetching" | "ready" | "generating" | "done"

export default function ClonePanel({
  t,
  settings,
  doc,
  screenW,
  screenH,
  onApply,
}: {
  t: Translator
  settings: AiSettings
  doc: Doc
  screenW: number
  screenH: number
  onApply: (design: DesignResult, mode: "append" | "replace-active") => void
}) {
  const [url, setUrl] = useState("")
  const [html, setHtml] = useState("")
  const [paste, setPaste] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [snap, setSnap] = useState<PageSnapshot | null>(null)
  const [design, setDesign] = useState<DesignResult | null>(null)
  const [err, setErr] = useState("")

  const grab = async () => {
    setErr("")
    setDesign(null)
    if (paste) {
      const target = normalizeUrl(url) || url
      if (!html.trim()) {
        setErr(t("clone.errEmpty"))
        return
      }
      setSnap(extractPage(html, target || "about:blank"))
      setPhase("ready")
      return
    }
    const target = normalizeUrl(url)
    if (!target) {
      setErr(t("clone.errUrl"))
      return
    }
    if (!isTauri()) {
      setErr(t("clone.errDesktop"))
      return
    }
    setPhase("fetching")
    try {
      const res = await httpFetch(target)
      setSnap(extractPage(res.body, res.finalUrl || target, { truncated: res.truncated }))
      setPhase("ready")
    } catch (e) {
      setErr((e as Error)?.message || String(e))
      setPhase("idle")
    }
  }

  const generate = async () => {
    if (!snap) return
    setPhase("generating")
    setErr("")
    try {
      const r = await cloneDesign(cloneBrief(snap, t), {
        settings,
        doc,
        screenW: 1440,
        screenH: 900,
        locale: "zh",
        fetchImpl: fetch,
      })
      setDesign(r)
      if (!r.ok) setErr(r.error || t("clone.errDesign"))
      setPhase("done")
    } catch (e) {
      setErr((e as Error)?.message || String(e))
      setPhase("ready")
    }
  }

  const busy = phase === "fetching" || phase === "generating"

  return (
    <div className="etd-cl">
      <div className="etd-cl-url">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com"
          aria-label={t("clone.url")}
          spellCheck={false}
          data-testid="ai2-clone-url"
        />
        <button type="button" className="etd-cl-go" disabled={busy} onClick={() => void grab()}>
          {phase === "fetching" ? t("clone.fetching") : t("clone.fetch")}
        </button>
      </div>

      <label className="etd-cl-paste">
        <input type="checkbox" checked={paste} onChange={(e) => setPaste(e.target.checked)} />
        {t("clone.pasteMode")}
      </label>
      {paste && (
        <textarea
          className="etd-cl-html"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder={t("clone.pasteHint")}
          spellCheck={false}
        />
      )}

      {err && <div className="etd-ai2-err" role="alert">{err}</div>}

      {snap && (
        <div className="etd-cl-snap">
          <div className="etd-cl-title">{snap.title}</div>
          {snap.description && <p className="etd-cl-desc">{snap.description}</p>}
          <div className="etd-cl-stats">
            <span>{t("clone.sections", { n: snap.sections.length })}</span>
            <span>{t("clone.chars", { n: snap.chars })}</span>
          </div>
          {snap.palette.length > 0 && (
            <div className="etd-cl-swatches" aria-label={t("clone.palette")}>
              {snap.palette.map((c) => (
                <span key={c} style={{ background: c }} title={c} />
              ))}
            </div>
          )}
          {snap.looksSpa && <div className="etd-cl-warn">{t("clone.spa")}</div>}
          {snap.truncated && <div className="etd-cl-warn">{t("clone.truncated")}</div>}
          <ol className="etd-cl-sections">
            {snap.sections.slice(0, 8).map((s, i) => (
              <li key={i}>
                <b>{s.role}</b> {s.text}
              </li>
            ))}
          </ol>
        </div>
      )}

      {snap && (
        <button type="button" className="etd-cl-gen" disabled={busy} onClick={() => void generate()} data-testid="ai2-clone-gen">
          {phase === "generating" ? t("clone.generating") : t("clone.generate")}
        </button>
      )}

      {design?.ok && (
        <div className="etd-cl-done">
          <div>
            {t("clone.result", {
              screens: design.design.screens.length,
              nodes: design.design.screens.reduce((n, s) => n + s.nodes.length, 0),
            })}
          </div>
          <div className="etd-cl-acts">
            <button type="button" className="etd-ai2-apply" onClick={() => onApply(design, "append")}>
              {t("clone.apply")}
            </button>
            <button type="button" className="etd-ai2-replace" onClick={() => onApply(design, "replace-active")}>
              {t("clone.replace")}
            </button>
          </div>
        </div>
      )}

      <p className="etd-cl-note">{t("clone.note")}</p>
      <p className="etd-cl-note etd-cl-dim">{t("clone.noteCanvas", { w: screenW, h: screenH })}</p>
    </div>
  )
}
