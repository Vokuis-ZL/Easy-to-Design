/**
 * 样式归属守卫。查三条**会造成真实回归**的规则，其余一律不管：
 *
 *  1. 字面重复类名 `.a.a` —— AGENTS.md 明令禁的「靠特异性掩盖冲突」。
 *     存在的唯一理由是压过 `styles.css`，但 `src/ui/*.css` 在基线**之后**加载，
 *     源码顺序本来就赢，重复类名纯属多余的特异性绑架。
 *  2. 左侧 dock 骨架类名（`.etd-sheet` / `.etd-sec*` / `.etd-row-*`）泄漏到
 *     `src/ui/` 的其它文件。历史上 inspector.css 曾越界写 59 条同名前缀规则，
 *     加载顺序在后 → 同一行项同时吃到两套 padding/高度/字号，整个左侧列表看起来"全乱套"。
 *     （`src/styles.css` 是历史基线，不受此限。）
 *  3. dock 骨架内部再出现 `max-height` + `overflow:auto` 滚动容器 ——
 *     `.etd-sheet` 是唯一滚动容器，卡内再套一层会让侧栏高度随内容跳动。
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
const OVERLAY = ["src/ui/shell.css", "src/ui/canvas.css", "src/ui/inspector.css", "src/ui/library.css", "src/ui/floats.css", "src/ui/newproject.css", "src/ui/fxbits.css", "src/ui/launcher.css", "src/ui/devmonitor.css", "src/ui/ai.css", "src/ui/collab.css", "src/inspiration/styles/detail.css"]
const ALL = ["src/styles.css", ...OVERLAY]
const read = (p) => readFileSync(join(ROOT, p), "utf8")

const errors = []

/**
 * 先剥掉注释再匹配。
 *
 * 为什么必须有：注释里**经常要引用被禁的写法本身**才能讲清规则 ——
 * 「禁止的是 `.a.a` 叠类名」「`.etd-sec-head` 归 shell.css，别在这里写」。
 * 不剥注释的话，这些说明文字会让守卫**逐字命中自己的禁令**，
 * 于是 `pnpm verify` 恒红，而且红在一个正确的文件上。
 *
 * 恒绿的断言等于没测，恒红的守卫更糟：它会训练所有人忽略输出。
 * `src/css-syntax.test.ts` 早就用 `stripComments` 做同一件事，这里跟上。
 * ⚠️ 剥注释必须**保行数**，否则后面报的行号会全部偏移。
 */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}

// 1) 字面重复类名
for (const f of ALL) {
  const src = read(f)
  const code = stripComments(src)
  for (const m of code.matchAll(/\.([a-zA-Z][\w-]*)\.\1(?![-\w])/g)) {
    const line = code.slice(0, m.index).split("\n").length
    errors.push("字面重复类名 " + f + ":" + line + " → ." + m[1] + "." + m[1])
  }
}

// 2) dock 骨架泄漏到覆盖层
const DOCK = /\.(etd-sheet|etd-sec|etd-sec-head|etd-rows|etd-row-)/g
for (const f of OVERLAY) {
  if (f.endsWith("shell.css")) continue
  const src = stripComments(read(f))
  const hits = new Set()
  for (const m of src.matchAll(DOCK)) hits.add(m[1])
  if (hits.size) errors.push("dock 骨架泄漏 " + f + " → " + [...hits].join(" "))
}

// 3) 卡内滚动容器
for (const f of ALL) {
  const src = stripComments(read(f))
  for (const rule of src.split("}")) {
    const head = rule.split("{")[0]
    const body = rule.split("{")[1] || ""
    if (!/max-height\s*:/.test(body) || !/overflow\s*:\s*(auto|scroll)/.test(body)) continue
    if (/etd-sheet|etd-sec\b|etd-rows|etd-row-item|etd-card2|etd-issue/.test(head)) {
      errors.push("卡内滚动容器 " + f + " → " + head.trim().slice(0, 60))
    }
  }
}

for (const e of errors) console.log(e)
if (errors.length) {
  console.error("")
  console.error("✗ 样式归属守卫失败：" + errors.length + " 项")
  process.exit(1)
}
console.log("✓ 样式归属守卫通过：无字面重复类名 / dock 骨架无泄漏 / 卡内无嵌套滚动")