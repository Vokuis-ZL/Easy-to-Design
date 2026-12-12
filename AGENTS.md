# AGENTS.md — easy to design

面向编码 Agent（Claude Code / Codex / Cursor 等）的仓库工作说明。

**改界面之前先读 `DESIGN_RULES.md`** —— 那里是排版 / 表面 / 景深 / 圆角 / 动效 /
可访问性 / 性能的约束清单，每条注明出处（`vendor/` 里有原文）和守具（哪个守卫拦它）。
本文件讲**架构**，那份讲**约束**，两者不重复。

## 项目是什么

**easy to design（ETD）** 是一个 **Tauri 桌面应用**：拖拽 M3 组件搭界面 → 一键导出
**Android Compose / iOS SwiftUI / 微信小程序 / React / 纯 HTML / Flutter** 生产级代码
+ **DTCG 标准设计令牌** + **给 AI Agent 的设计规范文件**。

- 技术栈：**Tauri 2（Rust 后端）+ React 19 + Vite 7 + TypeScript(strict) + motion**
- **原生能力一律走 Rust**（见「不变量 6」）；画布与业务逻辑是 TS
- 四语界面：中文 / English / 日本語 / 한국어

## 目录约定

```
src-tauri/              Rust crate
  src/boot.rs           启动步骤 + boot://progress 事件（启动画面读它）
  src/store.rs          AppData 下的原子写 JSON 键值存储
  src/lib.rs            #[tauri::command] 表面（窗口 / 存储 / 文件）
  windows-app-manifest.xml  PerMonitorV2 DPI 感知（Tauri 默认清单**不带**）
src/lib/platform.ts     ★ 唯一知道「是否在 Tauri 里」的文件，别处一律不许判断
src/inspiration/        灵感内容层（879 条，懒加载；**面板已无入口**，见「灵感库」一节）
  content/**            内容文件，来自 fengkuang，**带 `@/` 别名零改动移植**
  lib/registry/         raw.ts = import.meta.glob 注册表
  styles/tailwind.css   唯一的 Tailwind 入口，被 `.etd-ins` 作用域圈住
  InspirationLibrary.tsx / EntryCard.tsx / InspirationDetail.tsx
src/reference/          灵感库**唯一**页签：设计网站外链列表（sites.ts + ReferenceSites）
src/types.ts        领域模型：Doc / Page / CanvasComp / M3Theme
src/brands.ts       76 个品牌令牌
src/smoothui.ts     40 个 `sm-` 自包含 HTML 形态
src/galaxy/         3,802 条自包含 HTML 素材（**可拖到画布**）
src/lib/palette.ts   paletteFor() / fontFor()
src/lib/skins.ts     ★ 四套皮肤（glass/clay/mui/wild）的视觉语言令牌，纯数据
src/lib/motion.ts    动效常量与纯计算
src/lib/settings.ts  ★ 用户偏好（刻意不进 Doc）+ 持久化
src/lib/prefs.ts     偏好的**运行时翻译**（落 DOM / 落存储）
src/lib/ir.ts        Doc → IR（导出与提示词的唯一中间层）
src/lib/export/      各目标平台导出器
src/lib/g11n.ts      g11n 运行时；词典在 src/locales/{zh,en,ja,ko}.ts
src/ui/*.css         按界面分区的覆盖层，顺序 shell → canvas → inspector → library → floats
src/components/     UI（Canvas 是编辑内核，node.tsx 是渲染内核）
vendor/             外部参考资源（8 个库 + 15 款字体），**不参与构建**
```

## 不变量（改代码前必读）

