/**
 * 标尺厚度（像素）。h 的高、v 的宽、角的边长、以及「画框标题会不会被尺切掉」
 * 全部由这一个值决定。
 *
 *  为什么从 CSS 搬到这里当单一真相：
 *   原来 `--ruler-t:16px` 只写在 `ui/canvas.css` 的 `.etd-ruler` 上。
 *   于是「尺有多厚」这件事在 TS 侧**根本拿不到** —— 想判断某个画框标题
 *   会不会掉进尺的遮挡带里，只能在组件里再写一个字面量 16，
 *   那就是 AGENTS.md 反复警告的第二份真相（改厚度时必然漏一处）。
 *   现在 CSS 侧改成由 `Rulers.tsx` 内联注入，**TS 是唯一出处**。
 */
export const RULER_T = 16

/**
 * 某个画框标题会不会被顶部标尺切掉。
 *
 * 背景：标尺是 `position:absolute; inset:0` 的整块 chrome，`z-index` 高于
 * `.etd-world`（AGENTS.md 景深：尺要盖住画布内容，和 Figma 一样内容从尺下滚过）。
 * 但画框标题虽然也是 chrome，却关在 `.etd-world` 的层叠上下文里
 * （`transform` 会创建上下文），于是**逃不出尺的下面** ——
 * 画布最上排那一屏的标题会被横条切掉上半截（用户实测截图里可见）。
 *
 * 为什么是「藏起来」而不是「把尺挪开」：
 *   挪尺要改 `.etd-world` 的原点，而世界原点与 `toWorld()`、
 *   标尺刻度三者必须严格对齐（AGENTS.md「三套坐标系」与标尺章节都守着这条），
 *   动它就是动整套最易错的坐标数学。而标尺盖住内容本来就是设计意图，
 *   真正需要让位的只有这一小块 chrome —— 藏掉它既安全又不损失任何能力
 *   （顶栏的屏幕页签一直显示当前屏名）。
 *
 * @param labelWorldY 标题上沿的世界 y（已含它在画框内的偏移）
 * @param viewY 画布纵向平移
 * @param zoom 画布缩放
 */
export function labelUnderRuler(labelWorldY: number, viewY: number, zoom: number): boolean {
  return viewY + labelWorldY * zoom < RULER_T
}

/**
 * 画布标尺的**纯计算**：刻度间隔 / 刻度集 / 指针标记的位置 / 标尺厚度。
 *
 * 为什么单独成文件：jsdom 没有布局，`getComputedStyle` 读不到外部样式表，
 * 在组件里写样式断言必然恒绿（AGENTS.md「组件改动的测试边界」）。
 * 标尺这套东西**除了数学没有别的**，所以数学必须能被 vitest 直接覆盖，
 * 组件只负责把算出来的像素摆到 DOM 上。
 *
 *  坐标系（本文件只认这一套，绝不引入第四套）：
 *
 *     屏幕（stage 内相对像素） = 世界 × view.z + view.x
 *
 *   它不是我推的，是从 `Canvas.tsx` 里 `.etd-world` 的实际变换抄下来的 ——
 *   那一行写的是
 *
 *     style={{ transform: "translate(" + view.x + "px," + view.y + "px) scale(" + view.z + ")" }}
 *
 *   且 `src/ui/canvas.css` 的 `.etd-world` 声明了 `transform-origin:0 0`，
 *   基线里 `.etd-world` 又是 `position:absolute; left:0; top:0`，
 *   于是「世界坐标 → stage 内像素」恒等于 `world * z + view.x`，
 *   与元素在不在 `.etd-world` 子树里无关。
 *   同一个文件里的 `toWorld()` 就是它的逆：
 *
 *     { x: (cx - r.left - view.x) / view.z, y: (cy - r.top - view.y) / view.z }
 *
 *   所以本文件里的 `rulerMarker()` / `rulerWorldOf()` 与 `toWorld()` 是**同一对
 *   互逆函数**，不是「大概差不多」的近似 —— 标尺的指针标记与画布的命中判定
 *   用的是同一条代数，包括 stage 那 1px 描边带来的既有偏差（不在这里修，
 *   修了标尺就会与命中判定分家）。
 */

