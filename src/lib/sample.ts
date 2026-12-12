import type { CanvasComp, Doc, Page, PartKind } from "../types"
import { mkComp, mkPage } from "../store/persist"
import { DEFAULT_PRESET, PHONE_H, PHONE_W } from "../material"

/**
 * 首次启动的示例工程：3 屏、含跳转与底部导航，让新用户第一眼就看到成品，
 * 而不是空画布。id 固定，保证确定性（可 diff、可测试）。
 */

export const SAMPLE_MARKER = "easy-to-design-welcomed-v1"

let seq = 0
const comp = (kind: PartKind, x: number, y: number, w: number, h: number, text = "", patch: Partial<CanvasComp> = {}): CanvasComp => {
  const c = mkComp(kind, x, y, "")
  c.id = "s" + String(seq++).padStart(3, "0")
  c.w = w
  c.h = h
  c.text = text
  Object.assign(c, patch)
  return c
}

export function sampleDoc(): Doc {
  seq = 0
  const home = "sp-home"
  const detail = "sp-detail"
  const profile = "sp-profile"

  const p1: Page = {
    ...mkPage(home, "首页", 0),
    comps: [
      comp("appbar", 0, 0, PHONE_W, 88, "发现"),
      comp("search", 16, 104, PHONE_W - 32, 52, "搜索灵感", { variant: "tonal" }),
      comp("title", 16, 176, 280, 44, "为你推荐"),
      comp("chip", 16, 228, 92, 36, "推荐", { on: true }),
      comp("chip", 116, 228, 92, 36, "动效", { on: false }),
      comp("chip", 216, 228, 92, 36, "模板", { on: false }),
      comp("card", 16, 284, PHONE_W - 32, 200, "今日精选", { link: detail, anim: "slideUp", duration: 520 }),
      comp("card", 16, 500, PHONE_W - 32, 200, "新人必看", { anim: "slideUp", duration: 620 }),
      comp("navbar", 0, PHONE_H - 104, PHONE_W, 104, "首页 发现 我的"),
    ],
  }

  const p2: Page = {
    ...mkPage(detail, "详情页", PHONE_W + 160),
    comps: [
      comp("appbar", 0, 0, PHONE_W, 88, "详情"),
      comp("cover", 0, 88, PHONE_W, 240, ""),
      comp("title", 16, 344, 380, 50, "高级前端界面课"),
      comp("badge", 16, 402, 90, 32, "热销"),
      comp("text", 16, 446, 380, 84, "从拖拽到上线，一套搞定页面搭建，含 50 种动效与整页模板。"),
      comp("divider", 16, 546, 380, 12, ""),
      comp("list", 16, 574, 380, 64, "课程目录", { icon: "book" }),
      comp("list", 16, 646, 380, 64, "学员评价", { icon: "star" }),
      comp("primary", 16, 744, 380, 56, "立即购买", { link: profile, anim: "pop" }),
      comp("navbar", 0, PHONE_H - 104, PHONE_W, 104, "首页 发现 我的"),
    ],
  }

  const p3: Page = {
    ...mkPage(profile, "个人中心", (PHONE_W + 160) * 2),
    comps: [
      comp("appbar", 0, 0, PHONE_W, 88, "个人中心"),
      comp("avatar", 170, 128, 72, 72, ""),
      comp("title", 66, 216, 280, 44, "设计师小易"),
      comp("text", 66, 260, 280, 30, "已发布 12 个设计"),
      comp("list", 16, 320, 380, 64, "我的作品", { icon: "folder" }),
      comp("list", 16, 392, 380, 64, "我的收藏", { icon: "star" }),
      comp("list", 16, 464, 380, 64, "深色模式", { icon: "moon" }),
      comp("switch", 330, 476, 64, 40, "", { on: true }),
      comp("ghost", 16, 600, 380, 52, "退出登录", { variant: "outlined" }),
      comp("navbar", 0, PHONE_H - 104, PHONE_W, 104, "首页 发现 我的"),
    ],
  }

  return {
    pages: [p1, p2, p3],
    activePage: home,
    theme: "glass",
    device: "p412",
    selected: "",
    m3: { preset: DEFAULT_PRESET, dark: false, contrast: "standard", shape: "rounded", font: "roboto", emphasized: false, motion: "standard" },
  }
}

export function sampleStats(doc: Doc): { pages: number; comps: number; links: number } {
  let comps = 0
  let links = 0
  for (const p of doc.pages) {
    comps += p.comps.length
    links += p.comps.filter((c) => c.link).length
  }
  return { pages: doc.pages.length, comps, links }
}
