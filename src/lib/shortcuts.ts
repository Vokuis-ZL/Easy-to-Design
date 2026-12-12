/**
 * 快捷键注册表 + 归一化 + 冲突检测（**纯逻辑，不 import React / 不 import 任何运行时模块**）。
 *
 * 为什么单独一个文件：快捷键是**跨文件的契约**。现在它散落在 App.tsx / Canvas.tsx / Toolbar.tsx
 * 三个 `keydown` 处理器里，改一处键位要同时改三处，而且没人能一眼看出「Ctrl+G 到底归谁」。
 * 收成一张表之后：绑定是数据、冲突能算、改绑能写、默认值能测。
 *
 * 三条硬约束（与 `lib/settings.ts` 的 `Settings.keys` 配套）：
 * - `Settings.keys` 是**覆盖表**，默认为空（走 `DEFAULT_KEYS`）。**没出现在表里的 action 走默认键。**
 * - 归一化串是**唯一真相**：`"shift+ctrl+k"`、`"Ctrl+Ctrl+K"`、`"Ctrl+K"` 必须塌成同一个串，
 *   否则冲突检测会漏判、`settingsEqual` 会误报「用户改过」。
 * - **绝不抛错**：老存档、手改的 localStorage、UI 传进来的半成品输入都必须安全回落。
 *   （与 `normalizeSettings` 同一个理由：用户数据是不可信输入。）
 *
 * 明确不做的事（用户已拍板范围）：**不做**拖拽排序、**不做**多键序列（Ctrl+K 然后 P）。
 */

/** 修饰键。顺序即归一化输出顺序，**不要改**（改了 `normalizeCombo` 的输出就变了）。 */
export type ModKey = "Ctrl" | "Shift" | "Alt" | "Meta"

/** 注册表里的一条快捷键。`labelKey` / `group` 只是**给 g11n 的键名建议**，本文件不建词典。 */
export interface Shortcut {
  /** 动作 id，kebab-case。它是 `Settings.keys` 的键，也是改绑 / 恢复默认的操作对象。 */
  actionId: string
  /** 归一化组合键串；**空串表示这个动作当前没有绑定键**（只有按钮 / 命令面板入口） */
  keys: string
  /** 文案键名建议：`key.<actionId>`（词典由主 agent 统一加，本文件不建） */
  labelKey: string
  /** 分组，取值见 `SHORTCUT_GROUPS`；文案键名建议 `keyGroup.<group>` */
  group: string
}

const MOD_ORDER: readonly ModKey[] = ["Ctrl", "Shift", "Alt", "Meta"]

/** 修饰键别名（小写查表）。用户写 `Cmd` / `Control` / `Win` / `Option` 都要能认。 */
const MOD_ALIAS: Record<string, ModKey> = {
  ctrl: "Ctrl",
  control: "Ctrl",
  shift: "Shift",
  alt: "Alt",
  option: "Alt",
  opt: "Alt",
  meta: "Meta",
  cmd: "Meta",
  command: "Meta",
  win: "Meta",
  windows: "Meta",
  super: "Meta",
}

/**
 * 具名主键（小写查表 → 规范写法）。
 * 收录的都是**多字符**的键；单字符走 `bareKey` 的大写分支，不进这张表。
 */
const NAMED: Record<string, string> = {
  esc: "Escape",
  escape: "Escape",
  space: "Space",
  spacebar: "Space",
  del: "Delete",
  delete: "Delete",
  backspace: "Backspace",
  bs: "Backspace",
  return: "Enter",
  enter: "Enter",
  tab: "Tab",
  up: "ArrowUp",
  arrowup: "ArrowUp",
  down: "ArrowDown",
  arrowdown: "ArrowDown",
  left: "ArrowLeft",
  arrowleft: "ArrowLeft",
  right: "ArrowRight",
  arrowright: "ArrowRight",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
  insert: "Insert",
  capslock: "CapsLock",
  numlock: "NumLock",
  scrolllock: "ScrollLock",
  printscreen: "PrintScreen",
  contextmenu: "ContextMenu",
}
for (let i = 1; i <= 24; i++) NAMED["f" + i] = "F" + i

/** 纯修饰键按下时 `e.key` 就是这些值 —— 它们**不产出组合键串** */
const MOD_KEY_NAMES = new Set([
  "Control",
  "Shift",
  "Alt",
  "Meta",
  "AltGraph",
  "OS",
  "Super",
  "Hyper",
  "Fn",
  "FnLock",
  "CapsLock",
  "NumLock",
  "ScrollLock",
  "Dead",
  "Unidentified",
])