/** 一根刻度。 */
export interface RulerTick {
  /** 世界坐标（主刻度一定是 `step` 的整数倍） */
  world: number
  /**
   * 屏幕像素，**不含** view 平移。
   * 刻度层整体被 `translate(view.x)` 推走，所以这里的值可以直接当
   * `left` / `top` 用：最终屏幕位置 = `at + view.x`（x 轴），
   * 也就是 `rulerMarker()`。拆成两层是因为平移**每帧都在变**，
   * 放进 CSS transform 就只是一次合成，而写进每个刻度的 style 会触发上百次重排。
   */
  at: number
  /** 主刻度（带数字）。次刻度是 `step/4` 的细分，只有一根短头发丝线。 */
  major: boolean
}

/** 相邻主刻度的屏幕间距下限：再密就读不出「这是两个不同的数」。 */
const MIN_PX = 56
/**
 * 屏幕间距上限。
 *
 *  这个数不是随手取的：主阶梯（见 LADDER）相邻项的**最坏比值是 2.5**
 * （8→20、80→200…），所以「刚好跨过下限的那一项」最坏会落在 2.5 × 56 = 140。
 * 上限一旦小于 2.5 × 下限，阶梯法就可能给出越界间距 —— 那种调用方要显式传参
 * （会走 `rulerStep` 末尾的退化分支），默认区间则恒成立。
 */
const MAX_PX = 140
/** 次刻度只有拉到这么多屏幕 px 才画。低于 ~6px 一排刻度就是一片灰糊，反而更脏。 */
const MINOR_PX = 6
/** 一个主刻度切成几份（次刻度 = step/SUB）。 */
const SUB = 4
/**
 * 刻度数上限。
 * 参数离谱时（视口巨大 + 退化步长）宁可少画，也不要在一帧里塞几千个 DOM 节点 ——
 * 标尺是装饰，卡住画布的代价远大于少几根线。
 */
const MAX_TICKS = 600

/**
 * `zoom` 的兜底。
 *
 * 0 / NaN / 负数会让 `s * z` 恒 0（阶梯判定全过）、`Math.ceil(lo / z)` 成 Infinity
 * （生成刻度时死循环）。视图层已经把 zoom 夹在 [MIN_Z, MAX_Z]，
 * 但纯函数不该假设调用方守规矩 —— 标尺崩掉的表现是「画布上多一堆 NaN 定位的线」。
 */
const zsafe = (zoom: number) => (Number.isFinite(zoom) && zoom > 0 ? zoom : 1)

/**
 * 主刻度阶梯 = `4 × {1,2,5} × 10ⁿ`（4, 8, 20, 40, 80, 200, …）。
 *
 *  为什么不是普通的 1/2/5 阶梯：画布坐标是 **4dp 网格**（AGENTS.md 硬性不变量 4），
 *   一根与网格对不上的标尺比没有标尺更糟 —— 用户会拿它当对齐依据，
 *   于是「标尺说 100、网格在 96」变成一个查不出出处的神秘偏移。
 *   所以阶梯整体乘 4：**每一项都是 4 的倍数**（8、12、20 这类「修正过的」数全都不出现），
 *   同时相邻比值仍是 1 / 2 / 2.5，视觉上照旧是「整数感」的刻度。
 *   n 取到 12 是为了让 0.25× 缩放下仍然够用（0.25 × 4×10¹² 远超任何视口）。
 */
const LADDER: number[] = (() => {
  const out: number[] = []
  for (let n = 0; n <= 12; n++) for (const m of [1, 2, 5]) out.push(SUB * m * 10 ** n)
  return out
})()

/**
 * 刻度间隔：选一个世界步长，使相邻主刻度的**屏幕**间距落进可读区间。
 *
 * 算法两步：
 * 1. 沿 `LADDER`（4 × 1/2/5 × 10ⁿ）从小到大找第一项 `s`，使 `s × zoom ≥ minPx`
 *    —— 即「再密就挤了」的第一档；
 * 2. 那一项若越过 `maxPx`（只有调用方给了比 2.5 倍还窄的区间才会发生），
 *    退化成「取屏幕间距刚好 ≥ minPx 的那个 4 的倍数」：让「好看」给可读性让路，
 *    但**绝不**让位的是「4 的倍数」这一条。
 *
 * 返回值恒为 4 的正倍数（`ruler.test.ts` 在 [0.25, 3] 全域扫过一遍），
 * 且 zoom 为 0 / NaN / 负数时也不会返回 0、NaN 或负数。
 */
