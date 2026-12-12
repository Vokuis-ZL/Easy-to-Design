// 样式入口守卫：**每个 CSS 文件都必须被人 import。**
//
// ## 为什么需要它
//
// 2026-10-18：新增的 `src/ui/launcher.css`（启动器）与 `src/ui/ai.css`（AI 面板）
// 写完了、也登记进了另外四个守卫，但没有 import —— 界面因此**完全没有任何样式**：
// 左 rail 塌成顶部一排按钮，工程卡片塌成项目符号列表，窗口控件跑到左上角压住 rail。
//
// ## 为什么另外四个守卫没抓到
//
// `check-css-vars` / `check-css-ownership` / `check-css-specificity` / `depth.test.ts`
// 都是**读 CSS 源码**的。它们读得越认真，越不会发现「这个文件根本没进包」——
// 一份完美的样式表和一个从未被加载的样式表，对它们是同一个字节序列。
//
// ## 判定
//
// 递归扫 `src/**/*.ts{,x}`，看有没有 `import "…/<name>.css"`。用**基名**匹配：
// 相对路径写法五花八门（`./styles.css` / `../ui/ai.css` / `@/styles/detail.css`），
// 拼绝对路径反而会漏。而 CSS 基名在仓库里是唯一的 —— `check-css-imported` 自己
// 会在有重名时报错，所以这里的不唯一风险是被守住的，不是漏掉的。

import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"

const ROOT = process.cwd()
const errors = []

/** 受管的样式目录（相对仓库根）。新增样式文件放这里才会被本守卫看到。 */
const STYLE_DIRS = ["src/ui", "src/inspiration/styles"]
const SCAN_DIRS = ["src"]
const EXT = /\.(ts|tsx)$/

function walk(dir, onFile) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "target") continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, onFile)
    else onFile(p)
  }
}

/** 收集全部 CSS 文件（受管目录内）。 */
const cssFiles = []
for (const d of STYLE_DIRS) {
  const abs = join(ROOT, d)
  try {
    statSync(abs)
  } catch {
    errors.push(`样式目录不存在：${d}（守卫清单与仓库不同步）`)
    continue
  }
  walk(abs, (f) => {
    if (f.endsWith(".css")) cssFiles.push(f)
  })
}

/** 收集全部 TS/TSX 源文件。 */
const sources = []
for (const d of SCAN_DIRS) walk(join(ROOT, d), (f) => {
  if (EXT.test(f)) sources.push(f)
})

/** 基名唯一性：同名会让下面的基名匹配变得不可靠，所以它是硬错误。 */
const byBase = new Map()
for (const f of cssFiles) {
  const b = f.split(sep).pop()
  byBase.set(b, (byBase.get(b) ?? 0) + 1)
}
for (const [b, n] of byBase) {
  if (n > 1) errors.push(`样式基名重复：${b}（${n} 处）—— 基名匹配会误判，先改名`)
}

const imported = new Set()
const IMPORT_RE = /(?:^|[\s;{(])import\s+["'][^"']*\/([^/"']+\.css)["']/g
for (const f of sources) {
  const src = readFileSync(f, "utf8")
  for (const m of src.matchAll(IMPORT_RE)) imported.add(m[1])
}

for (const f of cssFiles) {
  const b = f.split(sep).pop()
  if (!imported.has(b)) errors.push(`样式没人 import：${relative(ROOT, f)}`)
}

if (errors.length) {
  for (const e of errors) console.error("  " + e)
  console.error(`\nCSS 入口守卫失败：${errors.length} 条。样式文件不被 import = 界面完全没有样式`)
  process.exit(1)
}
console.log(`CSS 入口守卫通过：${cssFiles.length} 个样式文件全部有人 import`)