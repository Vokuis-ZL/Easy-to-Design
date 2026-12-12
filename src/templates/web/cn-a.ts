import type { TItem } from "../../templates"
import type { WebLanding, WebScreen, WebSite } from "../../lib/web-tpl"

type K = TItem["kind"]

const it = (kind: K, x: number, y: number, w: number, h: number, text = "", note?: string, style?: string): TItem => ({
  kind, x, y, w, h, text, note, style,
})

const C2: number[] = [96, 664]
const C3: number[] = [96, 472, 848]
const C4: number[] = [96, 376, 656, 936]
const P3: number[] = [224, 552, 880]

const grid2 = (y: number, h: number, texts: string[], style?: string): TItem[] =>
  C2.map((x, i) => it("card", x, y, 520, h, texts[i] ?? "", undefined, style))
const grid3 = (y: number, h: number, texts: string[], style?: string): TItem[] =>
  C3.map((x, i) => it("card", x, y, 336, h, texts[i] ?? "", undefined, style))
const grid4 = (y: number, h: number, texts: string[], style?: string): TItem[] =>
  C4.map((x, i) => it("card", x, y, 248, h, texts[i] ?? "", undefined, style))
const price3 = (y: number, h: number, texts: string[], style?: string): TItem[] =>
  P3.map((x, i) => it("card", x, y, 304, h, texts[i] ?? "", undefined, style))

const chrome = (accent: string, logo: string, menu: string, cta: string, ctaNote?: string): TItem[] => [
  it("appbar", 0, 0, 1280, 88, logo),
  it("box", 96, 24, 40, 40, "", undefined, accent),
  it("text", 152, 28, 224, 32, logo),
  it("navbar", 560, 24, 464, 44, menu),
  it("primary", 1040, 20, 144, 48, cta, ctaNote),
]

const chromeFull = (accent: string, logo: string, menu: string, cta: string, ctaNote: string): TItem[] => [
  ...chrome(accent, logo, menu, cta, ctaNote),
  it("iconbtn", 1192, 20, 48, 48, ""),
  it("divider", 96, 88, 1088, 24, ""),
]

const footer = (accent: string, panel: string, logo: string): TItem[] => [
  it("box", 0, 700, 1280, 100, "", undefined, panel),
  it("divider", 96, 700, 1088, 24, ""),
  it("box", 96, 744, 32, 32, "", undefined, accent),
  it("text", 144, 744, 288, 32, logo),
  it("text", 464, 744, 144, 32, "服务支持"),
  it("text", 656, 744, 144, 32, "关于我们"),
  it("text", 848, 744, 144, 32, "加入我们"),
  it("iconbtn", 1136, 736, 48, 48, ""),
]

interface HomeCopy {
  bg: string
  accent: string
  tint: string
  panel: string
  logo: string
  menu: string
  cta: string
  ctaNote: string
  heroTitle: string
  heroSub: string
  heroCta: string
  heroNote: string
  heroCta2: string
  heroNote2: string
  chips: string
  social: string
  heroImg: string
  statLabel: string
  stats: string[]
  featTitle: string
  featSub: string
  feats: string[]
}

/**
 * ── 五个首页：**刻意做成五套不同的骨架**，不是同一屏换词 ──
 *
 * 历史缺陷：这里原来只有一个 `home()`，五套站点共用，`kind + x + y` 逐项 100% 相同。
 * 整套 `checkDistinct` 是**跨屏取平均**的（6 屏只抄 1 屏 → 17–34%），刚好在 70% 阈值以下，
 * 所以整套检查报 0。是新增的「逐屏单独比」（`WEB_SCREEN_DUP_THRESHOLD = 90`）才把它抓出来。
 *
 * 现在按各自 tone 分开（不是随机抖坐标）：
 *
 * | 站点 | hero 构图 | 页边距 | 首屏栅格 | 件数 | 主色落点 |
 * |---|---|---|---|---|---|
 * | 暖色生活 | 通栏出血大图 + 居中大标题 | 96 | 3 联不等宽大图 | 24 | 底部 4 个小结块 |
 * | 玻璃看板 | 数据面板当 hero | 64 | 4 列指标 box | 33 | 面板内 3 根 linearbar |
 * | 促销电商 | 大色块 + 巨大价格 + 倒计时条 | 40 | 商品瀑布流 2+3 | 31 | 满宽倒计时 bg |
 * | 课程教育 | 图上文下（左大图 + 右竖排标题） | 128 | 4×2 课表网格 | 35 | 进度 linearbar |
 * | 医疗健康 | 医生头像领起 + 窄留白单列 | 176 | 竖排 5 步流程 | 32 | 首行 avatargroup |
 *
 * 页边距是最省力又最有效的杠杆：96 / 64 / 40 / 128 / 176 会整体错开所有 x 坐标。
 */
const warmHome = (c: HomeCopy): WebScreen => ({
  name: "首页",
  w: 1280,
  h: 1360,
  bg: c.bg,
  items: [
    ...chromeFull(c.accent, c.logo, c.menu, c.cta, c.ctaNote),
    // 通栏出血主视觉：图占满 1280，文案压在图下的居中轴上
    it("cover", 0, 88, 1280, 440, c.heroImg),
    it("badge", 96, 120, 168, 40, "本期主推"),
    it("title", 256, 568, 768, 96, c.heroTitle),
    it("text", 320, 680, 640, 44, c.heroSub),
    it("primary", 448, 752, 176, 56, c.heroCta, c.heroNote),
    it("ghost", 656, 752, 176, 56, c.heroCta2, c.heroNote2),
    it("chipgroup", 384, 840, 512, 40, c.chips),
    it("avatargroup", 96, 912, 200, 48, ""),
    it("text", 328, 920, 600, 32, c.social),
    // 三联不等宽大图（368 / 368 / 288），刻意不是等分栅格
    it("image", 96, 976, 368, 208, ""),
    it("camera", 496, 976, 368, 208, ""),
    it("camera", 896, 976, 288, 208, ""),
    it("dividertext", 96, 1216, 288, 24, c.statLabel),
    it("box", 96, 1264, 272, 72, c.stats[0], undefined, c.tint),
    it("box", 400, 1264, 272, 72, c.stats[1], undefined, c.tint),
    it("box", 704, 1264, 272, 72, c.stats[2], undefined, c.tint),
    it("box", 1008, 1264, 176, 72, c.stats[3], undefined, c.tint),
  ],
})

const glassHome = (c: HomeCopy): WebScreen => ({
  name: "首页",
  w: 1280,
  h: 1560,
  bg: c.bg,
  items: [
    // 顶部不放 navbar，用工具条 —— 这是看板的导航方式
    it("appbar", 0, 0, 1280, 88, c.logo),
    it("box", 64, 24, 40, 40, "", undefined, c.accent),
    it("text", 120, 28, 224, 32, c.logo),
    it("ftoolbar", 800, 24, 416, 48, "布局 主题 分享 导出"),
    it("tabs", 64, 120, 480, 48, c.menu),
    it("search", 592, 120, 368, 48, "搜指标或图表"),
    // hero 是一整块数据面板，不是图片
    it("bg", 64, 192, 1152, 392, "", undefined, c.panel),
    it("title", 96, 224, 560, 72, c.heroTitle),
    it("text", 96, 312, 560, 44, c.heroSub),
    it("skeleton", 736, 224, 208, 144, ""),
    it("loader", 704, 400, 48, 48, ""),
    it("circularbar", 792, 384, 144, 144, ""),
    it("linearbar", 992, 392, 192, 24, "本月达成"),
    it("linearbar", 992, 440, 192, 24, "上月对比"),
    it("linearbar", 992, 488, 192, 24, "目标线"),
    it("primary", 96, 472, 200, 56, c.heroCta, c.heroNote),
    it("ghost", 328, 472, 200, 56, c.heroCta2, c.heroNote2),
    it("chipgroup", 96, 616, 496, 40, c.chips),
    it("text", 96, 672, 560, 32, c.social),
    it("dividertext", 64, 736, 288, 24, c.statLabel),
    // 4 列指标 box
    it("box", 64, 792, 272, 128, c.stats[0], undefined, c.tint),
    it("box", 360, 792, 272, 128, c.stats[1], undefined, c.tint),
    it("box", 656, 792, 272, 128, c.stats[2], undefined, c.tint),
    it("box", 952, 792, 264, 128, c.stats[3], undefined, c.tint),
    it("dividertext", 64, 960, 288, 24, "六块能力"),
    it("title", 64, 1008, 560, 56, c.featTitle),
    it("text", 64, 1080, 640, 32, c.featSub),
    // 2+1 非对称能力卡
    it("card", 64, 1144, 368, 192, c.feats[0], undefined, c.panel),
    it("card", 456, 1144, 368, 192, c.feats[1], undefined, c.panel),
    it("card", 848, 1144, 368, 192, c.feats[2], undefined, c.panel),
    it("card", 64, 1360, 368, 152, c.feats[3], undefined, c.panel),
    it("snack", 456, 1360, 264, 52, "看板已保存"),
    it("badge", 752, 1360, 264, 48, "新版本已上线"),
  ],
})

