/**
 * 网页模板的聚合出口。
 *
 *  **这里必须独立成文件，不能把聚合塞进 `web-tpl.ts`** ——
 * 6 个切片 `cn-a`…`intl-c` 都要 import `web-tpl.ts` 拿类型与校验函数，
 * 如果 `web-tpl.ts` 反过来 import 切片，就成循环依赖。
 * `web-tpl.ts` 保持「纯模型 + 纯校验」，不依赖任何数据。
 */
import { ARCHETYPES, type WebLanding, type WebSite } from "../../lib/web-tpl"
import { WEB_CN_A_SITES, WEB_CN_A_LANDINGS } from "./cn-a"
import { WEB_CN_B_SITES, WEB_CN_B_LANDINGS } from "./cn-b"
import { WEB_CN_C_SITES, WEB_CN_C_LANDINGS } from "./cn-c"
import { WEB_INTL_A_SITES, WEB_INTL_A_LANDINGS } from "./intl-a"
import { WEB_INTL_B_SITES, WEB_INTL_B_LANDINGS } from "./intl-b"
import { WEB_INTL_C_SITES, WEB_INTL_C_LANDINGS } from "./intl-c"
// A 轮：专业/工业方向。原有 60 套全是消费级品牌，B 端 / 企业站是空的。
import { WEB_PRO_LANDINGS } from "./pro"

/** 多屏整套网站（消费级，6 个切片各 5 套） */
export const ALL_WEB_SITES: readonly WebSite[] = [
  ...WEB_CN_A_SITES,
  ...WEB_CN_B_SITES,
  ...WEB_CN_C_SITES,
  ...WEB_INTL_A_SITES,
  ...WEB_INTL_B_SITES,
  ...WEB_INTL_C_SITES,
]

/** 长滚动单页（消费级 6 个切片 + A 轮专业/工业 `pro.ts`） */
export const ALL_WEB_LANDINGS: readonly WebLanding[] = [
  ...WEB_CN_A_LANDINGS,
  ...WEB_CN_B_LANDINGS,
  ...WEB_CN_C_LANDINGS,
  ...WEB_INTL_A_LANDINGS,
  ...WEB_INTL_B_LANDINGS,
  ...WEB_INTL_C_LANDINGS,
  //  这一行不能省 —— 之前只写了 pro.ts 和它的测试，
  // 忘了接进 ALL_WEB_LANDINGS，于是 6 套专业长页用户根本看不到。
  // 「测试通过」不等于「用户能用」：接线遗漏编译期不报错、测试也不报。
  ...WEB_PRO_LANDINGS,
]

/**
 * 原型 → 图标名。
 *
 *  每个名字都在 `src/lucide/icons.tsx` 的 `LUCIDE_NAMES`（**467 个，被裁剪过**）里核对过。
 * 这个子集里**没有** `camera` / `image` / `star` / `film` / `car` / `plane` / `utensils` /
 * `shopping-bag` / `building-2` / `globe` / `gamepad-2` / `cloud` / `database` / `briefcase` 等基础名 ——
 * 写了会静默渲染成空白。
 * `webIcons.test.ts` 有守卫测试，新增/改名时先跑它。
 */
export const WEB_ARCHETYPE_ICON: Readonly<Record<string, string>> = {
  // region cn
  "warm-life": "coffee",
  "glass-dash": "activity",
  "promo-shop": "ticket",
  "course-edu": "graduation-cap",
  "health-care": "heart-pulse",
  "finance-bank": "wallet",
  "travel-hotel": "route",
  "food-delivery": "soup",
  "social-community": "users",
  "auto-mobility": "compass",
  "smart-hardware": "cpu",
  "game-esports": "zap",
  "beauty-fashion": "sparkles",
  "baby-family": "sun",
  "property-home": "home",
  "recruit-career": "file-text",
  // region intl
  "minimal-luxe": "moon",
  "dark-tech": "radio-tower",
  editorial: "pen-tool",
  "dense-console": "layout-grid",
  "neon-night": "disc-3",
  "quiet-tool": "wrench",
  "music-stream": "radio",
  "video-stream": "flame",
  "fashion-apparel": "palette",
  "cloud-enterprise": "layers",
  "sports-fitness": "trending-up",
  "pet-care": "leaf",
  "green-charity": "tree-pine",
  "portfolio-studio": "waves",
}

/** 取某个原型的图标名；未知 key 回落 `layout-grid`（已核对存在） */
export function webArchetypeIcon(key: string): string {
  return WEB_ARCHETYPE_ICON[key] ?? "layout-grid"
}

/** 原型 key → 原型定义 */
export const WEB_ARCHETYPE_BY_KEY: Readonly<Record<string, (typeof ARCHETYPES)[number]>> =
  Object.fromEntries(ARCHETYPES.map((a) => [a.key, a]))

/** 灵感库里的一行 = 一套模板（站点或长页） */
export interface WebTplRow {
  id: string
  name: string
  desc: string
  styleNote: string
  region: WebSite["region"]
  /** 原型 key，用于取图标 */
  archetype: string
  icon: string
  kind: "site" | "landing"
  site?: WebSite
  landing?: WebLanding
}

/** 从 id 反推原型 key：`web-cn-b-finance-bank-landing` → `finance-bank` */
export function archetypeOfWebId(id: string): string {
  return id.replace(/^web-/, "").replace(/-landing$/, "").split("-").slice(2).join("-")
}

/**
 * 合成表：站点 + 长页，每行带原型 key 与图标。
 *
 *  **不要在这里写死行数**（注释也不写）—— 它等于
 * `ALL_WEB_SITES.length + ALL_WEB_LANDINGS.length`，随新切片增长。
 * 写死的数字既是过时的注释，也会诱导下游写出写死数量的断言
 * （已踩：`web-preview.test.ts` 七处、`webIcons.test.ts` 一处）。
 * 下游要数量就取 `.length`，要守性质就断言守恒关系。
 */
export const ALL_WEB_ROWS: readonly WebTplRow[] = [
  ...ALL_WEB_SITES.map((site) => {
    const archetype = archetypeOfWebId(site.id)
    return {
      id: site.id,
      name: site.name,
      desc: site.desc,
      styleNote: site.styleNote,
      region: site.region,
      archetype,
      icon: webArchetypeIcon(archetype),
      kind: "site" as const,
      site,
    }
  }),
  ...ALL_WEB_LANDINGS.map((landing) => {
    const archetype = archetypeOfWebId(landing.id)
    return {
      id: landing.id,
      name: landing.name,
      desc: landing.desc,
      styleNote: landing.styleNote,
      region: landing.region,
      archetype,
      icon: webArchetypeIcon(archetype),
      kind: "landing" as const,
      landing,
    }
  }),
]
