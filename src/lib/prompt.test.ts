import { describe, expect, it } from "vitest"
import {
  buildPrompt,
  kindText,
  LANGS,
  sectionTitles,
  transitionText,
  variantText,
  type Lang,
  type PromptAction,
  type PromptInput,
} from "./prompt"

const mkNode = (over: Record<string, unknown> = {}) => ({
  id: "n1",
  kind: "button",
  label: "开始",
  x: 16,
  y: 16,
  w: 160,
  h: 52,
  ...over,
})

const base: PromptInput = {
  title: "设计助手",
  brief: "帮用户快速做出界面",
  platform: "android",
  theme: {
    skin: "glass",
    shape: "rounded",
    font: "Roboto",
    dark: false,
    motion: "expressive",
    tokens: [{ path: "color.primary", value: "#6750A4" }],
  },
  screens: [
    {
      id: "page1",
      name: "首页",
      w: 412,
      h: 892,
      bg: "#FEF7FF",
      swipe: { left: "page2" },
      nodes: [
        mkNode({ id: "a", kind: "appbar", label: "发现", x: 0, y: 0, w: 412, h: 88, note: "点击返回" }),
        mkNode({ id: "b", kind: "primary", label: "登录", x: 16, y: 200, linkTo: "page2", group: "g1" }),
        mkNode({ id: "c", kind: "ghost", label: "注册", x: 180, y: 200, group: "g1" }),
        mkNode({ id: "d", kind: "box", label: "底图", x: 16, y: 300, w: 380, h: 200 }),
        mkNode({ id: "e", kind: "text", label: "开始", x: 40, y: 340, w: 200, h: 40, toggle: true }),
      ],
    },
    { id: "page2", name: "详情页", w: 412, h: 892, bg: "#FFFFFF", nodes: [mkNode({ id: "f", kind: "card", label: "内容" })] },
  ],
}

describe("prompt · 结构与语言", () => {
  it.each(LANGS)("%s：八个小节齐全且长度合理", (lang) => {
    const out = buildPrompt(base, lang)
    const titles = sectionTitles(lang)
    expect(titles).toHaveLength(8)
    for (const t of titles) expect(out).toContain(t)
    expect(out.length).toBeGreaterThan(300)
    expect(out.endsWith("\n")).toBe(true)
    expect(out).not.toContain("\n\n\n")
  })

  it("四语节的标题互不相同（确实做了本地化）", () => {
    const sets = LANGS.map((l) => sectionTitles(l).join("|"))
    expect(new Set(sets).size).toBe(LANGS.length)
  })

  it("引号风格按语言区分", () => {
    expect(buildPrompt(base, "zh")).toContain("「开始」")
    expect(buildPrompt(base, "en")).toContain('"开始"')
    expect(buildPrompt(base, "en")).not.toContain("「")
    expect(buildPrompt(base, "ja")).toContain("「开始」")
    expect(buildPrompt(base, "ko")).toContain("「开始」")
  })

  it("结果确定（同输入同输出）", () => {
    expect(buildPrompt(base, "zh")).toBe(buildPrompt(base, "zh"))
    expect(buildPrompt(base, "ko")).toBe(buildPrompt(base, "ko"))
  })

  it("默认语言为中文", () => {
    expect(buildPrompt(base)).toBe(buildPrompt(base, "zh"))
  })
})

describe("prompt · 目标平台", () => {
  const stackOf = (platform: PromptInput["platform"], lang: Lang) =>
    buildPrompt({ ...base, platform }, lang)

  it("Android 指向 Kotlin + Compose", () => {
    expect(stackOf("android", "zh")).toContain("Kotlin + Jetpack Compose")
    expect(stackOf("android", "ja")).toContain("Android ネイティブ")
    expect(stackOf("android", "ko")).toContain("Android 네이티브")
    expect(stackOf("android", "en")).toContain("Android native")
  })

  it("iOS 指向 SwiftUI", () => {
    for (const l of LANGS) expect(stackOf("ios", l)).toContain("SwiftUI")
  })

  it("小程序指向 WXML，并说明可输出 Taro / uni-app", () => {
    for (const l of LANGS) {
      const out = stackOf("miniprogram", l)
      expect(out).toContain("WXML")
      expect(out).toContain("uni-app")
    }
  })

  it("Web 指向 React + TypeScript 且明确不使用 Tailwind", () => {
    const zh = stackOf("react", "zh")
    expect(zh).toContain("React + TypeScript")
    expect(zh).toContain("不使用 Tailwind")
  })

  it("web 指向零框架 HTML/CSS，不再冒充 React", () => {
    const zh = stackOf("web", "zh")
    expect(zh).toContain("HTML")
    expect(zh).not.toContain("React")
  })
})

