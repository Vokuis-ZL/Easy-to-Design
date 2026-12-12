import { createContext, useContext } from "react"

export type ToastTone = "info" | "ok" | "warn" | "error"

export interface ToastApi {
  show: (text: string, tone?: ToastTone, ms?: number) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const c = useContext(ToastContext)
  if (!c) throw new Error("toast missing")
  return c
}
