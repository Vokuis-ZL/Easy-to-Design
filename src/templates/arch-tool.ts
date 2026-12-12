/**
 * A 轮 · 工具级（数据视图 / 工作台协作 / 应用外壳）。
 *
 * 视觉语言取 `SKIN_TOOL`：中性灰底、白面板、8px 控制族、描边分隔、留白小、信息密。
 * 与 `arch-auth.ts`（消费级）最大的差别是**不用 `card`**：
 * `card` 在 node.tsx 里自带 46% 高的图区 + `demo.cardDesc` 占位副标题，
 * 那是营销卡的形态；工具级要的是「一块底 + 若干行」，所以这里一律用
 * `Frame.card()`（它铺的是 `box` + 白底）+ 真实的 `text` / `list` 行。
 *
 * 换骨架的依据（`checkDistinct` 按 `kind+x+y` 逐项比公共前缀，≥70% 判 error）：
 * 每套的**开局三件**都不同 —— 有的从 appbar 进、有的从 title 进、有的先铺 tabs、
 * 有的是左侧导轨（navrail）、有的是抽屉压暗层。所以同组内不会因为
 * 「都有一块底 + 一行标题」被判雷同。
 *
 * 读 node.tsx 得到的几条硬约束，写之前必须知道（否则做出来是空图）：
 *  - `tabs` / `navbar` / `tabbar` 按**空格**切词、最多 5–6 个；`chipgroup` 最多 **4** 个。
 *  - `list` 恒定多渲染一行 `demo.listSub`（中文是"副标题"）—— 所以它只用在
 *    「可点的导航行」上，数据单元格一律用 `text` 自己排版。
 *  - `chip` 恒定带一个 ✓ 图标、`iconbtn` 恒定是 、`fab` 是 + —— 模板层改不了图标，
 *    分页页码这类「纯数字」控件改用 `button` / `primary`。
 *  - `avatar` / `cover` 的 `text` 不渲染，但它们在 TEXT_KINDS 里，文案不能留空（守卫会拦）。
 *  - `dropdown` 的选项来自 `text` 按空格切词（≤6），只给一个词时回落 demo 词表。
 *  - `appbar` 内部固定是 24px 状态栏 + 48px 标题栏（合计 72），而 `Frame.appbar()`
 *    给的是 56 —— 外层是 `overflow:hidden` 的 flex column，两个子项会被 flex 压扁到
 *    约 19 + 37 而不是被裁掉，19px 标题仍完整，所以直接用 `f.appbar()`，
 *    不自己改成 72（改了就跟 arch-auth 的骨架不一致，也没实际收益）。
 *
 * 本文件**不 import React**，可被 vitest 直接覆盖。
 */
import type { Tpl } from "../templates"
import { Frame, SKIN_TOOL } from "./arch"

const S = SKIN_TOOL

/** 表头 / 次级面：比页面底深一档，工具级的"分区条" */
const HEAD = "#E3E3E7"
/** 柱图/折线的主色与次色（次色用中性灰，峰值用强调黑 —— 一眼能看出哪根最高） */
const BAR_HI = "#111114"
const BAR_LO = "#7C7C84"
/** 抽屉外的压暗层 */
const SCRIM = "#D9D9DE"

/**
 * 底部标签栏。
 *
 * 不用 `Frame.tabbar()`：那个 helper 把文案写死成"首页 发现 消息 我的"，
 * 那是消费级的四个 tab。工具级的标签是**业务词**（看板 / 漏斗 / 时间线），
 * 写死就等于每套模板底部都一样 —— 换骨架的意义全没了。
 * `tabbar` 在 node.tsx 里与 `navbar` 同一分支：按空格切词、最多 5 个。
 */
function tabbar(f: Frame, labels: string): void {
  f.put("tabbar", 0, f.H - 72, f.W, 72, labels)
}

/* ══════════════════ 一、数据视图 ══════════════════ */

