import * as Dialog from "@radix-ui/react-dialog"
import { useEffect, useState } from "react"
import { LUCIDE } from "../lucide/icons"
import { writeClipboard } from "../lib/platform"
import { useG11n } from "../components/g11n-context"
import { REGISTRY, type RegistryItem } from "@/lib/registry/raw"
import "./styles/detail.css"

/**
 * 灵感库条目的放大预览。
 *
 * ── Esc / 滚动锁 / 焦点陷阱：Radix 自带，一个都没重写 ──
 * 参考实现额外调了 `useEscapeKey` + `useLockBodyScroll`。ETD 里那是重复的：
 * `Dialog.Root` 默认 `modal`，内部已经处理 Esc（`onEscapeKeyDown`）、焦点陷阱、
 * 关闭后焦点归还触发元素，以及 body 滚动锁（react-remove-scroll）。
 * 再叠一层 window keydown 只会让同一次按键触发两次 `onClose`。
 *
 * ── 代码面板里是什么 ──
 * 真的源码：`import.meta.glob(..., { query: '?raw' })` 拿到 60 个内容文件的原文。
 * 参考实现走的是它自己 Vite 插件生成的 `virtual:atlas-sources` 虚拟模块，ETD 没有那个插件，
 * 而 `?raw` 是 Vite 自带的、同一份真相。
 *  **粒度是「这个 demo 所在的那个源文件」，不是单个 demo** —— 一个内容文件导出的是
 * 一整组 `EntryDraft`，注册表只记 `sourceKey`（文件路径），不记条目的行号。
 * 参考实现是同样的粒度，所以这里保持一致，并在面板里明说，不假装更细。
 * 懒加载：glob 不加 `eager`，切到「代码」页签才发那一个请求。
 */
const RAW = import.meta.glob<string>("./content/**/*.tsx", { query: "?raw", import: "default" })

/** `../../content/motion/x.tsx` 与 `./content/motion/x.tsx` 归一到同一个键。 */
function fileKeyOf(path: string): string {
  return path.replace(/^(\.\.\/|\.\/)+/, "")
}
const RAW_BY_FILE = new Map(Object.entries(RAW).map(([path, load]) => [fileKeyOf(path), load]))

const IcoExpand = LUCIDE["maximize"]
const IcoCollapse = LUCIDE["minimize"]
const IcoClose = LUCIDE["x"]
const IcoCopy = LUCIDE["copy"]
const IcoCheck = LUCIDE["check"]
const IcoPrev = LUCIDE["chevron-left"]
const IcoNext = LUCIDE["chevron-right"]

type Tab = "preview" | "code"

/**
 * Recipes define their own height and scroll; every other demo fills the stage, so the
 * stage needs a definite height for `h-full` to resolve. The expand toggle grows it with
 * the dialog.
 *
 * The stage is hovered for its whole life here, so demos keep running instead of
 * waiting for a pointer that will never arrive.
 */
