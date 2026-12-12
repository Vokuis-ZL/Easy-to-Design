/**
 * 「完整网页」模板的模型、许可与合规校验。
 *
 * ── 与既有模板的关系 ──
 * - `src/templates.ts` 的 `TPLS` 是**单屏手机页**（登录/信息流/详情…）。
 * - `src/brand-templates.ts` 的 `BRAND_TPLS` 是品牌版式（套数随新增增长，不写死）。
 * - 本文件管的是**完整网站**：桌面尺寸、几十个组件、成套的多屏。
 *
 * ── 两种形态 ──
 * - `WebLanding` —— 1280 宽长滚动单页：导航 / hero / 特性 / 指标 / 评价 / 定价 / FAQ / 页脚。
 * - `WebSite` —— 多屏整套：首页 / 产品 / 方案 / 定价 / 关于 / 联系，屏间可跳转。
 *
 * ── 合规立场（用户明确要求：无法律风险 + 允许二次改编）──
 * 1. **不出现任何真实公司名、品牌名**。风格借鉴只用中性描述词
 *    （见 `ARCHETYPES`）。理由：把「借鉴自某公司」写进产品本身就是最大的风险源 ——
 *    商业外观（trade dress）与商标的争议往往与文案无关，而在于
 *    「让人误以为这是同一家/官方出品」。
 * 2. **文案全部原创**，禁止任何厂商原句。
 * 3. **版式使用通用网页模式**（hero + 特性栅格 + 定价 + 页脚是全行业的通用结构），
 *    不复刻任何一家 distinctive 的独特布局。
 * 4. **无商标符号**（`®™©`）。
 * 5. **显式许可**：见 `WEB_TPL_LICENSE`，明确允许二次改编与再分发。
 *
 *  本文件与相关文档只能降低风险，**不能消除风险，也不能替代法律意见**。
 * 对外分发前请自行咨询律师确认。
 *
 * 纯逻辑模块，不 import React，可被 vitest 直接断言。
 */
import type { TItem } from "../templates"

export type WebRegion = "cn" | "intl"

/** 多屏网站里的一屏 */
export interface WebScreen {
  /** 屏名，同时用于生成页面名与跳转目标，如 "首页" / "定价" */
  name: string
  w: number
  h: number
  /** 页面底色 */
  bg: string
  items: TItem[]
}

/** 多屏整套网站 */
export interface WebSite {
  id: string
  /** 展示名（中性风格名，禁止公司名） */
  name: string
  /** 一句中文说明，讲清这套模板的页面结构与用途 */
  desc: string
  /** 风格特征说明（**只描述风格，禁止提及任何公司**） */
  styleNote: string
  region: WebRegion
  screens: WebScreen[]
}

/** 桌面长滚动单页 */
export interface WebLanding {
  id: string
  name: string
  desc: string
  styleNote: string
  region: WebRegion
  w: number
  h: number
  bg: string
  items: TItem[]
}

export const WEB_W = 1280
export const WEB_H = 800

/** 长滚动页的典型总高 */
export const WEB_LANDING_MIN_H = 2400
export const WEB_LANDING_MAX_H = 4200

/**
 * 许可：以 CC0 1.0 Universal 发布。
 * 这是最宽松的许可 —— 明确允许复制、修改、二次创作、再分发，且**不要求署名**。
 * 选它就是为了满足「允许二次改编使用」这个要求。
 */
export const WEB_TPL_LICENSE = "CC0-1.0"
export const WEB_TPL_LICENSE_NOTICE =
  "本模板为 easy to design 原创作品，以 CC0 1.0 Universal（公共领域贡献）发布，" +
  "允许自由使用、修改、二次创作与再分发，无需署名，亦不主张任何权利。"

/**
 * 30 个中性风格原型。**由 6 个作者切片各领 5 个，天然不重叠。**
 * 命名原则：只描述视觉与信息特征，不指向任何具体公司。
 */
export interface Archetype {
  key: string
  name: string
  /** 风格特征一句话 */
  note: string
  region: WebRegion
  /** 建议主色（#RRGGBB），供 `style` 使用 */
  accent: string
  /** 建议页面底色 */
  bg: string
}

