/**
 * 扫光类名。
 *
 * 为什么单独一个文件：`react-refresh/only-export-components` 禁止一个模块
 * 同时导出组件与普通常量（Fast Refresh 会整页失效），而本仓 lint 要求
 * **零 warning**。把常量挪出来，组件文件就只导出组件。
 *
 * 为什么**不**做成包装组件（上游 `GlareHover` 那样用 div 包住 children）：
 * 要挂扫光的都是**已经画好的卡片**（`.etd-theme`）。多包一层 div，那个按钮
 * 就不再是 `.etd-themes` 网格的直接子元素 —— `align-items:stretch` 与
 * `> * + *` 那类选择器全部错位。扫光靠自己的 `::before` 画，不需要包裹层。
 */

/** 扫光类名。样式在 `src/ui/fxbits.css`。 */
export const FX_GLARE = "etd-fxb-glare"

/** 把扫光类名拼进已有的 className 串（扫光在前，不遮住既有选择器）。 */
export function fxGlare(cls?: string): string {
  return cls ? `${FX_GLARE} ${cls}` : FX_GLARE
}
