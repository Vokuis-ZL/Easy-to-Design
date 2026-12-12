import { createContext, useContext } from "react"
import { translate, type Locale } from "../lib/g11n"

export interface G11nApi {
  locale: Locale
  setLocale: (l: Locale) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

export const G11nContext = createContext<G11nApi | null>(null)

const FALLBACK: G11nApi = {
  locale: "zh",
  setLocale: () => void 0,
  t: (key, vars) => translate("zh", key, vars),
}

/** 无 Provider 时回退到中文，便于在测试与纯渲染场景中复用组件 */
export function useG11n(): G11nApi {
  return useContext(G11nContext) || FALLBACK
}
