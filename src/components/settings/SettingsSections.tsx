/**
 * 设置面板的 6 个分区 + 快捷键表。**纯展示 + 受控**，不含任何接线。
 *
 * 为什么不自己 import g11n：`t` 由调用方从 `useG11n()` 取出来当 props 传进来，
 * 这套组件因此可以脱离 `G11nProvider` 独立测试（见同目录 `.test.tsx`）。
 *
 * 三条硬约束（AGENTS.md）：
 * 1. **不渲染 `.etd-sheet`** —— 整张设置卡由主 agent 渲染，分区只提供卡内的内容区，
 *    否则每个 tab 就会有两张卡，侧栏骨架直接塌。
 * 2. **不写内层滚动**（`max-height` + `overflow:auto`）—— `.etd-sheet` 是唯一滚动容器。
 * 3. **不做折叠** —— 分区标题是纯标题，不带 `+` / `−`。
 *
 * 只导出组件；类型与纯逻辑都在 `./settings-shared`。
 */
import { useEffect, useMemo, useState } from "react"
import { LUCIDE } from "../../lucide/icons"
import type { CSSProperties, ReactNode } from "react"
import {
  DATES,
  LANGS,
  MOTIONS,
  SLOP_MAX,
  SLOP_MIN,
  SNAPS,
  UNITS,
  clampSlop,
  comboOf,
  conflictIdsOf,
  conflictPeersOf,
  conflictsOf,
  countRebound,
  groupShortcuts,
  isBlankDraft,
  isRebound,
  normalizeShape,
  sameKeys,
} from "./settings-shared"
import type {
  AiSectionProps,
  DataAction,
  DataSectionProps,
  SectionProps,
  ShortcutConflict,
  ShortcutLike,
  ShortcutsSectionProps,
  TFn,
} from "./settings-shared"
import { applyBinding, comboFromEvent, findConflicts, resetAllBindings, resetBinding } from "../../lib/shortcuts"

/* ────────────────────────── 共用小构件 ────────────────────────── */

/** 行首图标。`LUCIDE[name]` 可能 undefined（仓库只裁了 467 个图标），所以要挡一层 */
function Ico({ name }: { name: string }) {
  const Icon = LUCIDE[name]
  return <span className="etd-row-ico">{Icon ? <Icon size={13} /> : null}</span>
}

/**
 * 一个设置项 = 标题行（图标 + 名字 + 尾部动作）+ 一句说明 + 控件。
 * 说明句单独一行是刻意的：主界面深浅**不影响**画布、画布深色**属于作品**这类
 * 区分必须写出来，否则是整个设置面板最容易误解的地方。
 */
function Set({
  icon,
  label,
  note,
  act,
  ctl,
  stack,
}: {
  icon: string
  label: string
  note?: string
  act?: ReactNode
  ctl?: ReactNode
  /**
   * 控件需要整行宽度时置 true（选项多的分段控件、数字框、textarea）。
   * 默认走「左标签 / 右控件」两列；置 true 回落成竖排、控件占满一整行。
   */
  stack?: boolean
}) {
  return (
    <div className={"etd-set" + (stack ? " etd-set--stack" : "")}>
      <div className="etd-set-row">
        <Ico name={icon} />
        <span className="etd-row-label">{label}</span>
        {act}
      </div>
      {note ? <div className="etd-set-note">{note}</div> : null}
      {ctl ? <div className="etd-set-ctl">{ctl}</div> : null}
    </div>
  )
}

/** 开关。复用 `.etd-row-act`（尾部动作位），`.on` 是选中态 */
function Switch({ on, t, label, onToggle }: { on: boolean; t: TFn; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={"etd-row-act etd-set-sw" + (on ? " on" : "")}
      onClick={onToggle}
    >
      {on ? t("set.on") : t("set.off")}
    </button>
  )
}

/**
 * 分段控件。复用左侧 dock 原生的 `.etd-themes` / `.etd-theme`
 * （`shell.css` 已有 `:not(:first-child)` 的分隔线与 `.on` 蓝底态），
 * 所以不需要任何新 CSS，也和调色板的主题切换视觉完全一致。
 */
