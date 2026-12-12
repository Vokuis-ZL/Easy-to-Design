import { describe, expect, it } from "vitest"
import { parseTrash, placeRestoredPage, pushTrash, restoreInto, serializeTrash, TRASH_MAX, type TrashEntry } from "./trash"
import type { CanvasComp, Doc, Page } from "../types"

function comp(id: string, over: Partial<CanvasComp> = {}): CanvasComp {
  return {
    id,
    kind: "button",
    x: 0,
    y: 0,
    w: 100,
    h: 40,
    text: id,
    icon: "",
    src: "",
    variant: "filled",
    anim: "none",
    duration: 0,
    delay: 0,
    loop: false,
    radius: 16,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: "",
    on: true,
    htmlId: "",
    htmlCode: "",
    ...over,
  }
}

function page(id: string, comps: CanvasComp[] = [], over: Partial<Page> = {}): Page {
  return {
    id,
    name: "页 " + id,
    bg: "#fff",
    bgSize: "",
    bgCls: "",
    w: 390,
    h: 844,
    x: 0,
    y: 0,
    comps,
    swipeLeft: "",
    swipeRight: "",
    swipeUp: "",
    swipeDown: "",
    ...over,
  }
}

function doc(pages: Page[], activePage = pages[0]?.id ?? "p1"): Doc {
  return { pages, activePage, theme: "glass", device: "p390", selected: "", m3: { preset: "", dark: false, contrast: "", shape: "", font: "", emphasized: false, motion: "" } }
}

const compEntry = (id: string, comps: CanvasComp[], pageId = "p1"): TrashEntry => ({
  type: "comp",
  id,
  at: 1,
  pageId,
  pageName: "页 " + pageId,
  comps,
  label: "L",
})

const pageEntry = (id: string, p: Page, index: number): TrashEntry => ({ type: "page", id, at: 1, page: p, index, label: p.name })

const uid = () => "uid1"

describe("回收站 · 读回", () => {
  it("没有记录 / 不是 JSON / 不是数组 → 空列表", () => {
    expect(parseTrash(null)).toEqual([])
    expect(parseTrash("")).toEqual([])
    expect(parseTrash("{oops")).toEqual([])
    expect(parseTrash('{"a":1}')).toEqual([])
  })

  it("保留结构完整的组件条目", () => {
    const raw = JSON.stringify([compEntry("t1", [comp("c1")])])
    const list = parseTrash(raw)
    expect(list).toHaveLength(1)
    expect(list[0].type).toBe("comp")
    expect(list[0].type === "comp" && list[0].comps[0].id).toBe("c1")
  })

  it("组件坐标非有限数 → 整条丢弃，绝不占位", () => {
    const bad = compEntry("t1", [{ ...comp("c1"), x: NaN } as unknown as CanvasComp])
    expect(parseTrash(JSON.stringify([bad]))).toEqual([])
    const bad2 = compEntry("t1", [{ ...comp("c1"), h: undefined } as unknown as CanvasComp])
    expect(parseTrash(JSON.stringify([bad2]))).toEqual([])
  })

  it("页面条目里混有坏组件 → 整屏丢弃", () => {
    const p = page("p9", [comp("c1"), { ...comp("c2"), w: "x" } as unknown as CanvasComp])
    expect(parseTrash(JSON.stringify([pageEntry("t2", p, 0)]))).toEqual([])
  })

  it("缺省字段有合理兜底", () => {
    const raw = JSON.stringify([{ type: "comp", id: "t1", comps: [comp("c1")] }])
    const list = parseTrash(raw)
    expect(list[0].at).toBe(0)
    expect(list[0].type === "comp" && list[0].pageId).toBe("")
  })

  it("未知 type 的条目被忽略", () => {
    expect(parseTrash(JSON.stringify([{ type: "wat", id: "x" }]))).toEqual([])
  })

  it("序列化后再解析保持等价", () => {
    const list = [compEntry("t1", [comp("c1")]), pageEntry("t2", page("p9"), 1)]
    expect(parseTrash(serializeTrash(list))).toEqual(list)
  })
})

describe("回收站 · 入库", () => {
  it("新条目置顶", () => {
    const a = compEntry("a", [comp("c1")])
    const b = compEntry("b", [comp("c2")])
    expect(pushTrash([a], b).map((x) => x.id)).toEqual(["b", "a"])
  })

  it("超过上限丢最旧", () => {
    let list: TrashEntry[] = []
    for (let i = 0; i < TRASH_MAX + 12; i++) list = pushTrash(list, compEntry("t" + i, [comp("c" + i)]))
    expect(list).toHaveLength(TRASH_MAX)
    expect(list[0].id).toBe("t" + (TRASH_MAX + 11))
    expect(list[list.length - 1].id).toBe("t12")
  })
})

