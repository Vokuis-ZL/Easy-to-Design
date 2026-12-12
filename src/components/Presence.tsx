/**
 * 在场层的两块界面：**头像**（顶栏）与**光标 / 选中环**（画布）。
 *
 * ## 为什么和 `presence.ts` 分开
 *
 * 那个文件是纯状态 + 节流发送（能在 node 里测），这里是渲染。第二块必须在
 * `.etd-world` **内部** —— 它和 `.etd-frame` / `.etd-comp` 共用同一套
 * `translate(view) scale(z)`，光标与组件才在结构上不可能错位
 * （同 `Canvas.tsx` 度量片的理由）。
 *
 * ## 光标尺寸必须抵消缩放
 *
 * `.etd-world` 上有 `--inv-z`（缩放的倒数）。光标是**屏幕像素级**的装饰：
 * 跟着 3× 缩放一起放大会变成一个巨大的箭头，缩到 0.25× 又看不见。
 * 所以 `transform: scale(var(--inv-z))` + `transform-origin: 0 0`。
 *
 * ## 这个文件只导出组件
 *
 * `react-refresh/only-export-components`：混导出 hook / 纯函数会让热更新整块重挂
 * （在场表是模块级状态，重挂一次就丢），所以两个 `useSyncExternalStore` 包装留成
 * 内部函数。
 */
import { useEffect, useSyncExternalStore } from "react"
import { useG11n } from "./g11n-context"
import { useStore } from "../store/context"
import {
  getFollowing,
  getPeers,
  peerHue,
  setFollowing,
  subscribePresence,
  type PeerPresence,
} from "../lib/presence"
import "../ui/collab.css"

function usePeers(): PeerPresence[] {
  return useSyncExternalStore(subscribePresence, getPeers, getPeers)
}

function useFollowing(): string | null {
  return useSyncExternalStore(subscribePresence, getFollowing, getFollowing)
}

/** 名字首字（中英日韩都能取）：空名字退回一个中点，避免空气泡。 */
function initial(name: string): string {
  const s = name.trim()
  return s ? Array.from(s)[0].toUpperCase() : "·"
}

/**
 * 顶栏头像组。最多画 4 个，其余收成一个 `+N` —— 房间上限 32 人，
 * 全画出来会把工具栏挤爆，而「还有几个人」不需要每张脸。
 *
 * 点某人 = 跟随他的视图（再点一次取消）。当前跟随的人有一圈实心描边。
 */
export function PresenceAvatars() {
  const peers = usePeers()
  const following = useFollowing()
  const { t } = useG11n()
  if (!peers.length) return null
  const shown = peers.slice(0, 4)
  return (
    <div className="etd-collab-avs" role="group" aria-label={t("collab.members")}>
      {shown.map((p) => {
        const on = following === p.id
        return (
          <button
            key={p.id}
            type="button"
            className="etd-collab-av"
            data-follow={on ? "true" : "false"}
            style={{ ["--av-hue" as string]: peerHue(p.id) }}
            title={t(on ? "collab.followStop" : "collab.followName", { name: p.name })}
            aria-pressed={on}
            onClick={() => setFollowing(on ? null : p.id)}
          >
            {initial(p.name)}
          </button>
        )
      })}
      {peers.length > shown.length && <span className="etd-collab-av-more">+{peers.length - shown.length}</span>}
    </div>
  )
}

/**
 * 画布里的光标与选中环。挂在 `.etd-world` 里，用**世界坐标**定位。
 *
 * 只画「和我同一屏」的人：跨屏的光标会落在一块不存在的画布上，
 * 那不是协作信息，那是幻觉。同屏判定用 `page` 与 `doc.activePage`。
 */
export function PresenceLayer() {
  const peers = usePeers()
  const { doc } = useStore()
  const { t } = useG11n()
  const here = doc.pages.find((p) => p.id === doc.activePage)
  // 选中环要按 id 找组件 —— 每帧遍历一屏的组件表，屏规模是几十，不值得建索引。
  const rings = peers
    .filter((p) => p.page === doc.activePage && p.sel)
    .map((p) => {
      const c = here?.comps.find((x) => x.id === p.sel)
      if (!c || !here) return null
      return { p, x: here.x + c.x, y: here.y + c.y, w: c.w, h: c.h }
    })
    .filter((r): r is { p: PeerPresence; x: number; y: number; w: number; h: number } => !!r)

  return (
    <>
      {rings.map((r) => (
        <div
          key={"ring:" + r.p.id}
          className="etd-collab-ring"
          style={{
            left: r.x,
            top: r.y,
            width: r.w,
            height: r.h,
            ["--av-hue" as string]: peerHue(r.p.id),
          }}
        >
          <span className="etd-collab-ring-tag">{r.p.name}</span>
        </div>
      ))}
      {peers
        .filter((p) => p.page === doc.activePage)
        .map((p) => (
          <div
            key={"cur:" + p.id}
            className="etd-collab-cur"
            aria-hidden="true"
            style={{ left: p.x, top: p.y, ["--av-hue" as string]: peerHue(p.id) }}
          >
            <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true">
              {/* 指针形状：实心三角 + 白描边，深色画布上也读得出来。
                  `fill` 走 style 而不是呈现属性 —— 呈现属性里的 `var()` 不保证被解析。 */}
              <path
                d="M1 1 L1 15.2 L4.9 11.7 L7.3 16.6 L9.6 15.4 L7.3 10.7 L12.4 10.4 Z"
                style={{ fill: "hsl(var(--av-hue, 210) 78% 58%)" }}
                stroke="rgba(255,255,255,.9)"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            </svg>
            <span className="etd-collab-cur-tag">{p.name || t("collab.members")}</span>
          </div>
        ))}
    </>
  )
}

/**
 * 跟随：把视图拽到被跟随者的光标上。**渲染 null**，只做副作用 —— 单独成组件
 * 而不是 hook，是因为它需要 `view` / `stage` / `setView` 三个画布内部的引用，
 * 而本文件导出的必须是组件（见文件头）。
 *
 * 为什么是「跟着光标」而不是「跟着他的视口」：协议里只广播光标 ——
 * 广播每个人的 `view`（平移 + 缩放）意味着两台机器的缩放语义要完全一致，
 * 而缩放是个**本地偏好**（同一个组件，一个人 100% 看细节、一个人 50% 看整页）。
 * 跟着光标已经能回答用户唯一关心的问题：「他在看哪儿」。
 *
 * 本地一按下就停止跟随（与 Figma 一致，见 `Canvas` 的 `stageDown`）：
 * 一旦自己动起手来，镜头就该归自己。
 */
export function PresenceFollow(props: {
  view: { z: number }
  stage: React.RefObject<HTMLDivElement | null>
  setView: (v: { x: number; y: number }) => void
}) {
  const following = useFollowing()
  const peers = usePeers()
  const peer = peers.find((p) => p.id === following)
  const stage = props.stage
  const setView = props.setView
  const z = props.view.z
  // 只依赖 `peer.at`：位置每变一次就重新居中一次，本地改缩放不该触发重新居中。
  const at = peer?.at ?? 0
  const x = peer?.x ?? 0
  const y = peer?.y ?? 0
  useEffect(() => {
    if (!following || !at) return
    const el = stage.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setView({ x: r.width / 2 - x * z, y: r.height / 2 - y * z })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 见上：z 只该在「别人动了」时被读一次
  }, [following, at, x, y, stage, setView])
  return null
}
