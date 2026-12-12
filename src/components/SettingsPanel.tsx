/**
 * 设置面板 —— **宽模态**，不是左侧 dock 的 tab。
 *
 * 为什么从 dock 卡片改成模态（这是实测驱动的，不是审美偏好）：
 * 原本它是 dock 的一个 tab，卡片实际宽度只有 **188px**（左 dock 248 − rail 52 − 内边距）。
 * 在 188px 里，「界面语言」那一条有 5 个选项（跟随浏览器/中文/English/日本語/한국어），
 * 只能折成三四行；每条设置都是「标签 + 说明 + 3~5 个药丸」竖着堆，一屏放不下两条。
 * `.etd-modal-card` 是 `min(1080px, 100%)`，七区**双列瀑布**排布，每条设置一行放得下。
 *
 * 三条硬结构仍然成立：
 * 1. **不做折叠**：七区全部展开（双列换行来消化高度，不是折叠收纳）
 * 2. **只有一个滚动容器**：`.etd-modal-body`。卡内绝不再出现 `max-height` + `overflow:auto`
 *    （`scripts/check-css-ownership.mjs` 第 3 条守卫会拦）
 * 3. 分区靠 `data-set-sec` 锚点定位，「跳到已改动的分区」用 `scrollIntoView`
 *
 * 面板只做三件事：**读偏好 → 交给分区组件渲染 → 把 patch 写回去**。
 * 真正的运行时副作用（外壳深浅 / 动效 / 界面语言）在 `use-prefs-runtime.ts` 里落，
 * 偏好模型与持久化在 `lib/settings.ts` 里，本文件一行都不重写。
 */
import { useCallback, useMemo, useState } from "react"
import {
  AiSection,
  AppearanceSection,
  CanvasSection,
  DataSection,
  EditorSection,
  LocaleSection,
  ShortcutsSection,
} from "./settings/SettingsSections"
import { SETTINGS_SECTIONS, normalizeShape } from "./settings/settings-shared"
import type { DataAction, ShortcutLike } from "./settings/settings-shared"
import { SHORTCUTS, findConflicts } from "../lib/shortcuts"
import { clearLocalData, downloadTextFile, settingsFileName, shortcutGroupKey, shortcutLabelKey, storageStats } from "../lib/prefs"
import { invalidatePrefs } from "../lib/prefs-store"
import { DEFAULT_SETTINGS } from "../lib/settings"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { useToast } from "./toast-context"
import { clearOnboarded } from "../lib/onboarding"
import { reloadApp } from "../lib/platform"
import { usePrefsRuntime } from "./use-prefs-runtime"

const storageOrNull = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

/** `lib/shortcuts` 的 `Shortcut` → 分区组件要的 `ShortcutLike`（补 g11n 键，id 由 actionId 承担） */
const shortcutLikes: ShortcutLike[] = SHORTCUTS.map((s, i) => ({
  id: s.actionId,
  combo: s.keys,
  group: shortcutGroupKey(s.group),
  labelKey: shortcutLabelKey(s.actionId),
  order: i,
}))

