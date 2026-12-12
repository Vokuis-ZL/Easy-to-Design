/**
 * 网页模板接线（`src/lib/web-preview.ts`）。
 *
 *  只测**结构与纯逻辑**，不测计算样式：`vitest` 默认 `css:false`，jsdom 读不到外部样式表，
 * 任何 `getComputedStyle` 断言都会恒绿等于没测。所以下面断言的是：转换出来的数据、
 * 导出的字符串、以及落点计算。
 *
 *  ⚠️ 这里原来还有一整个 `describe("灵感库 · 网页模板 tab")`（13 条，渲染真面板点卡片）。
 *  灵感库面板已收窄成只剩「参考」页签，web tab 不存在了，那批用例随之删除；
 *  `web-preview.ts` 本身仍在（模板导出 / 预览要用），纯逻辑部分全部保留。
 */
import { describe, expect, it, beforeEach } from "vitest";
import {
  WEB_PAGE_GAP,
  WEB_THUMB_VIEW_H,
  clearWebPreviewCache,
  webInsertPages,
  webLandingToPage,
  webPreviewHTML,
  webRowPages,
  webRowPreviewHTML,
  webRowStats,
  webScreenToPage,
  webSiteToPages,
  webThumbAspect,
} from "./web-preview";
import { filterWebRows, resetLibView, WEB_TPL_TEXT, webText, type WebTplTextKey } from "./libview";
// 死文案守卫要读组件源码（惯例见 styles.test.ts / SettingsPanel.test.tsx）
// @ts-expect-error node:fs 没有类型声明
import { readFileSync, readdirSync } from "node:fs";
// @ts-expect-error node:path 没有类型声明
import { join, resolve } from "node:path";

declare const process: { cwd: () => string };

/** 四语文案表的键集（中文那份说了算，见 libview.ts 的 `WebTplTextKey`） */
const WEB_TEXT_KEYS = Object.keys(WEB_TPL_TEXT.zh).sort();

/** src 下的组件源码全文（递归 .tsx/.ts，排除测试文件与 locales 文案表） */
const COMPONENT_SRC: string[] = (() => {
  const root = resolve(process.cwd(), "src");
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "locales") walk(p);
      } else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) {
        out.push(readFileSync(p, "utf8"));
      }
    }
  };
  walk(root);
  return out;
})();
import { translate } from "./g11n";
import { ALL_WEB_LANDINGS, ALL_WEB_ROWS, ALL_WEB_SITES } from "../templates/web";
import { PARTS } from "../data";
import { doc as mkDoc, page as mkPage } from "../test/factory";

const VALID = new Set(PARTS.map((p) => p.kind));
const validCount = (items: { kind: string }[]) => items.filter((i) => VALID.has(i.kind as never)).length;

const site = ALL_WEB_SITES[0];
const landing = ALL_WEB_LANDINGS[0];

beforeEach(() => {
  clearWebPreviewCache();
  resetLibView();
});

// ───────────────────────── 转换 ─────────────────────────

describe("网页模板 → 画布页面", () => {
  it("一屏转出来的页面，尺寸与底色与源数据一致", () => {
    const p = webScreenToPage(site.screens[0]);
    expect(p.w).toBe(site.screens[0].w);
    expect(p.h).toBe(site.screens[0].h);
    expect(p.bg).toBe(site.screens[0].bg);
    expect(p.name).toBe(site.screens[0].name);
  });

  it("组件数 = 源 items 里 kind 合法的条数（非法 kind 被过滤，不落空组件）", () => {
    const p = webScreenToPage(site.screens[0]);
    expect(p.comps).toHaveLength(validCount(site.screens[0].items));
    expect(p.comps.length).toBeGreaterThan(0);
  });

  it("组件坐标/尺寸照搬模板（落进画布的版式与缩略图一致）", () => {
    const src = site.screens[0].items.filter((i) => VALID.has(i.kind));
    const p = webScreenToPage(site.screens[0]);
    expect(p.comps.map((c) => [c.x, c.y, c.w, c.h])).toEqual(src.map((i) => [i.x, i.y, i.w, i.h]));
  });

  it("长滚动单页转出来就是 1280 宽的一整屏（不是缩略图尺寸）", () => {
    const p = webLandingToPage(landing);
    expect(p.w).toBe(landing.w);
    expect(p.h).toBe(landing.h);
    expect(p.comps).toHaveLength(validCount(landing.items));
  });

  it("★ 整套站点：页数 = 屏数，每页的 name / w / h 都对得上源屏", () => {
    for (const s of [site, ALL_WEB_SITES[7], ALL_WEB_SITES[29]]) {
      const pages = webSiteToPages(s);
      expect(pages).toHaveLength(s.screens.length);
      expect(pages.map((p) => p.name)).toEqual(s.screens.map((x) => x.name));
      expect(pages.map((p) => p.w)).toEqual(s.screens.map((x) => x.w));
      expect(pages.map((p) => p.h)).toEqual(s.screens.map((x) => x.h));
    }
  });

  it("webRowPages：站点给整套屏，长页给一屏", () => {
    const siteRow = ALL_WEB_ROWS.find((r) => r.kind === "site")!;
    const landingRow = ALL_WEB_ROWS.find((r) => r.kind === "landing")!;
    expect(webRowPages(siteRow)).toHaveLength(siteRow.site!.screens.length);
    expect(webRowPages(landingRow)).toHaveLength(1);
  });

  it("webRowStats 的屏数 / 首屏尺寸 / 组件总数与源数据一致", () => {
    for (const r of ALL_WEB_ROWS) {
      const st = webRowStats(r);
      const src = r.kind === "site" ? r.site!.screens : [{ w: r.landing!.w, h: r.landing!.h, items: r.landing!.items }];
      expect(st.screens).toBe(src.length);
      expect(st.w).toBe(src[0].w);
      expect(st.h).toBe(src[0].h);
      expect(st.comps).toBe(src.reduce((n, s) => n + s.items.length, 0));
    }
  });
});

