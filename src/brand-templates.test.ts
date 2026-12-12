import { describe, it, expect } from "vitest";
import { BRANDS } from "./brands";
import { PARTS } from "./data";
import { LUCIDE_NAMES } from "./lucide/icons";
import { BRAND_TPLS, type BrandTpl } from "./brand-templates";
import { sanitizeStyleColor } from "./lib/spec";

const DESKTOP = { w: 1280, h: 800 } as const;
const PHONE = { w: 412, h: 892 } as const;

/** 我们自己定的映射：开发者工具类走桌面，消费 / 品牌类走手机。 */
const DESKTOP_IDS = [
  "linear-issues",
  "vercel-deploy",
  "cursor-ide",
  "figma-canvas",
  "notion-doc",
  "stripe-checkout",
  "dji-storefront",
  "emerald-landing",
  "emerald-dash",
  "emerald-docs",
  "clickhouse-landing",
  "clickhouse-console",
  "clickhouse-docs",
  "supabase-landing",
  "supabase-dashboard",
  "supabase-docs",
  "shopify-admin",
  "shopify-orders",
] as const;

const PHONE_IDS = [
  "raycast-launcher",
  "slack-workspace",
  "framer-site",
  "airbnb-stay",
  "spotify-home",
  "apple-product",
  "nike-run",
  "coinbase-trade",
  "claude-chat",
  "bmw-model",
  "shopify-storefront",
  "revolut-home",
  "revolut-exchange",
  "revolut-activity",
  "mistral-chat",
  "mistral-history",
  "mistral-explore",
  "ps-store",
  "ps-detail",
  "ps-library",
  "bmw-m-lineup",
  "bmw-m-config",
  "bmw-m-testdrive",
  "verge-feed",
  "verge-article",
  "verge-topics",
] as const;

const brandIds = BRANDS.map((b) => b.id);
const partKinds = new Set(PARTS.map((p) => p.kind));
const iconNames = new Set(LUCIDE_NAMES);

const byId = new Map(BRAND_TPLS.map((t) => [t.id, t]));

