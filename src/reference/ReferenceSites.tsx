/**
 * 参考网站面板 —— 灵感库「参考」页签的内容。
 *
 * 一个**列表**：分组标题 + 每行「名称 / 一句话说明 / ↗」。点任意一行用**系统默认浏览器**
 * 打开外链；不做缩略图、不做卡片、不落画布 —— 这里要的是「看一眼、跳过去」，
 * 而不是又一层需要维护的素材副本（那些站点的本体是视频 / 付费内容 / 整站作品，
 * 复刻既失真也越界，所以全部改成外链）。
 *
 * 打开外链的三层兜底与关于页一致：opener 插件 → （仅浏览器构建）window.open →
 * 复制链接并提示。Tauri 下**不**退回 window.open —— 那会在应用里再造一个 webview
 * 窗口，用户以为跳出去了其实没有。
 */
import { useMemo, useState } from "react"
import { useG11n } from "../components/g11n-context"
import { useToast } from "../components/toast-context"
import { isTauri, openExternal, writeClipboard } from "../lib/platform"
import { REF_SITES, SITE_GROUPS, searchSites, sitesByGroup, type RefSite } from "./sites"

export default function ReferenceSites() {
  const { t, locale } = useG11n()
  const toast = useToast()
  const [q, setQ] = useState("")

  // 四语齐全，直接按当前 locale 取（`sites.ts` 的 `SiteDesc` 是 Record<Locale, string>，
  // 漏翻任何一个语种都编译不过 —— 靠英文回落会让日韩用户读到一段英文说明）。
  const lang = locale
  const filtered = useMemo(() => searchSites(REF_SITES, q), [q])

  const open = async (url: string) => {
    try {
      await openExternal(url)
      return
    } catch {
      /* 继续兜底 */
    }
    if (!isTauri()) {
      try {
        const w = window.open(url, "_blank", "noopener,noreferrer")
        if (w) return
      } catch {
        /* 继续兜底 */
      }
    }
    try {
      await writeClipboard(url)
      toast.show(t("ref.copied"), "info", 1800)
    } catch {
      toast.show(t("ref.openFailed"), "error", 2000)
    }
  }

  const row = (site: RefSite) => (
    <button
      key={site.id}
      type="button"
      className="etd-refsite-row"
      data-site={site.id}
      title={site.url}
      onClick={() => void open(site.url)}
    >
      <span className="etd-refsite-txt">
        <b className="etd-refsite-name">{site.name}</b>
        <span className="etd-refsite-desc">{site.desc[lang]}</span>
      </span>
      <span className="etd-refsite-go" aria-hidden="true">
        ↗
      </span>
    </button>
  )

  return (
    <div className="etd-refsite">
      <div className="etd-refsite-bar">
        <input
          className="etd-refsite-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("ref.search")}
          aria-label={t("ref.search")}
        />
        <span className="etd-refsite-count">{filtered.length}</span>
      </div>

      <div className="etd-refsite-hint">{t("ref.hint")}</div>

      {filtered.length === 0 ? (
        <div className="etd-refsite-empty">{t("ui.empty")}</div>
      ) : (
        <div className="etd-refsite-groups">
          {SITE_GROUPS.map((g) => {
            // 搜索时只保留有命中的组，避免一堆空标题
            const rows = sitesByGroup(g.id).filter((s) => filtered.includes(s))
            if (!rows.length) return null
            return (
              <section key={g.id} className="etd-refsite-group" data-group={g.id}>
                <h4 className="etd-refsite-gh">{g.label[lang]}</h4>
                <div className="etd-refsite-list">{rows.map(row)}</div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
