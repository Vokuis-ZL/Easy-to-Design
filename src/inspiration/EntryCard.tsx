import { memo, useCallback, useEffect, useRef, useState } from "react"
import type { RegistryItem } from "@/lib/registry/raw"
import { LUCIDE } from "../lucide/icons"
import { useG11n } from "../components/g11n-context"

/**
 * Re-enable pointer events on the handful of real controls a demo may contain.
 *
 * The stage is `pointer-events-none` so that hover-to-play and click-to-open do not
 * fight each other. Without this, a demo's own `<button>` would be dead. Scoped to
 * interactive tags rather than `[data-etd-control]` because the demos are third-party
 * and cannot be asked to annotate themselves.
 */
const DEMO_CONTROLS = [
  "[&_button]:pointer-events-auto",
  "[&_a]:pointer-events-auto",
  "[&_input]:pointer-events-auto",
  "[&_select]:pointer-events-auto",
  "[&_textarea]:pointer-events-auto",
  "[&_label]:pointer-events-auto",
  "[&_summary]:pointer-events-auto",
  "[&_details]:pointer-events-auto",
].join(" ")

export interface EntryCardProps {
  item: RegistryItem
  /** `zh` shows the English name as secondary text and vice versa. */
  locale: "zh" | "en"
  compact?: boolean
  onOpen: (item: RegistryItem) => void
  /**
   * Drag a demo onto the canvas. Optional: absent means the card is preview-only.
   *
   * Called on a *confirmed* drag (past `DRAG_SLOP`), not on pointerdown — the host owns the
   * slop logic because it owns the drag session and the ghost. The demo element is passed
   * already located, so the host does not have to know this component's DOM shape.
   */
  onDragDemo?: (e: React.PointerEvent, demo: HTMLElement | null, name: string) => void
  /**
   * 「复制名称」与「引用」两个动作。**由宿主提供**，与 `LibDetail` 的 `onCopy` 同一套约定。
   *
   * 为什么不在卡片里直接做：复制要过 `platform.writeClipboard`（webview 没有安全上下文），
   * 反馈要过 `useToast()`，而 `useToast()` 在没有 Provider 的渲染里会 throw —— 卡片是被
   * 单独渲染的（`EntryCard.test.tsx` 就是裸挂一个），把宿主依赖塞进来等于让测试环境必须
   * 背一个 ToastProvider。所以这里只留两个出口，逻辑在 `InspirationLibrary` 里一份。
   */
  onCopyName?: (name: string) => void
  onRef?: (name: string) => void
}

/** How far outside the viewport a demo is still allowed to mount. */
const ROOT_MARGIN = "400px"

/**
 * Mount the demo only while the card is near the viewport.
 *
 * ── Why this is the whole performance story ──
 * Rendering all 373 motion entries at once was measured at a **median frame of 50.1 ms
 * (~20 fps)** with 38 `blur(40px)` layers and 14 canvases repainting simultaneously. The
 * card list is not the cost — the *live demos* are, and 350 of them are off-screen
 * animating for nobody. No amount of GPU tuning fixes that: there is nothing to composite.
 *
 * So: keep every card in the DOM (the scrollbar length, the grid and the scroll maths all
 * stay correct), but only mount the demo subtree when the card is close to view. A
 * placeholder of the exact same height holds the slot, so nothing reflows on scroll.
 *
 * `rootMargin` buys hysteresis for free: the demo mounts 400px *before* it is needed and
 * unmounts 400px after it is not, so fast scrolling never shows an empty frame. `once`
 * stays false — scrolling back up must re-mount, which is the point.
 */
function useNearViewport<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = ref.current
    // No IntersectionObserver (very old WebView, or a non-DOM test env): mount everything.
    // Degrading to "slow but correct" beats degrading to "blank cards".
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) setNear(e.isIntersecting)
      },
      { rootMargin: ROOT_MARGIN },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return [ref, near]
}

const IcoCopyName = LUCIDE["file-text"]
const IcoRef = LUCIDE["at-sign"]

