import { useCallback, useEffect, useMemo, useState } from "react"
import type { ReactNode } from "react"
import { LOCALE_META, loadLocale, saveLocale, translate, type Locale } from "../lib/g11n"
import { G11nContext, type G11nApi } from "./g11n-context"

const storage = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage
  } catch {
    return null
  }
}

export function G11nProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(
    () => initial || loadLocale(storage(), typeof navigator === "undefined" ? undefined : navigator),
  )

  useEffect(() => {
    try {
      document.documentElement.lang = LOCALE_META[locale].htmlLang
    } catch {
      void 0
    }
    saveLocale(storage(), locale)
  }, [locale])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  )

  const value = useMemo<G11nApi>(() => ({ locale, setLocale: setLocaleState, t }), [locale, t])

  return <G11nContext.Provider value={value}>{children}</G11nContext.Provider>
}
