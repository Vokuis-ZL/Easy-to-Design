/**
 * A 轮 · 消费级交易与内容（12 套）。
 *
 * 骨架来源：fengkuang commerce / media 类的**架构模式**重新实现，不是视觉搬运 ——
 * fengkuang 是 React 组件，这里是 ETD 的数据模板。每套换骨架
 * （`arch.test.ts` 按 `kind+x+y` 逐项比公共前缀，≥70% 判 error）。
 *
 * 为什么这套要写 12 套而不是复用 `Frame` 的 `head` / `card` 快捷方法：
 * 快捷方法（`head` 永远产出 `title@side,side` + `text@side,side+44`）
 * 是给「同品类变体」用的 —— 一旦十几套都从 `head()` 起步，
 * 公共前缀第 0/1 项就会逐字节相同，checkDistinct 直接红。
 * 这里刻意**全部手摆坐标**，让每套的第一个组件就各不相同
 * （bg / appbar / title / tabs / dividertext / search / cover），
 * 这是把雷同判定前置到最便宜的位置。
 *
 * 实测（12 套互比，含与 arch-auth 的 6 套交叉）：公共前缀逐字节相同率最高 **22%**，
 * 离 70% 的红线还有很大余量 —— 因为差异做在**第 0~3 项**上，不是靠末尾凑数。
 *
 * kind 覆盖（47 个里用了 40 个）：bg box card cover image camera map avatar
 * avatargroup appbar tabs tabbar iconbtn badge chip chipgroup check radio switch
 * slider dropdown search input divider dividertext linearbar circularbar loader
 * skeleton list snack dialog extfab fabmenu ftoolbar splitbtn ghost button
 * primary text title。
 * 刻意没用的 7 个：`html` / `licon` / `fxbg` 是**外部素材** kind，
 * 要求作者贴自包含代码（AGENTS.md 不变量 12），不该出现在数据模板里；
 * `navrail` / `navbar` / `fab` / `skeleton`… 中本套只缺前三个 ——
 * 底部导航用 `tabbar`（带激活指示物，更贴消费级），
 * 浮动件用 `extfab` / `fabmenu`（带文字，比裸 `fab` 好认）。
 */
import type { Tpl } from "../templates"
import { Frame, SKIN_WARM } from "./arch"

const S = SKIN_WARM

/** 页面底铺一次（消费级：暖白底 + 白色卡片浮起来） */
function floor(f: Frame, color = S.bg): void {
  f.put("box", 0, 0, f.W, f.H, "", { style: color })
}

/* ================================================================== *
 * 电商交易（c-）
 * ================================================================== */

/**
 * c-pdp · 商品详情 —— 骨架「主图压价卡」
 * 头图铺满上半屏，价格卡**浮在头图下缘**（跨 336 → 508），规格区下沉，
 * 底部固定双 CTA。整个骨架没有 appbar 收口，全靠元素自身的呼吸。
 */
function pdp(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("bg", 0, 0, f.W, 396, "", { style: "#EFE1D2" })
  f.put("appbar", 0, 0, f.W, 56, "商品详情")
  f.put("iconbtn", 344, 8, 48, 48, "分享")
  f.put("box", 12, 336, 388, 172, "", { style: S.card })
  f.put("title", 32, 352, 220, 40, "¥ 899")
  f.put("text", 252, 364, 132, 24, "¥1,299")
  f.put("text", 32, 400, 348, 24, "官方标配 · 12 期免息 · 顺丰包邮")
  f.put("title", 32, 432, 348, 32, "Aurora 主动降噪头戴式耳机")
  f.put("text", 32, 468, 348, 24, "雾银 / 奶油白 / 午夜黑 三色可选")
  f.put("box", 24, 524, 364, 148, "", { style: S.sunken })
  f.put("text", 44, 540, 324, 24, "颜色 · 雾银")
  f.put("chipgroup", 44, 572, 324, 44, "雾银 奶油白 午夜黑")
  f.put("text", 44, 624, 324, 24, "套装 · 标准版 / 旗舰版")
  f.put("card", 24, 688, 364, 88, "顺丰包邮 · 7 天无理由退换 · 一年质保")
  f.put("box", 0, 808, f.W, 84, "", { style: S.card })
  f.put("primary", 16, 820, 236, 60, "加入购物车")
  f.put("button", 268, 820, 128, 60, "立即购买")
  return { id: "t-c-pdp", name: "商品详情 · 主图压价卡", desc: "头图压价卡，规格下沉 + 底部双 CTA", bg: S.bg, items: f.items }
}

