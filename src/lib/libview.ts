import type { Locale } from "./g11n"
import type { TplCatFilter } from "./tpl-group"

/**
 * 灵感库的浏览状态。
 *
 * 拖拽实体时灵感库会整体关闭、组件卸载，所以「tab / 分类 / 搜索词 / 每个 tab 的滚动位置」
 * 不能放在组件 state 里 —— 放在模块级，重开时原样还原，用户不会丢失浏览位置。
 * 单独成文件也是为了不破坏 react-refresh 的「组件文件只导出组件」约定。
 */
export interface LibViewState {
  tab: string
  cat: string
  onlyFav: boolean
  q: string
  activeTags: string[]
  /** tab → 该 tab 的滚动位置 */
  scroll: Record<string, number>
  /** 网页模板 tab：形态筛选（全部 / 多屏站点 / 长滚动单页） */
  webKind: WebKindFilter
  /** 网页模板 tab：地区筛选（全部 / 国内 / 国际） */
  webRegion: WebRegionFilter
  /** 网页模板 tab：已铺开的卡片数（「加载更多」翻页，纯展示状态也要跨卸载保留） */
  webShown: number
  /** 整页模板 tab：用途分组筛选（全部 / 基础 / 登录注册 / 电商交易 / 内容媒体 / 效率工具） */
  tplCat: TplCatFilter
  /** 动效 tab：默认隐藏无样式僵尸条目（Tailwind 依赖但 CSS 未入库），可手动放出 */
  styledOnly: boolean
  /** 动效 tab 内的新内容层 / 老素材库切换，见 FxView */
  fxView: FxView
}

/** 网页模板的两个筛选维度。放模块级是因为灵感库浮层卸载时组件 state 会一起丢 */
export type WebKindFilter = "all" | "site" | "landing"
export type WebRegionFilter = "all" | "cn" | "intl"

/**
 * 「动效」tab 内的两个**并列**视图。
 *
 * `new`    = 新内容层（动效 / 组件 / 版式，897 条，懒加载），默认入口。
 * `legacy` = 原素材库（3802 条 galaxy + smoothui），**保留**拖拽到画布与单击加入。
 *
 * 为什么是并存而不是替代：那 3802 条是自包含 HTML 字符串，拖进画布就是一段
 * `html` 组件，语义完整；而新内容层里跑的是 React demo，**没有可拖的代码** ——
 * 给它们加拖拽，落上去只会是一个空白框。所以老入口不能删，只能降级。
 */
export type FxView = "new" | "legacy"

/** 「加载更多」一次铺多少张。60 张一次铺会让缩略图 iframe 把内存吃光 */
export const WEB_PAGE_STEP = 18

export const KEEP: LibViewState = {
  tab: "fx",
  cat: "__all",
  onlyFav: false,
  q: "",
  activeTags: [],
  scroll: {},
  webKind: "all",
  webRegion: "all",
  webShown: WEB_PAGE_STEP,
  tplCat: "all",
  styledOnly: true,
  fxView: "new",
}

/** 品牌 tab 的搜索要能命中「品牌名」和「该品牌下的版式名」—— 版式已经搬进品牌 tab 了 */
export interface BrandLike { id: string; name: string }
export interface BrandTplLike { id: string; name: string }

const hay = (...parts: string[]) => parts.join(" ").toLowerCase()

/**
 * 品牌 tab 的单条匹配：品牌 id / 品牌名 / 该品牌下任意一套版式的 id 与名字，任一命中即保留。
 * 空搜索词 = 全放行（不过滤）。
 */
export function brandMatchesQuery(b: BrandLike, tpls: BrandTplLike[], q: string): boolean {
  const s = q.trim().toLowerCase()
  if (!s) return true
  if (hay(b.id, b.name).includes(s)) return true
  return tpls.some((x) => hay(x.id, x.name).includes(s))
}

/** 品牌 tab 的搜索过滤。`tplsOf` 注入是为了让本文件不 import 品牌数据（保持纯函数、无依赖）。 */
export function filterBrands<T extends BrandLike>(brands: T[], tplsOf: (b: T) => BrandTplLike[], q: string): T[] {
  const s = q.trim()
  if (!s) return brands
  return brands.filter((b) => brandMatchesQuery(b, tplsOf(b), s))
}

/**
 * 品牌 tab 的展示排序：有版式的品牌在前、无版式的在后，组内按名称字母序。
 * 入参已经是过滤结果（brandGridRows/filterBrands 的输出），这里只管顺序不管取舍。
 * 比较用小写码点序，不用 localeCompare（ICU 版本差会导致快照漂移）。
 */
export function sortBrands<T extends BrandLike>(brands: T[], tplsOf: (b: T) => BrandTplLike[]): T[] {
  const hasTpl = (b: T) => (tplsOf(b).length > 0 ? 0 : 1)
  const byName = (a: T, b: T) => {
    const x = (a.name || "").toLowerCase()
    const y = (b.name || "").toLowerCase()
    return x < y ? -1 : x > y ? 1 : 0
  }
  return [...brands].sort((a, b) => hasTpl(a) - hasTpl(b) || byName(a, b))
}

