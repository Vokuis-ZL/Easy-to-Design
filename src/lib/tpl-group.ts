/**
 * 模板 Tab 的用途分组。
 *
 * 由模板 id 前缀派生，不另维护映射表（新增模板只要 id 守命名约定就自动落组）：
 * - `t-a-*` 登录注册 / `t-c-*` 电商交易 / `t-n-*` 内容媒体 /
 *   `t-d|w|s-*` 效率工具 / 其余单段 `t-*`（早期 20 套）归基础。
 * 纯函数、无 React 依赖，可被 vitest 直接覆盖。
 */

export type TplCatFilter = "all" | "base" | "auth" | "shop" | "content" | "tool";

export type TplCat = Exclude<TplCatFilter, "all">;

export const TPL_CAT_ORDER: TplCat[] = ["base", "auth", "shop", "content", "tool"];

/** 分组筛选 chip 的 g11n 键：`library.tplcat.<cat>`（`all` 复用既有 `ui.all`）。 */
export const tplCatKey = (cat: TplCat): string => "library.tplcat." + cat;

export function tplCatOf(id: string): TplCat {
  const seg = (id || "").split("-");
  if (seg.length < 3 || seg[0] !== "t") return "base";
  switch (seg[1]) {
    case "a":
      return "auth";
    case "c":
      return "shop";
    case "n":
      return "content";
    case "d":
    case "w":
    case "s":
      return "tool";
    default:
      return "base";
  }
}

export interface TplLike {
  id: string;
  name: string;
  desc: string;
}

/**
 * 模板筛选：分组 × 搜索词（与 `filterWebRows` 同一条纪律：先分组、再搜索）。
 * 搜索命中的字段与模板 Tab 现有行为一致（name + desc + id）。
 */
export function filterTpls<T extends TplLike>(tpls: readonly T[], q: string, cat: TplCatFilter): T[] {
  const s = q.trim().toLowerCase();
  return tpls.filter((x) => {
    if (cat !== "all" && tplCatOf(x.id) !== cat) return false;
    if (!s) return true;
    return (x.name + " " + x.desc + " " + x.id).toLowerCase().includes(s);
  });
}
