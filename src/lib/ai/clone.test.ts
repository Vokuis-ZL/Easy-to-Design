import { describe, expect, it } from "vitest"
import { cloneBrief, extractFonts, extractPage, extractPalette, normalizeUrl } from "./clone"

const HTML = `<!doctype html>
<html lang="zh-CN"><head>
<title>Acme Studio — 独立设计工作室</title>
<meta name="description" content="我们做品牌与网站。">
<style>
  body{background:#0B0B0D;color:#F4F4F6;font-family:Inter,system-ui,sans-serif}
  .hero{background:#7C3AED;color:#F4F4F6}
  .btn{background:#7C3AED;color:#ffffff}
  .badge{background:#7C3AED;color:#F4F4F6}
</style>
</head><body>
<header class="site-header"><a href="/">Acme</a><nav><a href="/work">Work</a><a href="/about">About</a></nav></header>
<section class="hero"><h1>We design calm interfaces</h1><p>Brand and product design for small teams.</p><button>Start a project</button></section>
<section class="features"><h2>What we do</h2><img src="a.jpg"><img src="b.jpg"></section>
<footer class="site-footer"><p>© 2026 Acme</p></footer>
<script>console.log("should be stripped")</script>
</body></html>`

describe("normalizeUrl", () => {
  it("补 https 协议", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com/")
  })
  it("保留 http", () => {
    expect(normalizeUrl("http://example.com/a")).toBe("http://example.com/a")
  })
  it("拒绝非 http(s) 协议", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull()
    expect(normalizeUrl("file:///C:/x.html")).toBeNull()
  })
  it("拒绝没有点的主机名与空串", () => {
    expect(normalizeUrl("localhost")).toBeNull()
    expect(normalizeUrl("   ")).toBeNull()
  })
})

describe("extractPalette", () => {
  it("出现最多的品牌色排在前面，黑白排最后", () => {
    const p = extractPalette(HTML)
    expect(p.slice(0, 2)).toContain("#7c3aed")
    expect(p).toContain("#f4f4f6")
    expect(p.indexOf("#ffffff")).toBeGreaterThan(0)
  })

  it("三位 hex 会补成六位", () => {
    expect(extractPalette("<div style='color:#abc'>")).toContain("#aabbcc")
  })

  it("上限生效", () => {
    const many = Array.from({ length: 20 }, (_, i) => `#0000${i.toString(16).padStart(2, "0")}`).join(" ")
    expect(extractPalette(many, 4)).toHaveLength(4)
  })
})

describe("extractFonts", () => {
  it("按出现次数排序并去重", () => {
    const f = extractFonts(HTML)
    expect(f[0]).toContain("Inter")
    expect(f.length).toBeLessThanOrEqual(3)
  })
})

describe("extractPage", () => {
  const snap = extractPage(HTML, "https://acme.test/")

  it("标题与描述取 head", () => {
    expect(snap.title).toBe("Acme Studio — 独立设计工作室")
    expect(snap.description).toBe("我们做品牌与网站。")
    expect(snap.lang).toBe("zh-CN")
  })

  it("抽到 h1/h2", () => {
    expect(snap.headings).toContain("We design calm interfaces")
    expect(snap.headings).toContain("What we do")
  })

  it("区块按顺序识别 role", () => {
    const roles = snap.sections.map((s) => s.role)
    expect(roles).toContain("nav")
    expect(roles).toContain("hero")
    expect(roles).toContain("features")
    expect(roles).toContain("footer")
  })

  it("统计链接 / 图片 / 按钮", () => {
    const hero = snap.sections.find((s) => s.role === "hero")!
    expect(hero.buttons).toBe(1)
    const feat = snap.sections.find((s) => s.role === "features")!
    expect(feat.images).toBe(2)
  })

  it("script 被剥掉（正文里不该出现它的文本）", () => {
    expect(snap.sections.some((s) => s.text.includes("should be stripped"))).toBe(false)
  })

  it("正文足够多时不是 SPA", () => {
    expect(snap.looksSpa).toBe(false)
  })

  it("空壳 + 挂载点 = SPA", () => {
    const spa = extractPage('<html><body><div id="root"></div><script src="/a.js"></script></body></html>', "https://x.test/")
    expect(spa.looksSpa).toBe(true)
  })

  it("截断标记透传", () => {
    expect(extractPage(HTML, "https://acme.test/", { truncated: true }).truncated).toBe(true)
  })
})

describe("cloneBrief", () => {
  const brief = cloneBrief(extractPage(HTML, "https://acme.test/"))

  it("包含 URL、标题与区块顺序", () => {
    expect(brief).toContain("https://acme.test/")
    expect(brief).toContain("Acme Studio")
    expect(brief).toContain("区块顺序")
  })

  it("包含主色板与字体", () => {
    expect(brief).toContain("#7c3aed")
    expect(brief).toContain("Inter")
  })

  it("SPA 会在简报里明确警告（模型不该假装拿到了内容）", () => {
    const spa = cloneBrief(extractPage('<html><body><div id="app"></div></body></html>', "https://x.test/"))
    expect(spa).toContain("客户端渲染")
  })

  it("带权利边界：禁止照抄原文与品牌名（结构参考不是转载）", () => {
    expect(brief).toContain("# 使用规则")
    expect(brief).toContain("不要照抄站点原文")
    expect(brief).toContain("不要输出站点的品牌名")
  })

  it("传了翻译函数就按当期语言出书签（无 t 退化到中文兜底）", () => {
    const en = cloneBrief(extractPage(HTML, "https://acme.test/"), (key) => `EN:${key}`)
    expect(en).toContain("EN:clone.briefRulesTitle")
    expect(en).toContain("EN:clone.briefRuleReference")
    expect(en).toContain("EN:clone.briefRuleBranding")
    expect(en).not.toContain("# 使用规则")
  })
})
