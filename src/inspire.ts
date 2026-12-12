/**
 * galaxy 素材代码的**按分类懒加载**入口。
 *
 * ── 为什么不再是静态 import ───────────────────────────────────────────────
 * 原来这里静态 import 11 个 `src/galaxy/d_*.ts`（原始数据 12.3MB），于是
 * **整份素材库被内联进首屏 main chunk**：实测 14.33MB 里 12.1MB 是 galaxy，
 * 应用自身代码只有 1.23MB。而这些素材**只在画布上真的放了 `html` kind 组件、
 * 且它带 `htmlId` 时才需要** —— 面板早已不提供入口（见 `components/Library.tsx`），
 * 只有旧工程里存下来的组件还要渲染。
 *
 * 现在改成：`galaxyCode(id)` 仍是**同步** API（渲染期不能 await），但它只读
 * 已加载的缓存；`ensureGalaxy(ids)` 异步按分类拉 chunk。首屏一个字节的素材都不含。
 *
 * ── 三条不能破的约定 ─────────────────────────────────────────────────────
 * 1. **净化仍是唯一闸口**：每个 chunk 加载时逐条过 `sanitizeSnippet()`，
 *    不变量 6 / 12（无 script、无外链、带 prefers-reduced-motion）照旧成立。
 * 2. **`galaxyCode` 语义不变**：命中返回净化后的代码，未加载返回 `""` ——
 *    与原来「id 不存在」是同一个返回值，调用方的空值分支不用改。
 * 3. **分类索引也懒加载**：`galaxy/cats.ts`（161KB）同样不进首屏，
 *    只有真的要解析 id 时才拉。
 */
import { SVGFX } from "./fx";
import { SMOOTHUI } from "./smoothui";
import { sanitizeSnippet } from "./lib/snippet";

/** 分类 → 动态 import。Vite 会把每个 `import()` 拆成独立 chunk。 */
const LOADERS: Record<string, () => Promise<Record<string, string>>> = {
  buttons: () => import("./galaxy/d_buttons").then((m) => m.D_BUTTONS),
  cards: () => import("./galaxy/d_cards").then((m) => m.D_CARDS),
  checkboxes: () => import("./galaxy/d_checkboxes").then((m) => m.D_CHECKBOXES),
  forms: () => import("./galaxy/d_forms").then((m) => m.D_FORMS),
  inputs: () => import("./galaxy/d_inputs").then((m) => m.D_INPUTS),
  loaders: () => import("./galaxy/d_loaders").then((m) => m.D_LOADERS),
  notifications: () => import("./galaxy/d_notifications").then((m) => m.D_NOTIFICATIONS),
  patterns: () => import("./galaxy/d_patterns").then((m) => m.D_PATTERNS),
  radios: () => import("./galaxy/d_radios").then((m) => m.D_RADIOS),
  toggles: () => import("./galaxy/d_toggles").then((m) => m.D_TOGGLES),
  tooltips: () => import("./galaxy/d_tooltips").then((m) => m.D_TOOLTIPS),
};

/** 已净化完成的代码缓存：id → code。空串表示「查过了，确实没有」。 */
const CACHE = new Map<string, string>();
/** 分类 → 加载中的 Promise。同一分类并发只拉一次。 */
const PENDING = new Map<string, Promise<void>>();

let catIndex: Promise<Record<string, string>> | null = null;
function cats(): Promise<Record<string, string>> {
  if (!catIndex) catIndex = import("./galaxy/cats").then((m) => m.CAT_OF);
  return catIndex;
}

/** `sx-` / `sm-` 两族体积小（合计 < 80KB）且是数组结构，保留静态 import。 */
function staticCode(id: string): string | null {
  if (id.slice(0, 3) === "sx-") {
    const f = SVGFX.find((x) => x.id === id);
    return f ? sanitizeSnippet(f.code) : "";
  }
  if (id.slice(0, 3) === "sm-") {
    const f = SMOOTHUI.find((x) => x.id === id);
    return f ? sanitizeSnippet(f.code) : "";
  }
  return null;
}

function loadCat(cat: string): Promise<void> {
  const hit = PENDING.get(cat);
  if (hit) return hit;
  const loader = LOADERS[cat];
  if (!loader) return Promise.resolve();
  const p = loader().then((tbl) => {
    for (const id of Object.keys(tbl)) CACHE.set(id, sanitizeSnippet(tbl[id]));
  });
  PENDING.set(cat, p);
  return p;
}

/**
 * 同步取素材代码。**渲染期安全**（不 await）。
 *
 * 未加载时返回 `""` —— 与「id 不存在」同一个返回值，所以调用方不需要区分
 * 「还没加载」和「没有这条」。要真正拿到代码，先 `await ensureGalaxy([id])`。
 */
export function galaxyCode(id: string): string {
  if (!id) return "";
  const s = staticCode(id);
  if (s !== null) return s;
  return CACHE.get(id) ?? "";
}

/** 该 id 的代码是否已经可用（缓存命中，或它属于静态族）。 */
export function galaxyReady(id: string): boolean {
  if (!id) return true;
  if (staticCode(id) !== null) return true;
  return CACHE.has(id);
}

/**
 * 确保这些 id 所属的分类已加载。**幂等、可并发、已加载的分类不会重复拉。**
 *
 * 未知 id（不在索引里）静默跳过 —— 与原来「11 个表都查不到就返回空串」等价。
 */
export async function ensureGalaxy(ids: readonly string[]): Promise<void> {
  const want = ids.filter((id) => id && !galaxyReady(id) && staticCode(id) === null);
  if (!want.length) return;
  const idx = await cats();
  const catsToLoad = new Set<string>();
  for (const id of want) {
    const cat = idx[id];
    /** 索引里没有 = 这条素材不存在，缓存空串免得每次都重查索引。 */
    if (cat) catsToLoad.add(cat);
    else CACHE.set(id, "");
  }
  await Promise.all([...catsToLoad].map(loadCat));
}

/** 一次性加载全部 11 个分类。给导出 / 全量校验这类「什么都要」的场景用。 */
export async function ensureGalaxyAll(): Promise<void> {
  await Promise.all(Object.keys(LOADERS).map(loadCat));
}