1. **组件元数据只在 `src/lib/spec.ts` 声明一次**。加 kind 要同步 `lib/kindicon.ts`（`Record<PartKind, string>`，不加编译不过）、`locales` 的 `part.<kind>`、store 插入时的 `sample.<kind>`，并把 `spec.test.ts` 里锁死的数量从 47 改掉。
2. **四语词典键必须完全一致**。`src/lib/g11n.test.ts` 的 parity 测试会拦漏改。
3. **导出器只消费 IR**，不直接读 `Doc`。
4. **画布坐标是 4dp 网格**；`x/y/w/h` 为数字，`link` 是目标页面 id。
5. **批量改文档必须可撤销**：程序化 `setDoc` 前先 `begin()`；`snapshot(label, true)` 是版本面板的命名快照，**不进撤销栈**，两者语义不同。
6. **原生能力一律走 Rust，不要在 webview 里找替代**。以下是实测**做不到**的，写 TS 前先确认：
   | 能力 | 为什么 webview 不行 | 走哪 |
   |---|---|---|
   | 持久化 | `localStorage` 按 origin 隔离、约 5MB 配额 | `platform.ts` 的 Storage 垫片 → Rust `store.rs` |
   | 存文件 | 没有「下载」目录，`a[download]` + blob 不可靠 | `write_text_file` / `write_binary_file` + 系统保存对话框 |
   | 读文件 | `<input type=file>` 拿不到真实路径 | `read_text_file` / `read_data_url` |
   | 跨域 HTTP | 请求带 `tauri://` origin，CORS 照常生效 | Rust 侧发请求 |
   | 剪贴板 / 外链 | 受安全上下文限制 | `clipboard-manager` / `opener` 插件 |
   | 窗口控制 | 无 | `window_action` |
7. **不要新增运行时依赖**，除非同时说明 gzip 体积影响。
   ⚠️ 本仓库已经为此破例一次（见「灵感库」一节的 40 个包）。破例的成本写在明处，不要再顺手加。
8. **`Doc.m3` 是数据字段，不是文件名**。批量改 import 按**模块说明符**替换，不要全局搜字符串 `m3`。
9. **`brand.dark` 不许手填**，它由 `bg` 相对亮度 `< 0.35` 判定。改 `brands.ts` 时按 `bg` 重算。
10. **`style` 是用户输入直通 CSS 属性的通道**，三道闸不许绕过：白名单 `src/lib/spec.ts` 的 `STYLE_KINDS`，取值一律走 `ovColorOf()`，`style` 缺失时渲染与导出必须**逐字节不变**。
11. **素材必须自包含 HTML**：禁 `<script>`、禁外链、必须带 `prefers-reduced-motion`。
    ⚠️ 这条现在只管**存量**：灵感库面板已收窄成只剩「参考」页签（见「灵感库」一节），
    不再有「按导出目标切换内容层」这件事 —— 那个页签已经不存在，
    守它的 `Library.gate.test.tsx` 随之删除。`src/inspiration/` 的 React demo 仍留在仓库
    （`EntryCard.test.ts` 等仍守着它们），但**没有界面入口**；要复活那层，
    得连「只对 react 目标开放」的闸一起加回来。
12. **文件名不含 `m3`**（`m3.ts` → `material.ts`）。但 `Doc.m3` 不许跟着改。
13. **字体只在预览里生效，绝不进导出产物**。`src/lib/fonts.ts` 是唯一真相，
    19 个条目（4 个原有的 + `vendor/fonts/` 的 15 个）。导出的是**源码**，
    不会把 `public/fonts/*.woff2` 一起带走 —— 产物里写 `FontFamily("Outfit")` 会编译通过、
    运行时静默回退，用户分不清「我们选的」和「坏了」，比不写更糟。
    所以映射对 19 行**一律是「不写，沿用平台默认」**，`tokens.ts` 原本就是这么做的，
    导出产物逐字节不变。守具 `fonts.test.ts` 锁死这条（已做变异测试）。
14. **可选字体走 `public/fonts/` 按 URL 引用，不内联 base64**。仓库的
    `assetsInlineLimit` 是 1e8（刻意设很大），Vite 会很乐意把 452KB 全塞进首屏样式表。
    按 URL 引用时浏览器只在「真的有文字用到它」时才下载 —— 实测 15 个 `@font-face`
    只让首屏 CSS 涨了 **2.15 kB**。`styles.css` 的 `@font-face` 与 `fonts.ts` 的 `FONTS`
    是两份清单（CSS 无法从 TS 生成），`fonts.test.ts` 校验两者不漂移、文件不为空。

## Tauri 层

- **窗口以 `visible: true` 出生，`backgroundColor` 与启动画面同色**。
  ⚠️ 曾试过 `visible:false` + 前端 ready 后 `show()`，**那样启动画面永远看不见** ——
  启动期间屏幕上什么都没有。改成同色底直接绘制，闪烁消失而画面真实。