const promoHome = (c: HomeCopy): WebScreen => ({
  name: "首页",
  w: 1280,
  h: 1440,
  bg: c.bg,
  items: [
    it("appbar", 0, 0, 1280, 88, c.logo),
    it("box", 40, 24, 40, 40, "", undefined, c.accent),
    it("text", 96, 28, 192, 32, c.logo),
    it("search", 320, 20, 352, 48, "搜索商品"),
    it("primary", 1104, 20, 136, 48, c.cta, c.ctaNote),
    // 满宽倒计时条 —— 促销站的招牌区块
    it("bg", 40, 104, 1200, 144, "", undefined, c.panel),
    it("text", 64, 144, 600, 40, c.chips),
    it("text", 1000, 132, 216, 32, "距结束"),
    it("badge", 1000, 176, 216, 48, "02:14:36"),
    it("dividertext", 40, 280, 240, 24, c.statLabel),
    it("title", 40, 328, 768, 96, c.heroTitle),
    it("text", 40, 440, 656, 44, c.heroSub),
    it("text", 880, 328, 240, 96, "2299 元"),
    it("primary", 40, 504, 240, 64, c.heroCta, c.heroNote),
    it("splitbtn", 312, 504, 256, 64, c.heroCta2),
    it("ghost", 600, 504, 208, 64, "收藏店铺"),
    it("chipgroup", 40, 600, 600, 40, "家电 生鲜 日用 囤货 美妆"),
    it("divider", 40, 664, 1200, 24, ""),
    // 商品瀑布流：上排 3 个不等高，下排 2 个错位
    it("card", 40, 712, 376, 232, "会场主推 静音洗衣机", undefined, c.tint),
    it("card", 440, 712, 376, 152, "整点抢 浓缩洗衣液", undefined, c.tint),
    it("card", 840, 712, 400, 200, "囤货装 抽纸整箱", undefined, c.tint),
    it("card", 440, 888, 376, 232, "生鲜 冷链当日达", undefined, c.tint),
    it("card", 840, 936, 400, 176, "日用 低价补货", undefined, c.tint),
    it("camera", 40, 968, 376, 144, ""),
    it("dividertext", 40, 1152, 288, 24, "服务承诺"),
    it("title", 40, 1200, 560, 56, c.featTitle),
    it("text", 40, 1272, 720, 36, c.featSub),
    it("list", 880, 1160, 360, 48, c.feats[0]),
    it("list", 880, 1224, 360, 48, c.feats[1]),
    it("list", 880, 1288, 360, 48, c.feats[2]),
    it("check", 40, 1336, 376, 36, c.feats[3]),
  ],
})

const eduHome = (c: HomeCopy): WebScreen => ({
  name: "首页",
  w: 1280,
  h: 1680,
  bg: c.bg,
  items: [
    it("appbar", 0, 0, 1280, 88, c.logo),
    it("box", 128, 24, 40, 40, "", undefined, c.accent),
    it("text", 184, 28, 240, 32, c.logo),
    it("navbar", 640, 24, 368, 44, c.menu),
    it("primary", 1024, 20, 128, 48, c.cta, c.ctaNote),
    it("divider", 128, 88, 1024, 24, ""),
    // 图上文下：左 512 大图，右侧窄列竖排标题
    it("cover", 128, 144, 512, 384, c.heroImg),
    it("title", 704, 168, 448, 120, c.heroTitle),
    it("text", 704, 312, 448, 64, c.heroSub),
    it("primary", 704, 400, 208, 56, c.heroCta, c.heroNote),
    it("ghost", 936, 400, 208, 56, c.heroCta2, c.heroNote2),
    it("badge", 936, 464, 208, 40, "报名立减 300"),
    it("chipgroup", 704, 488, 448, 40, c.chips),
    it("dividertext", 128, 576, 288, 24, c.statLabel),
    // 主色落点：整条学习进度
    it("linearbar", 128, 624, 1024, 24, "本周学习进度 68%"),
    it("text", 128, 672, 512, 36, c.social),
    it("avatargroup", 704, 672, 200, 48, ""),
    it("dividertext", 128, 752, 288, 24, "课程目录"),
    it("search", 128, 800, 384, 48, "搜索课程"),
    it("dropdown", 536, 800, 240, 48, "难度：全部"),
    it("tabs", 128, 880, 1024, 48, "全部 前端 数据 设计 运营"),
    // 4×2 课表网格
    it("card", 128, 960, 240, 224, c.feats[0], undefined, c.tint),
    it("card", 392, 960, 240, 224, c.feats[1], undefined, c.tint),
    it("card", 656, 960, 240, 224, c.feats[2], undefined, c.tint),
    it("card", 920, 960, 240, 224, c.stats[0], undefined, c.tint),
    it("card", 128, 1208, 240, 208, c.stats[1], undefined, c.tint),
    it("card", 392, 1208, 240, 208, c.stats[2], undefined, c.tint),
    it("card", 656, 1208, 240, 208, c.stats[3], undefined, c.tint),
    it("card", 920, 1208, 240, 208, c.feats[3], undefined, c.tint),
    // 讲师卡
    it("dividertext", 128, 1472, 288, 24, "授课导师"),
    it("avatar", 128, 1520, 96, 96, ""),
    it("text", 248, 1528, 400, 40, "授课导师 · 前端方向"),
    it("text", 248, 1584, 400, 32, "12 年一线经验 · 带过 3800 课时"),
    it("title", 704, 1520, 448, 56, c.featTitle),
    it("text", 704, 1592, 448, 36, c.featSub),
  ],
})

const careHome = (c: HomeCopy): WebScreen => ({
  name: "首页",
  w: 1280,
  h: 1480,
  bg: c.bg,
  items: [
    // 页边距 176：全场最窄，靠留白而不是靠色块撑稳重
    it("appbar", 0, 0, 1280, 88, c.logo),
    it("box", 176, 24, 40, 40, "", undefined, c.accent),
    it("text", 232, 28, 240, 32, c.logo),
    it("navbar", 720, 24, 360, 44, c.menu),
    it("primary", 1104, 20, 96, 48, c.cta, c.ctaNote),
    it("divider", 176, 88, 928, 24, ""),
    // 医生头像领起首屏，可信度优先于视觉冲击
    it("avatargroup", 176, 152, 224, 48, ""),
    it("text", 424, 160, 680, 32, c.social),
    it("cover", 880, 152, 224, 320, c.heroImg),
    it("camera", 880, 496, 224, 168, ""),
    it("title", 176, 232, 640, 96, c.heroTitle),
    it("text", 176, 352, 600, 64, c.heroSub),
    it("primary", 176, 448, 224, 56, c.heroCta, c.heroNote),
    it("ghost", 424, 448, 224, 56, c.heroCta2, c.heroNote2),
    it("chipgroup", 176, 536, 560, 40, c.chips),
    // 左列：竖排五步就医流程
    it("dividertext", 176, 712, 240, 24, "五步就医"),
    it("list", 176, 760, 520, 56, "一 线上预约，选科室与医生"),
    it("list", 176, 832, 520, 56, "二 分时段到诊，平均候诊 18 分钟"),
    it("list", 176, 904, 520, 56, "三 医生问诊，常规检验当场出"),
    it("list", 176, 976, 520, 56, "四 缴费取药，窗口免排队"),
    it("list", 176, 1048, 520, 56, "五 复诊提醒，报告在线可查"),
    // 右列：一枚大环 + 三根细条
    it("dividertext", 720, 712, 240, 24, c.statLabel),
    it("circularbar", 720, 768, 120, 120, ""),
    it("text", 856, 792, 280, 32, "患者满意度 4.9 分"),
    it("linearbar", 720, 920, 384, 24, c.stats[0]),
    it("linearbar", 720, 968, 384, 24, c.stats[1]),
    it("linearbar", 720, 1016, 384, 24, c.stats[2]),
    it("card", 720, 1072, 480, 160, c.feats[0], undefined, c.panel),
    it("dividertext", 176, 1144, 288, 24, "我们做在前面"),
    it("title", 176, 1192, 560, 56, c.featTitle),
    it("text", 176, 1264, 600, 36, c.featSub),
    it("check", 176, 1336, 352, 36, c.feats[1]),
    it("check", 552, 1336, 352, 36, c.feats[2]),
    it("check", 176, 1400, 352, 36, c.feats[3]),
  ],
})

interface LandingCopy {
  bg: string
  accent: string
  tint: string
  panel: string
  logo: string
  menu: string
  cta: string
  heroTitle: string
  heroSub: string
  heroCta: string
  heroCta2: string
  chips: string
  bandText: string
  bandBadge: string
  bandFx?: boolean
  featLabel: string
  featTitle: string
  feats: string[]
  metricLabel: string
  metrics: string[]
  extraTitle: string
  extras: TItem[]
  voiceTitle: string
  voices: string[]
  priceLabel: string
  priceTitle: string
  prices: string[]
  faqTitle: string
  faqs: string
  copy: string
}