function Seg<T extends string>({
  value,
  options,
  label,
  onPick,
}: {
  value: T
  options: readonly { value: T; label: string }[]
  label: string
  onPick: (v: T) => void
}) {
  return (
    <div className="etd-themes" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={"etd-theme" + (value === o.value ? " on" : "")}
          onClick={() => onPick(o.value)}
        >
          <div style={{ fontWeight: 800 }}>{o.label}</div>
        </button>
      ))}
    </div>
  )
}

/* ────────────────────────── 1. 外观 ────────────────────────── */

export function AppearanceSection({ value, onChange, t }: SectionProps) {
  const langOpts = LANGS.map((l) => ({ value: l.value, label: l.value === "" ? t("set.langAuto") : l.label }))
  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.appearance")}</div>
      {/* 语言放在最前：它从顶栏移出来之后就只在这里和首次引导里出现，
          而「界面用哪种语言」是这一节里唯一会改变整屏阅读的选项。 */}
      <Set
        icon="languages"
        label={t("set.lang")}
        note={t("set.langDesc")}
        ctl={<Seg value={value.lang} label={t("set.lang")} onPick={(v) => onChange({ lang: v })} options={langOpts} />}
        stack
      />
      <Set
        icon="contrast"
        label={t("set.canvasDark")}
        note={t("set.canvasDarkDesc")}
        act={<Switch on={value.canvasDark} t={t} label={t("set.canvasDark")} onToggle={() => onChange({ canvasDark: !value.canvasDark })} />}
      />
      <Set
        icon="zap"
        label={t("set.motion")}
        note={t("set.motionDesc")}
        ctl={
          <Seg
            value={value.motion}
            label={t("set.motion")}
            onPick={(v) => onChange({ motion: v })}
            options={[
              { value: MOTIONS[0], label: t("set.motionSystem") },
              { value: MOTIONS[1], label: t("set.motionFull") },
              { value: MOTIONS[2], label: t("set.motionReduced") },
            ]}
          />
        }
      />
    </section>
  )
}

/* ────────────────────────── 2. 编辑 ────────────────────────── */

export function EditorSection({ value, onChange, t }: SectionProps) {
  /**
   * 数字输入用"草稿 + 回落"而不是受控直写：
   * 空串与 NaN 都要能停留在输入框里（不崩、不误触发），失焦才回落成夹好的值。
   * 这样也**不需要 useEffect 同步**（`set-state-in-effect` 是本仓库启用的 lint 规则）。
   */
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? String(clampSlop(value.dragSlop))

  const commit = (raw: string) => {
    setDraft(raw)
    if (isBlankDraft(raw)) return
    const next = clampSlop(raw)
    if (next !== value.dragSlop) onChange({ dragSlop: next })
  }

  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.editor")}</div>
      <Set
        icon="gauge"
        label={t("set.snap")}
        note={t("set.snapDesc")}
        ctl={
          <Seg
            value={value.snap}
            label={t("set.snap")}
            onPick={(v) => onChange({ snap: v })}
            options={[
              { value: SNAPS[0], label: t("set.snapOff") },
              { value: SNAPS[1], label: t("set.snapLight") },
              { value: SNAPS[2], label: t("set.snapFull") },
            ]}
          />
        }
      />
      <Set
        icon="layout-grid"
        label={t("set.showGrid")}
        note={t("set.showGridDesc")}
        act={<Switch on={value.showGrid} t={t} label={t("set.showGrid")} onToggle={() => onChange({ showGrid: !value.showGrid })} />}
      />
      <Set
        icon="timer"
        label={t("set.dragSlop")}
        note={t("set.dragSlopDesc")}
        stack
        ctl={
          <input
            type="number"
            inputMode="numeric"
            min={SLOP_MIN}
            max={SLOP_MAX}
            step={1}
            aria-label={t("set.dragSlop")}
            value={shown}
            onChange={(e) => commit(e.target.value)}
            onBlur={() => setDraft(null)}
          />
        }
      />
      <Set
        icon="pen-tool"
        label={t("set.inlineEdit")}
        note={t("set.inlineEditDesc")}
        act={<Switch on={value.inlineEdit} t={t} label={t("set.inlineEdit")} onToggle={() => onChange({ inlineEdit: !value.inlineEdit })} />}
      />
    </section>
  )
}