export function InspirationDetail({
  item,
  locale,
  onClose,
}: {
  item: RegistryItem
  locale: "zh" | "en"
  onClose: () => void
}) {
  const { t } = useG11n()

  /**
   * Esc 只关这个浮层，**不许连带把整个灵感库也关掉**。
   *
   * 宿主 `Library.tsx` 在 `window` 上挂了 `keydown → close()`，而 Radix 的 Esc 处理是
   * `DismissableLayer` / `useEscapeKeydown` 挂在 **`document` 上、冒泡相位**的监听。
   * 冒泡顺序是 `document → window`，于是同一次 Esc 先把浮层关掉、再把库也关掉 ——
   * 用户按一次键回到主界面，两层浮层一起消失。
   *
   * 宿主不归本文件改，所以在这里补一个 `document` 上的**同相位**监听把它拦在 `window`
   * 之前。关键点：`stopPropagation()` 只断「继续往下一个节点传」，**不会**阻止同一节点
   * 上的其它监听器（那是 `stopImmediatePropagation` 才做的事）—— 所以 Radix 自己的关闭
   * 不受影响，而 `window` 上的库级监听再也收不到这次按键。
   *
   *  监听只在浮层打开期间存在（它挂在浮层的 effect 上）：浮层没开时 Esc 仍然照常关库。
   *  同相位（`document` + 冒泡）是必须的：`LibDetail` 那条用的是 `window` + **捕获**，
   *   捕获阶段比冒泡早，两者同时在时捕获那条会先掐断事件，冒泡这条根本收不到 —— 两条不能
   *   互相替换，各按自己宿主的注册点选。
   * 守具在 `preview.test.tsx` 的「Esc 不关宿主」：本文件自己的 `InspirationDetail.test.tsx`
   *   只断言「Esc 请求了关闭」—— 少了 `stopPropagation` 那一条**照样绿**，
   *   恒绿的断言等于没测，所以宿主是否被一起关掉必须在外面单独守。
   */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      //  这一句之前是 `void 0`（占位没写完）—— 于是「Esc 不关宿主」这条
      // 守卫恒红。`stopPropagation()` 只断传播、不断同节点上的 Radix 监听。
      if (e.key === "Escape") e.stopPropagation()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [])


  // 左右轨在浮层内部换条目。宿主只给了 `onClose`，所以「当前看哪一条」是本组件的状态。
  // 用渲染期校正而不是 useEffect：换宿主条目时不闪一帧旧内容。
  const [shown, setShown] = useState(item)
  const [seed, setSeed] = useState(item)
  if (seed !== item) {
    setSeed(item)
    setShown(item)
  }

  const [tab, setTab] = useState<Tab>("preview")
  const [nonce, setNonce] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  /** 按 sourceKey 存，而不是只存文本 —— 否则用左右轨换条目之后，
   * 代码面板还留着上一条的源码，复制按钮会把 A 的源码当成 B 的复制出去。 */
  const [loaded, setLoaded] = useState<{ key: string; text: string } | null>(null)
  const code = loaded && loaded.key === shown.sourceKey ? loaded.text : null

  const stageHeight =
    shown.section === "recipes"
      ? "min-h-[22rem]"
      : expanded
        ? "h-[min(70vh,46rem)]"
        : "h-[min(56vh,26rem)]"

  const index = REGISTRY.indexOf(shown)
  const prev = index > 0 ? REGISTRY[index - 1] : null
  const next = index >= 0 && index < REGISTRY.length - 1 ? REGISTRY[index + 1] : null

  /** 切到代码页签时才去取那一个文件的原文。 */
  const openCode = () => {
    setTab("code")
    if (code !== null) return
    const key = fileKeyOf(shown.sourceKey)
    const load = RAW_BY_FILE.get(key)
    if (!load) return
    void load().then(
      (text) => setLoaded({ key, text }),
      () => setLoaded({ key, text: "" }),
    )
  }

  const copy = async () => {
    if (code === null) return
    try {
      await writeClipboard(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="etd-ins-overlay" />
        <Dialog.Content
          className="etd-ins-dialog etd-insd-dialog"
          data-size={expanded ? "full" : "fit"}
          aria-describedby={undefined}
        >
          <header className="etd-ins-detail-head">
            <div className="min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-wide text-subtle">
                {shown.category}
              </div>
              <Dialog.Title className="mt-1 truncate font-display text-lg font-semibold text-fg">
                {locale === "zh" ? shown.name.zh : shown.name.en}
              </Dialog.Title>
              <p className="mt-1 line-clamp-2 text-sm text-muted">
                {locale === "zh" ? shown.description.zh : shown.description.en}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {shown.engines.map((e) => (
                  <span
                    key={e}
                    className="rounded-sm border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted"
                  >
                    {e}
                  </span>
                ))}
                {shown.tags.slice(0, 6).map((tag) => (
                  <span key={tag} className="font-mono text-[10px] text-subtle">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                className="etd-insd-icon"
                aria-expanded={expanded}
                aria-label={expanded ? t("insp.collapse") : t("insp.expand")}
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? <IcoCollapse size={14} /> : <IcoExpand size={14} />}
              </button>
              <Dialog.Close asChild>
                <button type="button" className="etd-insd-icon" aria-label={t("app.close")}>
                  <IcoClose size={14} />
                </button>
              </Dialog.Close>
            </div>
          </header>

          <div className="etd-insd-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              className="etd-insd-tab"
              aria-selected={tab === "preview"}
              onClick={() => setTab("preview")}
            >
              {t("ui.preview")}
            </button>
            <button
              type="button"
              role="tab"
              className="etd-insd-tab"
              aria-selected={tab === "code"}
              onClick={openCode}
            >
              {t("insp.code")}
            </button>

            <div className="etd-insd-tools">
              {tab === "preview" ? (
                <button
                  type="button"
                  className="etd-insd-btn"
                  onClick={() => setNonce((n) => n + 1)}
                >
                  {t("anims.replay")}
                </button>
              ) : null}
              <button
                type="button"
                className="etd-insd-btn"
                disabled={code === null}
                onClick={() => void copy()}
              >
                {copied ? <IcoCheck size={12} /> : <IcoCopy size={12} />}
                {copied ? t("app.copied") : t("ui.copyCode")}
              </button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-auto p-5">
            {tab === "preview" ? (
              <div
                className={`atlas-stage relative flex w-full items-center justify-center p-6 ${stageHeight}`}
                style={{ overflow: "hidden" }}
              >
                <div key={nonce} className="flex h-full w-full items-center justify-center">
                  <shown.demo />
                </div>
              </div>
            ) : (
              <>
                <p className="etd-insd-note">{t("insp.codeNote")}</p>
                <pre className="etd-insd-code atlas-code">
                  <code>{code ?? "…"}</code>
                </pre>
              </>
            )}
          </div>

          <button
            type="button"
            className="etd-insd-rail etd-insd-rail-prev"
            aria-label={t("library.prev")}
            disabled={!prev}
            onClick={() => prev && setShown(prev)}
          >
            <IcoPrev size={16} />
          </button>
          <button
            type="button"
            className="etd-insd-rail etd-insd-rail-next"
            aria-label={t("library.next")}
            disabled={!next}
            onClick={() => next && setShown(next)}
          >
            <IcoNext size={16} />
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}