const landingBody = (o: LandingCopy): TItem[] => [
  ...chrome(o.accent, o.logo, o.menu, o.cta),
  it("title", 96, 152, 640, 88, o.heroTitle),
  it("text", 96, 256, 640, 44, o.heroSub),
  it("primary", 96, 320, 216, 56, o.heroCta),
  it("ghost", 336, 320, 216, 56, o.heroCta2),
  it("chipgroup", 96, 400, 456, 40, o.chips),
  it("cover", 736, 152, 448, 320, "主视觉"),
  it("camera", 736, 496, 216, 144, ""),
  it("bg", 0, 688, 1280, 120, "", undefined, o.panel),
  ...(o.bandFx ? [it("fxbg", 0, 688, 1280, 120, "")] : []),
  it("text", 96, 712, 720, 32, o.bandText),
  it("badge", 1000, 708, 120, 32, o.bandBadge),
  it("dividertext", 96, 872, 288, 24, o.featLabel),
  it("title", 96, 920, 560, 56, o.featTitle),
  ...grid3(1008, 200, o.feats, o.tint),
  ...grid4(1352, 128, o.metrics),
  it("title", 96, 1568, 560, 56, o.extraTitle),
  ...o.extras,
  it("title", 96, 2064, 560, 56, o.voiceTitle),
  ...grid2(2144, 224, o.voices, o.panel),
  it("dividertext", 96, 2472, 288, 24, o.priceLabel),
  it("title", 96, 2520, 560, 56, o.priceTitle),
  ...price3(2608, 280, o.prices, o.tint),
  it("title", 96, 2984, 400, 56, o.faqTitle),
  it("list", 96, 3064, 560, 56, o.faqs),
  it("box", 0, 3304, 1280, 120, "", undefined, o.panel),
  it("divider", 96, 3304, 1088, 24, ""),
  it("box", 96, 3348, 32, 32, "", undefined, o.accent),
  it("text", 144, 3348, 288, 32, o.logo),
  it("text", 96, 3408, 720, 32, o.copy),
]

const WARM = {
  accent: "#C2703D",
  bg: "#FAF6F0",
  panel: "#F1E7DA",
  tint: "#F6EFE6",
}

const GLASS = {
  accent: "#5B6CFF",
  bg: "#EEF1FA",
  panel: "#E2E7F7",
  tint: "#F4F6FD",
}

const PROMO = {
  accent: "#E11D48",
  bg: "#FFF5F6",
  panel: "#FFE3E8",
  tint: "#FFEFF1",
}

const EDU = {
  accent: "#0E9384",
  bg: "#F5FBFA",
  panel: "#E1F2EE",
  tint: "#EDF8F5",
}

const CARE = {
  accent: "#0F9D9C",
  bg: "#F7FCFC",
  panel: "#E0F2F1",
  tint: "#EEF8F8",
}

const warmLifeSite: WebSite = {
  id: "web-cn-a-warm-life",
  name: "暖色生活方式",
  desc: "六屏日常好物官网：首页大图主视觉、按空间分的方案清单、用户故事、三档订阅定价、团队与到访信息，底部统一服务页脚。",
  styleNote: "米杏底色、圆角大图块、柔和阴影",
  region: "cn",
  screens: [
    warmHome({
      ...WARM,
      logo: "木言好物",
      menu: "首页 方案 案例 定价 关于",
      cta: "订阅清单",
      ctaNote: "订阅定价",
      heroTitle: "把日子过成喜欢的样子",
      heroSub: "从一件耐用的家具开始，替你的家挑出经得起时间的日常",
      heroCta: "看看本期方案",
      heroNote: "家居方案",
      heroCta2: "读用户故事",
      heroNote2: "用户故事",
      chips: "客厅 卧室 餐桌 收纳",
      social: "本周有 1,842 个家庭加入",
      heroImg: "客厅场景实拍",
      statLabel: "本月小结",
      stats: ["96% 复购意愿", "4.9 平均评分", "72 小时发货", "12 个月质保"],
      featTitle: "为什么选这份好物清单",
      featSub: "从材质、工艺到售后，每一件都过了我们的实测",
      feats: ["实木与棉麻为主", "小批量手工制作", "30 天无忧退换", "说明书随箱附赠"],
    }),
    {
      name: "家居方案",
      w: 1280,
      h: 800,
      bg: WARM.bg,
      items: [
        ...chromeFull(WARM.accent, "木言好物", "首页 方案 案例 定价 关于", "订阅清单", "订阅定价"),
        it("title", 96, 136, 560, 64, "按空间挑一套完整方案"),
        it("text", 96, 216, 560, 40, "四个空间模板，含家具、灯具与收纳清单"),
        it("tabs", 96, 276, 520, 48, "客厅 卧室 餐厅 书房"),
        it("primary", 96, 344, 208, 56, "查看清单", "订阅定价"),
        it("ghost", 336, 344, 208, 56, "对比方案", "用户故事"),
        it("list", 96, 424, 560, 56, "客厅：三人布艺沙发加实木边几"),
        it("list", 96, 488, 560, 56, "卧室：乳胶床垫配遮光窗帘"),
        it("list", 96, 552, 560, 56, "餐厅：四人长桌配三头吊灯"),
        it("dividertext", 96, 632, 288, 24, "更多参考"),
        it("image", 736, 136, 216, 240, ""),
        it("camera", 968, 136, 216, 240, ""),
        it("map", 736, 400, 448, 240, "门店与体验点位置"),
        ...footer(WARM.accent, WARM.panel, "木言好物"),
      ],
    },
    {
      name: "用户故事",
      w: 1280,
      h: 800,
      bg: WARM.bg,
      items: [
        ...chromeFull(WARM.accent, "木言好物", "首页 方案 案例 定价 关于", "订阅清单", "订阅定价"),
        it("title", 96, 136, 560, 56, "住在这些家里的人怎么说"),
        it("text", 96, 208, 640, 36, "都是真实订单后的回访，照片由顾客自己拍"),
        it("chipgroup", 96, 264, 440, 40, "全部 一室 两室 三室 复式"),
        ...grid4(320, 160, ["一居室焕新", "两室混搭", "三代同住", "旧房改造"], WARM.tint),
        it("circularbar", 96, 504, 72, 72, ""),
        it("text", 192, 512, 368, 36, "推荐意愿 96%"),
        it("linearbar", 600, 528, 584, 24, "回访覆盖率"),
        it("card", 736, 504, 448, 160, "读者问答：怎么搭配不容易看腻", undefined, WARM.panel),
        ...footer(WARM.accent, WARM.panel, "木言好物"),
      ],
    },
    {
      name: "订阅定价",
      w: 1280,
      h: 800,
      bg: WARM.bg,
      items: [
        ...chromeFull(WARM.accent, "木言好物", "首页 方案 案例 定价 关于", "订阅清单", "订阅定价"),
        it("title", 96, 136, 560, 56, "三档订阅，随时能停"),
        it("text", 96, 208, 640, 36, "按季度寄送清单，可随时暂停或更换"),
        it("navrail", 96, 264, 96, 360, "月付 季付 年付"),
        ...price3(264, 264, ["轻享版 每季 1 件", "常驻版 每季 3 件", "全屋版 每季 6 件"], WARM.tint),
        it("check", 224, 552, 304, 36, "含季度实物清单"),
        it("check", 552, 552, 304, 36, "支持随时暂停"),
        it("check", 880, 552, 304, 36, "可免费换货一次"),
        it("switch", 224, 608, 64, 32, ""),
        it("text", 320, 608, 264, 32, "到期前 7 天提醒"),
        it("text", 224, 656, 560, 32, "三档都能在账号里暂停或更换清单"),
        ...footer(WARM.accent, WARM.panel, "木言好物"),
      ],
    },
    {
      name: "关于我们",
      w: 1280,
      h: 800,
      bg: WARM.bg,
      items: [
        ...chromeFull(WARM.accent, "木言好物", "首页 方案 案例 定价 关于", "订阅清单", "订阅定价"),
        it("cover", 96, 136, 560, 288, "工作室一角"),
        it("title", 96, 448, 560, 56, "我们做的这件事"),
        it("text", 96, 516, 560, 64, "从一间小仓库起步，只做耐看的日用品"),
        it("avatargroup", 96, 596, 200, 48, ""),
        it("text", 96, 652, 560, 40, "12 位同事与 30 位长期合作工匠"),
        it("card", 736, 136, 448, 200, "我们的三条原则", undefined, WARM.panel),
        it("list", 736, 352, 448, 48, "材质先过安全检测"),
        it("list", 736, 408, 448, 48, "定价公开，不做套路"),
        it("list", 736, 464, 448, 48, "坏了就修，不劝退"),
        it("map", 736, 528, 448, 164, "工作室与仓库位置"),
        ...footer(WARM.accent, WARM.panel, "木言好物"),
      ],
    },
    {
      name: "联系我们",
      w: 1280,
      h: 800,
      bg: WARM.bg,
      items: [
        ...chromeFull(WARM.accent, "木言好物", "首页 方案 案例 定价 关于", "订阅清单", "订阅定价"),
        it("title", 96, 136, 560, 56, "来坐坐，我们回得很快"),
        it("text", 96, 208, 640, 36, "工作日 9:00-18:00，工作室可预约到访"),
        it("input", 96, 264, 560, 56, "你的称呼"),
        it("input", 96, 336, 560, 56, "手机号"),
        it("dropdown", 96, 408, 280, 48, "咨询类型"),
        it("input", 96, 472, 280, 56, "所在城市"),
        it("radio", 96, 544, 280, 36, "希望电话沟通"),
        it("switch", 416, 544, 64, 32, ""),
        it("check", 96, 584, 320, 36, "同意隐私说明"),
        it("splitbtn", 96, 632, 240, 56, "发送咨询"),
        it("dialog", 736, 264, 448, 200, "预约到访后可先看实样"),
        it("extfab", 736, 480, 216, 56, "看订阅规则"),
        it("map", 736, 552, 224, 140, "工作室位置"),
        it("camera", 976, 552, 208, 140, ""),
        ...footer(WARM.accent, WARM.panel, "木言好物"),
      ],
    },
  ],
}

