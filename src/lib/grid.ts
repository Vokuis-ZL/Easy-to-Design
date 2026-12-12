/**
 * 网格布局数学（纯函数，可在无布局环境的 jsdom 中单测）。
 * 支持两种行高模式：
 *  - 固定行高：直接给 itemHeight
 *  - 自适应行高：给 aspect + extraHeight，行高随列宽变化（卡片随侧栏宽度缩放）
 */

export interface GridLayoutInput {
  count: number
  width: number
  /** 固定行高；提供 aspect 时被忽略 */
  itemHeight: number
  gap: number
  minColWidth: number
  overscan: number
  scrollTop: number
  viewportHeight: number
  /** 媒体区宽高比（width / height），用于让行高随列宽自适应 */
  aspect?: number
  /** 卡片中非媒体区的高度（标题 + 操作区） */
  extraHeight?: number
  /** 行高上限，避免超宽容器下单张卡片过高 */
  maxItemHeight?: number
}

export interface GridLayoutResult {
  cols: number
  colWidth: number
  /** 实际使用的行高（自适应模式下由列宽推导） */
  itemHeight: number
  rows: number
  totalHeight: number
  startIndex: number
  endIndex: number
}

export function gridLayout(input: GridLayoutInput): GridLayoutResult {
  const { count, gap, minColWidth, overscan } = input
  const width = input.width > 0 ? input.width : minColWidth
  const cols = Math.max(1, Math.floor((width + gap) / (minColWidth + gap)))
  const colWidth = (width - gap * (cols - 1)) / cols

  let itemHeight = input.itemHeight
  if (input.aspect && input.aspect > 0) {
    const media = colWidth / input.aspect
    itemHeight = Math.round(media + (input.extraHeight || 0))
    if (input.maxItemHeight) itemHeight = Math.min(itemHeight, input.maxItemHeight)
  }
  itemHeight = Math.max(1, itemHeight)

  const rows = Math.ceil(count / cols)
  const totalHeight = rows > 0 ? rows * itemHeight + (rows - 1) * gap : 0
  if (count === 0) {
    return { cols, colWidth, itemHeight, rows: 0, totalHeight: 0, startIndex: 0, endIndex: -1 }
  }

  const rowH = itemHeight + gap
  const first = Math.min(Math.max(0, Math.floor(input.scrollTop / rowH)), Math.max(0, rows - 1))
  const visible = Math.ceil((input.viewportHeight || itemHeight) / rowH)
  const startRow = Math.max(0, first - overscan)
  const endRow = Math.min(rows - 1, first + visible + overscan)
  const startIndex = Math.min(startRow * cols, Math.max(0, count - 1))
  const endIndex = Math.min(count - 1, (endRow + 1) * cols - 1)
  return {
    cols,
    colWidth,
    itemHeight,
    rows,
    totalHeight,
    startIndex,
    endIndex: endIndex < startIndex ? startIndex - 1 : endIndex,
  }
}