describe("prompt · 主题与令牌", () => {
  it("列出令牌并强调不得硬编码", () => {
    const zh = buildPrompt(base, "zh")
    expect(zh).toContain("- color.primary: #6750A4")
    expect(zh).toContain("不要硬编码")
  })

  it("无令牌时给出默认角色说明", () => {
    expect(buildPrompt({ ...base, theme: { ...base.theme, tokens: [] } }, "zh")).toContain("使用设计系统默认的颜色角色")
    expect(buildPrompt({ ...base, theme: { ...base.theme, tokens: [] } }, "en")).toContain("default color roles")
  })

  it("皮肤、圆角、动效、明暗都写进正文", () => {
    const zh = buildPrompt(base, "zh")
    expect(zh).toContain("液态玻璃")
    expect(zh).toContain("圆角")
    expect(zh).toContain("表现力弹簧")
    expect(zh).toContain("浅色")
    expect(buildPrompt({ ...base, theme: { ...base.theme, dark: true } }, "ko")).toContain("다크")
    expect(buildPrompt({ ...base, theme: { ...base.theme, contrast: "high" } }, "en")).toContain("contrast high")
  })
})

describe("prompt · 屏幕结构", () => {
  it("每屏列出全部组件、位置、尺寸", () => {
    const zh = buildPrompt(base, "zh")
    expect(zh).toContain("屏幕「首页」（412x892，背景 #FEF7FF）：")
    expect(zh).toContain("屏幕「详情页」")
    expect(zh).toContain("位置(0,0)")
    expect(zh).toContain("尺寸412x88")
  })

  it("组件按 y 再按 x 排序输出", () => {
    const zh = buildPrompt(base, "zh")
    const iAppbar = zh.indexOf("顶栏")
    const iButton = zh.indexOf("主按钮")
    expect(iAppbar).toBeLessThan(iButton)
  })

  it("变体、副文案、动效、切换态、备注都被写出", () => {
    const withExtras = {
      ...base,
      screens: [
        {
          ...base.screens[0],
          nodes: [
            mkNode({
              id: "x",
              kind: "switch",
              label: "保存",
              variant: "tonal",
              supporting: "副标题",
              anim: "pop",
              duration: 500,
              loop: true,
              toggle: true,
              note: "点击保存草稿",
            }),
          ],
        },
      ],
    }
    const zh = buildPrompt(withExtras, "zh")
    expect(zh).toContain("样式:色调")
    expect(zh).toContain("副文案:「副标题」")
    expect(zh).toContain("进入动效 pop 500ms 循环")
    expect(zh).toContain("点击可切换状态")
    expect(zh).toContain("行为说明:点击保存草稿")
  })

  it("切换态提示只对可切换组件输出（switch/check/radio/chip）", () => {
    expect(buildPrompt(base, "zh")).not.toContain("点击可切换状态")
    const single = (kind: string) =>
      buildPrompt(
        { ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "k", kind, toggle: true })] }] },
        "zh",
      )
    for (const kind of ["switch", "check", "radio", "chip"]) expect(single(kind), kind).toContain("点击可切换状态")
    for (const kind of ["text", "card", "button", "primary"]) expect(single(kind), kind).not.toContain("点击可切换状态")
    expect(
      buildPrompt(
        { ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "k", kind: "switch" })] }] },
        "zh",
      ),
    ).not.toContain("点击可切换状态")
  })

  it("en 语言使用英文分隔符", () => {
    expect(buildPrompt(base, "en")).toContain(";")
  })
})

