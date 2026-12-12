import { useState } from "react"
import { PRESETS } from "../material"
import { BRANDS, BRAND_CATEGORIES, type Brand } from "../brands"
import { brandMarkOrFallback } from "../lib/brand-marks"
import { brandTplsOf } from "../lib/tpl-preview"
import { BRAND_GRID, brandGridRows, resetBrandGrid, setBrandGridQuery, setBrandGridCat } from "../lib/brand-grid"
import { useStore } from "../store/context"
import { useG11n } from "./g11n-context"
import { LUCIDE } from "../lucide/icons"
import { FontSelect } from "./FontSelect"

/** 四套视觉皮肤，顺序即 `types.ts` 的 ThemeKey */
const SKINS = ["glass", "clay", "mui", "wild"] as const
/** 皮肤图标：液态 / 浮雕 / 层叠 / 狂野 —— 从仓库的 Lucide 子集里取，不硬写 SVG */
const SKIN_ICON: Record<(typeof SKINS)[number], string> = {
  glass: "droplet",
  clay: "circle-dashed",
  mui: "square-stack",
  wild: "sparkles",
}

/**
 * 品牌卡分批渲染：全量缩略卡一次全铺会让左侧 dock 卡顿。
 * 注意**不能**用 `VirtualGrid` —— 它自带 `overflow:auto` 滚动容器，
 * 而 dock 的铁律是「`.etd-sheet` 是唯一滚动容器，卡内禁止再嵌套滚动」。
 * 所以这里走「先渲染一页 + 加载更多」，滚动仍由 `.etd-sheet` 承担。
 */
const BRAND_PAGE = 18

