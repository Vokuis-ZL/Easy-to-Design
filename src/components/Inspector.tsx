import { useState, type ChangeEvent, type PointerEvent as RPointerEvent } from "react"
import { ANIMS, ICONS, ICON_CATS } from "../data"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import ActionEditor from "./ActionEditor"
import { InsSection } from "./InspectorSections"
import { canAct, canEditText, iconCatKey, specOf } from "../lib/spec"
import { FONTS, fontStack } from "../lib/fonts"
import { kindIcon } from "../lib/kindicon"
import { LUCIDE } from "../lucide/icons"

/** 面板抬头图标。名字取自仓库真实的 Lucide 子集（lucide/icons.tsx 的 LUCIDE_NAMES，467 个且被裁剪过） */
const IcoProps = LUCIDE["sliders-horizontal"]
const IcoMulti = LUCIDE["layers"]
/* 空态改版后不再用 `frame` 图标：`.etd-panel h3` 已经是面板标题，
   空态再叠一个大图标就是「图标凑数」。原 `IcoVoid` 声明一并删除。 */

/** 可拖拽微调的键：几何四项 + 圆角。
 *  抽成联合类型是为了让「谁能拖」只有这一处答案。
 *   圆角也在内：它和 x/y/w/h 一样是 4dp 网格上的数字、坐在同一张 grid 里，
 *    却不给它拖拽就会让标签举着 `ew-resize` 光标却拖不动 —— 光标是承诺，不能撒谎。 */
type GeoKey = "x" | "y" | "w" | "h" | "radius"

/**
 * 一次拖拽会话：按下时记起点与**原值**，移动时始终从原值重算。
 * 相对增量最常见的坑就是「来回拖会累积误差」—— 记原值而不是记上一步，误差就不存在。
 */
interface Scrub {
  k: GeoKey
  x0: number
  orig: number
  last: number
}

/**
 * 一次拖拽应当产生的位移。
 *
 * 步进是 4 而不是 1：画布坐标是 **4dp 网格**（AGENTS.md 不变量 4），
 * 拖出来的值必须与拖拽落点 `snapBox()` 落在同一套刻度上，否则松手瞬间会被吸附拽回去 3px。
 * 按住 Shift 退到 1dp，用来在 4dp 之间做像素级补偿 —— 细调是拖拽比数字框强的地方。
 *
 *  返回的是**相对位移**：调用方必须加在**原值**上，不能累加到上一次的结果上。
 */
function scrubDelta(dx: number, fine: boolean): number {
  const step = fine ? 1 : 4
  return Math.round(dx / step) * step
}

/**
 * 当前拖拽会话。放模块级而不是组件 state 或 ref：
 *  - 同一时刻只可能有一个指针在拖（pointerId 唯一），本来就是全局唯一量；
 *  - 它本来就该随面板卸载一起消失 —— 模块级天然如此，ref 还得靠一次渲染去清；
 *  - pointermove 每帧都要读它，放 state 就等于每帧一次渲染；
 *  - 放 ref 会在渲染期把 ref 传进函数，撞上 react-hooks/refs（"渲染期不许碰 ref"）。
 * 与 Canvas.tsx 里那个模块级 `meas` 是同一条纪律。
 */
let scrubSession: Scrub | null = null

/**
 * 给几何标签挂上「横向拖拽微调」—— Figma 那个最上瘾的手势。
 *
 * 两条不变量（写错了就是「能用但很糟」）：
 *
 * 1. **值没变就不调 `updateComp`。** 一次拖拽发几十个 pointermove，
 *    每次都写文档就把撤销栈灌满 —— 用户按一次 Ctrl+Z 只退 4px，得按几十次。
 * 2. **merge key 固定 `"num"`。** store 的 `snap(key)` 在「key 与上一次相同
 *    且距上次压栈 <800ms」时**直接 return，不压栈**（src/store/index.tsx 的 snap），
 *    所以整段拖拽塌成**一条**撤销记录。换个 key 就散了。
 *
 * 为什么这里**不**做键盘处理：拖拽是增强，不是唯一入口 —— 旁边的数字输入框
 * 带 aria-label、能 Tab 到、能直接打字。给一个不可聚焦的 `<label>` 加
 * role/tabIndex 只会骗辅助技术（「可聚焦却不能用键盘」），是净负分。
 */
