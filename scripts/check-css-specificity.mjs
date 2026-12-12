#!/usr/bin/env node
/**
 * 特异性守卫。
 *
 * 为什么需要它：本仓已有一条真实事故 ——
 *
 *   `inspector.css` 里 `.etd-ins button{background:var(--surf-2);border:1px solid …;height:28px}`
 *   特异性 (0,1,1)，而分组头自己的 `.etd-ins-sec-head{background:transparent;border:none}` 只有 (0,1,0)。
 *   通用按钮规则赢了 → 一个本该是「灰色小字标题」的东西被渲染成**实心带边的卡片**贴在面板上。
 *   用户看到的现象是「容器一个叠一个」，而两个既有守卫**都拦不住**：
 *     · `check-css-ownership.mjs` 查的是「重复类名」与「dock 骨架泄漏」；
 *     · `check-css-vars.mjs`    查的是「var() 有没有声明」。
 *   两者都不看特异性。所以这条腿必须单独补。
 *
 * 两条规则：
 *
 *  R1 · 裸标签祖先规则 × 同前缀修饰类
 *       若存在 `.A tag{…}`（tag 是**不带属性限定**的元素选择器），
 *       且同一文件里存在单类规则 `.A-xxx{…}`，且 `.A-xxx` 在 tsx 里**确实挂在该 tag 上**，则报错。
 *       ——「确实挂在」这一层 tsx 交叉验证是关键：没有它，208 条历史裸标签规则会全线报红
 *         （`.etd-ins h3` 这类基样式是**故意**的），守卫会立刻被人习惯性忽略。
 *
 *  R2 · 装饰性文字行不得带容器外观
 *      类名以 `-head` / `-title` / `-subhead` / `-label` / `-lead` / `-hint` / `-caret` 收尾的规则，
 *      不得声明 `background`（非 transparent/none）、`border`（非 0/none）、`border-radius`。
 *      这类东西是「文字 + 间距」，不是卡片。R2 是 R1 的病后防复发。
 *
 * 用法：`node scripts/check-css-specificity.mjs`（已挂进 `pnpm verify`）
 */
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..")
const CSS_FILES = [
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
/** 裸标签规则里，**故意**用来做「控件基样式」的标签。带属性限定的（input[type=…]）不算裸标签。 */
const TAGS = new Set([
  "button", "input", "select", "textarea", "a", "label", "span", "svg", "div", "p", "b", "i",
  "em", "img", "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "table", "td", "th", "tr",
  "code", "pre", "kbd", "option", "fieldset", "legend", "figure", "hr", "small", "strong",
])

const read = (p) => readFileSync(join(ROOT, p), "utf8")
/** 剥注释但**保行数**，否则报的行号会整体偏移 */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(Math.max(0, m.length - p1.length)))
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (name === "node_modules" || name === "coverage" || name === "dist") continue
      walk(p, out)
    } else if (/\.tsx$/.test(name)) out.push(p)
  }
  return out
}

/**
 * class → 挂着它的**小写标签**集合（只看原生元素；`<Foo className=…>` 由组件自己决定内部标签，无法静态判定）。
 * 只求「有没有」，不求精确。三种写法都覆盖：字符串、模板串、表达式。
 */