export default function ThemePanel() {
  const { doc, setM3, setTheme, applyBrand, applyBrandTemplate } = useStore()
  const { t } = useG11n()
  const m = doc.m3
  /** `m3.brand` 只存 primary/bg/ink/radius/font（BrandTheme），没有 id，所以按主色认领 */
  const active = m.brand ? BRANDS.find((b) => b.primary === m.brand!.primary && b.bg === m.brand!.bg) || null : null

  /**
   * 搜索词 / 分类：模块级 `BRAND_GRID` 是「跨 tab 不丢」的真相，本地 state 只是为了触发重渲染
   * （模块级变量不是响应式的，直接读它打字不会刷新网格 —— 那是本轮实测踩到的坑）。
   * 两者必须同步写，`useState` 的初值取模块级，于是重挂载天然回到上次的位置。
   */
  const [q, setQ] = useState(BRAND_GRID.q)
  const [cat, setCat] = useState(BRAND_GRID.cat)
  const [shown, setShown] = useState(BRAND_PAGE)
  const onQuery = (v: string) => {
    setBrandGridQuery(v)
    setShown(BRAND_PAGE)
    setQ(v)
  }
  const onCat = (v: string) => {
    setBrandGridCat(v)
    setShown(BRAND_PAGE)
    setCat(v)
  }

  const rows = brandGridRows(BRANDS, q, cat, (b) => brandTplsOf(b.id))

  const pick = (b: Brand) => applyBrand({ primary: b.primary, bg: b.bg, ink: b.ink, radius: b.radius, font: b.font })

  return (
    <div className="etd-sheet">
      <div className="etd-sec">
        <div className="etd-sec-head">{t("theme.skins")}</div>
        <div className="etd-rows">
          {SKINS.map((k) => {
            const Icon = LUCIDE[SKIN_ICON[k]]
            return (
              <div
                key={k}
                className={"etd-row-item" + (doc.theme === k ? " on" : "")}
                role="radio"
                tabIndex={0}
                aria-checked={doc.theme === k}
                onClick={() => setTheme(k)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    setTheme(k)
                  }
                }}
              >
                <span className="etd-row-ico">{Icon ? <Icon size={13} /> : null}</span>
                <span className="etd-row-label">{t("skin." + k)}</span>
                <span className="etd-row-sub">{t("skin." + k + "Desc")}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="etd-sec">
        <div className="etd-sec-head">{t("theme.preset")}</div>
        <div className="etd-swatches">
          {PRESETS.map((p) => (
            <div key={p.key} title={p.label} className={"etd-sw" + (m.preset === p.key && !m.brand ? " on" : "")} style={{ background: p.p.primary }} onClick={() => setM3({ preset: p.key, brand: null })} />
          ))}
          {m.brand && <div className={"etd-sw on"} style={{ background: m.brand.primary }} title={t("theme.brand")} />}
        </div>
        {m.brand && (
          <div className="etd-rows">
            <div className="etd-row-item">
              <span className="etd-row-label">{t("theme.brand")}</span>
              <button className="etd-row-act" onClick={() => setM3({ brand: null })}>{t("theme.resetBrand")}</button>
            </div>
          </div>
        )}
      </div>

      {/* 品牌：搜索 + 分类筛选 + 虚拟网格（品牌本身只影响画布，不动编辑器外壳） */}
      <div className="etd-sec">
        <div className="etd-sec-head" data-brand-total={BRANDS.length}>
          {t("theme.brandGrid", { n: BRANDS.length })}
        </div>

        <div className="etd-brand-cmp" style={{ margin: "0 12px 10px", padding: "8px 10px", borderRadius: 10, background: "var(--surf-2)", border: "1px solid var(--line-2)" }}>
          <div className="etd-brand-cmp-side" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}>
            <span style={{ fontWeight: 700, opacity: 0.7 }}>{t("theme.brandCurrent")}</span>
            <div className="etd-brand-dots" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              {(active
                ? [
                    { c: active.primary },
                    { c: active.ink },
                    { c: active.bg, border: "1px solid rgba(0,0,0,.18)" },
                  ]
                : [
                    { c: "#0B57D0" },
                    { c: "#101828" },
                    { c: "#FFFFFF", border: "1px solid rgba(0,0,0,.18)" },
                  ]
              ).map((d, i) => (
                <i key={i} style={{ background: d.c, ...(d.border ? { border: d.border } : null), width: 12, height: 12, borderRadius: 999, display: "block", flex: "0 0 auto" }} />
              ))}
              <b>{active ? active.name : t("theme.brandNone")}</b>
            </div>
          </div>
          <p className="etd-brand-scope" style={{ margin: "6px 0 0", fontSize: "var(--fs-11)", lineHeight: 1.45, opacity: 0.68 }}>{t("theme.brandScope")}</p>
        </div>

        <div className="etd-brand-tools" style={{ padding: "0 12px", display: "flex", flexDirection: "column", gap: 6 }}>
          <input
            value={q}
            data-brand-search="1"
            placeholder={t("theme.brandSearch", { n: BRANDS.length })}
            onChange={(e) => onQuery(e.target.value)}
            aria-label={t("theme.brandSearch", { n: BRANDS.length })}
            style={{ width: "100%" }}
          />
          <div className="etd-brand-cats" style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            <button className={"etd-chip" + (cat === "__all" ? " on" : "")} onClick={() => onCat("__all")}>
              {t("ui.filterAll")} {BRANDS.length}
            </button>
            {BRAND_CATEGORIES.map((c) => (
              <button key={c.id} className={"etd-chip" + (cat === c.id ? " on" : "")} onClick={() => onCat(c.id)}>
                {t("brandCat." + c.id)}
              </button>
            ))}
          </div>
        </div>

        {!rows.length && <div className="etd-row-item">{t("ui.empty")}</div>}
        {rows.length > 0 && (
          <div
            className="etd-brand-grid"
            role="list"
            aria-label={t("theme.brandGrid", { n: BRANDS.length })}
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(148px,1fr))", gap: 8, padding: "0 12px" }}
          >
            {rows.slice(0, shown).map((b) => (
              <div
                  key={b.id}
                  role="listitem"
                  className={"etd-brand-card" + (active && active.id === b.id ? " on" : "")}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "stretch",
                    gap: 4,
                    padding: 8,
                    borderRadius: 10,
                    border: "1px solid " + (active && active.id === b.id ? "var(--accent)" : "var(--line-2)"),
                    background: active && active.id === b.id ? "var(--accent-soft)" : "var(--surf-2)",
                  }}
                >
                <button
                  className="etd-brand-card-main"
                  title={b.name + " · " + b.desc}
                  aria-label={b.name}
                  onClick={() => pick(b)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    border: "none",
                    background: "transparent",
                    padding: 0,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span
                    className="etd-brand-mark"
                    style={{ background: b.primary, color: b.ink, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 8, flex: "0 0 auto" }}
                  >
                    <svg viewBox="0 0 24 24" width={18} height={18} fill="currentColor" aria-hidden="true">
                      <path d={brandMarkOrFallback(b.id, b.name).d} />
                    </svg>
                  </span>
                  <b style={{ fontSize: "var(--fs-12)", flex: "1 1 auto", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</b>
                  <span className="etd-brand-dots" style={{ display: "inline-flex", gap: 3, flex: "0 0 auto" }}>
                    <i style={{ background: b.primary, width: 9, height: 9, borderRadius: 999, display: "block" }} />
                    <i style={{ background: b.ink, width: 9, height: 9, borderRadius: 999, display: "block" }} />
                    <i style={{ background: b.bg, border: "1px solid rgba(0,0,0,.18)", width: 9, height: 9, borderRadius: 999, display: "block" }} />
                  </span>
                </button>
                <span className="etd-brand-cat" style={{ fontSize: 10, opacity: 0.6, paddingLeft: 33 }}>{t("brandCat." + b.category)}</span>
                {brandTplsOf(b.id).map((bt) => (
                  <button
                    key={bt.id}
                    className="etd-brand-tpl"
                    title={bt.name + " · " + bt.desc}
                    onClick={() =>
                      applyBrandTemplate({ brandId: bt.brandId, name: bt.name, w: bt.w, h: bt.h, bg: bt.bg, items: bt.items })
                    }
                    style={{
                      fontSize: "var(--fs-11)",
                      fontWeight: 700,
                      padding: "3px 0",
                      border: "none",
                      borderTop: "1px solid var(--line-2)",
                      background: "transparent",
                      color: "var(--accent)",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    {t("brand.applyTpl")}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
        {shown < rows.length && (
          <button className="etd-brand-more" style={{ margin: "8px 12px 0", fontSize: "var(--fs-12)", fontWeight: 700 }} onClick={() => setShown(shown + BRAND_PAGE)}>
            {t("ui.loadMore")} · {t("ui.results", { n: rows.length })}
          </button>
        )}
        <button className="etd-brand-reset" style={{ margin: "4px 12px 12px", fontSize: 11, opacity: 0.65 }} onClick={() => { resetBrandGrid(); setShown(BRAND_PAGE); setQ(""); setCat("__all") }}>
          {t("theme.brandResetFilters")}
        </button>
      </div>

      <div className="etd-sec">
        <div className="etd-sec-head">{t("theme.title")}</div>
        <div className="etd-rows">
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.dark")}</label>
            <select value={m.dark ? "1" : "0"} onChange={(e) => setM3({ dark: e.target.value === "1" })}>
              <option value="0">{t("theme.light")}</option>
              <option value="1">{t("theme.dark")}</option>
            </select>
          </div>
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.contrast")}</label>
            <select value={m.contrast} onChange={(e) => setM3({ contrast: e.target.value })}>
              <option value="standard">{t("theme.contrastStandard")}</option>
              <option value="medium">{t("theme.contrastMedium")}</option>
              <option value="high">{t("theme.contrastHigh")}</option>
            </select>
          </div>
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.shape")}</label>
            <select value={m.shape} onChange={(e) => setM3({ shape: e.target.value })}>
              <option value="square">{t("theme.shapeSquare")}</option>
              <option value="rounded">{t("theme.shapeRounded")}</option>
              <option value="full">{t("theme.shapeFull")}</option>
            </select>
          </div>
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.font")}</label>
            <FontSelect
              value={m.font}
              onChange={(font) => setM3({ font })}
              label={t("theme.font")}
            />
          </div>
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.emphasized")}</label>
            <select value={m.emphasized ? "1" : "0"} onChange={(e) => setM3({ emphasized: e.target.value === "1" })}>
              <option value="0">{t("theme.normal")}</option>
              <option value="1">{t("theme.emphasized")}</option>
            </select>
          </div>
          <div className="etd-row-item">
            <label className="etd-row-label">{t("theme.motion")}</label>
            <select value={m.motion} onChange={(e) => setM3({ motion: e.target.value })}>
              <option value="standard">{t("theme.motionStandard")}</option>
              <option value="expressive">{t("theme.motionExpressive")}</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}