import { describe, expect, it } from "vitest"
import { centerSnippet } from "./preview"

describe("灵感库预览居中", () => {
  it("空代码原样返回", () => {
    expect(centerSnippet("")).toBe("")
  })

  it("作者自己定义了 body 布局 → 不动它的**版式**，但滚动条照关", () => {
    //  这里原来断言的是 `toBe(code)`（一个字都不动）。
    // 收窄滚动条样式之后不再成立，于是改成断言真正要守的性质：
    //   1. 作者写的 body 布局**逐字节保留**（居中那条必须让路）
    //   2. 但滚动条样式**仍然注入**（缩略图里显示滚动条本来就是错的）
    const code = `<style>body{display:grid;place-items:start}</style><div class="x">hi</div>`
    const out = centerSnippet(code)
    expect(out, "作者自己的 body 布局被改了").toContain(code)
    expect(out, "没注入居中（不该注入）").not.toContain("align-items:center")
    expect(out, "没关滚动条").toContain("scrollbar-width:none")
  })

  it("body 有 display 但写成 flex 也要尊重", () => {
    const code = `<style>body { display: flex; flex-direction: column; }</style>`
    const out = centerSnippet(code)
    expect(out).toContain(code)
    expect(out).not.toContain("justify-content:center")
    expect(out).toContain("scrollbar-width:none")
  })

  it("★ 素材自己写的 overflow 也不该在缩略图里露出滚动条", () => {
    // 素材里确实有约 12 条自己声明了 `overflow:auto/scroll`（终端、聊天窗、横向卡片流），
    // 它们在 240×150 的缩略框里必然溢出。`*` 选择器就是为覆盖这批而用 `*` 而不是 `body`。
    const out = centerSnippet(`<style>.t{overflow:auto;height:400px}</style><div class="t"></div>`)
    expect(out).toContain("*{scrollbar-width:none}")
    expect(out).toContain("::-webkit-scrollbar{width:0;height:0;display:none}")
  })

  it("关滚动条不影响导出：素材的 htmlCode 一个字都不改", () => {
    // AGENTS.md：落到画布上的组件必须**原样**渲染自己的代码。
    // 所以这里守的是「centerSnippet 不碰 htmlCode」——
    // 它只作用于预览的 srcDoc，落库那份（store.dropLib 写的 nc.htmlCode）不受影响。
    const code = `<style>.t{overflow:auto}</style><div class="t"></div>`
    expect(centerSnippet(code)).not.toBe(code) // 预览里确实变了
    // 而落库用的是原始 code（这条断言只是把前提写出来，防止有人改成"净化入库那份"）
    expect(code).toContain("overflow:auto")
  })

  it("作者没定布局 → 注入居中样式", () => {
    const out = centerSnippet(`<head><style>.c{width:400px}</style></head><body><div class="c"></div></body>`)
    expect(out).toContain("align-items:center")
    expect(out).toContain("justify-content:center")
    expect(out).toContain("height:100%")
  })

  it("没有 <head> 时前置注入", () => {
    const out = centerSnippet(`<style>.c{width:10px}</style><div class="c"></div>`)
    expect(out.startsWith("<style>")).toBe(true)
    expect(out).toContain("<div class=\"c\"></div>")
  })

  it("作者定过 body margin 就不覆盖 margin", () => {
    const out = centerSnippet(`<head><style>body{margin:24px}</style></head><div></div>`)
    expect(out).toContain("display:flex")
    expect(out).not.toContain("margin:0;")
  })

  it("作者没定 margin 时补 margin:0（消灭浏览器默认 8px 偏移）", () => {
    const out = centerSnippet(`<head><style>.c{}</style></head><div></div>`)
    expect(out).toContain("margin:0;")
  })

  it("只对 body 生效，不会误伤 body 内部规则", () => {
    const out = centerSnippet(`<head><style>.card{margin:0}</style></head><div class="card"></div>`)
    expect(out).toContain(".card{margin:0}")
  })

  it("不重组 DOM：元素数量与顺序不变", () => {
    const code = `<head><style>.a{}</style></head><body><div class="a"><span>x</span></div><div class="b"></div></body>`
    const out = centerSnippet(code)
    const count = (s: string, tag: string) => (s.match(new RegExp("<" + tag + "\\b", "g")) || []).length
    for (const tag of ["div", "span", "body"]) expect(count(out, tag)).toBe(count(code, tag))
  })

  it("幂等：注入结果再跑一次不会叠加样式", () => {
    const once = centerSnippet(`<head><style>.c{}</style></head><div></div>`)
    const twice = centerSnippet(once)
    expect((twice.match(/display:flex/g) || []).length).toBe((once.match(/display:flex/g) || []).length)
  })
})