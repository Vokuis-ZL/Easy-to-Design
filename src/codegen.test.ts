import { describe, expect, it } from "vitest"
import { buildPromptCN, compCode, exportHTML, pageCode } from "./codegen"
import { doc, page, comp } from "./test/factory"

/**
 * 内置 AI 那条路（codegen）也必须读 `CanvasComp.style`，
 * 且与 IR 走**同一个**白名单入口 —— 不许在这里自己解析或再写一份颜色正则。
 */
const one = (kind: "bg" | "box" | "card" | "button" | "cover", style?: string) =>
  page({ id: "p", name: "页", comps: [comp(kind, { id: "n", text: "标题", style })] })

describe("codegen · CanvasComp.style 落地", () => {
  it("compCode：合法纯色进内联 style", () => {
    expect(compCode(one("bg", "#000000").comps[0], "mui")).toContain("background: '#000000'")
  })

  it("exportHTML：合法纯色进内联 style", () => {
    expect(exportHTML(one("bg", "#000000"), doc())).toContain("background:#000000;")
  })

  it("非白名单 kind 被忽略（button / cover）", () => {
    expect(compCode(one("button", "#000000").comps[0], "mui")).not.toContain("#000000")
    expect(exportHTML(one("cover", "#000000"), doc())).not.toContain("#000000")
  })

  it("非法值被过滤且不抛异常（注入尝试一律落空）", () => {
    for (const bad of [
      "url(javascript:alert(1))",
      "expression(alert(1))",
      "red; position:fixed",
      "var(--evil)",
    ]) {
      const c = one("bg", bad).comps[0]
      expect(() => compCode(c, "mui"), bad).not.toThrow()
      expect(() => exportHTML(one("bg", bad), doc()), bad).not.toThrow()
      expect(compCode(c, "mui"), bad).not.toContain("background")
      expect(exportHTML(one("bg", bad), doc()), bad).not.toContain("javascript")
    }
  })

  it("无 style：输出与改动前逐字节不变", () => {
    const plain = one("bg")
    expect(compCode(plain.comps[0], "mui")).not.toContain("background")
    expect(pageCode(plain, "mui").match(/background: /g) || []).toHaveLength(1)
    // 组件内联样式必须精确停在 border-radius，不允许多出 background 声明
    const html = exportHTML(plain, doc())
    // 属性顺序是契约：left → top → width → height → border-radius → font-size →（有 style 时）background
    expect(html).toMatch(/class="ec-bg[^"]*" style="left:16px;top:16px;width:[^"]*height:[^"]*border-radius:16px;font-size:\d+px;"/)
    expect(html).not.toMatch(/border-radius:\d+px;font-size:\d+px;background:/)
  })

  it("有纯色时不再塞占位图盖住作者的底色", () => {
    expect(exportHTML(one("bg", "#000000"), doc())).not.toContain("<img")
  })
})

/**
 * codegen 这条路（预览页 HTML + 中文提示词）直接从 `Doc` 生成代码，
 * 不走 IR —— 但动作模型必须与 `lib/export` 同源：同一个 `actionOf` 入口、
 * 同一个 `data-action` 约定、同一道 `sanitizeUrl` 闸。
 */
const withAction = (action: Record<string, unknown>) =>
  page({ id: "p", name: "页", comps: [comp("button", { id: "n", text: "按钮", action } as never)] })

describe("codegen · 组件动作落地", () => {
  it("老组件的 link 仍落成 data-link（向后兼容不变）", () => {
    const p = page({ id: "p", name: "页", comps: [comp("button", { id: "n", link: "page2" })] })
    expect(exportHTML(p, doc())).toContain('data-link="page2"')
  })

  it("goto（新字段）同样落成 data-link，与老 link 写法一致", () => {
    const a = exportHTML(withAction({ kind: "goto", target: "page2" }), doc())
    const b = exportHTML(page({ id: "p", name: "页", comps: [comp("button", { id: "n", link: "page2" })] }), doc())
    expect(a).toBe(b)
  })

  it("其余六类动作落成 data-action + 参数，且带运行时分派", () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ kind: "back" }, 'data-action="back"'],
      [{ kind: "url", url: "https://dji.com" }, 'data-action="url" data-url="https://dji.com"'],
      [{ kind: "toggle", value: "dark" }, 'data-action="toggle" data-value="dark"'],
      [{ kind: "sheet", value: "详情" }, 'data-action="sheet" data-value="详情"'],
      [{ kind: "toast", value: "已保存" }, 'data-action="toast" data-value="已保存"'],
      [{ kind: "scroll", value: "bottom" }, 'data-action="scroll" data-value="bottom"'],
    ]
    for (const [action, marker] of cases) {
      const html = exportHTML(withAction(action), doc())
      expect(html, JSON.stringify(action)).toContain(marker)
      expect(html, JSON.stringify(action)).toContain("data-action")
    }
  })

  it("安全：非法外链在预览页里也一个字符都不出现", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,<script>", "vbscript:x"]) {
      const html = exportHTML(withAction({ kind: "url", url: bad }), doc())
      expect(html, bad).not.toContain("javascript:")
      expect(html, bad).not.toContain("data:text/html")
      expect(html, bad).not.toContain("vbscript:")
      expect(html, bad).not.toContain('data-url="')
    }
  })

  it("没有动作时不输出任何动作标记与运行时代码", () => {
    const html = exportHTML(one("bg"), doc())
    expect(html).not.toContain("data-action")
    expect(html).not.toContain("<dialog")
  })

  it("buildPromptCN 用中文写出六类动作", () => {
    const c = comp("button", { id: "n", text: "按钮" })
    const one = (action: Record<string, unknown>) => buildPromptCN(doc({ pages: [page({ id: "p", name: "页", comps: [comp("button", { id: "n", text: "按钮", action } as never)] })] }), "", "android")
    expect(one({ kind: "back" })).toContain("点击返回上一页")
    expect(one({ kind: "url", url: "https://dji.com" })).toContain("https://dji.com")
    expect(one({ kind: "toggle", value: "dark" })).toContain("切换开关")
    expect(one({ kind: "sheet", value: "详情" })).toContain("弹出面板")
    expect(one({ kind: "toast", value: "已保存" })).toContain("提示「已保存」")
    expect(one({ kind: "scroll", value: "bottom" })).toContain("滚到")
    expect(buildPromptCN(doc({ pages: [page({ id: "p", name: "页", comps: [c] })] }), "", "android")).not.toContain("点击")
    void c
  })
})