/** 单字符主键归一：空格算 Space，其余一律大写（`k`→`K`，`?` 保持 `?`） */
const bareKey = (tok: string): string | null => {
  if (tok === " ") return "Space"
  if (tok.length === 1) return tok.toUpperCase()
  return NAMED[tok.toLowerCase()] ?? null
}

/** 组装成最终串。顺序固定 Ctrl → Shift → Alt → Meta，天然去重。 */
const formatCombo = (mods: ModKey[], key: string): string => [...mods, key].join("+")

/**
 * 唯一一处会砍掉「多余 Shift」的地方。
 *
 * Shift + 可打印字符时，Shift 本身就是**打出这个字符**的手段（`?` 来自 Shift+/，`P` 来自 Shift+p），
 * 事件里的 `shiftKey` 恒为 true。所以 UI 显示 `?`、用户录到的是 `Shift+?`，两者必须塌成同一个串，
 * 否则「按下问号打不开帮助」这种 bug 必然出现。
 * 具名键（Tab / ArrowUp / F1…）不砍 —— 它们的 Shift 是独立含义。
 */
const hasMod = (mods: ModKey[], m: ModKey): boolean => mods.includes(m)
const dropRedundantShift = (mods: ModKey[], key: string): ModKey[] => {
  if (key.length !== 1) return mods
  if (hasMod(mods, "Ctrl") || hasMod(mods, "Alt") || hasMod(mods, "Meta")) return mods
  return mods.filter((m) => m !== "Shift")
}

/**
 * 解析成 `{ mods, key }`，非法输入返回 `null`。
 * 这是全部归一化规则的落点，`normalizeCombo` 只是它的一层壳。
 *
 * 规则（每条都有对应测试）：
 * 1. 修饰键顺序固定 → `MOD_ORDER.filter(...)`，所以 `"shift+ctrl+k"` 与 `"Ctrl+Shift+K"` 同串
 * 2. 重复修饰键去重 → 同上（按 MOD_ORDER 投影，天然唯一）
 * 3. 主键大小写不敏感统一大写；功能键走 `NAMED` 保持 `F5`
 * 4. 主键必须单个键 → `bareKey` 认不出的多字符串返回 `null`
 * 5. 主键不能是修饰键 → `"Ctrl+Shift"` 里的 `Shift` 命中 `MOD_ALIAS`，直接 `null`
 * 6. 别名归一（Esc/Space/Del/Return/Cmd/…）→ 查表
 * 7. `"+"` 本身是合法主键 → 特判尾部空段，别让 split 吃掉它
 */
export function parseCombo(raw: string): { mods: ModKey[]; key: string } | null {
  if (typeof raw !== "string") return null
  const s = raw.trim()
  if (!s) return null
  // 「+」单独按：主键就是加号
  if (s === "+") return { mods: [], key: "+" }

  const toks = s.split("+").map((t) => t.trim())
  // 尾部空段说明用户在敲字面量「+」（如 "Ctrl++"）—— 需要**两个**空段才算：
  // 单个尾部空段是「没写完」（"Ctrl+"），判非法，否则半成品输入会被当成合法键存下去。
  let literalPlus = false
  if (toks.length > 1 && toks[toks.length - 1] === "") {
    toks.pop()
    if (toks.length > 1 && toks[toks.length - 1] === "") {
      toks.pop()
      literalPlus = true
    } else return null
  }

  let key: string
  if (literalPlus) {
    key = "+"
  } else {
    const last = toks.pop() as string
    if (!last) return null
    // 规则 5：主键不能是修饰键本身
    if (MOD_ALIAS[last.toLowerCase()]) return null
    const k = bareKey(last)
    if (!k) return null
    key = k
  }

  // 前面每一段都必须是修饰键，否则整个串非法
  for (const tk of toks) if (!MOD_ALIAS[tk.toLowerCase()]) return null

  const mods = MOD_ORDER.filter((m) => toks.some((tk) => MOD_ALIAS[tk.toLowerCase()] === m))
  return { mods: dropRedundantShift(mods, key), key }
}

/** 用户输入 / 老存档值 → 归一化串；非法返回 `""`（不抛错） */
export function normalizeCombo(raw: string): string {
  const p = parseCombo(raw)
  return p ? formatCombo(p.mods, p.key) : ""
}