- **启动顺序是硬约束**（`src/main.tsx`）：
  1. 装 `localStorage` 垫片 → 2. 画启动画面 → 3. 跑 Rust bootstrap（真实进度）→ 4. 换 App
  第 1 步必须在第 2 步**之前**：`G11nProvider` 首次渲染就读 locale，否则启动画面会用错语言。
- **深浅要在首帧前落到 `<html>` 上**（`primeShellTheme()`）。
  ⚠️ 深色令牌声明为 `html[data-shell="dark"]{…}`，把 `data-shell` 挂到 `<div>` 上
  **匹配不到任何规则**，所有令牌静默回落浅色 —— 启动画面会变成浅灰而应用是深色。
  兜底是设置默认值 `"dark"`，**不是** `prefers-color-scheme`。
- **Rust 发的是 step id，不是文案**（`boot.rs` 的 `STEPS` ↔ `lib/boot-steps.ts` 的
  `BOOT_STEPS`）。加语种不许碰 Rust。
- **DPI 必须显式声明**。Tauri 自带清单**只声明 Common Controls**，没有 DPI 项；
  进程 DPI-unaware 时 WebView2 会按物理像素算 CSS 视口，150% 屏上整个界面放大 1.5 倍、
  右侧三分之一画到屏外。清单 + `main.rs` 的 `SetProcessDpiAwarenessContext` 双保险。
- **`vite.config.ts` 的监听地址必须与 `tauri.conf.json` 的 `devUrl` 一致**。
  写成 `127.0.0.1` 而 devUrl 是 `localhost` 时首屏能连上，但 **HMR 的 websocket 跨 host
  被拒**：改了前端代码窗口里什么都没变，极易误判成「改错了地方」。

## 导出目标（Platform）

6 个目标，其中 **`web` 与 `react` 是两个而不是一个**：

| id | 含义 | 导出器 |
|---|---|---|
| `web` | 零框架 HTML + CSS，单文件可离线打开 | `exportHtml` |
| `react` | React + TypeScript 组件 | `exportReact` |
| `android` / `ios` / `flutter` / `miniprogram` | 对应原生栈 | 各自导出器 |

- ⚠️ **历史上 `web` 偷偷表示 React，另有一个重复的 `html`。** 这让「这是不是个 React 项目？」
  根本没法回答，而这个问题是**承重**的：灵感库只在 React 目标下提供那批 React demo，
  因为它们**就是 React 组件**，只有 React 构建能承载。所以 id 拆开、`html` 删除。
- **目标存在 `Settings.platform`**（项目级偏好），不是 `ExportPanel` 的局部 state ——
  关掉面板答案就没了，灵感库根本问不出来。读用 `usePrefs()`（无副作用），
  **不要**用 `usePrefsRuntime()`（带深浅/动效/语言副作用，设计上只在 `Palette` 跑一次）。
- `Platform` 的唯一真相在 `lib/ir.ts`。`prompt.ts` 曾经**自己复制了一份**，
  这就是 `html` 在改名后还活着的原因（两份真相、一份过期）——它现在 `import type` 过去。
- ⚠️ **每个导出器给 `readmeFor()` 传的是硬编码字符串**（`compose.ts` 传 `"android"`…）。
  平台改名不会自动跟着变，README 头部会撒谎。改 `Platform` 时**逐个同步**这六处。

## 灵感库（现在只剩「参考」页签）

面板**只有一页**：一张设计网站的外链列表（`src/reference/sites.ts` → `ReferenceSites`），
点一行用系统浏览器打开。它不向画布落任何东西。

原先的 7 个页签（动效 / 模板 / 网页模板 / 图标 / 音效 / 品牌 / 参考）已按产品决定收窄掉，
连同一整套收藏 / 标签 / 筛选 / 虚拟滚动 / 详情抽屉 / 拖拽落画布的接线。
**别把页签加回来**：那些素材的本体是别人的成品整页或付费内容，复刻既失真也越界；
「往画布放东西」画布自己有正路（插入组件）。

