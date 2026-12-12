/**
 * 滚动容器与固定高容器「把内容切掉」的守卫。
 *
 * ## 这两条为什么需要机器守
 *
 * 都是**纯 CSS**，jsdom 读不到外部样式表，所以组件测试一律看不见
 * （AGENTS.md「组件改动的测试边界」）。而这两处坏掉时的观感都是
 * **「文字被容器遮挡」** —— 用户看到的是界面坏了，不是某条规则写错了。
 *
 * ① 属性栏 `padding-bottom:0`
 *    面板是唯一滚动容器（实测：可视 751 / 内容 1046，溢出 295px）。
 *    滚到底时最后一个分区被下沿**齐刷刷切掉半行**。
 *    左侧栏 `.etd-sheet` 一直有 `padding-bottom:var(--pad-sec)`，两边不一致。
 *
 * ② 抽屉头部 `flex-wrap:wrap` + `height:56px` + `overflow:visible`
 *    三者同时成立是必炸组合：允许换行、却把高度钉死、又不裁剪。
 *    窗口不够宽时「共 3842 项」与「关闭」被挤到**第二行**，
 *    那行落在 y=86~118 而头部下沿只有 92 —— **探出头部 26px**，
 *    正好压在下面分类栏的「全部」上。
 *
 *  读法：剥注释 → 扫规则块 → 在块里找声明。规则合法跨行，逐行判必误报。
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

declare const process: { cwd: () => string }

const FILES = [
  "styles.css",
  "ui/shell.css",
  "ui/canvas.css",
  "ui/inspector.css",
  "ui/library.css",
  "ui/floats.css",
]

/**  必须先剥注释：本文件与被改的 CSS 都引用了被禁写法本身。
 *  用空格替换以**保行数**，否则报错行号会整体偏移。 */
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))

interface Rule {
  file: string
  line: number
  sel: string
  body: string
}

function rulesOf(file: string): Rule[] {
  const src = strip(readFileSync(resolve(process.cwd(), "src", file), "utf8"))
  const out: Rule[] = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    const sel = m[1].trim()
    if (!sel || sel.startsWith("@")) continue
    out.push({ file, line: src.slice(0, m.index).split("\n").length, sel, body: m[2] })
  }
  return out
}

const ALL: Rule[] = FILES.flatMap(rulesOf)

/** 某个选择器**最后一个复合成分**是不是这个类（只看它自身，不管后代规则） */
function targetsSelf(rule: Rule, cls: string): boolean {
  const bare = cls.replace(/^\./, "")
  return rule.sel
    .split(",")
    .some((part) => {
      const last = part.trim().split(/\s+|>/).pop() ?? ""
      return new RegExp("\\." + bare + "(?![\\w-])").test(last)
    })
}

const decl = (body: string, prop: string): string | null => {
  const m = body.match(new RegExp("(?:^|;)\\s*" + prop + "\\s*:\\s*([^;]+)"))
  return m ? m[1].trim() : null
}

describe("属性栏 · 滚动区必须留底部余量", () => {
  it("★ `.etd-right .etd-panel` 的 padding-bottom 不是 0", () => {
    const rules = ALL.filter((r) => targetsSelf(r, ".etd-panel") && r.sel.includes(".etd-right"))
    expect(rules.length, "没找到 .etd-right .etd-panel 规则，类名或选择器变了").toBeGreaterThan(0)
    const bad = rules.filter((r) => {
      const pb = decl(r.body, "padding-bottom")
      return pb !== null && /^(0px?|0)$/.test(pb)
    })
    expect(
      bad.map((r) => `${r.file}:${r.line}  ${r.sel}  padding-bottom:${decl(r.body, "padding-bottom")}`),
      "面板是唯一滚动容器，padding-bottom:0 会让最后一行被下沿切掉半行（实测溢出 295px）。",
    ).toEqual([])
  })

  it("面板是通高的（有 flex + min-height），否则底下留空场", () => {
    const r = ALL.find((x) => targetsSelf(x, ".etd-panel") && x.sel.includes(".etd-right"))
    expect(r, "没找到属性栏面板规则").toBeTruthy()
    expect(decl(r!.body, "flex"), "面板必须 flex:1 1 auto 才通高").toContain("1 1 auto")
    expect(decl(r!.body, "min-height"), "flex 必须配 min-height:0").toContain("0")
  })
})

