import { useCallback, useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"

/**
 * 浮层的「延迟卸载」包装（M14）。
 *
 * 为什么必须有它：CSS 只能给**还存在**的元素做动画 —— React 一旦把浮层从树上摘掉，
 * 关闭动画就永远没有机会播（改前仓库里只有入场 `etd-float-in`，关闭是瞬间消失）。
 * 所以退出态必须由 React 侧多留 `delay` 毫秒。
 *
 * 设计要点（决定了它只改宿主 3 行、一个子组件都不用动）：
 *   · 动画挂在**子元素**上（`.etd-fx-closing > *`），不是挂在这个包装 div 上 ——
 *     浮层的根是 `position:fixed`，而**祖先只要 opacity < 1 就会变成 fixed 的包含块**，
 *     在包装上做淡出会把浮层的定位整个搞错。用后代选择器就没有这个问题。
 *   · 包装 div 本身是零尺寸静态元素，不参与布局，也不引入新的层。
 *   · `close` 由本组件提供：子组件照旧调 `close()`，这里先切成 closing 态，
 *     `delay` 之后再真正 unmount（调用宿主的 `onClose`）。
 *
 *  定时器 id **不进 ref**、也不在渲染期读 ref：改成"状态驱动 + effect 里挂定时器"之后，
 *    清理是自动的（effect 的返回值），渲染期一次 ref 都不碰 ——
 *    `react-hooks/refs` 会把"渲染期传递一个碰 ref 的回调"判成**错误**（不是警告）。
 *    唯一保留的 ref 是 `onCloseRef`：`onClose` 的身份每次父组件渲染都变，
 *    effect 若依赖它，父组件一重渲染就把关闭定时器重置，浮层**永远关不掉**。
 *    所以用 ref 存最新值、effect 只依赖 `closing`。
 *
 *  减弱动效下仍会等 `delay` 毫秒，但那段时间包装被 `visibility:hidden` 立刻藏掉
 *    （见 floats.css），用户看到的是"和以前一样瞬间关闭"，不会留一个残影。
 */
export default function FloatFx({
  open,
  onClose,
  delay = 180,
  children,
}: {
  open: boolean
  onClose: () => void
  delay?: number
  children: (close: () => void) => ReactNode
}) {
  const [closing, setClosing] = useState(false)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!closing) return
    const t = window.setTimeout(() => {
      setClosing(false)
      onCloseRef.current()
    }, delay)
    return () => window.clearTimeout(t)
  }, [closing, delay])

  const close = useCallback(() => setClosing(true), [])

  if (!open && !closing) return null
  return <div className={closing ? "etd-fx-closing" : "etd-fx"}>{children(close)}</div>
}
