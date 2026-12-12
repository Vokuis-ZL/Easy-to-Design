#!/usr/bin/env node
/**
 * reduced-motion 降级守卫：启动动画的「笔迹」不得被降级。
 *
 * 为什么需要它：一条真实事故 ——
 *
 *   启动层写 hello 是「一支笔在写」，退场是**同一支笔离纸**（沿原路倒着退回，
 *   字被「吸回」笔尖）。曾经给退场写了 reduced-motion 降级：
 *
 *     @media (prefers-reduced-motion:reduce){
 *       .etd-startup[data-hello-phase="erase"] .etd-hello-stroke{
 *         animation:etd-hello-fade var(--hl-xdur,200ms) linear both;   ← 坑在这
 *         animation-delay:0ms;
 *       }
 *       .etd-startup[data-hello-phase="erase"] .etd-hello-shape{ … }
 *     }
 *
 *   两个问题：
 *   1. `--hl-xdur` 是**逐笔**的（退场时长 ∝ 笔迹长度），最短那笔只有 **9ms**
 *      → 淡出快到看不见 = 「hello 直接消失」，「倒着走、吸回笔尖」根本没发生；
 *   2. 淡出把语义抹掉了 —— 退场要传达的就是「笔退回去了」。
 *
 *   而且这台机器 Windows 动画效果是关的（SPI_GETCLIENTAREAANIMATION=0），
 *   Chromium 恒定命中 `prefers-reduced-motion: reduce` → **所有用户都看不到退场**。
 *
 * 规则（R1）：任何 reduced-motion 降级块（`@media (prefers-reduced-motion…)`
 * 或 `html[data-motion="reduced"]` 选择器）都不得针对启动层的笔迹
 * （`.etd-hello-stroke` / `.etd-hello-shape` / `etd-hello-*`）。
 * 书写同理：它替代了进度条，是这块屏的全部内容，砍掉只剩两秒空白。
 *
 * 规则（R2）：`etd-hello-fade` 关键帧不得复活（它是那次事故的载体）。
 *
 * 真要降级，只能降成**看得见的**慢速版本（例如整体 550ms 的匀速收回），
 * 不能降成 9ms 的淡出 —— 这条由本守卫兜住。
 *
 * 用法：`node scripts/check-css-reduced-motion.mjs`（已挂进 `pnpm verify`）
 */
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..")
const CSS_DIRS = ["src/ui", "src"]

function cssFiles() {
  const out = []
  for (const dir of CSS_DIRS) {
    const abs = join(ROOT, dir)
    let entries = []
    try {
      entries = readdirSync(abs)
    } catch {
      continue
    }
    for (const name of entries) {
      if (!name.endsWith(".css")) continue
      const p = join(abs, name)
      if (!statSync(p).isFile()) continue
      out.push(p)
    }
  }
  return out
}

/** 取出「降级块」的文本：@media(prefers-reduced-motion…) {…} 与 html[data-motion="reduced"] 选择器所在的规则 */
function reducedBlocks(css) {
  const blocks = []
  // 1) @media (prefers-reduced-motion: reduce) { ... }
  const mediaRe = /@media\s*\(\s*prefers-reduced-motion\s*:[^)]*\)\s*\{/g
  let m
  while ((m = mediaRe.exec(css))) {
    let depth = 1
    let i = m.index + m[0].length
    const start = i
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth++
      else if (css[i] === "}") depth--
      i++
    }
    blocks.push({ text: css.slice(start, i - 1), line: css.slice(0, m.index).split("\n").length })
  }
  // 2) html[data-motion="reduced"] 选中的规则（逐条）
  const attrRe = /html\[data-motion="reduced"\][^{]*\{([^}]*)\}/g
  while ((m = attrRe.exec(css))) {
    blocks.push({ text: m[0], line: css.slice(0, m.index).split("\n").length })
  }
  return blocks
}

const FORBIDDEN = [/\.etd-hello-stroke/, /\.etd-hello-shape/, /etd-hello-(grow|ungrow|fade)/]

let errors = 0
for (const file of cssFiles()) {
  const css = readFileSync(file, "utf8")
  const rel = file.slice(ROOT.length + 1).replace(/\\/g, "/")
  for (const b of reducedBlocks(css)) {
    for (const re of FORBIDDEN) {
      if (re.test(b.text)) {
        errors++
        console.error(
          `✗ ${rel}:${b.line}  reduced-motion 降级块里出现了启动层笔迹（${re.source}）\n` +
            `  启动层的书写与退场是「一支笔」的两个动作，不能被降级 ——\n` +
            `  曾经把退场降级成淡出（还取了逐笔的 --hl-xdur，最短 9ms），\n` +
            `  结果是「hello 直接消失」，倒着走 / 吸回笔尖完全看不到。`,
        )
      }
    }
  }
  // R2：etd-hello-fade 不得复活
  if (/@keyframes\s+etd-hello-fade/.test(css)) {
    errors++
    console.error(`✗ ${rel}  etd-hello-fade 关键帧复活了 —— 那次事故的载体，删掉`)
  }
}

if (errors) {
  console.error(`\nreduced-motion 守卫：${errors} 处问题`)
  process.exit(1)
}
console.log("reduced-motion 守卫：启动层笔迹未被降级 ✓")
