/** 动效语义分组：让 50+ 条动效可扫读，而不是一条长列表 */
export type AnimGroupKey = "entrance" | "emphasis" | "loop" | "special"

export interface AnimGroup {
  key: AnimGroupKey
  ids: string[]
}

export const ANIM_GROUPS: AnimGroup[] = [
  {
    key: "entrance",
    ids: ["fadeIn", "slideUp", "slideDown", "slideLeft", "slideRight", "zoomIn", "zoomOut", "pop", "blurIn", "riseIn", "dropIn", "scaleX", "skewIn", "rotateIn", "foldIn", "roll", "shutter", "snow"],
  },
  {
    key: "emphasis",
    ids: ["bounce", "bounceSoft", "shake", "wiggle", "swing", "tada", "heartbeat", "flash", "glow", "neon", "jelly", "rubber", "pulse", "pulseSoft", "elastic", "spring"],
  },
  {
    key: "loop",
    ids: ["float", "floatY", "spin", "spinSlow", "breathe", "wave", "gradient", "hue", "marquee", "shimmer", "blink", "typing", "tilt"],
  },
  {
    key: "special",
    ids: ["flip", "flipX", "ripple", "sparkle", "none"],
  },
]

/** 收录在分组里的动效 id 集合（用于完整性校验） */
export const GROUPED_ANIM_IDS: string[] = ANIM_GROUPS.flatMap((g) => g.ids)

/** 天然适合循环播放的动效（拖入/套用时自动开启 loop） */
export const LOOP_ANIM_IDS: string[] = [
  "float",
  "floatY",
  "spin",
  "spinSlow",
  "breathe",
  "wave",
  "gradient",
  "hue",
  "marquee",
  "shimmer",
  "blink",
  "typing",
  "glow",
  "neon",
  "ripple",
  "heartbeat",
  "pulse",
  "pulseSoft",
  "sparkle",
]

export const isLoopAnim = (id: string): boolean => LOOP_ANIM_IDS.includes(id)
