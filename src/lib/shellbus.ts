/**
 * 外壳事件总线 —— 让**标题栏的按钮**驱动**主区里那些浮层**。
 *
 * ## 为什么需要它
 *
 * 标题栏（含项目标签条与窗口控件）归 `Boot` 渲染，主区（含预览 / 导出 / 命令面板 /
 * 版本面板四个浮层的 state）归 `App`。这两者是一对父子，App 从 Boot 拿不到「顶栏点
 * 了导出」这个意图，Boot 也不该持有四个浮层的开关 —— 那会让每个浮层有两份 state，
 * 而两份 state 必然漂移（典型症状：顶栏「导出」按钮按了没反应，因为改的是另一份）。
 *
 * ## 为什么是事件而不是 props
 *
 * prop 要从 Boot 一路穿到 Toolbar、再从 App 一路穿回 Toolbar 的按钮 —— 中间还夹着
 * `ProjectTabs` 与 `WindowControls` 两个完全无关的组件。事件是一跳。
 *
 * ## 为什么不算「隐式耦合」
 *
 * 仓库里已经有这个形状：`App.tsx` 的命令面板用
 * `window.dispatchEvent(new Event("etd:open-file"))` 通知 Toolbar 的「打开」按钮。
 * 沿用它而不是另立一套。
 *
 * 事件名集中在这里声明，于是「有哪些外壳动作」是一张能读完的清单，而不是散落各处的
 * 字符串字面量（拼错一个不会报错，只是那个按钮永远不响应）。
 */

/** 顶栏按钮 → 主区浮层。 */
export type ShellEvent = "preview" | "export" | "command" | "versions"

const NAME = "etd:shell"

export function emitShell(event: ShellEvent): void {
  window.dispatchEvent(new CustomEvent(NAME, { detail: event }))
}

/**
 * 订阅。返回退订函数。
 *
 *  挂到 `window` 而不是某个 React 树上：订阅者是主区里那些状态的所有者，
 * 而它们（预览 / 导出 / 命令面板）是 App 的兄弟节点而不是子节点。挂在树上就得
 * 再造一个 Provider —— 为四个开关不值得。
 */
export function onShell(handler: (event: ShellEvent) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<ShellEvent>).detail)
  window.addEventListener(NAME, fn)
  return () => window.removeEventListener(NAME, fn)
}