export function rulerStep(zoom: number, minPx: number = MIN_PX, maxPx: number = MAX_PX): number {
  const z = zsafe(zoom)
  const lo = Number.isFinite(minPx) && minPx > 0 ? minPx : MIN_PX
  const hi = Number.isFinite(maxPx) && maxPx > 0 ? maxPx : MAX_PX
  for (const s of LADDER) {
    const px = s * z
    if (px < lo) continue
    // 落在区间内就用它；越界说明区间比阶梯的 2.5 倍比值还窄 → 走退化分支
    if (px <= hi) return s
    break
  }
  // 退化：仍然是 4 的倍数（网格一致），下限优先（可读性优先于上限）
  return Math.ceil(lo / (z * SUB)) * SUB
}

/**
 * 覆盖 `[worldFrom, worldTo]` 这段可视世界范围所需的全部刻度。
 *
 *  对齐到 **step 的整数倍**，而不是从 `worldFrom` 起每 step 一个 ——
 *   后者会让刻度随平移一路漂移（画布一动，数字对不上坐标），是标尺最经典的 bug。
 *   `Math.ceil(from / step)` 对负坐标同样正确（-500 / 80 → ceil(-6.25) = -6 → -480）。
 *
 * `step` 必须来自 `rulerStep()`（4 的倍数），这样 `step / SUB` 是整数，
 * 下标乘法不会累积浮点误差。
 */
export function rulerTicks(worldFrom: number, worldTo: number, zoom: number, step: number): RulerTick[] {
  const out: RulerTick[] = []
  if (!Number.isFinite(worldFrom) || !Number.isFinite(worldTo) || worldTo <= worldFrom) return out
  const z = zsafe(zoom)
  const s = Number.isFinite(step) && step > 0 ? step : rulerStep(z)
  const minor = s / SUB
  // 次刻度拉开不到 6px 就不画：一排 2px 间距的灰线是噪声，不是信息
  const withMinor = minor * z >= MINOR_PX
  const push = (world: number, major: boolean) => {
    if (out.length >= MAX_TICKS) return
    out.push({ world, at: world * z, major })
  }
  for (let i = Math.ceil(worldFrom / s); i * s <= worldTo; i++) push(i * s, true)
  if (withMinor) {
    for (let i = Math.ceil(worldFrom / minor); i * minor <= worldTo; i++) {
      if (i % SUB === 0) continue // 已经是主刻度了，别画两遍
      push(i * minor, false)
    }
  }
  // 上面两个循环是分开的，次刻度排在主刻度后面 —— 按屏幕位置归一次序，
  // 组件里就不用再排（DOM 顺序也是绘制顺序，同类刻度挨着更利于浏览器的样式缓存）
  out.sort((a, b) => a.at - b.at)
  return out
}

/**
 * 世界坐标 → 标尺条内的屏幕像素（与 `RulerTick.at` 差一个 view 平移）。
 *
 * 这就是 `.etd-world` 那条 `translate + scale` 的正变换，见文件头。
 * `rulerMarker(tick.world, view.x, zoom) === tick.at + view.x` —— 有测试钉着。
 */
export function rulerMarker(world: number, viewX: number, zoom: number): number {
  return world * zsafe(zoom) + (Number.isFinite(viewX) ? viewX : 0)
}

/**
 * 屏幕像素（相对 stage 左上角）→ 世界坐标 = `rulerMarker` 的逆。
 *
 * 与 `Canvas.tsx` 的 `toWorld()` 同一条代数；单独导出是为了让指针标记
 * 也走**这一份纯函数**（而不是在组件里手写一遍除法 —— 那正是会漂移的地方）。
 */
export function rulerWorldOf(screenPx: number, viewX: number, zoom: number): number {
  return (screenPx - (Number.isFinite(viewX) ? viewX : 0)) / zsafe(zoom)
}
