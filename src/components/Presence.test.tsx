import { beforeEach, describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { StoreProvider } from "../store"
import { G11nProvider } from "./G11n"
import { KEY } from "../store/persist"
import { doc, page, comp } from "../test/factory"
import { PresenceAvatars, PresenceLayer } from "./Presence"
import { applyPresence, resetPresence } from "../lib/presence"

/**
 * 在场层的**渲染契约**：谁出现在哪一块、同一屏才画、环的位置来自世界坐标。
 *
 *  不断言颜色 —— 色相由 `peerHue` 散列（纯函数，`presence.test.ts` 已覆盖），
 * 而 jsdom 读不到外部样式表，断言 `style.background` 只会测到内联的那一半。
 */
const P = (id: string, patch: Record<string, unknown> = {}) => ({
  t: "presence" as const,
  name: id,
  page: "p1",
  x: 0,
  y: 0,
  sel: "",
  ...patch,
})

function mountLayer() {
  localStorage.setItem(
    KEY,
    JSON.stringify(
      doc({
        pages: [
          page({ id: "p1", name: "Home", x: 100, y: 50, comps: [comp("button", { id: "b1", x: 10, y: 20, w: 120, h: 40 })] }),
          page({ id: "p2", name: "Detail" }),
        ],
        activePage: "p1",
      }),
    ),
  )
  return render(
    <StoreProvider>
      <G11nProvider initial="en">
        <PresenceLayer />
      </G11nProvider>
    </StoreProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  resetPresence()
})

describe("PresenceAvatars", () => {
  it("没人在房间里就不渲染（顶栏不为空房间留白）", () => {
    const { container } = render(
      <G11nProvider initial="en">
        <PresenceAvatars />
      </G11nProvider>,
    )
    expect(container.querySelector(".etd-collab-avs")).toBeNull()
  })

  it("最多 4 张脸，其余收成 +N", () => {
    for (const id of ["c1", "c2", "c3", "c4", "c5", "c6"]) applyPresence(id, P(id))
    const { container } = render(
      <G11nProvider initial="en">
        <PresenceAvatars />
      </G11nProvider>,
    )
    expect(container.querySelectorAll(".etd-collab-av")).toHaveLength(4)
    expect(container.querySelector(".etd-collab-av-more")?.textContent).toBe("+2")
  })
})

describe("PresenceLayer", () => {
  it("只画同一屏的人：跨屏的光标会落在一块不存在的画布上", () => {
    applyPresence("c1", P("c1", { page: "p1", x: 30, y: 40 }))
    applyPresence("c2", P("c2", { page: "p2", x: 30, y: 40 }))
    const { container } = mountLayer()
    expect(container.querySelectorAll(".etd-collab-cur")).toHaveLength(1)
  })

  it("选中环用**世界坐标**（页原点 + 组件局部坐标），与画布共用一套变换", () => {
    applyPresence("c1", P("c1", { sel: "b1" }))
    const { container } = mountLayer()
    const ring = container.querySelector(".etd-collab-ring") as HTMLElement
    expect(ring.style.left).toBe("110px") // page.x 100 + comp.x 10
    expect(ring.style.top).toBe("70px") // page.y 50 + comp.y 20
    expect(ring.style.width).toBe("120px")
  })

  it("对方选中的组件已经不存在 → 不画悬空环", () => {
    applyPresence("c1", P("c1", { sel: "gone" }))
    const { container } = mountLayer()
    expect(container.querySelector(".etd-collab-ring")).toBeNull()
  })
})
