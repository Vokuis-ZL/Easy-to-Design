import type { PartKind } from "./types";
// A 轮的三大品类模板（骨架库生成）。见文件末尾的接线说明。
import { AUTH_TPLS } from "./templates/arch-auth"
import { SHOP_TPLS } from "./templates/arch-shop"
import { TOOL_TPLS } from "./templates/arch-tool"
import { LLM_TPLS } from "./templates/arch-llm"
/**
 * 模板层的一个条目。
 *
 * `style` 是**唯一的自定义视觉出口**，且只应被「整块纯色」的 kind 使用
 * （见 `src/lib/spec.ts` 的 `STYLE_KINDS`，目前是 bg / box / card）：
 * 其余组件的配色一律由品牌令牌推导，模板不给开口子，否则品牌一致性无从谈起。
 * 取值是一个 CSS 颜色值（`#RRGGBB` / `rgb(...)` / `rgba(...)` / `transparent` /
 * `currentColor`）。这是用户 / AI / 模板作者直接输入的字符串，渲染前必须过
 * `sanitizeStyleColor()`；非法值静默忽略、回落调色板，绝不进入 style 属性。
 */
export interface TItem { kind: PartKind; x: number; y: number; w: number; h: number; text: string; note?: string; style?: string }
export interface Tpl { id: string; name: string; desc: string; bg: string; items: TItem[] }

/**
 * 手机整页模板库。
 *
 *  **新增模板集合必须同时展开进这个数组**，否则用户在灵感库里看不到。
 * 这类遗漏编译期不报错、测试也不报（本项目真实踩过一次：33 套模板与全部守卫都绿，
 * 但只有打开界面才看得见）。守卫在 `src/templates/arch.test.ts`
 * 的「 新模板真的接进了 TPLS」。
 *
 *  **不要给这个数组或下游断言写死套数**。它会随新切片增长，
 * 写死就是埋一个自动对不上的陷阱。
 */
