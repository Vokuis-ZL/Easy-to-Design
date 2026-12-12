/**
 * AI 功能菜单 —— 一个按钮，**向右展开**。
 *
 * ## 为什么向右
 *
 * AI 面板贴在窗口左缘，向下展开会盖住输入框，向上展开会盖住对话。
 * 向右展开的浮层落在画布上方，且不会挡住任何 AI 自己的内容 —— 这是这块屏幕
 * 上唯一有空位的方向。
 *
 * ## 为什么 portal 到 body 再 fixed
 *
 * 面板祖先链上有造出 fixed 包含块的 transform，光 `position:fixed` 还是被裁在
 * 面板里（与上下文圆环、模型列表同一个病，同一个药）。打开时量一次按钮位置，
 * 换算成视口坐标后钉住。
 *
 * ## 条目
 *
 * 上传文件 + 四个工具，**只显示功能名**（2026-10 需求）。描述没有删，挂在
 * `title` / `aria-label` 上：菜单行要短，读屏与悬停仍然说清「它做什么」。
 */
import { useState } from "react"
import { createPortal } from "react-dom"
import { LUCIDE } from "../../lucide/icons"
import type { Translator } from "./ConfigCard"

export type ToolId = "clone" | "audit" | "skills" | "optimize"

/**
 * 菜单条目。第一项是**上传文件** —— `+` 在 opencode 里就是「往这条消息里加点东西」，
 * 而「加点东西」既包括附件也包括工具，所以两者共用同一个入口，不再各占一个按钮。
 */
const ITEMS: { id: ToolId | "upload"; icon: string; titleKey: string; descKey: string }[] = [
  { id: "upload", icon: "plus", titleKey: "ai2.upload", descKey: "ai2.uploadHint" },
  { id: "clone", icon: "scan-text", titleKey: "clone.title", descKey: "clone.hint" },
  { id: "audit", icon: "shield-check", titleKey: "audit.title", descKey: "audit.hint" },
  { id: "skills", icon: "layers", titleKey: "skill.title", descKey: "skill.hint" },
  { id: "optimize", icon: "sparkles", titleKey: "opt.title", descKey: "opt.hint" },
]

export default function AiToolsMenu({
  t,
  onPick,
  onUpload,
  skillCount,
  testId = "ai2-menu",
}: {
  t: Translator
  onPick: (id: ToolId) => void
  /** 选文件。真正的 `<input type=file>` 在宿主里（它要能 reset，才能重复选同一个文件） */
  onUpload: () => void
  /** 已勾选的约束条数：显示在菜单按钮上，让「我现在受几条约束」一眼可见 */
  skillCount: number
  testId?: string
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pos) {
      setPos(null)
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const W = 248
    const H = 64 + ITEMS.length * 46
    const left = Math.min(r.right + 8, (window.innerWidth || 1024) - W - 8)
    const top = Math.max(8, Math.min(r.top - 8, (window.innerHeight || 768) - H - 8))
    setPos({ left, top })
  }

  const Plus = LUCIDE["plus"]

  return (
    <div className="etd-ai2-menu">
      <button
        type="button"
        className={"etd-ai2-menu-btn" + (pos ? " on" : "")}
        aria-label={t("ai2.tools")}
        aria-expanded={!!pos}
        aria-haspopup="menu"
        title={t("ai2.tools")}
        onClick={toggle}
        data-testid={testId}
      >
        {Plus ? <Plus size={14} /> : <span aria-hidden="true">+</span>}
        {skillCount > 0 && <span className="etd-ai2-tool-n">{skillCount}</span>}
      </button>

      {pos &&
        createPortal(
          <>
            <div className="etd-ai2-menu-scrim" onClick={() => setPos(null)} aria-hidden="true" />
            <div className="etd-ai2-menu-pop" role="menu" style={{ left: pos.left, top: pos.top }}>
              <div className="etd-ai2-menu-head">{t("ai2.tools")}</div>
              {ITEMS.map((it) => {
                const Icon = LUCIDE[it.icon]
                return (
                  <button
                    key={it.id}
                    type="button"
                    role="menuitem"
                    className="etd-ai2-menu-item"
                    onClick={() => {
                      setPos(null)
                      if (it.id === "upload") onUpload()
                      else onPick(it.id)
                    }}
                    data-testid={testId + "-" + it.id}
                    title={t(it.descKey)}
                  >
                    <span className="etd-ai2-menu-i" aria-hidden="true">
                      {Icon ? <Icon size={15} /> : null}
                    </span>
                    {/* 只显示功能名（需求 2026-10）。描述留在 `descKey` 上是为了
                        `aria-label`/tooltip 与将来的命令面板 —— 菜单本身不再铺第二行。 */}
                    <span className="etd-ai2-menu-txt">
                      <b>
                        {t(it.titleKey)}
                        {it.id === "skills" && skillCount > 0 ? <i className="etd-ai2-menu-n">{skillCount}</i> : null}
                      </b>
                    </span>
                  </button>
                )
              })}
            </div>
            </>,
            document.body,
        )}
    </div>
  )
}
