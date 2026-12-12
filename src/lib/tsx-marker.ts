/**
 * TSX 源码标记 —— `htmlCode` 里区分「HTML 素材」与「TSX 源码」的**唯一**前缀。
 *
 * ## 为什么是这个前缀而不是一个字段
 *
 * `CanvasComp` 只有一个 `htmlCode: string`（不变量 1：元数据只在 `spec.ts` 声明一次，
 * 所以这里不能为了预览再加一个 `tsxCode` 字段）。于是约定：**带前缀 = TSX**，其余
 * 维持 `html`。3802 条 galaxy 素材全是自包含 HTML，一条字节都不用改。
 *
 * ## 为什么住在 `lib/` 而不是 `components/ReactPreviewFrame.tsx`
 *
 * `node.tsx`（渲染内核）要 import 它，而 `ReactPreviewFrame.tsx` 是个组件文件 ——
 * 组件文件导出非组件会让 `react-refresh/only-export-components` 报 warning，而
 * `pnpm verify` 要求零 warning。真相放在纯模块里，两边都不用将就。
 */

/** TSX 源码标记前缀。带换行：粘 TSX 的人不必记得补换行，也不必担心粘成 `import` 被吞。 */
export const TSX_MARKER = "ETD-RTX1\n";

export function isTsxCode(code: string): boolean {
  return code.startsWith(TSX_MARKER);
}

export function stripTsxMarker(code: string): string {
  return isTsxCode(code) ? code.slice(TSX_MARKER.length) : code;
}
