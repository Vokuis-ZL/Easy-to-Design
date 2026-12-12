import { useEffect, useMemo, useRef, useState } from "react"
import { VENDOR_GROUPS, searchVendors, vendorsOfGroup, type Vendor, type VendorGroup } from "../lib/ai/vendors"
import { vendorMark } from "../lib/ai/vendorLogos"
import { useG11n } from "./g11n-context"

export function VendorMarkView({ v, size = 18 }: { v: Vendor; size?: number }) {
  const mark = vendorMark(v.id)
  if (mark?.kind === "img") {
    return <img className="etd-vmark etd-vmark-img" src={mark.src} alt="" width={size} height={size} draggable={false} />
  }
  if (mark?.kind === "path") {
    return (
      <svg className="etd-vmark" viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
        <path d={mark.d} />
      </svg>
    )
  }
  const letters = v.label.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?"
  return (
    <span className="etd-vmark etd-vmark-mono" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      {letters}
    </span>
  )
}

interface Props {
  value: string
  onChange: (v: Vendor) => void
}

export default function AiVendorPicker({ value, onChange }: Props) {
  const { t } = useG11n()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [cursor, setCursor] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const current = useMemo(() => searchVendors("").find((v) => v.id === value) || null, [value])

  const flat = useMemo(() => {
    const hit = q.trim() ? searchVendors(q) : VENDOR_GROUPS.flatMap((g) => vendorsOfGroup(g))
    return hit
  }, [q])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onDoc)
    return () => document.removeEventListener("pointerdown", onDoc)
  }, [open])

  const openList = () => {
    setQ("")
    setCursor(Math.max(0, flat.findIndex((v) => v.id === value)))
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const el = boxRef.current?.querySelector<HTMLElement>('[data-cur="1"]')
    el?.scrollIntoView({ block: "nearest" })
  }, [cursor, open])

  const pick = (v: Vendor) => {
    onChange(v)
    setOpen(false)
  }

  const onKey = (e: React.KeyboardEvent) => {    if (e.key === "Escape") {
      setOpen(false)
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setCursor((c) => Math.min(flat.length - 1, c + 1))
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setCursor((c) => Math.max(0, c - 1))
      return
    }
    if (e.key === "Enter") {
      e.preventDefault()
      const v = flat[cursor]
      if (v) pick(v)
    }
  }

  const groups = VENDOR_GROUPS.map((g: VendorGroup) => ({ g, items: flat.filter((v) => v.group === g) })).filter((x) => x.items.length)

  return (
    <div className="etd-vpick" ref={boxRef}>
      <button
        type="button"
        className={"etd-vpick-btn" + (open ? " open" : "")}
        onClick={() => (open ? setOpen(false) : openList())}
        title={t("ai.pickVendor")}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {current ? <VendorMarkView v={current} size={16} /> : <span className="etd-vmark etd-vmark-mono" style={{ width: 16, height: 16, fontSize: "var(--fs-10)" }}>?</span>}
        <span className="etd-vpick-name">{current ? current.label : t("ai.pickVendor")}</span>
        <span className="etd-vpick-caret" aria-hidden="true" />
      </button>
      {open && (
        <div className="etd-vpick-pop" role="listbox" onKeyDown={onKey}>
          <div className="etd-vpick-search">
            <input ref={inputRef} autoFocus value={q} onChange={(e) => { setQ(e.target.value); setCursor(0) }} placeholder={t("app.search")} />
          </div>
          <div className="etd-vpick-list">
            {groups.map(({ g, items }) => (
              <div key={g} className="etd-vpick-group">
                <div className="etd-vpick-group-h">{t("ai.group." + g)}</div>
                {items.map((v) => {
                  const i = flat.indexOf(v)
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="option"
                      aria-selected={v.id === value}
                      data-cur={i === cursor ? "1" : undefined}
                      className={"etd-vpick-item" + (v.id === value ? " on" : "") + (i === cursor ? " cur" : "")}
                      onPointerEnter={() => setCursor(i)}
                      onClick={() => pick(v)}
                    >
                      <VendorMarkView v={v} size={18} />
                      <span className="etd-vpick-item-name">{v.label}</span>
                      {v.id === value && <span className="etd-vpick-check" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            ))}
            {!flat.length && <div className="etd-vpick-empty">{t("ui.empty")}</div>}
          </div>
        </div>
      )}
    </div>
  )
}
