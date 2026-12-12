/**
 * Skill 约束库 —— AI 界面里「约束」按钮背后的数据。
 *
 * ## 设计前提：**不一次性注入**
 *
 * 这三家的约束全量加起来是几百条规则、几十万字。全塞进 system 的结果不是
 * 「AI 更懂规范」，而是「AI 读不到你的需求」——上下文被规范吃光，用户那句话
 * 反而成了尾巴。所以这里的每个条目都有一条 **≤120 字的 brief**，只有用户
 * **明确勾选**的那几条会被拼进这一轮的 system。
 *
 * ## 四组，来源不同，语义也不同
 *
 * - `jakub`：`jakubkrehel/skills` 的 14 个技能，本身就是「审查/打磨」的清单。
 * - `hallmark`：`Nutlope/hallmark` 的三层 gate + 48 个主题材质。
 *   gate 是**硬底线**（对比度、焦点、减少动效），主题是**视觉材质**（色板/字体/表面）。
 * - `odesign`：`eefynet/open-design` 里与设计决策相关的技能（不含 fal-* 这类外部 API 工具）。
 * - `system`：`open-design` 的设计系统目录（品牌级配色/圆角/字阶）。
 *
 * ## 为什么主题与设计系统只有模板文案
 *
 * 48 + 110 条逐一写四语描述是 600 多句，写出来也没人读。它们的**名字本身就是信息**
 * （`dusk` / `riso` / `brutalism`），所以描述统一走 `skill.tpl.*` 模板，
 * 由名字 + 一句「拿它当什么用」组成。jakub 的 14 条与三层 gate 是手写的，
 * 因为那 17 条的差别恰恰在细节上。
 */

export type SkillGroup = 'jakub' | 'hallmark' | 'odesign' | 'system'

export interface SkillItem {
  id: string
  group: SkillGroup
  /** 专有名词，不翻译（`riso` 翻成「孔版印刷」反而更难认） */
  name: string
  /** g11n 键；渲染时传 `{ name }`，模板型条目会用上 */
  descKey: string
  /** 注入正文。只有勾选的条目会进 system，且每条 ≤120 字 */
  brief: string
  /** 出处，显示在卡片底部 */
  source: string
}

const JAKUB = 'jakubkrehel/skills'
const HALLMARK = 'Nutlope/hallmark'
const OD = 'eefynet/open-design'

const jakub = (
  id: string,
  name: string,
  descKey: string,
  brief: string,
): SkillItem => ({ id: 'jakub/' + id, group: 'jakub', name, descKey, brief, source: JAKUB })

