/**
 * A 轮 · 认证与账户（消费级语言）。
 *
 * 骨架来源：fengkuang `recipes/auth-*` 的**架构模式**重新实现，
 * 不是视觉搬运 —— fengkuang 是 React 组件，这里是 ETD 的数据模板。
 * 每套换骨架（checkDistinct 按 kind+x+y 逐项比 ≥70% 判 error）。
 */
import type { Tpl } from "../templates"
import { Frame, SKIN_WARM } from "./arch"

const S = SKIN_WARM

/** a-login · 居中单卡 · 最简 */
function login(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  const y = f.head("欢迎回来", "登录后同步你的设计")
  const c = f.card(40, y + 8, f.W - 80, 340)
  f.put("input", c.ix, c.iy, c.iw, 52, "手机号")
  f.put("input", c.ix, c.iy + 64, c.iw, 52, "密码")
  f.put("check", c.ix, c.iy + 132, c.iw, 32, "记住登录状态")
  f.put("primary", c.ix, c.iy + 180, c.iw, 52, "登录", { note: "去首页" })
  f.put("ghost", c.ix, c.iy + 244, c.iw, 48, "微信一键登录")
  f.put("text", 0, f.H - 96, f.W, 24, "还没有账号？立即注册")
  return { id: "t-a-login", name: "登录 · 居中卡片", desc: "单卡居中，最常见的登录", bg: S.bg, items: f.items }
}

/** a-login-split · 左右分栏 + 品牌侧 */
function loginSplit(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("box", 0, 0, f.W, 320, "", { style: S.accent })
  f.put("title", 32, 96, f.W - 64, 48, "设计属于你")
  f.put("text", 32, 152, f.W - 64, 28, "从一个组件到一整套界面")
  const y = 260
  f.put("input", 32, y, f.W - 64, 56, "邮箱")
  f.put("input", 32, y + 72, f.W - 64, 56, "密码")
  f.put("primary", 32, y + 152, f.W - 64, 56, "继续")
  f.put("dividertext", 32, y + 236, f.W - 64, 24, "或者")
  f.put("chipgroup", 32, y + 276, f.W - 64, 44, "手机号 邮箱 验证码")
  return { id: "t-a-login-split", name: "登录 · 品牌分栏", desc: "上半品牌区，下半表单", bg: S.bg, items: f.items }
}

/** a-otp · 验证码分格 · 一次输入 */
function otp(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("title", 0, 120, f.W, 48, "输入验证码")
  f.put("text", 0, 176, f.W, 28, "已发送至 138****8888")
  const cw = (f.W - 48 - 4 * 10) / 6
  // 第一格是聚焦态：留空底色（`surface` 会省略 style 字段，不是传空串）
  for (let i = 0; i < 6; i++) f.surface("box", 24 + i * (cw + 10), 240, cw, 56, i === 0 ? "" : S.sunken, i === 0 ? "6" : "")
  f.put("primary", 24, 336, f.W - 48, 54, "确认")
  f.put("text", 0, 412, f.W, 24, "58 秒后重新发送")
  f.put("divider", 0, 500, f.W, 1)
  f.put("text", 0, 528, f.W, 24, "收不到验证码？")
  f.put("ghost", 24, 572, f.W - 48, 52, "改用邮箱验证")
  f.tabbar(0)
  return { id: "t-a-otp", name: "登录 · 验证码分格", desc: "6 格验证码，聚焦态明确", bg: S.bg, items: f.items }
}

/** a-register · 分步进度 */
function register(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("注册", false)
  f.put("linearbar", 16, 72, f.W - 32, 4, "2/3")
  f.put("title", 16, 104, f.W - 32, 40, "设置密码")
  f.put("text", 16, 152, f.W - 32, 24, "至少 8 位，含字母与数字")
  const y = 208
  f.put("input", 16, y, f.W - 32, 56, "设置密码")
  f.put("input", 16, y + 68, f.W - 32, 56, "确认密码")
  f.put("check", 16, y + 140, f.W - 32, 32, "我已阅读并同意服务条款")
  f.put("primary", 16, y + 200, f.W - 32, 56, "下一步")
  f.put("ghost", 16, y + 268, f.W - 32, 48, "返回上一步")
  f.tabbar(0)
  return { id: "t-a-register", name: "注册 · 分步进度", desc: "进度条 + 分步表单", bg: S.bg, items: f.items }
}

/** a-forgot · 图码式找回 */
function forgot(): Tpl {
  const f = new Frame("phoneSm", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.appbar("找回密码")
  f.put("title", 16, 96, f.W - 32, 44, "重置密码")
  f.put("text", 16, 148, f.W - 32, 24, "我们会向你的邮箱发送重置链接")
  f.put("input", 16, 200, f.W - 32, 56, "邮箱地址")
  const c = f.card(16, 288, f.W - 32, 200)
  f.put("text", c.ix, c.iy - 6, c.iw, 24, "为什么需要邮箱？")
  f.put("text", c.ix, c.iy + 28, c.iw, 64, "邮箱只用于接收重置链接，不会用于推送营销信息，你可以随时取消订阅。")
  f.put("primary", 16, 520, f.W - 32, 56, "发送重置链接")
  f.put("ghost", 16, 588, f.W - 32, 48, "返回登录")
  return { id: "t-a-forgot", name: "找回密码 · 说明卡", desc: "解释为什么，降低流失", bg: S.bg, items: f.items }
}

/** a-profile · 账户中心 · 列表分组 */
function profile(): Tpl {
  const f = new Frame("phone", S)
  f.put("box", 0, 0, f.W, f.H, "", { style: S.bg })
  f.put("box", 0, 0, f.W, 260, "", { style: S.sunken })
  f.put("avatar", f.W / 2 - 36, 72, 72, 72, "设")
  f.put("title", f.W / 2 - 120, 164, 240, 36, "设计师小昊")
  f.put("text", f.W / 2 - 120, 204, 240, 24, "查看并编辑个人资料")
  const g1 = f.card(16, 300, f.W - 32, 180)
  f.put("list", g1.ix, g1.iy - 8, g1.iw, 180, "我的订单 · 待付款 2 · 退款/售后 · 收货地址 · 优惠券 3")
  const g2 = f.card(16, 500, f.W - 32, 180)
  f.put("list", g2.ix, g2.iy - 8, g2.iw, 180, "发票管理 · 账户安全 · 消息通知 · 隐私设置")
  f.put("ghost", 16, 704, f.W - 32, 52, "退出登录")
  f.tabbar(3)
  return { id: "t-a-profile", name: "账户中心 · 列表分组", desc: "双组列表，底部退出", bg: S.bg, items: f.items }
}

export const AUTH_TPLS: Tpl[] = [login(), loginSplit(), otp(), register(), forgot(), profile()]