function EntryCardInner({ item, locale, compact, onOpen, onDragDemo, onCopyName, onRef }: EntryCardProps) {
  const { t } = useG11n()
  const [playKey, setPlayKey] = useState(0)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const [stageRef, near] = useNearViewport<HTMLDivElement>()
  const primary = locale === "zh" ? item.name.zh : item.name.en
  const secondary = locale === "zh" ? item.name.en : item.name.zh

  const replay = useCallback(() => setPlayKey((n) => n + 1), [])

  /**
   * Hand the *mounted demo element* to the host, which serializes it.
   *
   * The stage holds one child: the demo wrapper, whose own child is the demo root. We reach
   * for that root rather than the stage itself, because the stage is our fixed-size box
   * (h-28/h-40) — serializing it would freeze the demo at card-preview size instead of at the
   * size it wants to be on the canvas.
   *
   * `null` when the demo is not mounted (scrolled far away) or the host opted out. The host
   * must treat that as "not draggable", not as "drag an empty box".
   */
  const onStagePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!onDragDemo || e.button !== 0) return
      const demo = stageRef.current?.querySelector<HTMLElement>(":scope > div > *") ?? null
      onDragDemo(e, demo, primary)
    },
    [onDragDemo, stageRef, primary],
  )

  /** Only replay when focus enters the card itself, not between a demo's own controls. */
  const onFocusCapture = useCallback(() => {
    const active = frameRef.current?.contains(document.activeElement)
    if (active) replay()
  }, [replay])

  return (
    <div className="group relative">
      <div
        ref={frameRef}
        className="atlas-frame flex w-full flex-col overflow-hidden transition-colors duration-200 group-hover:border-line-strong group-focus-within:border-line-strong"
      >
        {/* `ref` on the stage, not the frame: the stage is what has to be measured, and
            measuring the frame would work too but couples the two for no gain. */}
        <div
          ref={stageRef}
          onPointerDown={onStagePointerDown}
          className={`atlas-stage relative flex items-center justify-center border-b border-line ${
            compact ? "h-28" : "h-40"
          } ${onDragDemo ? "cursor-grab active:cursor-grabbing" : ""}`}
          style={{ overflow: "hidden" }}
        >
          {near ? (
            <div
              key={playKey}
              className={`pointer-events-none flex h-full w-full items-center justify-center transition-transform duration-300 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.015] ${DEMO_CONTROLS}`}
            >
              <item.demo />
            </div>
          ) : (
            /* Same box, no demo. Reserves the slot so the grid never reflows on scroll. */
            <div className="h-full w-full" aria-hidden />
          )}
          {/* Bottom fade so a tall demo dissolves instead of hard-clipping. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
            style={{
              background: "linear-gradient(to top, var(--atlas-bg-alt), transparent)",
            }}
          />
        </div>

        <div className="flex flex-1 flex-col gap-1.5 px-3.5 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[13px] font-medium text-fg transition-colors duration-150 group-hover:text-primary">
              {primary}
            </span>
            <span className="shrink-0 font-mono text-[10px] text-subtle">{secondary}</span>
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-subtle">
            {locale === "zh" ? item.description.zh : item.description.en}
          </p>
          <div className="mt-auto flex items-center justify-between pt-1 font-mono text-[10px] text-subtle">
            <span className="truncate">{item.category}</span>
            <span className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              {item.engines.join(" · ")}
            </span>
          </div>
        </div>
      </div>

      {/*
        The hit area is a sibling `<button>`, not a wrapper — that is what makes it legal for
        a demo to nest its own buttons (the frame stays a `div`).

         It is sized with explicit `top/left/w-full/h-full`, **not** `inset-0`.
        `inset-0` on an absolutely positioned element with no content resolved to
        `top/left/right/bottom: 0px` yet still laid out at **28px tall** — the UA button's
        intrinsic height. Two user-visible bugs came from that one line:
          · the button painted a 28px bar across the top of every card, which read as a
            small rectangle nested inside the card
          · clicking anywhere else on the card missed the button entirely, so the
            enlarged preview never opened
        Spelled out longhand it cannot silently shrink again. `bg-transparent`/`border-0`
        keep it from painting at all, so even a future sizing mistake stays invisible.
      */}
      <button
        type="button"
        aria-label={primary}
        className="absolute top-0 left-0 z-0 h-full w-full cursor-pointer border-0 bg-transparent p-0"
        style={{ borderRadius: "inherit" }}
        onClick={() => onOpen(item)}
        onPointerEnter={replay}
        onFocusCapture={onFocusCapture}
      />

      {/*
        「复制名称」+「引用」：两条通往 AI 的路。
        复制名称是因为用户看得懂的是名字，不是 id —— 他要拿这个名字去告诉 AI
        「把这个组件加进项目」；引用则直接把手递过去。

         DOM 顺序是契约，不是排版：这个按钮簇**必须排在命中按钮之后**。
        `EntryCard.test.tsx` 用 `container.querySelector("button")` 认命中按钮
        （「inset-0 只长到 28px」那条用例就锚在这个查询上），卡片里多一个更早的
        <button> 会让它改认簇里的图标按钮，那条守卫立刻变成恒绿。
        层叠靠 `z-10`，不靠 DOM 顺序 —— 命中按钮是 `z-0`。
      */}
      {onCopyName || onRef ? (
        <div className="absolute top-1.5 right-1.5 z-10 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
          {onCopyName ? (
            <button
              type="button"
              aria-label={t("library.copyName")}
              title={t("library.copyName")}
              onClick={() => onCopyName(primary)}
              className="flex size-6 items-center justify-center rounded-sm border border-line bg-bg/85 text-subtle transition-colors duration-150 hover:bg-bg hover:text-fg focus-visible:opacity-100"
            >
              <IcoCopyName size={12} />
            </button>
          ) : null}
          {onRef ? (
            <button
              type="button"
              aria-label={t("library.ref")}
              title={t("library.refHint")}
              onClick={() => onRef(primary)}
              className="flex size-6 items-center justify-center rounded-sm border border-line bg-bg/85 text-subtle transition-colors duration-150 hover:bg-bg hover:text-fg focus-visible:opacity-100"
            >
              <IcoRef size={12} />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export const EntryCard = memo(EntryCardInner)
