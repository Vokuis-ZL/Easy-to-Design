import { Component, type ErrorInfo, type ReactNode } from "react"
import { loadLocale, translate } from "../lib/g11n"

interface Props {
  children: ReactNode
  onError?: (error: Error, info: ErrorInfo) => void
}

interface State {
  error: Error | null
}

/**
 * ErrorBoundary 住在 G11nProvider 之外（见 main.tsx），拿不到 useG11n()，
 * 因此按「存储的语言 → 浏览器语言 → 中文」取词；任何一步失败都回退到 key 本身。
 */
function tr(key: string): string {
  try {
    const storage = typeof localStorage === "undefined" ? null : localStorage
    const nav = typeof navigator === "undefined" ? undefined : navigator
    return translate(loadLocale(storage, nav), key)
  } catch {
    return key
  }
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info)
  }

  private rescue = () => {
    try {
      const raw = localStorage.getItem("easy-to-design-doc-v2")
      if (raw) localStorage.setItem("easy-to-design-crash-" + Date.now(), raw)
    } catch {
      void 0
    }
    location.reload()
  }

  private retry = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="etd-fatal">
        <h2>{tr("error.title")}</h2>
        <p>{error.message}</p>
        <div className="etd-fatal-actions">
          <button onClick={this.retry}>{tr("error.retry")}</button>
          <button onClick={this.rescue}>{tr("error.rescue")}</button>
        </div>
        <pre>{String(error.stack || "")}</pre>
      </div>
    )
  }
}