const glassDashSite: WebSite = {
  id: "web-cn-a-glass-dash",
  name: "玻璃拟态仪表",
  desc: "六屏数据服务官网：首页看板主视觉、能力六宫格、三种落地节奏、按坐席计费的价格页、原则与隐私说明、以及带交互示例的咨询页。",
  styleNote: "模糊卡片、渐变底、悬浮层次",
  region: "cn",
  screens: [
    glassHome({
      ...GLASS,
      logo: "折光数据",
      menu: "首页 能力 方案 价格 关于",
      cta: "免费试用",
      ctaNote: "价格",
      heroTitle: "把散落的数据，收成一块屏",
      heroSub: "接入数据源、配置看板、按时推送报告，一屏看清经营全貌",
      heroCta: "看看产品能力",
      heroNote: "产品能力",
      heroCta2: "看落地方案",
      heroNote2: "落地方案",
      chips: "经营总览 增长 渠道 留存",
      social: "已有 640 个团队在看这块屏",
      heroImg: "经营总览看板",
      statLabel: "上季度小结",
      stats: ["99.9% 服务可用", "12 分钟完成接入", "640 支团队", "38 种图表"],
      featTitle: "这块屏能做哪些事",
      featSub: "从数据接入到告警推送，一套配置走完全流程",
      feats: ["拖拽式看板编辑器", "分钟级增量同步", "异常阈值告警", "多角色权限视图"],
    }),
    {
      name: "产品能力",
      w: 1280,
      h: 800,
      bg: GLASS.bg,
      items: [
        ...chromeFull(GLASS.accent, "折光数据", "首页 能力 方案 价格 关于", "免费试用", "价格"),
        it("title", 96, 136, 560, 64, "六块能力，拼成完整链路"),
        it("text", 96, 216, 560, 40, "从接入到分发，每一步都能单独使用"),
        it("navrail", 96, 272, 96, 392, "总览 接入 配置 分发 权限 计费"),
        it("card", 224, 272, 480, 120, "数据接入：数据库、日志与表格", undefined, GLASS.panel),
        it("list", 224, 412, 480, 56, "增量同步，延迟中位数 90 秒"),
        it("list", 224, 480, 480, 56, "异常自动去重并补数"),
        it("button", 224, 552, 208, 56, "申请试用看板", "价格"),
        it("ftoolbar", 736, 272, 448, 64, "布局 主题 分享 导出"),
        it("skeleton", 736, 352, 216, 144, ""),
        it("loader", 976, 400, 48, 48, ""),
        it("text", 736, 512, 216, 32, "看板结构预览"),
        it("tabs", 736, 552, 448, 48, "日 周 月 季"),
        it("search", 736, 616, 300, 48, "搜指标或图表"),
        it("snack", 1016, 616, 168, 52, "已保存视图"),
        ...footer(GLASS.accent, GLASS.panel, "折光数据"),
      ],
    },
    {
      name: "落地方案",
      w: 1280,
      h: 800,
      bg: GLASS.bg,
      items: [
        ...chromeFull(GLASS.accent, "折光数据", "首页 能力 方案 价格 关于", "免费试用", "价格"),
        it("title", 96, 136, 560, 56, "三种节奏，从一周到一季度"),
        it("text", 96, 208, 640, 36, "按团队现状选节奏，不做一次性大迁移"),
        ...grid3(264, 200, ["按周例会：只看变化", "按月复盘：拆到渠道", "按日监控：盯住异常"], GLASS.tint),
        it("list", 96, 496, 336, 56, "第一步 先接三个核心数据源"),
        it("list", 472, 496, 336, 56, "第二步 拉齐口径与字段"),
        it("list", 848, 496, 336, 56, "第三步 把告警接到值班群"),
        it("dividertext", 96, 584, 288, 24, "交付清单"),
        it("text", 96, 624, 560, 40, "含一次现场培训与两份操作手册"),
        it("licon", 736, 584, 72, 72, ""),
        it("text", 840, 600, 344, 32, "本周新接入 12 个数据源"),
        it("linearbar", 840, 644, 344, 24, "任务完成度"),
        ...footer(GLASS.accent, GLASS.panel, "折光数据"),
      ],
    },
    {
      name: "价格",
      w: 1280,
      h: 800,
      bg: GLASS.bg,
      items: [
        ...chromeFull(GLASS.accent, "折光数据", "首页 能力 方案 价格 关于", "免费试用", "价格"),
        it("title", 96, 136, 560, 56, "按坐席计费，随时调整"),
        it("text", 96, 208, 640, 36, "年付享折扣，团队规模变更按天折算"),
        it("navrail", 96, 264, 96, 360, "基础 团队 企业"),
        ...price3(264, 264, ["基础版 5 坐席起", "团队版 20 坐席", "企业版 不限坐席"], GLASS.tint),
        it("switch", 224, 552, 64, 32, ""),
        it("text", 320, 552, 240, 32, "年付折扣已开启"),
        it("check", 552, 556, 304, 36, "含 10 位设计师坐席"),
        it("check", 880, 556, 304, 36, "含 2 年历史数据留存"),
        it("text", 224, 608, 560, 32, "规模变更按天折算，不足整月按天计"),
        it("button", 96, 640, 208, 56, "开始 14 天试用"),
        ...footer(GLASS.accent, GLASS.panel, "折光数据"),
      ],
    },
    {
      name: "关于我们",
      w: 1280,
      h: 800,
      bg: GLASS.bg,
      items: [
        ...chromeFull(GLASS.accent, "折光数据", "首页 能力 方案 价格 关于", "免费试用", "价格"),
        it("cover", 96, 136, 560, 272, "团队工作照"),
        it("title", 96, 432, 560, 56, "我们做工具，不做报表"),
        it("text", 96, 504, 560, 64, "六个人开始，先解决自己的看数问题"),
        it("avatargroup", 96, 592, 200, 48, ""),
        it("text", 96, 652, 560, 40, "38 位同事，服务 640 支团队"),
        it("card", 736, 136, 448, 192, "四个原则", undefined, GLASS.panel),
        it("list", 736, 352, 448, 48, "默认开放，不用额外开关藏功能"),
        it("list", 736, 408, 448, 48, "失败要留日志，不静默吞掉"),
        it("list", 736, 464, 448, 48, "数据只留在你自己的空间"),
        it("dialog", 736, 528, 448, 164, "常见问题：数据存在哪里、多久删一次"),
        ...footer(GLASS.accent, GLASS.panel, "折光数据"),
      ],
    },
    {
      name: "联系我们",
      w: 1280,
      h: 800,
      bg: GLASS.bg,
      items: [
        ...chromeFull(GLASS.accent, "折光数据", "首页 能力 方案 价格 关于", "免费试用", "价格"),
        it("title", 96, 136, 560, 56, "把你的数据现状说给我们"),
        it("text", 96, 208, 640, 36, "工作日 10:00-19:00 有人值守"),
        it("input", 96, 264, 560, 56, "称呼"),
        it("input", 96, 336, 560, 56, "工作邮箱"),
        it("dropdown", 96, 408, 280, 48, "数据源数量"),
        it("slider", 96, 472, 280, 36, ""),
        it("radio", 96, 520, 280, 36, "需要方案评审"),
        it("check", 96, 568, 320, 36, "同意隐私说明"),
        it("splitbtn", 96, 616, 240, 56, "提交"),
        it("html", 736, 248, 448, 180, "看板交互示例"),
        it("map", 736, 444, 216, 152, "办公地点"),
        it("camera", 976, 444, 208, 152, ""),
        it("dialog", 736, 612, 448, 80, "提交前可先预览一遍要发送的内容"),
        ...footer(GLASS.accent, GLASS.panel, "折光数据"),
      ],
    },
  ],
}

