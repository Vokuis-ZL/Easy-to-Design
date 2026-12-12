import { useMemo, useState } from "react"
import { REGISTRY, countsBySection } from "@/lib/registry/raw"
import { CATEGORIES, SECTIONS, type Section } from "@/lib/registry/types"
import { searchRegistry } from "@/lib/search"
import { TooltipProvider } from "@/components/ui/overlays"
import { EntryCard } from "./EntryCard"
import { InspirationDetail } from "./InspirationDetail"
import type { RegistryItem } from "@/lib/registry/raw"
import { writeClipboard } from "../lib/platform"
import { useToast } from "../components/toast-context"
import { useG11n } from "../components/g11n-context"
import { requestLibRefusal } from "../lib/libref"
import { setAiOpen } from "../lib/aipanel"
import "@/styles/tailwind.css"

/**
 * The inspiration library panel: the motion / component / recipe entries.
 *
 * ── Why this file is reached only through a dynamic import ──
 * `lib/registry/raw.ts` globs every content module with `eager: true`, and this file
 * imports the Tailwind entry. Both are large and neither is needed until the user opens
 * the library. `Library.tsx` therefore loads this module with `React.lazy`, which keeps
 * the registry, the demos and the Tailwind stylesheet **out of the first paint** — the
 * requirement that the library must not load together with the app.
 *
 * ── The two visual systems in one panel, on purpose ──
 *  · **Cards** speak the reference library's language: near-black stage, 6px radius,
 *    12px gaps, no shadow, monospace metadata. This is where the demos live, and the
 *    demos need a quiet, dark, low-chroma frame to be judged on.
 *  · **The chrome around them** (tab strip, search, filters) keeps ETD's own voice:
 *    neutral off-white surfaces, near-black accent, 1px hairlines, 20px+ radii.
 *    Mixing the card language into the chrome would make the panel stop reading as part
 *    of ETD; mixing ETD's chrome into the cards would make them look like settings panels.
 *
 * `.etd-ins` is the scope root: it carries the Tailwind `@layer base` overrides and the
 * motion-pause switch, so nothing here can reach the rest of the app.
 */

const SECTION_TABS: { id: Section; labelZh: string; labelEn: string }[] = SECTIONS.map((s) => ({
  id: s.id,
  labelZh: s.label.zh,
  labelEn: s.label.en,
}))

export interface InspirationLibraryProps {
  locale: "zh" | "en"
  /** Forwarded to every card. Omitted in the detail-only contexts (no canvas to drop onto). */
  onDragDemo?: (e: React.PointerEvent, demo: HTMLElement | null, name: string) => void
}

