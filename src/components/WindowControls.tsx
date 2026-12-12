import { useCallback, useEffect, useState } from "react"
import { isMaximized, isTauri, windowAction } from "../lib/platform"
import { useG11n } from "./g11n-context"

/**
 * Window controls for the custom titlebar (`decorations: false`).
 *
 * Hand-drawn glyphs rather than LUCIDE icons: the local icon subset has no
 * `minus` / `square` (only `maximize`, which is the diagonal arrow), and these
 * have to read as Windows controls. Geometry now matches the reference launcher
 * (14px box, ~9px glyph, hairline stroke) instead of the old 10px pins - at 40px
 * hit width the old glyphs looked undersized next to the toolbar icons.
 *
 * Renders nothing in a browser, so the topbar has no dead buttons in dev.
 */
export function WindowControls() {
  const { t } = useG11n()
  // `isTauri()` is fixed for the life of the process, so it is read directly rather
  // than mirrored into state - a `setState` in an effect body would only re-render to
  // learn something already knowable at first render.
  const native = isTauri()
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!native) return
    let alive = true
    const read = () => void isMaximized().then((m) => { if (alive) setMaximized(m) })
    // Initial state, plus a re-read on focus: the user can drag the window off the
    // maximized state by hand and the restore glyph must not lie. No resize event needed.
    read()
    window.addEventListener("focus", read)
    return () => {
      alive = false
      window.removeEventListener("focus", read)
    }
  }, [native])

  const run = useCallback(async (action: "minimize" | "toggle-maximize" | "close") => {
    if (action === "close") {
      await windowAction("close")
      return
    }
    setMaximized(await windowAction(action))
  }, [])

  if (!native) return null

  return (
    <div className="etd-wincontrols">
      <button
        type="button"
        className="etd-winbtn"
        aria-label={t("app.minimize")}
        title={t("app.minimize")}
        onClick={() => void run("minimize")}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
          <path d="M2.5 7h9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
      <button
        type="button"
        className="etd-winbtn"
        aria-label={maximized ? t("app.restore") : t("app.maximize")}
        title={maximized ? t("app.restore") : t("app.maximize")}
        onClick={() => void run("toggle-maximize")}
      >
        {maximized ? (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
            <rect x="2" y="4.5" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
            <rect x="4.5" y="2" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
            <rect x="2.5" y="2.5" width="9" height="9" rx="1" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="etd-winbtn etd-winbtn-close"
        aria-label={t("app.close")}
        title={t("app.close")}
        onClick={() => void run("close")}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none">
          <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}