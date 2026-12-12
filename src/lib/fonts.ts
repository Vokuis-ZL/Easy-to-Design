/**
 * Font registry — the single truth for which fonts a design may use.
 *
 * ── Scope, stated up front because it is the whole design decision ──
 * Every face here is **preview-only**. Nothing in this file is ever written into exported
 * code, and that is deliberate rather than an unfinished feature:
 *
 *   · On Android / iOS / Flutter these faces do not exist. Emitting `FontFamily("Outfit")`
 *     compiles fine and then silently falls back at runtime, so the user cannot tell
 *     "we chose this" from "it broke".
 *   · On web / plain-HTML export it is **equally** broken, which is the part that is easy
 *     to miss: the exporter emits source files, it does not copy `public/fonts/*.woff2`
 *     into the output. A stylesheet naming a font that was never shipped renders in the
 *     fallback and looks like the export is lying.
 *
 * So the mapping from "font the user picked" to "name in the output" is the same for all
 * 19 rows: **emit nothing, keep the platform default.** `tokens.ts` already does exactly
 * that (`DEFAULT_SANS` plus the brand path), so exported output is byte-identical whether
 * or not a face is chosen. A per-platform lookup table would have been 19 rows of `null`
 * pretending to be a feature.
 *
 * What the picker *does* give the user is a real, visible choice in the editor: they design
 * with Outfit and the canvas shows Outfit. The trade is "WYSIWYG in the editor, honest
 * output on the platform", which is the only honest option available while the exporter
 * does not embed font binaries.
 *
 * ── The CJK caveat, stated once so nobody re-discovers it ──
 * Not one of these faces ships Chinese glyphs — they are Latin/Greek/Cyrillic faces. Every
 * web stack therefore ends in a CJK fallback, so Chinese text renders in the system face
 * while Latin runs in the picked one. That is correct web-font behaviour and it is what the
 * user sees; it is **not** a bug to be "fixed" by dropping the font from the list.
 *
 * ── Loading ──
 * Files live in `public/fonts/`, referenced by URL rather than inlined as base64. That is
 * load-bearing: a CSS `@font-face` is fetched only when rendered text actually needs it, so
 * a design that never picks Outfit never downloads it. Inlining would put all 452KB into
 * the first-paint stylesheet — the repo sets `assetsInlineLimit` very high on purpose, so
 * Vite would happily do exactly that — and tax every launch for a feature most documents
 * never touch.
 */

/** How a face is used. Drives grouping in the dropdown and the platform fallback. */
export type FontCategory = "sans" | "display" | "mono";

export interface FontEntry {
  /** Stable id. This is what lands in `Doc`, so never rename one without a migration. */
  id: string;
  /** Shown in the dropdown, and rendered *in this face* so the choice is visual. */
  name: string;
  category: FontCategory;
  /**
   * CSS stack for the ETD canvas preview.
   *
   * Always ends in a generic family plus a CJK fallback — see the file header on why.
   */
  web: string;
}

/**
 * Appended to every web stack so Chinese text still renders.
 *
 * PingFang SC (Apple) → Microsoft YaHei (Windows) → Noto Sans SC (Android/Linux) →
 * generic sans. Order matters: platform-native first so CJK gets the system-hinted face.
 */
const CJK_FALLBACK =
  "'PingFang SC','Microsoft YaHei','Noto Sans SC','Source Han Sans SC',system-ui,sans-serif"

/**
 * The 15 faces in `vendor/fonts/`, plus the four ETD already had.
 *
 * The four pre-existing ids (`roboto` / `serif` / `flex` / `system`) are **load-bearing**:
 * `roboto` in particular is the literal value `sample.ts` and `store/persist.ts` write
 * into every document, and `node.test.tsx` asserts `fontFor({ font: "roboto" })` contains
 * `Roboto`. Renaming it to something prettier would silently restyle every saved project,
 * so the id matches what is already on disk.
 */