/**
 * 从 `keydown` 事件得到归一化串；纯修饰键按下 / 字段缺失返回 `""`。
 *
 * 只读 `KeyboardEvent` 的类型与字段，**不 import 任何运行时模块** ——
 * 所以这个文件能被非浏览器环境（vitest 的 node 环境、将来的 SSR）直接 import。
 */
export function comboFromEvent(e: KeyboardEvent): string {
  if (!e || typeof e.key !== "string" || !e.key) return ""
  if (MOD_KEY_NAMES.has(e.key)) return ""
  const mods: ModKey[] = []
  if (e.ctrlKey) mods.push("Ctrl")
  if (e.shiftKey) mods.push("Shift")
  if (e.altKey) mods.push("Alt")
  if (e.metaKey) mods.push("Meta")
  const raw = e.key === " " ? "Space" : e.key
  return normalizeCombo([...mods, raw].join("+"))
}

// ────────────────────────────────────────────────────────────────────────────
// 注册表：抄自 App.tsx / Canvas.tsx / Toolbar.tsx 现有的 keydown 与 HelpPanel 清单。
// `keys: ""` 的行表示**这个动作现在就没有键盘入口**（只有顶栏按钮或命令面板），
// 刻意留空而不是瞎编一个键 —— 编出来的键会让「默认键无冲突」这条测试失去意义。
// ────────────────────────────────────────────────────────────────────────────

export const SHORTCUT_GROUPS = ["文件", "编辑", "视图", "画布", "其他"] as const
export type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number]

const S = (actionId: string, keys: string, group: string): Shortcut => ({
  actionId,
  keys,
  labelKey: "key." + actionId,
  group,
})

export const SHORTCUTS: readonly Shortcut[] = [
  // 文件
  S("save", "Ctrl+S", "文件"), // Toolbar.tsx 的全局 keydown（与顶栏「保存」同义）
  S("open", "", "文件"), // 顶栏按钮 + 命令面板，无键
  S("export", "Ctrl+E", "文件"), // App.tsx 全局
  S("share-link", "", "文件"), // 顶栏按钮，无键
  S("new-page", "", "文件"), // 顶栏页签的 + 按钮，无键
  S("delete-page", "", "文件"), // 顶栏页签的 − 按钮，无键
  S("switch-page", "", "文件"), // 点页签切换，无键（Ctrl+Tab 之类并不存在）
  S("versions", "", "文件"), // 版本历史面板，无键
  S("import-agent", "", "文件"), // 导入 Agent 设计，无键

  // 编辑
  S("undo", "Ctrl+Z", "编辑"),
  S("redo", "Ctrl+Shift+Z", "编辑"), // 运行时 Ctrl+Y 也算 redo，这里只登记规范写法
  S("copy", "Ctrl+C", "编辑"),
  S("cut", "Ctrl+X", "编辑"),
  S("paste", "Ctrl+V", "编辑"),
  S("duplicate", "Ctrl+D", "编辑"),
  S("select-all", "Ctrl+A", "编辑"),
  S("group", "Ctrl+G", "编辑"),
  S("ungroup", "Ctrl+Shift+G", "编辑"),
  S("delete", "Delete", "编辑"), // 运行时 Backspace 同义
  S("tidy", "", "编辑"), // 画布按钮 + 命令面板，无键
  S("lint-fix", "", "编辑"), // Palette 的「自检」页签，无键
  S("history-back", "", "编辑"), // 仓库里没有「撤销栈后退」这个功能
  S("history-forward", "", "编辑"), // 同上

  // 视图
  S("cmd-palette", "Ctrl+K", "视图"),
  S("help", "?", "视图"),

  // 画布
  S("preview", "P", "画布"),
  S("exit-run", "Escape", "画布"), // 运行时原型里只有 Esc 退出
  S("fit", "0", "画布"), // 适应窗口
  S("zoom-in", "=", "画布"), // 运行时 "+"（Shift+=）同义
  S("zoom-out", "-", "画布"), // 运行时 "_"（Shift+-）同义
  S("nudge-left", "ArrowLeft", "画布"), // Shift+方向键 = 8px 粗调，运行时行为
  S("nudge-right", "ArrowRight", "画布"),
  S("nudge-up", "ArrowUp", "画布"),
  S("nudge-down", "ArrowDown", "画布"),
  S("pan", "Space", "画布"), // 空格 + 拖拽抓手，是**按住**不是一次按压

  // 其他
  S("ai-send", "Ctrl+Enter", "其他"), // AiStudio 的输入框内快捷键（局部，非全局）
  S("save-png", "", "其他"), // 顶栏 PNG 按钮，无键
  S("theme-dark", "", "其他"), // 命令面板 / ThemePanel，无键
  S("theme-light", "", "其他"),
] as const

