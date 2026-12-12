# DESIGN_RULES.md — ETD 的界面约束

给编码 Agent 看的**可执行**约束，不是风格指南。每条规则都注明**出处**（`vendor/` 里有原文）
和**谁在守**（机器守卫 / 人工）。没有守具的规则标注为「人工」—— 那表示它靠自觉，不要假装它被自动化了。

本仓已有 7 个机器守卫，它们是本文的骨架：

| 守卫 | 守什么 |
|---|---|
| `scripts/check-css-vars.mjs` | `var(--x)` 必须有声明（否则整条声明静默失效） |
| `scripts/check-css-ownership.mjs` | 一个类名只能有一个主人；dock 骨架不外泄；卡内不嵌滚动 |
| `scripts/check-css-specificity.mjs` | 不许用裸标签祖先规则压掉同前缀修饰类；文字行不许带容器外观 |
| `scripts/check-g11n-keys.mjs` | 四语键必须齐 |
| `src/styles.test.ts` | 字体接入、等宽数字、**字距刻度的深浅补偿不变式** |
| `src/styles-contrast.test.ts` | 从 `styles.css` 解析两套令牌自己算 WCAG |
| `src/depth.test.ts` | 景深分区（深浅两套都要过） |

---

## 1. 排版

> 依据：`vendor/awesome-design-md-main/.../design-md/figma/DESIGN.md`、
> `.../framer/DESIGN.md`、`vendor/impeccable/.claude/skills/impeccable/reference/typeset.md`

**R1.1 字距是刻度，不是散值。** 6 个角色 `--tr-{display,title,body,label,meta,eyebrow}`，
在 `styles.css` 的 `:root` 与 `html[data-shell="dark"]` 各声明一次。
**守具**：`styles.test.ts`「两套外壳都声明全 6 个角色」。

- 依据（Figma）：`display-xl` 拉 -1.72px 而 `body` 只拉 -0.26px —— 负字距随字号缩放，正文归零。
- 依据（Framer）：display-xxl 拉 -0.05em，15px 正文拉 -0.01em。
- 命名按**角色**不按数值（impeccable 原文：*"Role names and tokens should describe purpose
  rather than values"*）。

**R1.2 浅色文字压在深色表面上，字距必须补偿。** 深色的每个 `--tr-*` 值 **≥** 浅色同名值。
**守具**：`styles.test.ts`「深色的每个值都不比浅色更紧」——这条已做变异测试，
删掉深色任一角色或把它改紧都会红。

> 为什么：impeccable 要求深底浅字在**三条感知轴**上同时补偿（行高 / 字距 / 字重）。
> 本仓只动了字距：深色的 `--ink-*` 已整体提到 5.90:1，字重补偿余量本就小，
> 而动行高或字重是全局重排，代价远大于收益。**这是有意识的取舍，不是遗漏。**

**R1.3 数字用等宽字形**（`font-variant-numeric:var(--tnum)`）。
比例数字会让 x/y/w/h 读数、计数、分数在逐帧变化时整列抖动 —— 实测 Inter 的
`1`=16.27px、`2`=23.74px、`4`=24.75px，`tnum` 下全部 25.94px。
**守具**：`styles.test.ts` 解析 `var()` 后断言生效值是 `tabular-nums`（不是断言字面量，
否则令牌化一改就红 —— 红的是守卫不是代码）。

**R1.4 层级靠字重，不靠字号。** 相邻两级不要只差 1px。中文正文**下限 12px**：
Inter 的 x-height 比系统栈高 17%，10–11px 在中文下落笔会粘连。

**R1.5 等宽字体只做分类学，不排正文。** 元数据、坐标、id、tag 用 mono；段落一律 sans。

---

## 2. 表面与描边

> 依据：`.../design-md/linear.app/DESIGN.md`

**R2.1 表面是 5 级单调递进的梯子**：`--surf` → `--surf-5` → `--ui-bg` 最深。
线性品牌自己也是 Canvas + Surface 1–4。层级语义是**面板浮画布、画布浮外壳**。

**R2.2 描边 3 级**：`--line` / `--line-2` / `--line-3`（alpha .10/.16/.27 浅，.16/.28/.42 深）。
**不要新增第四级** —— 需要更重的描边时改用 `--accent-line`。

**R2.3 文字 5 级**：`--ink` → `--ink-5`。每级都必须与**实际落上去的表面**算过 WCAG，
不是与 `--surf` 算的（同一枚 `--ink-4` 在 `--surf` 上 4.5:1，在 `--ui-bg` 上只有 4.87:1，
深色下只有 2.91:1 —— placeholder 类文字因此全部上调过）。
**守具**：`styles-contrast.test.ts` 自己解析两套令牌计算。

---

## 3. 景深

**R3.1 只有三层，不许新增：**

| 区 | 内容 | 规则 |
|---|---|---|
| 0 外壳 | 顶栏 / rail / dock / 面板 | **无投影、无 backdrop-filter** |
| 1 画布 | 只有浮在画布上的东西 | 允许投影 |
| 2 浮层 | modal / sheet / cmdk | `--sh-4` + hairline，模糊**只加在遮罩上** |

