/**
 * A 轮 · 专业/工业级网页长页。
 *
 * 加这一批之前，库里 60 套网页模板**全是消费级品牌**（cn-a/b/c、intl-a/b/c），
 * 专业/工业方向是空的 —— 设计师做 B 端、企业站、SaaS 时没有可参照的骨架。
 * 这一切片专补这个缺口。
 *
 * 与消费级的区别（决定几何，不能只换文案）：
 * - 不用大圆角与暖色。底中性白，卡片浅灰，圆角 12。
 * - 层级靠**字号与留白**建立，不靠色块堆叠 —— 企业站不需要"热闹"。
 * - 首屏信息密度高：价值主张 + 可信度 + 立即行动，三块并列而不是拉长 hero。
 * - 区块节奏规整，多用分隔线而不是卡片套卡片（AGENTS.md：列表型 UI 别卡片套卡片）。
 *
 * 硬约束见 `arch.test.ts`：kind 必须真实存在、坐标落 4dp、不越界、
 * TEXT_KINDS 必须有文案、公共前缀雷同率 <70%。
 */
import type { TItem } from "../../templates"
import type { WebLanding } from "../../lib/web-tpl"

/** 1280 宽。落地页高 2400–4200（web-tpl.ts 的约束）。 */
const W = 1280
/** 内容装订线：企业站比消费级站窄，信息密度更高 */
const SIDE = 80
const CW = W - SIDE * 2

/** 专业级视觉语言（与 arch.ts 的 SKIN_PRO 同源，这里只取真正用到的几个值） */
const LINE = "rgba(17,17,20,.12)"
const SUNK = "#F4F4F6"

const g4 = (n: number): number => Math.round(n / 4) * 4

class Web {
  readonly items: TItem[] = []
  /** 当前纵向游标 */
  y = 0
  readonly h: number

  constructor(h: number) {
    this.h = h
  }

  put(kind: string, x: number, y: number, w: number, hh: number, text = "", extra?: Partial<TItem>): TItem {
    const it = { kind: kind as TItem["kind"], x: g4(x), y: g4(y), w: g4(w), h: g4(hh), text, ...extra } as TItem
    this.items.push(it)
    return it
  }

  /** 区块间距：专业级用 96/128 的大留白建立节奏 */
  gap(n = 96): this {
    this.y += n
    return this
  }
}