export const ARCHETYPES: readonly Archetype[] = [
  { key: "minimal-luxe", name: "极简白底高端", note: "大量留白、超大标题字重、细分割线", region: "intl", accent: "#1A1A1A", bg: "#FFFFFF" },
  { key: "dark-tech", name: "深色科技感", note: "深底、霓虹描边、等宽字体点缀", region: "intl", accent: "#22D3EE", bg: "#0B0F14" },
  { key: "warm-life", name: "暖色生活方式", note: "米杏底色、圆角大图块、柔和阴影", region: "cn", accent: "#C2703D", bg: "#FAF6F0" },
  { key: "editorial", name: "编辑排版感", note: "杂志式大留白、衬线标题、图文交错", region: "intl", accent: "#8A3324", bg: "#FDFCFA" },
  { key: "dense-console", name: "数据密集后台", note: "小字号、多列栅格、表格与图表密集", region: "intl", accent: "#2563EB", bg: "#F4F6F9" },
  { key: "glass-dash", name: "玻璃拟态仪表", note: "模糊卡片、渐变底、悬浮层次", region: "cn", accent: "#5B6CFF", bg: "#EEF1FA" },
  { key: "neon-night", name: "霓虹夜店", note: "纯黑底、高饱和渐变、发光按钮", region: "intl", accent: "#F43F8E", bg: "#08080C" },
  { key: "quiet-tool", name: "素净工具型", note: "低饱和、中性灰、功能优先、信息密度高", region: "intl", accent: "#3F4756", bg: "#FFFFFF" },
  { key: "promo-shop", name: "大促电商", note: "高饱和促销色、价格字号极大、倒计时条", region: "cn", accent: "#E11D48", bg: "#FFF5F6" },
  { key: "course-edu", name: "课程教育", note: "柔和蓝绿、课程卡网格、进度与评价并重", region: "cn", accent: "#0E9384", bg: "#F5FBFA" },
  { key: "health-care", name: "医疗健康", note: "青蓝与白、强对比可读、信任感图标", region: "cn", accent: "#0F9D9C", bg: "#F7FCFC" },
  { key: "finance-bank", name: "金融银行", note: "深蓝金、等宽数字、图表严谨", region: "cn", accent: "#1E3A8A", bg: "#F6F8FC" },
  { key: "travel-hotel", name: "旅行酒店", note: "大图主导、目的地卡片、暖金点缀", region: "cn", accent: "#B4762C", bg: "#FDFAF5" },
  { key: "food-delivery", name: "餐饮外卖", note: "食欲橙红、菜品大图、滑动式卡片", region: "cn", accent: "#E2571E", bg: "#FFFAF5" },
  { key: "music-stream", name: "音乐流媒体", note: "深底、专辑方块、播放控制条", region: "intl", accent: "#1DB954", bg: "#0C0C0C" },
  { key: "video-stream", name: "视频流媒体", note: "黑底、海报横排、悬停预览", region: "intl", accent: "#E50914", bg: "#0A0A0A" },
  { key: "social-community", name: "社交社区", note: "明亮活泼、卡片瀑布流、头像与互动数突出", region: "cn", accent: "#FF3B5C", bg: "#FFFFFF" },
  { key: "fashion-apparel", name: "服饰电商", note: "大片模特图、极简黑白、尺码与购物车突出", region: "intl", accent: "#111111", bg: "#FFFFFF" },
  { key: "auto-mobility", name: "汽车出行", note: "深色hero、车辆大图、参数对比表", region: "cn", accent: "#0F62FE", bg: "#F4F7FB" },
  { key: "smart-hardware", name: "智能硬件", note: "产品特写、深空灰、金属质感参数", region: "cn", accent: "#5B6472", bg: "#F6F7F9" },
  { key: "cloud-enterprise", name: "云服务企业", note: "深蓝渐变 hero、架构图、企业 logo 墙", region: "intl", accent: "#2563EB", bg: "#FFFFFF" },
  { key: "game-esports", name: "游戏电竞", note: "高对比撞色、动态感强、赛事数据", region: "cn", accent: "#7C3AED", bg: "#0D0B1A" },
  { key: "sports-fitness", name: "体育健身", note: "高能橙黑、教练卡、课程预约", region: "intl", accent: "#FF6B00", bg: "#0E0E0E" },
  { key: "beauty-fashion", name: "时尚美妆", note: "粉裸色调、质感特写、色号可视化", region: "cn", accent: "#C2185B", bg: "#FDF6F8" },
  { key: "pet-care", name: "宠物生活", note: "暖黄圆润、宠物大图、健康提醒", region: "intl", accent: "#D98324", bg: "#FFFBF3" },
  { key: "baby-family", name: "母婴亲子", note: "柔和马卡龙色、安全承诺区块", region: "cn", accent: "#F06292", bg: "#FFF8FA" },
  { key: "property-home", name: "房产家居", note: "房源大图、地图找房、参数明细", region: "cn", accent: "#00695C", bg: "#F7FAF9" },
  { key: "recruit-career", name: "招聘求职", note: "明快蓝、岗位卡、雇主品牌区", region: "cn", accent: "#1565C0", bg: "#F6F9FE" },
  { key: "green-charity", name: "公益环保", note: "自然绿、成果数据、志愿者故事", region: "intl", accent: "#2E7D32", bg: "#F5FAF5" },
  { key: "portfolio-studio", name: "创意作品集", note: "强排版、错落网格、大幅项目封面", region: "intl", accent: "#111111", bg: "#FAFAFA" },
] as const

