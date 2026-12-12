/**
 * 发送前的**规范注入**。
 *
 * ## 要解决的
 *
 * 用户真正需要的是「AI 每次动手前都知道 ETD 的界面规范与动效规范」，而不是
 * 「用户每句话都手打一遍规范」。所以注入发生在**发送链路**上，消息气泡里仍然是
 * 用户原话（需求 5 的原话：发出的消息仍显示用户本来输入的）。
 *
 * ## 两条规范，按「第几条消息」分
 *
 * - **第一条**（新项目第一次开口）：完整规范 —— UI 排版 / 动效 / ETD 的显示约束。
 *   这时候 AI 对项目一无所知，规范必须一次给全。
 * - **之后每一条**：只给马尾辫（ponytail）开发规范。规范已经在第一条里说过了，
 *   再塞一遍纯属浪费上下文与 token —— 而那正是马尾辫要治的病。
 *
 * ## 为什么不写在 `prompt.ts` 的 system 里
 *
 * `buildChatMessages` 的 system 里已经有 `designSystemBrief()`（组件白名单 + 输出
 * JSON 格式）——那是**每次都要**的硬约束，与「第几条消息」无关，留在那里。
 * 本文件管的是**随轮次变化**的那部分，放 system 里会每轮重发一遍完整规范。
 *
 * ## 单一真相
 *
 * 动效数字从 `lib/motion.ts` 读，组件白名单从 `prompt.ts` 读 —— 本文件不复制
 * 第二份常量。规范文本与实现脱节是这类文件最常见的死法。
 */
import type { Locale } from "../g11n"
import { DURATION, EASE_OUT, EASE_SPRING, EASE_STANDARD } from "../motion"
import { designSystemBrief, LAYOUT_RULES } from "./prompt"

/** UI 排版硬约束。与 `DESIGN_RULES.md` 同源：间距单调、圆角分两族、对比度达标。 */
export const UI_RULES = [
  "间距只用 4 的倍数：4 / 8 / 12 / 16 / 24 / 32，同一列组件用 8 或 16 的垂直间距",
  "正文字号 14–16，标题 20–28，行高 = 字号 × 1.4–1.6；一屏最多三级字号",
  "可点击元素最小触控区 48×48；相邻可点元素间距 ≥ 8",
  "正文对比度 ≥ 4.5:1，大字号 ≥ 3:1；不要用纯黑纯白，用近黑 #111114 / 近白 #FCFCFD",
  "圆角分两族：控件族 8px（按钮 / 输入 / 小卡），表面族 20–36px（卡片 / 面板 / 浮层）；不许取中间值",
  "圆角不得超过元素短边的一半；hover 态不许改圆角",
  "表面明度单调递进，用层次造景深而不是阴影堆叠；一屏最多三层景深",
  "禁止纯装饰渐变与霓虹描边；强调色只用于「当前选中」与「主操作」",
]

/** 动效硬约束。数字全部来自 `lib/motion.ts`，改那边这里自动跟着变。 */
export function motionBrief(): string {
  return [
    "## 动效规范（硬约束）",
    "",
    `- 缓动只有三条，不许自造：标准 \`${EASE_STANDARD}\`（颜色 / 透明度 / 阴影）、`,
    `  收尾 \`${EASE_OUT}\`（入场 / 展开）、回弹 \`${EASE_SPRING}\`（按压 / 位移 / 缩放）`,
    `- 时长收在 ${DURATION.fast}–${DURATION.slow}ms（快 ${DURATION.fast} / 基准 ${DURATION.base} / 慢 ${DURATION.slow}）`,
    "- 只动 `transform` / `opacity` / `box-shadow`；动 width / height / top / left 就是布局抖动",
    "- 按压反馈：按下 scale(0.96)，松开回 1",
    "- 入场 stagger 只给首屏少量元素，第 9 个之后不再继续等待",
    "- `prefers-reduced-motion: reduce` 时**逐项**降级（去掉位移与过渡，保留颜色反馈），禁止 blanket 通配规则",
  ].join("\n")
}