describe("prompt · 关系描述", () => {
  it("写出重叠关系与百分比", () => {
    expect(buildPrompt(base, "zh")).toContain("重叠约 100%")
    expect(buildPrompt(base, "en")).toContain("overlaps")
    expect(buildPrompt(base, "ja")).toContain("重なっています")
    expect(buildPrompt(base, "ko")).toContain("겹칩니다")
  })

  it("写出并排关系与间距", () => {
    const zh = buildPrompt(base, "zh")
    expect(zh).toContain("横向并排")
    expect(zh).toContain("间距 4dp")
  })

  it("写出相连组合，且按轴向区分横纵", () => {
    expect(buildPrompt(base, "zh")).toContain("横向相连的组合")
    const rail = { id: "r1", kind: "navrail", label: "导航", x: 0, y: 0, w: 96, h: 892, group: "gy" }
    const vertical = buildPrompt(
      { ...base, screens: [{ id: "s", name: "S", w: 412, h: 892, bg: "#FFF", nodes: [rail, { ...rail, id: "r2", y: 100 }] }] },
      "zh",
    )
    expect(vertical).toContain("纵向相连")
  })

  it("没有关系时给出兜底说明", () => {
    const empty = buildPrompt(
      { ...base, screens: [{ id: "s1", name: "空白页", w: 412, h: 892, bg: "#FFF", nodes: [] }] },
      "zh",
    )
    expect(empty).toContain("没有重叠或并排关系")
    expect(buildPrompt({ ...base, screens: [{ id: "s", name: "S", w: 1, h: 1, bg: "#FFF", nodes: [] }] }, "en")).toContain(
      "No overlaps",
    )
  })
})

describe("prompt · 行为与跳转", () => {
  it("写出点击跳转", () => {
    expect(buildPrompt(base, "zh")).toContain("跳转到「详情页」")
    expect(buildPrompt(base, "en")).toContain('opens "详情页"')
    expect(buildPrompt(base, "ja")).toContain("タップすると")
    expect(buildPrompt(base, "ko")).toContain("탭하면")
  })

  it("写出槽级跳转与过渡", () => {
    const withSlot: PromptInput = JSON.parse(JSON.stringify(base))
    withSlot.screens[0].nodes[0].slots = [{ id: "menu", label: "菜单", to: "page2", transition: "fade" }]
    expect(buildPrompt(withSlot, "zh")).toContain("中的「菜单」项跳转到「详情页」")
    expect(buildPrompt(withSlot, "en")).toContain('destination opens "详情页"')
    const slotNoTrans = JSON.parse(JSON.stringify(base))
    slotNoTrans.screens[0].nodes[0].slots = [{ id: "s", to: "page2" }]
    expect(buildPrompt(slotNoTrans, "zh")).toContain("项跳转到")
  })

  it("写出四向滑动", () => {
    const swipe = buildPrompt(
      {
        ...base,
        screens: [
          {
            ...base.screens[0],
            swipe: { left: "page2", right: "page2", up: "page2", down: "page2" },
          },
          base.screens[1],
        ],
      },
      "zh",
    )
    expect(swipe).toContain("左滑 → 「详情页」")
    expect(swipe).toContain("右滑 → 「详情页」")
    expect(swipe).toContain("上滑 → 「详情页」")
    expect(swipe).toContain("下滑 → 「详情页」")
  })

  it("无跳转时给出兜底说明", () => {
    const none = buildPrompt(
      { ...base, screens: [{ id: "s", name: "S", w: 412, h: 892, bg: "#FFF", nodes: [] }] },
      "zh",
    )
    expect(none).toContain("没有跳转关系")
  })

  it("过渡说明与四向滑入一致", () => {
    for (const l of LANGS) expect(buildPrompt(base, l)).toContain("→")
  })

  it("槽目标不存在时回退为原始 id", () => {
    const ghost: PromptInput = JSON.parse(JSON.stringify(base))
    ghost.screens[0].nodes[1].linkTo = "missing-page"
    expect(buildPrompt(ghost, "zh")).toContain("「missing-page」")
  })
})

describe("prompt · 行为说明与整体原则", () => {
  it("列出组件行为说明", () => {
    expect(buildPrompt(base, "zh")).toContain("点击返回")
    expect(buildPrompt(base, "zh")).toContain("「首页」／顶栏「发现」")
  })

  it("没有说明时给出兜底", () => {
    const noNote = buildPrompt(
      { ...base, screens: [{ id: "s", name: "S", w: 412, h: 892, bg: "#FFF", nodes: [mkNode({ id: "z" })] }] },
      "zh",
    )
    expect(noNote).toContain("无额外行为说明")
  })

  it("整体原则包含网格、触控、无障碍要求", () => {
    for (const l of LANGS) {
      const out = buildPrompt(base, l)
      expect(out).toContain("4dp")
      expect(out).toContain("48dp")
      expect(out).toContain("prefers-reduced-motion")
    }
    expect(buildPrompt(base, "zh")).toContain("触控区域")
    expect(buildPrompt(base, "ja")).toContain("タップ領域")
    expect(buildPrompt(base, "ko")).toContain("터치 영역")
  })
})