export interface WebIssue {
  screen: string
  index: number
  level: "error" | "warn"
  message: string
}

export const WEB_MIN_W = 24
export const WEB_MIN_H = 24

const isPos = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v)

export function checkScreen(screen: WebScreen): WebIssue[] {
  const out: WebIssue[] = []
  const push = (index: number, level: "error" | "warn", message: string) =>
    out.push({ screen: screen.name, index, level, message })
  screen.items.forEach((it, i) => {
    if (!isPos(it.x) || !isPos(it.y) || !isPos(it.w) || !isPos(it.h)) {
      push(i, "error", "坐标或尺寸不是有限数字")
      return
    }
    for (const [k, v] of [["x", it.x], ["y", it.y], ["w", it.w], ["h", it.h]] as const) {
      if (v % 4 !== 0) push(i, "warn", k + "=" + v + " 不是 4dp 倍数")
    }
    if (it.w <= 0 || it.h <= 0) push(i, "error", "尺寸必须大于 0")
    else if (it.w < WEB_MIN_W || it.h < WEB_MIN_H) push(i, "warn", "小于可读下限 " + WEB_MIN_W + "×" + WEB_MIN_H)
    if (it.x < 0 || it.y < 0) push(i, "warn", "坐标为负，组件有一半在页面外")
    if (it.x + it.w > screen.w) push(i, "warn", "右侧越界 " + (it.x + it.w - screen.w) + "px")
    if (it.y + it.h > screen.h) push(i, "warn", "底部越界 " + (it.y + it.h - screen.h) + "px")
  })
  return out
}

export function checkSite(site: WebSite): WebIssue[] {
  const out = site.screens.flatMap(checkScreen)
  if (site.screens.length < 2) out.push({ screen: site.name, index: -1, level: "error", message: "整套网站至少 2 屏，单屏请用长滚动页" })
  const names = site.screens.map((s) => s.name)
  if (new Set(names).size !== names.length) out.push({ screen: site.name, index: -1, level: "error", message: "屏名重复，跳转目标会歧义" })
  if (site.screens.some((s) => !s.name.trim())) out.push({ screen: site.name, index: -1, level: "error", message: "存在空屏名" })
  return out
}

export function checkLanding(l: WebLanding): WebIssue[] {
  return checkScreen({ name: l.name, w: l.w, h: l.h, bg: l.bg, items: l.items })
}

export function checkAll(sites: readonly WebSite[], landings: readonly WebLanding[]): WebIssue[] {
  const ids = [...sites.map((s) => s.id), ...landings.map((l) => l.id)]
  const seen = new Set<string>()
  const out: WebIssue[] = []
  for (const id of ids) {
    if (seen.has(id)) out.push({ screen: id, index: -1, level: "error", message: "模板 id 重复：" + id })
    seen.add(id)
  }
  for (const s of sites) out.push(...checkSite(s))
  for (const l of landings) out.push(...checkLanding(l))
  return out
}

/**
 * 禁止出现的公司名黑名单（大小写不敏感，按子串匹配）。
 * 之所以做成机器校验而不是靠人自觉：这类风险一旦漏出去，
 * 修改成本与法律成本都远高于加一条测试。
 */
export const FORBIDDEN_BRANDS: readonly string[] = [
  "华为", "小米", "字节", "抖音", "阿里", "淘宝", "天猫", "腾讯", "微信", "QQ",
  "百度", "京东", "美团", "点评", "拼多多", "小红书", "哔哩", "B站", "网易", "云音乐",
  "蔚来", "理想", "大疆", "DJI",
  "Apple", "iPhone", "iPad", "MacBook", "Tesla", "Stripe", "Linear", "Vercel",
  "Notion", "Figma", "Airbnb", "Netflix", "Spotify", "Shopify", "Nike",
  "OpenAI", "Anthropic", "Claude", "ChatGPT", "Google", "Microsoft", "Meta", "Amazon",
]