/** ETD 自己的显示约束：AI 生成的东西最终要落进这张画布。 */
export function etdDisplayBrief(): string {
  return [
    "## ETD 画布与显示规范",
    "",
    "- 画布默认 412×892（手机竖屏）；坐标与尺寸是整数并吸附 4dp 网格",
    "- 页面安全边距 16；正文 x 从 16 起、宽 380",
    "- 顶栏固定 y=0 h=88；底部导航固定 y=画布高-104 h=104，两者横跨整宽",
    "- 组件只能从白名单里选，不许发明新 kind；跳转用屏幕索引（从 0 开始）",
    ...LAYOUT_RULES.map((r) => "- " + r),
  ].join("\n")
}

/**
 * 马尾辫（ponytail）开发规范 —— 第一条之后每一轮都注入。
 *
 * 它管的不是「画成什么样」，而是「**少写**」：能删的就别加，能复用标准库的就别
 * 自己写，猜出来的需求不做。AI 在这些工具里最容易犯的错是把一个 20 行的需求做成
 * 200 行 —— 这条规范是那条路线的解药。
 */
export const PONYTAIL_RULES = [
  "## 开发规范（马尾辫 · 少即是多）",
  "",
  "按顺序爬到第一条能站住的台阶就停下：",
  "1. 这东西**需要存在吗**？猜出来的需求 = 不做，一句话说清为什么不做",
  "2. 本仓库**已经有**现成的 helper / 类型 / 模式吗？先找再写；重复造隔壁已有的轮子是头号烂代码",
  "3. 标准库能做的事就别自己写",
  "4. 平台原生能力能覆盖就别写 JS（能用 CSS 就别用脚本）",
  "5. 已装的依赖能解决就别加新依赖；为了几行代码加一个包是不划算的",
  "6. 能一行写完就一行",
  "7. 以上都不行，才写「刚好够用」的最小实现",
  "",
  "配套铁律：",
  "- 不许加没被要求的能力（一个实现的接口、一个产品的工厂、永远不变的配置项）",
  "- 不许留「以后要用」的脚手架，以后可以自己搭",
  "- 删除优先于新增；朴素优先于聪明（聪明是留给凌晨三点的人解码的）",
  "- 理解问题**不许偷懒**：先把调用链读完再动手；最小的改动放错地方就是第二个 bug",
  "- 非平凡逻辑留一个能跑的检查（断言式自检或一个小测试）",
  "- 输入校验 / 不丢数据的错误处理 / 安全 / 无障碍，这些**永远不许省**",
]

/** 第一条消息的完整规范（UI + 动效 + ETD 显示 + 组件白名单 + 马尾辫）。 */
export function fullBrief(locale: Locale = "zh"): string {
  return [
    "# 设计规范（完整版 · 项目第一次开口）",
    "",
    "## UI 规范（硬约束）",
    ...UI_RULES.map((r) => "- " + r),
    "",
    motionBrief(),
    "",
    etdDisplayBrief(),
    "",
    designSystemBrief(locale),
    "",
    PONYTAIL_RULES.join("\n"),
  ].join("\n")
}

/** 第一条之后的轻量规范：只给马尾辫。 */
export function lightBrief(): string {
  return PONYTAIL_RULES.join("\n")
}

/**
 * 真正要发出去的提示词文本。
 *
 * `first` 由调用方按**该项目的对话轮数**决定（0 = 第一条）。用户原话放在末尾的
 * 「用户需求」里，一个字都不改 —— 规范是**前缀**，不是改写。
 */
export function injectPrompt(userText: string, opts: { first: boolean; locale?: Locale }): string {
  const spec = opts.first ? fullBrief(opts.locale ?? "zh") : lightBrief()
  return [spec, "", "---", "", "用户需求：", userText].join("\n")
}
