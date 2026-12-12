import fs from "node:fs"
import path from "node:path"

const ROOT = process.cwd()
const NM = path.join(ROOT, "node_modules")
const STORE = path.join(NM, ".pnpm")

const readJson = (p) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"))
  } catch {
    return null
  }
}

const cmpVersion = (a, b) => {
  const pa = String(a).replace(/[-+].*$/, "").split(".").map((x) => Number.parseInt(x, 10))
  const pb = String(b).replace(/[-+].*$/, "").split(".").map((x) => Number.parseInt(x, 10))
  for (let i = 0; i < 3; i++) {
    const na = Number.isNaN(pa[i]) ? 0 : pa[i] || 0
    const nb = Number.isNaN(pb[i]) ? 0 : pb[i] || 0
    if (na !== nb) return na - nb
  }
  return 0
}

const strip = (v) => String(v).replace(/[-+].*$/, "")

function satisfiesOne(version, range) {
  const r = String(range).trim()
  if (!r || r === "*" || r === "x" || r === "latest") return true
  if (/^(workspace|file|link|portal|npm|git|https?):/.test(r)) return true
  const m = /^(\^|~|>=|>|<=|<|=)?\s*v?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?/.exec(r)
  if (!m) return true
  const op = m[1] || "="
  const major = Number(m[2])
  const minor = m[3] && /\d/.test(m[3]) ? Number(m[3]) : 0
  const patch = m[4] && /\d/.test(m[4]) ? Number(m[4]) : 0
  const lower = `${major}.${minor}.${patch}`
  const v = strip(version)
  if (op === "^") return cmpVersion(v, lower) >= 0 && cmpVersion(v, `${major + 1}.0.0`) < 0
  if (op === "~") return cmpVersion(v, lower) >= 0 && cmpVersion(v, `${major}.${minor + 1}.0`) < 0
  if (op === ">=") return cmpVersion(v, lower) >= 0
  if (op === ">") return cmpVersion(v, lower) > 0
  if (op === "<=") return cmpVersion(v, lower) <= 0
  if (op === "<") return cmpVersion(v, lower) < 0
  return cmpVersion(v, lower) === 0
}

const matchRange = (version, range) =>
  String(range)
    .split("||")
    .map((s) => s.trim())
    .filter(Boolean)
    .some((alt) => alt.split(/\s+/).filter(Boolean).every((part) => satisfiesOne(version, part)))

const dirs = fs.readdirSync(STORE).filter((n) => {
  if (n === "node_modules") return false
  try {
    return fs.lstatSync(path.join(STORE, n)).isDirectory()
  } catch {
    return false
  }
})

const realDir = (p) => {
  try {
    if (!fs.lstatSync(p).isDirectory()) return false
    return fs.realpathSync(p) === p
  } catch {
    return false
  }
}

function baseOf(dir) {
  let s = dir
  const marks = [s.indexOf("_"), s.indexOf("(")].filter((i) => i >= 0)
  if (marks.length) s = s.slice(0, Math.min(...marks))
  const i = s.lastIndexOf("@")
  if (i <= 0) return null
  return { name: s.slice(0, i).replace(/\+/g, "/"), version: s.slice(i + 1) }
}

const providers = new Map()
for (const dir of dirs) {
  const b = baseOf(dir)
  if (!b) continue
  const target = path.join(STORE, dir, "node_modules", b.name)
  if (!realDir(target)) continue
  const pkg = readJson(path.join(target, "package.json"))
  if (!pkg || pkg.name !== b.name) continue
  const list = providers.get(b.name) || []
  list.push({ version: pkg.version || b.version, dir, target })
  providers.set(b.name, list)
}
for (const [, list] of providers) list.sort((a, b) => cmpVersion(b.version, a.version))

const validEntry = (p, name) => {
  try {
    if (!fs.existsSync(path.join(p, "package.json"))) return false
    const j = readJson(path.join(p, "package.json"))
    return !!j && j.name === name
  } catch {
    return false
  }
}