export const SKILLS: SkillItem[] = [
  // ── jakubkrehel/skills（14 条，描述手写） ────────────────────────────────
  jakub(
    'better-interface',
    'better-interface',
    'skill.desc.better-interface',
    '在无障碍、布局、文案、排版、色彩、UI 打磨六个方向做一次完整审查，逐条给出「问题 → 建议值」，不要只给方向。',
  ),
  jakub(
    'better-ui',
    'better-ui',
    'skill.desc.better-ui',
    '打磨表面、图标与动效：圆角只用 8 与 20–36 两族；图标光学对齐而非几何居中；阴影只用于抬升层级；按压用 scale(.96)。',
  ),
  jakub(
    'better-typography',
    'better-typography',
    'skill.desc.better-typography',
    '排版：字阶不超过 3 级，行高 = 字号 × 1.4–1.6；开启 tabular-nums；避免孤字与单字成行；中文不要加 letter-spacing。',
  ),
  jakub(
    'better-colors',
    'better-colors',
    'skill.desc.better-colors',
    '配色：语义化命名（surface / ink / accent / danger）；正文对比度 ≥ 4.5:1；强调色只用于当前选中与主操作；不要纯黑纯白。',
  ),
  jakub(
    'better-accessibility',
    'better-accessibility',
    'skill.desc.better-accessibility',
    '无障碍（WCAG 2.2）：键盘可达、焦点可见、可访问名称完整、表单有 label、动效遵循 prefers-reduced-motion、200% 缩放不丢内容。',
  ),
  jakub(
    'better-layout',
    'better-layout',
    'skill.desc.better-layout',
    '布局：用间距分组而不是分割线；对齐到同一基线；阅读顺序与视觉顺序一致；为翻译留 30% 宽度余量。',
  ),
  jakub(
    'better-writing',
    'better-writing',
    'skill.desc.better-writing',
    '界面文案：按钮用动词开头；错误说「怎么修」而不是「错在哪」；空态给出下一步；不用「请」也不用感叹号。',
  ),
  jakub(
    'interface-review',
    'interface-review',
    'skill.desc.interface-review',
    '对当前改动做界面回归审查：只看这次新增/修改引入的问题，按严重度排序，不顺手改无关代码。',
  ),
  jakub(
    'explain-interface',
    'explain-interface',
    'skill.desc.explain-interface',
    '解释一个界面或动效是怎么做出来的：拆成结构、样式、动效三层，指出关键数值，不给完整代码。',
  ),
  jakub(
    'break',
    'break',
    'skill.desc.break',
    '压力测试：把组件放到极端场景（超长文案、空数据、深色、200% 缩放、窄到 320px）下检查是否崩。',
  ),
  jakub(
    'build-design',
    'build-design',
    'skill.desc.build-design',
    '按设计稿还原：优先复用项目已有的 token 与组件，不新造一套；尺寸与间距以设计稿为准，不「优化」成自己习惯的值。',
  ),
  jakub(
    'technical-drawing',
    'technical-drawing',
    'skill.desc.technical-drawing',
    '画技术图：视图一致、线宽统一、标注对齐；只画看得见的结构，不臆造内部细节。',
  ),
  jakub(
    'state-machine',
    'state-machine',
    'skill.desc.state-machine',
    '把组件的每个状态都列出来并渲染：默认/悬停/按下/禁用/加载/空/错误，缺一个就是漏了一种真实用户。',
  ),
  jakub(
    'variant',
    'variant',
    'skill.desc.variant',
    '给同一个组件做 3 个明显不同的变体，说明各自适用场景，让用户选，而不是自作主张定一个。',
  ),

  // ── Hallmark 三层 gate（3 条，描述手写） ────────────────────────────────
  {
    id: 'hallmark/floor',
    group: 'hallmark',
    name: 'Floor',
    descKey: 'skill.desc.hallmark-floor',
    brief:
      '地板层（绝不发布）：对比度、焦点可见、reduced-motion、手机布局不塌、不虚构事实。任何一条不满足就重做，不允许「先上线再修」。',
    source: HALLMARK,
  },
  {
    id: 'hallmark/reflex',
    group: 'hallmark',
    name: 'Reflex',
    descKey: 'skill.desc.hallmark-reflex',
    brief:
      '反射层（默认要避开，除非有理由并写明）：每个标题上都加小标签、加宽大写标签、标题里只有一个彩色词、整页空框、只有照片、首屏不满一屏。',
    source: HALLMARK,
  },
  {
    id: 'hallmark/finish',
    group: 'hallmark',
    name: 'Finish',
    descKey: 'skill.desc.hallmark-finish',
    brief:
      '收尾层（不阻断发布，但决定「像不像人做的」）：行末不留孤字、标题断行平衡、间距节奏一致、图标视觉重量对齐。',
    source: HALLMARK,
  },

  // ── Hallmark 48 主题（材质） ────────────────────────────────────────────
  ...[
    'almanac', 'arcade', 'atelier', 'bloom', 'blueprint', 'broadside', 'brutal', 'carnival',
    'cobalt', 'console', 'coral', 'darkroom', 'dose', 'dusk', 'editorial', 'formwork',
    'furrow', 'garden', 'grid', 'halftone', 'hedgerow', 'hum', 'ink', 'kiln',
    'loom', 'lumen', 'manifesto', 'midnight', 'newsprint', 'overprint', 'pasteup', 'piste',
    'ribbon', 'rim', 'riso', 'solstice', 'specimen', 'spore', 'sport', 'squeeze',
    'sticker', 'studio', 'terminal', 'terrazzo', 'ultraviolet', 'vellum', 'wayfind', 'werkstatt',
  ].map((t) => ({
    id: 'hallmark/theme/' + t,
    group: 'hallmark' as const,
    name: t,
    descKey: 'skill.tpl.theme',
    brief: `主题材质「${t}」：整页的色板、字体、表面与纹理都按这一套来，不要混入其它主题的材质，也不要改它的排版节奏。`,
    source: HALLMARK,
  })),

  // ── Open Design 的设计类技能（24 条；不含 fal-* 这类外部 API 工具） ──────
  ...(
    [
      ['frontend-design', '前端设计', 'skill.desc.od-frontend'],
      ['design-review', '设计审查', 'skill.desc.od-review'],
      ['design-md', '设计规范文件', 'skill.desc.od-md'],
      ['design-brief', '需求简报', 'skill.desc.od-brief'],
      ['design-consultation', '设计咨询', 'skill.desc.od-consult'],
      ['plan-design-review', '方案评审', 'skill.desc.od-plan'],
      ['color-expert', '色彩专家', 'skill.desc.od-color'],
      ['copywriting', '文案', 'skill.desc.od-copy'],
      ['brand-guidelines', '品牌规范', 'skill.desc.od-brand'],
      ['theme-factory', '主题工厂', 'skill.desc.od-theme'],
      ['taste-skill', '审美', 'skill.desc.od-taste'],
      ['platform-design', '平台规范', 'skill.desc.od-platform'],
      ['canvas-design', '画布设计', 'skill.desc.od-canvas'],
      ['poster-hero', '海报首屏', 'skill.desc.od-poster'],
      ['shader-dev', '着色器', 'skill.desc.od-shader'],
      ['gsap-core', 'GSAP 基础', 'skill.desc.od-gsap'],
      ['gsap-scrolltrigger', 'GSAP 滚动', 'skill.desc.od-scroll'],
      ['threejs', 'Three.js', 'skill.desc.od-three'],
      ['shadcn-ui', 'shadcn/ui', 'skill.desc.od-shadcn'],
      ['apple-hig', 'Apple HIG', 'skill.desc.od-hig'],
      ['swiftui-design', 'SwiftUI', 'skill.desc.od-swiftui'],
      ['flutter-animating-apps', 'Flutter 动效', 'skill.desc.od-flutter'],
      ['figma-create-design-system-rules', 'Figma 设计系统', 'skill.desc.od-figma'],
      ['marketing-psychology', '营销心理', 'skill.desc.od-psych'],
    ] as const
  ).map(([id, name, descKey]) => ({
    id: 'odesign/' + id,
    group: 'odesign' as const,
    name,
    descKey,
    brief: `技能「${name}」：按它的清单逐项检查当前页面，只报它管的那一类问题，每条给出可执行的修改值。`,
    source: OD,
  })),

  // ── Open Design 设计系统（品牌级材质） ─────────────────────────────────
  ...[
    'agentic', 'airbnb', 'airtable', 'ant', 'apple', 'application', 'arc', 'artistic',
    'atelier-zero', 'bento', 'binance', 'bmw', 'bmw-m', 'bold', 'brutalism', 'bugatti',
    'cafe', 'cal', 'canva', 'cisco', 'claude', 'clay', 'claymorphism', 'clean',
    'clickhouse', 'cohere', 'coinbase', 'colorful', 'composio', 'contemporary', 'corporate', 'cosmic',
    'creative', 'cursor', 'dashboard', 'default', 'discord', 'dithered', 'doodle', 'dramatic',
    'duolingo', 'editorial', 'elegant', 'elevenlabs', 'energetic', 'enterprise', 'expo', 'expressive',
    'fantasy', 'ferrari', 'figma', 'flat', 'framer', 'friendly', 'futuristic', 'github',
    'glassmorphism', 'gradient', 'hashicorp', 'hud', 'huggingface', 'ibm', 'intercom', 'kami',
    'kraken', 'lamborghini', 'levels', 'linear-app', 'lingo', 'loom', 'lovable', 'luxury',
    'mastercard', 'material', 'meta', 'minimal', 'minimax', 'mintlify', 'miro', 'mission-control',
    'mistral-ai', 'modern', 'mongodb', 'mono', 'neobrutalism', 'neon', 'neumorphism', 'nike',
    'notion', 'nvidia', 'ollama', 'openai', 'opencode-ai', 'pacman', 'paper', 'perplexity',
    'perspective', 'pinterest', 'playstation', 'posthog', 'premium', 'professional', 'publication', 'raycast',
    'refined', 'renault', 'replicate', 'resend', 'retro', 'revolut', 'runwayml', 'sanity',
    'sentry', 'shadcn', 'shopify', 'simple', 'skeumorphism', 'slack',
  ].map((s) => ({
    id: 'system/' + s,
    group: 'system' as const,
    name: s,
    descKey: 'skill.tpl.system',
    brief: `设计系统「${s}」：配色、圆角、字阶、控件形态全部以这套体系为准；不要把它和别的品牌混用。`,
    source: OD,
  })),
]

