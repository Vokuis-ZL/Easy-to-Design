#!/usr/bin/env node
/**
 * 依赖自愈前置检查。
 *
 * 背景：本机 pnpm 在长包名（如 @babel/plugin-transform-react-jsx-source）上偶发
 * 「node_modules 顶层链接指向 .pnpm 里不存在的目录」的半损坏状态。此时
 * `pnpm install` 会认为「Already up to date」而什么都不做，但 vite dev 会因为
 * @vitejs/plugin-react 拿不到 @babel/parser / jsx-self / jsx-source 而对每个 JSX
 * 模块报 500（终端与浏览器双份报错）。
 *
 * 本脚本在 dev/build 之前快速检测「声明的依赖 + 若干关键传递依赖」是否可解析，
 * 缺失时自动调用 scripts/link-modules.mjs（纯本地重连，不联网）修复并复检。
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"

const ROOT = process.cwd()
const NM = path.join(ROOT, "node_modules")
const STORE = path.join(NM, ".pnpm")

/**
 * vite dev 真正会从项目根 require 到的关键依赖（缺一个就会整屏报错）。
 *
 * 刻意不包含 @babel/plugin-transform-react-jsx-self / -source：
 * 它们由 @vitejs/plugin-react 从自己的虚拟 store 路径解析，本仓库 hoist:false，
 * 顶层链接缺失属正常现象，不影响 dev（已实测）。
 */
const CRITICAL = [
  "vite",
  "esbuild",
  "@vitejs/plugin-react",
  "@babel/core",
  "@babel/parser",
  "@babel/template",
  "@babel/traverse",
  "@babel/types",
  "@babel/helper-module-transforms",
]

const resolvable = (name) => fs.existsSync(path.join(NM, name, "package.json"))

const readPackage = () => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"))
  } catch {
    return {}
  }
}

const pkg = readPackage()
const declared = [...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})]

const brokenList = () => [...new Set([...declared, ...CRITICAL])].filter((n) => !resolvable(n))

if (!fs.existsSync(STORE)) {
  // 还没安装过，交给 pnpm install 处理
  console.log("[deps] 未找到 node_modules/.pnpm，请先运行 pnpm install")
  process.exit(1)
}

let broken = brokenList()
if (!broken.length) process.exit(0)

console.log("[deps] 检测到 " + broken.length + " 个依赖链接失效：" + broken.slice(0, 6).join(", ") + (broken.length > 6 ? " …" : ""))
console.log("[deps] 正在本地重新链接（scripts/link-modules.mjs）…")

const link = path.join(ROOT, "scripts", "link-modules.mjs")
if (!fs.existsSync(link)) {
  console.error("[deps] 缺少 scripts/link-modules.mjs，无法自动修复。请运行：pnpm install --force")
  process.exit(1)
}

spawnSync(process.execPath, [link], { stdio: "inherit", cwd: ROOT })

broken = brokenList()
if (broken.length) {
  console.error("[deps] 仍有 " + broken.length + " 个依赖无法解析：" + broken.join(", "))
  console.error("[deps] 请运行：pnpm install --force 后重试")
  process.exit(1)
}

console.log("[deps] 已修复，继续执行。")
