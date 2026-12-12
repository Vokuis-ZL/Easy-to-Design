#!/usr/bin/env node
/**
 * agent-bridge — 把 Agent 产出的设计 JSON 转成 easy to design 可用的产物。
 *
 *   node scripts/agent-bridge.mjs design.json --out my.json --url [--origin https://host/path]
 *   node scripts/agent-bridge.mjs --help
 *
 * 输出：.json 工程文件 + 可直接打开的 #docz= 分享链接（deflate-raw + base64url）。
 * 校验规则与编辑器内 AI 生成共用同一份协议：public/agent.md / src/lib/ai/schema.ts
 */
import { deflateRawSync, inflateRawSync } from "node:zlib"
import { readFileSync, writeFileSync } from "node:fs"
import { resolve, basename } from "node:path"

export const KINDS = [
  "button",
  "primary",
  "ghost",
  "iconbtn",
  "fab",
  "extfab",
  "splitbtn",
  "fabmenu",
  "chip",
  "badge",
  "chipgroup",
  "navbar",
  "navrail",
  "appbar",
  "tabs",
  "ftoolbar",
  "search",
  "tabbar",
  "input",
  "switch",
  "check",
  "radio",
  "slider",
  "dropdown",
  "card",
  "list",
  "text",
  "title",
  "dialog",
  "snack",
  "divider",
  "box",
  "linearbar",
  "circularbar",
  "loader",
  "avatargroup",
  "dividertext",
  "skeleton",
  "avatar",
  "cover",
  "bg",
  "image",
  "camera",
  "map",
]

export const ADVX_FORMAT = "advx"
export const ADVX_VERSION = 1
export const SHARE_PREFIX = "#docz="

const GRID = 4
const DEF_W = 412
const DEF_H = 892
const DEF_BG = "#FEF7FF"
const DEFAULT_SIZE = {
  button: [160, 52],
  primary: [180, 54],
  ghost: [160, 52],
  iconbtn: [52, 52],
  fab: [64, 64],
  extfab: [170, 56],
  splitbtn: [210, 56],
  fabmenu: [220, 300],
  chip: [120, 36],
  badge: [90, 32],
  navbar: [340, 64],
  navrail: [96, 600],
  appbar: [340, 60],
  tabs: [320, 48],
  ftoolbar: [240, 64],
  search: [300, 48],
  input: [280, 52],
  switch: [64, 34],
  check: [150, 36],
  radio: [150, 36],
  slider: [240, 36],
  card: [300, 180],
  list: [320, 64],
  text: [260, 40],
  title: [280, 56],
  dialog: [300, 200],
  snack: [300, 52],
  divider: [280, 12],
  box: [280, 160],
  avatar: [72, 72],
  cover: [300, 170],
  bg: [340, 220],
}

const num = (v, fb) => (typeof v === "number" && Number.isFinite(v) ? v : fb)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const snap = (v) => Math.round(v / GRID) * GRID

let seq = 0
const uid = (p) => p + (seq++).toString(36).padStart(2, "0") + Math.random().toString(36).slice(2, 6)