describe("回收站 · 恢复", () => {
  it("组件回到原页面并选中", () => {
    const d = doc([page("p1"), page("p2")], "p2")
    const r = restoreInto(d, compEntry("t1", [comp("c1", { x: 40 })], "p1"), uid)
    expect(r).not.toBeNull()
    expect(r!.doc.pages[0].comps.map((c) => c.id)).toEqual(["c1"])
    expect(r!.doc.pages[1].comps).toEqual([])
    expect(r!.doc.selected).toBe("c1")
    expect(r!.selected).toEqual(["c1"])
  })

  it("原页面已被删除 → 回落到活动页", () => {
    const d = doc([page("p2")], "p2")
    const r = restoreInto(d, compEntry("t1", [comp("c1")], "gone"), uid)
    expect(r!.doc.pages[0].comps.map((c) => c.id)).toEqual(["c1"])
  })

  it("id 已被撤销恢复回文档 → 不产生重复 id", () => {
    const d = doc([page("p1", [comp("c1")])])
    const r = restoreInto(d, compEntry("t1", [comp("c1")], "p1"), uid)
    // 组件已存在：整条无可恢复内容 → 返回 null，绝不「假恢复」
    expect(r).toBeNull()
  })

  it("同组里部分 id 冲突时只恢复不冲突的那些", () => {
    const d = doc([page("p1", [comp("c1")])])
    const r = restoreInto(d, compEntry("t1", [comp("c1"), comp("c2")], "p1"), uid)
    expect(r!.selected).toEqual(["c2"])
    expect(r!.doc.pages[0].comps.map((c) => c.id)).toEqual(["c1", "c2"])
  })

  it("空组件组 → null", () => {
    expect(restoreInto(doc([page("p1")]), compEntry("t1", [], "p1"), uid)).toBeNull()
  })

  it("整屏恢复到原插入位置", () => {
    const d = doc([page("p1"), page("p3")])
    const r = restoreInto(d, pageEntry("t1", page("p2"), 1), uid)
    expect(r!.doc.pages.map((p) => p.id)).toEqual(["p1", "p2", "p3"])
  })

  it("整屏 id 已存在 → 换新 id 恢复，内容不丢", () => {
    const d = doc([page("p1"), page("p2", [comp("c1")])])
    const r = restoreInto(d, pageEntry("t1", page("p2", [comp("c1")]), 1), uid)
    const restored = r!.doc.pages[1]
    expect(restored.id).not.toBe("p2")
    expect(restored.comps.map((c) => c.id)).toEqual(["c1"])
  })

  it("index 越界时被夹到合法范围", () => {
    const d = doc([page("p1")])
    expect(restoreInto(d, pageEntry("t1", page("p2"), 99), uid)!.doc.pages.map((p) => p.id)).toEqual(["p1", "p2"])
    expect(restoreInto(d, pageEntry("t1", page("p2"), -5), uid)!.doc.pages.map((p) => p.id)).toEqual(["p2", "p1"])
  })

  /**
   * 整屏恢复的**落点**。
   *
   * 原来直接用 `entry.page` 的原始 x/y —— 那是**删除那一刻**的位置。
   * 删掉之后用户把别的屏拖来拖去，恢复的那一屏就压在别人身上：
   * 两块屏重叠穿插，用户以为恢复坏了。
   *
   * 但**不能无条件重排** —— 用户可能删之前就特意把它摆在了某个位置。
   * 所以：位置空着就尊重原落点，撞上了才挪。
   */
  describe("整屏恢复的落点（placeRestoredPage）", () => {
    const overlaps = (a: Page, b: Page) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

    it("位置空着 → 尊重原落点，一个像素都不动", () => {
      const p = page("p2", [], { x: 800 })
      expect(placeRestoredPage(p, [page("p1", [], { x: 0 })])).toEqual(p)
    })

    it("★ 与现有页重叠 → 挪开，不再压着别人", () => {
      const others = [page("p1", [], { x: 0 }), page("p3", [], { x: 600 })]
      // p2 原本在 x=600 → 与 p3 完全重叠
      const out = placeRestoredPage(page("p2", [], { x: 600 }), others)
      for (const q of others) expect(overlaps(out, q), `恢复后与 ${q.id} 仍重叠`).toBe(false)
    })

    it("横向分开就不算撞", () => {
      const p = page("p2", [], { x: 1200 })
      expect(placeRestoredPage(p, [page("p1", [], { x: 0 })])).toEqual(p)
    })

    it("纵向错开也不算撞（画框可以上下排）", () => {
      const p = page("p2", [], { y: 2000 })
      expect(placeRestoredPage(p, [page("p1", [], { x: 0 })])).toEqual(p)
    })

    it("restoreInto 走同一条落点逻辑（不只纯函数对）", () => {
      const d = doc([page("p1", [], { x: 0 })])
      // 故意与 p1 同位
      const out = restoreInto(d, pageEntry("t1", page("p2", [], { x: 0 }), 1), uid)!.doc
      expect(overlaps(out.pages[0], out.pages[1]), "整屏恢复后两块屏压在一起").toBe(false)
    })
  })

})