⚠️ **素材数据模块没删**（`src/galaxy` 3,802 条、`src/inspiration` 879 条、`smoothui`、
模板、图标、音效、品牌）。理由不是舍不得，是**已有工程还要渲染**：`node.tsx` 用
`inspire.ts` 把 `html` 片段的 id 还原成代码，`codegen` / 导出器也走同一条路。
面板不提供入口 ≠ 旧工程里的组件可以不渲染。**要删它们必须先迁移老工程**。

所以下面这些约束**仍然有效**（那些资产还在仓库里，只是不再从面板进）：

- **懒加载是硬要求**。`lib/registry/raw.ts` 用 `eager: true` glob 全部内容，`styles/tailwind.css`
  也很大。谁再给灵感库加面板，必须 import `LazyInspirationLibrary`（`React.lazy`），
  **直接 import `InspirationLibrary` 会把整个注册表塞回首屏**。
- **`@/` 别名指向 `src/inspiration/`，不是仓库根**。这样 879 个内容文件里的
  `@/lib/registry/types`、`@/components/ui/*` 能零改动移植（它们是要长期维护的资产）。
  别名刻意**不**指向 `src/`：那会把 `registry/` `themes/` 混进 ETD 自己的 `src/lib/**`，
  两边代码风格不同，lint / 格式化 / 覆盖率统计全部互相干扰。
- **glob 路径必须是相对的**。上游写的是项目根绝对 `/src/content/**`，在 ETD 里指向根
  会匹配不到任何东西 → 注册表**静默为空**，列表全空且不报任何错。
- **Tailwind 被 `.etd-ins` 圈住**。`tailwind.css` 用 `@import 'tailwindcss' source(none)`
  **关掉**自动全项目扫描（裸写 `@source` 是追加不是限定），只 `@source '../'`。
  `@layer base` 里 `body` / `html` / `*` 那几条**必须作用域化或删除**，否则会把 ETD 外壳刷成纯黑。
- ★ **宿主必须提供 `TooltipProvider`**。fengkuang 把它放在**它自己的** `main.tsx` 根上；
  ETD 没有那个根（那些面板是被塞进 ETD `<Library>` 的懒加载面板），provider 跟着丢了。
  后果不是某个 demo 少个 tooltip：18 个内容文件直接用 `<Tooltip>` 而不自带 provider，
  Radix **渲染期**抛 `` must be used within `TooltipProvider` ``，整个 section 崩到
  error boundary —— 列表全空且**不报任何错**。
  这类「宿主应用必须提供的上下文」不会有编译错误，只有一个安静的条件：懒加载面板换了宿主。
  **所以 provider 归宿主提供，不要去改那 18 个第三方文件。**
- ★ **demo 只在接近视口时挂载**（`EntryCard` 的 `useNearViewport`，`rootMargin: 400px`）。
  全部 373 个同时挂载实测**中位帧 50.1ms（≈20fps）**，38 个 `blur(40px)` 图层与 14 个
  canvas 一起重绘；只挂可视区后是 **16.7ms（≈60fps）**，`>50ms` 的帧从 26 张降到 0 张。
  **加 GPU/CPU 加速开关治不了这个病**：WebView2 本来就用 GPU 合成
  （`tauri.conf.json` 里没有任何 `disable-gpu`），而 350 个屏幕外的 demo 根本没有东西可合成。
  卡片本身**始终留在 DOM 里**（占位等高），否则滚动条长度会跳。
  守具是 `EntryCard.test.ts`，四个变异（去掉门控 / 去掉 rootMargin / 不卸载 / 去掉占位）都会红。
- ★ **`--ease-spring` 同名冲突已处理**：ETD 是 `cubic-bezier(.34,1.3,.64,1)`（位移/缩放专用），
  参考库的 `@theme` 会往 `:root` 写一个同名的 `linear()` 弹簧。本文件在 `styles.css`
  **之后** import，会静默覆盖 ETD 全局动效手感。参考库那个已改名 `--atlas-ease-spring`。


## 样式归属（并行改 UI 的硬规矩）

`src/styles.css` 是历史基线，`src/ui/*.css` 是按界面分区的覆盖层，
在 `main.tsx` 里按 `shell → canvas → inspector → library → floats` 顺序 import。
**每个类名只能有一个主人**：