export function validateDesign(input, opts = {}) {
  const issues = []
  const allowed = new Set(opts.allowedKinds || KINDS)
  const maxScreens = opts.maxScreens ?? 8
  const maxNodes = opts.maxNodesPerScreen ?? 60

  let raw = input
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw)
    } catch {
      return { ok: false, design: { title: "", brief: "", screens: [] }, issues: [{ level: "error", path: "$", message: "不是合法 JSON" }], dropped: 0 }
    }
  }
  if (!raw || typeof raw !== "object") {
    return { ok: false, design: { title: "", brief: "", screens: [] }, issues: [{ level: "error", path: "$", message: "顶层不是对象" }], dropped: 0 }
  }
  if (!Array.isArray(raw.screens) && raw.design && typeof raw.design === "object") raw = raw.design
  if (!Array.isArray(raw.screens)) {
    return { ok: false, design: { title: "", brief: "", screens: [] }, issues: [{ level: "error", path: "$.screens", message: "缺少 screens 数组" }], dropped: 0 }
  }

  let dropped = 0
  const screens = raw.screens.slice(0, maxScreens).map((s, i) => {
    const sp = s && typeof s === "object" ? s : {}
    const W = clamp(num(sp.w, DEF_W), 120, 4096)
    const H = clamp(num(sp.h, DEF_H), 120, 4096)
    const nodesRaw = Array.isArray(sp.nodes) ? sp.nodes.slice(0, maxNodes) : []
    const nodes = []
    nodesRaw.forEach((n, j) => {
      const r = n && typeof n === "object" ? n : {}
      const kind = typeof r.kind === "string" ? r.kind : ""
      if (!kind || !allowed.has(kind)) {
        issues.push({ level: "warn", path: "$.screens[" + i + "].nodes[" + j + "]", message: "未知组件类型 " + JSON.stringify(kind) + "，已丢弃" })
        dropped++
        return
      }
      const [dw, dh] = DEFAULT_SIZE[kind] || [160, 52]
      const w = clamp(snap(num(r.w, dw)), 8, W)
      const h = clamp(snap(num(r.h, dh)), 8, H)
      const x = clamp(snap(num(r.x, 0)), 0, Math.max(0, W - w))
      const y = clamp(snap(num(r.y, 0)), 0, Math.max(0, H - h))
      const node = { kind, x, y, w, h }
      if (typeof r.text === "string") node.text = r.text.slice(0, 80)
      if (typeof r.note === "string") node.note = r.note.slice(0, 160)
      if (typeof r.variant === "string") node.variant = r.variant
      if (typeof r.anim === "string" && r.anim !== "none") node.anim = r.anim.slice(0, 32)
      if (typeof r.toggle === "boolean") node.toggle = r.toggle
      if (typeof r.link === "number" && Number.isInteger(r.link) && r.link >= 0) node.link = r.link
      else if (typeof r.link === "string" && r.link.trim()) node.link = r.link.trim().slice(0, 40)
      nodes.push(node)
    })
    return {
      name: typeof sp.name === "string" && sp.name.trim() ? sp.name.trim().slice(0, 24) : "页面 " + (i + 1),
      w: W,
      h: H,
      bg: typeof sp.bg === "string" && /^#?[0-9a-fA-F]{3,8}$/.test(sp.bg.trim()) ? sp.bg.trim() : DEF_BG,
      nodes,
    }
  })

  const design = {
    title: typeof raw.title === "string" ? raw.title.slice(0, 80) : "",
    brief: typeof raw.brief === "string" ? raw.brief.slice(0, 400) : "",
    screens,
  }
  const hasContent = screens.some((s) => s.nodes.length > 0)
  const errors = issues.filter((x) => x.level === "error").length
  if (!hasContent) issues.push({ level: "error", path: "$", message: "所有屏幕都没有有效节点" })
  return { ok: hasContent && errors === 0, design, issues, dropped }
}

function compFromNode(n, id) {
  return {
    id,
    kind: n.kind,
    x: n.x,
    y: n.y,
    w: n.w,
    h: n.h,
    text: n.text !== undefined ? n.text : "",
    icon: "",
    src: "",
    variant: n.variant || "filled",
    anim: n.anim || "none",
    duration: 600,
    delay: 0,
    loop: false,
    radius: n.kind === "avatar" || n.kind === "fab" || n.kind === "iconbtn" ? 999 : 16,
    link: "",
    back: false,
    gid: "",
    locked: false,
    note: n.note || "",
    on: n.toggle === undefined ? true : !n.toggle,
    htmlId: "",
    htmlCode: "",
    hidden: false,
  }
}

export function designToDoc(design, opts = {}) {
  const gap = opts.gap ?? 160
  let x = opts.startX ?? 0
  const pages = []
  const idByIndex = []
  const idByName = new Map()
  for (const s of design.screens) {
    const id = "page" + uid("")
    idByIndex.push(id)
    if (!idByName.has(s.name)) idByName.set(s.name, id)
    pages.push({
      id,
      name: s.name,
      bg: s.bg,
      bgSize: "",
      bgCls: "",
      w: s.w,
      h: s.h,
      x,
      y: 0,
      comps: s.nodes.map((n) => compFromNode(n, "c" + uid(""))),
      swipeLeft: "",
      swipeRight: "",
      swipeUp: "",
      swipeDown: "",
    })
    x += s.w + gap
  }
  design.screens.forEach((s, i) => {
    s.nodes.forEach((n, j) => {
      if (n.link === undefined) return
      const target = typeof n.link === "number" ? idByIndex[n.link] : idByName.get(n.link) || (idByIndex.includes(n.link) ? n.link : "")
      if (target && target !== pages[i].id) pages[i].comps[j].link = target
    })
  })
  return {
    pages,
    activePage: pages[0] ? pages[0].id : "",
    theme: opts.theme || "glass",
    device: "p412",
    selected: "",
    m3: { preset: "ink", dark: false, contrast: "standard", shape: "rounded", font: "roboto", emphasized: false, motion: "standard" },
  }
}

/** 包成工程 JSON 信封。format/version/app 与编辑器 src/lib/project.ts 保持一致。 */
export function toProjectFile(doc, meta = {}) {
  const ts = meta.now || new Date().toISOString()
  return {
    format: ADVX_FORMAT,
    version: ADVX_VERSION,
    app: "easy-to-design",
    createdAt: ts,
    updatedAt: ts,
    ...(meta.name ? { meta: { name: meta.name } } : {}),
    doc,
  }
}

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

export function makeShareLink(doc, origin = "http://localhost/") {
  const raw = JSON.stringify({ ...doc, selected: "" })
  const payload = b64url(deflateRawSync(Buffer.from(raw, "utf8")))
  const base = String(origin).split("#")[0]
  return base + SHARE_PREFIX + payload
}

