/** 左侧 rail 的 tab 表：id / Lucide 图标名 / g11n 键。
 *  抽成纯逻辑模块的原因：仓库的 Lucide 子集只有 467 个且被裁剪过，
 *  图标名写错时 `LUCIDE[name]` 是 undefined、React 渲染成空且**不报错**。
 *  放进 src/lib 才能被 vitest 直接断言（覆盖率也只统计 src/lib）。
 *  改这个文件时请顺手跑 `src/components/railTabs.test.ts`。 */
export interface RailTab {
  id: string
  /** 必须是 LUCIDE_NAMES 里真实存在的名字 */
  icon: string
  labelKey: string
  /** 固定贴在侧边栏底部 */
  pinned?: boolean
}

export const RAIL_TABS: RailTab[] = [
  { id: "parts", icon: "box", labelKey: "palette.parts" },
  { id: "layers", icon: "layers", labelKey: "palette.layers" },
  { id: "anims", icon: "sparkles", labelKey: "palette.anims" },
  { id: "theme", icon: "palette", labelKey: "palette.theme" },
  { id: "checks", icon: "shield-check", labelKey: "lint.title" },
  // 「AI 开发对话」是**左侧栏的一个分区**，不是右栏另开一列：
  // 右栏是属性检查器的地盘（改选中组件），把聊天塞进去会让两块互不相干的
  // 信息轮流抢同一列 —— 而且切 AI 时检查器整个消失，用户回不来。
  { id: "ai", icon: "bot", labelKey: "rail.ai" },
  // 「多人协作」同样是左侧栏分区：开房间、看成员、改角色都发生在「我正在改这个工程」
  // 的语境里，浮在右下角的那张小卡没有这个上下文。
  { id: "collab", icon: "users", labelKey: "collab.title" },
  { id: "lib", icon: "layout-grid", labelKey: "palette.library" },
  // 「设置」贴在「关于」上方：两个都是常驻入口，用户不该为改个偏好去命令面板翻
  { id: "settings", icon: "sliders-horizontal", labelKey: "palette.settings", pinned: true },
  { id: "about", icon: "circle-help", labelKey: "palette.about", pinned: true },
]

/** 底部固定项（设置、关于）之前的分隔线位置：插在最后一个非 pinned 项之后 */
export const FIRST_PINNED = RAIL_TABS.findIndex((t) => t.pinned)

export function railTabOf(id: string): RailTab | null {
  return RAIL_TABS.find((t) => t.id === id) || null
}