| 文件 | 只许写这些前缀 |
|---|---|
| `ui/shell.css` | `.etd-top*` `.etd-rail*` `.etd-logo*` `.etd-btn*` `.etd-dock*` `.etd-sheet` `.etd-sec*` `.etd-rows` `.etd-row-*` `.etd-themes` `.etd-theme` `.pill` `.etd-iconbtn` `.etd-overflow*` `.etd-pageset` `.etd-status*` `.etd-winbtn*` `.etd-wincontrols` |
| `ui/canvas.css` | `.etd-canvas*` `.etd-stage*` `.etd-world` `.etd-frame*` `.etd-screen*` `.etd-comp*` `.etd-guide` `.etd-marquee` `.etd-ghost*` `.etd-page-tab` `.etd-measure*` `.etd-safe*` `.etd-ruler*` |
| `ui/inspector.css` | `.etd-right*` `.etd-col*` `.etd-ins*` `.etd-sw*` `.etd-swatchwrap` `.etd-iconpick` `.etd-scorebar` `.etd-rulebar` `.etd-issue*` `.etd-fixall*` `.etd-card2*` |
| `ui/library.css` | `.etd-lib*` `.etd-libdetail*` `.etd-ins-root` `.etd-ins-*` |
| `ui/floats.css` | `.etd-modal*` `.etd-close` `.etd-tabsrow` `.etd-pillrow` `.etd-cmdk*` `.etd-toast*` `.etd-trash*` `.etd-tree*` `.etd-metrics` `.etd-metric` `.etd-bubble` `.etd-drop` `.etd-preview-code` `.etd-live*` `.etd-btn-live-*` `.etd-onb*` `.etd-splash*` |
| `ui/newproject.css` | `.newproject*`（空画布引导卡，被组件自己 import，不进 `main.tsx`） |
| `ui/launcher.css` | `.etd-lch*`（**启动器 + 标题栏里的项目标签条**。标签条活在 shell 的标题栏里，所以它排在 shell 之后） |
| `ui/ai.css` | `.etd-ai2*`（AI 对话面板，**左侧栏的一个分区**） |
| `ui/collab.css` | `.etd-collab*`（局域网协作卡片，**左侧栏的一个分区**） |
| `ui/devmonitor.css` | `.etd-dm*`（后端监测页；被 `SettingsPanel` 与 `MonitorApp` 自己 import） |
| `ui/fxbits.css` | `.etd-fxb*`（外壳微交互：`main.tsx` 里排在 `floats` 之后） |
| `inspiration/styles/detail.css` | `.etd-insd-*`（详情浮层。**故意不叫 `.etd-ins-*`** —— 那是 `ui/library.css` 的地盘，用新前缀就不用抢主人，也不用靠加载顺序压过它） |
| `styles.css`（基线） | `.etd-set*` `.etd-kbd` `.etd-status*` `[data-shell="dark"]` `[data-motion="reduced"]` |

- **禁止双类选择器**（`.etd-row-item.etd-row-item{…}`）。要压过基线就加后代限定或调加载顺序。
- **禁止在组件里写内联 `<style>` 块**。它绕过两个守卫，历史上被删过一次。
- **`tailwind.css` 不在上表里**：它不是 ETD 的样式主人，是灵感库的第三个体系，
  被 `.etd-ins` 作用域圈住，出不了面板。三个 CSS 守卫只扫那 6 个文件，看不见它。

## 配色 / 景深 / 圆角（外壳）

- 表面（明度单调递进）：`--surf #FCFCFD` → `--surf-5 #D9D9DE`，`--ui-bg` 最深。
  层级关系是**面板浮画布、画布浮外壳**。
- 描边：`--line rgba(17,17,20,.10)` / `.16` / `.27`。强调色 `--accent #111114`（近黑）。
- **景深只有三层**：区 0 外壳（顶栏 / dock / 面板，**无投影无 backdrop-filter**）、
  区 1 画布（只有浮在画布上的东西允许投影）、区 2 浮层（`--sh-4` + hairline，模糊只加在遮罩上）。
  守卫是 `src/depth.test.ts`，**深浅两套都要过** —— 改外壳表面时两个壳都得看。
