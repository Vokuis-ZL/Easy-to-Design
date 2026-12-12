/**
 * 检查器分区 —— 属性行式布局的可折叠分组（**只导出组件**）。
 *
 * 为什么需要它：
 * 改之前的 Inspector 是 **24 个平铺的 `.etd-row`**，从「文案/图标」一路排到
 * 「层级/显隐」，中间没有分组。结果是 x/y/w/h 这些**每秒都要碰**的属性，
 * 和「上传图片」「动画时长」这些偶尔才用的属性**在同一视觉层级**上 ——
 * 用户每次改尺寸都要在一屏无关控件里找那四个数字框。
 *
 * 分组后的规则（专业检查器的通用做法）：
 *   **最常用的常显（默认展开），不常用的默认折叠。**
 * 于是「内容 / 布局 / 外观 / 动效 / 交互」五组，一眼能扫完。
 *
 * 状态在 `lib/inspector-groups.ts`（模块级 + useSyncExternalStore），
 * 面板卸载不丢 —— 与灵感库的 `libview.ts` 同一条纪律。
 */
import { useSyncExternalStore, type ReactNode } from "react"
import {
  isGroupOpen,
  subscribeInsGroups,
  toggleInsGroup,
  type InsGroup,
} from "../lib/inspector-groups"

/** 订阅某一组的开合状态 */
function useOpen(g: InsGroup): boolean {
  return useSyncExternalStore(
    subscribeInsGroups,
    () => isGroupOpen(g),
    () => false,
  )
}

interface Props {
  group: InsGroup
  /** 分区标题。必须是**名词短语**，不要带冒号 */
  title: string
  /** 折叠时右侧的摘要，如「1280 × 720」或「进入」 */
  hint?: string
  children: ReactNode
}

export function InsSection({ group, title, hint, children }: Props) {
  const open = useOpen(group)

  return (
    <section className={"etd-ins-sec" + (open ? " open" : "")} data-group={group}>
      <button
        type="button"
        className="etd-ins-sec-head"
        aria-expanded={open}
        onClick={() => toggleInsGroup(group)}
      >
        <svg className="etd-ins-caret" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M9 18l6-6-6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="etd-ins-sec-title">{title}</span>
        {!open && hint ? <span className="etd-ins-sec-hint">{hint}</span> : null}
      </button>
      {/* 折叠时保留 DOM，用 grid-template-rows: 0fr ↔ 1fr 收起：
          这是唯一能过渡的 auto 值写法，且不像 display:none 那样丢焦点。 */}
      <div className="etd-ins-sec-body" aria-hidden={!open}>
        <div className="etd-ins-sec-inner">{children}</div>
      </div>
    </section>
  )
}