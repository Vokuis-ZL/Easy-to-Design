/**
 * 页面复刻 —— 把「AI Website Cloner」那套多阶段流程压成一条能跑通的链路。
 *
 * ## 原项目做了什么，这里保留了什么
 *
 * AI Website Cloner 的流程是：侦察 → 起项目 → 生成组件规范 → 并行构建 → 集成质检。
 * 它产出的是一个 Next.js 仓库，而 ETD 的产物是**画布上的 Doc**。所以这里保留
 * 前两步里真正承重的部分：
 *
 * 1. **侦察**：拿到 HTML 后抽出结构（标题层级、区块顺序、导航、按钮密度、图片数）；
 * 2. **材质**：从内联样式与样式表里抽主色板与字体栈；
 * 3. **建库**：把上面两份压成一段**结构化简报**，交给模型映射到画布组件白名单。
 *
 * 丢掉的是「生成一个可运行的 Next.js 工程」——那不是这个应用的产物形态。
 *
 * ## 必须诚实的三条
 *
 * - **不执行 JS**。拿到的 HTML 是服务器返回的那一份。React/Vue 客户端渲染的站点
 *   会是一个空壳（`looksSpa` 会置 true，界面必须明说「只能复刻骨架」）。
 * - **不下载图片**。图片只记数量与位置；把别人的图搬进你的工程既慢又有版权问题。
 * - **不保证像素级还原**。产出的是「结构 + 材质」的等效页面，不是截图。
 */

/** 一屏里的一块区域。`role` 是猜的（按标签与 class 关键字），用于给模型排序。 */
export interface PageSection {
  tag: string
  role: 'nav' | 'hero' | 'features' | 'content' | 'form' | 'footer' | 'other'
  text: string
  links: number
  images: number
  buttons: number
}

export interface PageSnapshot {
  url: string
  title: string
  description: string
  lang: string
  headings: string[]
  sections: PageSection[]
  /** 出现频率最高的 6 个颜色（`#rrggbb`） */
  palette: string[]
  fonts: string[]
  /** 正文可见字符数，用来判断是不是空壳 */
  chars: number
  /** 疑似客户端渲染（正文极少 + 有 root 挂载点） */
  looksSpa: boolean
  /** 响应体被截断过 */
  truncated: boolean
}

// 只要求「词的开头」匹配，不要求词尾：真实站点里 class 几乎总是复数或带后缀
// （`features` / `site-header` / `pricing-table`）。要求词尾边界会让 `features`
// 落进 other —— 而 other 在简报里等于「这一块没有语义」，模型就学不到结构。
const ROLE_HINTS: { role: PageSection['role']; re: RegExp }[] = [
  { role: 'nav', re: /(^|\s)(nav|header|menu|topbar|toolbar)/i },
  { role: 'hero', re: /(^|\s)(hero|banner|jumbotron|masthead|intro)/i },
  { role: 'features', re: /(^|\s)(feature|benefit|grid|card|service|pricing)/i },
  { role: 'form', re: /(^|\s)(form|signup|subscribe|waitlist|contact)/i },
  { role: 'footer', re: /(^|\s)(footer|bottom|legal)/i },
  { role: 'content', re: /(^|\s)(article|content|main|post|blog|docs?)/i },
]

function roleOf(tag: string, cls: string): PageSection['role'] {
  const hay = tag + ' ' + cls
  for (const h of ROLE_HINTS) if (h.re.test(hay)) return h.role
  return 'other'
}

/** 把一段文本压成一行：折叠空白、去掉重复空白、截断。 */
function oneLine(s: string | null | undefined, max = 140): string {
  const t = (s || '').replace(/\s+/g, ' ').trim()
  return t.length > max ? t.slice(0, max) + '…' : t
}