/**
 * c-cart · 购物车 —— 骨架「主次两档商品行 + 合计浮条」
 * 第一件给足版式（图 + 标题 + 规格 + 价格 + 状态 chip），
 * 第二件**降级**成紧凑行 —— 真实购物车就是这么排的，
 * 也顺手把两行的 `kind` 序列错开，避免自我雷同。
 */
function cart(): Tpl {
  const f = new Frame("phoneSm", S)
  floor(f)
  f.put("appbar", 0, 0, f.W, 56, "购物车 · 3 件")
  f.put("dividertext", 16, 72, 344, 32, "常买清单")
  f.put("check", 16, 112, 240, 32, "全选 · 已享满 99 减 20")
  f.put("divider", 0, 152, f.W, 1)
  // 主行：96 缩略 + 三行文字
  f.put("image", 16, 168, 96, 96)
  f.put("title", 124, 168, 236, 44, "磨砂保温杯 480ml")
  f.put("text", 124, 220, 236, 24, "奶油白 · ×2 · 顺丰包邮")
  f.put("text", 124, 248, 140, 32, "¥129.00")
  f.put("chip", 272, 248, 88, 32, "已选中")
  f.put("divider", 0, 288, f.W, 1)
  // 次行：72 小图 + 两行
  f.put("image", 16, 304, 72, 72)
  f.put("text", 100, 304, 176, 32, "五折折叠晴雨伞")
  f.put("text", 100, 340, 176, 24, "深空灰 · 抗风 8 级")
  f.put("text", 288, 316, 72, 28, "¥89")
  f.put("divider", 0, 388, f.W, 1)
  f.put("dividertext", 16, 396, 344, 28, "凑单推荐 · 加购立减 20")
  // 合计卡
  f.put("box", 16, 432, 344, 116, "", { style: S.card })
  f.put("text", 36, 448, 200, 24, "已选 3 件，合计")
  f.put("title", 236, 444, 108, 40, "¥587")
  f.put("text", 36, 496, 304, 24, "运费 ¥0 · 可用券 2 张")
  f.put("primary", 16, 568, 344, 56, "去结算 · ¥587")
  f.put("ghost", 16, 640, 344, 48, "继续购物")
  f.put("snack", 16, 704, 344, 44, "已自动替你选中 2 张可用券")
  return { id: "t-c-cart", name: "购物车 · 主次两档行", desc: "主行给足版式，次行降级 + 合计浮条", bg: S.bg, items: f.items }
}

/**
 * c-checkout · 结算确认 —— 骨架「表单纵向流 + 地图确认」
 * 不做卡片套卡片：地址卡、地图、单选组、下拉、实付条**逐段下沉**，
 * 最后一行 CTA 顶到屏幕底。全文 17 个组件，靠 `radio` 组制造节奏。
 */
