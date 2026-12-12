import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"
//  顺序即分层，不是排版偏好。少 import 一个文件的后果不是「样式差一点」，
// 而是**整块界面完全没有样式**（`<div>` 全裸），而且没有任何报错 —— 见
// `scripts/check-css-imported.mjs`，那个守卫就是为这条存在的。
import "./ui/shell.css"
import "./ui/canvas.css"
import "./ui/inspector.css"
import "./ui/library.css"
import "./ui/floats.css"
// 启动器与它的标签条排在 floats 之后：`.etd-lch-tabs` 活在标题栏里，必须能
// 压过 shell.css 的 `.etd-titlebar`；AI 面板同理压过 inspector.css 的 `.etd-right`。
import "./ui/launcher.css"
import "./ui/ai.css"
// 第六层：跨分区的微交互装饰（扫光要盖在别家的表面上，不能归属任何一方）。
import "./ui/fxbits.css"
import { StoreProvider } from "./store"
import ErrorBoundary from "./components/ErrorBoundary"
import { ToastProvider } from "./components/Toast"
import { G11nProvider } from "./components/G11n"
import { Boot } from "./components/Boot"
import MonitorApp from "./components/MonitorApp"
import { installNativeStorage } from "./lib/platform"
import { primeShellTheme } from "./lib/prefs"

/**
 * `?panel=monitor` = Rust `window_open` 开的监测窗口。
 *
 * 它在**同一个 `index.html`** 上跑，所以这里必须把它和编辑器分开 —— 否则监测窗口
 * 里会长出一个完整的启动页 + 编辑器。判据只看 query，不看窗口 label：label 要从
 * Rust 侧读（异步），而第一帧已经必须知道该渲染谁。
 */
const monitorWindow = new URLSearchParams(location.search).get("panel") === "monitor"

// Hydrate storage **before** the first render, so the splash and the app agree on
// locale, theme and every other saved preference. `G11nProvider` reads the locale
// during its first render, so this is ordering-critical rather than a preference.
// `index.html` pre-paints the same background, so the gap before the splash is
// invisible rather than a white flash.
void installNativeStorage().finally(() => {
  // Must happen before the splash's first paint. The splash deliberately does NOT set
  // `data-shell` itself: the dark tokens are scoped to `html[data-shell="dark"]`, so the
  // attribute only works on the root element.
  primeShellTheme()
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ErrorBoundary>
        <G11nProvider>
          <ToastProvider>
            {monitorWindow ? (
              // 监测窗口不挂 StoreProvider：它不碰 Doc，挂上只会多读一次工程文件
              <MonitorApp />
            ) : (
              <StoreProvider>
                <Boot />
              </StoreProvider>
            )}
          </ToastProvider>
        </G11nProvider>
      </ErrorBoundary>
    </StrictMode>,
  )
})