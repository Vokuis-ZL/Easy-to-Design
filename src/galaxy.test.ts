import { describe, expect, it } from "vitest"
import {
  authorOf,
  buildGalaxyIndex,
  galaxyIndex,
  hasUsableStyle,
  inferAuthor,
  isStyleMissing,
  styleInfo,
  tagsFor,
} from "./lib/galaxy-index"
import { GALAXY } from "./galaxy"
import { galaxyCode } from "./inspire"

const item = (id: string, name: string, patch: Partial<Parameters<typeof tagsFor>[0]> = {}) => ({
  id,
  cat: "buttons",
  name,
  author: "",
  tags: "",
  tw: 0,
  ...patch,
})

describe("galaxy-index · 作者反推", () => {
  it("正样本：id 的 handle 段与 name 首段归一化后相等", () => {
    expect(inferAuthor("0x3ther_afraid-eagle-38", "0x3ther afraid-eagle-38")).toBe("0x3ther")
    expect(inferAuthor("0x_sarthak_hungry_penguin_30", "0x-Sarthak hungry-penguin-30")).toBe("0x_sarthak")
    expect(inferAuthor("omar_alghaish_grumpy_bobcat_32", "omar-alghaish grumpy-bobcat-32")).toBe("omar_alghaish")
  })

  it("负样本：模式不明确就保持空串，不瞎猜", () => {
    expect(inferAuthor("", "0x3ther afraid-eagle-38")).toBe("")
    expect(inferAuthor("0x3ther_afraid-eagle-38", "")).toBe("")
    expect(inferAuthor("anthropic", "Anthropic")).toBe("")
    expect(inferAuthor("glass_card", "Glass Card")).toBe("")
    expect(inferAuthor("mrhyddenn_fast_bear_60", "")).toBe("")
    expect(inferAuthor("somebody_else_fast_bear_60", "mrhyddenn fast-bear-60")).toBe("")
    // name 被截断：handle 少了一段，不认
    expect(inferAuthor("i_vickykrishna_bitter_ladybug_48", "i vickykrishna bitter-ladybug-48")).toBe("")
    expect(inferAuthor("bek_uz_time_old_dodo_74", "bek uz time old-dodo-74")).toBe("")
    // id 不以序号结尾，不认
    expect(inferAuthor("a_b_c_d", "Some Other Thing")).toBe("")
    expect(inferAuthor("bad handle_bad_x_y", "bad handle bad-x-y")).toBe("")
  })

  it("authorOf 优先用数据里的 author，反推只做兜底", () => {
    expect(authorOf(item("x", "alice thing-1", { author: "  alice  " }))).toBe("alice")
    expect(authorOf(item("0x3ther_afraid-eagle-38", "0x3ther afraid-eagle-38"))).toBe("0x3ther")
    expect(authorOf(item("a", "Glass Button"))).toBe("")
  })

  it("反推出的作者进标签与搜索", () => {
    const it = item("0x3ther_afraid-eagle-38", "0x3ther afraid-eagle-38")
    expect(tagsFor(it)).toContain("@0x3ther")
    const idx = buildGalaxyIndex([it, item("b", "bob card-2", { author: "bob" })])
    expect(idx.filter({ query: "0x3ther" }).map((x) => x.id)).toEqual(["0x3ther_afraid-eagle-38"])
    expect(idx.tagsOf("0x3ther_afraid-eagle-38")).toContain("@0x3ther")
  })
})

describe("galaxy-index · 样式可用性", () => {
  it("空 style 块与只有注释都算没有样式", () => {
    expect(styleInfo("<style></style><div class=\"flex\"></div>").styled).toBe(false)
    expect(styleInfo("<style>  /* c */ </style>").styled).toBe(false)
    expect(styleInfo("<div class=\"flex\">no style at all</div>")).toEqual({ blocks: 0, chars: 0, styled: false })
    expect(hasUsableStyle("<style>.a{color:red}</style>")).toBe(true)
    expect(styleInfo("")).toEqual({ blocks: 0, chars: 0, styled: false })
  })

  it("只有 tw=1 且无样式才判为僵尸", () => {
    const noStyle = "<style></style><div class=\"flex\"></div>"
    expect(isStyleMissing(item("a", "a-1", { tw: 1 }), noStyle)).toBe(true)
    expect(isStyleMissing(item("a", "a-1", { tw: 0 }), noStyle)).toBe(false)
    expect(isStyleMissing(item("a", "a-1", { tw: 1 }), "<style>.a{color:red}</style>")).toBe(false)
  })

  it("styledOnly 只保留有样式的条目", () => {
    const real = GALAXY.filter((g) => g.tw === 1)
    const zombies = real.filter((g) => isStyleMissing(g))
    expect(zombies.length).toBeGreaterThan(0)
    const idx = buildGalaxyIndex(GALAXY)
    expect(idx.filter({}).length).toBe(GALAXY.length)
    const styled = idx.filter({ styledOnly: true })
    expect(styled.length).toBe(GALAXY.length - zombies.length)
    for (const z of zombies) expect(styled.some((x) => x.id === z.id)).toBe(false)
  })

  it("styledOnly 不传时默认行为不变", () => {
    const idx = buildGalaxyIndex(GALAXY)
    expect(idx.filter({}).length).toBe(idx.filter({ styledOnly: false }).length)
    expect(idx.filter({ cat: "loaders" }).length).toBe(idx.filter({ cat: "loaders", styledOnly: false }).length)
    expect(idx.filter({ query: "loader" }).length).toBe(idx.filter({ query: "loader", styledOnly: false }).length)
  })

  it("isStyleMissing 默认自己取代码", () => {
    const twNoStyle = GALAXY.find((g) => isStyleMissing(g, galaxyCode(g.id)))!
    expect(isStyleMissing(twNoStyle)).toBe(true)
    expect(isStyleMissing(twNoStyle, galaxyCode(twNoStyle.id))).toBe(true)
  })
})

describe("galaxy-index · 3802 条全量", () => {
  it("作者反推 / 样式判定全量跑一遍不抛异常", () => {
    expect(GALAXY.length).toBe(3802)
    let withAuthor = 0
    for (const g of GALAXY) {
      const a = authorOf(g)
      if (a) withAuthor++
      expect(typeof tagsFor(g)).toBe("object")
    }
    expect(withAuthor).toBeGreaterThan(GALAXY.length - 10)
  })

  it("索引、默认筛选与 styledOnly 全量可用", () => {
    const idx = galaxyIndex(GALAXY)
    expect(idx.filter({}).length).toBe(3802)
    const styled = idx.filter({ styledOnly: true })
    expect(styled.length).toBeGreaterThan(3000)
    expect(styled.length).toBeLessThan(GALAXY.length)
  })
})