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

const cmp = (a, b) => {
  const pa = String(a).replace(/[-+].*$/, "").split(".").map((x) => Number.parseInt(x, 10) || 0)
  const pb = String(b).replace(/[-+].*$/, "").split(".").map((x) => Number.parseInt(x, 10) || 0)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0)
  return 0
}

function satisfiesOne(version, range) {
  const r = String(range).trim()
  if (!r || r === "*" || r === "x" || r === "latest") return true
  if (/^(workspace|file|link|portal|git|https?|npm):/.test(r)) return false
  const m = /^(\^|~|>=|>|<=|<|=)?\s*v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/.exec(r)
  if (!m) return false
  const op = m[1] || "="
  const major = Number(m[2])
  const minor = m[3] && /\d/.test(m[3]) ? Number(m[3]) : 0
  const patch = m[4] && /\d/.test(m[4]) ? Number(m[4]) : 0
  const lower = `${major}.${minor}.${patch}`
  const v = String(version)
  if (op === "^") return cmp(v, lower) >= 0 && cmp(v, `${major + 1}.0.0`) < 0
  if (op === "~") return cmp(v, lower) >= 0 && cmp(v, `${major}.${minor + 1}.0`) < 0
  if (op === ">=") return cmp(v, lower) >= 0
  if (op === ">") return cmp(v, lower) > 0
  if (op === "<=") return cmp(v, lower) <= 0
  if (op === "<") return cmp(v, lower) < 0
  return cmp(v, lower) === 0
}

const normalizeRange = (range) => String(range).replace(/([><=~^]+)\s+/g, "$1").trim()

const matchRange = (version, range) =>
  normalizeRange(range)
    .split("||")
    .map((s) => s.trim())
    .filter(Boolean)
    .some((alt) => alt.split(/\s+/).filter(Boolean).every((part) => satisfiesOne(version, part)))

const rangeWantsPrerelease = (range) => normalizeRange(range).includes("-")

const isStable = (v) => !String(v).includes("-")

const metaCache = new Map()
const TIMEOUT_MS = Number(process.env.REPAIR_TIMEOUT_MS || 20000)

const get = (url) => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })

async function meta(name) {
  if (metaCache.has(name)) return metaCache.get(name)
  const url = REGISTRY + "/" + name.replace("/", "%2F")
  const res = await get(url)
  if (!res.ok) throw new Error("registry " + res.status + " for " + name)
  const j = await res.json()
  metaCache.set(name, j)
  return j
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
    if (type === "0" || type === "\0" || type === "") out.push({ path: full, data })
    else if (type === "5") out.push({ path: full, dir: true })
  }
  return out
}

async function download(name, version) {
  fs.mkdirSync(CACHE, { recursive: true })
  const safe = name.replace("/", "+") + "@" + version
  const tarPath = path.join(CACHE, safe + ".tgz")
  if (fs.existsSync(tarPath)) return tarPath
  const j = await meta(name)
  const info = j.versions && j.versions[version]
  if (!info) throw new Error("version not found: " + name + "@" + version)
  const res = await get(info.dist.tarball)
  if (!res.ok) throw new Error("tarball " + res.status + " for " + name + "@" + version)
  const buf = Buffer.from(await res.arrayBuffer())
  fs.writeFileSync(tarPath, buf)
  return tarPath
}

function extractTo(tarPath, dest) {
  const buf = zlib.gunzipSync(fs.readFileSync(tarPath))
  const entries = untar(buf)
  fs.rmSync(dest, { recursive: true, force: true })
  fs.mkdirSync(dest, { recursive: true })
  for (const e of entries) {
    const rel = e.path.replace(/^package\//, "")
    if (!rel) continue
    const target = path.join(dest, rel)
    if (!path.resolve(target).startsWith(path.resolve(dest))) continue
    if (e.dir) {
      fs.mkdirSync(target, { recursive: true })
      continue
    }
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, e.data)
  }
  return entries.length
}

const storeDirName = (name, version) => name.replace("/", "+") + "@" + version

const storeBody = (name, version) =>
  path.join(STORE, storeDirName(name, version), "node_modules", name)

const buildIndex = () => {
  const map = new Map()
  for (const d of fs.readdirSync(STORE)) {
    if (d === "node_modules") continue
    let st
    try {
      st = fs.lstatSync(path.join(STORE, d))
    } catch {
      continue
    }
    if (!st.isDirectory()) continue
    const b = baseOf(d)
    if (!b) continue
    const body = path.join(STORE, d, "node_modules", b.name)
    const pkg = readJson(path.join(body, "package.json"))
    if (!pkg || pkg.name !== b.name) continue
    const list = map.get(b.name) || []
    list.push({ version: pkg.version || b.version, body })
    map.set(b.name, list)
  }
  for (const [, list] of map) list.sort((a, b) => cmp(b.version, a.version))
  return map
}

const storeIndex = buildIndex()

const registerIndex = (name, version, body) => {
  const list = storeIndex.get(name) || []
  if (!list.some((x) => x.version === version)) list.push({ version, body })
  list.sort((a, b) => cmp(b.version, a.version))
  storeIndex.set(name, list)
}

const validBody = (p, name, version) => {
  try {
    const j = readJson(path.join(p, "package.json"))
    if (!j || j.name !== name) return false
    if (version && j.version !== version) return false
    return true
  } catch {
    return false
  }
}

function bestLocalVersion(name, range) {
  const list = storeIndex.get(name)
  if (!list || !list.length) return null
  return list.find((x) => matchRange(x.version, range)) || list[0]
}