export const FONTS: FontEntry[] = [
  // ── the pre-existing four ──────────────────────────────────────────────
  {
    id: "roboto",
    name: "Roboto",
    category: "sans",
    web: "Roboto,system-ui,-apple-system,sans-serif",
  },
  {
    id: "serif",
    name: "Roboto Serif",
    category: "sans",
    web: "'Roboto Serif',Georgia,serif",
  },
  {
    id: "flex",
    name: "Roboto Flex",
    category: "sans",
    web: "'Roboto Flex',Roboto,system-ui,sans-serif",
  },
  {
    id: "system",
    name: "System UI",
    category: "sans",
    web: "system-ui,-apple-system,sans-serif",
  },

  // ── vendor/fonts ───────────────────────────────────────────────────────
  {
    id: "archivo",
    name: "Archivo",
    category: "sans",
    web: "'Archivo'," + CJK_FALLBACK,
  },
  {
    id: "bricolage-grotesque",
    name: "Bricolage Grotesque",
    category: "display",
    web: "'Bricolage Grotesque'," + CJK_FALLBACK,
  },
  {
    id: "dm-sans",
    name: "DM Sans",
    category: "sans",
    web: "'DM Sans'," + CJK_FALLBACK,
  },
  {
    id: "figtree",
    name: "Figtree",
    category: "sans",
    web: "'Figtree'," + CJK_FALLBACK,
  },
  {
    id: "hanken-grotesk",
    name: "Hanken Grotesk",
    category: "sans",
    web: "'Hanken Grotesk'," + CJK_FALLBACK,
  },
  {
    id: "instrument-sans",
    name: "Instrument Sans",
    category: "sans",
    web: "'Instrument Sans'," + CJK_FALLBACK,
  },
  {
    id: "manrope",
    name: "Manrope",
    category: "sans",
    web: "'Manrope'," + CJK_FALLBACK,
  },
  {
    id: "onest",
    name: "Onest",
    category: "sans",
    web: "'Onest'," + CJK_FALLBACK,
  },
  {
    id: "outfit",
    name: "Outfit",
    category: "sans",
    web: "'Outfit'," + CJK_FALLBACK,
  },
  {
    id: "oxanium",
    name: "Oxanium",
    category: "display",
    web: "'Oxanium'," + CJK_FALLBACK,
  },
  {
    id: "plus-jakarta-sans",
    name: "Plus Jakarta Sans",
    category: "sans",
    web: "'Plus Jakarta Sans'," + CJK_FALLBACK,
  },
  {
    id: "schibsted-grotesk",
    name: "Schibsted Grotesk",
    category: "sans",
    web: "'Schibsted Grotesk'," + CJK_FALLBACK,
  },
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    category: "display",
    web: "'Space Grotesk'," + CJK_FALLBACK,
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    category: "mono",
    web: "'JetBrains Mono',ui-monospace,Consolas,monospace",
  },
  {
    id: "geist-mono",
    name: "Geist Mono",
    category: "mono",
    web: "'Geist Mono',ui-monospace,Consolas,monospace",
  },
]

const BY_ID = new Map(FONTS.map((f) => [f.id, f]))

/** The face a document gets when nothing is chosen. Also the id `M3Theme.font` starts at. */
export const DEFAULT_FONT_ID = "roboto"

/**
 * Resolve a stored font id to its preview stack.
 *
 * Unknown ids fall back to Roboto rather than to `undefined`: `M3Theme.font` is a plain
 * `string`, so a hand-edited or future-version document can carry anything, and a missing
 * family would otherwise collapse the whole design to the inherited UI font.
 */
export function fontStack(id: string | null | undefined): string {
  if (!id) return fontStack(DEFAULT_FONT_ID)
  return BY_ID.get(id)?.web ?? fontStack(DEFAULT_FONT_ID)
}

/** True when `id` names a face in the registry. Used by tests and by the picker. */
export function isKnownFont(id: string): boolean {
  return BY_ID.has(id)
}