const collectEntries = (nm) => {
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
      const isDirLike = st.isDirectory() || st.isSymbolicLink()
      if (!isDirLike) continue
      if (e.startsWith("@")) {
        if (prefix) {
          out.push({ p, name: prefix + e })
        } else {
          stack.push({ base: p, prefix: e + "/", depth: depth + 1 })
        }
        continue
      }
      out.push({ p, name: prefix + e })
    }
  }
  return out
}

let brokenFound = 0
for (const dir of dirs) {
  const nm = path.join(STORE, dir, "node_modules")
  if (!fs.existsSync(nm)) continue
  const self = baseOf(dir)
  for (const { p, name } of collectEntries(nm)) {
    if (self && name === self.name) continue
    if (!validEntry(p, name)) brokenFound++
  }
}

let repaired = 0
const unresolved = []
for (const dir of dirs) {
  const nm = path.join(STORE, dir, "node_modules")
  if (!fs.existsSync(nm)) continue
  const self = baseOf(dir)
  const selfPkg = self ? readJson(path.join(nm, self.name, "package.json")) : null
  const ranges = selfPkg
    ? { ...(selfPkg.dependencies || {}), ...(selfPkg.optionalDependencies || {}), ...(selfPkg.peerDependencies || {}) }
    : {}
  for (const { p, name } of collectEntries(nm)) {
    if (self && name === self.name) continue
    if (validEntry(p, name)) continue
    const list = providers.get(name)
    if (!list || !list.length) {
      unresolved.push(dir + " -> " + name)
      continue
    }
    const range = ranges[name]
    const pick = (range ? list.find((x) => matchRange(x.version, range)) : null) || list[0]
    try {
      fs.rmSync(p, { recursive: true, force: true })
      if (name.includes("/")) fs.mkdirSync(path.dirname(p), { recursive: true })
      fs.symlinkSync(pick.target, p, "junction")
      repaired++
    } catch (err) {
      unresolved.push(dir + " -> " + name + " (" + err.message + ")")
    }
  }
}

const map = readJson(path.join(NM, ".package-map.json"))
const rootDeps = { ...(map?.packages?.["."]?.dependencies || {}) }

const planned = new Map()
for (const [name, spec] of Object.entries(rootDeps)) {
  const version = (/(\d+\.\d+\.\d+[\w.-]*)/.exec(String(spec)) || [])[1]
  const list = providers.get(name) || []
  const pick = (version ? list.find((x) => x.version === version) : null) || list[0]
  if (pick) planned.set(name, pick)
}

const pkgJson = readJson(path.join(ROOT, "package.json")) || {}
const declared = { ...(pkgJson.dependencies || {}), ...(pkgJson.devDependencies || {}) }
for (const [name, range] of Object.entries(declared)) {
  const list = providers.get(name) || []
  const pick = list.find((x) => matchRange(x.version, range)) || list[0]
  if (pick) planned.set(name, pick)
}

for (const [name, list] of providers) {
  if (planned.has(name)) continue
  planned.set(name, list[0])
}

let linked = 0
const linkErrors = []
for (const [name, info] of planned) {
  const linkPath = path.join(NM, name)
  try {
    fs.rmSync(linkPath, { recursive: true, force: true })
  } catch {
    void 0
  }
  try {
    if (name.includes("/")) fs.mkdirSync(path.dirname(linkPath), { recursive: true })
    fs.symlinkSync(info.target, linkPath, "junction")
    linked++
  } catch (err) {
    linkErrors.push(name + ": " + err.message)
  }
}

const declaredBroken = Object.keys(declared).filter((n) => !fs.existsSync(path.join(NM, n, "package.json")))

console.log("store dirs:", dirs.length)
console.log("providers:", providers.size)
console.log("broken placeholders found:", brokenFound)
console.log("repaired:", repaired, "| still unresolved:", unresolved.length)
if (unresolved.length) console.log(unresolved.slice(0, 12).join("\n"))
console.log("top-level linked:", linked, "| errors:", linkErrors.length)
if (linkErrors.length) console.log(linkErrors.slice(0, 8).join("\n"))
console.log("declared deps broken:", declaredBroken.length, declaredBroken.join(", "))
