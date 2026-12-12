import type { ReactNode } from 'react'

/**
 * 动效 demo 的两个小工具（原本放在 `content/sites/kit.tsx`）。
 *
 * 站点内容层（60fps / Awwwards / MotionSites）已整体移除，但 `content/motion/shaders.tsx`
 * 仍需要这两个工具，所以把**只有它用得到的**那部分搬到这里，不再挂在已删除的目录下。
 * 放在 `lib/` 而不是 `content/` 是有意的：`registry/raw.ts` 用
 * `import.meta.glob('../../content/**\/*.tsx')` 扫内容文件，`lib/` 不会被扫进去。
 */

/** 铺满舞台的容器：负责底色与裁剪，内容自己用 absolute / flex 排。 */
export function Stage({ bg, children }: { bg: string; children?: ReactNode }) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 0,
        background: bg,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </div>
  )
}

/**
 * 注入一段 `@keyframes`。
 *
 * 用 `<style>` 的文本子节点（而不是 dangerouslySetInnerHTML）：`serializeDemo`
 * 会把这段样式连同 demo 的 DOM 一起快照下来，拖到画布后动画仍在跑。
 */
export function KF({ css }: { css: string }) {
  return <style>{css}</style>
}