/**
 * 合规自查：文案与元数据里不许出现公司名或商标符号。
 * 检查范围包含 `name` / `desc` / `styleNote` 与每个组件的 `text`。
 */
export function checkCompliance(sites: readonly WebSite[], landings: readonly WebLanding[]): WebIssue[] {
  const out: WebIssue[] = []
  const scan = (where: string, text: string) => {
    if (!text) return
    if (/[®™©]/.test(text)) out.push({ screen: where, index: -1, level: "error", message: "含商标符号，违反文案全原创约定" })
    for (const b of FORBIDDEN_BRANDS) {
      if (text.toLowerCase().includes(b.toLowerCase())) {
        out.push({ screen: where, index: -1, level: "error", message: "出现被禁的公司名：" + b })
        break
      }
    }
  }
  for (const s of sites) {
    scan(s.name, s.name)
    scan(s.name, s.desc)
    scan(s.name, s.styleNote)
    for (const sc of s.screens) for (const it of sc.items) scan(s.name + "/" + sc.name, it.text || "")
  }
  for (const l of landings) {
    scan(l.name, l.name)
    scan(l.name, l.desc)
    scan(l.name, l.styleNote)
    for (const it of l.items) scan(l.name, it.text || "")
  }
  return out
}

/**
 * 风格原型 key 必须存在于 ARCHETYPES（防止作者自造风格名导致风格库失控）。
 *
 * id 约定：`web-<切片>-<风格key>` 与 `web-<切片>-<风格key>-landing`，
 * 切片名恒为两段（`cn-a` / `intl-c`），风格 key 本身可含连字符（`minimal-luxe`）。
 */
export function checkArchetypes(sites: readonly WebSite[], landings: readonly WebLanding[]): WebIssue[] {
  const keys = new Set(ARCHETYPES.map((a) => a.key))
  const out: WebIssue[] = []
  for (const t of [...sites, ...landings]) {
    const rest = t.id.replace(/^web-/, "").replace(/-landing$/, "")
    const k = rest.split("-").slice(2).join("-")
    if (!keys.has(k)) out.push({ screen: t.id, index: -1, level: "warn", message: "id 里的风格 key 不在 ARCHETYPES 中：" + k })
  }
  return out
}

/**
 * 两套模板的「组件骨架」相似度（0–100）：**逐个 item 按下标比** `kind+x+y`。
 *
 * 指纹刻意**不含文案** —— 「同一套版式换一套词」正是要抓的假多样性：
 * 屏名与文案都不同、用户看着不一样，但几何完全一样，本质上只交付了一套模板。
 *
 *  曾经写成「把指纹拼成字符串再逐字符比」，那算出来的是无意义值
 * （2 个 item 里 1 个相同会得到 75%）。必须按 item 下标比。
 */
export function skeletonSimilar(a: readonly TItem[], b: readonly TItem[]): number {
  if (!a.length || !b.length) return 0
  const n = Math.min(a.length, b.length)
  let same = 0
  for (let i = 0; i < n; i++) {
    if (a[i].kind === b[i].kind && a[i].x === b[i].x && a[i].y === b[i].y) same++
  }
  return Math.round((same / n) * 100)
}

/** 相似度达到这个百分比就判为「同一套模板换皮」 */
export const WEB_DUP_THRESHOLD = 70

/**
 * 单屏雷同阈值，比整套严格得多。
 *
 * 整套的相似度是**跨屏平均**的，所以「A 站的一屏被 B 站整段照抄」会被平均掉。
 * 单屏照抄是最容易发生的形态（复制一屏改两个字），所以单独设一个更严的阈值。
 * 实测真发生过：某两套站点的「关于我们」/「关于」在 `kind+x+y` 上 100% 相同，
 * 而整套 `checkDistinct` 报 0 —— 那一版是漏的。
 */
export const WEB_SCREEN_DUP_THRESHOLD = 90