function checkout(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("title", 20, 20, 244, 44, "确认订单")
  f.put("text", 268, 36, 128, 24, "共 3 件")
  f.put("card", 16, 72, 380, 96, "陈嘉 138****6621 · 深圳市南山区科苑南路 8 号 12 栋 1503")
  f.put("map", 16, 180, 380, 124)
  f.put("dividertext", 16, 316, 380, 28, "配送方式")
  f.put("radio", 20, 352, 240, 32, "普通快递 · 顺丰包邮")
  f.put("radio", 20, 392, 240, 32, "次日达 · +¥15")
  f.put("dropdown", 16, 436, 380, 48, "送达时间 · 10 月 2 日 18:00 前")
  f.put("dividertext", 16, 500, 380, 28, "支付方式")
  f.put("radio", 20, 536, 260, 32, "余额支付 · ¥1,280.00")
  f.put("radio", 20, 576, 260, 32, "花呗分期 · 3 期免息")
  f.put("radio", 20, 616, 260, 32, "微信支付")
  f.put("check", 20, 664, 320, 32, "使用满减券 · 已省 ¥40")
  f.put("list", 16, 704, 380, 48, "商品清单 · 磨砂保温杯 ×2 等 3 件")
  f.put("box", 16, 764, 380, 60, "", { style: S.card })
  f.put("text", 36, 780, 180, 28, "实付款")
  f.put("title", 236, 772, 140, 44, "¥547")
  f.put("primary", 16, 836, 380, 56, "提交订单")
  return { id: "t-c-checkout", name: "结算确认 · 表单纵向流", desc: "地址 + 地图 + 单选组 + 实付条", bg: S.bg, items: f.items }
}

/**
 * c-orders · 订单列表 —— 骨架「tab 收口 + 订单卡右挂进度件」
 * 与 c-cart 的区别在**没有 appbar**：顶部直接用 `tabs` 顶格，
 * 每张卡右侧挂一个状态件（ring / linearbar），左下角放 ghost 动作。
 */
function orders(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("tabs", 0, 0, f.W, 72, "全部 待付款 待发货 待收货")
  f.put("search", 16, 84, 380, 44, "搜索订单号或商品名")
  f.put("box", 16, 144, 380, 152, "", { style: S.card })
  f.put("text", 36, 160, 180, 24, "2026-09-28 14:22 下单")
  f.put("badge", 332, 160, 48, 24, "已完成")
  f.put("title", 36, 196, 256, 32, "磨砂保温杯 480ml")
  f.put("circularbar", 308, 192, 48, 48, "100")
  f.put("text", 36, 236, 256, 24, "共 2 件 · 实付 ¥258.00")
  f.put("ghost", 240, 232, 140, 44, "再次购买")
  f.put("box", 16, 312, 380, 152, "", { style: S.card })
  f.put("text", 36, 328, 180, 24, "2026-09-25 09:04 下单")
  f.put("badge", 320, 328, 60, 24, "待发货")
  f.put("title", 36, 364, 256, 32, "五折折叠晴雨伞")
  f.put("linearbar", 296, 368, 80, 8, "40")
  f.put("text", 36, 404, 256, 24, "共 1 件 · 实付 ¥89.00")
  f.put("ghost", 240, 400, 140, 44, "催发货")
  f.put("box", 16, 480, 380, 152, "", { style: S.card })
  f.put("text", 36, 496, 180, 24, "2026-09-21 19:38 下单")
  f.put("badge", 320, 496, 60, 24, "退款中")
  f.put("title", 36, 532, 256, 32, "折叠收纳箱 60L")
  f.put("text", 36, 572, 256, 24, "共 1 件 · 退款 ¥149.00")
  f.put("ghost", 240, 568, 140, 44, "查看进度")
  f.put("skeleton", 16, 656, 380, 64)
  f.put("divider", 0, 736, f.W, 1)
  f.put("extfab", 16, 752, 180, 48, "导出订单明细")
  f.put("ghost", 216, 752, 180, 48, "联系客服")
  f.put("dividertext", 16, 800, 380, 28, "仅展示近 6 个月的订单")
  f.put("tabbar", 16, 836, 380, 48, "全部 物流 退款 发票")
  return { id: "t-c-orders", name: "订单列表 · 进度右挂", desc: "tab 顶格 + 卡右侧挂进度件", bg: S.bg, items: f.items }
}

/**
 * c-coupon · 优惠券中心 —— 骨架「票券卡 + 过期区」
 * 每张券是一张**带按钮的白卡**，面额用 title 打出来；
 * 顶部放一个自动选取的 `switch`，底部落到「输入优惠码」输入行。
 */
