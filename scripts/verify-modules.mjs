import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"

const ROOT = process.cwd()
const NM = path.join(ROOT, "node_modules")
const STORE = path.join(NM, ".pnpm")
const REGISTRY = process.env.NPM_REGISTRY || "https://registry.npmjs.org"
const CACHE = path.join(ROOT, ".cache-tarballs")

const readJson = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"))
  } catch {
    return null
  }
}

function readStr(b, start, len) {
  let end = start
  while (end < start + len && b[end] !== 0) end++
  return b.toString("utf8", start, end)
}

function untar(buf) {
  const out = []
  let off = 0
  while (off + 512 <= buf.length) {
    const header = buf.subarray(off, off + 512)
    let empty = true
    for (const b of header) {
      if (b !== 0) {
        empty = false
        break
      }
    }
    if (empty) break
    const name = readStr(header, 0, 100)
    const size = Number.parseInt(readStr(header, 124, 12).trim(), 8) || 0
    const type = String.fromCharCode(header[156])
    const prefix = readStr(header, 345, 155)
    const full = prefix ? prefix + "/" + name : name
    off += 512
    const data = buf.subarray(off, off + size)
    off += Math.ceil(size / 512) * 512
    if (type === "0" || type === "\0" || type === "") out.push({ path: full.replace(/^package\//, ""), data })
  }
  return out
}

const metaCache = new Map()
async function tarballUrl(name, version) {
  const ck = name + "@" + version
  if (metaCache.has(ck)) return metaCache.get(ck)
  const res = await fetch(REGISTRY + "/" + name.replace("/", "%2F"))
  if (!res.ok) throw new Error("registry " + res.status + " for " + name)
  const j = await res.json()
  const info = j.versions && j.versions[version]
  if (!info) throw new Error("no such version " + ck)
  metaCache.set(ck, info.dist.tarball)
  return info.dist.tarball
}

async function fetchTar(name, version) {
  fs.mkdirSync(CACHE, { recursive: true })
  const f = path.join(CACHE, name.replace("/", "+") + "@" + version + ".tgz")
  if (fs.existsSync(f)) return fs.readFileSync(f)
  const url = await tarballUrl(name, version)
  const res = await fetch(url)
  if (!res.ok) throw new Error("tarball " + res.status + " for " + name + "@" + version)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(f, buf)
  return buf
}

function extract(entries, dest) {
  fs.mkdirSync(dest, { recursive: true })
  let n = 0
  for (const e of entries) {
    if (!e.path) continue
    const target = path.join(dest, e.path)
    if (!path.resolve(target).startsWith(path.resolve(dest))) continue
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, e.data)
    n++
  }
  return n
}

const baseOf = (dir) => {
  let s = dir
  const marks = [s.indexOf("_"), s.indexOf("(")].filter((i) => i >= 0)
  if (marks.length) s = s.slice(0, Math.min(...marks))
  const i = s.lastIndexOf("@")
  if (i <= 0) return null
  return { name: s.slice(0, i).replace(/\+/g, "/"), version: s.slice(i + 1) }
}

const dirs = fs.readdirSync(STORE).filter((n) => {
  if (n === "node_modules") return false
  try {
    return fs.lstatSync(path.join(STORE, n)).isDirectory()
  } catch {
    return false
  }
})

let checked = 0
let healthy = 0
let repaired = 0
let missingBody = 0
const errors = []

for (const dir of dirs) {
  const self = baseOf(dir)
  if (!self) continue
  const body = path.join(STORE, dir, "node_modules", self.name)
  const pkg = readJson(path.join(body, "package.json"))
  const version = (pkg && pkg.version) || self.version
  if (!pkg) {
    missingBody++
    try {
      const entries = untar(zlib.gunzipSync(await fetchTar(self.name, version)))
      extract(entries, body)
      repaired++
    } catch (err) {
      errors.push(self.name + "@" + version + " -> " + err.message)
    }
    continue
  }
  checked++
  let entries
  try {
    entries = untar(zlib.gunzipSync(await fetchTar(self.name, version)))
  } catch (err) {
    errors.push(self.name + "@" + version + " -> " + err.message)
    continue
  }
  const missing = []
  for (const e of entries) {
    if (!e.path) continue
    if (!fs.existsSync(path.join(body, e.path))) missing.push(e.path)
  }
  if (!missing.length) {
    healthy++
    continue
  }
  try {
    extract(entries, body)
    repaired++
    if (repaired <= 10) console.log("  重解压 " + self.name + "@" + version + " （补 " + missing.length + " 个文件）")
  } catch (err) {
    errors.push(self.name + "@" + version + " extract -> " + err.message)
  }
}

console.log("包体检查:", checked, "| 完好:", healthy, "| 补全:", repaired, "| 缺失包体:", missingBody)
console.log("错误:", errors.length)
if (errors.length) console.log(errors.slice(0, 15).join("\n"))
