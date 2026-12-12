import { useCallback, useMemo, useRef, useState } from "react"
import type { ReactNode } from "react"
import { ToastContext, type ToastApi, type ToastTone } from "./toast-context"

interface ToastItem {
  id: number
  text: string
  tone: ToastTone
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const show = useCallback((text: string, tone: ToastTone = "info", ms = 2600) => {
    const id = ++seq.current
    setItems((l) => [...l, { id, text, tone }])
    window.setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), ms)
  }, [])

  const value = useMemo<ToastApi>(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="etd-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={"etd-toast etd-toast-" + t.tone}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