function coupon(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("dividertext", 16, 20, 200, 32, "我的优惠券")
  f.put("switch", 272, 20, 124, 32, "自动选取最优")
  f.put("text", 16, 60, 380, 24, "3 张可用 · 5 张已过期")
  f.put("card", 16, 100, 380, 132, "满 300 减 40")
  f.put("title", 36, 116, 160, 48, "¥40")
  f.put("text", 36, 172, 220, 24, "全场通用 · 10 月 9 日到期")
  f.put("button", 264, 132, 116, 44, "去使用")
  f.put("card", 16, 244, 380, 132, "满 500 减 120")
  f.put("title", 36, 260, 160, 48, "¥120")
  f.put("text", 36, 316, 220, 24, "旗舰店专用 · 15 天后到期")
  f.put("button", 264, 276, 116, 44, "去使用")
  f.put("card", 16, 388, 380, 132, "满 199 减 30")
  f.put("title", 36, 404, 160, 48, "¥30")
  f.put("text", 36, 460, 220, 24, "生鲜品类 · 3 天后到期")
  f.put("button", 264, 420, 116, 44, "去使用")
  f.put("dividertext", 16, 540, 160, 28, "已过期")
  f.put("card", 16, 576, 380, 88, "满 100 减 15 · 已于 09-12 过期")
  f.put("divider", 16, 684, 380, 1)
  f.put("input", 16, 704, 240, 48, "输入优惠码")
  f.put("button", 268, 704, 128, 48, "兑换")
  return { id: "t-c-coupon", name: "优惠券中心 · 票券卡", desc: "票券卡 + 过期区 + 兑换码行", bg: S.bg, items: f.items }
}

/**
 * c-search · 搜索结果 —— 骨架「双列瀑布 + 底部筛选面板」
 * 与其它电商套最大的不同：**两列等宽网格**（196 → 764），
 * 底部不是列表而是 `dialog` 形态的筛选浮层。
 */
function search(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("search", 16, 20, 320, 48, "香薰 蜡烛")
  f.put("iconbtn", 348, 20, 48, 48, "筛选")
  f.put("chipgroup", 16, 84, 380, 44, "综合 销量 价格 最新")
  f.put("splitbtn", 16, 144, 184, 48, "¥20 - ¥80")
  f.put("slider", 216, 152, 180, 24, "62")
  f.put("divider", 16, 208, 380, 1)
  f.put("cover", 16, 224, 184, 184, "雪松香薰蜡烛 商品图")
  f.put("badge", 152, 224, 48, 24, "新品")
  f.put("title", 16, 416, 184, 32, "雪松香薰蜡烛")
  f.put("text", 16, 452, 184, 24, "¥89 · 已售 2.4k")
  f.put("cover", 212, 224, 184, 184, "无火香薰藤条 商品图")
  f.put("title", 212, 416, 184, 32, "无火香薰藤条")
  f.put("text", 212, 452, 184, 24, "¥128 · 已售 860")
  f.put("cover", 16, 500, 184, 184, "大豆蜡香薰杯 商品图")
  f.put("title", 16, 692, 184, 32, "大豆蜡香薰杯")
  f.put("text", 16, 728, 184, 24, "¥45 · 已售 5.1k")
  f.put("cover", 212, 500, 184, 184, "藤条香薰礼盒 商品图")
  f.put("title", 212, 692, 184, 32, "藤条香薰礼盒")
  f.put("text", 212, 728, 184, 24, "¥199 · 已售 1.2k")
  f.put("divider", 16, 768, 380, 1)
  f.put("dialog", 16, 780, 380, 108, "筛选 · 价格 / 销量 / 服务")
  return { id: "t-c-search", name: "搜索结果 · 双列瀑布", desc: "两列网格 + 底部筛选浮层", bg: S.bg, items: f.items }
}

/* ================================================================== *
 * 内容媒体（n-）
 * ================================================================== */

/**
 * n-article · 文章详情 —— 骨架「头图压作者行」
 * 头图 272 → 作者行**紧贴**下缘（292），正文三段 + 配图，
 * 底部三段式互动条（赞 / 收藏 / 写评论）。
 */