export default function SettingsPanel({
  onOpenAi,
  onClose,
}: {
  onOpenAi?: () => void
  onClose: () => void
}) {
  const { doc, setM3 } = useStore()
  const { t } = useG11n()
  const toast = useToast()
  const { settings, update, replace, reset, reduced } = usePrefsRuntime()
  /**
   * 危险操作与导入的即时反馈。存在组件里而不是模块级 —— 这两个动作**本来就要用户
   * 明确点确认**，跨 tab 保留反而会让人以为上次的确认还生效。
   *
   * 存储整个拿不到时（隐私模式）`storageStats` 返回 `{entries:0}`，那一行会显示
   * 「0 条」—— 这是**诚实的**（本地确实读不到任何东西），比整行消失更好：
   * 用户能看见「这里本来有数据吗」有个答案。清完缓存后同样显示 0，
   * 让「清干净了」这件事当场可见。
   */
  const [stats, setStats] = useState(() => storageStats(storageOrNull()))
  const [busy, setBusy] = useState(false)

  /**
   * 画布深浅 / 组件圆角的**真相在 `Doc.m3`**（作品的一部分，会跟着工程文件走），
   * 偏好里那两个字段只是「入口」。所以显示时以 Doc 为准，写入时两边都写 ——
   * 只写偏好的话，切换工程文件后画布不会跟着变，界面就在说谎。
   */
  const shown = useMemo(
    () => ({ ...settings, canvasDark: !!doc.m3.dark, shape: normalizeShape(doc.m3.shape || settings.shape) }),
    [settings, doc.m3.dark, doc.m3.shape],
  )

  const patch = useCallback(
    (p: Parameters<typeof update>[0]) => {
      // 先落 Doc 侧（画布真的会变），再落偏好
      if (typeof p.canvasDark === "boolean" && p.canvasDark !== doc.m3.dark) setM3({ dark: p.canvasDark })
      if (typeof p.shape === "string") {
        const shape = normalizeShape(p.shape)
        if (shape !== doc.m3.shape) setM3({ shape })
      }
      update(p)
      setStats(storageStats(storageOrNull()))
    },
    [doc.m3.dark, doc.m3.shape, setM3, update],
  )

  const onDanger = useCallback(
    (a: DataAction) => {
      if (a === "cache") {
        const n = clearLocalData(storageOrNull())
        // 清缓存把偏好键本身也删了，内存里的那份已经是假的 → 丢掉它重新读
        invalidatePrefs()
        setStats({ entries: 0, bytes: 0 })
        toast.show(t("set.data.clearCacheBtn") + " · " + n, "ok")
        return
      }
      if (a === "reset") {
        reset()
        setStats(storageStats(storageOrNull()))
        toast.show(t("set.data.resetAll"), "ok")
      }
    },
    [reset, t, toast],
  )

  const onExport = useCallback(
    (json: string) => {
      if (downloadTextFile(settingsFileName(), json)) toast.show(t("app.saved"), "ok")
      else toast.show(t("app.failed"), "warn")
    },
    [t, toast],
  )

  const onImport = useCallback(
    (json: string) => {
      if (busy) return false
      setBusy(true)
      try {
        replace(JSON.parse(json) as unknown)
        setStats(storageStats(storageOrNull()))
        toast.show(t("app.saved"), "ok")
        return true
      } catch {
        toast.show(t("app.failed"), "warn")
        return false
      } finally {
        setBusy(false)
      }
    },
    [busy, replace, t, toast],
  )

  /** 冲突的 actionId 集合：给 `ShortcutsSection` 把撞键的行标红 */
  const conflicts = useMemo(() => {
    const set = new Set<string>()
    for (const c of findConflicts(settings.keys)) for (const id of c.actionIds) set.add(id)
    return set
  }, [settings.keys])

  /**
   * 只把**当前非默认值**的分区做成可点的药丸 —— 七区全展开，
   * 药丸条只承担「跳过去看一眼」，不承担切换显隐（不做折叠）。
   * 药丸用 dock 原生的 `.etd-pillrow`，不新增任何 CSS。
   */
  const dirty = useMemo(() => {
    const d = DEFAULT_SETTINGS
    return SETTINGS_SECTIONS.filter((s) => {
      if (s.id === "appearance") return settings.canvasDark !== d.canvasDark || settings.motion !== d.motion || settings.lang !== d.lang
      if (s.id === "editor") return settings.snap !== d.snap || settings.showGrid !== d.showGrid || settings.dragSlop !== d.dragSlop || settings.inlineEdit !== d.inlineEdit
      if (s.id === "canvas") return settings.showZoom !== d.showZoom || settings.canvasGrid !== d.canvasGrid || normalizeShape(settings.shape) !== d.shape
      if (s.id === "data") return false
      if (s.id === "ai") return settings.rememberKey !== d.rememberKey || !!settings.vendor || !!settings.model
      if (s.id === "locale") return settings.unit !== d.unit || settings.thousands !== d.thousands || settings.dateFormat !== d.dateFormat
      return Object.keys(settings.keys).length > 0
    }).map((s) => s.id)
  }, [settings])

  const jump = useCallback((id: string) => {
    const el = document.querySelector<HTMLElement>(`[data-set-sec="${id}"]`)
    el?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" })
  }, [reduced])

  /** 顶栏「恢复默认」：一次清掉所有改动。头部按钮改成禁用态而不是隐藏，位置稳定比省一个像素重要。 */
  const doResetAll = useCallback(() => {
    reset()
    toast.show(t("set.restored"))
  }, [reset, t, toast])

  return (
    <div className="etd-modal" onClick={onClose}>
      <div
        className="etd-modal-card etd-setmodal"
        data-prefs-panel="1"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t("set.title")}
      >
        <div className="etd-modal-head">
          <h3>{t("set.title")}</h3>
          <span className="etd-setmodal-sub">
            {dirty.length > 0 ? t("set.dirtyN", { n: dirty.length }) : t("set.clean")}
          </span>
          {/*  键必须写成 `set.data.resetAll*` 族里**真实存在**的那个。历史 bug：这里曾写成
              `set.resetAllBtn`，而 g11n 的回落链是「目标语言 → 中文 → key 本身」
              （`lib/g11n.ts:33`），四语都没有这个键，于是**界面上直接印出 `set.resetAllBtn`**。
              parity 测试只比词典之间、组件测试的桩 `t` 又直接回键名，没有任何守卫拦得住 ——
              现已补 `scripts/check-g11n-keys.mjs`。

              这里取 `set.data.resetAll`（"恢复默认设置"）而不是 `set.data.resetAllBtn`（"恢复默认"）：
              后者是**数据分区里那个按钮**的文案，两处同名会让「恢复默认」在一屏里出现两次，
              用户分不清按哪个（测试也会因 `getByRole(name:"恢复默认")` 命中多个而变红）。 */}
          <button className="etd-set-resetall" type="button" onClick={doResetAll} disabled={!dirty.length}>
            {t("set.data.resetAll")}
          </button>
          <button className="etd-close" onClick={onClose} aria-label={t("app.close")}>
            {t("app.close")}
          </button>
        </div>

        <div className="etd-modal-body etd-setmodal-body">
          {dirty.length > 0 && (
            <div className="etd-set-jump">
              <span className="etd-set-jump-l">{t("set.jumpTo")}</span>
              <div className="etd-pillrow">
                {SETTINGS_SECTIONS.filter((s) => dirty.includes(s.id)).map((s) => (
                  <button key={s.id} type="button" onClick={() => jump(s.id)}>
                    {t(s.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 两列瀑布。七个分区全部展开（不做折叠），靠宽度换行而不是靠折叠收纳 ——
              单列在 188px 的 dock 卡片里每一项都要折成三四行，现在有 1080px。 */}
          <div className="etd-set-cols">
            <div data-set-sec="appearance">
              <AppearanceSection value={shown} onChange={patch} t={t} />
            </div>
            <div data-set-sec="editor">
              <EditorSection value={shown} onChange={patch} t={t} />
            </div>
            <div data-set-sec="canvas">
              <CanvasSection value={shown} onChange={patch} t={t} />
            </div>
            <div data-set-sec="data">
              <DataSection
                value={settings}
                t={t}
                onChange={patch}
                onDanger={onDanger}
                stats={stats}
                onExport={onExport}
                onImport={onImport}
              />
            </div>
            <div data-set-sec="ai">
              <AiSection value={settings} onChange={patch} t={t} onOpenAi={onOpenAi} />
            </div>
            <div data-set-sec="locale">
              <LocaleSection value={shown} onChange={patch} t={t} />
            </div>
            <div data-set-sec="shortcuts" className="etd-set-wide">
              <ShortcutsSection value={settings} t={t} onChange={patch} shortcuts={shortcutLikes} conflicts={conflicts} />
            </div>
            {/* ── 教学模式入口 ──────────────────────────────────────────
                放在七区之后：它不属于任何一分区，是「配完之后想再看一遍」的东西。
                重放的做法是清掉标记 + 重载 —— `Boot` 只在挂载时读一次标记，
                不重载的话点了不会有任何变化（那正是「半个死按钮」）。 */}
            <div data-set-sec="tour" className="etd-set-wide">
              <button
                className="etd-set-monitorbtn"
                type="button"
                onClick={() => {
                  clearOnboarded()
                  toast.show(t("set.replayTourToast"), "ok", 1200)
                  void reloadApp()
                }}
                data-testid="settings-replay-tour"
              >
                {t("set.replayTour")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 监测页的页内形态：真窗口打不开时的兜底（浏览器构建 / Rust 还没注册
          `window_open`）。数据全部现取现渲染，打开的那一刻就是那一刻的状态。 */}
    </div>
  )
}