function scrubHandlers(
  k: GeoKey,
  read: () => number,
  write: (v: number) => void,
) {
  const end = () => {
    scrubSession = null
  }
  return {
    onPointerDown: (e: RPointerEvent<HTMLLabelElement>) => {
      // 标签压在画布手势之上：不掐断冒泡，「想拖标签」会变成「拖动画布上的组件」
      e.stopPropagation()
      // 吃掉默认按压行为（选中文字 / 聚焦 + 光标落点），否则拖动会带着选区跑
      e.preventDefault()
      const orig = read()
      scrubSession = { k, x0: e.clientX, orig, last: orig }
      // 指针捕获让后续 move/up 始终落在标签上（手指出界也不丢）。
      // 环境不支持时静默跳过 —— 拖拽只是增强，标签的点击聚焦另有 fallback。
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* 无指针捕获的环境（jsdom / 极旧浏览器）：靠 up 之前的 move 事件驱动 */
      }
    },
    onPointerMove: (e: RPointerEvent<HTMLLabelElement>) => {
      const s = scrubSession
      // k 不匹配 = 这次 move 不属于本标签（多指 / 上一次没收到 up），不碰
      if (!s || s.k !== k) return
      const next = s.orig + scrubDelta(e.clientX - s.x0, e.shiftKey)
      // 宽高与圆角不许拖到 0/负数：`.etd-screen` 是 overflow:hidden，组件一旦没有尺寸
      // 就直接从画布上消失，用户会以为「组件丢了」；负圆角也是非法 CSS。
      // x/y 不设下界（允许出血到画布外，那是有意的构图手法）。
      const v = k === "x" || k === "y" ? next : Math.max(1, next)
      if (v === s.last) return
      s.last = v
      write(v)
    },
    onPointerUp: (e: RPointerEvent<HTMLLabelElement>) => {
      const s = scrubSession
      end()
      if (!s || s.k !== k) return
      // pointerdown 上的 preventDefault 吃掉了浏览器「点标签聚焦输入框」的默认行为，
      // 所以原地单击（没拖动）要手动还回去 —— 否则标签变成一块死区。
      if (Math.abs(e.clientX - s.x0) < 1) {
        const ctl = e.currentTarget.control
        if (ctl) ctl.focus()
      }
    },
    onPointerCancel: end,
  }
}