/* ────────────────────────── 3. 画布 ────────────────────────── */

export function CanvasSection({ value, onChange, t }: SectionProps) {
  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.canvas")}</div>
      <Set
        icon="maximize-2"
        label={t("set.showZoom")}
        note={t("set.showZoomDesc")}
        act={<Switch on={value.showZoom} t={t} label={t("set.showZoom")} onToggle={() => onChange({ showZoom: !value.showZoom })} />}
      />
      <Set
        icon="frame"
        label={t("set.canvasGrid")}
        note={t("set.canvasGridDesc")}
        act={<Switch on={value.canvasGrid} t={t} label={t("set.canvasGrid")} onToggle={() => onChange({ canvasGrid: !value.canvasGrid })} />}
      />
      <Set
        icon="circle-dashed"
        label={t("set.shape")}
        note={t("set.shapeDesc")}
        ctl={
          <Seg
            value={normalizeShape(value.shape)}
            label={t("set.shape")}
            onPick={(v) => onChange({ shape: v })}
            options={[
              { value: "square" as const, label: t("set.shapeSquare") },
              { value: "rounded" as const, label: t("set.shapeRounded") },
              { value: "full" as const, label: t("set.shapeFull") },
            ]}
          />
        }
      />
    </section>
  )
}

/* ────────────────────────── 4. 数据（危险操作区）────────────────────────── */

/** 这一区没有偏好项可改（只有动作），所以刻意不接 `onChange` —— props 形态仍与其他分区统一 */
export function DataSection({ value, t, onDanger, stats, onExport, onImport }: DataSectionProps) {
  /**
   * 二次确认用**武装态**（armed）而不是 `window.confirm`：
   * 弹窗会被误关、也没法在测试里断言"没确认前没触发"。
   * 武装后同一行换成「确认 / 取消」两个按钮，任何其他动作顺手解除武装。
   */
  const [armed, setArmed] = useState<DataAction | null>(null)
  const [draft, setDraft] = useState("")

  const fire = (a: DataAction) => {
    setArmed(null)
    onDanger?.(a)
  }

  const dangerRow = (action: "cache" | "reset", icon: string, label: string, note: string) => {
    const isArmed = armed === action
    return (
      <Set
        key={action}
        icon={icon}
        label={label}
        note={note}
        act={
          isArmed ? (
            <>
              <button type="button" className="etd-set-confirm" onClick={() => fire(action)}>
                {t("set.confirm")}
              </button>
              <button type="button" className="etd-set-cancel" onClick={() => setArmed(null)}>
                {t("set.cancel")}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="etd-set-dangerbtn"
              onClick={() => {
                setDraft("")
                setArmed(action)
              }}
            >
              {t(action === "cache" ? "set.data.clearCacheBtn" : "set.data.resetAllBtn")}
            </button>
          )
        }
      />
    )
  }

  return (
    <>
      <section className="etd-sec">
        <div className="etd-sec-head">{t("set.sec.data")}</div>
        {stats ? (
          <Set
            icon="database-backup"
            label={t("set.data.stats")}
            note={t("set.data.statsDesc", { n: stats.entries })}
            ctl={
              <div className="etd-set-val">
                {stats.bytes == null ? String(stats.entries) : `${stats.entries} · ${Math.round(stats.bytes / 1024)} KB`}
              </div>
            }
          />
        ) : null}
        <Set
          icon="download"
          label={t("set.data.export")}
          note={t("set.data.exportDesc")}
          act={
            <button
              type="button"
              className="etd-row-act"
              disabled={!onExport}
              onClick={() => {
                setDraft("")
                onExport?.(JSON.stringify(value, null, 2))
              }}
            >
              {t("set.data.exportBtn")}
            </button>
          }
        />
        <Set
          icon="upload"
          label={t("set.data.import")}
          note={t("set.data.importDesc")}
          stack
          ctl={
            <>
              <textarea
                rows={2}
                spellCheck={false}
                aria-label={t("set.data.import")}
                placeholder={t("set.data.importPlaceholder")}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button
                type="button"
                className="etd-set-importbtn"
                disabled={!onImport || isBlankDraft(draft)}
                onClick={() => onImport?.(draft)}
              >
                {t("set.data.importBtn")}
              </button>
            </>
          }
        />
      </section>

      <section className="etd-sec">
        <div className="etd-sec-head">{t("set.danger")}</div>
        <div className="etd-set-note">{t("set.dangerDesc")}</div>
        <div className="etd-set-danger">
          {dangerRow("cache", "archive", t("set.data.clearCache"), t("set.data.clearCacheDesc"))}
          {dangerRow("reset", "rotate-ccw", t("set.data.resetAll"), t("set.data.resetAllDesc"))}
        </div>
      </section>
    </>
  )
}