const promoShopSite: WebSite = {
  id: "web-cn-a-promo-shop",
  name: "大促电商",
  desc: "六屏促销电商：首页倒计时主视觉、商品详情页价格与规格、活动会场倒计时条、热销榜单、优惠规则说明与售后联系入口。",
  styleNote: "高饱和促销色、价格字号极大、倒计时条",
  region: "cn",
  screens: [
    promoHome({
      ...PROMO,
      logo: "好物集市",
      menu: "首页 商品 会场 榜单 规则",
      cta: "领券进场",
      ctaNote: "活动会场",
      heroTitle: "这波好物，先到先得",
      heroSub: "每天十点上新，家电日用与生鲜同日送达",
      heroCta: "去活动会场",
      heroNote: "活动会场",
      heroCta2: "看热销榜单",
      heroNote2: "热销榜单",
      chips: "满 199 减 30 新人券 免运费",
      social: "已有 38 万人加入这场抢购",
      heroImg: "会场主视觉",
      statLabel: "本场战报",
      stats: ["12 小时成交破亿", "8.6 万单秒发", "4.9 分商品好评", "30 天价保"],
      featTitle: "为什么在这儿买",
      featSub: "正品保障、极速发货、七天无理由，规则都写在下单前",
      feats: ["自营仓直发", "缺货自动补发", "价保 30 天", "支持以旧换新"],
    }),
    {
      name: "商品详情",
      w: 1280,
      h: 800,
      bg: PROMO.bg,
      items: [
        ...chromeFull(PROMO.accent, "好物集市", "首页 商品 会场 榜单 规则", "领券进场", "活动会场"),
        it("bg", 96, 136, 448, 440, "", undefined, PROMO.tint),
        it("cover", 120, 160, 400, 400, "商品主图"),
        it("camera", 96, 592, 216, 96, ""),
        it("image", 328, 592, 216, 96, ""),
        it("title", 608, 136, 576, 56, "静音变频洗衣机 10 公斤"),
        it("text", 608, 208, 576, 40, "一级能效 十年质保 可旧换新"),
        it("dividertext", 608, 264, 240, 24, "已售 2.4 万件"),
        it("text", 920, 288, 264, 64, "2299 元"),
        it("chipgroup", 608, 384, 440, 40, "选容量 选套餐 选配送"),
        it("dropdown", 608, 440, 280, 48, "配送到：杭州市"),
        it("radio", 920, 444, 264, 36, "需要安装上门"),
        it("linearbar", 608, 548, 400, 24, "现货充足"),
        it("list", 608, 588, 576, 48, "满 199 减 30，新人券再减 20"),
        it("primary", 608, 648, 208, 56, "立即抢购"),
        it("button", 840, 648, 160, 56, "加入清单"),
        ...footer(PROMO.accent, PROMO.panel, "好物集市"),
      ],
    },
    {
      name: "活动会场",
      w: 1280,
      h: 800,
      bg: PROMO.bg,
      items: [
        ...chromeFull(PROMO.accent, "好物集市", "首页 商品 会场 榜单 规则", "领券进场", "活动会场"),
        it("bg", 0, 112, 1280, 96, "", undefined, PROMO.accent),
        it("text", 96, 136, 320, 32, "距本场结束"),
        it("badge", 440, 136, 96, 32, "02:14:36"),
        it("badge", 560, 136, 96, 32, "已抢 68%"),
        it("dividertext", 96, 240, 288, 24, "今日主会场"),
        ...grid3(288, 232, ["整屋焕新专场", "生鲜半日达", "小家电囤货"], PROMO.tint),
        it("chip", 96, 552, 140, 36, "满 199 减 30"),
        it("chip", 252, 552, 140, 36, "新人再减 20"),
        it("chip", 408, 552, 140, 36, "整单返券"),
        it("input", 736, 552, 300, 48, "输入手机号"),
        it("button", 1056, 548, 128, 56, "领券"),
        it("tabbar", 736, 620, 448, 56, "会场 商品 榜单 我的"),
        it("extfab", 96, 616, 200, 56, "看优惠规则"),
        ...footer(PROMO.accent, PROMO.panel, "好物集市"),
      ],
    },
    {
      name: "热销榜单",
      w: 1280,
      h: 800,
      bg: PROMO.bg,
      items: [
        ...chromeFull(PROMO.accent, "好物集市", "首页 商品 会场 榜单 规则", "领券进场", "活动会场"),
        it("title", 96, 136, 560, 56, "本周大家都在买"),
        it("text", 96, 208, 640, 36, "按成交速度排序，每 10 分钟刷新一次"),
        it("chipgroup", 96, 264, 440, 40, "综合 销量 价格 好评"),
        it("card", 96, 328, 520, 72, "1 静音变频洗衣机 10 公斤"),
        it("card", 96, 412, 520, 72, "2 冷萃咖啡壶 1.2 升"),
        it("card", 96, 496, 520, 72, "3 厚底不粘炒锅 32 厘米"),
        it("card", 96, 580, 520, 72, "4 洗护套装 三瓶装"),
        it("card", 736, 328, 448, 152, "榜单规则：同价位按 30 天销量排", undefined, PROMO.panel),
        it("text", 736, 496, 448, 32, "榜单每小时更新一次"),
        it("linearbar", 736, 544, 448, 24, "第一名占比"),
        it("circularbar", 736, 596, 72, 72, ""),
        it("text", 840, 616, 344, 32, "近 7 天换手率 42%"),
        ...footer(PROMO.accent, PROMO.panel, "好物集市"),
      ],
    },
    {
      name: "优惠规则",
      w: 1280,
      h: 800,
      bg: PROMO.bg,
      items: [
        ...chromeFull(PROMO.accent, "好物集市", "首页 商品 会场 榜单 规则", "领券进场", "活动会场"),
        it("title", 96, 136, 560, 56, "下单前先看规则"),
        it("dividertext", 96, 208, 240, 24, "怎么用"),
        it("list", 96, 248, 560, 56, "满减与券可叠加，结算页自动计算"),
        it("list", 96, 312, 560, 56, "价保 30 天：降价自动补差价"),
        it("list", 96, 376, 560, 56, "缺货自动补发，可随时取消"),
        it("list", 96, 440, 560, 56, "生鲜类不支持无理由退换"),
        it("dividertext", 96, 528, 240, 24, "常见疑问"),
        it("list", 96, 568, 560, 56, "发票怎么开"),
        it("list", 96, 632, 560, 56, "配送范围与时效"),
        it("card", 736, 136, 448, 168, "退换货说明：七天无理由", undefined, PROMO.panel),
        it("camera", 736, 328, 216, 152, ""),
        it("map", 976, 328, 208, 152, "发货仓位置"),
        it("skeleton", 736, 504, 216, 144, ""),
        it("loader", 976, 560, 48, 48, ""),
        it("text", 976, 616, 208, 32, "库存同步中"),
        ...footer(PROMO.accent, PROMO.panel, "好物集市"),
      ],
    },
    {
      name: "联系我们",
      w: 1280,
      h: 800,
      bg: PROMO.bg,
      items: [
        ...chromeFull(PROMO.accent, "好物集市", "首页 商品 会场 榜单 规则", "领券进场", "活动会场"),
        it("title", 96, 136, 560, 56, "客服与售后"),
        it("text", 96, 208, 640, 36, "每日 8:00-22:00 有人在线"),
        it("input", 96, 264, 560, 56, "订单号或手机号"),
        it("dropdown", 96, 336, 280, 48, "问题类型"),
        it("switch", 416, 340, 64, 32, ""),
        it("text", 512, 340, 144, 32, "只看未解决"),
        it("check", 96, 404, 320, 36, "允许客服回访"),
        it("radio", 96, 452, 280, 36, "电话回访"),
        it("search", 96, 520, 300, 48, "查订单物流"),
        it("snack", 96, 584, 448, 52, "已收到，我们会尽快回复"),
        it("bg", 736, 264, 448, 320, "", undefined, PROMO.tint),
        it("camera", 736, 600, 216, 88, ""),
        it("image", 968, 600, 216, 88, ""),
        it("fab", 1120, 600, 64, 64, ""),
        ...footer(PROMO.accent, PROMO.panel, "好物集市"),
      ],
    },
  ],
}