export function InspirationLibrary({ locale, onDragDemo }: InspirationLibraryProps) {
  const [section, setSection] = useState<Section>("motion")
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [engine, setEngine] = useState("all")
  const [active, setActive] = useState<RegistryItem | null>(null)
  const toast = useToast()
  const { t } = useG11n()

  /**
   * 卡片上的「复制名称」「引用」两个动作。逻辑只有这一份，`EntryCard` 只留出口。
   *
   *  复制走 `platform.writeClipboard` 而不是 `navigator.clipboard`：webview 没有安全
   * 上下文，直接用 navigator 会静默失败（AGENTS 不变量 6）。
   *
   *  反馈失败也要说一句：静默失败正是这个按钮以前「点了什么都不发生」的原因。
   */
  const copyName = async (name: string) => {
    try {
      await writeClipboard(name)
      toast.show(t("library.copied", { name }), "ok", 1400)
    } catch {
      toast.show(t("app.failed"), "error", 1600)
    }
  }

  const refName = (name: string) => {
    requestLibRefusal(name)
    // 面板开着没开都由这里拍板 —— 订阅只在 AI 面板挂载时存在，面板关着时
    // 光靠订阅就「点了没反应」。
    setAiOpen(true)
    toast.show("@" + name, "info", 1200)
  }

  const counts = useMemo(() => countsBySection(), [])

  const results = useMemo(() => {
    const pool = REGISTRY.filter((item) => item.section === section)
    // `searchRegistry` returns `{ item, score }` pairs, already sorted best-first.
    return searchRegistry(query, { section, category, engine, tag: "all" }, pool).map((r) => r.item)
  }, [query, section, category, engine])

  const categories = useMemo(
    () => CATEGORIES.filter((c) => c.section === section),
    [section],
  )

  const engines = useMemo(() => {
    const set = new Set<string>()
    for (const item of REGISTRY) if (item.section === section) item.engines.forEach((e) => set.add(e))
    return [...set].sort()
  }, [section])

  return (
    //  `TooltipProvider` **必须**在这里，且必须包住整棵树。
    //
    // fengkuang 把它放在**它的** `main.tsx` 根上。ETD 没有那个根 —— 灵感库是一个懒加载
    // 面板，被塞进 ETD 自己的 `<Library>` 里，于是 provider 跟着丢了。后果不是某个
    // demo 少个 tooltip：18 个内容文件直接用 `<Tooltip>` 而不自带 provider
    // （chart-core / data-view-core / workspace-core / app-shell-core …），
    // Radix 在**渲染期**抛 `` `Tooltip` must be used within `TooltipProvider` ``，
    // 整个 section 崩到最近的 error boundary —— UI 组件页签 204 条全没了，列表是空的。
    //
    // 这类「宿主应用必须提供的上下文」不会有编译错误，也不会有任何提示，
    // 只有一个安静的条件：懒加载面板换了个宿主。所以 provider 归宿主提供，
    // 不去改那 18 个第三方文件。
    <TooltipProvider delayDuration={200} skipDelayDuration={320}>
    <div className="etd-ins etd-ins-root" data-mode="dark">
      {/* ── Chrome: ETD's own visual language ── */}
      <div className="etd-ins-tabs" role="tablist" aria-label="inspiration sections">
        {SECTION_TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={section === tab.id}
            className="etd-ins-tab"
            data-on={section === tab.id}
            onClick={() => {
              setSection(tab.id)
              setCategory("all")
              setEngine("all")
            }}
          >
            <span>{locale === "zh" ? tab.labelZh : tab.labelEn}</span>
            <span className="etd-ins-tab-n">{counts[tab.id]}</span>
          </button>
        ))}
      </div>

      <div className="etd-ins-filters">
        <input
          className="etd-ins-search"
          type="search"
          value={query}
          placeholder={locale === "zh" ? "搜索动效 / 组件 / 版式" : "Search motion, components, recipes"}
          aria-label={locale === "zh" ? "搜索灵感库" : "Search library"}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="etd-ins-select"
          value={category}
          aria-label={locale === "zh" ? "分类" : "Category"}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">{locale === "zh" ? "全部分类" : "All categories"}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {locale === "zh" ? c.label.zh : c.label.en}
            </option>
          ))}
        </select>
        <select
          className="etd-ins-select"
          value={engine}
          aria-label={locale === "zh" ? "引擎" : "Engine"}
          onChange={(e) => setEngine(e.target.value)}
        >
          <option value="all">{locale === "zh" ? "全部引擎" : "All engines"}</option>
          {engines.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <span className="etd-ins-count">
          {results.length} / {REGISTRY.length}
        </span>
      </div>

      {/* ── Cards: the reference library's language ── */}
      {results.length === 0 ? (
        <div className="etd-ins-empty">
          {locale === "zh" ? "没有匹配的内容" : "Nothing matches those filters"}
        </div>
      ) : (
        <div className="etd-ins-grid">
          {results.map((item) => (
            <EntryCard
              key={item.id}
              item={item}
              locale={locale}
              onOpen={setActive}
              onDragDemo={onDragDemo}
              onCopyName={(n) => void copyName(n)}
              onRef={refName}
            />
          ))}
        </div>
      )}

      {active ? (
        <InspirationDetail item={active} locale={locale} onClose={() => setActive(null)} />
      ) : null}
    </div>
    </TooltipProvider>
  )
}