/* ────────────────────────── 5. AI ────────────────────────── */

export function AiSection({ value, onChange, t, onOpenAi }: AiSectionProps) {
  const named = (id: string, fallback: string) => (id && id.trim() ? id : t(fallback))
  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.ai")}</div>
      {/* 厂商 / 模型的**选择**属于 AiStudio，这里只做只读回显 + 指路，避免两处都能改 */}
      <Set
        icon="bot"
        label={t("set.ai.vendor")}
        note={t("set.ai.vendorDesc")}
        act={
          onOpenAi ? (
            <button type="button" className="etd-row-act" onClick={() => onOpenAi()}>
              {t("set.ai.openPanel")}
            </button>
          ) : undefined
        }
        ctl={<div className="etd-set-val">{named(value.vendor, "set.ai.vendorNone")}</div>}
      />
      <Set
        icon="cpu"
        label={t("set.ai.model")}
        ctl={<div className="etd-set-val">{named(value.model, "set.ai.modelNone")}</div>}
      />
      <Set
        icon="key"
        label={t("set.ai.rememberKey")}
        note={t("set.ai.rememberKeyDesc")}
        act={
          <Switch
            on={value.rememberKey}
            t={t}
            label={t("set.ai.rememberKey")}
            onToggle={() => onChange({ rememberKey: !value.rememberKey })}
          />
        }
      />
      <div className="etd-set-note">{t("set.ai.panelHint")}</div>
    </section>
  )
}

/* ────────────────────────── 6. 地区 ────────────────────────── */

export function LocaleSection({ value, onChange, t }: SectionProps) {
  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.locale")}</div>
      <Set
        icon="chevrons-left-right"
        label={t("set.unit")}
        note={t("set.unitDesc")}
        ctl={
          <Seg
            value={value.unit}
            label={t("set.unit")}
            onPick={(v) => onChange({ unit: v })}
            options={[
              { value: UNITS[0], label: t("set.unitPx") },
              { value: UNITS[1], label: t("set.unitRem") },
            ]}
          />
        }
      />
      <Set
        icon="badge-percent"
        label={t("set.thousands")}
        note={t("set.thousandsDesc")}
        act={<Switch on={value.thousands} t={t} label={t("set.thousands")} onToggle={() => onChange({ thousands: !value.thousands })} />}
      />
      <Set
        icon="calendar-check"
        label={t("set.dateFormat")}
        note={t("set.dateFormatDesc")}
        ctl={
          <Seg
            value={value.dateFormat}
            label={t("set.dateFormat")}
            onPick={(v) => onChange({ dateFormat: v })}
            options={[
              { value: DATES[0], label: t("set.dateIso") },
              { value: DATES[1], label: t("set.dateLocal") },
            ]}
          />
        }
      />
    </section>
  )
}

/* ────────────────────────── 7. 快捷键表 ────────────────────────── */

/**
 * 「怎么改」这句说明的 id：每一行的键位药丸都用 `aria-describedby` 指向它，
 * 屏幕阅读器读到药丸时能顺带知道操作方式，而不是只念出一个组合键串。
 */
const REBIND_HELP_ID = "etd-sc-rebind-help"

/**
 * 捕获态提示的固定文案里的 `Esc`。留成常量是因为下面判 `e.key` 时
 * 必须和文案**指向同一个键** —— 文案说「Esc 取消」而代码放行 Escape 就是骗人。
 */
const CANCEL_KEY = "Escape"