const HEX = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi
const RGB = /rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}/gi
const FONT = /font-family\s*:\s*([^;}"']+)/gi

/** 归一化 `#abc` → `#aabbcc`，`rgb(...)` 原样保留（够用，不做色彩空间换算） */
function normColor(c: string): string {
  const s = c.trim().toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
  if (s.startsWith('rgb')) return s.replace(/\s+/g, '')
  return s
}

/**
 * 抽材质：主色板 + 字体栈。
 *
 * 统计**原始 HTML 里的出现次数**而不是遍历 computed style —— 后者需要浏览器，
 * 而这里要能在测试里跑。缺点是把注释里的颜色也算进去，但「出现最多」这件事
 * 对噪声不敏感：真正的主色一定反复出现。
 */
export function extractPalette(html: string, limit = 6): string[] {
  const counts = new Map<string, number>()
  for (const m of html.match(HEX) || []) {
    const c = normColor(m)
    counts.set(c, (counts.get(c) || 0) + 1)
  }
  for (const m of html.match(RGB) || []) {
    const c = normColor(m + ')')
    counts.set(c, (counts.get(c) || 0) + 1)
  }
  // 纯黑纯白几乎每个站点都出现，但不是「品牌色」，排在最后而不是删掉
  const dull = new Set(['#ffffff', '#000000'])
  return [...counts.entries()]
    .sort((a, b) => (dull.has(a[0]) ? 1 : 0) - (dull.has(b[0]) ? 1 : 0) || b[1] - a[1])
    .slice(0, limit)
    .map(([c]) => c)
}

export function extractFonts(html: string, limit = 3): string[] {
  const seen = new Map<string, number>()
  for (const m of html.matchAll(FONT)) {
    const fam = oneLine(m[1], 80).replace(/["']/g, '')
    if (!fam) continue
    seen.set(fam, (seen.get(fam) || 0) + 1)
  }
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([f]) => f)
}

/**
 * 从 HTML 里抽结构。
 *
 * 用 `DOMParser` 而不是正则：正则解析 HTML 会在 `<script>` 里的字符串、
 * 注释、`<template>` 上翻车，而这些恰好是真实站点里最多的东西。
 * 测试环境（jsdom）有 DOMParser，所以这段逻辑可测。
 */
export function extractPage(html: string, url: string, opts: { truncated?: boolean } = {}): PageSnapshot {
  const doc = new DOMParser().parseFromString(html || '', 'text/html')
  // script/style/noscript 先删掉：它们的文本会把「正文有多少字」算错
  for (const el of [...doc.querySelectorAll('script,style,noscript,template,svg')]) el.remove()

  const title = oneLine(doc.querySelector('title')?.textContent, 90) || new URL(url).hostname
  const description = oneLine(
    doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
      doc.querySelector('meta[property="og:description"]')?.getAttribute('content'),
    180,
  )
  const lang = doc.documentElement.getAttribute('lang') || ''

  const headings = [...doc.querySelectorAll('h1,h2')]
    .map((h) => oneLine(h.textContent, 70))
    .filter(Boolean)
    .slice(0, 12)

  // 只取「顶层的块」：body 的直接子元素 + 其中的 section/header/footer/main/article
  const body = doc.body
  const blocks: Element[] = []
  if (body) {
    for (const child of [...body.children]) {
      const tag = child.tagName.toLowerCase()
      if (['section', 'header', 'footer', 'main', 'article', 'nav', 'aside', 'form', 'div'].includes(tag)) {
        blocks.push(child)
      }
      for (const inner of [...child.querySelectorAll(':scope > section, :scope > header, :scope > footer, :scope > main, :scope > article, :scope > nav')]) {
        blocks.push(inner)
      }
    }
  }

  const sections: PageSection[] = blocks.slice(0, 16).map((el) => {
    const tag = el.tagName.toLowerCase()
    const cls = el.getAttribute('class') || ''
    return {
      tag,
      role: roleOf(tag, cls),
      text: oneLine(el.textContent, 140),
      links: el.querySelectorAll('a').length,
      images: el.querySelectorAll('img,picture,video').length,
      buttons: el.querySelectorAll('button,[role="button"]').length,
    }
  })

  // 正文可见字符：去掉空白后统计，比 innerText 稳（innerText 依赖布局）
  const chars = (body?.textContent || '').replace(/\s+/g, '').length
  const hasRoot = !!doc.querySelector('#root,#app,#__next,#__nuxt')
  const looksSpa = chars < 400 && hasRoot

  return {
    url,
    title,
    description,
    lang,
    headings,
    sections,
    palette: extractPalette(html),
    fonts: extractFonts(html),
    chars,
    looksSpa,
    truncated: !!opts.truncated,
  }
}

/**
 * 把快照压成给模型的简报。
 *
 * 控制在 ~1500 字以内：再多模型就开始「抄文案」而不是「学结构」。
 * 每块只给 role / 文本摘要 / 元素密度 —— 这三个量足够决定「这一块该用哪些组件」。
 *
 * `t` 可选：传入就按当期语言出这封简报的四语词条（使用规则一段是给模型看的
 * 正式指令，跟着界面语言走）；不传退化到中文兜底（纯函数可用、测试不用装词典）。
 */
type BriefT = (key: string, vars?: Record<string, string | number>) => string

export function cloneBrief(s: PageSnapshot, t?: BriefT): string {
  const tr = (key: string, fallback: string) => (t ? t(key) : fallback)
  const lines: string[] = []
  lines.push('# 目标站点')
  lines.push(`- URL：${s.url}`)
  lines.push(`- 标题：${s.title}`)
  if (s.description) lines.push(`- 描述：${s.description}`)
  if (s.lang) lines.push(`- 语言：${s.lang}`)
  if (s.looksSpa) lines.push('- ⚠️ 正文极少且有前端挂载点：这大概率是客户端渲染站点，只能复刻骨架。')
  if (s.truncated) lines.push('- ⚠️ 响应体过大已截断，后半部分结构未知。')
  lines.push('')
  // 权利边界（对模型的指令，不是给用户看的）：产物是结构/材质的参考，不是转载。
  // 简报里的区块文本只用来判断「这一块放什么组件」，不准把可辨识的品牌名、
  // 连续两句以上的原文文案带进产物 —— 那是侵权面，也让「等效页面」变成「复制页面」。
  lines.push(tr("clone.briefRulesTitle", '# 使用规则'))
  lines.push(
    tr(
      "clone.briefRuleReference",
      '- 产物是设计参考：只复用布局与结构，不要照抄站点原文（示例文案一律用占位内容）。',
    ),
  )
  lines.push(
    tr(
      "clone.briefRuleBranding",
      '- 不要输出站点的品牌名、logo、客户名或可识别的营销话术。',
    ),
  )
  if (s.headings.length) {
    lines.push('# 标题层级')
    for (const h of s.headings) lines.push('- ' + h)
    lines.push('')
  }
  lines.push('# 区块顺序（自上而下）')
  s.sections.forEach((sec, i) => {
    const bits = [`${i + 1}. ${sec.role} <${sec.tag}>`]
    if (sec.text) bits.push(sec.text)
    bits.push(`链接 ${sec.links} / 图片 ${sec.images} / 按钮 ${sec.buttons}`)
    lines.push('- ' + bits.join(' ｜ '))
  })
  lines.push('')
  if (s.palette.length) lines.push('# 主色板\n' + s.palette.join(' · '))
  if (s.fonts.length) lines.push('\n# 字体\n' + s.fonts.join(' · '))
  return lines.join('\n')
}

/** 用户输入的 URL 归一化。允许省略协议，其它协议一律拒绝。 */
export function normalizeUrl(input: string): string | null {
  const raw = (input || '').trim()
  if (!raw) return null
  const withProto = /^[a-z]+:\/\//i.test(raw) ? raw : 'https://' + raw
  try {
    const u = new URL(withProto)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    if (!u.hostname.includes('.')) return null
    return u.toString()
  } catch {
    return null
  }
}
