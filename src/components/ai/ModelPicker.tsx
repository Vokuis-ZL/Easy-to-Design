/**
 * 模型切换器 —— 照 opencode 的那个「模型列表」做。
 *
 * ## 为什么不是一个 `<select>`
 *
 * `<select>` 只能表达「一列字符串」。opencode 里一个模型条目要同时说清三件事：
 * 它属于哪个厂商、它的 id、以及它有多大上下文 —— 而且**换模型往往等于换厂商**
 * （同一个 Key 只对一家有效）。一个扁平下拉既显示不了分组，也没法在选中时
 * 顺手把 `vendor / baseUrl / provider` 一起切过去，于是「换了模型但请求还发给上一家」
 * 这种错误只能靠用户自己发现。
 *
 * ## 数据从哪来
 *
 * `loadModelRegistry()`：models.dev（完整目录）× opencode 的 auth.json（凭据）
 * × opencode.json（覆盖）。已接入的厂商排在最前，没接入的仍然列出来 ——
 * 用户需要知道「这里还有别的」，而不是面对一个只有三行的列表。
 *
 * ## 位置
 *
 * 和 `SessionMenu` 一样 portal 到 body 再用 fixed：祖先链上有造出 fixed 包含块的
 * transform，光 fixed 不 portal 还是被裁在面板里。
 */
import { useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { LUCIDE } from "../../lucide/icons"
import type { Translator } from "./ConfigCard"
import type { AiSettings } from "../../lib/ai/orchestrator"
import type { RegistryProvider } from "../../lib/ai/registry"
import { loadModelRegistry } from "./opencode"

/** 一次最多渲染多少行：全目录有几千个模型，全挂上去会明显卡。 */
const MAX_ROWS = 120

export default function ModelPicker({
  settings,
  onPick,
  t,
}: {
  settings: AiSettings
  /** 选中后由宿主写回设置（vendor / provider / baseUrl / model 一起切） */
  onPick: (next: Partial<AiSettings>) => void
  t: Translator
}) {
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)
  const [q, setQ] = useState("")
  const [all, setAll] = useState<RegistryProvider[] | null>(null)
  const [loading, setLoading] = useState(false)

  const open = pos !== null

  /**
   * 打开时才去读目录（可能要走网络）；关掉不清缓存 —— 下次开是秒开。
   *
   *  读盘/请求**放在点击里**而不是 effect 里：effect 里 `then` 回来再 setState
   * 会被 `react-hooks/set-state-in-effect` 判为「用 state 缓存外部输入」，
   * 而这里本来就是事件驱动的（用户点了才读），写在事件里语义也更准。
   */
  const load = () => {
    if (all || loading) return
    setLoading(true)
    void loadModelRegistry()
      .then((list) => setAll(list))
      .catch(() => setAll([]))
      .finally(() => setLoading(false))
  }

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (open) {
      setPos(null)
      return
    }
    load()
    const r = e.currentTarget.getBoundingClientRect()
    // 浮层向上展开：输入区贴着面板底部，向下会出屏幕
    const width = Math.max(300, Math.min(380, window.innerWidth - 24))
    setPos({ left: Math.max(12, r.left), top: Math.max(12, r.top - 8), width })
  }

  /**
   * 只列**已接入**的厂商（auth !== none）+ 当前选中的那个。
   * task 7：全量目录对用户是噪音 —— 一百多个没 Key 的厂商摆在那里，
   * 选任何一个都会立刻失败。想接新厂商去配置卡里加。
   */
  const list = useMemo(
    () => (all || []).filter((p) => p.auth !== "none" || p.id === settings.vendor),
    [all, settings.vendor],
  )
  const rows = useMemo(() => {
    if (!list.length) return []
    const needle = q.trim().toLowerCase()
    const out: { p: RegistryProvider; models: RegistryProvider["models"] }[] = []
    for (const p of list) {
      const models = needle
        ? p.models.filter((m) => (m.id + " " + m.name + " " + p.name).toLowerCase().includes(needle))
        : p.models
      if (!models.length) continue
      out.push({ p, models })
    }
    return out
  }, [list, q])

  const total = rows.reduce((n, r) => n + r.models.length, 0)
  const Icon = LUCIDE["chevron-up"]
  const Search = LUCIDE["search"]

  return (
    <div className="etd-mp">
      <button
        type="button"
        className="etd-mp-btn"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={settings.model || t("ai2.chooseModel")}
        data-testid="ai2-model"
      >
        <span className="etd-mp-cur">{settings.model || t("ai2.chooseModel")}</span>
        {Icon ? <Icon size={12} /> : null}
      </button>

      {open &&
        pos &&
        createPortal(
          <>
          <div className="etd-mp-scrim" onClick={() => setPos(null)} aria-hidden="true" />
          <div
            className="etd-mp-pop"
            role="listbox"
            aria-label={t("ai2.chooseModel")}
            style={{ left: pos.left, top: pos.top, width: pos.width }}
            data-testid="ai2-model-pop"
          >
            <div className="etd-mp-search">
              {Search ? <Search size={13} /> : null}
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("ai2.modelSearch")}
                aria-label={t("ai2.modelSearch")}
              />
            </div>

            <div className="etd-mp-list">
              {loading && <div className="etd-mp-note">{t("ai2.modelLoading")}</div>}
              {!loading && !total && (
                <div className="etd-mp-note">
                  {all && all.length ? t("ai2.modelNoneConnected") : t("ai2.modelEmpty")}
                </div>
              )}
              {rows.map(({ p, models }) => (
                <div className="etd-mp-group" key={p.id}>
                  <div className="etd-mp-head">
                    <span>{p.name}</span>
                    {p.auth === "none" ? <i className="etd-mp-tag">{t("ai2.modelNoKey")}</i> : null}
                  </div>
                  {models.slice(0, MAX_ROWS).map((m) => {
                    const on = p.id === settings.vendor && m.id === settings.model
                    return (
                      <button
                        key={p.id + "/" + m.id}
                        type="button"
                        role="option"
                        aria-selected={on}
                        className={"etd-mp-item" + (on ? " on" : "")}
                        onClick={() => {
                          setPos(null)
                          onPick({
                            vendor: p.vendor?.id || p.id,
                            provider: p.kind,
                            baseUrl: p.base,
                            model: m.id,
                          })
                        }}
                        data-testid={"ai2-model-" + m.id}
                      >
                        <span className="etd-mp-id">{m.id}</span>
                        {m.context > 0 ? <span className="etd-mp-ctx">{Math.round(m.context / 1000)}k</span> : null}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          </>,
          document.body,
        )}
    </div>
  )
}
