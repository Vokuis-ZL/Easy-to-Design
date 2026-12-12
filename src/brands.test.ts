import { describe, it, expect } from "vitest";
import { BRANDS, BRAND_CATEGORIES, type BrandCategory } from "./brands";

/**
 * BRANDS 是纯数据表，但它会被 `src/lib/palette.ts` 的 fontFor() 直接拼进 CSS font-family，
 * 并一路流进六平台导出。所以两个字段必须守死：
 * - `font` 必须是**真的能加载**的字体栈，不能出现品牌专有字体名（没 @font-face ⇒ 回落 system-ui，纯污染）。
 * - `desc` 必须是完整句子（历史上被硬截断成 "anchored on a "，或干脆是空串 / "|"）。
 */

/** 品牌专有 / 未 @font-face 的字体名，黑名单命中即失败（小写子串匹配）。 */
const PROPRIETARY_FONTS = [
  // 已下线的专有定制体
  "copernicus",
  "sf pro",
  "sf pro display",
  "sf pro text",
  "bmw type",
  "bmwtypenext",
  "d-din",
  "abcdiatype",
  "cursorgothic",
  "waldenburg",
  "ferrarisans",
  "sentri display",
  "plain black",
  "super sans",
  "sohne",
  "neuehaasgrotesk",
  "neue haas",
  "haas groot",
  "haas grotesk",
  "airbnb cereal",
  "cereal vf",
  "binance nova",
  "binancenova",
  "coinbase display",
  "bugatti display",
  "cal sans",
  "avant-garde",
  "gt america",
  "tiempos",
  "frutiger",
  "oswald",
  "circular",
  "neo sans",
  "neue machina",
  "apercu",
  "gotham",
  "futura",
  "proxima",
  "unica",
  "maison neue",
  "basis grotesque",
  "graphik",
  "aktiv grotesque",
  "nimbus sans",
  "condensed",
];

/** 通用族结尾：font-family 列表必须以真实回退收尾，不能只写一个加载不到的名字。 */
const GENERIC_ENDINGS = ["sans-serif", "serif"];

const HEX = /^#[0-9a-fA-F]{6}$/;
const ids = BRANDS.map((b) => b.id);
const CATEGORIES = new Set<string>(BRAND_CATEGORIES.map((c) => c.id as string));