describe("★ id 必须重新生成（两套模板叠进同一文档不能撞 id）", () => {
  it("60 套模板全部转一遍，页面 id 与组件 id 都唯一", () => {
    const pages = ALL_WEB_ROWS.flatMap((r) => webRowPages(r));
    const pageIds = pages.map((p) => p.id);
    const compIds = pages.flatMap((p) => p.comps.map((c) => c.id));
    expect(pageIds.length).toBeGreaterThan(200);
    expect(new Set(pageIds).size).toBe(pageIds.length);
    expect(compIds.length).toBeGreaterThan(3000);
    expect(new Set(compIds).size).toBe(compIds.length);
  });

  it("同一套模板转两次，id 完全不同（id 不是从模板数据推出来的）", () => {
    const a = webRowPages(ALL_WEB_ROWS[0]);
    const b = webRowPages(ALL_WEB_ROWS[0]);
    expect(a.map((p) => p.id)).not.toEqual(b.map((p) => p.id));
    expect(a[0].comps.map((c) => c.id)).not.toEqual(b[0].comps.map((c) => c.id));
  });

  it("两套不同模板叠进同一份文档，组件 id 不相交", () => {
    const pages = [...webRowPages(ALL_WEB_ROWS[0]), ...webRowPages(ALL_WEB_ROWS[1])];
    const ids = pages.flatMap((p) => p.comps.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("落点：当前最大页右边界 + 160，批内依次排开", () => {
  it("接在已有页面右侧，不覆盖老页面", () => {
    const d = mkDoc({ pages: [mkPage({ id: "p1", x: 0, w: 412 }), mkPage({ id: "p2", x: 572, w: 412 })] });
    const pages = webRowPages(ALL_WEB_ROWS.find((r) => r.kind === "site")!);
    const next = webInsertPages(d, pages);
    const first = next.pages[next.pages.length - pages.length];
    expect(first.x).toBe(Math.max(...d.pages.map((p) => p.x + p.w)) + WEB_PAGE_GAP);
  });

  it("批内每张依次 +页宽+160，不叠在一起", () => {
    const d = mkDoc({ pages: [mkPage({ id: "p1", x: 0, w: 412 })] });
    const pages = webRowPages(ALL_WEB_ROWS.find((r) => r.kind === "site")!);
    const next = webInsertPages(d, pages);
    const added = next.pages.slice(-pages.length);
    for (let i = 1; i < added.length; i++) {
      expect(added[i].x).toBe(added[i - 1].x + added[i - 1].w + WEB_PAGE_GAP);
    }
  });

  it("切到第一张新屏并清掉选中", () => {
    const d = mkDoc({ pages: [mkPage({ id: "p1", x: 0, w: 412 })], selected: "c1" });
    const pages = webRowPages(ALL_WEB_ROWS[0]);
    const next = webInsertPages(d, pages);
    expect(next.activePage).toBe(next.pages[next.pages.length - pages.length].id);
    expect(next.selected).toBe("");
    expect(next.pages).toHaveLength(d.pages.length + pages.length);
  });

  it("空列表原样返回同一份 doc（不产生空变更）", () => {
    const d = mkDoc();
    expect(webInsertPages(d, [])).toBe(d);
  });
});

// ───────────────────────── 预览 ─────────────────────────

describe("缩略图 = 真导出器产物", () => {
  it("不含 <script>（点预览不该能触发跳转/弹层）", () => {
    const html = webRowPreviewHTML(ALL_WEB_ROWS[0]);
    expect(html).not.toContain("<script");
    expect(html).not.toMatch(/<script>/);
  });

  it("含真实导出结构：.ec-screen 按页面尺寸铺出来", () => {
    const p = webLandingToPage(landing);
    const html = webPreviewHTML(p, "probe-landing");
    expect(html).toContain('class="ec-screen"');
    expect(html).toContain("width:" + landing.w + "px");
    expect(html).toContain("height:" + landing.h + "px");
  });

  it("★ 缩放不写死系数：靠导出器自带的 @media 等比缩放，页面按宽度自适应", () => {
    const html = webPreviewHTML(webLandingToPage(landing), "probe-scale");
    expect(html).toContain("@media (max-width:" + landing.w + "px)");
    expect(html).toContain("transform:scale(calc(100vw/" + landing.w + "))");
  });

  it("预览样式压掉导出页的 body 居中 flex（否则缩放后左边会被裁掉）", () => {
    const html = webPreviewHTML(webLandingToPage(landing), "probe-body");
    expect(html).toContain("body{display:block");
    expect(html).toContain(".ec-screen{transform-origin:top left}");
  });

  it("★ 预览样式必须排在导出器自带 body 样式**之后**（同优先级，后者才赢）", () => {
    const html = webPreviewHTML(webLandingToPage(landing), "probe-order");
    const flexAt = html.indexOf("body{margin:0;background:#111");
    const blockAt = html.indexOf("body{display:block");
    expect(flexAt).toBeGreaterThan(-1);
    expect(blockAt).toBeGreaterThan(flexAt);
  });

  it("预览底色用页面自己的 bg，深色模板不会闪一圈白", () => {
    const dark = ALL_WEB_LANDINGS.find((l) => l.bg.toLowerCase() === "#0c0c0c") || landing;
    const html = webPreviewHTML(webLandingToPage(dark), "probe-dark");
    expect(html).toContain("body{display:block;background:" + dark.bg + "}");
  });

  it("缓存：同 key 两次调用返回同一个字符串引用，不重算", () => {
    const p = webLandingToPage(landing);
    const a = webPreviewHTML(p, "probe-cache");
    const b = webPreviewHTML(webLandingToPage(landing), "probe-cache");
    expect(b).toBe(a);
  });

  it("缓存键含主题：换皮肤要重新算", () => {
    const p = webLandingToPage(landing);
    expect(webPreviewHTML(p, "probe-theme", "glass")).not.toBe(webPreviewHTML(p, "probe-theme", "wild"));
  });
});

describe("长页缩略图尺寸：按顶部一段取，不按原尺寸", () => {
  it("1280×800 的屏 = 整屏可见", () => {
    expect(webThumbAspect(1280, 800)).toBe("1280 / 800");
  });

  it("长页只显示顶部 WEB_THUMB_VIEW_H 像素", () => {
    for (const l of ALL_WEB_LANDINGS) {
      const aspect = webThumbAspect(l.w, l.h);
      const [, h] = aspect.split(" / ");
      expect(Number(h)).toBe(Math.min(l.h, WEB_THUMB_VIEW_H));
      expect(Number(h)).toBeLessThan(l.h);
    }
  });

  it("页面比可见区还矮时不会算出 0", () => {
    expect(webThumbAspect(1280, 4)).toBe("1280 / 4");
    expect(webThumbAspect(0, 0)).toBe("1 / 1");
  });
});

// ───────────────────────── 筛选 ─────────────────────────

/** 筛选入参。两个 describe 共用，所以提到模块作用域（写在里面时另一个 describe 看不到）。 */
const f = (kind: "all" | "site" | "landing", region: "all" | "cn" | "intl", q = "") => ({
  kind,
  region,
  q,
})

describe("灵感库筛选：形态 × 地区 × 搜索", () => {
  //  下面这些断言**刻意不写死数字**。
  // 原来写的是 60 / 30 / 32 / 28 —— A 轮加 6 套专业长页后变成 66 / 30 / 37 / 29，
  // 于是 7 条一起变红，而新增模板是**好事**。
  // 这已是本项目第 5 处「把会变的数字写进断言」的陷阱（另见 web-tpl.test.ts 两处、
  // Library.test.ts 两处、KIND_SPECS.length 一处）。
  // 数量从 ALL_WEB_ROWS 派生，断言真正的性质：分流守恒、不重不漏、地区是按原型分配而非对半。
  const TOTAL = ALL_WEB_ROWS.length;
  const n = (kind: "all" | "site" | "landing", region: "all" | "cn" | "intl") =>
    filterWebRows(ALL_WEB_ROWS, f(kind, region)).length;

  it("全部放行：总数就是数据里的条数（分流的上游）", () => {
    expect(n("all", "all")).toBe(TOTAL);
  });

  it("按形态分：站点 + 长页 = 总数（分流守恒，不重不漏）", () => {
    expect(n("site", "all") + n("landing", "all")).toBe(TOTAL);
    // 两种形态都要有内容，否则「守恒」会因为一边是 0 而假通过
    expect(n("site", "all")).toBeGreaterThan(0);
    expect(n("landing", "all")).toBeGreaterThan(0);
  });

  it("按地区分：国内 + 国际 = 总数（6 个切片按原型分配，不是对半）", () => {
    expect(n("all", "cn") + n("all", "intl")).toBe(TOTAL);
    // 刻意**不**断言对半：地区是按原型（国内消费 / 国际消费 / 专业工业）分配的
    expect(n("all", "cn")).toBeGreaterThan(0);
    expect(n("all", "intl")).toBeGreaterThan(0);
  });

  it("两个维度可叠加", () => {
    const rows = filterWebRows(ALL_WEB_ROWS, f("site", "intl"));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.kind === "site" && r.region === "intl")).toBe(true);
  });

  it("搜索命中名字 / 描述 / 风格特征 / 原型 key", () => {
    expect(filterWebRows(ALL_WEB_ROWS, f("all", "all", "落地")).length).toBeGreaterThan(0);
    expect(filterWebRows(ALL_WEB_ROWS, f("all", "all", "dark-tech"))).toHaveLength(2);
    expect(filterWebRows(ALL_WEB_ROWS, f("all", "all", "zzzz-不存在"))).toHaveLength(0);
    // 空搜索词必须放行全部，不能因为「没输入」就过滤掉东西
    expect(filterWebRows(ALL_WEB_ROWS, f("all", "all", ""))).toHaveLength(ALL_WEB_ROWS.length);
    // 搜索是子串匹配：拿第一条真实数据的标题片段去搜，必须至少命中它自己
    const some = ALL_WEB_ROWS[0];
    const frag = some.name.slice(0, Math.min(3, some.name.length));
    expect(filterWebRows(ALL_WEB_ROWS, f("all", "all", frag)).length, `片段 "${frag}" 一条都没命中`).toBeGreaterThan(0);
  });

  it("四语文案表四语齐全、键集完全一致", () => {
    //  刻意**不**断言 `toHaveLength(9)`：键数会随需求增长，
    // 写死就是埋一个自动对不上的陷阱（见 AGENTS.md「测试约定」）。
    // 键集完全一致才是这里真正要守的性质。
    const base = WEB_TEXT_KEYS;
    expect(base.length, "文案表空了，说明四语表被清空").toBeGreaterThan(0);
    for (const loc of ["zh", "en", "ja", "ko"] as const) {
      const table = WEB_TPL_TEXT[loc];
      expect(Object.keys(table).sort()).toEqual(base);
      for (const k of base) expect(table[k as WebTplTextKey].length).toBeGreaterThan(0);
    }
  });

  it("★ 每个键都真的被某个组件引用（不许有死文案）", () => {
    // 上一条只验「四语齐」，那恰好给死文案**盖章**：`library.web.hint`
    // 四语都写了、上面那条全过，但组件里从没引用过 —— 界面上从来没有这句提示。
    // 死文案编译不报错、测试不报错，四语一致性还替它背书。
    //
    // 所以这里反过来查：拿全部组件源码（.tsx/.ts，排除本测试与文案表自身），
    // 逐个键确认至少有一处出现。
    const dead = WEB_TEXT_KEYS.filter((k) => !COMPONENT_SRC.some((src) => src.includes(k)));
    expect(
      dead,
      `这些文案键定义了四语但没有任何组件引用，等于四份维护成本 + 零收益：${dead.join(", ")}`,
    ).toEqual([]);
  });

  it("webText 词典优先、词典没有才回落自带表", () => {
    const k: WebTplTextKey = "library.web.kind.site";
    // 词典里没有这批键 → 走自带表
    expect(translate("zh", k)).toBe(k);
    expect(webText("zh", (x) => translate("zh", x), k)).toBe(WEB_TPL_TEXT.zh[k]);
    expect(webText("en", (x) => translate("en", x), k)).toBe(WEB_TPL_TEXT.en[k]);
    // 词典里有值时优先用词典
    expect(webText("zh", () => "词典值", "ui.all")).toBe("词典值");
    // 两边都没有就原样返回 key
    expect(webText("zh", (x) => x, "不存在.key")).toBe("不存在.key");
  });
});
