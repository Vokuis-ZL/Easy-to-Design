import { describe, expect, it } from "vitest"
import { docToIr } from "../ir"
import { exportFlutter } from "./flutter"
import { screenName } from "./common"
import { comp, doc, page } from "../../test/factory"

const ir = docToIr(
  doc({
    pages: [
      page({
        id: "page1",
        name: "首页",
        comps: [
          comp("appbar", { id: "a", text: "发现", x: 0, y: 0, w: 412, h: 88 }),
          comp("primary", { id: "b", text: "进入", x: 16, y: 200, w: 380, h: 56, link: "page2" }),
          comp("input", { id: "i", text: "手机号", x: 16, y: 280, w: 380, h: 56 }),
          comp("switch", { id: "s", x: 300, y: 360 }),
          comp("slider", { id: "l", x: 16, y: 400 }),
          comp("list", { id: "t", text: "设置", x: 16, y: 460, w: 380, h: 64 }),
          comp("avatar", { id: "v", x: 16, y: 540 }),
        ],
      }),
      page({ id: "page2", name: "详情页", x: 600, comps: [comp("title", { id: "c", text: "内容" })] }),
    ],
    activePage: "page1",
  }),
  { title: "Flutter 导出", platform: "flutter" },
)

const byPath = (files: { path: string; content: string }[]) => Object.fromEntries(files.map((f) => [f.path, f.content]))
const homePath = "lib/screens/" + screenName(ir.screens[0], 0) + "Screen.dart"

describe("export · Flutter", () => {
  const files = byPath(exportFlutter(ir).files)

  it("产出 theme / main / pubspec 与每屏 widget", () => {
    expect(files["lib/theme.dart"]).toContain("class AppColors")
    expect(files["lib/theme.dart"]).toContain("ColorScheme.light")
    expect(files["lib/main.dart"]).toContain("MaterialApp")
    expect(files["pubspec.yaml"]).toContain("flutter:")
    expect(files[homePath]).toBeTruthy()
  })

  it("组件映射到 Material widget", () => {
    const home = files[homePath]
    expect(home).toContain("ElevatedButton")
    expect(home).toContain("TextField")
    expect(home).toContain("Switch(")
    expect(home).toContain("Slider(")
    expect(home).toContain("ListTile")
    expect(home).toContain("Positioned(")
  })

  it("路由回调贯通", () => {
    expect(files[homePath]).toContain("onNavigate('page2')")
    expect(files["lib/main.dart"]).toContain("case 'page2'")
  })

  it("颜色引用 AppColors 而非字面量", () => {
    expect(files[homePath]).toContain("AppColors.")
  })

  it("结果确定", () => {
    expect(JSON.stringify(exportFlutter(ir))).toBe(JSON.stringify(exportFlutter(ir)))
  })
})
