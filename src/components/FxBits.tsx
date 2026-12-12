/**
 * ETD 外壳用的微交互组件。
 *
 * 这个文件**只做一件事**：把 vendored 副本的默认参数换成本仓的语义令牌，
 * 并集中「哪些交互点带反馈」这一个决定 —— 让 `<Toolbar>` / `<AiLiveOverlay>`
 * 里出现的不是 `<ClickSpark/>` 裸组件，而是「这个按钮带火花」这层语义。
 *
 * 扫光不走这里：它是一个类名（`fxbits/glare-class.ts` 的 `fxGlare`），
 * 因为挂扫光的卡片都是**已经画好的**（`.etd-theme`），包一层 div 会让它
 * 不再是 `.etd-themes` 网格的直接子元素。
 *
 *  用法（挂到**已存在**的按钮上，不新增任何交互面）：
 * ```tsx
 * <button className="etd-btn etd-btn-primary">
 *   <FxSpark />
 *   {t("toolbar.export")}
 * </button>
 * ```
 */

import ClickSpark from "../fxbits/ClickSpark/ClickSpark"

/**
 * 按钮按下时炸出的一圈短线。
 *
 *  宿主按钮必须 `position:relative` —— `.etd-btn` / `.etd-iconbtn` 的那条
 *   `position:relative` 由 `src/ui/shell.css` 提供（`fxbits.css.test.ts`
 *   守着它不在时被删掉）。没有它，覆盖层会退化成相对文档定位，
 *   火花会画在按钮外面很远的地方。
 *
 * `:disabled` 的按钮点不动，覆盖层也就永远不触发 —— 无需额外处理。
 */
export function FxSpark() {
  return <ClickSpark />
}
