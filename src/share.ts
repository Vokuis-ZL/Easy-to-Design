import type { Doc } from "./types"
import { migrate } from "./store/persist"
const BEFORE = "easy-to-design-doc-before-v1"
function b64e(s: string): string {
const b = new TextEncoder().encode(s)
let t = ""
b.forEach((x) => { t += String.fromCharCode(x) })
return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}
function b64d(s: string): string {
s = s.replace(/-/g, "+").replace(/_/g, "/")
while (s.length % 4) s += "="
const bin = atob(s)
const b = new Uint8Array(bin.length)
for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i)
return new TextDecoder().decode(b)
}
async function deflate(s: string): Promise<string> {
try {
const cs = new CompressionStream("deflate-raw")
const w = cs.writable.getWriter()
w.write(new TextEncoder().encode(s)).catch(() => {})
w.close().catch(() => {})
const buf = await new Response(cs.readable).arrayBuffer()
const b = new Uint8Array(buf)
let t = ""
b.forEach((x) => { t += String.fromCharCode(x) })
return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
} catch { return "u" + b64e(s) }
}
async function inflate(s: string): Promise<string> {
try {
if (s.startsWith("u")) return b64d(s.slice(1))
let t = s.replace(/-/g, "+").replace(/_/g, "/")
while (t.length % 4) t += "="
const bin = atob(t)
const b = new Uint8Array(bin.length)
for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i)
const ds = new DecompressionStream("deflate-raw")
const w = ds.writable.getWriter()
w.write(b).catch(() => {})
w.close().catch(() => {})
return await new Response(ds.readable).text()
} catch { return b64d(s) }
}
export async function makeShareLink(doc: Doc): Promise<string> {
const slim = { ...doc, selected: "" }
const raw = JSON.stringify(slim)
const h = await deflate(raw)
return location.origin + location.pathname + "#docz=" + h
}
export function readShareHash(): string {
const h = location.hash || ""
if (h.startsWith("#docz=")) return h.slice(6)
if (h.startsWith("#doc=")) return "u" + h.slice(5)
return ""
}
export async function applyShareHash(doc: Doc): Promise<Doc | null> {
const h = readShareHash()
if (!h) return null
try {
const raw = await inflate(h)
const d = JSON.parse(raw)
if (!d.pages || !d.pages.length) return null
try { localStorage.setItem(BEFORE, JSON.stringify(doc)) } catch { }
history.replaceState(null, "", location.pathname)
return migrate({ ...d, selected: "" })
} catch { return null }
}