/** 网页模板 tab 的一行（结构上是 templates/web 的 WebTplRow 子集，这里不 import 数据保持纯函数） */
export interface WebRowLike {
  id: string
  name: string
  desc: string
  styleNote: string
  archetype: string
  kind: "site" | "landing"
  region: "cn" | "intl"
}

export interface WebRowFilter {
  kind: WebKindFilter
  region: WebRegionFilter
  q: string
}

/**
 * 网页模板的筛选：形态（整套站点 / 长滚动单页）× 地区（国内 / 国际）× 搜索词。
 *
 * 搜索命中的字段刻意包含 styleNote 与 archetype —— 搜「深色」或 dark-tech 都应该能落到
 * 那张卡上，而卡片正面只显示 name 与 desc，搜不到就等于没有这个功能。
 */
export function filterWebRows<T extends WebRowLike>(rows: readonly T[], f: WebRowFilter): T[] {
  const s = f.q.trim().toLowerCase()
  return rows.filter((r) => {
    if (f.kind !== "all" && r.kind !== f.kind) return false
    if (f.region !== "all" && r.region !== f.region) return false
    if (!s) return true
    return hay(r.id, r.name, r.desc, r.styleNote, r.archetype).includes(s)
  })
}

// ───────────────── 网页模板 tab 的四语文案 ─────────────────

/**
 *  这 9 个键**刻意**没有进 `src/locales/*` —— 本轮那些词典文件归别的 agent 在改，
 * 两边同时写同一个文件必然互相覆盖。这里先自带一份四语表，读取时**优先走词典**：
 * `webText(locale, t, key)` 先问 `t(key)`，词典里没有才回落本表。
 * 所以等这批键真的进了词典，本表可以直接删掉，界面一个字都不用改。
 *
 * 键的并集由中文那份推出来（`WebTplTextKey`），其余三语用
 * `Record<WebTplTextKey, string>` 约束 —— 少一个键就是编译错误，不靠人自觉。
 */
const WEB_TPL_TEXT_ZH = {
  "library.web.tab": "网页",
  //  这里**刻意不写套数**：会变的数字进文案 = 埋一个自动对不上的陷阱。
  // 头部那行「共 N 项」也已删除（挤占 tab 条宽度），所以**没有别处显示总数** ——
  // 不写数字才不会自动出错。
  "library.web.hint": "点卡片一次导入，长页按顶部整段呈现",
  "library.web.kind.site": "多屏站点",
  "library.web.kind.landing": "长滚动单页",
  "library.web.region.cn": "国内",
  "library.web.region.intl": "国际",
  "library.web.screens": "屏",
  "library.web.applySite": "导入整套",
  "library.web.applyLanding": "导入为一屏",
};

export type WebTplTextKey = keyof typeof WEB_TPL_TEXT_ZH

export const WEB_TPL_TEXT: Record<string, Record<WebTplTextKey, string>> = {
  zh: WEB_TPL_TEXT_ZH,
  en: {
    "library.web.tab": "Web",
    "library.web.hint": "Click a card to import it; long pages show their top section",
    "library.web.kind.site": "Multi-screen sites",
    "library.web.kind.landing": "Long-scroll pages",
    "library.web.region.cn": "China",
    "library.web.region.intl": "International",
    "library.web.screens": "screens",
    "library.web.applySite": "Import all screens",
    "library.web.applyLanding": "Import as one screen",
  },
  ja: {
    "library.web.tab": "Web",
    "library.web.hint": "カードを押すと取り込み、長尺ページは冒頭を表示",
    "library.web.kind.site": "複数画面サイト",
    "library.web.kind.landing": "縦長スクロールページ",
    "library.web.region.cn": "国内",
    "library.web.region.intl": "海外",
    "library.web.screens": "画面",
    "library.web.applySite": "一式を取り込む",
    "library.web.applyLanding": "1 画面として取り込む",
  },
  ko: {
    "library.web.tab": "Web",
    "library.web.hint": "카드를 누르면 가져오고, 긴 페이지는 상단을 보여줍니다",
    "library.web.kind.site": "멀티 스크린 사이트",
    "library.web.kind.landing": "롱 스크롤 페이지",
    "library.web.region.cn": "국내",
    "library.web.region.intl": "해외",
    "library.web.screens": "화면",
    "library.web.applySite": "전체 가져오기",
    "library.web.applyLanding": "한 화면으로 가져오기",
  },
}

/** 词典优先、回落本表；词典与本表都没有就原样返回 key（与 translate 的行为一致） */
export function webText(locale: Locale, t: (key: string) => string, key: string): string {
  const v = t(key)
  if (v !== key) return v
  const table = WEB_TPL_TEXT[locale] || WEB_TPL_TEXT_ZH
  return table[key as WebTplTextKey] ?? key
}

/** 清空浏览状态（测试与「重置」入口用） */
export function resetLibView() {
  KEEP.tab = "fx"
  KEEP.cat = "__all"
  KEEP.onlyFav = false
  KEEP.q = ""
  KEEP.activeTags = []
  KEEP.scroll = {}
  KEEP.webKind = "all"
  KEEP.webRegion = "all"
  KEEP.webShown = WEB_PAGE_STEP
  KEEP.tplCat = "all"
  KEEP.styledOnly = true
  KEEP.fxView = "new"
}