/** d-board · 数据看板 —— 顶栏进，三段式：概览指标 / 柱图 / 异常告警 */
function board(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("数据看板")
  f.put("tabs", 16, 84, 380, 44, "总览 渠道 商品")

  // 概览指标：一块白底横排三列，省掉三个独立小卡的边框噪声
  const kpi = f.card(16, 140, 380, 84)
  f.put("text", kpi.ix, kpi.iy + 24, 108, 24, "成交额 ¥12.9万")
  f.put("text", kpi.ix + 120, kpi.iy + 24, 108, 24, "订单数 3,412")
  f.put("text", kpi.ix + 240, kpi.iy + 24, 108, 24, "退款率 1.42%")

  // 趋势柱图：四根柱 + 峰值强调黑；渠道占比并进图标题（靠定宽折行成两行），省一行
  const chart = f.card(16, 240, 380, 296)
  f.put("text", chart.ix, chart.iy, chart.iw, 48, "近 7 日成交额（万元）· 环比 +12.4%　渠道 天猫 42% 抖音 31% 京东 18%")
  const base = chart.iy + 224
  const bars: [number, number, string][] = [
    [72, 64, BAR_HI],
    [156, 96, BAR_LO],
    [240, 80, BAR_LO],
    [324, 112, BAR_HI],
  ]
  for (const [x, h, c] of bars) f.put("box", x, base - h, 44, h, "", { style: c })

  // 异常告警：工具级最有价值的一段 —— 可滚动的待处理清单
  const warn = f.card(16, 552, 380, 120)
  f.put("text", warn.ix, warn.iy, 220, 24, "异常告警 3 条待处理")
  f.put("button", 272, warn.iy - 4, 108, 32, "查看全部")
  f.put("text", warn.ix, warn.iy + 32, warn.iw, 52, "· 3 个 SKU 库存低于安全线 · 落地页 B 转化率环比 -18%")

  f.put("splitbtn", 16, 712, 380, 56, "导出日报", { note: "分享" })
  tabbar(f, "看板 明细 订阅 我的")
  return { id: "t-d-board", name: "数据看板 · 指标 + 柱图", desc: "概览 / 趋势 / 告警三段式，底部导出", bg: S.bg, items: f.items }
}