describe("BRANDS 数据表", () => {
  // 76 条真实品牌 + 40 条 Awesome LLM Apps 应用原型（`brands-llm.ts`）。
  // 锁死总数是刻意的：新增品牌必须同时想清楚它属于哪一份、以及会不会与已有 id 撞车。
  it("恰好 116 条", () => {
    expect(BRANDS).toHaveLength(116);
  });

  it("id 唯一", () => {
    expect(new Set(ids).size).toBe(BRANDS.length);
  });

  it("name 非空", () => {
    for (const b of BRANDS) expect(b.name.length, b.id).toBeGreaterThan(0);
  });

  describe("desc", () => {
    it("全部非空（历史上 10 条空串 + 12 条占位符 \"|\"）", () => {
      for (const b of BRANDS) expect(b.desc.trim().length, b.id).toBeGreaterThan(0);
      expect(BRANDS.filter((b) => !b.desc.trim() || b.desc.trim() === "|")).toEqual([]);
    });

    it("长度 55~110 字符", () => {
      for (const b of BRANDS) {
        expect(b.desc.length, b.id).toBeGreaterThanOrEqual(55);
        expect(b.desc.length, b.id).toBeLessThanOrEqual(110);
      }
    });

    it("是完整句子：以 . 结尾且不以空格收尾", () => {
      for (const b of BRANDS) {
        expect(b.desc.trimEnd(), b.id).toBe(b.desc);
        expect(b.desc, b.id).toMatch(/\.$/);
      }
    });

    it("没有句子中截断的痕迹（不以裸空格 / 逗号 / 半截词收尾）", () => {
      // 截断到 ≤110 时必须在从句或短语边界收尾：末词不能是虚词
      for (const b of BRANDS) {
        const last = b.desc.replace(/\.$/, "").split(/\s+/).pop()!.toLowerCase();
        expect(
          ["a", "an", "the", "of", "on", "in", "and", "or", "with", "to", "that", "where"],
          `${b.id} 末尾是虚词 "${last}"，说明被硬截断了`,
        ).not.toContain(last);
        expect(b.desc, b.id).not.toMatch(/[ ,;:—-]$/);
      }
    });

    it("全部是 ASCII（与 name 同语言，界面另有 g11n 层）", () => {
      for (const b of BRANDS) {
        expect(b.desc, b.id).toMatch(/^[\x20-\x7E]+$/);
      }
    });
  });

  describe("font", () => {
    it("不含任何品牌专有字体名", () => {
      for (const b of BRANDS) {
        const low = b.font.toLowerCase();
        for (const bad of PROPRIETARY_FONTS) {
          expect(low.includes(bad), `${b.id}: "${b.font}" 命中黑名单 "${bad}"`).toBe(false);
        }
      }
    });

    it("非空且是合法 font-family 列表（逗号分隔、至少两段、无空段）", () => {
      for (const b of BRANDS) {
        expect(b.font.trim(), b.id).not.toBe("");
        const parts = b.font.split(",").map((p) => p.trim());
        expect(parts.length, `${b.id}: "${b.font}" 至少要有两段回退`).toBeGreaterThanOrEqual(2);
        for (const p of parts) expect(p.length, `${b.id}: "${b.font}" 有空段`).toBeGreaterThan(0);
      }
    });

    it("每一段要么是通用族关键词，要么是合法的（可加引号的）字体标识", () => {
      for (const b of BRANDS) {
        for (const raw of b.font.split(",")) {
          const part = raw.trim();
          if (GENERIC_ENDINGS.includes(part.toLowerCase())) continue;
          const ok =
            /^[A-Za-z][A-Za-z0-9-]*$/.test(part) || // Helvetica / sans-serif
            /^'[^']+'$/.test(part) || // 'Segoe UI' / 'Songti SC'
            part === "-apple-system" || // 无引号的厂商关键字
            /^BlinkMacSystemFont$/.test(part);
          expect(ok, `${b.id}: 非法 font-family 段 "${part}"`).toBe(true);
        }
      }
    });

    it("以 sans-serif 或 serif 收尾", () => {
      for (const b of BRANDS) {
        const last = b.font.split(",").pop()!.trim().toLowerCase();
        expect(GENERIC_ENDINGS, `${b.id}: "${b.font}" 结尾是 "${last}"`).toContain(last);
      }
    });

    it("回退链里至少有一个真能加载的字族（通用族之外的本地 / 开源体）", () => {
      for (const b of BRANDS) {
        const real = b.font
          .split(",")
          .map((p) => p.trim().toLowerCase())
          .filter((p) => !GENERIC_ENDINGS.includes(p));
        expect(real.length, `${b.id}: "${b.font}" 没有非通用回退`).toBeGreaterThan(0);
      }
    });
  });

  describe("颜色与形状", () => {
    it("primary / bg / ink 都是 6 位十六进制", () => {
      for (const b of BRANDS) {
        expect(b.primary, b.id).toMatch(HEX);
        expect(b.bg, b.id).toMatch(HEX);
        expect(b.ink, b.id).toMatch(HEX);
      }
    });

    it("radius 是 0~64 的整数", () => {
      for (const b of BRANDS) {
        expect(Number.isInteger(b.radius), b.id).toBe(true);
        expect(b.radius, b.id).toBeGreaterThanOrEqual(0);
        expect(b.radius, b.id).toBeLessThanOrEqual(64);
      }
    });
  });

  describe("category / dark", () => {
    it("category 全部在 BrandCategory 联合类型内", () => {
      const allowed = new Set<BrandCategory>(BRAND_CATEGORIES.map((c) => c.id));
      for (const b of BRANDS) {
        expect(CATEGORIES.has(b.category), `${b.id}: 未知品类 "${b.category}"`).toBe(true);
        expect(allowed.has(b.category), b.id).toBe(true);
      }
    });

    it("dark 是 boolean", () => {
      for (const b of BRANDS) expect(typeof b.dark, b.id).toBe("boolean");
    });
  });
});