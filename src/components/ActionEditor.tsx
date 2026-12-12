import { useEffect, useRef, useState } from "react"
import { ACTION_KINDS, actionOf, actionSpec, applyAction, sanitizeUrl, type ActionKind, type CompAction } from "../lib/actions"
import type { CanvasComp, Page } from "../types"
import { LUCIDE } from "../lucide/icons"
import { useG11n } from "./g11n-context"

/**
 * 组件「点击后动作」编辑器。
 *
 * 以前检查器里只有两个裸 `<select>`（跳转页面 / 支持返回），原生 select 放不了图标、
 * 也表达不了打开链接 / 切开关 / 弹层 / 提示。这里换成图标按钮组 + 按 `ActionKindSpec.field`
 * 动态出现的参数区。
 *
 * 兼容策略（关键）：**新字段 `action` 为主，旧 `link` / `back` 同步写回**，
 * 由 `applyAction()` 单一函数负责，所以老存档与旧导出器都继续正确工作。
 * 读用 `actionOf()`，它会从没有 `action` 字段的旧组件推导出旧语义。
 *
 * 本文件只导出组件；动作的模型 / 校验全在 `src/lib/actions.ts`（只读契约层）。
 */

/** 动作类型图标：取仓库真实存在的 Lucide 名（见 src/lucide/icons.tsx 的 LUCIDE_NAMES） */
const KIND_ICON: Record<ActionKind, string> = {
  none: "ban",
  goto: "corner-down-right",
  back: "corner-up-left",
  url: "link-2",
  toggle: "sliders-horizontal",
  sheet: "layers",
  toast: "message-square",
  scroll: "arrow-down",
}

/** 需要文本参数的动作各自给一句占位说明 */
const PH_KEY: Record<ActionKind, string> = {
  none: "",
  goto: "",
  back: "",
  url: "action.phUrl",
  toggle: "action.phToggle",
  sheet: "action.phSheet",
  toast: "action.phToast",
  scroll: "action.phScroll",
}

export default function ActionEditor({
  comp,
  pages,
  activePageId,
  onChange,
}: {
  comp: CanvasComp
  pages: Page[]
  activePageId: string
  onChange: (patch: Partial<CanvasComp>) => void
}) {
  const { t } = useG11n()
  const a = actionOf(comp)
  const spec = actionSpec(a.kind)
  // URL 输入保留原始串（可能非法），合法值才写回文档 —— 否则用户打不出 "javascript:" 前半段。
  // 文档里的 url 被外部改掉（撤销 / 换组件 / 换动作类型）时必须重置，否则会停在脏串上。
  const [rawUrl, setRawUrl] = useState(a.url || "")
  const lastUrl = useRef(a.url || "")
  useEffect(() => {
    const cur = a.kind === "url" ? a.url || "" : ""
    if (lastUrl.current !== cur) {
      lastUrl.current = cur
      setRawUrl(cur)
    }
  }, [a.kind, a.url])

  const commit = (next: Partial<CompAction>) => {
    onChange(applyAction(comp, next) as Partial<CanvasComp>)
  }

  const pick = (k: ActionKind) => {
    // 换类型：参数跟着 kind 走（normalizeAction 会丢掉该 kind 不需要的字段），
    // 但 URL 原串必须重置 —— 否则从 url 切到 toast 再切回来会看到上次的脏串。
    if (k !== "url") {
      setRawUrl("")
      lastUrl.current = ""
    }
    commit({ kind: k, target: a.target, url: a.url, value: a.value })
  }

  const urlBad = a.kind === "url" && rawUrl.trim() !== "" && sanitizeUrl(rawUrl) === ""
  const urlErrKey = /^(javascript|data|vbscript|file|blob):/i.test(rawUrl.trim())
    ? "action.urlErrScheme"
    : "action.urlErrFormat"
  const targetPage = pages.find((p) => p.id === a.target)

  return (
    <div>
      <div style={{ fontSize: 12, opacity: 0.85, padding: "0 var(--pad-sec)" }}>{t("action.title")}</div>
      <div className="etd-row" style={{ gap: 6 }}>
        {ACTION_KINDS.map((k) => {
          const Icon = LUCIDE[KIND_ICON[k.kind]]
          const on = a.kind === k.kind
          return (
            <button
              key={k.kind}
              type="button"
              className={on ? "on" : undefined}
              title={t(k.labelKey)}
              aria-label={t(k.labelKey)}
              aria-pressed={on}
              data-kind={k.kind}
              style={{ flex: "0 0 34px", width: 34, height: 34, padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}
              onClick={() => pick(k.kind)}
            >
              {Icon ? <Icon size={16} /> : null}
            </button>
          )
        })}
      </div>
      <div style={{ fontSize: 11, opacity: 0.7, padding: "0 var(--pad-sec)", lineHeight: 1.5 }}>{t(spec.descKey)}</div>

      {spec.input === "page" && (
        <>
          <div style={{ padding: "0 var(--pad-sec)" }}>
            <label>
              {t("action.targetPage")}
              <select
                aria-label={t("action.targetPage")}
                data-testid="action-page"
                value={a.target || ""}
                onChange={(e) => commit({ kind: "goto", target: e.target.value })}
              >
                <option value="">{t("action.targetNone")}</option>
                {pages
                  .filter((p) => p.id !== activePageId)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.w}×{p.h}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <div data-testid="action-page-preview" style={{ fontSize: 11, opacity: 0.7, padding: "0 var(--pad-sec)", lineHeight: 1.5 }}>
            {targetPage ? `${t("action.goto")}: ${targetPage.name} · ${targetPage.w}×${targetPage.h}` : t("action.targetNone")}
          </div>
        </>
      )}

      {spec.input === "url" && (
        <div style={{ padding: "0 var(--pad-sec)" }}>
          <label>
            {t("action.targetUrl")}
            <input
              aria-label={t("action.targetUrl")}
              data-testid="action-url"
              value={rawUrl}
              placeholder={t("action.phUrl")}
              style={urlBad ? { borderColor: "#D93025" } : undefined}
              onChange={(e) => {
                const v = e.target.value
                setRawUrl(v)
                lastUrl.current = sanitizeUrl(v)
                commit({ kind: "url", url: sanitizeUrl(v) })
              }}
            />
          </label>
          {urlBad && (
            <div data-testid="action-url-err" style={{ fontSize: 11, color: "#C5221F", lineHeight: 1.5 }}>
              {t(urlErrKey)}
            </div>
          )}
        </div>
      )}

      {spec.input === "text" && (
        <div style={{ padding: "0 var(--pad-sec)" }}>
          <label>
            {t("action.param")}
            <input
              aria-label={t("action.param")}
              data-testid="action-value"
              value={a.value || ""}
              placeholder={t(PH_KEY[a.kind])}
              onChange={(e) => commit({ kind: a.kind, value: e.target.value })}
            />
          </label>
        </div>
      )}
    </div>
  )
}