export default function Inspector() {
  const {
    doc, active, updateComp, removeComp, duplicate, setDoc, alignSel, groupSel, ungroupSel, lockSel,
    multi, distributeSel, reorderZ, toggleHidden, removeMany, duplicateMany, begin,
  } = useStore()
  const { t } = useG11n()
  const [iconOpen, setIconOpen] = useState(false)
  const [iconQ, setIconQ] = useState("")
  const [iconCat, setIconCat] = useState("__all")
  const ids = [...new Set([doc.selected, ...multi].filter(Boolean))]
  const isMulti = ids.length > 1

  const setSwipe = (k: string, v: string) => {
    begin("swipe")
    const pages = doc.pages.map((p) => (p.id === active.id ? { ...p, [k]: v } : p))
    setDoc({ ...doc, pages })
  }

  const swipeBox = (
    /*  这里原来写 `className="etd-ins"` —— 那是**面板级**类（带 display:flex /
       gap / padding / font-size），把它套在一个嵌套区块上等于「面板里再套面板」。
       真正的伤害是选择器：`.etd-ins h3` / `.etd-ins-geo` / `.etd-ins-lab` 全是
       **后代**选择器，会一路命中这个区块内部，属性网格与微标签的规则会渗进来。
       已改为专用的 `.etd-ins-block`。 */
    <div className="etd-ins-block">
      <div style={{ fontSize: 12, opacity: 0.85 }}>{t("inspector.swipe")}</div>
      <div className="etd-row">
        <label>{t("inspector.swipeLeft")}<select value={active.swipeLeft} onChange={(e) => setSwipe("swipeLeft", e.target.value)}><option value="">{t("app.none")}</option>{doc.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>{t("inspector.swipeRight")}<select value={active.swipeRight} onChange={(e) => setSwipe("swipeRight", e.target.value)}><option value="">{t("app.none")}</option>{doc.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
      <div className="etd-row">
        <label>{t("inspector.swipeUp")}<select value={active.swipeUp} onChange={(e) => setSwipe("swipeUp", e.target.value)}><option value="">{t("app.none")}</option>{doc.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>{t("inspector.swipeDown")}<select value={active.swipeDown} onChange={(e) => setSwipe("swipeDown", e.target.value)}><option value="">{t("app.none")}</option>{doc.pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </div>
    </div>
  )

  const alignBox = (
    <>
      {/*  `etd-ins-note-split`：这一组在单选分支里紧跟在「图片 URL / 本地上传」后面，
          而两者毫无关系。用普通的 note 间距时，说明文字会贴着上面的文件框，
          读起来像文件框的副标题，对齐按钮也就像是图片上传的一部分。
          更大的上边距 + 一条 hairline 才划得清这是两组东西。 */}
      <div className="etd-ins-note etd-ins-note-split">
        <span className="etd-ins-note-lead">{t("inspector.align")}</span> · {t("inspector.alignHint")}
      </div>
      <div className="etd-row">
        <button onClick={() => alignSel("left")}>{t("inspector.alignLeft")}</button>
        <button onClick={() => alignSel("centerH")}>{t("inspector.alignCenterH")}</button>
        <button onClick={() => alignSel("right")}>{t("inspector.alignRight")}</button>
      </div>
      <div className="etd-row">
        <button onClick={() => alignSel("top")}>{t("inspector.alignTop")}</button>
        <button onClick={() => alignSel("centerV")}>{t("inspector.alignCenterV")}</button>
        <button onClick={() => alignSel("bottom")}>{t("inspector.alignBottom")}</button>
      </div>
      <div className="etd-row">
        <button disabled={ids.length < 3} onClick={() => distributeSel("h")}>{t("inspector.distributeH")}</button>
        <button disabled={ids.length < 3} onClick={() => distributeSel("v")}>{t("inspector.distributeV")}</button>
      </div>
    </>
  )

  if (isMulti) {
    return (
      <div className="etd-panel etd-ins">
        <div className="etd-ins-lead">
          <IcoMulti className="etd-ins-lead-ico" size={20} />
          <h3>{t("inspector.multiTitle", { n: ids.length })}</h3>
        </div>
        {/* 多选是一种**模式**，不是「单选面板坏了」：属性栏为什么消失必须解释，
            否则用户会以为面板出错、去刷新页面。 */}
        <p className="etd-ins-lead-hint">{t("inspector.multiHint")}</p>
        {alignBox}
        <div className="etd-row">
          <button onClick={groupSel}>{t("inspector.group")}</button>
          <button onClick={ungroupSel}>{t("inspector.ungroup")}</button>
          <button onClick={lockSel}>{t("inspector.lock")}</button>
        </div>
        <div className="etd-row">
          <button onClick={() => toggleHidden()}>{t("layers.hide")}</button>
          <button onClick={() => duplicateMany(ids)}>{t("app.copy")}</button>
          <button onClick={() => removeMany(ids)}>{t("app.delete")}</button>
        </div>
        {swipeBox}
      </div>
    )
  }

  const c = active.comps.find((x) => x.id === doc.selected)
  /**
   * 空态（2026-10 压缩）。
   *
   * 改前：420px 宽 × ~250px 高，中间一个 20px 图标 + 一句说明 + 三条带序号徽标的清单
   * （每条都换行）—— 信息密度极低，而右栏 420px 是除画布外最贵的一块版面。
   * 现在：≤96px，两行 + 一个键帽。**信息一条没少**（"选中组件"/"⌘K 搜组件"），
   * 少掉的是序号徽标与三条之间的空白。
   *
   *  抬头这里仍然刻意不带图标：`.etd-panel h3` 本身就是这条面板的标题，
   *    空态再配一个大图标就变成"图标凑数"（改前就是这个问题）。
   */
  if (!c)
    return (
      <div className="etd-panel etd-ins">
        <h3>{t("inspector.title")}</h3>
        <div className="etd-ins-placeholder">
          <p className="etd-ins-placeholder-what">{t("inspector.emptyHint")}</p>
          <p className="etd-ins-placeholder-hint">
            {t("inspector.emptyStepPick")}
            {" · "}
            {/* 真实入口，不是装饰：命令面板能直接搜组件名，是新用户最快的路 */}
            <kbd className="etd-kbd">Ctrl/⌘</kbd> <kbd className="etd-kbd">K</kbd>{" "}
            {t("inspector.emptyStepCommand")}
          </p>
        </div>
        {swipeBox}
      </div>
    )
  const spec = specOf(c.kind)
  const isMedia = c.kind === "html" || c.kind === "licon" || c.kind === "fxbg"
  /** 抬头图标 = 组件自己的 kind 图标（kindicon.ts 的单一真相）：抬头即「我在编辑什么」。
   *  兜底给属性图标而不是 undefined —— kindIcon 已经会兜到 box，这里只是防止
   *  映射表与 LUCIDE 子集不同步时渲染出一个空组件（图标名写错是完全静默的）。 */
  const IcoKind = LUCIDE[kindIcon(c.kind)] ?? IcoProps

  /** 数值输入守卫：清空（""）与半截输入（"-"、"1e"）保持原值，绝不写 0/NaN 进文档 */
  const numField =
    (k: "x" | "y" | "w" | "h" | "radius" | "duration" | "delay") => (e: ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value
      if (raw.trim() === "") return
      const n = Number(raw)
      if (!Number.isFinite(n)) return
      updateComp(c.id, { [k]: n }, "num")
    }

  /** 拖拽微调的落点：与数字框写的是同一个 updateComp、同一个 merge key */
  const scrubNum = (k: GeoKey) => (v: number) => updateComp(c.id, { [k]: v }, "num")
  /** 标签的 tooltip 与拖拽的说明是同一句话 —— 一处文案，一处真相 */
  const scrubTip = t("inspector.scrubHint")

  return (
    <div className="etd-panel etd-ins">
      <div className="etd-ins-lead">
        <IcoKind className="etd-ins-lead-ico" size={20} />
        <h3>{t("inspector.title")} · {t(spec.labelKey)}</h3>
      </div>

      {/* 分五组，按**使用频率**排，不按逻辑分类排 ——
          内容与布局是改稿时 90% 的操作，常显；其余默认收起。
          改前是 24 个平铺的 .etd-row，改尺寸要在一屏无关控件里找那四个数字框。 */}
      <InsSection group="content" title={t("ins.content")}>
        <div className="etd-row">
          {isMedia
            ? <label>{t("inspector.asset")}<input value={c.htmlId} onChange={(e) => updateComp(c.id, { htmlId: e.target.value }, "text")} /></label>
            : <label>{t("inspector.text")}<input value={c.text} onChange={(e) => updateComp(c.id, { text: e.target.value }, "text")} /></label>}
          {isMedia
            ? <label>{t("inspector.desc")}<input value={c.text} onChange={(e) => updateComp(c.id, { text: e.target.value }, "text")} /></label>
            : <label>{t("inspector.icon")}<button onClick={() => setIconOpen((v) => !v)}>{c.icon || t("inspector.chooseIcon")}</button></label>}
        </div>
        {iconOpen && (
          <div style={{ border: "1px solid rgba(0,0,0,.2)", borderRadius: 10, padding: 8 }}>
            <div className="etd-row" style={{ marginBottom: 6 }}>
              <label>{t("app.search")}<input value={iconQ} onChange={(e) => setIconQ(e.target.value)} /></label>
              <label>{t("inspector.category")}<select value={iconCat} onChange={(e) => setIconCat(e.target.value)}><option value="__all">{t("app.all")}</option>{ICON_CATS.map((x) => <option key={x} value={x}>{t(iconCatKey(x))}</option>)}</select></label>
            </div>
            <div className="etd-iconpick">
              {ICONS.filter((i) => (iconCat === "__all" || i.c === iconCat) && (!iconQ || i.k.includes(iconQ))).slice(0, 160).map((i) => (
                <button key={i.k} title={i.k} onClick={() => { updateComp(c.id, { icon: i.k }); setIconOpen(false) }}>{i.g}</button>
              ))}
            </div>
          </div>
        )}
        <label className="etd-ins-note">{t("inspector.note")}<textarea value={c.note || ""} rows={2} placeholder={t("inspector.notePlaceholder")} onChange={(e) => updateComp(c.id, { note: e.target.value }, "note")} /></label>
      </InsSection>

      {/* 几何单独成组且常显：这是"精修"时唯一会反复碰的一组，
          四个数字框必须一眼可见且成组，不能散在两行里。 */}
      <InsSection group="layout" title={t("ins.layout")} hint={`${Math.round(c.w)} × ${Math.round(c.h)}`}>
        {/* 四轨固定 grid（见 inspector.css 的 .etd-ins-geo 注释）：
            X|Y 同行、W|H 同行，标签列固定 44px —— 任何面板宽度下四个标签都共用一条竖线。
            标签是拖拽微调的把手；右边的数字框仍是可以 Tab 到、直接打字的键盘入口。 */}
        <div className="etd-ins-geo">
          <label className="etd-ins-lab" htmlFor="ins-x" title={scrubTip} {...scrubHandlers("x", () => c.x, scrubNum("x"))}>{t("inspector.x")}</label>
          <input id="ins-x" type="number" aria-label={t("inspector.x")} value={Math.round(c.x)} onChange={numField("x")} />
          <label className="etd-ins-lab" htmlFor="ins-y" title={scrubTip} {...scrubHandlers("y", () => c.y, scrubNum("y"))}>{t("inspector.y")}</label>
          <input id="ins-y" type="number" aria-label={t("inspector.y")} value={Math.round(c.y)} onChange={numField("y")} />
          <label className="etd-ins-lab" htmlFor="ins-w" title={scrubTip} {...scrubHandlers("w", () => c.w, scrubNum("w"))}>{t("inspector.w")}</label>
          <input id="ins-w" type="number" aria-label={t("inspector.w")} value={Math.round(c.w)} onChange={numField("w")} />
          <label className="etd-ins-lab" htmlFor="ins-h" title={scrubTip} {...scrubHandlers("h", () => c.h, scrubNum("h"))}>{t("inspector.h")}</label>
          <input id="ins-h" type="number" aria-label={t("inspector.h")} value={Math.round(c.h)} onChange={numField("h")} />
          {/* 圆角是数字但不吃半栏：标签仍对齐 X/W，控件铺满剩下三轨，不留半行空格。
              它也是可拖的 —— 标签举着 ew-resize 光标就必须真能拖。 */}
          <label className="etd-ins-lab" htmlFor="ins-r" title={scrubTip} {...scrubHandlers("radius", () => c.radius, scrubNum("radius"))}>{t("inspector.radius")}</label>
          <input id="ins-r" className="grow" type="number" aria-label={t("inspector.radius")} value={c.radius} onChange={numField("radius")} />
          {/* 非 4dp 数字的字段一律整行（.wide）：半栏只有 ~86px，
              「尺寸 大中小」「filled / tonal / elevated」这类选项文字塞不下 */}
          <label className="wide" htmlFor="ins-size">{t("inspector.size")}</label>
          <select id="ins-size" className="wide" value="" onChange={(e) => {
            const v = e.target.value
            if (!v) return
            const base = spec
            const f = v === "s" ? 0.8 : v === "l" ? 1.25 : 1
            if (c.kind === "appbar" || c.kind === "navbar" || c.kind === "tabs") updateComp(c.id, { x: 0, w: active.w })
            else updateComp(c.id, { w: Math.round(base.w * f), h: Math.round(base.h * f) }, "size")
          }}>
            <option value="">{t("inspector.sizePlaceholder")}</option>
            <option value="s">{t("inspector.sizeS")}</option>
            <option value="m">{t("inspector.sizeM")}</option>
            <option value="l">{t("inspector.sizeL")}</option>
          </select>
          {(c.kind === "switch" || c.kind === "check" || c.kind === "radio" || c.kind === "chip") && (
            <>
              <label className="wide" htmlFor="ins-state">{t("inspector.state")}</label>
              <select id="ins-state" className="wide" value={c.on === false ? "0" : "1"} onChange={(e) => updateComp(c.id, { on: e.target.value === "1" })}><option value="1">{t("inspector.on")}</option><option value="0">{t("inspector.off")}</option></select>
            </>
          )}
          <label className="wide" htmlFor="ins-src">{t("inspector.imageUrl")}</label>
          <input id="ins-src" className="wide" value={c.src} onChange={(e) => updateComp(c.id, { src: e.target.value }, "text")} />
          {/* 字体紧跟在「文本」后面，同属内容而不是外观。
              放在「外观与操作」里功能一样，但那一节**默认折叠** —— 控件存在却没人看得见，
              等于没做。复用 spec.ts 的 `canEditText()`，不另开白名单：另开一份必然和
              `node.tsx` 那边漂移，然后出现「有文字的 kind 却没有字体下拉」这种查不出来的漏项。
              给纯图形 kind（html / licon / bg）挂也没有意义：内容要么在 iframe 里、
              要么是 SVG，字体压根不参与渲染。 */}
          {canEditText(c.kind) ? (
            <>
              <label className="wide" htmlFor="ins-font">{t("font.label")}</label>
              <select
                id="ins-font"
                className="wide"
                value={c.font ?? ""}
                onChange={(e) => updateComp(c.id, { font: e.target.value }, "style")}
              >
                <option value="" style={{ fontFamily: "var(--font-ui)" }}>{t("font.inherit")}</option>
                {FONTS.map((f) => (
                  <option key={f.id} value={f.id} style={{ fontFamily: fontStack(f.id) }}>
                    {f.name}
                  </option>
                ))}
              </select>
            </>
          ) : null}
        </div>
        <label className="etd-ins-note">{t("inspector.upload")}<input type="file" accept="image/*" onChange={(e) => {
          const f = e.target.files?.[0]
          if (!f) return
          const r = new FileReader()
          r.onload = () => updateComp(c.id, { src: String(r.result) })
          r.readAsDataURL(f)
        }} /></label>
        {alignBox}
      </InsSection>

      <InsSection group="look" title={t("ins.look")}>
        <div className="etd-row">
          <label>{t("inspector.variant")}<select value={c.variant} onChange={(e) => updateComp(c.id, { variant: e.target.value }, "style")}>
            <option value="filled">{t("variant.filled")}</option>
            <option value="tonal">{t("variant.tonal")}</option>
            <option value="elevated">{t("variant.elevated")}</option>
            <option value="outlined">{t("variant.outlined")}</option>
            <option value="text">{t("variant.text")}</option>
          </select></label>
          <label>{t("inspector.pageBg")}<input value={active.bg} onChange={(e) => {
            begin("pagebg")
            const pages = doc.pages.map((p) => (p.id === active.id ? { ...p, bg: e.target.value } : p))
            setDoc({ ...doc, pages })
          }} /></label>
        </div>
        <div className="etd-row">
          <button onClick={() => duplicate(c.id)}>{t("inspector.duplicate")}</button>
          <button onClick={() => removeComp(c.id)}>{t("inspector.delete")}</button>
          <button onClick={() => toggleHidden()}>{c.hidden ? t("layers.show") : t("layers.hide")}</button>
        </div>
      </InsSection>

      <InsSection group="motion" title={t("ins.motion")} hint={c.anim === "none" ? undefined : t("anim." + c.anim)}>
        <div className="etd-row">
          <label>{t("inspector.anim")}<select value={c.anim} onChange={(e) => updateComp(c.id, { anim: e.target.value })}>{ANIMS.map((a) => <option key={a.id} value={a.id}>{t("anim." + a.id)}</option>)}</select></label>
          <label>{t("inspector.loop")}<select value={c.loop ? "1" : "0"} onChange={(e) => updateComp(c.id, { loop: e.target.value === "1" })}><option value="0">{t("inspector.once")}</option><option value="1">{t("inspector.loop")}</option></select></label>
        </div>
        <div className="etd-row">
          <label>{t("inspector.duration")}<input type="number" value={c.duration} onChange={numField("duration")} /></label>
          <label>{t("inspector.delay")}<input type="number" value={c.delay} onChange={numField("delay")} /></label>
        </div>
      </InsSection>

      <InsSection group="action" title={t("ins.action")} hint={t("ins.actionHint")}>
        {canAct(c.kind) ? (
          <ActionEditor
            key={c.id}
            comp={c}
            pages={doc.pages}
            activePageId={active.id}
            onChange={(patch) => updateComp(c.id, patch, "action")}
          />
        ) : null}
        {swipeBox}
      </InsSection>

      <InsSection group="layer" title={t("ins.layer")}>
        <div className="etd-row">
          <button onClick={groupSel}>{t("inspector.group")}</button>
          <button onClick={ungroupSel}>{t("inspector.ungroup")}</button>
          <button onClick={lockSel}>{c.locked ? t("inspector.unlock") : t("inspector.lock")}</button>
        </div>
        <div className="etd-ins-subhead">{t("inspector.zOrder")}</div>
        <div className="etd-row">
          <button onClick={() => reorderZ(c.id, "front")}>{t("inspector.zFront")}</button>
          <button onClick={() => reorderZ(c.id, "up")}>▲</button>
          <button onClick={() => reorderZ(c.id, "down")}>▼</button>
          <button onClick={() => reorderZ(c.id, "back")}>{t("inspector.zBack")}</button>
        </div>
      </InsSection>
    </div>
  )
}