describe("BRAND_TPLS", () => {
  it("恰好 44 套", () => {
    expect(BRAND_TPLS).toHaveLength(44);
  });

  it("brandId 全部存在于 BRANDS", () => {
    for (const t of BRAND_TPLS) expect(brandIds).toContain(t.brandId);
  });

  it("id 唯一", () => {
    expect(new Set(BRAND_TPLS.map((t) => t.id)).size).toBe(BRAND_TPLS.length);
  });

  it("icon 全部存在于 LUCIDE_NAMES", () => {
    for (const t of BRAND_TPLS) expect(iconNames.has(t.icon), t.id).toBe(true);
  });

  it("所有 kind 都在 PARTS 里", () => {
    for (const t of BRAND_TPLS)
      for (const it2 of t.items) expect(partKinds.has(it2.kind), `${t.id}:${it2.kind}`).toBe(true);
  });

  it("坐标全部落在 4dp 网格上", () => {
    for (const t of BRAND_TPLS)
      for (const i of t.items) {
        expect(i.x % 4, `${t.id} x=${i.x}`).toBe(0);
        expect(i.y % 4, `${t.id} y=${i.y}`).toBe(0);
        expect(i.w % 4, `${t.id} w=${i.w}`).toBe(0);
        expect(i.h % 4, `${t.id} h=${i.h}`).toBe(0);
      }
  });

  it("没有组件越出屏边界", () => {
    for (const t of BRAND_TPLS)
      for (const i of t.items) {
        expect(i.x, t.id).toBeGreaterThanOrEqual(0);
        expect(i.y, t.id).toBeGreaterThanOrEqual(0);
        expect(i.x + i.w, `${t.id} ${i.kind} right`).toBeLessThanOrEqual(t.w);
        expect(i.y + i.h, `${t.id} ${i.kind} bottom`).toBeLessThanOrEqual(t.h);
      }
  });

  it("每套至少 8 个组件", () => {
    for (const t of BRAND_TPLS) expect(t.items.length, t.id).toBeGreaterThanOrEqual(8);
  });

  it("desc 非空且不超过 110 字符", () => {
    for (const t of BRAND_TPLS) {
      expect(t.desc.length, t.id).toBeGreaterThan(0);
      expect(t.desc.length, t.id).toBeLessThanOrEqual(110);
    }
  });

  it("name 与 bg 非空", () => {
    for (const t of BRAND_TPLS) {
      expect(t.name.length, t.id).toBeGreaterThan(0);
      expect(t.bg, t.id).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("十八家桌面模板走 1280x800", () => {
    expect(DESKTOP_IDS).toHaveLength(18);
    for (const id of DESKTOP_IDS) {
      const t = byId.get(id);
      expect(t, id).toBeDefined();
      expect(t!.w, id).toBe(DESKTOP.w);
      expect(t!.h, id).toBe(DESKTOP.h);
    }
  });

  it("二十六家手机模板走 412x892", () => {
    expect(PHONE_IDS).toHaveLength(26);
    for (const id of PHONE_IDS) {
      const t = byId.get(id);
      expect(t, id).toBeDefined();
      expect(t!.w, id).toBe(PHONE.w);
      expect(t!.h, id).toBe(PHONE.h);
    }
  });

  it("桌面 / 手机两组合起来正好覆盖 44 套", () => {
    expect(DESKTOP_IDS.length + PHONE_IDS.length).toBe(BRAND_TPLS.length);
    const ids = new Set<string>([...DESKTOP_IDS, ...PHONE_IDS]);
    expect(ids.size).toBe(44);
    for (const t of BRAND_TPLS) expect(ids.has(t.id), t.id).toBe(true);
  });

  it("屏尺寸只有 1280x800 与 412x892 两种", () => {
    const ok: BrandTpl[] = [];
    for (const t of BRAND_TPLS)
      if (
        (t.w === DESKTOP.w && t.h === DESKTOP.h) ||
        (t.w === PHONE.w && t.h === PHONE.h)
      )
        ok.push(t);
    expect(ok).toHaveLength(44);
  });

  it("text 控制在 24 字符内", () => {
    for (const t of BRAND_TPLS)
      for (const i of t.items)
        expect(i.text.length, `${t.id}:${i.text}`).toBeLessThanOrEqual(24);
  });

  it("DJI：品牌条目存在、雾灰画布、桌面 1280x800、9~13 个组件、全在 4dp 网格内、且主视觉是纯黑 hero", () => {
    const t = byId.get("dji-storefront");
    expect(t).toBeDefined();
    expect(brandIds).toContain(t!.brandId);
    expect(t!.name).toBe("DJI Storefront");
    expect(t!.bg).toBe("#EDEDED");
    expect(t!.w).toBe(DESKTOP.w);
    expect(t!.h).toBe(DESKTOP.h);
    expect(t!.items.length).toBeGreaterThanOrEqual(9);
    expect(t!.items.length).toBeLessThanOrEqual(13);
    expect(iconNames.has(t!.icon), t!.icon).toBe(true);
    // 纯黑 hero：断言「存在一个 style 为纯黑的 bg 条目」，比断言具体组件数更稳
    const blackHeroes = t!.items.filter(
      (i) => i.kind === "bg" && typeof i.style === "string" && sanitizeStyleColor(i.style).toLowerCase() === "#000000",
    );
    expect(blackHeroes.length).toBeGreaterThanOrEqual(1);
    for (const i of t!.items) {
      expect(partKinds.has(i.kind), i.kind).toBe(true);
      expect(i.x % 4).toBe(0);
      expect(i.y % 4).toBe(0);
      expect(i.w % 4).toBe(0);
      expect(i.h % 4).toBe(0);
      expect(i.x).toBeGreaterThanOrEqual(0);
      expect(i.y).toBeGreaterThanOrEqual(0);
      expect(i.x + i.w).toBeLessThanOrEqual(t!.w);
      expect(i.y + i.h).toBeLessThanOrEqual(t!.h);
    }
  });
});