function classTagMap() {
  const map = new Map()
  const add = (cls, tag) => {
    if (!cls || /[^\w-]/.test(cls)) return
    if (!map.has(cls)) map.set(cls, new Set())
    map.get(cls).add(tag)
  }
  for (const abs of walk(join(ROOT, "src"))) {
    const src = readFileSync(abs, "utf8")
    const re = /<([a-z][a-z0-9]*)\b[^>]*?className=(?:"([^"]*)"|\{`([^`]*)`\}|\{([^}]*)\})/g
    for (const m of src.matchAll(re)) {
      const tag = m[1]
      const raw = (m[2] ?? m[3] ?? m[4] ?? "").replace(/[`"']/g, " ")
      for (const tok of raw.split(/[^\w-]+/)) add(tok, tag)
    }
  }
  return map
}

/** 解析出所有规则：{file, line, sel, body} */
function rules(file) {
  const src = stripComments(read(file))
  const out = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m
  while ((m = re.exec(src))) {
    const sel = m[1].trim()
    if (!sel || sel.startsWith("@") || sel.includes("@")) continue
    out.push({ file, line: src.slice(0, m.index).split("\n").length, sel, body: m[2] })
  }
  return out
}

const errors = []
const tagMap = classTagMap()
const allRules = CSS_FILES.flatMap(rules)
/** 单类选择器：整个选择器就是一个类（`.a-b`），没有后代/伪类 */
const singleClass = (sel) => /^\.[A-Za-z][\w-]*$/.test(sel)

// ── R1 ────────────────────────────────────────────────────────────
for (const r of allRules) {
  for (const part of r.sel.split(",")) {
    const p = part.trim()
    const comps = p.split(/[\s>+~]+/).filter(Boolean)
    if (comps.length < 2) continue
    const last = comps[comps.length - 1]
    if (!TAGS.has(last)) continue // 末位不是裸标签 → 不构成这条冲突
    const ancestors = comps.slice(0, -1).map((c) => /^\.([A-Za-z][\w-]*)$/.exec(c)?.[1]).filter(Boolean)
    if (!ancestors.length) continue
    for (const a of ancestors) {
      for (const other of allRules) {
        if (other.file !== r.file || !singleClass(other.sel)) continue
        const cls = other.sel.slice(1)
        if (!cls.startsWith(a + "-")) continue
        // tsx 交叉验证：这个修饰类必须**真的**挂在该标签上
        if (!tagMap.get(cls)?.has(last)) continue
        errors.push(
          `R1 特异性冲突 ${r.file}:${r.line}\n` +
            `     通用规则  ${p}              (0,1,1)\n` +
            `     被压掉的  ${other.sel}  ← ${other.file}:${other.line}  (0,1,0)\n` +
            `     修法：通用规则改成 "tag.语义类" 或 ":where(${p})"，或给被压的类提高一层（如 ".${a} .${cls}"）`,
        )
      }
    }
  }
}

// ── R2 ────────────────────────────────────────────────────────────
/**
 * 只覆盖 `-title / -subhead / -lead / -hint` 四个后缀，**故意不含 `-head` 与 `-label`**：
 * 本仓存在一批**合法**的带背景文字行 —— 左 dock 分区头 `.etd-sec-head`（AGENTS.md 有专条：黑底白字 + sticky）、
 * 浮层头 `.etd-lib-head`、rail 的 tooltip `.etd-rail-label`。把它们一律判违规，这条守卫会立刻被人习惯性忽略。
 * 而 `-caret`（用 border 画箭头的标准手法）也不该进这个集合。
 * 一刀切会误伤的规则越多，守卫越早死 —— 与 `check-css-ownership.mjs` 顶部写的是同一条道理。
 */
const DECOR = /^\.etd-[\w-]*-(title|subhead|lead|hint)$/
for (const r of allRules) {
  if (!DECOR.test(r.sel)) continue
  const bad = []
  const bg = /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(r.body)?.[1]?.trim()
  if (bg && !/^(transparent|none|inherit|initial|unset)$/.test(bg)) bad.push("background:" + bg)
  const bd = /(?:^|;)\s*border\s*:\s*([^;]+)/.exec(r.body)?.[1]?.trim()
  if (bd && !/^(0|none|0\s+none)$/.test(bd)) bad.push("border:" + bd)
  const br = /(?:^|;)\s*border-radius\s*:/.test(r.body)
  if (br) bad.push("border-radius")
  if (bad.length) {
    errors.push(
      `R2 装饰性文字行带了容器外观 ${r.file}:${r.line}  ${r.sel}{…}\n` +
        `     ${bad.join(" / ")}\n` +
        `     修法：这类东西是「文字 + 间距」，不是卡片。要么去掉外观声明，要么改类名去掉 -head/-title 等后缀（承认它是一张卡）。`,
    )
  }
}

// ── 输出 ──────────────────────────────────────────────────────────
if (errors.length) {
  console.error(`✗ 特异性守卫失败：${errors.length} 项\n`)
  for (const e of errors) console.error("  " + e + "\n")
  process.exit(1)
}
console.log(
  `✓ 特异性守卫通过：${allRules.length} 条规则，无「裸标签祖先规则压掉同前缀修饰类」，无「装饰性文字行带容器外观」`,
)