/* ─────────────────────────── 1. 企业 SaaS ─────────────────────────── */
function saas(): WebLanding {
  const p = new Web(2760)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "产品 方案 定价 文档 关于", { style: "#FFFFFF" })
  // 品牌位用 `badge`（方块字标），不用 `logo` —— 后者不是合法 PartKind
  p.put("badge", SIDE, 18, 28, 28, "N")
  p.put("chipgroup", W - SIDE - 300, 20, 300, 24, "登录 免费试用")
  p.gap(112)
  p.put("title", SIDE, p.y, CW, 72, "把重复的流程交给自动化")
  p.put("text", SIDE, p.y + 88, 720, 60, "从线索到回款全链路可视，每一步都有据可查。团队协作不再依赖口头确认。")
  p.put("primary", SIDE, p.y + 176, 220, 52, "免费试用 14 天")
  p.put("ghost", SIDE + 240, p.y + 176, 180, 52, "预约演示")
  p.put("box", W - SIDE - 400, p.y - 24, 400, 280, "", { style: SUNK })
  p.put("text", W - SIDE - 368, p.y + 8, 336, 32, "本月节省工时")
  p.put("title", W - SIDE - 368, p.y + 48, 336, 60, "128 小时")
  p.gap(128)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(112)
  // 三列价值 —— 并列而非拉长，这是专业级首屏之后的标准节奏
  const cw = (CW - 96) / 3
  ;["线索自动分配", "回款周期追踪", "权限与审计"].forEach((t, i) => {
    const x = SIDE + i * (cw + 48)
    p.put("title", x, p.y, cw, 32, t)
    p.put("text", x, p.y + 44, cw, 88, ["按预设规则分派，超时自动升级并通知负责人。", "从开票到回款每个节点留痕，逾期项自动标红。", "操作留痕可回溯，角色权限按团队维度独立配置。"][i])
  })
  p.gap(96)
  p.put("title", SIDE, p.y, CW, 56, "客户怎么说")
  p.gap(64)
  ;["接入两周，回款周期从 45 天压到 28 天。流程图基本不用维护了。", "审计这块之前靠手工填表，现在自动留痕，验收直接过。", "销售和交付终于看同一张表了，不用再对数。"].forEach((q, i) => {
    const x = SIDE + i * (cw + 48)
    p.put("box", x, p.y, cw, 200, "", { style: "#FFFFFF" })
    p.put("text", x + 32, p.y + 32, cw - 64, 88, q)
    p.put("text", x + 32, p.y + 140, cw - 64, 24, ["某制造集团 · 销售总监", "某科技公司 · CTO", "某贸易公司 · 运营负责人"][i])
    p.y += 224
  })
  p.gap(64)
  p.put("dividertext", 0, p.y, W, 48, "常见问题")
  p.gap(64)
  ;["是否需要后端开发配合", "能否私有化部署", "历史数据如何迁移"].forEach((q) => {
    p.put("title", SIDE, p.y, CW, 28, q)
    p.put("text", SIDE, p.y + 36, 900, 48, "可以。我们提供标准接入文档与沙箱环境，常规场景半天即可完成对接，复杂场景由实施工程师协助。")
    p.y += 112
  })
  p.gap(64)
  p.put("title", SIDE, p.y, CW, 48, "开始使用")
  p.put("primary", SIDE, p.y + 64, 220, 52, "免费试用 14 天")
  p.put("text", W - SIDE - 420, p.y + 76, 420, 24, "无需信用卡 · 5 分钟完成接入")
  return { id: "web-p-saas", name: "企业 SaaS · 产品站", desc: "价值主张 / 三列价值 / 客户证言 / FAQ", styleNote: "中性白底、1280、靠留白建立层级", region: "cn", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

/* ─────────────────────────── 2. 制造业 / 工业 ─────────────────────────── */
function industry(): WebLanding {
  const p = new Web(2520)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "产品 解决方案 服务 案例 招聘", { style: "#FFFFFF" })
  p.put("badge", SIDE, 18, 28, 28, "M")
  p.gap(120)
  p.put("title", SIDE, p.y, 900, 64, "精密制造，从图纸到交付")
  p.put("text", SIDE, p.y + 80, 760, 52, "自有产线 32 条，检测设备 240 台，支持小批量多品种。")
  p.gap(120)
  p.put("cover", 0, p.y, W, 480, "", { style: SUNK })
  p.put("dividertext", 0, p.y + 480, W, 48, "制造能力")
  p.gap(80)
  // 参数用表格感的多列文本，而不是卡片
  const rows: [string, string, string, string][] = [
    ["最大加工尺寸", "1200 × 600 × 400 mm", "最大加工重量", "320 kg"],
    ["定位精度", "±0.015 mm", "重复定位精度", "±0.008 mm"],
    ["月产能", "18,000 件", "常规交期", "7–12 个工作日"],
    ["表面处理", "阳极氧化 / 喷砂 / 电镀", "检测报告", "全检 + 材质证明"],
  ]
  rows.forEach((r) => {
    p.put("box", SIDE, p.y, 200, 32, r[0], { style: SUNK })
    p.put("text", SIDE + 224, p.y, 320, 32, r[1])
    p.put("box", SIDE + 580, p.y, 200, 32, r[2], { style: SUNK })
    p.put("text", SIDE + 804, p.y, 316, 32, r[3])
    p.y += 56
  })
  p.gap(96)
  p.put("title", SIDE, p.y, CW, 44, "典型案例")
  p.gap(64)
  const cw2 = (CW - 64) / 3
  ;["新能源汽车电池结构件", "医疗影像设备外壳", "工业机器人关节"].forEach((t, i) => {
    const x = SIDE + i * (cw2 + 32)
    p.put("cover", x, p.y, cw2, 200, "", { style: SUNK })
    p.put("title", x, p.y + 220, cw2, 32, t)
    p.put("text", x, p.y + 260, cw2, 64, "从打样到量产共 11 轮迭代，公差稳定控制在 ±0.02 mm 以内。")
  })
  p.gap(96)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(80)
  p.put("title", SIDE, p.y, 720, 44, "获取报价")
  p.put("input", W - SIDE - 480, p.y, 480, 56, "留下联系方式获取方案与报价")
  p.put("primary", SIDE, p.y + 88, 220, 52, "提交需求")
  return { id: "web-p-industry", name: "工业制造 · 能力站", desc: "能力参数表 / 案例 / 线索收集", styleNote: "参数用表格感，不用卡片套卡片", region: "cn", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

/* ─────────────────────────── 3. 企业服务 / 咨询 ─────────────────────────── */
function consult(): WebLanding {
  const p = new Web(2400)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "服务 案例 方法论 团队 洞察", { style: "#FFFFFF" })
  p.put("badge", SIDE, 18, 28, 28, "C")
  p.gap(128)
  p.put("title", SIDE, p.y, 960, 64, "我们帮 B 端团队把系统理顺")
  p.put("text", SIDE, p.y + 84, 720, 52, "不卖方案，只做诊断与落地。合作过的团队平均上线周期缩短 40%。")
  p.gap(120)
  p.put("dividertext", 0, p.y, W, 48, "方法论")
  p.gap(64)
  // 三阶段 —— 横向步骤条，企业服务站的标准表达
  const st = ["诊断", "共创", "落地"]
  const sw = (CW - 128) / 3
  st.forEach((t, i) => {
    const x = SIDE + i * (sw + 64)
    p.put("badge", x, p.y, 40, 40, String(i + 1))
    p.put("title", x, p.y + 56, sw, 32, t)
    p.put("text", x, p.y + 100, sw, 96, [
      "两周内完成全链路访谈与数据盘点，输出一份可执行的问题清单。",
      "与你的团队一起定方案，我们不写 PRD，只陪你把决策做出来。",
      "按周交付可运行版本，每两周一次复盘，随时可以叫停。",
    ][i])
  })
  p.gap(112)
  p.put("dividertext", 0, p.y, W, 48, "合作模式")
  p.gap(64)
  const pw = (CW - 64) / 3
  ;["诊断包", "共创陪跑", "长期顾问"].forEach((t, i) => {
    const x = SIDE + i * (pw + 32)
    p.put("box", x, p.y, pw, 260, "", { style: "#FFFFFF" })
    p.put("title", x + 32, p.y + 32, pw - 64, 36, t)
    p.put("text", x + 32, p.y + 84, pw - 64, 72, ["两周，固定费用，交付问题清单与优先级建议。", "按月，双方各出一半人力，交付可运行版本。", "按季度，固定顾问天数，随时预约。"][i])
    p.put("divider", x + 32, p.y + 172, pw - 64, 1, "", { style: LINE })
    p.put("text", x + 32, p.y + 192, pw - 64, 28, ["¥ 32,000 起", "¥ 48,000 / 月", "¥ 12,000 / 月"][i])
  })
  p.gap(112)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(80)
  p.put("title", SIDE, p.y, 640, 44, "聊聊你的项目")
  p.put("input", W - SIDE - 420, p.y, 420, 56, "你的邮箱")
  p.put("primary", SIDE, p.y + 88, 200, 52, "预约 30 分钟")
  return { id: "web-p-consult", name: "企业咨询 · 服务站", desc: "方法论 / 三种合作模式 / 预约", styleNote: "价格直给，不藏", region: "cn", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

/* ─────────────────────────── 4. 开源项目 / 技术产品 ─────────────────────────── */
function opensource(): WebLanding {
  const p = new Web(2640)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "文档 示例 生态 关于", { style: "#FFFFFF" })
  p.put("badge", SIDE, 18, 28, 28, "O")
  p.put("chipgroup", W - SIDE - 240, 20, 240, 24, "GitHub 8.2k")
  p.gap(128)
  p.put("title", SIDE, p.y, 880, 64, "为前端设计者准备的组件引擎")
  p.put("text", SIDE, p.y + 84, 760, 52, "无运行时依赖，单文件产物，设计即代码。MIT 协议，可商用。")
  p.gap(112)
  // 代码块 —— 技术产品必须有真代码，不能只放截图
  p.put("box", SIDE, p.y, CW, 280, "", { style: "#1B1B1E" })
  p.put("text", SIDE + 32, p.y + 32, CW - 64, 32, "pnpm add @etd/core")
  p.put("text", SIDE + 32, p.y + 96, CW - 64, 152, "import { render } from '@etd/core'\n\nrender(design, {\n  platform: 'compose',\n  tokenFormat: 'dtcg',\n})")
  p.gap(120)
  p.put("dividertext", 0, p.y, W, 48, "六个平台，一份设计")
  p.gap(64)
  const tw = (CW - 5 * 24) / 6
  ;["Android", "iOS", "小程序", "React", "HTML", "Flutter"].forEach((t, i) => {
    const x = SIDE + i * (tw + 24)
    p.put("box", x, p.y, tw, 120, "", { style: SUNK })
    p.put("text", x, p.y + 48, tw, 28, t)
  })
  p.gap(112)
  p.put("dividertext", 0, p.y, W, 48, "特性")
  p.gap(64)
  p.put("title", SIDE, p.y, 560, 40, "设计即代码")
  p.put("text", SIDE, p.y + 52, 560, 88, "画布上的每个组件都有确定的几何与语义，导出时不猜、不近似、不丢信息。")
  p.put("title", SIDE + 640, p.y, 560, 40, "令牌是一等公民")
  p.put("text", SIDE + 640, p.y + 52, 560, 88, "颜色、圆角、间距、动效曲线全部走 DTCG 标准，六份产出的令牌表完全一致。")
  p.y += 168
  p.put("title", SIDE, p.y, 560, 40, "离线可用")
  p.put("text", SIDE, p.y + 52, 560, 88, "没有账号、没有后端、没有网络请求。双击打开就能编辑，产物可直接发给别人。")
  p.put("title", SIDE + 640, p.y, 560, 40, "AI 可协作")
  p.put("text", SIDE + 640, p.y + 52, 560, 88, "导出 Agent 规范文件，外部 Agent 也能产出符合契约的设计并导入回来。")
  p.gap(112)
  p.put("primary", SIDE, p.y, 240, 56, "立即开始")
  p.put("ghost", SIDE + 260, p.y, 200, 56, "阅读文档")
  return { id: "web-p-oss", name: "开源项目 · 技术产品站", desc: "代码块 / 平台矩阵 / 四特性", styleNote: "真代码 + 令牌承诺", region: "intl", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

/* ─────────────────────────── 5. 金融 / 政务级严谨 ─────────────────────────── */
function finance(): WebLanding {
  const p = new Web(2520)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "产品 安全保障 费率 帮助", { style: "#FFFFFF" })
  p.put("badge", SIDE, 18, 28, 28, "F")
  p.gap(128)
  p.put("title", SIDE, p.y, 840, 64, "对账，从三天缩短到三小时")
  p.put("text", SIDE, p.y + 84, 720, 52, "自动匹配流水、标记差异、生成凭证。全过程留痕，满足审计要求。")
  p.put("primary", SIDE, p.y + 160, 220, 52, "申请试用")
  p.gap(128)
  // 安全保障 —— 金融站的核心信任区，用编号列表而非卡片
  p.put("title", SIDE, p.y, 560, 40, "安全保障")
  ;["数据传输全程 TLS 1.3 加密，落盘 AES-256", "通过 ISO 27001 与 SOC 2 Type II 审计", "操作留痕不可篡改，支持按时间回溯"].forEach((t, i) => {
    p.put("badge", SIDE, p.y + 60 + i * 44, 24, 24, String(i + 1))
    p.put("text", SIDE + 40, p.y + 60 + i * 44, 520, 32, t)
  })
  p.put("title", SIDE + 640, p.y, 560, 40, "合规资质")
  ;["境内全节点数据加密", "双活部署 RPO < 1 分钟", "支持私有化与专属云"].forEach((t, i) => {
    p.put("badge", SIDE + 640, p.y + 60 + i * 44, 24, 24, String(i + 1))
    p.put("text", SIDE + 680, p.y + 60 + i * 44, 520, 32, t)
  })
  p.gap(128)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(96)
  p.put("title", SIDE, p.y, CW, 44, "费率")
  p.gap(64)
  // 顶部三个档位的切换（真实产品都有的入口），顺带让页面有可交互出口
  p.put("chipgroup", SIDE, p.y, 480, 44, "按月 按年 按量")
  p.gap(64)
  const fw = (CW - 64) / 3
  ;["基础版", "企业版", "旗舰版"].forEach((t, i) => {
    const x = SIDE + i * (fw + 32)
    p.put("box", x, p.y, fw, 280, "", { style: i === 1 ? SUNK : "#FFFFFF" })
    p.put("title", x + 32, p.y + 32, fw - 64, 32, t)
    p.put("text", x + 32, p.y + 80, fw - 64, 40, ["¥ 0", "¥ 1,200 / 月", "按量报价"][i])
    p.put("divider", x + 32, p.y + 136, fw - 64, 1, "", { style: LINE })
    p.put("text", x + 32, p.y + 156, fw - 64, 96, ["每月 500 笔对账额度", "不限额度 · 8 个席位 · 开放 API", "不限额度 · 私有化部署 · 专属客户经理"][i])
  })
  p.gap(128)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(80)
  p.put("title", SIDE, p.y, 640, 44, "常见问题")
  p.gap(64)
  ;["数据存放在哪里", "能否对接内部系统", "如何迁移历史数据"].forEach((q) => {
    p.put("title", SIDE, p.y, CW, 28, q)
    p.put("text", SIDE, p.y + 36, 900, 48, "默认存放在境内节点，企业版与旗舰版支持指定地域与私有化部署。提供标准 API 与沙箱环境。")
    p.y += 108
  })
  return { id: "web-p-finance", name: "金融 · 合规站", desc: "信任区 / 三档费率 / FAQ", styleNote: "编号列表建立可信度", region: "cn", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

/* ─────────────────────────── 6. 教育 / 培训 ─────────────────────────── */
function edu(): WebLanding {
  const p = new Web(2480)
  p.gap(96)
  p.put("navrail", 0, 0, W, 64, "课程 师资 作品集 价格 试听", { style: "#FFFFFF" })
  p.put("badge", SIDE, 18, 28, 28, "E")
  p.gap(128)
  p.put("title", SIDE, p.y, 880, 64, "从零到能接商单，用 16 周")
  p.put("text", SIDE, p.y + 84, 720, 52, "每两周一个可交付作品，导师逐个批改，不满意可随时退。")
  p.gap(120)
  // 课程路径 —— 纵向时间轴，与"三列卡片"区分开
  p.put("dividertext", 0, p.y, W, 48, "课程路径")
  p.gap(64)
  const weeks: [string, string, string][] = [
    ["第 1–4 周", "设计基础", "网格系统、字阶、色彩规范；作业：一套完整的卡片组件"],
    ["第 5–8 周", "界面实现", "响应式布局、状态设计、无障碍；作业：三个真实页面"],
    ["第 9–12 周", "设计系统", "令牌、组件库、文档规范；作业：可交付的组件包"],
    ["第 13–16 周", "作品集", "项目包装、讲述、报价；作业：一个可对外展示的案例"],
  ]
  weeks.forEach(([w1, t, d], i) => {
    const y = p.y + i * 120
    p.put("badge", SIDE, y, 32, 32, String(i + 1))
    p.put("text", SIDE + 56, y, 160, 32, w1)
    p.put("title", SIDE + 240, y, 320, 32, t)
    p.put("text", SIDE + 600, y, 600, 64, d)
  })
  p.gap(128)
  p.put("divider", 0, p.y, W, 1, "", { style: LINE })
  p.gap(96)
  p.put("title", SIDE, p.y, 560, 40, "导师")
  p.put("avatar", SIDE, p.y + 64, 64, 64, "师")
  p.put("title", SIDE + 88, p.y + 64, 400, 32, "12 年一线设计经验")
  p.put("text", SIDE + 88, p.y + 104, 480, 48, "主导过三个 B 端系统重构，带过 20 人设计团队。")
  p.gap(128)
  p.put("dividertext", 0, p.y, W, 48, "学员作品")
  p.gap(64)
  const gw = (CW - 96) / 4
  for (let i = 0; i < 4; i++) {
    const x = SIDE + i * (gw + 32)
    p.put("cover", x, p.y, gw, 200, "", { style: SUNK })
    p.put("text", x, p.y + 220, gw, 28, ["学员作品 01", "学员作品 02", "学员作品 03", "学员作品 04"][i])
  }
  p.gap(128)
  p.put("title", SIDE, p.y, 640, 44, "报名下一期")
  p.put("input", W - SIDE - 420, p.y, 420, 56, "你的手机号")
  p.put("primary", SIDE, p.y + 88, 200, 52, "免费试听一节")
  return { id: "web-p-edu", name: "教育 · 课程站", desc: "时间轴路径 / 师资 / 作品墙", styleNote: "路径用时间轴，不用卡片", region: "cn", w: W, h: p.h, bg: "#FFFFFF", items: p.items }
}

export const WEB_PRO_LANDINGS: readonly WebLanding[] = [saas(), industry(), consult(), opensource(), finance(), edu()]