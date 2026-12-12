import { useG11n } from "./g11n-context"
import { APP_VERSION } from "../lib/app-info"
// 与顶栏同一个文件：关于页的标记不该和窗口图标长得不一样。
import appIcon from "../../src-tauri/icons/icon.png"
import creatorAvatar from "../assets/creator-avatar.jpg"
import { VENDORS } from "../lib/ai/vendors"
import { BRANDS } from "../brands"
import { ARCHETYPES } from "../lib/web-tpl"
import { DEPENDENCIES, depsTitle } from "../lib/dependencies"
import { isTauri, openExternal, writeClipboard } from "../lib/platform"
import { useToast } from "./toast-context"

const CREATOR = "Vokuis"
const APP = "Easy to Design"

/**
 * 本轮新增内容的来源与致谢。
 *
 * 为什么单独成表而不是并进 `DEPENDENCIES`：那份是**运行依赖**（package.json 里的包），
 * 由 `dependencies.test.ts` 对着 package.json 锁死；这里的是**作品引用** ——
 * 有的引了代码（技能清单、复刻流程），有的是**没引依赖、只按它的视觉语言重写**
 * （paper-design/shaders）。三者混在一张表里会让「我到底装了什么」这个问题的答案失真。
 *
 *  每条都必须有 URL 且可点：只写名字等于没法核对。
 * `about.credit.*` 的文案在四语词典里，一句话说清「引了什么」。
 *
 * 站点类参考（Awwwards / Mobbin / Component Gallery 等设计网站）**不在此表** ——
 * 它们改成灵感库「参考」页签里的外链列表（见 `src/reference/sites.ts`）。
 * 三处清单各管一件事，别互相塞：
 *   · 这里 = **作品引用**（引了做法/代码的来源）
 *   · `lib/dependencies.ts` = **运行依赖**（package.json 里的包）
 *   · `reference/sites.ts` = **设计网站**（只能看、不能装也不能引的地方）
 */
const CREDITS: { id: string; name: string; url: string; license?: string }[] = [
  { id: "cloner", name: "AI Website Cloner", url: "https://github.com/JCodesMore/ai-website-cloner-template", license: "MIT" },
  { id: "jakub", name: "jakubkrehel/skills", url: "https://github.com/jakubkrehel/skills" },
  { id: "hallmark", name: "Nutlope/hallmark", url: "https://github.com/Nutlope/hallmark", license: "MIT" },
  { id: "open-design", name: "eefynet/open-design", url: "https://github.com/eefynet/open-design", license: "Apache-2.0" },
  { id: "shaders", name: "paper-design/shaders", url: "https://github.com/paper-design/shaders", license: "Apache-2.0" },
  { id: "llmapps", name: "awesome-llm-apps", url: "https://github.com/Shubhamsaboo/awesome-llm-apps" },
  { id: "opencode", name: "opencode", url: "https://github.com/anomalyco/opencode" },
]