const courseEduSite: WebSite = {
  id: "web-cn-a-course-edu",
  name: "课程教育",
  desc: "六屏课程平台官网：首页报名主视觉、课程目录与筛选、四阶段学习路径、师资与学员评价、学费方案与助学金、以及试听预约表单。",
  styleNote: "柔和蓝绿、课程卡网格、进度与评价并重",
  region: "cn",
  screens: [
    eduHome({
      ...EDU,
      logo: "知径学堂",
      menu: "首页 课程 路径 师资 学费",
      cta: "预约试听",
      ctaNote: "联系我们",
      heroTitle: "三个月，把想学的本事练成",
      heroSub: "在职也能上的实操课，每节 20 分钟，配导师批改",
      heroCta: "看课程目录",
      heroNote: "课程目录",
      heroCta2: "了解学习路径",
      heroNote2: "学习路径",
      chips: "前端开发 数据分析 产品设计 运营增长",
      social: "本季已有 4.2 千人报名",
      heroImg: "课程主视觉",
      statLabel: "本季教学数据",
      stats: ["92% 完课率", "4.8 学员评分", "1 比 12 师生比", "36 小时内容"],
      featTitle: "课程具体怎么上",
      featSub: "录播随时看，直播答疑，作业有人改",
      feats: ["每周一次直播答疑", "作业 48 小时内批改", "结课可导出作品集", "满 8 周支持退款"],
    }),
    {
      name: "课程目录",
      w: 1280,
      h: 800,
      bg: EDU.bg,
      items: [
        ...chromeFull(EDU.accent, "知径学堂", "首页 课程 路径 师资 学费", "预约试听", "联系我们"),
        it("title", 96, 136, 560, 56, "本期共 24 门课"),
        it("text", 96, 208, 640, 36, "按方向筛选，点开看大纲与样例"),
        it("chipgroup", 96, 264, 480, 40, "全部 前端 数据 设计 运营 职业"),
        it("search", 96, 320, 360, 48, "搜索课程"),
        it("dropdown", 488, 320, 240, 48, "难度：全部"),
        ...grid2(464, 140, ["前端方向：8 门课 96 课时", "数据方向：6 门课 72 课时"], EDU.tint),
        it("dividertext", 96, 628, 288, 24, "看看怎么排"),
        it("card", 736, 264, 448, 168, "学习路径图：从入门到能独立上线", undefined, EDU.panel),
        it("list", 736, 456, 448, 56, "第一阶段 打基础 两周"),
        it("list", 736, 520, 448, 56, "第二阶段 做项目 四周"),
        it("list", 736, 584, 448, 56, "第三阶段 找工作 两周"),
        it("text", 736, 652, 448, 32, "本周进度 62%，还剩两个阶段"),
        ...footer(EDU.accent, EDU.panel, "知径学堂"),
      ],
    },
    {
      name: "学习路径",
      w: 1280,
      h: 800,
      bg: EDU.bg,
      items: [
        ...chromeFull(EDU.accent, "知径学堂", "首页 课程 路径 师资 学费", "预约试听", "联系我们"),
        it("title", 96, 136, 560, 56, "四阶段进阶路线"),
        it("text", 96, 208, 640, 36, "每个阶段都有目标、作业与反馈"),
        ...grid4(264, 168, ["一 打基础", "二 项目实战", "三 优化交付", "四 面试冲刺"], EDU.tint),
        it("list", 96, 456, 248, 56, "环境与工具：每周 3 小时"),
        it("list", 376, 456, 248, 56, "两个完整项目并结业"),
        it("list", 656, 456, 248, 56, "性能与体验优化清单"),
        it("list", 936, 456, 248, 56, "模拟面试四轮"),
        it("linearbar", 96, 544, 248, 24, "阶段完成度 30%"),
        it("linearbar", 656, 544, 248, 24, "阶段完成度 8%"),
        it("card", 96, 600, 560, 92, "第二阶段项目：做一个能上线的小站", undefined, EDU.panel),
        it("avatargroup", 736, 600, 200, 48, ""),
        it("text", 960, 608, 224, 32, "已组队 32 支"),
        ...footer(EDU.accent, EDU.panel, "知径学堂"),
      ],
    },
    {
      name: "师资与评价",
      w: 1280,
      h: 800,
      bg: EDU.bg,
      items: [
        ...chromeFull(EDU.accent, "知径学堂", "首页 课程 路径 师资 学费", "预约试听", "联系我们"),
        it("title", 96, 136, 560, 56, "谁在教，学完怎么说"),
        it("chipgroup", 96, 208, 440, 40, "全部 讲师 学员评价"),
        ...grid3(272, 224, ["讲师：前端方向 8 年经验", "讲师：数据方向 6 年经验", "讲师：设计方向 9 年经验"], EDU.tint),
        it("avatargroup", 96, 528, 200, 48, ""),
        it("text", 320, 536, 320, 32, "讲师平均从业 9 年"),
        it("card", 736, 528, 448, 164, "学员评价：结课三个月后拿到新岗位", undefined, EDU.panel),
        it("linearbar", 96, 600, 560, 24, "作业通过率 94%"),
        it("text", 96, 640, 560, 32, "共收集 3,180 条课后评分"),
        ...footer(EDU.accent, EDU.panel, "知径学堂"),
      ],
    },
    {
      name: "学费方案",
      w: 1280,
      h: 800,
      bg: EDU.bg,
      items: [
        ...chromeFull(EDU.accent, "知径学堂", "首页 课程 路径 师资 学费", "预约试听", "联系我们"),
        it("title", 96, 136, 560, 56, "三档学费，含作业批改"),
        it("text", 96, 208, 640, 36, "在校学员可申请助学金"),
        it("navrail", 96, 264, 96, 360, "标准 进阶 私教"),
        ...price3(264, 264, ["标准版 自助学", "进阶版 含答疑", "私教版 一对一"], EDU.tint),
        it("check", 224, 552, 304, 36, "含 24 门课与直播答疑"),
        it("check", 552, 552, 304, 36, "含简历与面试辅导"),
        it("check", 880, 552, 304, 36, "含 6 个月回放"),
        it("slider", 224, 608, 304, 36, ""),
        it("text", 224, 656, 560, 32, "助学金申请 9 月 1 日开放，可分期"),
        ...footer(EDU.accent, EDU.panel, "知径学堂"),
      ],
    },
    {
      name: "联系我们",
      w: 1280,
      h: 800,
      bg: EDU.bg,
      items: [
        ...chromeFull(EDU.accent, "知径学堂", "首页 课程 路径 师资 学费", "预约试听", "联系我们"),
        it("title", 96, 136, 560, 56, "招生与试听"),
        it("text", 96, 208, 640, 36, "工作日 10:00-19:00 有人答疑"),
        it("input", 96, 264, 560, 56, "你的称呼"),
        it("input", 96, 336, 560, 56, "手机号"),
        it("dropdown", 96, 408, 280, 48, "想学的方向"),
        it("radio", 96, 468, 280, 36, "先看样例课"),
        it("check", 96, 516, 320, 36, "同意报名须知"),
        it("splitbtn", 96, 564, 240, 56, "预约试听"),
        it("image", 736, 264, 216, 180, ""),
        it("camera", 976, 264, 208, 180, ""),
        it("map", 736, 472, 448, 180, "上课教室位置"),
        it("fabmenu", 1000, 380, 184, 300, "常见问题"),
        ...footer(EDU.accent, EDU.panel, "知径学堂"),
      ],
    },
  ],
}

const healthCareSite: WebSite = {
  id: "web-cn-a-health-care",
  name: "医疗健康",
  desc: "六屏门诊服务官网：首页预约主视觉、五类科室介绍、五步就医流程、常驻医生与出诊时间、公开的费用明细与报销说明、以及预约表单。",
  styleNote: "青蓝与白、强对比可读、信任感图标",
  region: "cn",
  screens: [
    careHome({
      ...CARE,
      logo: "清和门诊",
      menu: "首页 项目 流程 医生 费用",
      cta: "在线预约",
      ctaNote: "联系我们",
      heroTitle: "把看病这件事，排得明明白白",
      heroSub: "线上预约、分时段到诊、报告在线可查，全程不用多跑一趟",
      heroCta: "看看服务项目",
      heroNote: "服务项目",
      heroCta2: "了解就医流程",
      heroNote2: "就医流程",
      chips: "全科 儿科 口腔 体检 复诊",
      social: "本月已服务 6,300 人次",
      heroImg: "门诊环境实拍",
      statLabel: "本月小结",
      stats: ["平均候诊 18 分钟", "线上预约占 76%", "满意度 4.9 分", "24 小时报告可查"],
      featTitle: "我们把哪些事做在前面",
      featSub: "从预约到复查，每一步都有人跟进",
      feats: ["分时段到诊不排队", "报告在线随时查", "用药清单自动提醒", "家人可代为预约"],
    }),
    {
      name: "服务项目",
      w: 1280,
      h: 800,
      bg: CARE.bg,
      items: [
        ...chromeFull(CARE.accent, "清和门诊", "首页 项目 流程 医生 费用", "在线预约", "联系我们"),
        it("title", 96, 136, 560, 56, "五类科室，随时预约"),
        it("dividertext", 96, 208, 240, 24, "按科室看"),
        it("text", 96, 248, 640, 32, "初诊与复诊分开排，复诊优先"),
        ...grid3(312, 184, ["全科：常见病初诊", "儿科：生长发育", "口腔：洁牙与修复"], CARE.tint),
        ...grid3(528, 164, ["体检：套餐可选", "复诊：带上次报告", "检验：当日出结果"], CARE.tint),
        ...footer(CARE.accent, CARE.panel, "清和门诊"),
      ],
    },
    {
      name: "就医流程",
      w: 1280,
      h: 800,
      bg: CARE.bg,
      items: [
        ...chromeFull(CARE.accent, "清和门诊", "首页 项目 流程 医生 费用", "在线预约", "联系我们"),
        it("title", 96, 136, 560, 56, "五步看完病"),
        it("chipgroup", 96, 208, 480, 40, "全部 初诊 复诊 体检"),
        ...grid4(272, 168, ["一 线上预约", "二 到院取号", "三 医生问诊", "四 检查检验"], CARE.tint),
        it("list", 96, 464, 248, 56, "带好证件与既往报告"),
        it("list", 376, 464, 248, 56, "分时段到，少等 20 分钟"),
        it("list", 656, 464, 248, 56, "需空腹的项目提前告知"),
        it("list", 936, 464, 248, 56, "报告当晚推送到账号"),
        it("badge", 96, 552, 160, 32, "平均到院 3 次"),
        it("map", 736, 272, 448, 240, "院区位置"),
        it("camera", 736, 536, 216, 144, ""),
        it("image", 968, 536, 216, 144, ""),
        ...footer(CARE.accent, CARE.panel, "清和门诊"),
      ],
    },
    {
      name: "医生团队",
      w: 1280,
      h: 800,
      bg: CARE.bg,
      items: [
        ...chromeFull(CARE.accent, "清和门诊", "首页 项目 流程 医生 费用", "在线预约", "联系我们"),
        it("title", 96, 136, 560, 56, "常驻医生与出诊时间"),
        it("search", 96, 208, 360, 48, "按科室或姓名查找"),
        it("dropdown", 488, 208, 240, 48, "科室：全科"),
        it("tabbar", 96, 280, 448, 56, "全部 主治 专家"),
        ...grid3(360, 240, ["周敏 全科 主治 8 年", "陈立 儿科 副主任 12 年", "苏禾 口腔 主治 6 年"], CARE.tint),
        it("avatar", 96, 616, 72, 72, ""),
        it("avatar", 192, 616, 72, 72, ""),
        it("avatar", 288, 616, 72, 72, ""),
        it("text", 384, 632, 240, 32, "本周 12 位在诊"),
        it("licon", 736, 616, 72, 72, ""),
        it("snack", 840, 632, 344, 52, "号源每天 8:00 放号"),
        ...footer(CARE.accent, CARE.panel, "清和门诊"),
      ],
    },
    {
      name: "费用说明",
      w: 1280,
      h: 800,
      bg: CARE.bg,
      items: [
        ...chromeFull(CARE.accent, "清和门诊", "首页 项目 流程 医生 费用", "在线预约", "联系我们"),
        it("title", 96, 136, 560, 56, "价格公开，明细可查"),
        it("text", 96, 208, 640, 36, "各项检查与治疗的价格区间一览"),
        it("navrail", 96, 264, 96, 400, "挂号 检查 治疗"),
        it("list", 224, 264, 304, 56, "普通号 30 元"),
        it("list", 224, 320, 304, 56, "专家号 60 元"),
        it("list", 552, 264, 304, 56, "血常规 28 元"),
        it("list", 552, 320, 304, 56, "影像检查 180 元起"),
        it("list", 880, 264, 304, 56, "口腔洁牙 120 元"),
        it("list", 880, 320, 304, 56, "换药 45 元"),
        it("switch", 224, 400, 64, 32, ""),
        it("text", 320, 400, 240, 32, "医保卡可用"),
        it("linearbar", 224, 456, 400, 24, "年度预算已用 34%"),
        it("circularbar", 672, 432, 72, 72, ""),
        it("text", 776, 456, 400, 32, "在职报销比例 78%"),
        it("card", 224, 536, 560, 120, "异地就医备案可在线提交，当日生效", undefined, CARE.panel),
        ...footer(CARE.accent, CARE.panel, "清和门诊"),
      ],
    },
    {
      name: "联系我们",
      w: 1280,
      h: 800,
      bg: CARE.bg,
      items: [
        ...chromeFull(CARE.accent, "清和门诊", "首页 项目 流程 医生 费用", "在线预约", "联系我们"),
        it("title", 96, 136, 560, 56, "预约与咨询"),
        it("text", 96, 208, 640, 36, "急症请直接拨打当地急救电话"),
        it("input", 96, 264, 560, 56, "姓名"),
        it("input", 96, 336, 560, 56, "手机号"),
        it("dropdown", 96, 408, 280, 48, "就诊科室"),
        it("radio", 96, 468, 280, 36, "初诊"),
        it("radio", 304, 468, 280, 36, "复诊"),
        it("switch", 96, 524, 64, 32, ""),
        it("text", 192, 524, 320, 32, "接收报告与复查提醒"),
        it("check", 96, 572, 320, 36, "已阅读就诊须知"),
        it("splitbtn", 96, 620, 240, 56, "提交预约"),
        it("map", 736, 264, 224, 180, "院区位置"),
        it("camera", 976, 264, 208, 180, ""),
        it("card", 736, 472, 448, 140, "交通提示：地铁三号线 B 口步行 300 米", undefined, CARE.panel),
        it("snack", 736, 628, 448, 52, "预约成功，请提前 10 分钟到"),
        ...footer(CARE.accent, CARE.panel, "清和门诊"),
      ],
    },
  ],
}