describe("灵感库 · 固定高的头部不许换行", () => {
  it("★ `.etd-lib-head` 不是 `flex-wrap:wrap`", () => {
    const rules = ALL.filter((r) => targetsSelf(r, ".etd-lib-head"))
    expect(rules.length, "没找到 .etd-lib-head 规则").toBeGreaterThan(0)
    const bad = rules.filter((r) => decl(r.body, "flex-wrap") === "wrap")
    expect(
      bad.map((r) => `${r.file}:${r.line}  ${r.sel}`),
      "头部 height 是钉死的，wrap + overflow:visible 会让换行的第二行探出头部落下来压住分类栏。",
    ).toEqual([])
  })

  it("固定高度的头部必须裁剪溢出（双保险）", () => {
    const r = ALL.find((x) => targetsSelf(x, ".etd-lib-head"))
    const h = decl(r!.body, "height")
    if (!h) return // 没钉高度就不需要这条
    expect(decl(r!.body, "overflow"), "钉死高度就必须裁剪溢出").toContain("hidden")
  })

  it("tab 条自己吸收宽度差（min-width:0 + 横向滚动 + 渐隐提示）", () => {
    //  不能用 `ALL.find(...)` 取第一条：`.etd-lib-tabs` 有多条规则
    //   （library.css 那条只管 position/gap，floats.css 这条才管收缩与滚动），
    //   `find` 会撞上前者、读出 null 并误报「缺规则」—— 这个坑踩过一次。
    //   按内容挑：**声明了 `min-width` 的那条**才是收缩那条。
    const r = ALL.find(
      (x) => targetsSelf(x, ".etd-lib-tabs") && x.sel.includes("lib-head") && decl(x.body, "min-width") !== null,
    )
    expect(r, "没找到头部 tab 条的收缩规则 —— 宽度差就没人吸收，横向滚动会回来").toBeTruthy()
    expect(decl(r!.body, "min-width"), "缺 min-width:0 收缩链会断在它身上").toContain("0")
    expect(decl(r!.body, "overflow-x"), "必须横向滚动").toContain("auto")
    expect(decl(r!.body, "flex-wrap")).toBe("nowrap")
    // 它必须是 flex:1 1 auto —— 才会去抢头部剩余宽度，
    //   而不是按内容宽度占位（那正是「tab 排不下要滑动」的成因）。
    expect(decl(r!.body, "flex"), "tab 条要抢剩余宽度").toContain("1 1 auto")
    expect(
      decl(r!.body, "mask-image") ?? decl(r!.body, "-webkit-mask-image"),
      "滚动条被隐藏了，切口必须用渐隐提示能滑",
    ).toContain("gradient")
  })

  it("★ 头部里不许再有「计数」与 brand 副标题两处占位", () => {
    // 这两块已被用户要求删除：正是它们挤掉了 tab 条的宽度
    // （实测 brand 235 + 计数 72 + 间距 → tab 条只剩 458，而它需要 510）。
    // 加回来就等于把横向滚动加回来 —— 而滚动条是被隐藏的（见 floats.css 的 mask），
    // 界面上看不出「还能往右滑」，表现为「tab 有滑动，无法一次全部显示」。
    const src = strip(readFileSync(resolve(process.cwd(), "src", "components", "Library.tsx"), "utf8"))
    const at = src.indexOf('className="brand"')
    const head = at >= 0 ? src.slice(at, at + 600) : ""
    expect(head, "brand 里的 stats 副标题不该回来").not.toContain("library.stats")
    expect(src, "「共 N 项」计数不该回来").not.toContain("etd-lib-count")
    expect(src, "displayCount 只服务于那个计数，删元素时必须连声明一起删").not.toContain("displayCount")
  })
})