/**
 * 查「N 套模板其实是同一套」的重复。
 *
 * 逐项雷同率靠**同屏序号对齐**比较，所以只在屏数与逐屏件数都一致的配对之间算 ——
 * 件数不同说明作者确实重新排过版，不该报。
 *
 * 背景：实测抓到过 cn-c 的 5 套站点两两雷同 89–99%、
 * intl-c 的 5 套长页两两雷同 95–100%，而 `checkAll` / `checkCompliance` 全绿 ——
 * 也就是说**当时没有任何一条校验能发现「交付 5 套实际只有 1 套」**。
 */
export function checkDistinct(sites: readonly WebSite[], landings: readonly WebLanding[]): WebIssue[] {
  const out: WebIssue[] = []

  const scan = (a: { id: string; screens: WebScreen[] }, b: { id: string; screens: WebScreen[] }) => {
    if (a.screens.length !== b.screens.length) return
    // 逐屏按 item 下标比 kind+x+y；屏内件数不同**不豁免** ——
    // 早期版本在这里直接 return，等于「多塞 3 个组件就能绕过检查」，
    // 那是个可被无意（或有意）利用的漏洞。改成只比公共前缀。
    let same = 0
    let tot = 0
    for (let i = 0; i < a.screens.length; i++) {
      const x = a.screens[i].items
      const y = b.screens[i].items
      const len = Math.min(x.length, y.length)
      if (len === 0) continue
      tot += len
      for (let j = 0; j < len; j++) {
        if (x[j].kind === y[j].kind && x[j].x === y[j].x && x[j].y === y[j].y) same++
      }
    }
    if (!tot) return
    const pct = Math.round((same / tot) * 100)
    if (pct >= WEB_DUP_THRESHOLD) {
      out.push({
        screen: b.id,
        index: -1,
        level: "error",
        message: "与 " + a.id + " 骨架雷同 " + pct + "%（阈值 " + WEB_DUP_THRESHOLD +
          "%）—— 这是同一套模板换名，不是两套",
      })
    }
  }

  for (let i = 0; i < sites.length; i++) {
    for (let j = i + 1; j < sites.length; j++) scan(sites[i], sites[j])
  }

  // ── 单屏被整段照抄 ──
  // 上面的 scan 是**跨屏取平均**的，所以「A 站的『关于我们』和 B 站的『关于』逐项完全一样」
  // 会被平均掉。实测真发生过：finance-bank 的「关于我们」与 social-community 的「关于」
  // 在 kind+x+y 上 100% 相同（只有文案与底色不同），而整套 checkDistinct 报 0。
  // 单屏整段照抄是最容易发生的形态（作者复制一屏改两个字），所以必须单独比每一屏。
  // 同一对屏会被 (i,j) 与 (j,i) 各扫一遍，用 seen 去重，只报一次。
  // 同一套模板内部的两屏也要比（`i === j` 不能 continue）——
  // 同一套里两屏雷同也是错。自比由下面的 `sa === sb` 挡掉。
  const seen = new Set<string>()
  for (let i = 0; i < sites.length; i++) {
    for (let j = 0; j < sites.length; j++) {
      for (const sa of sites[i].screens) {
        for (const sb of sites[j].screens) {
          if (sa === sb) continue
          const keyA = sites[i].id + " " + sa.name
          const keyB = sites[j].id + " " + sb.name
          if (seen.has(keyA + " " + keyB)) continue
          const pct = skeletonSimilar(sa.items, sb.items)
          if (pct < WEB_SCREEN_DUP_THRESHOLD) continue
          seen.add(keyA + " " + keyB)
          seen.add(keyB + " " + keyA)
          out.push({
            screen: sites[i].id + " / " + sa.name,
            index: -1,
            level: "error",
            message: "这一屏与 " + sites[j].id + " 的「" + sb.name + "」逐项雷同 " + pct +
              "%（单屏阈值 " + WEB_SCREEN_DUP_THRESHOLD +
              "%）—— 单屏被整段照抄了，整套平均分会把它盖掉",
          })
        }
      }
    }
  }

  for (let i = 0; i < landings.length; i++) {
    for (let j = i + 1; j < landings.length; j++) {
      const s = skeletonSimilar(landings[i].items, landings[j].items)
      if (s >= WEB_DUP_THRESHOLD) {
        out.push({
          screen: landings[j].id,
          index: -1,
          level: "error",
          message: "与 " + landings[i].id + " 骨架雷同 " + s + "%（阈值 " + WEB_DUP_THRESHOLD +
            "%）—— 这是同一套长页换词",
        })
      }
    }
  }
  return out
}