const warmLifeLanding: WebLanding = {
  id: "web-cn-a-warm-life-landing",
  name: "暖色生活方式 · 长滚动落地页",
  desc: "一页到底的日常好物推广页：顶部导航、大图主视觉、上新横条、产品特性三栏、数据小结、场景图集、学员式口碑、三档订阅与常见问题。",
  styleNote: "米杏底色、圆角大图块、柔和阴影",
  region: "cn",
  w: 1280,
  h: 3480,
  bg: WARM.bg,
  items: landingBody({
    ...WARM,
    logo: "木言好物",
    menu: "首页 方案 案例 定价 关于",
    cta: "订阅清单",
    heroTitle: "把日子过成喜欢的样子",
    heroSub: "从一件耐用的家具开始，替你的家挑出经得起时间的日常",
    heroCta: "看看本期方案",
    heroCta2: "读用户故事",
    chips: "客厅 卧室 餐桌 收纳",
    bandText: "本季上新：木蜡油餐桌与藤编收纳，订阅用户可提前 48 小时挑选",
    bandBadge: "上新",
    bandFx: true,
    featLabel: "本期清单",
    featTitle: "挑家具时我们先看这四件事",
    feats: ["实木与棉麻为主", "小批量手工制作", "30 天无忧退换", "说明书随箱附赠"],
    metricLabel: "数据小结",
    metrics: ["96% 复购意愿", "4.9 平均评分", "72 小时发货", "12 个月质保"],
    extraTitle: "场景实拍",
    extras: [
      it("cover", 96, 1648, 336, 208, "客厅一角"),
      it("camera", 472, 1648, 336, 208, ""),
      it("image", 848, 1648, 336, 208, ""),
    ],
    voiceTitle: "住进这些家的人怎么说",
    voices: ["换了沙发的第三个月，来客都说坐着更放松", "全屋按清单配齐，两周就住进去了"],
    priceLabel: "订阅方案",
    priceTitle: "三档订阅，随时能停",
    prices: ["轻享版 每季 1 件 199 元", "常驻版 每季 3 件 499 元"],
    faqTitle: "常见问题",
    faqs: "可以只换单品吗：可以，暂停后随时单买，不用整套退",
    copy: "本页面为原创示例模板，可自由改编使用",
  }),
}

const glassDashLanding: WebLanding = {
  id: "web-cn-a-glass-dash-landing",
  name: "玻璃拟态仪表 · 长滚动落地页",
  desc: "一页到底的数据服务推广页：顶部导航、看板主视觉、上新横条、六项能力、数据小结、可交互示例区、客户评价、两档价格与常见问题。",
  styleNote: "模糊卡片、渐变底、悬浮层次",
  region: "cn",
  w: 1280,
  h: 3480,
  bg: GLASS.bg,
  items: landingBody({
    ...GLASS,
    logo: "折光数据",
    menu: "首页 能力 方案 价格 关于",
    cta: "免费试用",
    heroTitle: "把散落的数据，收成一块屏",
    heroSub: "接入数据源、配置看板、按时推送报告，一屏看清经营全貌",
    heroCta: "看看产品能力",
    heroCta2: "看落地方案",
    chips: "经营总览 增长 渠道 留存",
    bandText: "本月新增 38 种图表与告警模板，老看板可直接继承配置",
    bandBadge: "更新",
    featLabel: "产品能力",
    featTitle: "这块屏能做哪些事",
    feats: ["拖拽式看板编辑器", "分钟级增量同步", "异常阈值告警", "多角色权限视图"],
    metricLabel: "运行数据",
    metrics: ["99.9% 服务可用", "12 分钟完成接入", "640 支团队", "38 种图表"],
    extraTitle: "看板交互示例",
    extras: [
      it("ftoolbar", 96, 1648, 560, 64, "布局 主题 分享 导出"),
      it("skeleton", 96, 1736, 272, 152, ""),
      it("html", 736, 1736, 224, 152, "可点示例"),
      it("loader", 1000, 1788, 48, 48, ""),
    ],
    voiceTitle: "客户怎么评价",
    voices: ["运营周会终于不用再导表对数了", "接入当天下午就把告警接进了值班群"],
    priceLabel: "价格方案",
    priceTitle: "按坐席计费，随时调整",
    prices: ["基础版 5 坐席起 每月 299 元", "团队版 20 坐席 每月 799 元"],
    faqTitle: "常见问题",
    faqs: "数据存在哪里：留在你自己的空间，导出后可随时删除",
    copy: "本页面为原创示例模板，可自由改编使用",
  }),
}

const promoShopLanding: WebLanding = {
  id: "web-cn-a-promo-shop-landing",
  name: "大促电商 · 长滚动落地页",
  desc: "一页到底的促销推广页：顶部导航、商品主视觉、倒计时横条、卖点三栏、本场战报、主推商品位、口碑、两档价格与常见问题。",
  styleNote: "高饱和促销色、价格字号极大、倒计时条",
  region: "cn",
  w: 1280,
  h: 3480,
  bg: PROMO.bg,
  items: landingBody({
    ...PROMO,
    logo: "好物集市",
    menu: "首页 商品 会场 榜单 规则",
    cta: "领券进场",
    heroTitle: "这波好物，先到先得",
    heroSub: "每天十点上新，家电日用与生鲜同日送达",
    heroCta: "去活动会场",
    heroCta2: "看热销榜单",
    chips: "满 199 减 30 新人券 免运费",
    bandText: "本场倒计时 02 小时 14 分，满 199 减 30 可与新人券叠加",
    bandBadge: "进行中",
    bandFx: true,
    featLabel: "为什么在这儿买",
    featTitle: "下单前先看这四件事",
    feats: ["自营仓直发", "缺货自动补发", "价保 30 天", "支持以旧换新"],
    metricLabel: "本场战报",
    metrics: ["12 小时成交破亿", "8.6 万单秒发", "4.9 分商品好评", "30 天价保"],
    extraTitle: "主推商品位",
    extras: [
      ...grid4(1648, 144, ["静音变频洗衣机", "冷萃咖啡壶", "厚底不粘炒锅", "洗护套装"], PROMO.tint),
    ],
    voiceTitle: "买过的人怎么说",
    voices: ["下单两小时就送到了，比想象中快", "价保真的能用，降价第二天就补了差价"],
    priceLabel: "优惠方案",
    priceTitle: "券怎么叠最划算",
    prices: ["单件券 满 199 减 30", "组合券 满 399 减 80"],
    faqTitle: "常见问题",
    faqs: "券能用几次：每单限用一张，可与满减叠加使用",
    copy: "本页面为原创示例模板，可自由改编使用",
  }),
}

/**
 * 「课程教育」长页的**专属版式** —— 刻意不复用 `landingBody`。
 *
 * 原因：`landingBody` 是 5 套长页共用的骨架，导致 `glass-dash` 与 `course-edu`
 * 逐 item 按下标比 `kind+x+y` 雷同 91%（只差 4 个 extras）—— 一套换词。
 * 这里把结构真正重排，与共用骨架在四个维度上分开：
 * - **hero**：通栏出血大图 + 居中窄栏文案（共用骨架是左文右图 736/96 分栏）
 * - **顺序**：评价区放开头（紧跟 hero），FAQ 放最后收尾；特性卡在数据条之后
 * - **栅格**：课表 4 行 + 环形进度 + 2×2 节奏卡的 2+1 非对称，评价用 3 列窄卡
 * - **总高**：3720（共用骨架一律 3480）
 */
