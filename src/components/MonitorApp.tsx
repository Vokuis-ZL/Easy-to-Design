/**
 * 监测页的**独立窗口**根组件（`?panel=monitor`）。
 *
 * Rust `window_open` 开的那个窗口加载的是同一个 `index.html`，只是带
 * `?panel=monitor`。`main.tsx` 见到这个参数就渲染本组件，而不是整个编辑器 ——
 * 监测窗口里不该出现画布、工具栏、标签页。
 *
 * ##  它和主窗口是两个 webview，也就是两个 JS 堆
 *
 * 这一点决定了本组件的全部写法：
 * - `latestInjectedPrompt()` 在这里**永远返回 null**（那是主窗口堆里的缓冲）。
 *   所以 AI 往返必须靠 `emit`/`listen` 跨窗口拿，见 `lib/ai/inject-log.ts`。
 * - `getAiLive()` 同理只看得到本窗口的 AI 状态，恒为 idle。
 *   「AI 请求」那一区因此**不以它为准**，以最近一次往返为准 —— 那才是事实。
 * - localStorage 同理不可靠（各窗口一份），所以关掉重开监测页是「上次看到什么」
 *   而不是「现在主窗口在干什么」。这是有意的：监测页是**当前**快照，不是日志回放。
 *
 * 为什么不去开一个 `monitor.html`：`vite.config.ts` 要再加一个入口、
 * `tauri.conf` 的分发要再多一个文件，而这两个窗口共享 100% 的运行时。
 * 多一个 HTML 只是多一份会漂移的复制品。
 */
import { useCallback, useEffect, useState } from "react"
import type { ReactElement } from "react"
import { useG11n } from "./g11n-context"
import DevMonitor from "./DevMonitor"
import type { ProbeMap } from "./DevMonitor"
import { getAiLive } from "../lib/ai/useAiLive"
import { EXCHANGE_EVENT, adoptRemoteExchange, latestExchange, type AiExchange } from "../lib/ai/inject-log"
import { isTauri, probeNativeCommands, windowAction, workspaceRoot } from "../lib/platform"
import { storageStats } from "../lib/prefs"
import "../ui/devmonitor.css"

const storageOrNull = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

export default function MonitorApp(): ReactElement {
  const { t } = useG11n()
  const [probes, setProbes] = useState<ProbeMap>({})
  const [root, setRoot] = useState<string | null>(null)
  const [live, setLive] = useState(() => getAiLive().live)
  /** 最近一次 AI 往返。`useState` 的初值在**本窗口**取，所以这里通常是 null。 */
  const [exchange, setExchange] = useState<AiExchange | null>(() => latestExchange())

  const refresh = useCallback(
    () =>
      Promise.all([probeNativeCommands(), workspaceRoot()])
        .then(([p, r]) => {
          setProbes(p)
          setRoot(r)
          setExchange(latestExchange())
        })
        .catch(() => undefined),
    [],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  //  跨窗口：主窗口每完成一次 AI 往返就广播一次，这里接住。
  // 没有这条，监测页上永远是「尚未发起请求」—— 而用户刚在 AI 面板里聊过天。
  useEffect(() => {
    if (!isTauri()) return
    let off: (() => void) | undefined
    let dead = false
    void import("@tauri-apps/api/event")
      .then((core) =>
        core.listen<AiExchange>(EXCHANGE_EVENT, (e) => {
          if (dead) return
          adoptRemoteExchange(e.payload)
          setExchange(e.payload)
        }),
      )
      .then((un) => {
        if (dead) un()
        else off = un
      })
      .catch(() => undefined)
    return () => {
      dead = true
      off?.()
    }
  }, [])

  // 同上，AI 请求状态也轮询（失败是「刚才那次」最该看见的东西）
  useEffect(() => {
    const id = setInterval(() => setLive(getAiLive().live), 500)
    return () => clearInterval(id)
  }, [])

  /**
   * 关掉这扇窗。
   *
   *  这里调的是 `window_action("close")`，Rust 侧对**调用方所在窗口**执行 `close()`
   * —— 所以是关掉监测窗本身，而不是主窗口。
   *
   * 为什么不只靠系统标题栏的 ✕：用户报的正是「关不掉」。系统按钮在
   * `decorations(true)` 时存在，但它离内容很远，而这一页默认就是一个滚动列表 ——
   * 给一个常驻的关闭键，比让人往上找系统标题栏更可靠。
   */
  const close = useCallback(() => {
    if (isTauri()) void windowAction("close")
  }, [])

  return (
    <div className="etd-dm-wrap">
      <div className="etd-dm-toolbar">
        <button type="button" className="etd-dm-refresh" onClick={() => void refresh()}>
          {t("dm.probeAll")}
        </button>
        <button type="button" className="etd-dm-x" onClick={close} data-testid="dm-close" aria-label={t("collab.close")}>
          {t("collab.close")}
        </button>
      </div>
      <DevMonitor
        t={t}
        live={live}
        storage={storageStats(storageOrNull())}
        workspaceRoot={root}
        prompt={exchange?.prompt ?? null}
        response={exchange?.response ?? null}
        probes={probes}
      />
    </div>
  )
}