async function resolveRemoteVersion(name, range) {
  const j = await meta(name)
  const allowPre = rangeWantsPrerelease(range)
  const all = Object.keys(j.versions || {}).filter((v) => allowPre || isStable(v))
  all.sort((a, b) => cmp(b, a))
  const hit = all.find((v) => matchRange(v, range))
  if (hit) return hit
  const tags = j["dist-tags"] || {}
  if (tags.latest && matchRange(tags.latest, range)) return tags.latest
  return null
}

const inProgress = new Set()
let downloaded = 0
let linked = 0
const failures = []

async function ensure(name, range, optional = false) {
  const cached = bestLocalVersion(name, range)
  if (cached) return cached.body
  if (inProgress.has(name)) return null
  inProgress.add(name)
  try {
    let version = null
    try {
      version = await resolveRemoteVersion(name, range)
    } catch (err) {
      failures.push(name + " @" + range + " -> " + err.message)
      return null
    }
    if (!version) {
      failures.push(name + " @" + range + " -> 无满足版本")
      return null
    }
    const body = storeBody(name, version)
    if (validBody(body, name, version)) {
      registerIndex(name, version, body)
      return body
    }
    try {
      const tgz = await download(name, version)
      extractTo(tgz, body)
      downloaded++
      registerIndex(name, version, body)
      const pkg = readJson(path.join(body, "package.json"))
      if (!pkg) throw new Error("解压后缺少 package.json")
      for (const [dn, dr] of Object.entries(pkg.dependencies || {})) await ensure(dn, dr)
      return body
    } catch (err) {
      failures.push(name + "@" + version + " -> " + err.message)
      if (!optional) return null
      return null
    }
  } finally {
    inProgress.delete(name)
  }
}

function collectBroken(nm) {
  const out = []
  const seen = new Set()
  const stack = [{ base: nm, prefix: "", depth: 0 }]
  while (stack.length) {
    const { base, prefix, depth } = stack.pop()
    let real
    try {
      real = fs.realpathSync(base)
    } catch {
      continue
    }
    if (seen.has(real)) continue
    seen.add(real)
    if (depth > 3) continue
    let entries = []
    try {
      entries = fs.readdirSync(base)
    } catch {
      continue
    }
    for (const e of entries) {
      if (e.startsWith(".")) continue
      const p = path.join(base, e)
      let st
      try {
        st = fs.lstatSync(p)
      } catch {
        continue
      }
      if (!st.isDirectory() && !st.isSymbolicLink()) continue
      if (e.startsWith("@") && !prefix) {
        stack.push({ base: p, prefix: e + "/", depth: depth + 1 })
        continue
      }
      out.push({ p, name: prefix + e })
    }
  }
  return out
}

function baseOf(dir) {
  let s = dir
  const marks = [s.indexOf("_"), s.indexOf("(")].filter((i) => i >= 0)
  if (marks.length) s = s.slice(0, Math.min(...marks))
  const i = s.lastIndexOf("@")
  if (i <= 0) return null
  return { name: s.slice(0, i).replace(/\+/g, "/"), version: s.slice(i + 1) }
}

console.log("扫描并补齐缺失依赖…")
const BUDGET_MS = Number(process.env.REPAIR_BUDGET_MS || 900000)
const DEADLINE = Date.now() + BUDGET_MS
let round = 0
let lastLog = Date.now()
for (;;) {
  round++
  const storeDirs = fs.readdirSync(STORE).filter((n) => n !== "node_modules")
  let pending = 0
  let scanned = 0

  for (const dir of storeDirs) {
    const nm = path.join(STORE, dir, "node_modules")
    if (!fs.existsSync(nm)) continue
    const self = baseOf(dir)
    if (!self) continue
    const selfPkg = readJson(path.join(nm, self.name, "package.json"))
    if (!selfPkg) continue
    const ranges = {
      ...(selfPkg.dependencies || {}),
      ...(selfPkg.peerDependencies || {}),
    }
    const optionalRanges = selfPkg.optionalDependencies || {}

    const existing = new Map()
    for (const e of collectBroken(nm)) existing.set(e.name, e.p)
    const wanted = new Set(Object.keys(ranges))
    for (const k of Object.keys(optionalRanges)) wanted.add(k)
    for (const k of existing.keys()) wanted.add(k)

    for (const name of wanted) {
      if (name === self.name) continue
      const p = existing.get(name) || path.join(nm, name)
      let range = ranges[name]
      if (!range && optionalRanges[name]) range = optionalRanges[name]
      const declaredRange = range
      let ok = false
      if (existing.has(name)) {
        try {
          const j = readJson(path.join(p, "package.json"))
          ok = !!j && j.name === name && (!declaredRange || matchRange(j.version, declaredRange))
        } catch {
          ok = false
        }
      }
      if (ok) continue
      pending++
      scanned++
      if (Date.now() - lastLog > 15000) {
        lastLog = Date.now()
        console.log(
          "    …第 " + round + " 轮进行中：已处理 " + scanned + " | 新下载 " + downloaded + " | 已链接 " + linked,
        )
      }
      const target = await ensure(name, declaredRange || "*", !!optionalRanges[name] && !ranges[name])
      if (!target) continue
      try {
        if (existing.has(name)) fs.rmSync(p, { recursive: true, force: true })
        if (name.includes("/")) fs.mkdirSync(path.dirname(p), { recursive: true })
        fs.symlinkSync(target, p, "junction")
        linked++
      } catch (err) {
        failures.push(name + " link -> " + err.message)
      }
    }
  }
  console.log("  第 " + round + " 轮：待修复 " + pending + " | 新下载 " + downloaded + " | 已链接 " + linked)
  if (pending === 0 || round >= 8 || Date.now() > DEADLINE) break
}

console.log("下载包数:", downloaded)
console.log("修复链接数:", linked)
console.log("失败项:", failures.length)
if (failures.length) console.log(failures.slice(0, 20).join("\n"))