/** d-chart · 折线统计 —— 无 appbar，从大标题进；折线用等距小方块折出锯齿 */
function chartLine(): Tpl {
  const f = new Frame("phoneSm", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("title", 16, 24, 240, 36, "转化漏斗")
  f.put("chipgroup", 16, 72, 343, 36, "7 天 30 天 本季 自定义")

  const g = f.card(16, 120, 343, 276)
  f.put("text", g.ix, g.iy, g.iw, 24, "日转化率 3.86% · 环比上周 +12.4%")
  // 折线用 5 个等距小方块折出锯齿：底边统一落在 y=344（= g.iy+208），顶边高低即趋势
  const tops = [320, 304, 332, 288, 264]
  tops.forEach((y, i) => f.put("box", 60 + i * 64, y, 20, 24, "", { style: BAR_HI }))
  f.put("text", g.ix, g.iy + 220, g.iw, 24, "曝光 128.4 万 → 点击 9.63 万 → 支付 3.89 万")

  f.put("title", 16, 436, 240, 32, "分渠道明细")
  f.put("text", 16, 480, 343, 24, "搜索 4.21%　信息流 3.72%　私域 5.10%")
  f.put("text", 16, 508, 343, 24, "直接访问 2.04%　其他来源 1.88%")

  const tip = f.card(16, 556, 343, 120)
  f.put("text", tip.ix, tip.iy, tip.iw, 52, "投放建议：私域转化最高，建议把 15% 预算从信息流迁移到私域。")
  f.put("ghost", 16, 688, 188, 44, "切换指标")
  f.put("button", 216, 688, 143, 44, "分享报告")

  tabbar(f, "趋势 漏斗 渠道 报表")
  return { id: "t-d-chart", name: "折线统计 · 单指标下钻", desc: "区间切换 + 折线 + 分渠道明细 + 建议", bg: S.bg, items: f.items }
}

/** d-table · 数据表格 —— 表头条 + 等宽列，真表格形态（手机端不做横向滚动表格） */
function table(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("订单明细")
  f.put("search", 16, 84, 380, 44, "订单号 / 买家昵称 / 商品")
  f.put("chipgroup", 16, 136, 380, 36, "全部 12 待付款 3 已发货 26")

  // 表头条比数据行深一档 —— 工具级表格不靠字号分层，靠底色。
  // 这里直接铺一条 box 而不是套 f.card()：表头不需要内边距，两层白底会糊成一片。
  f.put("box", 16, 184, 380, 36, "", { style: HEAD })
  f.put("text", 28, 190, 148, 24, "订单 / 买家")
  f.put("text", 184, 190, 192, 24, "金额 · 状态")

  const rows: [string, string][] = [
    ["SO-2409187 · 张一凡", "¥1,299.00 · 待发货"],
    ["SO-2409186 · 黎小雨", "¥89.00 · 已完成"],
    ["SO-2409185 · 陈牧之", "¥2,480.00 · 退款中"],
  ]
  rows.forEach(([a, b], i) => {
    const y = 224 + i * 44
    f.put("box", 16, y, 380, 40, "", { style: S.card })
    f.put("text", 28, y + 8, 148, 24, a)
    f.put("text", 184, y + 8, 192, 24, b)
  })


  f.put("dropdown", 16, 376, 380, 40, "共 128 条 · 合计 ¥4,224.00　排序 金额从高到低 时间从新到旧")
  f.put("ghost", 16, 440, 380, 44, "导出 CSV 并批量处理")
  tabbar(f, "明细 统计 导出 设置")
  return { id: "t-d-table", name: "数据表格 · 等宽列", desc: "表头条 + 等宽列数据行，手机端不做横向表格", bg: S.bg, items: f.items }
}

/** d-filter · 筛选栏 —— 纯表单屏：四组条件 + 底部双按钮，没有内容区 */
function filterBar(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("筛选条件")

  const groups: [string, string][] = [
    ["时间范围", "今天 近 7 天 近 30 天 全部"],
    ["订单状态", "待付款 待发货 已完成 已退款"],
  ]
  let y = 92
  for (const [label, opts] of groups) {
    f.put("title", 16, y, 240, 32, label)
    f.put("chipgroup", 16, y + 40, 380, 36, opts)
    y += 104
  }

  f.put("title", 16, y, 240, 32, "客单价区间")
  f.put("slider", 16, y + 40, 380, 32)
  f.put("text", 16, y + 80, 380, 24, "¥0 — ¥5,000 以上")

  f.put("title", 16, y + 128, 240, 32, "配送方式")
  f.put("radio", 16, y + 168, 200, 32, "标准快递（包邮）")
  f.put("radio", 232, y + 168, 164, 32, "次日达")

  f.put("title", 16, y + 228, 240, 32, "其他条件")
  f.put("switch", 16, y + 268, 64, 32)
  f.put("text", 92, y + 268, 304, 32, "仅看有物流轨迹的订单")

  // 底部两键也挂在 y 上：加一组条件时按钮跟着走，不会静默压到 slider
  f.put("text", 16, y + 332, 380, 24, "已选 4 项条件 · 预计命中 1,284 条")
  f.put("primary", 16, y + 372, 380, 56, "应用筛选", { note: "返回结果" })
  f.put("ghost", 16, y + 436, 380, 48, "清空全部条件")
  return { id: "t-d-filter", name: "筛选栏 · 全屏条件", desc: "四组条件 + 命中预估，无内容区", bg: S.bg, items: f.items }
}

/** d-page · 分页列表 —— 列表 + 显式分页器（上一页 / 页码 / 下一页） */
function pagedList(): Tpl {
  const f = new Frame("phoneSm", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("title", 16, 24, 240, 36, "工单记录")
  f.put("text", 16, 64, 343, 24, "近 30 天 · 共 148 条 · 第 1 / 5 页")
  f.put("search", 16, 96, 343, 40, "搜索工单标题或编号")

  const rows: [string, string][] = [
    ["TK-4821 · 支付失败率突增", "待处理 · 负责人 陈砚 · 6 月 18 日"],
    ["TK-4819 · 退款到账延迟", "处理中 · 负责人 黎小雨 · 6 月 18 日"],
    ["TK-4816 · 商品图片违规", "待处理 · 负责人 周迟 · 6 月 17 日"],
  ]
  rows.forEach(([a, b], i) => {
    const c = f.card(16, 148 + i * 80, 343, 72)
    f.put("text", c.ix, c.iy, c.iw, 24, a)
    f.put("text", c.ix, c.iy + 24, c.iw, 24, b)
  })

  // 页码用 button / primary 而不是 chip —— chip 恒定带一个 ✓ 图标，纯数字会串味
  f.put("ghost", 16, 412, 72, 32, "上一页")
  f.put("button", 100, 412, 48, 32, "1")
  f.put("primary", 156, 412, 48, 32, "2")
  f.put("button", 212, 412, 48, 32, "3")
  f.put("ghost", 268, 412, 72, 32, "下一页")
  tabbar(f, "记录 待办 知识库 设置")
  return { id: "t-d-page", name: "分页列表 · 显式翻页", desc: "工单列表 + 上一页/页码/下一页", bg: S.bg, items: f.items }
}

/* ══════════════════ 二、工作台协作 ══════════════════ */

/** w-project · 项目列表 —— 开局先给一块"本周概览"，再进搜索与项目行 */
function projects(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("项目")

  const sum = f.card(16, 84, 380, 72)
  f.put("text", sum.ix, sum.iy, sum.iw, 24, "进行中 6 · 待评审 3 · 已逾期 2")
  f.put("text", sum.ix, sum.iy + 24, sum.iw, 24, "本周新增 4 个 · 迭代 24 明天到期")

  f.put("search", 16, 172, 380, 40, "搜索项目名称或编号 · 共 12 个")
  f.put("chipgroup", 16, 224, 380, 36, "我负责的 我参与的 全部 归档")

  const rows: [string, string][] = [
    ["官网改版 V3 · 进度 68%", "8 位成员 · 里程碑还剩 2 个"],
    ["支付网关迁移 · 进度 42%", "5 位成员 · 风险等级 高"],
    ["Q3 品牌手册 · 待评审", "3 位成员 · 6 月 20 日评审"],
  ]
  // 卡高 72：两行 24px 正文 + 上下各 16 内边距，行距 80（行间留 8px 缝）
  rows.forEach(([a, b], i) => {
    const c = f.card(16, 272 + i * 80, 380, 72)
    f.put("text", c.ix, c.iy, c.iw, 24, a)
    f.put("text", c.ix, c.iy + 24, c.iw, 24, b)
  })

  f.put("text", 16, 524, 340, 24, "按最近访问排序 · 只显示未归档")
  f.put("ghost", 16, 568, 380, 44, "导出项目清单")
  f.put("extfab", 216, 760, 180, 56, "新建项目")
  tabbar(f, "项目 任务 日历 我的")
  return { id: "t-w-project", name: "工作台 · 项目列表", desc: "概览条 + 搜索 + 项目行 + 扩展 FAB", bg: S.bg, items: f.items }
}

/** w-board · 任务看板 —— 从 tabs 进，看板态用两列窄卡并排 + linearbar 表达进度 */
function kanban(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("tabs", 0, 0, 412, 48, "看板 表格 日历 时间线")
  f.put("chipgroup", 16, 64, 380, 36, "全部 我负责 本迭代 已逾期")

  f.put("title", 16, 116, 248, 32, "进行中 · 4")
  // 看板态在手机上是「两列窄卡并排」，不是真三列横滚；进度用 linearbar 表达
  const cols: [number, string, string, string, string][] = [
    [16, "ETD-302 补齐退款文案", "负责 陈砚 · P1", "截止 6 月 20 日", "60%"],
    [212, "ETD-305 接入 SSO", "负责 黎小雨 · P2", "截止 6 月 24 日", "30%"],
  ]
  for (const [x, name, owner, due, pct] of cols) {
    const c = f.card(x, 160, 184, 168)
    f.put("text", c.ix, c.iy, 152, 24, name)
    f.put("text", c.ix, c.iy + 24, 152, 24, owner)
    f.put("text", c.ix, c.iy + 48, 152, 24, due)
    f.put("linearbar", c.ix, c.iy + 80, 152, 24, pct)
  }

  f.put("title", 16, 348, 248, 32, "待开始 · 2")
  const todo = f.card(16, 392, 380, 48)
  f.put("text", todo.ix, todo.iy, todo.iw, 24, "ETD-311 灰度开关 · 3 位成员 · P2")

  f.put("primary", 16, 760, 380, 56, "新建任务", { note: "新建" })
  return { id: "t-w-board", name: "工作台 · 任务看板", desc: "看板/表格/日历切换 + 双列任务卡", bg: S.bg, items: f.items }
}

/** w-detail · 详情 + 评论 —— 开局是状态 chip 而非 appbar，紧凑详情屏 */
function detail(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("任务详情")
  f.put("chip", 16, 84, 80, 28, "进行中")

  f.put("avatar", 16, 128, 40, 40, "陈")
  f.put("title", 68, 128, 328, 36, "补齐退款文案与状态机")
  f.put("text", 68, 168, 328, 24, "ETD-302 · 迭代 24 · 6 月 12 日创建")
  f.put("divider", 0, 204, 412, 1)

  f.put("text", 16, 220, 380, 84, "退款流程目前只有「已申请」「已到账」两态，缺少失败与部分到账分支，需要补齐文案与状态机定义，并同步客服团队话术。")
  f.put("title", 16, 324, 248, 32, "子任务 · 3")
  f.put("check", 16, 368, 380, 32, "梳理现有状态枚举")
  f.put("check", 16, 408, 380, 32, "补充失败态文案")
  f.put("divider", 0, 460, 412, 1)

  f.put("avatar", 16, 480, 40, 40, "黎")
  f.put("text", 68, 480, 328, 44, "黎小雨：失败态文案我今天下班前给到。")
  f.put("input", 16, 540, 380, 44, "写下你的评论…")
  f.put("splitbtn", 16, 600, 380, 48, "发送评论")
  f.put("avatargroup", 16, 684, 180, 40)
  f.put("text", 212, 688, 184, 24, "4 人正在关注")
  return { id: "t-w-detail", name: "工作台 · 详情与评论", desc: "状态 + 描述 + 子任务 + 评论输入", bg: S.bg, items: f.items }
}

/** w-member · 成员管理 —— 头像 + 两行信息的重复行组，底部批量操作 */
function members(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("成员与权限")
  f.put("title", 16, 92, 248, 32, "12 位成员 · 3 个角色")
  f.put("search", 16, 136, 380, 40, "搜索姓名或邮箱")
  f.put("chipgroup", 16, 188, 380, 36, "全部 管理员 编辑者 访客")

  const rows: [string, string, string][] = [
    ["陈", "陈砚 · 管理员", "chenyan@etd.cn · 全部工作区"],
    ["黎", "黎小雨 · 编辑者", "lixiaoyu@etd.cn · 12 项待办"],
    ["周", "周迟 · 编辑者", "zhouchi@etd.cn · 2 小时前活跃"],
  ]
  rows.forEach(([a, b, c2], i) => {
    const y = 248 + i * 76
    f.put("avatar", 16, y, 40, 40, a)
    f.put("text", 68, y, 328, 24, b)
    f.put("text", 68, y + 24, 328, 24, c2)
  })

  f.put("divider", 0, 480, 412, 1)
  f.put("dropdown", 16, 496, 380, 40, "批量操作 调整角色 移出工作区")
  f.put("primary", 16, 760, 380, 56, "邀请成员", { note: "邀请" })
  return { id: "t-w-member", name: "工作台 · 成员管理", desc: "角色分栏 + 成员行 + 批量操作", bg: S.bg, items: f.items }
}

/** w-timeline · 时间线 —— 周期分隔文字 + 事件块，日期写在标题位 */
function timeline(): Tpl {
  const f = new Frame("phoneSm", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("迭代时间线")
  f.put("chipgroup", 16, 84, 343, 36, "全部 里程碑 提交 评论")
  f.put("dividertext", 16, 132, 343, 24, "第 24 迭代 · 6 月 10 – 24 日")

  const events: [string, string][] = [
    ["6 月 10 日 · 迭代启动会", "参与 8 人 · 纪要已归档"],
    ["6 月 14 日 · 灰度环境部署", "构建 #4821 · 16 项检查全通过"],
    ["6 月 18 日 · 支付回调联调", "陈砚 · 与清算团队对齐口径"],
    ["6 月 22 日 · 发布评审", "待评审 · 2 人已通过"],
  ]
  events.forEach(([a, b], i) => {
    const c = f.card(16, 164 + i * 88, 343, 76)
    f.put("text", c.ix, c.iy, c.iw, 24, a)
    f.put("text", c.ix, c.iy + 24, c.iw, 24, b)
  })
  f.put("ghost", 16, 528, 343, 44, "加载更早的记录")

  tabbar(f, "时间线 任务 文档 设置")
  return { id: "t-w-timeline", name: "工作台 · 迭代时间线", desc: "周期分组 + 事件块，日期进标题位", bg: S.bg, items: f.items }
}

/* ══════════════════ 三、应用外壳 ══════════════════ */

/** s-nav · 侧栏导航 —— 抽屉打开态：左导轨 + 右压暗层，全场唯一用 navrail 做主导航的 */
function sideNav(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("box", 244, 0, f.W - 244, f.H, "", { style: SCRIM })
  f.put("navrail", 0, 0, 244, 892, "仪表盘 项目 任务 报表 成员 设置")
  f.put("ghost", 152, 24, 80, 40, "关闭")

  //  navrail 内部是 48px 菜单圈 + 6 个「56×32 图标 + 文字」竖排（node.tsx 逐行算下来
  // 占满 y≈16–394，且横向吃满整个 244 宽）。所以抽屉里除了导轨本身和右上角的关闭键，
  // 其余内容一律从 y=412 以下起 —— 否则文字会从导轨图标底下穿过去。
  f.put("divider", 0, 412, 244, 1)
  f.put("avatar", 16, 432, 40, 40, "陈")
  f.put("text", 68, 436, 160, 24, "陈砚 · 管理员")

  f.put("divider", 0, 496, 244, 1)
  f.put("text", 16, 512, 212, 24, "工作区 · 3")
  f.put("text", 16, 544, 160, 24, "产品中台")
  f.put("badge", 184, 544, 44, 24, "3")
  f.put("text", 16, 576, 212, 24, "增长实验")
  f.put("text", 16, 608, 212, 24, "数据中台")

  f.put("divider", 0, 652, 244, 1)
  f.put("text", 16, 668, 212, 24, "常用")
  f.put("text", 16, 700, 212, 24, "接口文档 · 发布记录")
  f.put("ghost", 16, 736, 212, 44, "退出当前工作区")
  return { id: "t-s-nav", name: "应用外壳 · 侧栏抽屉", desc: "导航导轨 + 工作区切换 + 常用入口", bg: S.bg, items: f.items }
}

/** s-topsearch · 顶栏 + 搜索 —— 搜索屏：范围分栏 + 最近 + 命令 + 示例问句 */
function topSearch(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("全局搜索")
  f.put("search", 16, 84, 380, 44, "搜索文件、任务、成员或命令")
  f.put("chipgroup", 16, 140, 380, 36, "全部 文件 任务 成员")

  f.put("dividertext", 16, 192, 380, 24, "最近搜索")
  f.put("text", 16, 228, 380, 24, "季度 OKR 模板")
  f.put("text", 16, 260, 380, 24, "支付网关 迁移计划 · 张一凡")

  f.put("dividertext", 16, 340, 380, 24, "快捷命令")
  const cmd = f.card(16, 376, 380, 128)
  f.put("text", cmd.ix, cmd.iy, cmd.iw, 24, "⌘ K　打开命令面板")
  f.put("text", cmd.ix, cmd.iy + 28, cmd.iw, 24, "⌘ ⇧ P　跳转到指定项目")
  f.put("text", cmd.ix, cmd.iy + 56, cmd.iw, 24, "⌘ ⇧ N　新建任务")

  f.put("dividertext", 16, 528, 380, 24, "试试这样搜")
  f.put("text", 16, 564, 380, 24, "「导出上个月的埋点数据」")
  f.put("text", 16, 592, 380, 24, "「谁在 ETD-302 里提到了我」")

  f.put("check", 16, 632, 280, 32, "在全部工作区内搜索")
  f.put("splitbtn", 16, 688, 380, 56, "在全部结果中搜索", { note: "查看结果" })
  f.put("snack", 16, 760, 380, 52, "已切换到「文件」范围")
  f.put("fab", 336, 824, 56, 56, "+")
  return { id: "t-s-topsearch", name: "应用外壳 · 顶栏搜索", desc: "范围分栏 + 最近 + 命令面板入口", bg: S.bg, items: f.items }
}

/** s-dash · 仪表盘 —— 窄左导轨 + 内容区，唯一的「常驻侧栏」布局 */
function shellDash(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("navrail", 0, 0, 72, 892, "仪表盘 项目 任务 报表 成员")
  f.put("title", 88, 20, 240, 36, "运营仪表盘")

  const hero = f.card(88, 76, 308, 72)
  f.put("text", hero.ix, hero.iy, hero.iw, 48, "活跃用户 24,180 · 环比 +6.2%　数据每 10 分钟刷新一次")

  const tiles: [number, string, string][] = [
    [88, "任务完成率", "87%"],
    [248, "平均响应", "2.4 小时"],
  ]
  for (const [x, label, value] of tiles) {
    const c = f.card(x, 164, 148, 88)
    f.put("text", c.ix, c.iy, c.iw, 24, label)
    f.put("text", c.ix, c.iy + 28, c.iw, 28, value)
  }

  f.put("divider", 88, 268, 308, 1)
  f.put("title", 88, 284, 240, 32, "待办概览")
  f.put("text", 88, 328, 308, 24, "· 3 个迭代将在本周到期 · 12 条线上告警未认领")
  f.put("linearbar", 88, 380, 308, 24, "68%")
  f.put("text", 88, 412, 308, 24, "季度目标完成度 · 距季度末 41 天")
  f.put("ghost", 88, 460, 148, 44, "查看全部")
  f.put("ghost", 248, 460, 148, 44, "添加成员")
  f.put("fab", 332, 760, 56, 56, "+")
  return { id: "t-s-dash", name: "应用外壳 · 仪表盘", desc: "窄左导轨 + 指标块 + 待办概览", bg: S.bg, items: f.items }
}

/** s-settings · 设置页 —— 分区标题 + `list` 导航行（唯一大量用 list 的屏） */
function settings(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("设置")

  f.put("text", 16, 92, 200, 24, "账号")
  f.put("list", 16, 120, 380, 44, "个人资料")
  f.put("list", 16, 168, 380, 44, "登录与安全")
  f.put("divider", 0, 224, 412, 1)
  f.put("text", 16, 240, 200, 24, "工作区")
  f.put("list", 16, 268, 380, 44, "成员与权限")
  f.put("list", 16, 316, 380, 44, "集成与 Webhook")
  f.put("list", 16, 364, 380, 44, "计费与用量")
  f.put("divider", 0, 420, 412, 1)
  f.put("text", 16, 436, 200, 24, "外观与偏好")
  f.put("chipgroup", 16, 464, 380, 36, "浅色 深色 跟随系统")
  f.put("switch", 16, 520, 64, 32)
  f.put("text", 92, 520, 304, 32, "紧凑列表模式")
  f.put("ghost", 16, 596, 380, 52, "退出登录")
  tabbar(f, "设置 帮助 反馈 版本")
  return { id: "t-s-settings", name: "应用外壳 · 设置页", desc: "分区列表 + 主题切换 + 开关行", bg: S.bg, items: f.items }
}

/** s-notify · 通知中心 —— 日期分隔 + 头像通知行，无 appbar 也无搜索框 */
function notify(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("title", 16, 20, 248, 36, "通知中心")
  f.put("chipgroup", 16, 72, 380, 36, "全部 未读 提及 系统")

  const groups: [string, [string, string, string][]][] = [
    ["今天", [
      ["李", "李文澜 提到了你", "「支付网关迁移」的里程碑排期要改"],
      ["系", "系统告警", "3 台节点内存使用率超过 90%"],
    ]],
    ["昨天", [
      ["周", "周迟 评论了 ETD-302", "「失败态文案我今天下班前给到」"],
    ]],
  ]
  let y = 152
  for (const [label, items] of groups) {
    f.put("dividertext", 16, y - 32, 380, 24, label)
    for (const [a, b, c2] of items) {
      const c = f.card(16, y, 380, 76)
      f.put("avatar", c.ix, c.iy, 40, 40, a)
      f.put("text", c.ix + 52, c.iy, 280, 24, b)
      f.put("text", c.ix + 52, c.iy + 24, 280, 24, c2)
      y += 84
    }
    // 组与组之间要留出下一个分隔文字的位置，否则 dividertext 会压在上一组的卡上
    y += 32
  }
  f.put("check", 16, y, 240, 32, "全部标记为已读")
  tabbar(f, "通知 搜索 我的")
  return { id: "t-s-notify", name: "应用外壳 · 通知中心", desc: "日期分组 + 提及/系统通知行", bg: S.bg, items: f.items }
}

export const TOOL_TPLS: Tpl[] = [
  board(), chartLine(), table(), filterBar(), pagedList(),
  projects(), kanban(), detail(), members(), timeline(),
  sideNav(), topSearch(), shellDash(), settings(), notify(),
]
