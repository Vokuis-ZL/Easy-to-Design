/**
 * 「构建完成 → 把用户带回画布」的一次性信号。
 *
 * 为什么用模块而不是 props：AI 面板是左 dock 的一个 tab，持有 tab 状态的是 `Palette`。
 * 让 `AiStudio2` 直接调 `setTab` 就要把 tab 状态搬进 AI 面板 —— 那是第二份真相。
 * 这里只传一个方向的事件（AI → Palette），和 `lib/shellbus` 同一套形状。
 */
type Fn = () => void
let listener: Fn | null = null

export function onBuildApplied(fn: Fn): () => void {
  listener = fn
  return () => {
    if (listener === fn) listener = null
  }
}

export function emitBuildApplied(): void {
  listener?.()
}
