import type { AnimDef, DevicePreset, PartKind, ThemeKey } from "./types"
import { PALETTE_SPECS } from "./lib/spec"
export const uid = () => Math.random().toString(36).slice(2, 10)
export const THEMES: { key: ThemeKey; label: string; desc: string }[] = [
{ key: "glass", label: "液态玻璃", desc: "透明模糊高光" },
{ key: "clay", label: "新拟态", desc: "柔和浮雕阴影" },
{ key: "mui", label: "MUI 库", desc: "简洁方形质感" },
{ key: "wild", label: "狂野", desc: "渐变霓虹张力" }
]
export const DEVICES: DevicePreset[] = [
{ id: "p360", label: "手机 360x740", labelKey: "device.p360", w: 360, h: 740 },
{ id: "p390", label: "手机 390x844", labelKey: "device.p390", w: 390, h: 844 },
{ id: "p412", label: "手机 412x892", labelKey: "device.p412", w: 412, h: 892 },
{ id: "pad", label: "平板 768x1024", labelKey: "device.pad", w: 768, h: 1024 },
{ id: "lap", label: "笔记本 1280x800", labelKey: "device.lap", w: 1280, h: 800 },
{ id: "desk", label: "桌面 1440x900", labelKey: "device.desk", w: 1440, h: 900 },
{ id: "full", label: "大屏 1920x1080", labelKey: "device.full", w: 1920, h: 1080 },
{ id: "wide", label: "超宽 2560x1080", labelKey: "device.wide", w: 2560, h: 1080 }
]
export const PARTS: { kind: PartKind; label: string; w: number; h: number; text: string }[] = PALETTE_SPECS.map(
(s) => ({ kind: s.kind, label: s.label, w: s.w, h: s.h, text: s.text })
)
export const ANIMS: AnimDef[] = [
{ id: "none", label: "无动画" },
{ id: "fadeIn", label: "淡入" },
{ id: "slideUp", label: "底部上滑" },
{ id: "slideDown", label: "顶部下滑" },
{ id: "slideLeft", label: "右侧滑入" },
{ id: "slideRight", label: "左侧滑入" },
{ id: "zoomIn", label: "放大进入" },
{ id: "zoomOut", label: "缩小进入" },
{ id: "pop", label: "弹出" },
{ id: "bounce", label: "弹跳" },
{ id: "bounceSoft", label: "轻弹" },
{ id: "shake", label: "摇晃" },
{ id: "wiggle", label: "摆动" },
{ id: "swing", label: "摇摆" },
{ id: "tada", label: "欢呼" },
{ id: "pulse", label: "脉冲" },
{ id: "pulseSoft", label: "呼吸脉冲" },
{ id: "heartbeat", label: "心跳" },
{ id: "flash", label: "闪烁" },
{ id: "glow", label: "发光" },
{ id: "neon", label: "霓虹流光" },
{ id: "float", label: "悬浮" },
{ id: "floatY", label: "上下浮动" },
{ id: "spin", label: "旋转" },
{ id: "spinSlow", label: "慢旋转" },
{ id: "flip", label: "翻转" },
{ id: "flipX", label: "水平翻转" },
{ id: "roll", label: "滚动进入" },
{ id: "wave", label: "波浪" },
{ id: "jelly", label: "果冻" },
{ id: "rubber", label: "橡皮筋" },
{ id: "blurIn", label: "模糊显现" },
{ id: "riseIn", label: "升起" },
{ id: "dropIn", label: "落下" },
{ id: "scaleX", label: "横向展开" },
{ id: "skewIn", label: "斜切进入" },
{ id: "rotateIn", label: "旋转进入" },
{ id: "foldIn", label: "折叠展开" },
{ id: "shutter", label: "快门" },
{ id: "ripple", label: "涟漪" },
{ id: "gradient", label: "渐变流动" },
{ id: "shimmer", label: "微光扫过" },
{ id: "typing", label: "打字机" },
{ id: "blink", label: "眨眼" },
{ id: "marquee", label: "跑马灯" },
{ id: "hue", label: "色相轮转" },
{ id: "breathe", label: "呼吸" },
{ id: "tilt", label: "倾斜浮动" },
{ id: "elastic", label: "弹性" },
{ id: "spring", label: "弹簧" },
{ id: "sparkle", label: "闪耀" },
{ id: "snow", label: "雪落显现" }
]
export const AVATAR_PH = "data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27144%27 height=%27144%27><defs><linearGradient id=%27g%27 x1=%270%27 y1=%270%27 x2=%271%27 y2=%271%27><stop offset=%270%27 stop-color=%27%23333333%27/><stop offset=%271%27 stop-color=%27%23999999%27/></linearGradient></defs><rect width=%27144%27 height=%27144%27 rx=%2772%27 fill=%27url(%23g)%27/><circle cx=%2772%27 cy=%2758%27 r=%2726%27 fill=%27white%27 opacity=%270.9%27/><path d=%27M28 128c8-30 26-44 44-44s36 14 44 44%27 fill=%27white%27 opacity=%270.9%27/></svg>"
export const COVER_PH = "data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27600%27 height=%27340%27><defs><linearGradient id=%27g%27 x1=%270%27 y1=%270%27 x2=%271%27 y2=%271%27><stop offset=%270%27 stop-color=%27%23222222%27/><stop offset=%270.5%27 stop-color=%27%23777777%27/><stop offset=%271%27 stop-color=%27%23BBBBBB%27/></linearGradient></defs><rect width=%27600%27 height=%27340%27 fill=%27url(%23g)%27/><circle cx=%27120%27 cy=%2790%27 r=%2760%27 fill=%27white%27 opacity=%270.25%27/><circle cx=%27500%27 cy=%27260%27 r=%2790%27 fill=%27white%27 opacity=%270.2%27/><rect x=%2740%27 y=%27220%27 width=%27320%27 height=%2724%27 rx=%2712%27 fill=%27white%27 opacity=%270.85%27/><rect x=%2740%27 y=%27256%27 width=%27220%27 height=%2716%27 rx=%278%27 fill=%27white%27 opacity=%270.6%27/></svg>"
export const BG_PH = "data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%27680%27 height=%27440%27><defs><linearGradient id=%27g%27 x1=%270%27 y1=%270%27 x2=%271%27 y2=%271%27><stop offset=%270%27 stop-color=%27%23111111%27/><stop offset=%270.5%27 stop-color=%27%23444444%27/><stop offset=%271%27 stop-color=%27%23888888%27/></linearGradient></defs><rect width=%27680%27 height=%27440%27 fill=%27url(%23g)%27/><circle cx=%27560%27 cy=%2790%27 r=%27120%27 fill=%27white%27 opacity=%270.08%27/><circle cx=%27100%27 cy=%27360%27 r=%27140%27 fill=%27white%27 opacity=%270.06%27/></svg>"
export const ICONS: { k: string; g: string; c: string }[] = [
{ k: "home", g: "⌂", c: "导航" }, { k: "menu", g: "☰", c: "导航" }, { k: "back", g: "‹", c: "导航" }, { k: "next", g: "›", c: "导航" }, { k: "up", g: "∧", c: "导航" }, { k: "down", g: "∨", c: "导航" }, { k: "tabs", g: "▤", c: "导航" }, { k: "grid", g: "◫", c: "导航" }, { k: "more", g: "⋮", c: "导航" }, { k: "apps", g: "⋮⋮", c: "导航" }, { k: "compass", g: "◈", c: "导航" }, { k: "flag", g: "⚑", c: "导航" }, { k: "pin", g: "◉", c: "导航" }, { k: "route", g: "☍", c: "导航" },
{ k: "add", g: "+", c: "操作" }, { k: "close", g: "✕", c: "操作" }, { k: "check", g: "✓", c: "操作" }, { k: "edit", g: "✎", c: "操作" }, { k: "delete", g: "⌫", c: "操作" }, { k: "search", g: "⌕", c: "操作" }, { k: "done", g: "☑", c: "操作" }, { k: "undo", g: "⟲", c: "操作" }, { k: "redo", g: "⟳", c: "操作" }, { k: "refresh", g: "↻", c: "操作" }, { k: "save", g: "⛁", c: "操作" }, { k: "share", g: "⤴", c: "操作" }, { k: "send", g: "➤", c: "操作" }, { k: "copy", g: "⧉", c: "操作" }, { k: "cut", g: "✂", c: "操作" }, { k: "paste", g: "⎙", c: "操作" }, { k: "filter", g: "⧩", c: "操作" }, { k: "sort", g: "⇅", c: "操作" }, { k: "more_h", g: "⋯", c: "操作" }, { k: "expand", g: "⤢", c: "操作" },
{ k: "play", g: "▶", c: "媒体" }, { k: "pause", g: "⏸", c: "媒体" }, { k: "stop", g: "■", c: "媒体" }, { k: "prev", g: "⏮", c: "媒体" }, { k: "skip", g: "⏭", c: "媒体" }, { k: "music", g: "♪", c: "媒体" }, { k: "video", g: "🎬", c: "媒体" }, { k: "camera", g: "📷", c: "媒体" }, { k: "image", g: "🖼", c: "媒体" }, { k: "mic", g: "🎙", c: "媒体" }, { k: "vol", g: "🔊", c: "媒体" }, { k: "mute", g: "🔇", c: "媒体" }, { k: "cast", g: "📺", c: "媒体" }, { k: "film", g: "🎞", c: "媒体" },
{ k: "call", g: "☎", c: "通讯" }, { k: "mail", g: "✉", c: "通讯" }, { k: "chat", g: "💬", c: "通讯" }, { k: "send2", g: "📨", c: "通讯" }, { k: "inbox", g: "📥", c: "通讯" }, { k: "contacts", g: "👥", c: "通讯" }, { k: "person", g: "●", c: "通讯" }, { k: "group", g: "👪", c: "通讯" }, { k: "video_call", g: "📹", c: "通讯" }, { k: "rss", g: "📡", c: "通讯" }, { k: "bell", g: "🔔", c: "通讯" }, { k: "bell_off", g: "🔕", c: "通讯" },
{ k: "info", g: "ⓘ", c: "状态" }, { k: "warn", g: "⚠", c: "状态" }, { k: "error", g: "ⓧ", c: "状态" }, { k: "help", g: "?", c: "状态" }, { k: "lock", g: "🔒", c: "状态" }, { k: "unlock", g: "🔓", c: "状态" }, { k: "eye", g: "👁", c: "状态" }, { k: "eye_off", g: "🚫", c: "状态" }, { k: "star", g: "★", c: "状态" }, { k: "star_o", g: "☆", c: "状态" }, { k: "heart", g: "♥", c: "状态" }, { k: "heart_o", g: "♡", c: "状态" }, { k: "bolt", g: "⚡", c: "状态" }, { k: "gift", g: "🎁", c: "状态" }, { k: "award", g: "🏆", c: "状态" }, { k: "fire", g: "🔥", c: "状态" },
{ k: "doc", g: "📄", c: "物品" }, { k: "folder", g: "📁", c: "物品" }, { k: "box", g: "📦", c: "物品" }, { k: "cart", g: "🛒", c: "物品" }, { k: "card", g: "💳", c: "物品" }, { k: "cash", g: "💵", c: "物品" }, { k: "tag", g: "🏷", c: "物品" }, { k: "gift2", g: "🎀", c: "物品" }, { k: "book", g: "📖", c: "物品" }, { k: "pen", g: "🖊", c: "物品" }, { k: "key", g: "🔑", c: "物品" }, { k: "tool", g: "🔧", c: "物品" }, { k: "gear", g: "⚙", c: "物品" }, { k: "clock", g: "🕐", c: "物品" }, { k: "cal", g: "📅", c: "物品" }, { k: "map", g: "🗺", c: "物品" }, { k: "car", g: "🚗", c: "物品" }, { k: "home2", g: "🏠", c: "物品" }, { k: "shop", g: "🏪", c: "物品" }, { k: "coffee", g: "☕", c: "物品" },
{ k: "sun", g: "☀", c: "自然" }, { k: "moon", g: "☾", c: "自然" }, { k: "cloud", g: "☁", c: "自然" }, { k: "rain", g: "☂", c: "自然" }, { k: "snow", g: "❄", c: "自然" }, { k: "leaf", g: "🍃", c: "自然" }, { k: "flower", g: "✿", c: "自然" }, { k: "tree", g: "🌲", c: "自然" }, { k: "wave", g: "🌊", c: "自然" }, { k: "mount", g: "⛰", c: "自然" }, { k: "pets", g: "🐾", c: "自然" }, { k: "sport", g: "⚽", c: "自然" }
]
export const ICON_CATS = ["导航", "操作", "媒体", "通讯", "状态", "物品", "自然"]