/** actionId → 默认键。由 `SHORTCUTS` 派生，不单独手写（手写就会出现两份真相）。 */
export const DEFAULT_KEYS: Readonly<Record<string, string>> = Object.freeze(
  SHORTCUTS.reduce<Record<string, string>>((acc, s) => {
    acc[s.actionId] = s.keys
    return acc
  }, {}),
)

/**
 * 解析一个 actionId 的**有效键**：有覆盖用覆盖（并重新归一化，覆盖值可能被手改成垃圾），
 * 没有覆盖用默认键；未知 actionId 返回 `""`。
 */
export function keysFor(actionId: string, overrides: Record<string, string>): string {
  if (typeof actionId !== "string" || !actionId) return ""
  const ov = overrides && typeof overrides === "object" ? overrides[actionId] : undefined
  if (typeof ov === "string" && ov.trim()) {
    const n = normalizeCombo(ov)
    if (n) return n
  }
  return DEFAULT_KEYS[actionId] ?? ""
}

/**
 * 同一个 actionId 的**历史别名**。
 *
 * 运行时一直硬编码着一批同键别名（`shortcuts.ts` 里 `SHORTCUTS` 各项后面的注释记着那些），
 * 它们不是冗余，是既有行为：`+` 与 `=`、`-` 与 `_`、`Ctrl+Y` 与 `Ctrl+Shift+Z`、
 * `Delete` 与 `Backspace`。
 *
 *  重构成 `actionFor()` 时**必须显式保留这些别名** —— 只留主键会让用户按旧键没反应，
 * 而这种退化在测试里很容易漏（因为测试通常只按主键）。
 */
export const SHORTCUT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  redo: ["Ctrl+Y"],
  "zoom-in": ["+"],
  "zoom-out": ["_"],
  delete: ["Backspace"],
}

/** 展开某个 actionId 的全部可接受组合键（主键在前，别名在后，都已归一化） */
export function allCombosFor(actionId: string, overrides: Record<string, string>): string[] {
  const main = keysFor(actionId, overrides)
  const out = main ? [main] : []
  // 别名只在**用户没有改绑**时生效 —— 改绑了就该只认新键，
  // 否则用户按旧键会做出没改绑前才会发生的事。
  const ov = overrides && typeof overrides === "object" ? overrides[actionId] : undefined
  const rebound = typeof ov === "string" && ov.trim() && normalizeCombo(ov) === main
  if (!rebound) {
    for (const a of SHORTCUT_ALIASES[actionId] ?? []) {
      const n = normalizeCombo(a)
      if (n && !out.includes(n)) out.push(n)
    }
  }
  return out
}

/** 反向索引的缓存：`combo → actionId[]`。键含 overrides 的内容，变了就重建。 */
let actionIndexCache: { sig: string; map: Map<string, string[]> } | null = null

function buildActionIndex(overrides: Record<string, string>): Map<string, string[]> {
  const ov = overrides && typeof overrides === "object" ? overrides : {}
  // 签名用排序后的键值对，保证「内容相同但插入顺序不同」能命中缓存
  const sig = Object.keys(ov)
    .sort()
    .map((k) => k + "=" + ov[k])
    .join("")
  if (actionIndexCache && actionIndexCache.sig === sig) return actionIndexCache.map
  const map = new Map<string, string[]>()
  const put = (combo: string, id: string) => {
    if (!combo) return
    const cur = map.get(combo)
    if (cur) cur.push(id)
    else map.set(combo, [id])
  }
  for (const s of SHORTCUTS) {
    if (!s.actionId) continue
    for (const c of allCombosFor(s.actionId, ov)) put(c, s.actionId)
  }
  actionIndexCache = { sig, map }
  return map
}

/**
 * 组合键 → actionId 列表（考虑 `Settings.keys` 改绑与历史别名）。
 *
 *  **可能返回多个** —— 用户把两个动作绑到同一个键时就会这样。
 * 运行时必须自己决定怎么处理（见 `pickAction`）。
 */