export default function AboutPanel() {
  const toast = useToast()
  /**
   * 打开外链的**三层兜底**（task 2 的修复）。
   *
   * 改前只有一层 `openExternal`：opener 插件一旦不可用（权限被收、插件没装、
   * 某些 WebView2 版本对自定义协议的处理差异），`catch` 是空的 —— 用户看到的就是
   * 「点了没反应」。现在：opener → window.open → 复制链接并提示，
   * 三条都失败才报错，且每一步用户都知道下一步能干什么。
   */
  const openUrl = async (url: string) => {
    try {
      await openExternal(url)
      return
    } catch {
      /* 继续兜底 */
    }
    // 只有浏览器构建才退回 window.open —— Tauri 下它会在应用里再造一个窗口，
    // 用户以为跳出去了其实没有。Tauri 走到这里说明 opener 真的失败，直接给复制兜底。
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

  const { t, locale } = useG11n()
  // 能力清单必须与本轮实际做出来的东西一致（本轮新增：品牌网格 / 导出前体检 / 自检定位 / 产物概览）
  // 数量全部从数据里算，不写死 —— 写死过一次就失实过（厂商数从 27 变成 29 没人发现）
  const nums = { vendors: VENDORS.length, brands: BRANDS.length, styles: ARCHETYPES.length }
  const feats = [
    { k: "about.feat.lib", icon: "sparkles" },
    { k: "about.feat.icon", icon: "layout-grid" },
    { k: "about.feat.brand", icon: "palette", vars: { n: nums.brands } },
    { k: "about.feat.brandgrid", icon: "gallery-horizontal-end" },
    { k: "about.feat.ai", icon: "bot", vars: { n: nums.vendors } },
    { k: "about.feat.lint", icon: "shield-check" },
    { k: "about.feat.export", icon: "folder-code" },
    { k: "about.feat.tokens", icon: "contrast" },
    { k: "about.feat.preflight", icon: "scan-text" },
  ]
  return (
    <div className="etd-sheet">
      <section className="etd-sec">
        <div className="etd-sec-head">{t("about.title")}</div>
        <div className="etd-about">
          <div className="etd-about-hero">
            <span className="etd-about-mark">
              <img className="etd-logo-img" src={appIcon} alt="" />
            </span>
            <div className="etd-about-hero-txt">
              <b>{APP}</b>
              <span>{t("about.tagline")}</span>
            </div>
          </div>

          <p className="etd-about-desc">{t("about.intro")}</p>

          <div className="etd-about-feats">
            {feats.map((f) => (
              <div key={f.k} className="etd-about-feat">
                <span className="etd-about-feat-i" aria-hidden="true" />
                {t(f.k, f.vars)}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="etd-sec">
        <div className="etd-sec-head">{t("about.privacyTitle")}</div>
        <div className="etd-about etd-about-privacy">
          <p>{t("about.privacyIntro")}</p>
          <ul>
            <li>{t("about.privacy1")}</li>
            <li>{t("about.privacy2")}</li>
            <li>{t("about.privacy3")}</li>
            <li>{t("about.privacy4")}</li>
          </ul>
        </div>
      </section>

      <section className="etd-sec">
        <div className="etd-sec-head">{t("about.creatorTitle")}</div>
        <div className="etd-about">
          <div className="etd-about-author">
            {/* task 6：真实头像，正方形裁切（object-fit:cover）不拉伸变形 */}
            <img className="etd-about-avatar-img" src={creatorAvatar} alt={CREATOR} width={44} height={44} />
            <div>
              <b>{CREATOR}</b>
              <span>{t("about.role")}</span>
            </div>
          </div>
          <p className="etd-about-desc">{t("about.thanks")}</p>
          <div className="etd-about-meta">
            <span>{APP}</span>
            <span>v{APP_VERSION}</span>
            <span>{locale.toUpperCase()}</span>
          </div>

          {/* 外部组件清单：名单来自 `lib/dependencies.ts`，成员由 `dependencies.test.ts`
              对着 package.json 锁死，所以它不会悄悄过期。
              复用 `.etd-about-feat`（hairline 分隔 + hover 左移）而不是新造类名 ——
              AboutPanel 的样式归 `ui/shell.css`，本文件不许加 CSS。
              外链走 `openExternal`：webview 里 `window.open` 受安全上下文限制，
              Tauri 下必须走 opener 插件（不变量 6）。 */}
          <div className="etd-about-deps">
            <div className="etd-about-deps-h">{depsTitle(t, locale)}</div>
            {DEPENDENCIES.map((d) => {
              const open = () => {
                if (d.url) void openUrl(d.url)
              }
              const onKeyDown = (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  open()
                }
              }
              return (
                <div
                  key={d.id}
                  className="etd-about-feat"
                  role="button"
                  tabIndex={d.url ? 0 : -1}
                  aria-disabled={d.url ? undefined : true}
                  title={d.url ?? d.note}
                  onClick={d.url ? open : undefined}
                  onKeyDown={d.url ? onKeyDown : undefined}
                >
                  <span className="etd-about-feat-i" aria-hidden="true" />
                  <span
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      minWidth: 0,
                      flex: "1 1 auto",
                    }}
                  >
                    <b style={{ fontSize: "var(--fs-12)" }}>{d.id}</b>
                    <span style={{ fontSize: "var(--fs-11)", color: "var(--ink-4)" }}>{d.note}</span>
                  </span>
                  {d.url ? (
                    <span aria-hidden="true" style={{ color: "var(--ink-5)", flex: "0 0 auto" }}>
                      ↗
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </section>
      <section className="etd-sec">
        <div className="etd-sec-head">{t("about.creditsTitle")}</div>
        <div className="etd-about">
          <p className="etd-about-desc">{t("about.creditsIntro")}</p>
          {/* 复用 `.etd-about-deps` / `.etd-about-feat`：AboutPanel 的样式归 ui/shell.css，
              本文件不许加 CSS。整行可点，外链走 openExternal（不变量 6）。 */}
          <div className="etd-about-deps">
            {CREDITS.map((c) => (
              <div
                key={c.id}
                className="etd-about-feat"
                data-credit={c.id}
                role="button"
                tabIndex={0}
                title={c.url}
                onClick={() => void openUrl(c.url)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    void openUrl(c.url)
                  }
                }}
              >
                <span className="etd-about-feat-i" aria-hidden="true" />
                <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: "1 1 auto" }}>
                  <b style={{ fontSize: "var(--fs-12)" }}>
                    {c.name}
                    {c.license ? (
                      <span style={{ marginLeft: 6, fontSize: "var(--fs-10)", fontWeight: 400, color: "var(--ink-5)" }}>
                        {c.license}
                      </span>
                    ) : null}
                  </b>
                  <span style={{ fontSize: "var(--fs-11)", color: "var(--ink-4)" }}>{t("about.credit." + c.id)}</span>
                </span>
                <span aria-hidden="true" style={{ color: "var(--ink-5)", flex: "0 0 auto" }}>
                  ↗
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