export const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]))

export const SKILL_GROUPS: { id: SkillGroup; labelKey: string }[] = [
  { id: 'jakub', labelKey: 'skill.group.jakub' },
  { id: 'hallmark', labelKey: 'skill.group.hallmark' },
  { id: 'odesign', labelKey: 'skill.group.odesign' },
  { id: 'system', labelKey: 'skill.group.system' },
]

export function skillsOf(group: SkillGroup): SkillItem[] {
  return SKILLS.filter((s) => s.group === group)
}

/** 勾选状态的持久化键。存 id 数组，不存 brief —— 文案改了要立刻生效。 */
export const SKILLS_KEY = 'etd.ai2.skills'

export function loadSelected(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v.filter((x): x is string => typeof x === 'string' && SKILL_BY_ID.has(x))
  } catch {
    return []
  }
}

/**
 * 拼注入文本。
 *
 * 顺序按**组**而不是按勾选顺序：同一组的约束放在一起才读得懂
 * （「三条 gate 连着念」vs「三条 gate 中间夹一条 jakub」）。
 * 上限 6000 字符：再多就不是约束，是把上下文喂满。
 */
export const MAX_SKILL_CHARS = 6000

export function buildSkillBrief(ids: string[]): string {
  const picked = SKILLS.filter((s) => ids.includes(s.id))
  if (!picked.length) return ''
  const order: SkillGroup[] = ['hallmark', 'jakub', 'odesign', 'system']
  const sorted = [...picked].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))
  const lines: string[] = ['## 已启用的设计约束（用户手动勾选）', '']
  let used = 0
  for (const s of sorted) {
    const line = '- ' + s.brief
    if (used + line.length > MAX_SKILL_CHARS) {
      lines.push('- （其余约束因长度上限未注入）')
      break
    }
    lines.push(line)
    used += line.length
  }
  return lines.join('\n')
}

