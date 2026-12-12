import type { Tpl } from "../templates"

/**
 * 模板预览图标：灵感库里的每张模板卡片一个语义化 Lucide 图标。
 *
 * 与 `kindicon.ts` 同一个模式：映射表是**单一真相**，卡片与任何按 id 查图标的
 * 入口都走 `tplIcon` / `tplIconOf`，不要各写一份。
 *
 * 注意仓库的 Lucide 子集只有 467 个图标，且被裁剪过 —— `log-in`（本子集里是
 * `login`）、`layout-template` / `music` / `camera` / `gallery` / `newspaper` /
 * `qr-code` / `star` / `map` 这些名字**都不存在**。新增映射前先 grep
 * `LUCIDE_NAMES` 核对，否则会静默渲染成空白。
 */
export const TPL_ICON: Record<string, string> = {
  "t-login": "login",
  "t-register": "user-plus",
  "t-feed": "layout-grid",
  "t-detail": "book-text",
  "t-profile": "user",
  "t-settings": "settings",
  "t-search": "search",
  "t-cart": "cart",
  "t-checkout": "credit-card",
  "t-chat": "message-circle",
  "t-music": "disc-3",
  "t-gallery": "frame",
  "t-news": "file-text",
  "t-dash": "chart-pie",
  "t-form": "clipboard-check",
  "t-map": "map-pin",
  "t-qr": "scan-face",
  "t-notice": "bell",
  "t-onboard": "rocket",
  "t-empty": "circle-help",

  // ── A 轮 33 套（骨架库产出：认证 / 电商内容 / 工具级）──────────
  "t-a-login": "key",
  "t-a-login-split": "panel-left-open",
  "t-a-otp": "lock-keyhole",
  "t-a-register": "square-pen",
  "t-a-forgot": "rotate-ccw",
  "t-a-profile": "id-card",
  "t-c-pdp": "boxes",
  "t-c-cart": "receipt-text",
  "t-c-checkout": "receipt",
  "t-c-orders": "truck",
  "t-c-coupon": "ticket",
  "t-c-search": "sliders-horizontal",
  "t-n-article": "scan-text",
  "t-n-gallery": "switch-camera",
  "t-n-video": "play",
  "t-n-comments": "message-square",
  "t-n-author": "user-round-check",
  "t-n-notify": "bell-electric",
  "t-d-board": "gauge",
  "t-d-chart": "chart-line",
  "t-d-table": "square-stack",
  "t-d-filter": "check-check",
  "t-d-page": "chevrons-left-right",
  "t-w-project": "folder-open",
  "t-w-board": "folder-kanban",
  "t-w-detail": "file-check",
  "t-w-member": "users",
  "t-w-timeline": "history",
  "t-s-nav": "menu",
  "t-s-topsearch": "sparkles",
  "t-s-dash": "activity",
  "t-s-settings": "cog",
  "t-s-notify": "mail-check",

  // ── Awesome LLM Apps 的 12 套 AI 应用版式 ──────────────────────
  // 图标名全部先对过 `LUCIDE_NAMES`（467 个裁剪子集），且不与上面任何一条重复 ——
  // `tplicon.test.ts` 的两条守卫分别锁「存在」与「不复用」。
  "t-llm-chat": "message-square-more",
  "t-llm-rag": "layers",
  "t-llm-agent": "bot",
  "t-llm-market": "layout-panel-top",
  "t-llm-image": "file-stack",
  "t-llm-voice": "audio-lines",
  "t-llm-analyze": "chart-spline",
  "t-llm-pricing": "circle-dollar-sign",
  "t-llm-onboard": "square-arrow-up",
  "t-llm-history": "clock",
  "t-llm-settings": "file-cog",
  "t-llm-prompt": "file-pen-line",

}

/**
 * 兜底图标名。首选 `layout-template`（语义最贴「模板」），但它不在本仓库的
 * Lucide 子集里，所以实际回退到同样真实存在的 `square-stack`。
 */
export const TPL_ICON_FALLBACK = "square-stack"

/** 取模板图标名，接受模板对象或 id；未登记的模板回退到兜底图标，不返回 undefined */
export function tplIconOf(id: string): string {
  return TPL_ICON[id] || TPL_ICON_FALLBACK
}

/** 取模板图标名：传 `Tpl` 或 id 都可以 */
export function tplIcon(tpl: Tpl | string): string {
  return tplIconOf(typeof tpl === "string" ? tpl : tpl.id)
}