describe("prompt · 范围与素材", () => {
  it("指定单屏时只输出该屏", () => {
    const one = buildPrompt(base, "zh", "page2")
    expect(one).toContain("详情页")
    expect(one).not.toContain("屏幕「首页」")
  })

  it("单屏模式也保持小节完整", () => {
    const one = buildPrompt(base, "en", "page1")
    for (const t of sectionTitles("en")) expect(one).toContain(t)
  })

  it("附带素材清单", () => {
    const withAssets = buildPrompt({ ...base, assets: [{ name: "液态融合", tags: ["加载", "loader"] }] }, "zh")
    expect(withAssets).toContain("可用的现成动效片段：")
    expect(withAssets).toContain("- 液态融合 (加载, loader)")
    expect(buildPrompt({ ...base, assets: [{ name: "X", tags: [] }] }, "ko")).toContain("기성 모션 클립")
    expect(buildPrompt({ ...base, assets: [] }, "zh")).not.toContain("可用的现成动效片段")
  })

  it("素材数量有上限，避免提示词爆炸", () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ name: "clip" + i, tags: [] }))
    const out = buildPrompt({ ...base, assets: many }, "zh")
    expect(out).toContain("- clip39")
    expect(out).not.toContain("- clip40")
  })

  it("无标题与简介时也能生成", () => {
    expect(buildPrompt({ ...base, title: "", brief: "" }, "zh")).toContain("## 目标平台与技术栈")
  })
})

/* ---------- 组件动作：back/url/toggle/sheet/toast/scroll ---------- */

const withAction = (kind: PromptAction["kind"], value = "") =>
  buildPrompt(
    { ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "btn", kind: "primary", label: "去首页", action: { kind, value } })] }] },
    "zh",
  )

