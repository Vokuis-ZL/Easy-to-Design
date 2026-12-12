/**
 * Minimal ambient declaration for the one Node builtin `vite.config.ts` uses.
 *
 * Why not just install `@types/node`? Because this repo deliberately does not have it.
 * AGENTS.md pins that as a testing rule: with `@types/node` present, `node:fs` and
 * `process` type-check inside test files, and the existing suites depend on *not*
 * having them (jsdom tests must not reach for the real filesystem, and several guards
 * read `process.cwd()` through vite's own types). Adding it silently reopens that door.
 *
 * So we declare exactly the single symbol we need. If a second Node builtin is ever
 * required, that is the moment to reconsider the trade-off rather than a routine edit.
 */
declare module "node:url" {
  export function fileURLToPath(url: string | URL): string
  export function pathToFileURL(path: string): URL
  export { URL }
}

// 别再往这里加 `node:fs` / `node:path` / `process` 的窄声明：加上后 14 个测试文件的
// `@ts-expect-error` 会全部变「未使用」，`tsc` 立刻红 —— jsdom 测试也会开始真的碰磁盘。
// 「每个 CSS 都得有人 import」那条守卫走 `scripts/check-css-imported.mjs`（纯 Node 脚本）。
// 真要在测试里读文件时，先问「这条断言能不能不碰文件系统」。