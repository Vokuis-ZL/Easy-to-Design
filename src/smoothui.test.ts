import { describe, it, expect } from "vitest";
import { SMOOTHUI, type SmoothItem } from "./smoothui";

/** 单文件产物体积红线：一条素材的 code 不得超过这个长度。 */
const MAX_CODE = 6000;

/** Ids of every snippet that violates the given rule; an empty array is the pass state. */
const bad = (fn: (s: SmoothItem) => boolean) => SMOOTHUI.filter(fn).map((s) => s.id);

describe("SmoothUI snippets", () => {
  it("ships 32-40 forms", () => {
    expect(SMOOTHUI.length).toBeGreaterThanOrEqual(32);
    expect(SMOOTHUI.length).toBeLessThanOrEqual(40);
  });

  it("has unique sm- prefixed ids", () => {
    expect(new Set(SMOOTHUI.map((s) => s.id)).size).toBe(SMOOTHUI.length);
    expect(bad((s) => !s.id.startsWith("sm-"))).toEqual([]);
  });

  it("keeps id, name and tags consistent", () => {
    for (const s of SMOOTHUI) {
      const kebab = s.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      expect(s.id).toBe("sm-" + kebab);
    }
  });

  it("embeds a <style> block in every snippet", () => {
    expect(bad((s) => !s.code.includes("<style>"))).toEqual([]);
  });

  it("never ships a <script> or an external URL", () => {
    expect(bad((s) => /<script/i.test(s.code))).toEqual([]);
    expect(bad((s) => s.code.includes("http://") || s.code.includes("https://"))).toEqual([]);
  });

  it("honours prefers-reduced-motion in every snippet", () => {
    expect(bad((s) => !s.code.includes("prefers-reduced-motion"))).toEqual([]);
  });

  it("is genuinely animated, not a static picture", () => {
    expect(bad((s) => !s.code.includes("@keyframes") && !s.code.includes("animation:"))).toEqual([]);
  });

  it("gives every snippet at least 3 search tags", () => {
    for (const s of SMOOTHUI) {
      expect(s.tags.trim().length).toBeGreaterThan(0);
      const tags = s.tags.split(",").map((t) => t.trim());
      expect(tags.length).toBeGreaterThanOrEqual(3);
      for (const t of tags) {
        expect(t).toBe(t.toLowerCase());
        expect(t).toMatch(/^[a-z0-9][a-z0-9-]*$/);
      }
    }
  });

  it("keeps every desc non-empty and at most 80 chars", () => {
    for (const s of SMOOTHUI) {
      expect(s.desc.trim().length).toBeGreaterThan(0);
      expect(s.desc.length).toBeLessThanOrEqual(80);
    }
  });

  it("keeps every snippet under the size budget", () => {
    for (const s of SMOOTHUI) {
      expect(s.code.length).toBeLessThanOrEqual(MAX_CODE);
    }
  });

  it("only runs animations from keyframes declared in the same snippet", () => {
    for (const s of SMOOTHUI) {
      const declared = new Set(
        [...s.code.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map((m) => m[1]),
      );
      const used = new Set([...s.code.matchAll(/animation:\s*([A-Za-z0-9_-]+)/g)].map((m) => m[1]));
      for (const name of used) {
        if (name === "none") continue;
        expect(declared).toContain(name);
      }
    }
  });
});