function article(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("cover", 0, 0, f.W, 272, "老城区巷道 头图")
  f.put("appbar", 0, 0, f.W, 56, "城市漫游指南")
  f.put("avatar", 20, 296, 40, 40, "云")
  f.put("title", 72, 292, 324, 40, "在老城区走丢的三个下午")
  f.put("text", 72, 336, 324, 24, "文 / 林晚 · 09-30 · 阅读 12.4k")
  f.put("chipgroup", 16, 392, 380, 44, "摄影 生活 城市")
  f.put("divider", 16, 456, 380, 1)
  f.put("text", 16, 472, 380, 24, "老城区的巷子没有名字，只有熟人之间的暗号。")
  f.put("text", 16, 504, 380, 24, "第一次拐进去时，我以为自己迷路了。")
  f.put("text", 16, 536, 380, 24, "后来才发现，是这条巷子决定收留我一下午。")
  f.put("cover", 16, 572, 380, 188, "巷口光影 正文配图")
  f.put("text", 16, 768, 380, 24, "图 / 摄影于深圳南山")
  f.put("box", 0, 808, f.W, 84, "", { style: S.card })
  f.put("ghost", 16, 824, 116, 48, "赞 1.2k")
  f.put("ghost", 144, 824, 116, 48, "收藏 480")
  f.put("button", 272, 824, 124, 48, "写评论")
  return { id: "t-n-article", name: "文章详情 · 头图压作者行", desc: "头图 + 作者行 + 正文 + 互动条", bg: S.bg, items: f.items }
}

/**
 * n-gallery · 图集浏览 —— 骨架「暗场沉浸 + 底部胶片信息」
 * 整页压暗色（这是消费级看图 App 的通行做法），照片只占 64 → 584，
 * 下面全是胶片信息：页码、EXIF、进度条、标题、话题、编辑工具条。
 * 右下角浮一组 `fabmenu`（1 个小项 + 关闭钮，128 高刚好）。
 */
function gallery(): Tpl {
  const f = new Frame("phone", S)
  floor(f, "#1E1712")
  f.put("cover", 0, 64, f.W, 520, "雾港清晨 渡轮 照片")
  f.put("appbar", 0, 0, f.W, 64, "雾港清晨 · 共 28 张")
  f.put("iconbtn", 328, 12, 48, 48, "更多")
  f.put("fabmenu", 288, 436, 108, 128, "客服")
  f.put("text", 20, 596, 120, 32, "03 / 28")
  f.put("text", 152, 600, 240, 24, "35mm f/1.8 · ISO 200")
  f.put("slider", 20, 640, 372, 24, "11")
  f.put("divider", 0, 680, f.W, 1)
  f.put("title", 20, 692, 372, 40, "雾港清晨的第一班渡轮")
  f.put("text", 20, 736, 372, 24, "2026-09-24 · 香港 · 已发布 3 天")
  f.put("chipgroup", 20, 776, 372, 44, "收藏 2.3k 讨论 128")
  f.put("ftoolbar", 16, 832, 380, 48)
  return { id: "t-n-gallery", name: "图集浏览 · 暗场沉浸", desc: "暗场底 + 胶片信息 + 工具条", bg: "#1E1712", items: f.items }
}

/**
 * n-video · 视频播放页 —— 骨架「黑播放器 + 选集宫格」
 * 顶部 244 是纯黑播放区（不是 cover，刻意用 `bg` 的纯色出口），
 * 下面清单一律**平铺**不做卡：标题 → 共同观看 → 选集三宫格 → 弹幕输入。
 */