- **圆角分两族**，中间的断层是故意的：控制族锚点 8px（`--r-xs/sm/md`）、
  表面族 20–36px（`--r-lg` 起的）。圆角不得超过元素短边的一半；hover 态不许改圆角。
- 改表面色必须重算对比度：`src/styles-contrast.test.ts` 从 `styles.css` 解析两套令牌自己算 WCAG。

## 动效手感

三个缓动令牌，**唯一真相在 `src/styles.css` 的 `:root`**，不可互换：

| 令牌 | 曲线 | 用在哪 |
|---|---|---|
| `--ease` | `cubic-bezier(.2,0,0,1)` | 颜色 / 透明度 / 阴影（不过冲，否则插值出非法值） |
| `--ease-out` | `cubic-bezier(.32,.72,0,1)` | 关键帧动画 |
| `--ease-spring` | `cubic-bezier(.34,1.3,.64,1)` | 位移 / 缩放 / 旋转 |

时长收在 120–200ms。**只动 `transform` / `opacity` / `box-shadow`**。
`prefers-reduced-motion` 要**逐项精确降级**，禁止 blanket 通配规则。

## 三套坐标系（最容易出事的地方）

| 坐标系 | 谁在用 | 换算 |
|---|---|---|
| **世界** | `page.x/y`、`view.x/y`、幽灵预览 | `.etd-world` 的 `translate+scale` |
| **页局部** | `CanvasComp.x/y`、Inspector 的 x/y 框 | 局部 → 世界 **加** `page.x` |
| **屏幕** | `pointerdown` 的 `clientX/Y` | → 世界：`toWorld()`（减 `view` 再除 `view.z`） |

`.etd-world` 是 `position:absolute;left:0;top:0`，标尺的零点也必须是 0 —— 偏 36px 会让读数全线对不上。

## 拖拽与落点

- **落点数学单一真相**：`material.ts` 的 `snapBox()`。幽灵预览与最终提交**必须调同一个函数**。
- **`snapBox()` 没有单元测试**，改它之前先补。
- **`DRAG_SLOP = 6px`**：单击与拖拽靠它共存。
- **命中判定归发起拖拽的那个组件**，不要塞进全局 pointermove 监听。
- ⚠️ **合成 pointer 事件不可靠**：`pointerdown` 能进 React，`pointermove` 常常进不去。
  验拖拽用真实鼠标。**WebView2 更严格 —— `PostMessage` 合成的点击完全不响应**，
  必须在窗口真在前台时用真实光标。

## 组件会卸载的状态

「关掉浮层再打开要回到原位」的需求，状态放**模块级**，不要放组件 `useState`。
灵感库在 `src/lib/libview.ts`，测试里先调 `resetLibView()`。

## 测试约定

- ⚠️ **vitest 不做类型检查**。字段名写错时全部测试照绿，只有 `tsc` 抓得到。改完测试必须跑 `pnpm verify`。
- ⚠️ **别把会变的数字写进断言**。用下限或从数据派生期望值。
- 纯逻辑测试放同目录 `*.test.ts`；组件交互用 `@testing-library/react`。
- **jsdom 读不到外部样式表**，不要写依赖计算样式的断言（恒绿 = 没测）。能测结构契约，
  CSS 规则本身用 Node 脚本校验。
- **项目刻意没装 `@types/node`**：装上之后测试里 `node:fs` / `process` 就能通过类型检查，
  现有套件依赖它们**不能**通过。需要 Node 内建时写窄的 ambient 声明
  （见 `src/types/node-url.d.ts`）。
- ⚠️ **五个 CSS 守卫各自硬编码了一份文件清单**（`scripts/check-css-vars.mjs`、
  `check-css-ownership.mjs`、`check-css-specificity.mjs`、`scripts/check-css-imported.mjs`、
  `src/depth.test.ts`）。新增一个 CSS 文件必须**同时登记进这五处**，否则它对所有守卫是隐形的 ——
  守卫全绿不代表新文件合规，只是没人看它。
