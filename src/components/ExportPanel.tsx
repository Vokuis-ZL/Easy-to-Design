import { useMemo, useState } from "react"
import { useStore } from "../store/context"
import { usePrefs } from "./use-prefs"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { docToIr, irToPromptInput, type Platform } from "../lib/ir"
import { PLATFORM_KEYS, exportIr, exportTokens } from "../lib/export"
import { PLATFORM_GROUPS, platformBriefs, preflightOf } from "../lib/export-brief"
import { buildPrompt } from "../lib/prompt"
import { agentSpecMarkdown, designSchemaJson } from "../lib/agent"
import type { ExportedFile } from "../lib/export/common"
import type { Lang } from "../lib/prompt"

type Tab = "platform" | "tokens" | "prompt" | "agent"

export default function ExportPanel({ close }: { close: () => void }) {
  const { doc } = useStore()
  const { t, locale } = useG11n()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>("platform")

  /**
   * The export target is a **project-level preference**, not panel state.
   *
   * The inspiration library asks it whether this is a React project, and only then offers
   * the React demos — those demos *are* React components, so no other target can host them.
   * With the target living here as local state, closing the panel lost the answer and the
   * library could not ask the question at all.
   *
   * `usePrefs()` rather than `usePrefsRuntime()`: the latter carries the shell/motion/lang
   * side effects and is designed to run exactly once, on `Palette`. Running it here too
   * would give one side effect two executors — see the long note in that file.
   */
  const { settings, update } = usePrefs()
  const platform = settings.platform
  const setPlatform = (p: Platform) => void update({ platform: p })

  const [filePath, setFilePath] = useState("")
  const [promptLang, setPromptLang] = useState<Lang>(locale as Lang)
  const [promptTarget, setPromptTarget] = useState<Platform>("web")
  const [busy, setBusy] = useState(false)

  const title = doc.pages[0] ? doc.pages[0].name : ""
  // 概览用的 IR 与所选平台无关（导出器不读 meta.platform），所以固定一个 platform 算一次，别每次切 tab 重算
  const briefIr = useMemo(
    () => docToIr(doc, { title, platform: "web", activeScreenId: doc.activePage }),
    [doc, title],
  )
  const briefs = useMemo(() => platformBriefs(briefIr), [briefIr])
  // 体检只读不写：越界 / 对比度 / 触控目标，绝不阻断导出（阻断与一键修复是自检面板的事）
  const preflight = useMemo(() => preflightOf(doc), [doc])

  const ir = useMemo(
    () => docToIr(doc, { title, platform, activeScreenId: doc.activePage }),
    [doc, platform, title],
  )

  const files: ExportedFile[] = useMemo(() => {
    if (tab === "platform") return exportIr(ir, platform).files
    if (tab === "tokens") return exportTokens(ir)
    if (tab === "agent") {
      return [
        { path: "agent.md", content: agentSpecMarkdown(), lang: "markdown" },
        { path: "design.schema.json", content: designSchemaJson(), lang: "json" },
      ]
    }
    return [
      {
        path: "prompt-" + promptLang + "-" + promptTarget + ".md",
        content: buildPrompt(irToPromptInput({ ...ir, meta: { ...ir.meta, platform: promptTarget } }), promptLang),
        lang: "markdown",
      },
    ]
  }, [ir, tab, platform, promptLang, promptTarget])

  const current = files.find((f) => f.path === filePath) || files[0]
  const brief = briefs[platform]

  /**
   * M11 导出成功态：复制成功后在**按钮里**确认 320ms 再复位。
   *
   * 为什么不能只靠 toast：复制是"就地发生"的动作，用户的视线在按钮上；
   * 右下角飘一条 toast 意味着"眼睛要离开手指按的地方"。就地打勾是行内反馈，
   * 也是这次动效清单里唯一一条"低风险、高价值"的（复制完成几乎没有任何系统反馈）。
   *
   * `key` 用 `stamp` 递增：同一按钮连点两次，动画要能重放。
   */
  const [done, setDone] = useState<{ id: string; stamp: number } | null>(null)
  const flashDone = (id: string) => {
    setDone((d) => ({ id, stamp: (d?.stamp ?? 0) + 1 }))
    window.setTimeout(() => setDone((d) => (d && d.id === id ? null : d)), 320)
  }

  const copyText = async (text: string, msg: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.show(msg, "ok")
      flashDone(id)
    } catch {
      toast.show(t("app.failed"), "error")
    }
  }

  const downloadZip = async () => {
    setBusy(true)
    try {
      const JSZip = (await import("jszip")).default
      const zip = new JSZip()
      const put = (path: string, content: string) => zip.file(path, content)
      if (tab === "platform") {
        exportIr(ir, platform).files.forEach((f) => put(platform + "/" + f.path, f.content))
      } else {
        files.forEach((f) => put(f.path, f.content))
      }
      exportTokens(ir).forEach((f) => put(f.path, f.content))
      put("agent.md", agentSpecMarkdown())
      put("design.schema.json", designSchemaJson())
      const blob = await zip.generateAsync({ type: "blob" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "easy-to-design-" + (tab === "platform" ? platform : tab) + ".zip"
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
      toast.show(t("app.saved"), "ok")
    } catch {
      toast.show(t("app.failed"), "error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="etd-modal" onClick={close}>
      <div className="etd-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="etd-modal-head">
          <h3>{t("export.title")}</h3>
          <span style={{ fontSize: 11, opacity: 0.7 }}>
            {t("export.summary", { files: files.length, tokens: ir.tokens.length })}
          </span>
          <button className="etd-close" onClick={close}>
            {t("app.close")}
          </button>
        </div>

        {/* 一句话说清「这是什么」：不是截图清单，是能编译能跑的生产代码 */}
        <p className="etd-export-lede" style={{ margin: "12px 22px 0", fontSize: 12, lineHeight: 1.55, opacity: 0.72 }}>
          {t("export.value")}
        </p>

        <div style={{ padding: "0 16px" }}>
          <div className="etd-tabsrow">
            <button className={tab === "platform" ? " on" : ""} onClick={() => { setTab("platform"); setFilePath("") }}>{t("export.platform")}</button>
            <button className={tab === "tokens" ? " on" : ""} onClick={() => { setTab("tokens"); setFilePath("") }}>{t("export.tokens")}</button>
            <button className={tab === "prompt" ? " on" : ""} onClick={() => { setTab("prompt"); setFilePath("") }}>{t("export.prompt")}</button>
            <button className={tab === "agent" ? " on" : ""} onClick={() => { setTab("agent"); setFilePath("") }}>{t("export.agent")}</button>
          </div>

          {tab === "platform" && (
            <div className="etd-export-groups" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {PLATFORM_GROUPS.map((g) => (
                <div key={g.id} className="etd-export-group">
                  <div className="etd-export-group-h" style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 5 }}>
                    <b style={{ fontSize: 12 }}>{t(g.labelKey)}</b>
                    <span style={{ fontSize: "var(--fs-11)", opacity: 0.6 }}>{t(g.descKey)}</span>
                  </div>
                  <div className="etd-pillrow">
                    {g.platforms.map((p) => {
                      const b = briefs[p]
                      return (
                        <button
                          key={p}
                          className={"etd-export-pill" + (platform === p ? " on" : "")}
                          data-platform={p}
                          data-files={b.files}
                          data-lines={b.lines}
                          data-tokens={b.tokens}
                          onClick={() => { setPlatform(p); setFilePath("") }}
                          title={t(PLATFORM_KEYS[p]) + " · " + t("export.overview", { files: b.files, lines: b.lines })}
                          style={{
                            display: "inline-flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: 1,
                            height: "auto",
                            padding: "5px 12px",
                            borderRadius: "var(--r-md)",
                            border: "1px solid " + (platform === p ? "var(--accent)" : "var(--line-2)"),
                            background: platform === p ? "var(--accent-soft)" : "var(--surf-2)",
                            color: platform === p ? "var(--accent-press)" : "var(--ink-2)",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <span className="etd-export-pill-name" style={{ fontSize: "var(--fs-12)", fontWeight: 700 }}>{t(PLATFORM_KEYS[p])}</span>
                          <span className="etd-export-pill-meta" style={{ fontSize: 10, opacity: 0.65, fontWeight: 600 }}>
                            {t("export.ovFiles", { n: b.files })} · {t("export.ovLines", { n: b.lines })}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 导出前体检：只提示不阻断。阻断与一键修复统一由「设计自检」负责。 */}
          {tab === "platform" && (
            <div
              className={"etd-export-check" + (preflight.total ? " warn" : " ok")}
              data-total={preflight.total}
              style={{
                margin: "12px 0 0",
                padding: "8px 11px",
                borderRadius: "var(--r-md)",
                border: "1px solid " + (preflight.total ? "var(--accent-line)" : "var(--line-2)"),
                background: preflight.total ? "var(--accent-soft)" : "var(--surf-2)",
              }}
            >
              <div className="etd-export-check-h" style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: "var(--fs-12)" }}>
                <b>{t("export.preflight")}</b>
                <span style={{ opacity: 0.7 }}>
                  {preflight.total
                    ? t("export.preflightN", { n: preflight.total })
                    : t("export.preflightOk")}
                </span>
              </div>
              {preflight.total > 0 && (
                <>
                  <ul className="etd-export-check-list" style={{ listStyle: "none", margin: "6px 0 0", padding: 0, display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {preflight.rows.map((r) => (
                      <li
                        key={r.rule}
                        data-rule={r.rule}
                        data-n={r.n}
                        style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "var(--surf)", border: "1px solid var(--line-2)" }}
                      >
                        <span>{t("lint.rule." + r.rule)}</span>
                        <b>{r.n}</b>
                      </li>
                    ))}
                  </ul>
                  <p className="etd-export-check-hint" style={{ margin: "6px 0 0", fontSize: "var(--fs-11)", opacity: 0.65 }}>{t("export.preflightHint")}</p>
                </>
              )}
            </div>
          )}

          {tab === "platform" && (
            <div
              className="etd-export-ov"
              data-platform={platform}
              data-tokens={brief.tokens}
              data-files={brief.files}
              data-lines={brief.lines}
              style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0 2px", fontSize: "var(--fs-11)", opacity: 0.62, fontWeight: 600 }}
            >
              <span>{t("export.ovTokens", { n: brief.tokens })}</span>
              <span>{t("export.ovFiles", { n: brief.files })}</span>
              <span>{t("export.ovLines", { n: brief.lines })}</span>
            </div>
          )}

          {tab === "prompt" && (
            <div className="etd-pillrow" style={{ marginTop: 10, alignItems: "center" }}>
              <span style={{ fontSize: 11, opacity: 0.7, alignSelf: "center" }}>{t("export.promptLang")}</span>
              {(["zh", "en", "ja", "ko"] as Lang[]).map((l) => (
                <button key={l} className={promptLang === l ? " on" : ""} onClick={() => setPromptLang(l)}>{l.toUpperCase()}</button>
              ))}
              <span style={{ fontSize: 11, opacity: 0.7, alignSelf: "center", marginLeft: 8 }}>{t("export.promptTarget")}</span>
              {PLATFORM_GROUPS.flatMap((g) => g.platforms).map((p) => (
                <button key={p} className={promptTarget === p ? " on" : ""} onClick={() => setPromptTarget(p)}>{t(PLATFORM_KEYS[p])}</button>
              ))}
            </div>
          )}
        </div>

        <div className="etd-modal-body">
          <div className="etd-split">
            <div className="etd-tree">
              {files.map((f) => (
                <div key={f.path} className={"etd-tree-item" + (current && current.path === f.path ? " on" : "")} onClick={() => setFilePath(f.path)}>
                  <span style={{ opacity: 0.5 }}>{f.lang}</span>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.path}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>
              <div className="etd-row">
                <button className={done?.id === "file" ? "etd-ok-flash" : ""} onClick={() => current && copyText(current.content, t("app.copied"), "file")}>
                  {done?.id === "file" ? t("app.copied") : t("export.copyFile")}
                </button>
                <button className={done?.id === "all" ? "etd-ok-flash" : ""} onClick={() => copyText(files.map((f) => "// ==== " + f.path + " ====\n" + f.content).join("\n\n"), t("app.copied"), "all")}>
                  {done?.id === "all" ? t("app.copied") : t("export.copyAll")}
                </button>
                <button onClick={downloadZip} disabled={busy} style={{ fontWeight: 800 }}>
                  {busy ? "…" : t("export.downloadZip")}
                </button>
              </div>
              <pre className="etd-preview-code">{current ? current.content.slice(0, 60000) : ""}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}