export function actionForAll(combo: string, overrides: Record<string, string>): string[] {
  const c = normalizeCombo(combo || "")
  if (!c) return []
  const hit = buildActionIndex(overrides).get(c)
  return hit ? hit.slice() : []
}

/**
 * 组合键 → 单个 actionId；无匹配返回 `undefined`。
 *
 * 多个动作绑到同一键时，返回**声明顺序最靠前**的那个（`SHORTCUTS` 数组顺序）。
 * 选「确定」而不是「聪明」：冲突本来就由 `findConflicts()` 报给用户看，
 * 运行时行为只要**可预测**就够了。
 */
export function actionFor(combo: string, overrides: Record<string, string>): string | undefined {
  return actionForAll(combo, overrides)[0]
}

/** 测试复位：清掉反向索引缓存 */
export function resetActionIndex(): void {
  actionIndexCache = null
}

/** 一处冲突：同一个归一化串上挂了 ≥2 个 action。`actionIds` 已排序，保证输出确定。 */
export interface Conflict {
  combo: string
  actionIds: string[]
}

/**
 * 检测冲突。两种都要算：
 * - 两个 action 解析出同一个归一化串（都是自定义，或一个自定义撞另一个的默认键）
 * - 覆盖值撞上**任何其他 action 的默认键** —— 否则用户把 A 改成 Ctrl+C，按 Ctrl+C 时行为错乱
 *
 * 做法：先算每个 action 的**有效键**（覆盖 ?? 默认），再按串分组。
 * 覆盖值非法（非串 / 归一化失败）就当没有覆盖、回落默认键 —— 非法覆盖不该制造假冲突。
 * 未在注册表里的 actionId 也参与（用户数据不可信），但只算它自己那一项。
 */
export function findConflicts(overrides: Record<string, string>): Conflict[] {
  const byCombo = new Map<string, Set<string>>()
  const add = (id: string, combo: string) => {
    if (!combo) return
    let set = byCombo.get(combo)
    if (!set) byCombo.set(combo, (set = new Set()))
    set.add(id)
  }

  for (const s of SHORTCUTS) add(s.actionId, keysFor(s.actionId, overrides))
  if (overrides && typeof overrides === "object") {
    for (const id of Object.keys(overrides)) {
      if (DEFAULT_KEYS[id] !== undefined) continue // 上面已按有效键算过
      const n = normalizeCombo(overrides[id])
      if (n) add(id, n)
    }
  }

  const out: Conflict[] = []
  for (const combo of byCombo.keys()) {
    const ids = byCombo.get(combo)!
    if (ids.size < 2) continue
    out.push({ combo, actionIds: [...ids].sort() })
  }
  return out.sort((a, b) => (a.combo < b.combo ? -1 : a.combo > b.combo ? 1 : 0))
}

/**
 * 写一条覆盖。**非法 combo 原样返回 `overrides`（同一个对象引用）**，
 * 绝不静默写入垃圾值 —— 存进去的每个串都会被 `findConflicts` 当成真键去比。
 *
 * 与别的 action 撞键时**仍然写入**：冲突检测是给 UI 提示用的，不是硬拦截。
 * 理由：用户按下 `Ctrl+K` 那一刻浏览器已经在消费这个键了，硬拦截只会让他「改不进去也用不了」，
 * 不如存下来 + 界面上标红，让用户自己决定让给谁。
 */
export function applyBinding(
  actionId: string,
  combo: string,
  overrides: Record<string, string>,
): Record<string, string> {
  const base: Record<string, string> = overrides && typeof overrides === "object" ? overrides : {}
  if (typeof actionId !== "string" || !actionId) return base
  const normalized = normalizeCombo(combo)
  if (!normalized) return base
  return { ...base, [actionId]: normalized }
}

/** 删掉这一条覆盖 → 回落默认键。不在表里就返回一份等价副本。 */
export function resetBinding(
  actionId: string,
  overrides: Record<string, string>,
): Record<string, string> {
  const base: Record<string, string> = overrides && typeof overrides === "object" ? overrides : {}
  if (typeof actionId !== "string" || !(actionId in base)) return { ...base }
  const next = { ...base }
  delete next[actionId]
  return next
}

/** 全部恢复默认：覆盖表清空（默认键由 `DEFAULT_KEYS` 提供，所以返回空对象即可）。 */
export function resetAllBindings(overrides: Record<string, string>): Record<string, string> {
  void overrides
  return {}
}
