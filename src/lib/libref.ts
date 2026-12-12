/**
 * 灵感库 → AI 输入框的「引用」通道。
 *
 * ## 要解决的
 *
 * 卡片上有一个「引用」按钮：点了要把 `@<条目名> ` 塞进 AI 输入框并把 AI 面板叫出来。
 * 但两件事分属两个互不相识的子树 —— 卡片在 `Library`（`z-index:80` 的整屏浮层）里，
 * AI 面板在 `App` 的右栏里，**没有一个共同的祖先能同时持有它们的状态**。
 * 而且 AI 面板此刻还没有挂载点（由另一条线接线），所以这里只能给出出口，不能给接线。
 *
 * ## 为什么是模块级
 *
 * AGENTS.md「组件会卸载的状态」：灵感库一关卡片组件就整个卸载，
 * 放进 `useState` 的话「用户刚点的那个引用」会跟着蒸发 —— 用户点了引用、面板开了、
 * 输入框是空的，没有任何报错。
 *
 * ## 用法
 *
 * ```ts
 * // 卡片侧（任何组件）
 * requestLibRefusal(name)
 * // AI 侧接线：订阅 → 展开面板、把 takePendingLibRefusal() 的结果写进输入框
 * useEffect(() => onLibRefusal(() => insert(takePendingLibRefusal() ?? "")), [])
 * ```
 *
 *  名字里的 `Refusal` 是既有拼写（接线契约的一部分），语义是「引用/拒绝」，
 * 别当成拼错顺手改掉 —— 两边是同一个符号。
 */

/** 待处理的引用名。存名字而不是存 React 元素：它要活过卡片组件的卸载。 */
let pending: string | null = null

const handlers = new Set<(name: string) => void>()

/**
 * 卡片点了「引用」。**先把名字存下来再通知**：
 * 处理器是同步调用的，它可能在 `takePendingLibRefusal()` 之前就重渲染，
 * 顺序反了这次引用就丢了。
 */
export function requestLibRefusal(name: string): void {
  pending = name
  for (const h of Array.from(handlers)) h(name)
}

/** 订阅。返回退订函数，`useEffect` 直接当 cleanup 用。 */
export function onLibRefusal(handler: (name: string) => void): () => void {
  handlers.add(handler)
  return () => {
    handlers.delete(handler)
  }
}

/**
 * 取走待处理的引用名并清空。
 * **取一次就没了** —— 重复插同一个 `@名字 ` 会让 AI 收到两条一模一样的指令。
 * 处理器也可以不订阅、只靠这个在挂载时补取（面板是后才展开的）。
 */
export function takePendingLibRefusal(): string | null {
  const v = pending
  pending = null
  return v
}

/** 测试复位：模块级状态会漏到下一个用例里（同 `resetLibView` 的理由）。 */
export function __resetLibRefusalForTest(): void {
  pending = null
  handlers.clear()
}