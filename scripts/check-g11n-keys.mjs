#!/usr/bin/env node
/**
 * 守卫：`t()` 调用点用到的**字面量键**必须存在于词典里。
 *
 * 为什么需要它（这是本项目守卫体系的一个真实缺口）：
 *
 *   1. `src/lib/g11n.ts` 的回落链是「目标语言 → 中文 → **key 本身**」。
 *      键写错时不会抛错、不会警告，界面直接印出那串键名。
 *   2. `src/lib/g11n.test.ts` 的 parity 测试只校验**四语词典之间**的键集合一致 ——
 *      四语都缺同一个键时，它照样全绿。
 *   3. 组件测试里的桩 `t` 故意「直接回键名」（见 `SettingsSections.test.tsx:23` 的说明），
 *      于是「缺键」与「有键」在测试里长得一模一样。
 *
 * 实际漏网案例：`SettingsPanel.tsx` 写了 `t("set.resetAllBtn")`，
 * 真键是 `set.data.resetAllBtn` —— 设置浮层头部就这样印了两个版本的关键字，
 * 所有测试全绿。
 *
 * 用法：`node scripts/check-g11n-keys.mjs`（已挂进 `pnpm verify`）
 * 退出码 1 = 有键缺失。
 */
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..")
const REFERENCE_LOCALE = "zh" // 与 src/lib/g11n.ts 的 DEFAULT_LOCALE 同源

/** 词典里被**拼出来**的键族（前缀 + 运行时变量），不能按字面量判缺失。
 *  只允许在这里登记，不要为了让脚本变绿而随手加。 */
const DYNAMIC_PREFIXES = ["sample.", "skin.", "device.", "part.", "tpl.", "status.", "set.", "shortcut.", "command.", "toolbar.", "inspector.", "export.", "library.", "theme.", "app.", "palette.", "variant.", "lint."]
/** 整文件豁免：这些文件本身就是在**定义/消费**键清单 */
const SKIP_FILES = ["locales", "check-g11n-keys.mjs", ".test.", ".spec."]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (name === "node_modules" || name === "coverage" || name === "dist") continue
      walk(p, out)
    } else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}

/** 从词典文件里抠出所有键：形如 `"a.b": "文案",` */
function dictKeys(file) {
  const src = readFileSync(file, "utf8")
  const keys = new Set()
  for (const m of src.matchAll(/^\s*"([^"]+)"\s*:/gm)) keys.add(m[1])
  return keys
}

const dict = dictKeys(join(ROOT, "src", "locales", `${REFERENCE_LOCALE}.ts`))
if (dict.size === 0) {
  console.error(`✗ 没能从 src/locales/${REFERENCE_LOCALE}.ts 解析出任何键 —— 词典格式可能变了`)
  process.exit(1)
}

const isSkipped = (p) => SKIP_FILES.some((s) => p.includes(s))
const missing = []
/** 拼接键族：前缀整个都没进词典（比缺一个更严重 —— 界面会整片印出 `ai2.step.vendor`） */
const deadFamilies = []
let checked = 0
let families = 0
/** 已经确认在词典里有键的前缀。跨文件复用：同一个前缀在多处拼接只查一次。 */
const prefixSeen = new Set()

for (const abs of walk(join(ROOT, "src"))) {
  const rel = relative(ROOT, abs).split(sep).join("/")
  if (isSkipped(rel)) continue
  const src = readFileSync(abs, "utf8")
  const lines = src.split("\n")
  lines.forEach((line, i) => {
    // t("a.b") / t('a.b')，且后面**不是** `+`（那是 `t("sample." + kind)` 这种拼接，跳过）
    for (const m of line.matchAll(/(?<![\w$])t\(\s*["']([^"']+)["']\s*\)(?!\s*\+)/g)) {
      const key = m[1]
      checked++
      if (dict.has(key)) continue
      // 拼接场景里 `t("prefix" + x)` 已经被上面的负向环视排掉了一部分；
      // 这里再兜一层：键本身就是某个动态族的裸前缀
      if (DYNAMIC_PREFIXES.some((p) => key === p || key.endsWith("."))) continue
      missing.push({ rel, line: i + 1, key })
    }

    /**
     * 第二遍：**拼接键族**。
     *
     * 2026-10-18 漏网案例：`ConfigCard.tsx` 写 `t("ai2.step." + s)`，
     * 而 `ai2.step.vendor/base/key/model` 四个键**一个都不在词典里**。
     * 上面那一遍按设计跳过了所有 `+` 拼接点，于是配置卡上明明白白印着
     * 「1 ai2.step.vendor 2 ai2.step.base」，而守卫与四语 parity 测试全绿。
     *
     * 拼出来的具体键运行时才知道，但**前缀是字面量**，所以能查：
     * 词典里至少要有一个 `<前缀>.<某段>`。它挡不住「族里少一个」，
     * 那是组件测试该管的（见 AiStudio2.test.tsx 的「不出现裸键」那条）。
     */
    for (const m of line.matchAll(/(?<![\w$])t\(\s*["']([a-z][a-zA-Z0-9]*(?:\.[a-z][a-zA-Z0-9]*)*)\.[^"']*["']\s*\+/g)) {
      const prefix = m[1] + "."
      families++
      for (const k of dict) {
        if (k.startsWith(prefix)) {
          prefixSeen.add(prefix)
          break
        }
      }
      if (!prefixSeen.has(prefix)) deadFamilies.push({ rel, line: i + 1, prefix })
    }
  })
}

if (missing.length) {
  console.error(`✗ g11n 键守卫：${missing.length} 处 t() 用到了词典里不存在的键\n`)
  for (const m of missing) console.error(`  ${m.rel}:${m.line}  t("${m.key}")`)
  console.error(`\n词典参考：src/locales/${REFERENCE_LOCALE}.ts（共 ${dict.size} 键）`)
  console.error("修法：改成正确的键；确实是拼接键，就往本脚本的 DYNAMIC_PREFIXES 里登记前缀。")
  process.exit(1)
}

if (deadFamilies.length) {
  const uniq = [...new Map(deadFamilies.map((d) => [d.rel + d.line + d.prefix, d])).values()]
  console.error(`✗ g11n 拼接键守卫：${uniq.length} 个拼接前缀在词典里一个键都没有\n`)
  for (const d of uniq) console.error(`  ${d.rel}:${d.line}  t("${d.prefix}" + …)`)
  console.error(`\n这类键拼出来后会直接把键名印在界面上（例如「1 ai2.step.vendor」）。`)
  console.error("修法：给这个前缀补上整套键（四个语言都要补，parity 测试会查）。")
  process.exit(1)
}

console.log(`✓ g11n 键守卫：${checked} 处字面量 t() 全部命中；${families} 处拼接前缀全部有键（共 ${dict.size} 键）`)