describe("prompt · 组件动作（六类动作 × 四语）", () => {
  const ONE: [PromptAction["kind"], RegExp, RegExp, RegExp, RegExp][] = [
    ["back", /返回上一页/, /previous screen/, /前の画面/, /이전 화면/],
    ["url", /新标签打开/, /new browser tab/, /新しいタブ/, /새 탭/],
    ["toggle", /切换开关/, /toggles/, /スイッチを切り替え/, /스위치를 전환/],
    ["sheet", /底部面板/, /bottom sheet/, /ボトムシート/, /bottomsheet/],
    ["toast", /轻提示/, /snackbar/, /スナックバー/, /스낵바/],
    ["scroll", /滚动到/, /scrolls to/, /までスクロール/, /까지 스크롤/],
  ]

  it.each(LANGS)("%s：六类动作都能用该语言写出来", (lang) => {
    const out = (kind: PromptAction["kind"], v = "X") =>
      buildPrompt(
        { ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "btn", kind: "primary", label: "按钮", action: { kind, value: v } })] }] },
        lang,
      )
    for (const [kind, , en, ja, ko] of ONE) {
      const re = lang === "en" ? en : lang === "ja" ? ja : lang === "ko" ? ko : undefined
      const text = out(kind)
      if (re) expect(text, lang + " " + kind).toMatch(re)
      // 每种语言都要提到组件名；带参数的动作还要写出参数
      expect(text, lang + " " + kind).toContain("按钮")
      if (kind !== "back") expect(text, lang + " " + kind).toContain("X")
    }
  })

  it("动作描述进入「行为与屏幕跳转」小节，且不新增小节（仍是八段式）", () => {
    const text = withAction("toast", "已保存")
    const navAt = text.indexOf(sectionTitles("zh")[5])
    const notesAt = text.indexOf(sectionTitles("zh")[6])
    expect(navAt).toBeGreaterThan(-1)
    const line = text.indexOf("显示轻提示「已保存」")
    expect(line).toBeGreaterThan(navAt)
    expect(line).toBeLessThan(notesAt)
    expect(sectionTitles("zh")).toHaveLength(8)
  })

  it("动作能表达「给这个按钮加一个跳到首页的动作」—— 与 goto 跳转并列写出", () => {
    const mixed: PromptInput = JSON.parse(JSON.stringify(base))
    mixed.screens[0].nodes.push(mkNode({ id: "to-home", kind: "primary", label: "去首页", linkTo: "page2" }))
    mixed.screens[0].nodes.push(mkNode({ id: "back-home", kind: "ghost", label: "回首页", action: { kind: "back", value: "" } }))
    const zh = buildPrompt(mixed, "zh")
    expect(zh).toContain("跳转到「详情页」")
    expect(zh).toContain("主按钮「去首页」")
    expect(zh).toContain("幽灵按钮「回首页」 返回上一页")
    // 跳转与返回两条都在同一个「行为与屏幕跳转」小节里
    expect(zh.indexOf("返回上一页")).toBeGreaterThan(zh.indexOf("跳转到「详情页」"))
  })

  it("参数里的外链原样写出（AI 才知道打开什么）", () => {
    expect(withAction("url", "https://dji.com")).toContain("https://dji.com")
  })

  it("空参数不产生空引号（缺值时给可读兜底或直接省略）", () => {
    expect(withAction("sheet", "")).not.toContain("「」")
    expect(withAction("toggle", "")).not.toContain("「」")
    expect(withAction("scroll", "")).not.toContain("「」")
  })

  it("没有动作的节点不会凭空多出动作行", () => {
    const actionLines = (input: PromptInput) =>
      buildPrompt(input, "zh")
        .split("\n")
        .filter((l) => /返回上一页|新标签打开|切换开关|底部面板|轻提示|滚动到/.test(l))
    expect(actionLines(base)).toEqual([])
    for (const [kind] of ONE) {
      const withOne: PromptInput = {
        ...base,
        screens: [{ ...base.screens[0], nodes: [mkNode({ id: "z", action: { kind, value: "V" } })] }, base.screens[1]],
      }
      expect(actionLines(withOne).length, kind).toBe(1)
    }
  })

  it("动作文本同样遵守引号风格（en 用 \"，zh/ja/ko 用 「」）", () => {
    expect(buildPrompt({ ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "b", action: { kind: "toast", value: "Saved" } })] }] }, "en")).toContain('"Saved"')
    expect(buildPrompt({ ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "b", action: { kind: "toast", value: "Saved" } })] }] }, "ja")).toContain("「Saved」")
    expect(buildPrompt({ ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "b", action: { kind: "toast", value: "Saved" } })] }] }, "ko")).toContain("「Saved」")
  })

  it("确定性：带动作的提示词连续两次生成完全相同", () => {
    const input: PromptInput = { ...base, screens: [{ ...base.screens[0], nodes: [mkNode({ id: "b", action: { kind: "sheet", value: "详情" } })] }] }
    for (const l of LANGS) expect(buildPrompt(input, l)).toBe(buildPrompt(input, l))
  })
})

describe("prompt · 文本映射", () => {  it("kindText 覆盖全部组件且未知值回退", () => {
    expect(kindText("appbar", "en")).toBe("top app bar")
    expect(kindText("navrail", "ja")).toBe("ナビゲーションレール")
    expect(kindText("fab", "ko")).toBe("FAB")
    expect(kindText("unknownkind", "zh")).toBe("unknownkind")
  })

  it("每个组件在四语下都有译名（zh/ja/ko 必须本地化，en 允许同形）", () => {
    const kinds = ["button", "primary", "ghost", "iconbtn", "fab", "extfab", "splitbtn", "fabmenu", "chip", "card", "navbar", "navrail", "appbar", "tabs", "ftoolbar", "search", "input", "switch", "check", "radio", "slider", "text", "title", "avatar", "cover", "bg", "badge", "dialog", "snack", "divider", "box", "list", "html", "licon"]
    for (const l of ["zh", "ja", "ko"] as Lang[]) {
      for (const k of kinds) expect(kindText(k, l), l + " " + k).not.toBe(k)
    }
    for (const k of kinds) expect(kindText(k, "en").length, "en " + k).toBeGreaterThan(0)
  })

  it("variantText 与 transitionText", () => {
    expect(variantText("tonal", "ja")).toBe("トーナル")
    expect(variantText("zzz", "en")).toBe("zzz")
    expect(transitionText("slideUp", "zh")).toBe("底部上滑")
    expect(transitionText("nope", "en")).toBe("nope")
  })
})
