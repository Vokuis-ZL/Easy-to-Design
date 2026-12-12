import fs from "node:fs"
import path from "node:path"
import { register } from "node:module"
import { pathToFileURL } from "node:url"

register("./test-hooks.mjs", import.meta.url)

const args = process.argv.slice(2)
const update = args.includes("--update")
const filterArg = args.find((a) => a.startsWith("--filter="))
const filter = filterArg ? filterArg.slice("--filter=".length) : ""

const { JSDOM } = await import("jsdom")

const dom = new JSDOM("<!doctype html><html lang=\"zh-CN\"><head></head><body><div id=\"root\"></div></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
})

const w = dom.window
const copy = [
  "document",
  "navigator",
  "HTMLElement",
  "HTMLCanvasElement",
  "HTMLInputElement",
  "HTMLDivElement",
  "Element",
  "Node",
  "Event",
  "CustomEvent",
  "MouseEvent",
  "PointerEvent",
  "KeyboardEvent",
  "DOMException",
  "getComputedStyle",
  "localStorage",
  "sessionStorage",
  "location",
  "history",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "DOMParser",
  "Image",
  "Text",
  "Comment",
  "DocumentFragment",
  "SVGElement",
  "XMLSerializer",
  "Blob",
  "File",
  "FileReader",
  "FormData",
  "MutationObserver",
]
globalThis.window = w
for (const key of copy) {
  if (w[key] === undefined) continue
  try {
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: w[key],
    })
  } catch {
    void 0
  }
}

const setGlobal = (key, value) => {
  try {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  } catch {
    void 0
  }
}

if (!w.matchMedia) {
  w.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })
}
setGlobal("matchMedia", w.matchMedia)

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
  root = null
  rootMargin = ""
  thresholds = []
}
for (const name of ["ResizeObserver", "IntersectionObserver"]) {
  if (!w[name]) w[name] = StubObserver
  setGlobal(name, w[name])
}

if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.randomUUID) {
  setGlobal("crypto", {
    randomUUID: () => "00000000-0000-4000-8000-" + Math.random().toString(16).slice(2, 14),
  })
}

Object.defineProperty(w.HTMLCanvasElement.prototype, "getContext", {
  writable: true,
  value: () => null,
})

setGlobal("IS_REACT_ACT_ENVIRONMENT", true)

const shim = await import("./vitest-shim.mjs")

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.test\.(ts|tsx)$/.test(e.name)) out.push(p)
  }
  return out
}

const files = walk(path.join(process.cwd(), "src"))
  .filter((f) => !filter || f.includes(filter))
  .sort()

let totalPass = 0
let totalFail = 0
const failures = []
const newSnapshots = []

for (const file of files) {
  shim.__reset()
  shim.__setFile(path.relative(process.cwd(), file))
  shim.__setUpdate(update)
  try {
    await import(pathToFileURL(file).href)
  } catch (err) {
    totalFail++
    failures.push({ file, name: "(模块加载失败)", error: err })
    continue
  }
  const tests = shim.__registry()
  const hooks = shim.__hooks()
  for (const hook of hooks.beforeAlls) await hook()
  let pass = 0
  const fail = []
  for (const t of tests) {
    const fullName = [...t.path, t.name].join(" > ")
    shim.setCurrentTest(fullName)
    try {
      for (const hook of hooks.beforeEachs) await hook()
      await t.fn()
      for (const hook of hooks.afterEachs) await hook()
      pass++
    } catch (err) {
      fail.push({ name: fullName, error: err })
    }
  }
  for (const hook of hooks.afterAlls) await hook()
  if (shim.__flush()) newSnapshots.push(path.relative(process.cwd(), file))
  totalPass += pass
  totalFail += fail.length
  const rel = path.relative(process.cwd(), file).replace(/\\/g, "/")
  const mark = fail.length ? "FAIL" : "PASS"
  console.log(`${mark}  ${rel}  (${pass}/${tests.length})`)
  for (const f of fail) {
    failures.push({ file: rel, name: f.name, error: f.error })
    console.log(`      ✗ ${f.name}`)
    console.log(`        ${String(f.error && f.error.message ? f.error.message : f.error).split("\n")[0]}`)
  }
}

console.log("")
if (newSnapshots.length) console.log("写入快照:", newSnapshots.join(", "))
console.log(`合计：${totalPass} 通过 / ${totalFail} 失败 / ${files.length} 个文件`)

if (failures.length) {
  console.log("\n失败明细：")
  for (const f of failures) {
    console.log(`- ${f.file} :: ${f.name}`)
    console.log("  " + String(f.error && f.error.stack ? f.error.stack : f.error).split("\n").slice(0, 4).join("\n  "))
  }
  process.exitCode = 1
}
