import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs has no ambient types in this repo
import { readFileSync, existsSync, statSync } from "node:fs"
// @ts-expect-error node:path has no ambient types in this repo
import { resolve } from "node:path"

import { FONTS, DEFAULT_FONT_ID, fontStack, isKnownFont } from "./fonts"
import { bundleOf, docToIr } from "./ir"
import { toDtcg } from "./tokens"
import { doc } from "../test/factory"

// Narrow ambient declaration, same as `styles.test.ts`: this repo deliberately has no
// `@types/node` (see AGENTS.md — installing it would make `node:fs` type-check in tests,
// which the existing suites depend on *not* happening).
declare const process: { cwd: () => string }

const root = process.cwd()

describe("字体注册表", () => {
  /**
   * `styles.css` 里的 `@font-face` 与 `FONTS` 是**两份**清单 —— CSS 没法从 TS 生成。
   * 两份一旦漂移，症状是「下拉里能选，界面上不换字体」：没有报错，字形静默回退。
   * 所以这里对着源码数。
   */
  it("每个 vendor 字体都有一条 @font-face，且文件真的存在", () => {
    const css = readFileSync(resolve(root, "src", "styles.css"), "utf8")
    // Pair each URL-referenced @font-face with the family it declares, so a renamed
    // family and a renamed file can't drift apart silently.
    const pairs = [...css.matchAll(/@font-face\{font-family:"([^"]+)";src:url\("\/fonts\/([^"]+)"\)/g)].map(
      (m) => [m[1], m[2]] as const,
    )
    expect(pairs.length, "按 URL 引用的 @font-face 数量").toBeGreaterThan(0)
    for (const f of FONTS) {
      const file = f.id + ".woff2"
      if (!existsSync(resolve(root, "public", "fonts", file))) continue
      const hit = pairs.find(([, src]) => src === file)
      expect(hit, `${file} 有字体文件却没有 @font-face`).toBeTruthy()
      // The declared family must be the one the registry's stack actually asks for,
      // otherwise the dropdown renders in the fallback and looks broken.
      // The declared family must be the one the registry's stack actually asks for.
      // Parse it properly: stacks look like `'Plus Jakarta Sans','PingFang SC',…`, so a
      // naive split on `'` yields an empty first field.
      const wanted = (f.web.match(/^\s*'?([^',]+)'?/) || [])[1]
      expect(hit?.[0], `${file} 的 font-family 与注册表不一致`).toBe(wanted)
    }
  })

  it("按 URL 引用的 @font-face 数量 = public/fonts 里的文件数量", () => {
    const css = readFileSync(resolve(root, "src", "styles.css"), "utf8")
    // Match only the URL-referenced ones. The inline InterVar rule is written with a
    // space (`@font-face {`) and references a node_modules path, so it is excluded by
    // construction — counting "all @font-face" would couple this test to that formatting.
    const urlRefs = [...css.matchAll(/@font-face\{[^}]*url\("\/fonts\/([^"]+)"\)/g)].map((m) => m[1])
    for (const u of urlRefs) {
      const p = resolve(root, "public", "fonts", u)
      expect(existsSync(p), `缺少字体文件 ${u}`).toBe(true)
      // `existsSync` alone is not enough: a zero-byte woff2 exists, and the browser
      // rejects it at parse time with nothing in the console that names the font — the
      // picker then renders in the fallback and looks like the feature is broken.
      // Caught by mutation test (emptying oxanium.woff2 used to pass).
      expect(statSync(p).size, `${u} 是空文件，浏览器会静默丢弃`).toBeGreaterThan(1024)
    }
    const onDisk = FONTS.filter((f) => existsSync(resolve(root, "public", "fonts", f.id + ".woff2")))
    expect(urlRefs.length, "磁盘上的字体与 @font-face 声明数量不一致").toBe(onDisk.length)
  })

  it("id 唯一，且默认 id 在表内", () => {
    const ids = FONTS.map((f) => f.id)
    expect(new Set(ids).size, "字体 id 重复").toBe(ids.length)
    expect(isKnownFont(DEFAULT_FONT_ID)).toBe(true)
  })

  /**
   * 未知 id 必须回落到 Roboto，不能回落到 `undefined`。
   * `M3Theme.font` 与 `CanvasComp.font` 都是普通 `string`（不变量：可扩展字段），
   * 所以手改过的存档、未来版本的文档都会带未知值 —— 那时静默套用外壳 UI 字体
   * 会让整个设计稿塌掉，而回落到 Roboto 只是「字体没换」。
   */
  it("未知/空 id 回落到 Roboto 而不是 undefined", () => {
    const fallback = fontStack(DEFAULT_FONT_ID)
    expect(fontStack(undefined)).toBe(fallback)
    expect(fontStack("")).toBe(fallback)
    expect(fontStack("no-such-font-xyz")).toBe(fallback)
  })

  it("每个字体栈都以一个通用族结尾（缺 CJK 回退时中文会掉回浏览器默认）", () => {
    for (const f of FONTS) {
      expect(f.web, `${f.name} 栈没有通用回退`).toMatch(/(sans-serif|serif|monospace)\s*$/)
    }
  })
})

describe("字体不进导出产物", () => {
  /**
   * 这是整个设计里最容易被悄悄破坏的一条：导出的是**源码**，不会把
   * `public/fonts/*.woff2` 一起带走。产物里出现 `Outfit` 这样的名字，
   * 用户拿到手会看到一段"没生效"的字体 —— 比不写更糟，因为看不出是导出错了。
   * 所以锁死：任何 vendor 字体名都不得出现在导出文本里。
   */
  const VENDOR_NAMES = FONTS.filter((f) => f.id !== DEFAULT_FONT_ID).map((f) => f.name)

  it("DTCG 令牌产物里不含任何 vendor 字体名", () => {
    const dtcg = toDtcg(bundleOf(docToIr(doc(), { title: "t", platform: "web" })))
    for (const name of VENDOR_NAMES) {
      expect(dtcg.includes(name), `导出产物泄漏了字体名 ${name}`).toBe(false)
    }
  })

  it("选了 vendor 字体后，导出结果与不选时逐字节相同", () => {
    const base = doc()
    const plain = toDtcg(bundleOf(docToIr(base, { title: "t", platform: "android" })))
    const withFont = toDtcg(
      bundleOf(docToIr({ ...base, m3: { ...base.m3, font: "outfit" } }, { title: "t", platform: "android" })),
    )
    expect(withFont, "选了 webfont 后导出结果变了 —— 那说明有东西把它写进去了").toBe(plain)
  })
})
