/**
 * 模型访问权限 —— **纯数据 + 纯函数**，照 opencode 的语义抄（见
 * `opencode-dev/packages/core/src/v1/config/permission.ts`）。
 *
 * 三档而不是一个开关：`ask` / `allow` / `deny`。一个开关表达不了
 * 「可以聊天但不许碰画布」—— 而那恰恰是最常用的那一档。
 *
 * ## 键值对数组 + last-match-wins
 *
 * opencode 用 `{ "*": "allow", websearch: "ask" }` 这种对象字面量，
 * 源码里明确写了「`Effect` 不保证解码后的对象键序，但保序数组，所以这些对象
 * 解码成**直接按输入顺序读的 entries**」——
 * 也就是说**书写顺序本身就是策略**。这里直接用数组把这件事摆到明面上：
 *
 *   `[["*", "allow"], ["edit", "deny"]]` → edit=deny、其它=allow
 *
 * 「查不到 = 允许」是危险的默认值：用户配了一堆规则之后，新增一个能力
 * 却静默拿到了 allow。所以缺省是 **ask**（fail safe）。
 */

/** 三档。名字与 opencode 一致，别自创同义词。 */
export type PermissionAction = "ask" | "allow" | "deny"

/** 四个能力键（spec 四项确认）。write 沿用旧键；read/list/ask 是 Agent 模式带来的。 */
export const WRITE_KEY = "write"
export const READ_KEY = "read"
export const LIST_KEY = "list"
export const ASK_KEY = "ask"

/**
 * 查不到任何条目时的**按能力**默认值（fail-safe 的分级版）：
 * - write：问 —— 这是唯一改用户数据的能力，旧语义不变；
 * - read / list：允许 —— 只读白名单里的工程文件，它不写任何东西；
 * - ask：允许 —— 「向用户提问」本身是 UI 动作，不是危险动作。
 * 一个到处弹的确认框等于没有确认框（文件头旧注释）。
 */
const DEFAULT_ACTION: Record<string, PermissionAction> = {
  [WRITE_KEY]: "ask",
  [READ_KEY]: "allow",
  [LIST_KEY]: "allow",
  [ASK_KEY]: "allow",
}

/** `[能力键, 动作]`，**顺序即策略**（后匹配者胜）。 */
export type PermissionEntries = [string, PermissionAction][]

/** 下拉里的固定顺序：允许 → 询问 → 拒绝（从宽到紧）。 */
export const PERMISSION_ACTIONS: PermissionAction[] = ["allow", "ask", "deny"]

/** 通配键。opencode 里是 `"*"`。 */
export const WILDCARD = "*"

/**
 * 四个能力键如上（spec 六：write/read/list/ask）。下面的映射把**工具名**接到键上。
 */
export function permKeyForTool(tool: string): string {
  if (tool === "list_files") return LIST_KEY
  if (tool === "read_file" || tool === "grep_files" || tool === "websearch" || tool === "webfetch") return READ_KEY
  if (tool === "ask_user") return ASK_KEY
  return WRITE_KEY
}

/**
 * 查一条能力的最终动作：**后匹配者胜**，`*` 当通配。
 * 查不到任何条目（连 `*` 都没有）时按能力的默认值来（fail-safe 分级，文件头说明）。
 */
export function resolvePermission(entries: PermissionEntries, key: string): PermissionAction {
  let out: PermissionAction | null = null
  for (const [k, action] of entries) {
    if (k === WILDCARD || k === key) out = action
  }
  return out ?? DEFAULT_ACTION[key] ?? "ask"
}

/**
 * 写一条能力。**移到末尾**，而不是就地替换。
 *
 * 为什么必须挪到末尾：last-match-wins 意味着「数组里越靠后 = 越晚的决定 = 越算数」，
 * 而用户在界面上点一下三档下拉**本身就是一次新的决定**。
 * 若就地替换，`[["*","deny"],["write","allow"]]` 里把 write 改成「允许」之后，
 * 解析结果仍是末尾通配的 deny —— 用户刚点的按钮静默什么都没做，而界面还显示「允许」。
 * 就地替换是这里最坏的一种错：**它看起来是成功的**。
 *
 * 同键去重后追加：同一个键散在数组里多处，last-match-wins 的可读性会随编辑次数崩塌。
 */
export function setPermission(
  entries: PermissionEntries,
  key: string,
  action: PermissionAction,
): PermissionEntries {
  const rest = entries.filter(([k]) => k !== key)
  return [...rest, [key, action]]
}