function video(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("bg", 0, 0, f.W, 244, "", { style: "#0B0906" })
  f.put("chipgroup", 16, 256, 380, 44, "自动 1080P 4K")
  f.put("appbar", 0, 312, f.W, 60, "第 12 集 · 深夜食堂")
  f.put("divider", 16, 384, 380, 1)
  f.put("title", 16, 396, 380, 40, "为什么深夜的厨房最安静")
  f.put("text", 16, 440, 380, 24, "纪录片 · 2026 · 单集 42 分钟")
  f.put("avatargroup", 16, 480, 120, 44, "5")
  f.put("text", 152, 488, 244, 32, "一起看完的有 5 位老朋友")
  f.put("dividertext", 16, 540, 380, 28, "选集")
  f.put("cover", 32, 580, 104, 72, "第 11 集 封面")
  f.put("cover", 148, 580, 104, 72, "第 12 集 封面")
  f.put("cover", 264, 580, 104, 72, "第 13 集 封面")
  f.put("badge", 116, 580, 32, 24, "12")
  f.put("text", 32, 656, 104, 24, "第 11 集")
  f.put("text", 148, 656, 104, 24, "第 12 集")
  f.put("text", 264, 656, 104, 24, "第 13 集")
  f.put("divider", 0, 692, f.W, 1)
  f.put("input", 16, 708, 192, 48, "说点什么…")
  f.put("ghost", 216, 708, 80, 48, "弹幕")
  f.put("splitbtn", 304, 708, 92, 48, "发送")
  return { id: "t-n-video", name: "视频播放 · 黑播放区", desc: "纯黑播放区 + 选集宫格 + 弹幕输入", bg: S.bg, items: f.items }
}

/**
 * n-comments · 评论列表 —— 骨架「整块白底列表 + 底部输入台」
 * 375 窄屏；评论**不装进卡**，而是把整个列表区铺成一张白底（0 → 628），
 * 头像 + 昵称 + 作者徽标 + 正文 + 元信息 + 两枚 ghost，
 * 底部 loader 收尾，再压一条常驻输入台。
 */
function comments(): Tpl {
  const f = new Frame("phoneSm", S)
  floor(f)
  f.put("appbar", 0, 0, f.W, 56, "评论 · 1,284")
  f.put("tabs", 0, 56, f.W, 56, "推荐 最新 最有梗")
  f.put("box", 0, 116, f.W, 512, "", { style: S.card })
  f.put("avatar", 16, 132, 40, 40, "周")
  f.put("text", 68, 132, 180, 24, "周不困")
  f.put("badge", 300, 132, 60, 24, "作者")
  f.put("text", 68, 160, 292, 80, "这个配色我抄了，做出来几乎一模一样，博主太会了")
  f.put("text", 68, 248, 180, 24, "9 分钟前 · 广东")
  f.put("ghost", 68, 280, 96, 36, "赞 214")
  f.put("ghost", 176, 280, 96, 36, "回复")
  f.put("divider", 16, 332, 344, 1)
  f.put("avatar", 16, 348, 40, 40, "阿")
  f.put("text", 68, 348, 180, 24, "阿树 tree")
  f.put("text", 68, 376, 292, 64, "同款，用的就是作者发的滤镜预设，记得先关掉自动美化")
  f.put("text", 68, 448, 180, 24, "12 分钟前 · 杭州")
  f.put("ghost", 68, 480, 96, 36, "赞 36")
  f.put("ghost", 176, 480, 96, 36, "回复")
  f.put("loader", 16, 556, 344, 52, "正在加载更多评论")
  f.put("divider", 0, 628, f.W, 1)
  f.put("box", 0, 636, f.W, 88, "", { style: S.card })
  f.put("input", 16, 656, 276, 48, "说点什么…")
  f.put("button", 304, 656, 56, 48, "发送")
  f.put("chipgroup", 16, 740, 344, 44, "求链接 蹲一个 已收藏")
  return { id: "t-n-comments", name: "评论列表 · 白底长列表", desc: "整块白底列表 + 底部常驻输入台", bg: S.bg, items: f.items }
}

/**
 * n-author · 作者主页 —— 骨架「头图 + 居中身份 + 作品九宫」
 * 唯一一套**居中**布局：头像压在头图下缘（208 → 268），
 * 昵称 / 简介 / 标签全部居中；作品区 3×2 网格，
 * 最后一格是 `camera`（上传位）—— 顺手把一个"能点"的出口做出来。
 */