- ⚠️ ★ **`check-css-imported.mjs` 存在的原因**：2026-10-18 新增的 `ui/launcher.css`
  与 `ui/ai.css` 写完了、也登记进了另外四个守卫，但**没有任何文件 import 它们** ——
  于是启动器与 AI 面板整块界面**完全没有样式**（左 rail 塌成一排按钮、工程卡片塌成
  项目符号列表、窗口控件跑到左上角压住 rail），而且**一条报错都没有**。
  另外四个守卫都是**读 CSS 源码**的，读得越认真越发现不了「这个文件根本没进包」：
  一份完美的样式表和一个从未被加载的样式表，对它们是同一个字节序列。
  **少 import 一个文件的后果不是「样式差一点」，是「整块界面没样式」。**
  同样的坑在 g11n 上也有过一遍（`t("ai2.step." + s)` 拼出来的键一个都不在词典里，
  界面明明白白印着「1 ai2.step.vendor」）—— 拼出来的键守卫查不了「少一个」，
  只能查「整族都没有」，所以组件测试里那条「界面文本里没有裸键名」是最后一道网。
- 令牌层有四个专属守卫，都直接读 `src/styles.css` 源码：
  `styles.test.ts`（字体接入）、`styles-contrast.test.ts`（WCAG）、
  `css-syntax.test.ts`（语法配平）、`depth.test.ts`（景深分区）。
  ⚠️ 四个都做过变异测试。恒绿的断言等于没测，**恒红的守卫更糟**。

## 命令

```bash
pnpm install
pnpm dev            # 仅前端（Chrome）
pnpm tauri dev      # ★ 桌面应用
pnpm build:tauri    # 打包安装包
pnpm typecheck      # tsc --noEmit（必须零错误）
pnpm lint           # eslint（必须零 error 零 warning）
pnpm test           # vitest run（必须全绿）
pnpm verify         # 5 个守卫 + typecheck + lint + test 一把过
pnpm build          # tsc + vite build
cd src-tauri && cargo test
```

## 看界面

- **Tauri 窗口**：`scripts/shot.ps1` 用 `PrintWindow` 直接抓窗口（不依赖 z-order），
  `scripts/click.ps1` 发真实光标点击。⚠️ 两者都必须 **DPI-aware**，否则坐标被虚拟化，
  在 150% 屏上偏 1.5 倍 —— 症状是「界面右边被切掉了」，看起来像布局坏了其实截图裁错了。
- **纯前端改动**：`pnpm dev` 后用 Chrome 看，`?panel=library` 可深链接直达灵感库。

## 编辑约定（Windows）

- ⚠️ **含非 ASCII 的文件只允许用 `edit`/`write` 工具或 Node 脚本读写。**
  **不要用 PowerShell 的 `Get-Content -Raw` / `Set-Content` / `Out-File -Append`。**
  Windows PowerShell 5.1 会按系统 ANSI 码页（简中机器上是 GBK/936）读 UTF-8，
  再按 UTF-8 写出去 —— 整个文件的中文被**双重编码**成乱码，且 GBK 无法表示的字符
  （`☰` `⋮` `★` 这类字形、U+FFFD）**永久丢失**。这不是理论风险：
  `src/lib/export/html.ts` 就这样被毁过一次，18KB 文件的中文注释与 3 个字形全灭，
  还有一个 `return` 被并进注释从而不再是代码。
  **恢复办法**（已验证可行）：双重编码部分是**可逆**的，用 .NET 显式编解码还原 ——
  `[System.Text.Encoding]::GetEncoding(936).GetBytes(当前字符串)` 拿回原始字节，
  再按 UTF-8 解码；**不可逆**的那几个字符只能从**损坏前的构建产物**里取：
  `dist/assets/*.js` 的打包结果保留了原始字符串字面量（本例取回了 `☰` `⋮` `★`）。
  最后靠 `export.test.ts` 的**逐字节黄金基线**（FNV 指纹）证明修对了 ——
  所有 screen 指纹重新命中原始哈希才算数，不是"看起来对"。
  ⚠️ 这条规则不是建议，是血的教训。
- PowerShell 脚本里注释用 `#` 不是 `//`；块注释里**不能出现词法上的注释结束符**。
- `scripts/*.ps1` 生成的临时截图不要提交。