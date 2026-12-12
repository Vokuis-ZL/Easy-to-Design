import { useId } from "react"
import { FONTS, fontStack } from "../lib/fonts"
import { useG11n } from "./g11n-context"

/**
 * Font picker.
 *
 * ── Why a native `<select>` and not a custom listbox ──
 * Because each option has to be **rendered in its own typeface**, and Chromium honours
 * `font-family` on `<option>`. A hand-rolled listbox would mean reimplementing keyboard
 * navigation, typeahead, screen-reader semantics and the popup dismissal rules — for zero
 * visual gain. The native control gets all of that for free and already matches every
 * other `<select>` in the shell.
 *
 * The one thing it does *not* give us is theming, so callers pass the class that carries
 * the row styling (`.etd-row-item select` in the theme panel, `.etd-ins-select` elsewhere).
 */
export function FontSelect({
  value,
  onChange,
  className,
  /** Adds a leading "follow the document theme" entry and reports `""` for it. */
  allowInherit,
  label,
}: {
  value: string
  onChange: (id: string) => void
  className?: string
  allowInherit?: boolean
  label?: string
}) {
  const { t } = useG11n()
  const id = useId()
  return (
    <select
      id={id}
      aria-label={label ?? t("font.picker")}
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {allowInherit ? (
        // `inherit` is a sentinel, not a font id: it means "this component has no override".
        <option value="" style={{ fontFamily: "var(--font-ui)" }}>
          {t("font.inherit")}
        </option>
      ) : null}
      {FONTS.map((f) => (
        <option key={f.id} value={f.id} style={{ fontFamily: fontStack(f.id) }}>
          {f.name}
        </option>
      ))}
    </select>
  )
}