**守具**：`depth.test.ts`，深浅两套都要过。

**R3.2 浅色外壳不要加"提亮"投影。** 一条 `inset 0 1px 0 rgba(0,0,0,.022)` 的发丝缝：
它在浅色 off-white 上把 L 抬高 0.002 —— 肉眼完全不可见，却把 `--sh-*` 全族打穿
（0.002 的 L 偏移 ≈ 投影全部失效），于是 HUD 和浮层"没有厚度"。浅色想要边缘就用
`--edge-hi:none` + 描边，不要靠投影。

**R3.3 深色必须换一套投影。** 深色里 `rgba(0,0,0,*)` 的投影 L 全部 ≈0，等于没有。
所以深色改用「压暗表面 + `inset 0 1px 0 rgba(255,255,255,.055)` 发丝缝」两条腿。

---

## 4. 圆角

**R4.1 分两族，中间的断层是故意的：**

- **控制族** 锚点 8px：`--r-xs 6` / `--r-sm 8` / `--r-md 8` —— 按钮、输入、标签、缩略图。
- **表面族** 20–36px：`--r-lg 20` / `--r-xl 24` / `--r-2xl 30` / `--r-3xl 36` —— 卡片、面板、弹窗。

参照：Framer 式控件锚定 8px；大平面容器 20–36px 撑起"大尺度感"。

**R4.2 圆角不得超过元素短边的一半；hover 态不许改圆角。**

---

## 5. 动效

**R5.1 三个缓动令牌不可互换**，唯一真相在 `styles.css` 的 `:root`：

| 令牌 | 曲线 | 只用在哪 |
|---|---|---|
| `--ease` | `cubic-bezier(.2,0,0,1)` | 颜色 / 透明度 / 阴影（不过冲，否则插值出非法值） |
| `--ease-out` | `cubic-bezier(.32,.72,0,1)` | 关键帧动画 |
| `--ease-spring` | `cubic-bezier(.34,1.3,.64,1)` | 位移 / 缩放 / 旋转 |

**R5.2 只动 `transform` / `opacity` / `box-shadow`。** 动 `width`/`height`/`top`/`left`
就是逐帧 layout，3802 条素材同时动会直接掉帧（历史上真发生过）。

**R5.3 `prefers-reduced-motion` 逐项精确降级，禁止 blanket 通配规则。**

> impeccable 原文点名了这个反模式：*"flag a global `0.01ms` kill that destroys useful
> feedback"*。全局 0.01ms 会把「状态变了」这件事一起抹掉。
> 参照实现里那条注释也是同一个道理：入场动画**不能只是暂停** ——
> `opacity:0` 起步的动画被暂停 = 元素永远停在第一帧 = 弹窗永远不可见。

**R5.4 时长 120–200ms**；语义化的微动效固定清单在 `--m-*`（press 90 / hover 100 /
insert 110 / swap 140 / tab 160 / leave 180 / flash 220 / dock 240 / enter 260）。
**上限 320ms**：曾用它 stagger 3802 条素材，整窗假死。

---

## 6. 可访问性

> 依据：`vendor/impeccable/.claude/skills/impeccable/reference/audit.md` §1

- 正文对比度 ≥ 4.5:1（AAA 7:1）。**守具**：`styles-contrast.test.ts`。
- 交互元素要有 role / label / state。
- 焦点指示不能缺，tab 顺序不能乱，不能有键盘陷阱。
- 标题层级要正确，landmark 要有，能用 `<button>` 就不要用 `<div onClick>`。

---

## 7. 性能

> 依据：同上 §2

- **禁止在循环里读布局属性再写布局属性**（layout thrashing）。
- `will-change` 是给**已知昂贵**动画的定点提示，不是基线要求；不许泛用，也不许留在静止状态。
- 动效库必须懒加载：`lib/registry/raw.ts` 是 `eager: true` glob，`Library.tsx`
  **只能** import `LazyInspirationLibrary`。产物证据：
  `InspirationLibrary-*.js` 5.45MB / `*.css` 443kB 是独立 chunk，首屏 15.16MB 不含它们。

---

## 8. 边界

**R8.1 一个类名只能有一个主人。** `src/styles.css` 是基线，`src/ui/*.css` 是分区覆盖层，
按 `shell → canvas → inspector → library → floats` 顺序 import。前缀表见 `AGENTS.md`。

**R8.2 灵感库里 `.etd-ins` 作用域圈住的是第三方体系，不是 ETD 的样式主人。**
`tailwind.css` 的 `@layer base` 里任何 `body` / `html` / `*` 规则都会刷黑整个外壳 ——
全部作用域化或删除。

**R8.3 灵感库卡片与壳用两套视觉语言是刻意的**（纯黑小圆角舞台 / 中性 off-white 20px+ 圆角外壳）：
舞台必须安静，否则第三方 demo 没法被评估；外壳必须读起来仍是 ETD 的一部分。