/* 内联样式常量。
 *
 * 为什么不用 `<style>` 块：它会绕过 `check-css-vars.mjs` 与 `check-css-ownership.mjs`
 * 两个守卫（类名跨文件冲突与 `var(--拼错)` 都会静默失效），
 * 而 `.etd-set-*` 这一族已经有主人在 `styles.css` 基线里，也不能去 `src/ui/*.css` 抢。
 * 所以这里只补**类名覆盖不到的那几行**：药丸从 `kbd` 变成 `button` 之后的按钮底子，
 * 以及捕获态要额外的那圈光。
 *
 *  **刻意不给 `transition`**：`styles.css` 里 `html[data-motion="reduced"]` 是**逐项列举**
 * 关掉 transition 的（AGENTS.md 明令禁 blanket 通配），而本任务不许改那份基线 ——
 * 也就是说这里新加的任何 transition 都会**逃出**那份降级清单。
 * 捕获态只是一次性的颜色/光圈切换，瞬时切换完全够用，不值得开一个治理漏洞。
 * 另外也只动 `box-shadow` / `color` / `background`，**不碰 width / height / top / left**。
 */
const PILL_STYLE: CSSProperties = {
  cursor: "pointer",
  lineHeight: 1.5,
}

/** 捕获态：蓝底 + 光环。**不加 `transform`** —— 行高会被抬高，整列跟着跳 */
const PILL_CAPTURING: CSSProperties = {
  ...PILL_STYLE,
  background: "var(--accent)",
  borderColor: "var(--accent)",
  color: "var(--accent-ink)",
  boxShadow: "0 0 0 3px var(--accent-glow)",
}

/** 行内的小号「恢复」按钮。位置固定（没改绑时 disabled 而不是消失），所以尺寸也固定 */
const RESET_BTN: CSSProperties = {
  flex: "0 0 auto",
  minHeight: "22px",
  padding: "0 var(--sp-3)",
  fontSize: "10.5px",
  borderRadius: "var(--r-xs)",
}

/**
 * 说明句要占满整行，所以**行**必须允许换行。
 *
 *  换行加在 `.etd-set-row`（`display:flex`，默认 row 方向）上，
 * **不能**加在 `.etd-rows` 上 —— 那是 `flex-direction:column`，
 * 给它加 `flex-wrap` 会把条目折成**新的列**（并排），整张表当场横着摊开。
 */
const ROW_WRAP: CSSProperties = { flexWrap: "wrap" }
const ROW_NOTE: CSSProperties = { flex: "1 0 100%", marginTop: 1, minWidth: 0 }