export const TPLS: Tpl[] = [
{ id: "t-login", name: "登录页", desc: "标题输入登录", bg: "#FFFFFF", items: [
{ kind: "title", x: 32, y: 110, w: 280, h: 56, text: "欢迎回来" },
{ kind: "text", x: 32, y: 170, w: 280, h: 30, text: "登录后同步你的设计" },
{ kind: "input", x: 16, y: 240, w: 380, h: 56, text: "手机号" },
{ kind: "input", x: 16, y: 310, w: 380, h: 56, text: "密码" },
{ kind: "primary", x: 16, y: 400, w: 380, h: 56, text: "登录", note: "点击跳首页" },
{ kind: "text", x: 16, y: 470, w: 380, h: 30, text: "忘记密码？点我找回" },
{ kind: "divider", x: 16, y: 520, w: 380, h: 12, text: "" },
{ kind: "ghost", x: 16, y: 550, w: 380, h: 52, text: "微信一键登录" } ] },
{ id: "t-register", name: "注册页", desc: "三输入注册", bg: "#FFFFFF", items: [
{ kind: "title", x: 32, y: 100, w: 280, h: 56, text: "创建账号" },
{ kind: "input", x: 16, y: 200, w: 380, h: 56, text: "昵称" },
{ kind: "input", x: 16, y: 270, w: 380, h: 56, text: "手机号" },
{ kind: "input", x: 16, y: 340, w: 380, h: 56, text: "设置密码" },
{ kind: "check", x: 16, y: 410, w: 300, h: 36, text: "已阅读用户协议" },
{ kind: "primary", x: 16, y: 470, w: 380, h: 56, text: "注册" } ] },
{ id: "t-feed", name: "首页信息流", desc: "搜索标签卡片", bg: "#F5F5F5", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "发现" },
{ kind: "search", x: 16, y: 100, w: 380, h: 52, text: "搜索灵感" },
{ kind: "chip", x: 16, y: 165, w: 90, h: 36, text: "推荐" },
{ kind: "chip", x: 114, y: 165, w: 90, h: 36, text: "动效" },
{ kind: "chip", x: 212, y: 165, w: 90, h: 36, text: "模板" },
{ kind: "card", x: 16, y: 215, w: 380, h: 220, text: "今日精选" },
{ kind: "card", x: 16, y: 450, w: 380, h: 220, text: "新人必看" },
{ kind: "navbar", x: 0, y: 788, w: 412, h: 104, text: "首页 发现 我的" } ] },
{ id: "t-detail", name: "详情页", desc: "大图标题购买", bg: "#FFFFFF", items: [
{ kind: "cover", x: 0, y: 0, w: 412, h: 300, text: "" },
{ kind: "title", x: 16, y: 320, w: 380, h: 50, text: "高级前端界面课" },
{ kind: "badge", x: 16, y: 375, w: 90, h: 32, text: "热销" },
{ kind: "text", x: 16, y: 420, w: 380, h: 90, text: "从拖拽到上线，一套搞定页面搭建，含50种动效与整页模板。" },
{ kind: "divider", x: 16, y: 520, w: 380, h: 12, text: "" },
{ kind: "list", x: 16, y: 545, w: 380, h: 64, text: "课程目录" },
{ kind: "list", x: 16, y: 615, w: 380, h: 64, text: "学员评价" },
{ kind: "primary", x: 16, y: 720, w: 380, h: 56, text: "立即购买", note: "点击跳结算" } ] },
{ id: "t-profile", name: "个人中心", desc: "头像列表退出", bg: "#F5F5F5", items: [
{ kind: "avatar", x: 170, y: 90, w: 72, h: 72, text: "" },
{ kind: "title", x: 66, y: 175, w: 280, h: 44, text: "设计师小易" },
{ kind: "list", x: 16, y: 250, w: 380, h: 64, text: "我的作品" },
{ kind: "list", x: 16, y: 320, w: 380, h: 64, text: "我的收藏" },
{ kind: "list", x: 16, y: 390, w: 380, h: 64, text: "设置" },
{ kind: "primary", x: 16, y: 490, w: 380, h: 56, text: "退出登录" },
{ kind: "navbar", x: 0, y: 788, w: 412, h: 104, text: "首页 发现 我的" } ] },
{ id: "t-settings", name: "设置页", desc: "开关列表", bg: "#FFFFFF", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "设置" },
{ kind: "list", x: 16, y: 110, w: 300, h: 64, text: "深色模式" },
{ kind: "switch", x: 320, y: 115, w: 64, h: 48, text: "" },
{ kind: "list", x: 16, y: 185, w: 300, h: 64, text: "消息通知" },
{ kind: "switch", x: 320, y: 190, w: 64, h: 48, text: "" },
{ kind: "list", x: 16, y: 260, w: 380, h: 64, text: "清理缓存" },
{ kind: "list", x: 16, y: 330, w: 380, h: 64, text: "关于我们" } ] },
{ id: "t-search", name: "搜索页", desc: "搜索标签结果", bg: "#FFFFFF", items: [
{ kind: "search", x: 16, y: 60, w: 380, h: 52, text: "搜索组件模板" },
{ kind: "tabs", x: 0, y: 125, w: 412, h: 48, text: "全部 组件 模板" },
{ kind: "chip", x: 16, y: 190, w: 110, h: 36, text: "热门搜索" },
{ kind: "list", x: 16, y: 240, w: 380, h: 64, text: "液态玻璃按钮" },
{ kind: "list", x: 16, y: 310, w: 380, h: 64, text: "登录页模板" },
{ kind: "list", x: 16, y: 380, w: 380, h: 64, text: "图标动效库" } ] },
{ id: "t-cart", name: "购物车", desc: "商品结算", bg: "#F5F5F5", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "购物车" },
{ kind: "card", x: 16, y: 110, w: 380, h: 150, text: "界面课·年卡" },
{ kind: "card", x: 16, y: 275, w: 380, h: 150, text: "图标库·永久" },
{ kind: "text", x: 16, y: 450, w: 200, h: 36, text: "合计 ¥199" },
{ kind: "primary", x: 16, y: 500, w: 380, h: 56, text: "去结算", note: "点击跳结算" } ] },
{ id: "t-checkout", name: "结算页", desc: "地址优惠提交", bg: "#FFFFFF", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "确认订单" },
{ kind: "list", x: 16, y: 110, w: 380, h: 64, text: "收货地址" },
{ kind: "list", x: 16, y: 185, w: 380, h: 64, text: "优惠券" },
{ kind: "divider", x: 16, y: 265, w: 380, h: 12, text: "" },
{ kind: "text", x: 16, y: 290, w: 380, h: 36, text: "实付 ¥179" },
{ kind: "primary", x: 16, y: 350, w: 380, h: 56, text: "提交订单" } ] },
{ id: "t-chat", name: "聊天页", desc: "气泡输入发送", bg: "#EFEFEF", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "设计助手" },
{ kind: "text", x: 16, y: 110, w: 260, h: 44, text: "你好，需要什么界面？" },
{ kind: "text", x: 136, y: 165, w: 260, h: 44, text: "来个登录页模板" },
{ kind: "text", x: 16, y: 220, w: 260, h: 44, text: "已生成，去看看吧" },
{ kind: "input", x: 16, y: 780, w: 290, h: 52, text: "输入消息" },
{ kind: "button", x: 316, y: 780, w: 80, h: 52, text: "发送" } ] },
{ id: "t-music", name: "音乐播放", desc: "封面进度控制", bg: "#111111", items: [
{ kind: "cover", x: 56, y: 100, w: 300, h: 300, text: "" },
{ kind: "title", x: 66, y: 420, w: 280, h: 44, text: "深夜代码" },
{ kind: "text", x: 66, y: 465, w: 280, h: 30, text: "剪辑师小易" },
{ kind: "slider", x: 16, y: 520, w: 380, h: 44, text: "" },
{ kind: "button", x: 56, y: 590, w: 80, h: 52, text: "上" },
{ kind: "primary", x: 166, y: 590, w: 80, h: 52, text: "播" },
{ kind: "button", x: 276, y: 590, w: 80, h: 52, text: "下" } ] },
{ id: "t-gallery", name: "相册页", desc: "四宫格加导航", bg: "#FFFFFF", items: [
{ kind: "title", x: 16, y: 70, w: 200, h: 50, text: "相册" },
{ kind: "cover", x: 16, y: 135, w: 182, h: 150, text: "" },
{ kind: "cover", x: 214, y: 135, w: 182, h: 150, text: "" },
{ kind: "cover", x: 16, y: 300, w: 182, h: 150, text: "" },
{ kind: "cover", x: 214, y: 300, w: 182, h: 150, text: "" },
{ kind: "navbar", x: 0, y: 788, w: 412, h: 104, text: "首页 发现 我的" } ] },
{ id: "t-news", name: "新闻页", desc: "标签卡片列表", bg: "#F5F5F5", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "头条" },
{ kind: "tabs", x: 0, y: 88, w: 412, h: 48, text: "推荐 科技 设计" },
{ kind: "card", x: 16, y: 150, w: 380, h: 220, text: "今日大事件" },
{ kind: "list", x: 16, y: 385, w: 380, h: 64, text: "快讯一" },
{ kind: "list", x: 16, y: 455, w: 380, h: 64, text: "快讯二" },
{ kind: "navbar", x: 0, y: 788, w: 412, h: 104, text: "首页 发现 我的" } ] },
{ id: "t-dash", name: "仪表盘", desc: "数据卡片", bg: "#FFFFFF", items: [
{ kind: "title", x: 16, y: 70, w: 200, h: 50, text: "数据总览" },
{ kind: "box", x: 16, y: 135, w: 182, h: 120, text: "今日访问 1280" },
{ kind: "box", x: 214, y: 135, w: 182, h: 120, text: "新增用户 256" },
{ kind: "box", x: 16, y: 270, w: 380, h: 180, text: "七日趋势图" },
{ kind: "list", x: 16, y: 465, w: 380, h: 64, text: "导出报表" } ] },
{ id: "t-form", name: "表单页", desc: "三输入提交", bg: "#FFFFFF", items: [
{ kind: "title", x: 16, y: 70, w: 200, h: 50, text: "意见反馈" },
{ kind: "input", x: 16, y: 140, w: 380, h: 56, text: "姓名" },
{ kind: "input", x: 16, y: 210, w: 380, h: 56, text: "联系方式" },
{ kind: "input", x: 16, y: 280, w: 380, h: 120, text: "详细描述" },
{ kind: "check", x: 16, y: 415, w: 300, h: 36, text: "允许回访" },
{ kind: "primary", x: 16, y: 470, w: 380, h: 56, text: "提交" },
{ kind: "snack", x: 34, y: 560, w: 344, h: 48, text: "提交成功" } ] },
{ id: "t-map", name: "周边页", desc: "地图卡片定位", bg: "#DDDDDD", items: [
{ kind: "bg", x: 0, y: 0, w: 412, h: 892, text: "" },
{ kind: "search", x: 16, y: 60, w: 380, h: 52, text: "搜周边" },
{ kind: "fab", x: 332, y: 600, w: 64, h: 64, text: "+" },
{ kind: "card", x: 16, y: 690, w: 380, h: 140, text: "附近工作室" } ] },
{ id: "t-qr", name: "扫码页", desc: "取景框提示", bg: "#0d0d0d", items: [
{ kind: "box", x: 76, y: 250, w: 260, h: 260, text: "取景框" },
{ kind: "text", x: 66, y: 540, w: 280, h: 36, text: "将二维码放入框内" },
{ kind: "button", x: 116, y: 600, w: 180, h: 52, text: "开手电" } ] },
{ id: "t-notice", name: "通知页", desc: "四条通知", bg: "#F5F5F5", items: [
{ kind: "appbar", x: 0, y: 0, w: 412, h: 88, text: "通知" },
{ kind: "list", x: 16, y: 110, w: 380, h: 64, text: "导出完成" },
{ kind: "list", x: 16, y: 180, w: 380, h: 64, text: "新评论" },
{ kind: "list", x: 16, y: 250, w: 380, h: 64, text: "系统更新" },
{ kind: "list", x: 16, y: 320, w: 380, h: 64, text: "本周精选" } ] },
{ id: "t-onboard", name: "引导页", desc: "封面开始体验", bg: "#FFFFFF", items: [
{ kind: "cover", x: 56, y: 130, w: 300, h: 260, text: "" },
{ kind: "title", x: 66, y: 420, w: 280, h: 50, text: "动动鼠标做界面" },
{ kind: "text", x: 66, y: 475, w: 280, h: 60, text: "拖拽组件，实时预览，一键导出，双端可用。" },
{ kind: "badge", x: 161, y: 550, w: 90, h: 32, text: "1/3" },
{ kind: "primary", x: 16, y: 610, w: 380, h: 56, text: "开始体验" } ] },
{ id: "t-empty", name: "空状态", desc: "占位引导", bg: "#FFFFFF", items: [
{ kind: "box", x: 106, y: 280, w: 200, h: 160, text: "空" },
{ kind: "text", x: 66, y: 460, w: 280, h: 36, text: "这里什么都没有" },
{ kind: "primary", x: 116, y: 520, w: 180, h: 52, text: "去逛逛" } ] },
  // ── A 轮：骨架库产出的三大品类 33 套 ────────────────────────
  // 它们由 `templates/arch*.ts` 用 Frame 生成器生成，而不是手写坐标。
  // 好处是节奏改一处全部同步，且同品类内换骨架、能过 checkDistinct 的雷同校验。
  //
  //  这三行 import 不能省。之前只写了数据文件、测试也全绿，
  // 但没接进 TPLS —— 用户在灵感库里根本看不到它们。
  // 「测试通过」不等于「用户能用」：这类接线遗漏编译期不报错、
  // 测试也不报错，只有真打开界面才看得见。别再犯。
  ...AUTH_TPLS,
  ...SHOP_TPLS,
  ...TOOL_TPLS,
  // Awesome LLM Apps 的 12 套 AI 应用版式（`templates/arch-llm.ts`）。
  ...LLM_TPLS,
];