const courseEduBody = (o: LandingCopy): TItem[] => [
  it("appbar", 0, 0, 1280, 88, o.logo),
  it("box", 96, 24, 40, 40, "", undefined, o.accent),
  it("text", 152, 28, 224, 32, o.logo),
  it("tabs", 560, 24, 464, 44, o.menu),
  it("primary", 1040, 20, 144, 48, o.cta),
  // hero：满幅出血封面 + 居中窄栏
  it("cover", 0, 88, 1280, 360, "开班主视觉"),
  it("bg", 0, 448, 1280, 336, "", undefined, o.panel),
  it("title", 392, 496, 496, 72, o.heroTitle),
  it("text", 392, 584, 496, 40, o.heroSub),
  it("primary", 392, 648, 216, 56, o.heroCta),
  it("ghost", 632, 648, 216, 56, o.heroCta2),
  it("badge", 392, 728, 120, 32, o.bandBadge),
  // 评价区放开头：3 列窄卡 + 头像组
  it("dividertext", 96, 840, 288, 24, o.voiceTitle),
  it("title", 96, 880, 720, 56, o.voices[0]),
  it("avatargroup", 96, 968, 200, 48, ""),
  it("text", 320, 976, 480, 32, o.bandText),
  it("card", 96, 1040, 336, 152, o.voices[1], undefined, o.panel),
  it("card", 472, 1040, 336, 152, o.voices[2], undefined, o.panel),
  it("card", 848, 1040, 336, 152, o.voices[3], undefined, o.panel),
  // 课程怎么上：课表 4 行 + 环形进度 + 2×2 节奏卡（2+1 非对称）
  it("dividertext", 96, 1240, 288, 24, o.featLabel),
  it("title", 96, 1280, 560, 56, o.featTitle),
  it("list", 96, 1368, 336, 56, o.feats[0]),
  it("list", 96, 1440, 336, 56, o.feats[1]),
  it("list", 96, 1512, 336, 56, o.feats[2]),
  it("list", 96, 1584, 336, 56, o.feats[3]),
  it("circularbar", 472, 1368, 216, 216, o.extraTitle),
  it("linearbar", 472, 1624, 216, 24, o.chips),
  it("card", 736, 1368, 216, 136, o.metrics[2], undefined, o.tint),
  it("card", 968, 1368, 216, 136, o.metrics[1], undefined, o.tint),
  it("card", 736, 1544, 216, 136, o.metrics[3], undefined, o.tint),
  it("card", 968, 1544, 216, 136, o.metrics[0], undefined, o.tint),
  // 教学数据条：4 列，放在评价之后而不是特性之后
  it("dividertext", 96, 1760, 288, 24, o.metricLabel),
  it("title", 96, 1800, 560, 56, "这些数字是公开的"),
  it("card", 96, 1888, 248, 128, "完课率 92%", undefined, o.tint),
  it("card", 376, 1888, 248, 128, "学员评分 4.8", undefined, o.tint),
  it("card", 656, 1888, 248, 128, "师生比 1 比 12", undefined, o.tint),
  it("card", 936, 1888, 248, 128, "内容 36 小时", undefined, o.tint),
  // 课程亮点：2+1 非对称（1 大卡 + 2 小卡 + 1 实拍图）
  it("dividertext", 96, 2080, 288, 24, "课程亮点"),
  it("title", 96, 2120, 560, 56, "具体怎么上，谁盯着你"),
  it("card", 96, 2208, 696, 136, "每周一次直播答疑，工作日晚上 20:00 开课", undefined, o.tint),
  it("card", 96, 2380, 336, 136, "作业 48 小时内批改", undefined, o.tint),
  it("card", 472, 2380, 336, 136, "结课可导出作品集", undefined, o.tint),
  it("image", 848, 2208, 336, 308, "课堂实拍"),
  // 学费两档 + FAQ 收尾
  it("dividertext", 96, 2720, 288, 24, o.priceLabel),
  it("title", 96, 2760, 560, 56, o.priceTitle),
  it("card", 96, 2848, 520, 280, o.prices[0], undefined, o.tint),
  it("card", 664, 2848, 520, 280, o.prices[1], undefined, o.tint),
  it("list", 96, 3176, 1088, 56, o.faqs),
  it("title", 96, 3264, 400, 56, o.faqTitle),
  it("list", 96, 3336, 560, 56, "可以分期吗：支持 3 期免息，按月扣款"),
  it("list", 96, 3408, 560, 56, "中途退出：满 8 周未开课可按课时退费"),
  // 页脚：主色落点放在页脚的小方块上
  it("box", 0, 3520, 1280, 160, "", undefined, o.panel),
  it("divider", 96, 3520, 1088, 24, ""),
  it("box", 96, 3564, 32, 32, "", undefined, o.accent),
  it("text", 144, 3564, 288, 32, o.logo),
  it("text", 96, 3624, 720, 32, o.copy),
  it("iconbtn", 1136, 3552, 48, 48, ""),
]

const courseEduLanding: WebLanding = {
  id: "web-cn-a-course-edu-landing",
  name: "课程教育 · 长滚动落地页",
  desc: "一页到底的课程招生页：顶部导航与页签、通栏出血封面配居中窄栏主视觉、学员评价前置、12 周课表与学习进度、教学数据条、非对称课程亮点、两档学费与常见问题。",
  styleNote: "柔和蓝绿、通栏封面配居中窄栏、课表与环形进度并重",
  region: "cn",
  w: 1280,
  h: 3720,
  bg: EDU.bg,
  items: courseEduBody({
    ...EDU,
    logo: "知径学堂",
    menu: "课程 路径 师资 学费 问答",
    cta: "预约试听",
    heroTitle: "三个月，把想学的本事练成",
    heroSub: "在职也能上的实操课，每节 20 分钟，配导师批改",
    heroCta: "看课程目录",
    heroCta2: "了解学习路径",
    chips: "本周完成度 62%",
    bandText: "已结课学员 1240 人 · 口碑均分 4.8 · 本季助学金名额按申请顺序",
    bandBadge: "招生中",
    featLabel: "课程怎么上",
    featTitle: "12 周一条主线，周周有交付",
    feats: ["第 1 周 环境与工具链", "第 4 周 组件与状态", "第 8 周 真实项目", "第 12 周 结课上线"],
    metricLabel: "教学数据",
    metrics: ["92% 完课率", "4.8 学员评分", "1 比 12 师生比", "36 小时内容"],
    extraTitle: "完课率",
    extras: [],
    voiceTitle: "学员怎么说",
    voices: [
      "边上班边学，第 6 周交出了第一个上线的小站",
      "作业真有人改，比自己刷题有用得多",
      "直播答疑不缺席，问题当天就回",
      "结课项目能直接放进作品集",
    ],
    priceLabel: "学费方案",
    priceTitle: "两档学费，都含作业批改",
    prices: ["标准版 自助学 1299 元", "进阶版 含答疑 2299 元"],
    faqTitle: "常见问题",
    faqs: "上课时间：录播随时看，直播答疑排在工作日晚上 20:00",
    copy: "本页面为原创示例模板，可自由改编使用",
  }),
}

const healthCareLanding: WebLanding = {
  id: "web-cn-a-health-care-landing",
  name: "医疗健康 · 长滚动落地页",
  desc: "一页到底的门诊预约页：顶部导航、门诊主视觉、服务承诺横条、科室亮点三栏、服务数据、院区与号源示意、患者评价、费用说明与常见问题。",
  styleNote: "青蓝与白、强对比可读、信任感图标",
  region: "cn",
  w: 1280,
  h: 3480,
  bg: CARE.bg,
  items: landingBody({
    ...CARE,
    logo: "清和门诊",
    menu: "首页 项目 流程 医生 费用",
    cta: "在线预约",
    heroTitle: "把看病这件事，排得明明白白",
    heroSub: "线上预约、分时段到诊、报告在线可查，全程不用多跑一趟",
    heroCta: "在线预约",
    heroCta2: "了解就医流程",
    chips: "全科 儿科 口腔 体检 复诊",
    bandText: "号源每天 8:00 放号，分时段到诊平均少等 18 分钟",
    bandBadge: "可预约",
    featLabel: "服务亮点",
    featTitle: "我们把哪些事做在前面",
    feats: ["分时段到诊不排队", "报告在线随时查", "用药清单自动提醒", "家人可代为预约"],
    metricLabel: "服务数据",
    metrics: ["平均候诊 18 分钟", "线上预约占 76%", "满意度 4.9 分", "24 小时报告可查"],
    extraTitle: "院区与号源",
    extras: [
      it("map", 96, 1648, 336, 208, "院区位置"),
      it("camera", 472, 1648, 336, 208, ""),
      it("chipgroup", 848, 1700, 336, 40, "上午 下午 晚间"),
    ],
    voiceTitle: "患者怎么说",
    voices: ["按预约时段到，几乎没排队", "报告当晚就在手机上看到了"],
    priceLabel: "费用说明",
    priceTitle: "价格公开，明细可查",
    prices: ["普通号 30 元 专家号 60 元", "体检套餐 580 元起"],
    faqTitle: "常见问题",
    faqs: "能医保吗：结算时可直接刷卡，异地先在线备案",
    copy: "本页面为原创示例模板，可自由改编使用",
  }),
}

export const WEB_CN_A_SITES: WebSite[] = [
  warmLifeSite,
  glassDashSite,
  promoShopSite,
  courseEduSite,
  healthCareSite,
]

export const WEB_CN_A_LANDINGS: WebLanding[] = [
  warmLifeLanding,
  glassDashLanding,
  promoShopLanding,
  courseEduLanding,
  healthCareLanding,
]