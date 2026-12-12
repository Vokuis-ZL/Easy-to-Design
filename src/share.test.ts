import { beforeEach, describe, expect, it } from "vitest"
import { applyShareHash, makeShareLink, readShareHash } from "./share"
import { doc, page, comp } from "./test/factory"
import { BEFORE_KEY } from "./store/persist"

const b64url = (s: string) => {
  const bytes = new TextEncoder().encode(s)
  let bin = ""
  bytes.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

const sample = () =>
  doc({
    pages: [page({ id: "page1", name: "首页", comps: [comp("button", { text: "开始" })] })],
    activePage: "page1",
  })

beforeEach(() => {
  window.history.replaceState(null, "", "/")
})

describe("readShareHash", () => {
  it("无 hash 时返回空串", () => {
    expect(readShareHash()).toBe("")
  })
  it("识别 #docz=", () => {
    window.history.replaceState(null, "", "/#docz=ABC")
    expect(readShareHash()).toBe("ABC")
  })
  it("识别 #doc= 并加上未压缩标记 u", () => {
    window.history.replaceState(null, "", "/#doc=XYZ")
    expect(readShareHash()).toBe("uXYZ")
  })
})

describe("makeShareLink", () => {
  it("产出带 #docz= 的同源链接", async () => {
    const link = await makeShareLink(sample())
    expect(link.startsWith(window.location.origin + window.location.pathname)).toBe(true)
    expect(link).toContain("#docz=")
  })

  it("链接中不包含选中态（selected 被清空）", async () => {
    const link = await makeShareLink(doc({ selected: "c1" }))
    expect(link).not.toContain("c1")
  })
})

describe("applyShareHash", () => {
  it("压缩链接可完整往返", async () => {
    const src = sample()
    const link = await makeShareLink(src)
    window.history.replaceState(null, "", link.slice(link.indexOf("#")))
    const out = await applyShareHash(doc())
    expect(out).not.toBeNull()
    expect(out!.pages.length).toBe(src.pages.length)
    expect(out!.pages[0].name).toBe("首页")
    expect(out!.pages[0].comps[0].text).toBe("开始")
    expect(out!.selected).toBe("")
  })

  it("未压缩的 #doc= 链接同样可读", async () => {
    const src = sample()
    window.history.replaceState(null, "", "/#doc=" + b64url(JSON.stringify(src)))
    const out = await applyShareHash(doc())
    expect(out).not.toBeNull()
    expect(out!.pages[0].name).toBe("首页")
  })

  it("读取后清除 hash，避免刷新重复覆盖", async () => {
    const link = await makeShareLink(sample())
    window.history.replaceState(null, "", link.slice(link.indexOf("#")))
    await applyShareHash(doc())
    expect(window.location.hash).toBe("")
  })

  it("读取前会把当前文档写入 before 备份键", async () => {
    const link = await makeShareLink(sample())
    window.history.replaceState(null, "", link.slice(link.indexOf("#")))
    await applyShareHash(doc({ device: "p360" }))
    expect(window.localStorage.getItem(BEFORE_KEY)).toContain("p360")
  })

  it("无 hash 时返回 null", async () => {
    expect(await applyShareHash(doc())).toBeNull()
  })

  it("hash 存在但不是合法文档时返回 null", async () => {
    window.history.replaceState(null, "", "/#docz=" + b64url("{not json"))
    expect(await applyShareHash(doc())).toBeNull()
  })

  it("文档 pages 为空时拒绝载入", async () => {
    window.history.replaceState(null, "", "/#docz=" + b64url(JSON.stringify({ pages: [] })))
    expect(await applyShareHash(doc())).toBeNull()
  })

  it("缺 m3、缺页面字段的旧链接经 migrate 兜底后结构完整（不白屏）", async () => {
    const legacy = { pages: [{ id: "p1", comps: [{ id: "c1", kind: "button", text: "旧按钮" }] }], activePage: "p1" }
    window.history.replaceState(null, "", "/#doc=" + b64url(JSON.stringify(legacy)))
    const out = await applyShareHash(doc())
    expect(out).not.toBeNull()
    expect(out!.m3).toBeTruthy()
    expect(out!.m3.shape).toBe("rounded")
    expect(out!.selected).toBe("")
    expect(out!.pages[0].name).toBe("页面1")
    expect(out!.pages[0].w).toBeGreaterThan(0)
    expect(out!.pages[0].h).toBeGreaterThan(0)
    expect(out!.pages[0].bg).toBeTruthy()
    expect(out!.pages[0].comps[0].text).toBe("旧按钮")
    expect(out!.pages[0].comps[0].hidden).toBe(false)
  })
})
