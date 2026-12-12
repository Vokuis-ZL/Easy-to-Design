/**
 * 变异测试：证明 `FxBits.test.tsx` / `fxbits.css.test.ts` 里的断言**能红**。
 *
 * ⚠️ 这个文件**不参与 `pnpm test`**（vitest 的 include 只扫 `src/**`）。
 *    它用 ESM（`.mjs`）而不是 `require`，否则 eslint 的
 *    `no-require-imports` 会报 error —— 本仓 lint 要求零 error 零 warning。
 *
 * 为什么需要它：AGENTS.md 反复强调「恒绿的断言等于没测」，而本仓的令牌层守卫
 * （`styles.test.ts` / `depth.test.ts` / `css-syntax.test.ts`）全都做过变异测试。
 * 新增的守卫不配变异测试就等于没验过 —— 下面每一条守的都是
 * 「看起来对、实际静默失效」的模式，而在 CI 里它们只会显示为绿色。
 *
 * 跑法：
 *   node scripts/fxbits-mutation.mjs
 *
 * 每个变异做四件事：改坏源码 → 跑那一个测试文件 → 断言**它真的红了** → 还原。
 * 任何一步不成立，脚本自己失败并报出来。
 */

import { readFileSync, writeFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const SPARK = join(ROOT, "src", "fxbits", "ClickSpark", "ClickSpark.tsx")
const CSS = join(ROOT, "src", "ui", "fxbits.css")
const SHELL = join(ROOT, "src", "ui", "shell.css")

/** [说明, 文件, 原文, 替换文, 该红掉的测试文件] */
const MUTATIONS = [
  [
    "去掉 data-motion=reduced 短路：设置面板里关了动效的用户仍然看火花",
    SPARK,
    'typeof document !== "undefined" && document.documentElement?.getAttribute("data-motion") === "reduced"',
    "false",
    "src/components/FxBits.test.tsx",
  ],
  [
    "去掉 prefers-reduced-motion 短路：系统级减弱动效失效",
    SPARK,
    'return window.matchMedia("(prefers-reduced-motion: reduce)").matches === true',
    "return false",
    "src/components/FxBits.test.tsx",
  ],
  [
    "恢复上游的永久 rAF 空转（画完也继续排帧 = 每秒 60 次无谓绘制提交）",
    SPARK,
    "if (alive.length) frameRef.current = requestAnimationFrame((ts) => tickRef.current?.(ts))",
    "frameRef.current = requestAnimationFrame((ts) => tickRef.current?.(ts))",
    "src/components/FxBits.test.tsx",
  ],
  [
    "扫光扫过去 650ms（上游 transitionDuration，越过 R5.4 的 320ms 上限）",
    CSS,
    "--fxb-glare-dur: var(--m-leave);",
    "--fxb-glare-dur: 650ms;",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "扫光改成动 left（逐帧 layout，R5.2）",
    CSS,
    "transition: background-position var(--fxb-glare-dur) var(--ease);",
    "transition: left var(--fxb-glare-dur) var(--ease);",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "扫光过渡改用 --ease-spring（过冲曲线用在 paint 上，R5.1）",
    CSS,
    "transition: background-position var(--fxb-glare-dur) var(--ease);",
    "transition: background-position var(--fxb-glare-dur) var(--ease-spring);",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "减弱动效不再把扫光钉回画面内（信号变成凭空消失）",
    CSS,
    'html[data-motion="reduced"] .etd-fxb-glare:hover::before,\nhtml[data-motion="reduced"] .etd-fxb-glare:focus-within::before {\n  background-position: 0 0;\n}',
    'html[data-motion="reduced"] .etd-fxb-glare:hover::before,\nhtml[data-motion="reduced"] .etd-fxb-glare:focus-within::before {\n  background-position: 100% 100%;\n}',
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "深色外壳沿用浅色的扫光色：深色下完全看不见",
    CSS,
    "--fxb-glare-c: rgba(255, 255, 255, 0.13);",
    "--fxb-glare-c: rgba(17, 17, 20, 0.09);",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "恢复 blanket 通配（R5.3 点名禁止的反模式）",
    CSS,
    ".etd-fxb-glare::before {",
    "* { animation: none; }\n.etd-fxb-glare::before {",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "will-change 留在静止态（R7）",
    CSS,
    ".etd-fxb-spark {\n  position: absolute;",
    ".etd-fxb-spark {\n  will-change: transform;\n  position: absolute;",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "覆盖层吃指针事件（盖住按钮本体）",
    CSS,
    "  border-radius: inherit;\n  pointer-events: none;\n}",
    "  border-radius: inherit;\n}",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "覆盖层不绝对定位：宿主 relative 契约失效，火花画到按钮外面",
    CSS,
    ".etd-fxb-spark {\n  position: absolute;",
    ".etd-fxb-spark {\n  position: relative;",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "扫光自己给表面加背景（越过 R2.2 的三级表面纪律）",
    CSS,
    "background: transparent;",
    "background: #111;",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "圆角回到上游的 10px（既不是控制族 8px 也不是表面族 20–36px）",
    CSS,
    "--fxb-glare-r: var(--r-lg);",
    "--fxb-glare-r: 10px;",
    "src/ui/fxbits.css.test.ts",
  ],
  [
    "宿主 relative 契约被删：火花画到按钮外面去",
    SHELL,
    ".etd-btn,.etd-iconbtn{position:relative}",
    ".etd-btn,.etd-iconbtn{}",
    "src/ui/fxbits.css.test.ts",
  ],
]

let failed = 0
for (const [label, file, from, to, testFile] of MUTATIONS) {
  const src = readFileSync(file, "utf8")
  if (!src.includes(from)) {
    console.error(`MUTATION ANCHOR MISSING: ${label} -- the guard drifted, fix this script first`)
    failed++
    continue
  }
  writeFileSync(file, src.replace(from, to), "utf8")
  let red = false
  try {
    execFileSync("npx", ["vitest", "run", testFile], { cwd: ROOT, stdio: "pipe" })
  } catch {
    red = true // 非零退出 = 测试红了
  }
  writeFileSync(file, src, "utf8") // 还原
  if (!red) {
    console.error(`MUTATION DID NOT FAIL: ${label} -- that assertion is vacuously green`)
    failed++
  } else {
    console.log(`ok  ${label}  ->  ${testFile} went red`)
  }
}

if (failed) {
  console.error(`\n${failed}/${MUTATIONS.length} mutations failed to prove their assertion`)
  process.exit(1)
}
console.log(`\nall ${MUTATIONS.length} mutations turned their test red -- the assertions are not vacuous`)