export function ShortcutsSection({ value, t, shortcuts, conflicts, onChange }: ShortcutsSectionProps) {
  /** 正在捕获新键的 actionId；`null` = 没在捕获。**同一时刻只允许一行** */
  const [capturing, setCapturing] = useState<string | null>(null)
  /**
   * 「全部恢复默认」的**武装态**。破坏性操作必须二次确认，但不用 `window.confirm` ——
   * 弹窗会被误关、也没法在测试里断言「没确认前没触发」。武装后原地换成「确认 / 取消」，
   * 与 `DataSection` 的危险区同一套做法。
   */
  const [armedAll, setArmedAll] = useState(false)

  /**
   * 用户数据不可信：手改过的 localStorage 可能根本没有 `keys` 字段。
   *
   * 必须包 `useMemo`：下面 `clashes` 的 `useMemo` 与捕获窗口的 `useEffect` 都拿它当依赖，
   * `?? {}` 每次渲染都造新对象会让两者**每次渲染都重算 / 重挂监听器**（react-hooks 也会报）。
   */
  const keys = useMemo(() => value.keys ?? {}, [value.keys])
  const groups = groupShortcuts(shortcuts ?? [])
  const empty = groups.size === 0

  /** actionId → 该行。用来把冲突里的 id 翻成**人能读的文案**（否则只能说「与 paste 冲突」） */
  const byId = useMemo(() => new Map((shortcuts ?? []).map((s) => [s.id, s])), [shortcuts])
  const labelOf = (id: string) => {
    const hit = byId.get(id)
    return hit ? (hit.labelKey ? t(hit.labelKey) : hit.id) : id
  }

  /**
   * 冲突一律**自己算**（`findConflicts(keys)`），不指望调用方喂进来。
   *
   * 这么做的关键理由：`findConflicts` 返回的每条冲突本来就含**双方**的 actionId，
   * 所以「把 copy 改成 Ctrl+V」会一次点亮 copy 与 paste **两行** ——
   * 只标新改的那一行，用户会以为冲突是自己的错，其实撞的是别人的默认键。
   */
  const clashes = useMemo<ShortcutConflict[]>(() => findConflicts(keys), [keys])
  /** 自算的 ∪ 注入的：注入那份只有 id、没有「与谁冲突」的详情，只用来补标红 */
  const badIds = useMemo(() => {
    const set = conflictIdsOf(conflicts)
    for (const c of clashes) for (const id of c.actionIds) set.add(id)
    return set
  }, [clashes, conflicts])
  const badCount = (shortcuts ?? []).filter((s) => badIds.has(s.id)).length
  const reboundCount = countRebound(keys)

  /**
   * 捕获窗口挂在 **window 的捕获阶段**（第三参数 `capture: true`），不是按钮的 `onKeyDown`。
   *
   * 三个都必须同时做，少一条这个功能就是坏的：
   * 1. **捕获阶段**：React 的事件代理挂在根容器上、浏览器的默认动作在事件走完之后才发生。
   *    只有在捕获阶段先落地，`preventDefault` 才拦得住 `F5` 刷新、`Ctrl+S` 保存、
   *    `Ctrl+Tab` 切标签 —— 否则捕获框会被浏览器直接抢走，用户按什么都是刷新页面。
   * 2. **`preventDefault`**：同上。
   * 3. **`stopPropagation`**：不拦冒泡的话，冒泡到别处的 `keydown`（全局保存、命令面板…）
   *    会顺手把这次按键**也**执行一遍，等于「改键」顺手触发了一个动作。
   */
  useEffect(() => {
    if (!capturing) return
    const actionId = capturing
    const onKeyDown = (e: KeyboardEvent) => {
      //  拦截必须**无条件**先做：下面用 `comboFromEvent` 的结果决定的是「写不写」，
      // 而不是「拦不拦」。漏在 return 之后的话，只按 Ctrl 这一次就会漏给浏览器。
      e.preventDefault()
      e.stopPropagation()
      // Esc 是取消键：一个键位同时当取消键用，所以捕获期不接受它（也收不到）
      if (e.key === CANCEL_KEY) {
        setCapturing(null)
        return
      }
      /**
       * 只按修饰键（Ctrl / Shift / Alt / Meta / CapsLock…）时 `comboFromEvent` 返回 `""`
       * —— 那是契约层对「这还不是一个组合键」的唯一信号。
       * **必须保持捕获态**：用户本来就是「先按住 Ctrl 再按 U」，中途把提示收掉等于不可用。
       */
      const combo = comboFromEvent(e)
      if (!combo) return
      const next = applyBinding(actionId, combo, keys)
      setCapturing(null)
      // 写回走 `onChange`（`SettingsPanel` 的 `usePrefsRuntime().update`），
      // 本组件**不碰 localStorage** —— 偏好归偏好，AGENTS.md「用户偏好」一节。
      if (!sameKeys(next, keys)) onChange({ keys: next })
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [capturing, keys, onChange])

  /** 单条恢复：删掉这一条覆盖即可回落默认键（`Settings.keys` 是覆盖表） */
  const resetOne = (actionId: string) => {
    setCapturing(null)
    setArmedAll(false)
    const next = resetBinding(actionId, keys)
    if (!sameKeys(next, keys)) onChange({ keys: next })
  }

  const rows = (list: readonly ShortcutLike[]) =>
    list.map((s: ShortcutLike) => {
      const combo = comboOf(s, keys)
      const isCapturing = capturing === s.id
      const bad = badIds.has(s.id)
      const rebound = isRebound(keys, s.id)
      const label = labelOf(s.id)
      const noteId = `etd-sc-clash-${s.id}`
      /**
       * 冲突说明句。只用注入的 `conflicts`（没有详情）标红时 peers 是空的，
       * 那种情况下退到「1 处冲突」——**宁可少说也不要说出错的「与 X 冲突」**。
       */
      const peers = conflictPeersOf(clashes, s.id).map(labelOf)
      const clashText = !bad
        ? ""
        : peers.length
          ? t("set.shortcuts.conflictWith", { name: peers.join(" / "), key: conflictsOf(clashes, s.id).map((c) => c.combo).join(" / ") })
          : t("set.shortcuts.conflict", { n: 1 })
      return (
        <div className="etd-set-row" key={s.id} data-sc-row={s.id} style={ROW_WRAP}>
          <Ico name="keyboard" />
          <span className="etd-row-label">{label}</span>
          <button
            type="button"
            className={"etd-set-combo" + (bad ? " bad" : "")}
            style={isCapturing ? PILL_CAPTURING : PILL_STYLE}
            title={t("set.shortcuts.rebind")}
            aria-label={`${label}: ${combo || t("set.shortcuts.unbound")}`}
            aria-pressed={isCapturing}
            aria-describedby={clashText ? `${REBIND_HELP_ID} ${noteId}` : REBIND_HELP_ID}
            data-testid={`sc-rebind-${s.id}`}
            onClick={() => {
              setArmedAll(false)
              setCapturing(isCapturing ? null : s.id)
            }}
          >
            {combo || t("set.shortcuts.unbound")}
          </button>
          <button
            type="button"
            className="etd-set-dangerbtn"
            style={RESET_BTN}
            disabled={!rebound}
            title={t("set.shortcuts.resetOneAria")}
            aria-label={`${label}: ${t("set.shortcuts.resetOneAria")}`}
            data-testid={`sc-reset-${s.id}`}
            onClick={() => resetOne(s.id)}
          >
            {t("set.shortcuts.resetOne")}
          </button>
          {isCapturing ? (
            <div className="etd-set-note" role="status" data-testid="sc-capture-hint" style={ROW_NOTE}>
              {t("set.shortcuts.capturing")}
            </div>
          ) : null}
          {clashText ? (
            <div className="etd-set-note etd-set-warn" id={noteId} title={clashText} style={ROW_NOTE}>
              {clashText}
            </div>
          ) : null}
          {rebound && !isCapturing ? (
            <div className="etd-set-note" style={ROW_NOTE}>
              {t("set.shortcuts.reboundFrom", { key: s.combo || t("set.shortcuts.unbound") })}
            </div>
          ) : null}
        </div>
      )
    })

  return (
    <section className="etd-sec">
      <div className="etd-sec-head">{t("set.sec.shortcuts")}</div>
      <div className="etd-set-note" id={REBIND_HELP_ID}>
        {t("set.shortcuts.desc")}
      </div>
      {empty ? (
        <div className="etd-set-empty">{t("set.shortcuts.empty")}</div>
      ) : (
        [...groups.entries()].map(([group, list]) => (
          <div className="etd-set-group" key={group}>
            <div className="etd-set-grouphead">{t(group)}</div>
            {/* 行内的说明句靠 `.etd-set-row` 的 flex-wrap 折到下一行，`div` 本身保持原生流 */}
            <div className="etd-rows">{rows(list)}</div>
          </div>
        ))
      )}
      {badCount > 0 ? <div className="etd-set-note etd-set-warn">{t("set.shortcuts.conflict", { n: badCount })}</div> : null}
      <div className="etd-set-note">{t("set.shortcuts.hint")}</div>
      {empty ? null : (
        <div className="etd-set-danger">
          <Set
            icon="rotate-ccw"
            label={t("set.shortcuts.resetAll")}
            note={t("set.shortcuts.resetAllDesc")}
            act={
              armedAll ? (
                <>
                  <button
                    type="button"
                    className="etd-set-confirm"
                    data-testid="sc-reset-all-confirm"
                    onClick={() => {
                      setArmedAll(false)
                      setCapturing(null)
                      onChange({ keys: resetAllBindings(keys) })
                    }}
                  >
                    {t("set.confirm")}
                  </button>
                  <button type="button" className="etd-set-cancel" data-testid="sc-reset-all-cancel" onClick={() => setArmedAll(false)}>
                    {t("set.cancel")}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="etd-set-dangerbtn"
                  disabled={reboundCount === 0}
                  data-testid="sc-reset-all"
                  onClick={() => {
                    setCapturing(null)
                    setArmedAll(true)
                  }}
                >
                  {t("set.shortcuts.resetAllBtn")}
                </button>
              )
            }
          />
        </div>
      )}
    </section>
  )
}