/** 「按需求自动选择」的开关键（与勾选状态同源存储，但单独一个键：它是模式，不是选择）。 */
export const SKILL_AUTO_KEY = "etd.skills.auto.v1"

export function isAutoSkills(): boolean {
  try {
    return localStorage.getItem(SKILL_AUTO_KEY) === "1"
  } catch {
    return false
  }
}

export function setAutoSkills(on: boolean): void {
  try {
    localStorage.setItem(SKILL_AUTO_KEY, on ? "1" : "0")
  } catch {
    /* 存不下只是下次回到手动 */
  }
}

/**
 * 关键词 → 命中的 skill（「自动选择」的本地那一半）。
 *
 * 规则刻意保守：**命中才注入，不猜**。用户写「无障碍」就注入无障碍，
 * 写「好看点」一个都不命中 —— 那一半交给模型兜底（见 `agentChat` 的 extra）。
 * 命中太多（>6）时只取前 6 并让用户看到：把 199 条全塞进去等于没约束。
 */
export function autoSkills(text: string, max = 6): string[] {
  const q = text.toLowerCase()
  if (!q.trim()) return []
  const hits: { id: string; score: number }[] = []
  for (const s of SKILLS) {
    // 匹配源：id + 名字 + 描述键 + 注入正文（brief 里有「无障碍」「对比度」这类真关键词）
    const hay = [s.id, s.name, s.descKey, s.brief].join(" ").toLowerCase()
    let score = 0
    for (const word of q.split(/[\s,，。、?？!！:：;；]+/).filter((w) => w.length >= 2)) {
      if (hay.includes(word)) score += word.length >= 4 ? 2 : 1
    }
    if (score > 0) hits.push({ id: s.id, score })
  }
  return hits
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((h) => h.id)
}
