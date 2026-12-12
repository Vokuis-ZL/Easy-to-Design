/**
 * CSS 变量守卫：`var(--x)` 引用的变量必须在某个样式文件里真的声明过。
 *
 * 为什么要它：`var(--没定义的变量)` 在 CSS 里**不算语法错误**，
 * 浏览器会把整条声明丢掉并静默失效 —— 没有控制台报错、没有构建警告、
 * 测试也测不到（jsdom 读不到外部样式表）。本仓库已经踩过一次：
 * `.etd-lib-icon-art` 写了不存在的 `--ink-1`，图标颜色一直掉回继承色，
 * 肉眼才发现是令牌名打错。
 *
 * 允许的例外：带 fallback 的引用（`var(--tilt-x,0deg)`）不算错，
 * 这类变量由 JS 在运行时注入（如 TiltCard 写 --tilt-x / --tilt-y）。
 * 但**即使有 fallback 也会列出来**，提醒确认那个变量确实有人写。
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = process.cwd()
const FILES = [
  "src/styles.css",
  "src/ui/shell.css",
  "src/ui/canvas.css",
  "src/ui/inspector.css",
  "src/ui/library.css",
  "src/ui/floats.css",
  "src/ui/newproject.css",
  "src/ui/fxbits.css",
  "src/ui/devmonitor.css",
  "src/ui/launcher.css",
  "src/ui/ai.css",
  "src/ui/collab.css",
  "src/inspiration/styles/detail.css",
]

/**
 * 由 JS 运行时注入、允许只有 fallback 没有声明的变量。
 *
 * ⚠️ 加进这里之前先想清楚：这个变量的**值**是不是真的在 TS 里。
 *   `--ruler-t` 原先写在 `.etd-ruler` 上（16px），后来为了「画框标题让位」
 *   那条判据能读到厚度，把单一真相搬进了 `lib/ruler.ts` 的 `RULER_T`，
 *   由 `Rulers.tsx` 内联注入 —— 于是 CSS 侧不再有声明。
 *   `src/lib/ruler-edge.test.ts` 里有一条断言专门守「canvas.css 不许再写
 *   `--ruler-t:`」，防止有人为了消掉这条报错又把字面量加回去。
 */
/**
 * `--gh-angle` / `--gh-size`：由 `src/fxbits/GlareHover/GlareHover.tsx` 以
 *   内联 `style` 注入（角度与光斑大小是组件参数，不是主题的一部分）。
 *   CSS 侧只有 fallback，所以归进这里而不是补一条声明 ——
 *   补声明反而会让「谁在写它」变得看不出来，正是本守卫要防的事。
 */
const JS_INJECTED = new Set([
  "--tilt-x",
  "--tilt-y",
  "--lift",
  "--ruler-t",
  "--gh-angle",
  "--gh-size",
])

/**
 * 先剥注释再扫描，两个方向都要剥：
 *   - 注释里写 `var(--typo)` 举例会被当成真实引用 → 守卫在正确的文件上恒红；
 *   - 注释里写 `--token:` 更危险，它会**凭空登记一个「已声明」变量**，
 *     于是真 typo 被当成合法引用放过 —— 那是假阴性，比恒红更糟。
 * ⚠️ 剥注释必须**保行数**，否则下面报的 L 行号会全部偏移。
 * 见 AGENTS.md「守卫必须先剥注释」一节。
 */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}

const declared = new Set()
for (const f of FILES) {
  const src = stripComments(readFileSync(join(ROOT, f), "utf8"))
  for (const m of src.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) declared.add(m[1])
}

const hard = []
const soft = []
for (const f of FILES) {
  const src = stripComments(readFileSync(join(ROOT, f), "utf8"))
  const seen = new Set()
  for (const m of src.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*([,)])/g)) {
    const name = m[1]
    const hasFallback = m[2] === ","
    if (declared.has(name)) continue
    if (JS_INJECTED.has(name)) {
      if (!hasFallback) hard.push([f, name, "JS 注入的变量必须带 fallback"])
      else if (!seen.has(name)) {
        seen.add(name)
        soft.push([f, name])
      }
      continue
    }
    if (hasFallback) {
      if (!seen.has(name)) {
        seen.add(name)
        soft.push([f, name])
      }
    } else {
      const line = src.slice(0, m.index).split("\n").length
      hard.push([f, name, "L" + line])
    }
  }
}

for (const [f, name, extra] of hard) console.log("未定义且无fallback: " + f + " → " + name + " (" + extra + ")")
if (soft.length) {
  console.log("")
  console.log("只有 fallback、声明缺失（确认有人注入即可）:")
  for (const [f, name] of soft) console.log("   " + f + " → " + name)
}

if (hard.length) {
  console.error("")
  console.error("✗ " + hard.length + " 处 var() 会静默失效")
  process.exit(1)
}
console.log("✓ CSS 变量守卫通过：" + declared.size + " 个已声明变量，无静默失效的 var()")