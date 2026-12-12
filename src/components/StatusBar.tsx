import { useMemo } from "react"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { DEVICES } from "../data"
import { lintDoc, lintScore, summarize } from "../lib/lint"
import { docToLint } from "../lib/lint-doc"

/**
 * 底部状态栏。
 *
 * 为什么加它（不是为了「像 Figma」，而是有三个具体理由）：
 *
 * 1. **窗口底部原本是一块死区。** `.etd-app` 是顶栏 + `.etd-main` 两段，
 *    画布区之外只剩 `--ui-bg`，视线落下去无处安放。状态栏把这一条收成
 *    有信息的窄带，同时给画布一个下边界 —— 缺了下边界时画布像「浮在空中」。
 * 2. **数字需要常驻。** 项目早就为编辑器接入 Inter 可变字重 + `tabular-nums`
 *    （理由写在 `styles.css` 顶部：系统字体的数字跳动 2–3px，一屏二十个
 *    x/y/w/h 时整列都在抖）。但这些数字只出现在检查器里，切走就没了 ——
 *    常驻一行等宽数字，正好是当初那个决定的兑现处。
 * 3. **规范评分是最省事的正反馈。** `lintScore` 已经在 `lib/lint.ts` 里，
 *    在这里露一眼，用户每次改动都能看到「分在涨还是在跌」。
 *    新手最缺的就是这种即时反馈。
 *
 * 定位纪律（AGENTS.md 的样式归属表）：这一族类名只归 `src/ui/shell.css`，
 * 组件里**不许**出现 `<style>` 块 —— 组件内联样式会同时绕过
 * `check-css-ownership.mjs` 与 `check-css-vars.mjs` 两个守卫。
 */

/** 选中项的度量读数；多选只报个数（逐个列出来没有意义） */
function selectionText(
  t: (k: string, v?: Record<string, string | number>) => string,
  one: { x: number; y: number; w: number; h: number } | null,
  multiCount: number,
): string {
  if (multiCount > 1) return t("status.selectedN", { n: multiCount })
  if (!one) return t("status.none")
  // 页局部坐标：检查器与画布读的都是同一套 x/y，这里不引入世界坐标
  return `${one.w}×${one.h}  ${one.x},${one.y}`
}

export default function StatusBar() {
  const { doc, view, active, multi, saveErr, setView } = useStore()
  const { t } = useG11n()

  /** 与 `LintPanel` 走同一条链路（docToLint → lintDoc → summarize → lintScore），
   *  两处各算一遍评分迟早会在某个规则上分叉，所以这里复用而不是重写。 */
  const score = useMemo(() => Math.round(lintScore(summarize(lintDoc(docToLint(doc))))), [doc])

  const sel = doc.selected ? active.comps.find((c) => c.id === doc.selected) ?? null : null
  const device = DEVICES.find((d) => d.id === doc.device)
  /**
   * 屏幕尺寸与设备标准尺寸**相同时不重复报**。
   *
   * 改前这一行是 `首页 412×892 | 手机 412×892` —— 同一组数字印两遍，
   * 而设备 label（`device.p412`）本身就自带尺寸，信息量为零。
   * 但**不能直接删掉「设备」段**：用户拉长过页高之后（`Page.h` 可拉伸），
   * 两串数字就真的不一样了，那时它们是「当前页有多高」与「这台设备标准多高」
   * 两个独立事实，必须都在。所以判据是「两者是否相等」，不是「设备段有没有用」。
   */
  const sameAsDevice = !!device && device.w === active.w && device.h === active.h

  return (
    <div className="etd-status" role="status" aria-live="off">
      {/* 缩放做成可点的：点一下回 100%。专业工具里「当前缩放」几乎总是可复位，
          而把它做成纯文本会让人以为不可点。 */}
      <button
        className="etd-status-btn"
        onClick={() => setView({ z: 1 })}
        title={t("status.reset")}
      >
        {Math.round(view.z * 100)}%
      </button>

      <span className="etd-status-sep" aria-hidden="true" />

      <span className="etd-status-item" title={t("status.page")}>
        <span className="etd-status-val">{active.name}</span>
        {!sameAsDevice && <>{active.w}×{active.h}</>}
      </span>

      {device && (
        <>
          <span className="etd-status-sep" aria-hidden="true" />
          <span className="etd-status-item" title={t("status.device")}>
            {t(device.labelKey)}
          </span>
        </>
      )}

      <span className="etd-status-sep" aria-hidden="true" />

      <span className="etd-status-item" title={t("status.selection")}>
        <span className="etd-status-val">{selectionText(t, sel, multi.length)}</span>
      </span>

      <span className="etd-status-grow" />

      <span className="etd-status-item" title={t("status.lint")}>
        {t("status.lint")}
        <span className="etd-status-val">{score}</span>
      </span>

      <span className="etd-status-sep" aria-hidden="true" />

      {/* 保存态只有三态。写「已保存」而不是「无改动」，是因为后者在用户
          刚打开工程时也是成立的，读起来像什么都没发生。 */}
      <span className="etd-status-item">
        {saveErr ? (
          <span className="etd-status-val">{t("app.saveFailed")}</span>
        ) : (
          t("status.saved")
        )}
      </span>
    </div>
  )
}