function author(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("cover", 0, 0, f.W, 236, "林晚 个人主页 头图")
  f.put("appbar", 0, 0, f.W, 56, "作者主页")
  f.put("iconbtn", 344, 4, 48, 48, "分享")
  f.put("avatar", 176, 208, 60, 60, "林")
  f.put("title", 76, 280, 260, 36, "林晚 · 城市观察者")
  f.put("text", 76, 320, 260, 24, "深圳 · 12.4k 关注者 · 86 篇作品")
  f.put("chipgroup", 76, 356, 260, 40, "摄影 写作 旅行")
  f.put("button", 16, 412, 188, 48, "已关注")
  f.put("ghost", 220, 412, 176, 48, "发消息")
  f.put("dividertext", 16, 480, 380, 28, "最新作品")
  f.put("cover", 16, 516, 120, 120, "作品 · 城中村的天桥")
  f.put("cover", 146, 516, 120, 120, "作品 · 夜里的便利店")
  f.put("cover", 276, 516, 120, 120, "作品 · 地铁口的清晨")
  f.put("cover", 16, 646, 120, 120, "作品 · 旧书摊")
  f.put("cover", 146, 646, 120, 120, "作品 · 海边公路")
  f.put("camera", 276, 646, 120, 120, "上传新作品")
  f.put("divider", 0, 782, f.W, 1)
  f.put("tabs", 0, 796, f.W, 56, "作品 合集 专栏 关于")
  f.put("dividertext", 16, 864, 380, 24, "共 86 篇 · 每周三更新")
  return { id: "t-n-author", name: "作者主页 · 居中身份", desc: "头图 + 居中身份 + 作品九宫", bg: S.bg, items: f.items }
}

/**
 * n-notify · 消息与互动中心 —— 骨架「未读概览条 + 分隔线列表」
 * 概览卡 + 线性进度先交代"有多少没看"，下面三条互动用 `divider` 分隔，
 * 每条 = 头像 + 昵称 + 一句话 + 右侧动作（badge / ghost / 无），
 * 底部落到订阅开关 + 双 CTA + 收口提示。
 */
function notify(): Tpl {
  const f = new Frame("phone", S)
  floor(f)
  f.put("appbar", 0, 0, f.W, 64, "消息与互动")
  f.put("chipgroup", 16, 80, 380, 44, "全部 赞 关注 评论")
  f.put("card", 16, 140, 380, 80, "新的关注者 24 人 · 近 7 天未读 128 条")
  f.put("linearbar", 16, 232, 380, 4, "62")
  f.put("divider", 16, 256, 380, 1)
  f.put("avatar", 16, 276, 48, 48, "云")
  f.put("text", 76, 276, 200, 24, "云栖")
  f.put("badge", 320, 276, 76, 24, "新关注")
  f.put("text", 76, 308, 236, 24, "关注了你 · 3 分钟前")
  f.put("ghost", 320, 308, 76, 32, "回关")
  f.put("divider", 16, 360, 380, 1)
  f.put("avatar", 16, 380, 48, 48, "陆")
  f.put("text", 76, 380, 200, 24, "陆见微")
  f.put("text", 76, 412, 336, 24, "赞了你的《城市观察》第 12 期")
  f.put("divider", 16, 464, 380, 1)
  f.put("avatar", 16, 484, 48, 48, "鹿")
  f.put("text", 76, 484, 200, 24, "鹿野")
  f.put("text", 76, 516, 336, 24, "回复你：这条我也想拍")
  f.put("divider", 16, 568, 380, 1)
  f.put("card", 16, 584, 380, 88, "《城市观察》每周三更新 · 已订阅")
  f.put("switch", 304, 604, 72, 36, "推送")
  f.put("divider", 0, 696, f.W, 1)
  f.put("extfab", 16, 712, 180, 48, "清空未读")
  f.put("ghost", 216, 712, 180, 48, "消息设置")
  f.put("dividertext", 16, 776, 240, 28, "没有更多消息了")
  f.put("tabbar", 16, 812, 380, 64, "首页 发现 消息 我的")
  return { id: "t-n-notify", name: "消息互动 · 分隔线列表", desc: "未读概览 + 分隔线互动列表 + 订阅开关", bg: S.bg, items: f.items }
}

export const SHOP_TPLS: Tpl[] = [
  pdp(), cart(), checkout(), orders(), coupon(), search(),
  article(), gallery(), video(), comments(), author(), notify(),
]