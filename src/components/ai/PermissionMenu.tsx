/**
 * 模型访问权限下拉 —— 照 opencode 的三档（`ask` / `allow` / `deny`），
 * 语义在 `permission.ts`（那里是纯逻辑 + 注释）。
 *
 * ## 放在输入框旁边，而不是设置面板里
 *
 * opencode 把它放在 composer 里（`packages/app/src/session/requests/
 * session-permission-dock.tsx`）。理由很实在：**权限是「这一次要不要让它动手」
 * 的决定，不是应用设置**。放进设置面板意味着用户改了之后要想「这什么时候生效」，
 * 而放在输入框旁边，改完立刻作用于下一次发送，中间没有距离。
 *
 * ## 一个下拉还是三个
 *
 * 一个。ETD 只有一个真正需要授权的动作：**改用户的画布**（`write`）。
 * opencode 要按能力分档是因为它有 bash / websearch / edit 等一堆工具；
 * 这里先有一档（`permission.ts` 的 entries 结构已经能表达多档，
 * 加能力时只是多一行数据，不是多一套机制 —— 这是 YAGNI，不是偷懒）。
 */
import { useState } from "react"
import { createPortal } from "react-dom"
import {
  ASK_KEY,
  LIST_KEY,
  PERMISSION_ACTIONS,
  READ_KEY,
  WRITE_KEY,
  resolvePermission,
  setPermission,
  type PermissionAction,
  type PermissionEntries,
} from "./permission"
import type { Translator } from "./ConfigCard"

/** 下拉里的四行（spec 六：write/read/list/ask）。顺序 = 重要度。 */
const PERM_KEYS: { key: string; testid: string }[] = [
  { key: WRITE_KEY, testid: "write" },
  { key: READ_KEY, testid: "read" },
  { key: LIST_KEY, testid: "list" },
  { key: ASK_KEY, testid: "ask" },
]

/** 浮层视口宽度 ≈ 四行 key + 三档按钮的最自然宽度。 */
const POP_W = 260

interface Props {
  entries: PermissionEntries
  onChange: (next: PermissionEntries) => void
  t: Translator
}

export default function PermissionMenu({ entries, onChange, t }: Props) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const cur = resolvePermission(entries, WRITE_KEY)

  /* 浮层 portal 到 body + fixed 定位（与 SessionMenu 同一做法）：
     absolute 会锚到 `.etd-ai2-stage`（最近的 positioned 祖先），
     `bottom: 100%` 把它顶出面板、被 dock 的 overflow 裁掉 —— 用户看到的就是错位。 */
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pos) {
      setPos(null)
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const W = Math.min(POP_W, (window.innerWidth || 1024) - 24)
    /* top 给按钮上方一点，浮层再用 translateY(-100%) 锚到下边 —— 向上展开 */
    setPos({
      left: Math.max(12, Math.min(r.left - 8, (window.innerWidth || 1024) - W - 12)),
      top: Math.max(12, r.top - 6),
    })
  }

  const pick = (key: string, a: PermissionAction) => {
    onChange(setPermission(entries, key, a))
    if (a === "allow" || a === "deny") setPos(null)
  }

  return (
    <div className="etd-ai2-perm" data-testid="ai2-perm">
      <button
        type="button"
        className={"etd-ai2-perm-btn perm-" + cur}
        aria-haspopup="listbox"
        aria-expanded={!!pos}
        aria-label={t("ai2.perm.label")}
        onClick={toggle}
        data-testid="ai2-perm-btn"
      >
        <span className="etd-ai2-perm-dot" aria-hidden="true" />
        {t("ai2.perm." + cur)}
        <span className="etd-ai2-perm-caret" aria-hidden="true" />
      </button>
      {pos &&
        createPortal(
          <>
            <div className="etd-ai2-perm-scrim" onClick={() => setPos(null)} aria-hidden="true" />
            <div
              className="etd-ai2-perm-pop"
              role="listbox"
              aria-label={t("ai2.perm.label")}
              style={{ left: pos.left, top: pos.top }}
            >
              {PERM_KEYS.map(({ key, testid }) => {
                const curKey = resolvePermission(entries, key)
                return (
                  <div key={key} className="etd-ai2-perm-keyrow" data-testid={"ai2-perm-key-" + testid}>
                    <span className="etd-ai2-perm-key">{t("ai2.perm.key." + testid)}</span>
                    <span className="etd-ai2-perm-acts">
                      {PERMISSION_ACTIONS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          role="option"
                          aria-selected={a === curKey}
                          className={"etd-ai2-perm-item perm-" + a + (a === curKey ? " on" : "")}
                          onClick={() => pick(key, a)}
                          data-testid={"ai2-perm-" + testid + "-" + a}
                        >
                          <b>{t("ai2.perm." + a)}</b>
                        </button>
                      ))}
                    </span>
                  </div>
                )
              })}
              <div className="etd-ai2-perm-hint">{t("ai2.perm.fourHint")}</div>
            </div>
          </>,
          document.body,
        )}
    </div>
  )
}