export function decodeSharePayload(payload) {
  const b64 = payload.replace(/-/g, "+").replace(/_/g, "/")
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4)
  return inflateRawSync(Buffer.from(padded, "base64")).toString("utf8")
}

const HELP = `agent-bridge · 把 Agent 设计 JSON 转成 .json 与分享链接

用法:
  node scripts/agent-bridge.mjs <design.json> [选项]

选项:
  --out <file>      写出 .json 工程文件
  --url             打印 #docz= 分享链接
  --origin <base>   分享链接前缀（默认 http://localhost/）
  --schema          打印设计 JSON Schema
  --quiet           仅输出结果路径
  --help            显示帮助
`

export function parseArgs(argv) {
  const args = { input: "", out: "", url: false, origin: "http://localhost/", schema: false, quiet: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--out") args.out = argv[++i] || ""
    else if (a === "--url") args.url = true
    else if (a === "--origin") args.origin = argv[++i] || args.origin
    else if (a === "--schema") args.schema = true
    else if (a === "--quiet") args.quiet = true
    else if (a === "--help" || a === "-h") args.help = true
    else if (!args.input) args.input = a
  }
  return args
}

export function designSchema() {
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "EasyToDesignDesign",
    type: "object",
    required: ["screens"],
    properties: {
      title: { type: "string" },
      brief: { type: "string" },
      screens: {
        type: "array",
        minItems: 1,
        maxItems: 8,
        items: {
          type: "object",
          required: ["name", "nodes"],
          properties: {
            name: { type: "string" },
            w: { type: "integer", minimum: 120, maximum: 4096, default: 412 },
            h: { type: "integer", minimum: 120, maximum: 4096, default: 892 },
            bg: { type: "string", default: "#FEF7FF" },
            nodes: {
              type: "array",
              maxItems: 60,
              items: {
                type: "object",
                required: ["kind", "x", "y", "w", "h"],
                properties: {
                  kind: { type: "string", enum: KINDS },
                  x: { type: "integer" },
                  y: { type: "integer" },
                  w: { type: "integer" },
                  h: { type: "integer" },
                  text: { type: "string" },
                  note: { type: "string" },
                  variant: { type: "string", enum: ["filled", "tonal", "elevated", "outlined", "text"] },
                  anim: { type: "string" },
                  toggle: { type: "boolean" },
                  link: { type: ["integer", "string"] },
                },
              },
            },
          },
        },
      },
    },
  }
}

export function run(argv, io = console) {
  const args = parseArgs(argv)
  if (args.help) {
    io.log(HELP)
    return { ok: true, help: true }
  }
  if (args.schema) {
    io.log(JSON.stringify(designSchema(), null, 2))
    return { ok: true, schema: true }
  }
  if (!args.input) {
    io.error("缺少输入文件。使用 --help 查看用法。")
    return { ok: false, error: "missing input" }
  }

  let text
  try {
    text = readFileSync(resolve(args.input), "utf8")
  } catch (e) {
    io.error("无法读取输入文件：" + e.message)
    return { ok: false, error: "read failed" }
  }

  const v = validateDesign(text)
  if (!v.ok) {
    io.error("设计未通过校验：")
    for (const i of v.issues) io.error("  [" + i.level + "] " + i.path + " " + i.message)
    return { ok: false, error: "invalid design", issues: v.issues }
  }

  const doc = designToDoc(v.design)
  const name = v.design.title || basename(args.input).replace(/\.[^.]+$/, "")
  const project = toProjectFile(doc, { name })
  const result = { ok: true, doc, design: v.design, issues: v.issues, dropped: v.dropped, warnings: v.issues.filter((x) => x.level === "warn") }

  if (args.out) {
    const outPath = resolve(args.out)
    writeFileSync(outPath, JSON.stringify(project, null, 2) + "\n", "utf8")
    result.out = outPath
    if (!args.quiet) io.log("✓ 已写出工程文件：" + outPath)
  }
  if (args.url) {
    const link = makeShareLink(doc, args.origin)
    result.url = link
    if (!args.quiet) io.log("✓ 分享链接：\n" + link)
  }
  if (!args.out && !args.url && !args.quiet) {
    io.log("✓ 校验通过：" + v.design.screens.length + " 屏 / " + v.design.screens.reduce((n, s) => n + s.nodes.length, 0) + " 组件")
    if (v.dropped) io.log("  丢弃未知组件 " + v.dropped + " 个")
    io.log("  用 --out 写出 .json，或 --url 生成分享链接")
  }
  return result
}

const invokedDirectly = (() => {
  const entry = process.argv[1] || ""
  return entry.replace(/\\/g, "/").endsWith("scripts/agent-bridge.mjs")
})()

if (invokedDirectly) {
  const r = run(process.argv.slice(2))
  if (!r.ok) process.exitCode = 1
}
