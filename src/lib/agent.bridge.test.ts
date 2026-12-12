import { describe, expect, it } from "vitest"
// 仓库未安装 @types/node；这些内置模块只在测试进程（Node）里使用
// @ts-expect-error node:fs 无类型声明
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs"
// @ts-expect-error node:os 无类型声明
import { tmpdir } from "node:os"
// @ts-expect-error node:path 无类型声明
import { join, resolve } from "node:path"
// @ts-expect-error node:child_process 无类型声明
import { execFileSync } from "node:child_process"
import { AI_KINDS } from "./ai/schema"

declare const process: { cwd: () => string; execPath: string }

const scriptPath = resolve(process.cwd(), "scripts", "agent-bridge.mjs")
const scriptText = readFileSync(scriptPath, "utf8")

const extractedKinds = (() => {
  const m = /export const KINDS = \[([\s\S]*?)\]/.exec(scriptText)
  if (!m) return []
  return [...m[1].matchAll(/"([a-z0-9]+)"/g)].map((x) => x[1])
})()

const design = JSON.stringify({
  title: "桥接",
  screens: [
    {
      name: "登录页",
      nodes: [
        { kind: "title", x: 32, y: 120, w: 280, h: 56, text: "欢迎回来" },
        { kind: "input", x: 16, y: 240, w: 380, h: 56, text: "手机号" },
        { kind: "primary", x: 16, y: 330, w: 380, h: 56, text: "登录", link: 1 },
        { kind: "hologram", x: 0, y: 0, w: 10, h: 10 },
      ],
    },
    { name: "首页", nodes: [{ kind: "text", x: 16, y: 40, w: 200, h: 30, text: "hi" }] },
  ],
})

const tmp = () => mkdtempSync(join(tmpdir(), "etd-bridge-"))

describe("agent-bridge · 脚本与协议同步", () => {
  it("脚本白名单与 AI_KINDS 完全一致（顺序与内容）", () => {
    expect(extractedKinds).toEqual(AI_KINDS)
  })

  it("脚本声明与编辑器一致的格式版本与分享前缀", () => {
    expect(scriptText).toContain('ADVX_FORMAT = "advx"')
    expect(scriptText).toContain('ADVX_VERSION = 1')
    expect(scriptText).toContain('SHARE_PREFIX = "#docz="')
  })

  it(".advx 扩展名已从脚本与 --help 中彻底移除", () => {
    expect(scriptText).not.toContain(".advx")
    const help = execFileSync(process.execPath, [scriptPath, "--help"], { encoding: "utf8" })
    expect(help).toContain(".json")
    expect(help).not.toContain(".advx")
  })
})

describe("agent-bridge · CLI", () => {
  it("--schema 输出合法 JSON Schema", () => {
    const out = execFileSync(process.execPath, [scriptPath, "--schema"], { encoding: "utf8" })
    const schema = JSON.parse(out)
    expect(schema.properties.screens.type).toBe("array")
    expect(schema.properties.screens.items.properties.nodes.items.properties.kind.enum).toContain("button")
  })

  it("生成 .json 与分享链接", () => {
    const dir = tmp()
    const input = join(dir, "design.json")
    const outPath = join(dir, "my.json")
    writeFileSync(input, design, "utf8")
    const out = execFileSync(process.execPath, [scriptPath, input, "--out", outPath, "--url", "--origin", "https://example.com/app"], { encoding: "utf8" })
    expect(out).toContain("已写出工程文件")
    expect(out).toContain("https://example.com/app#docz=")

    const project = JSON.parse(readFileSync(outPath, "utf8"))
    expect(project.format).toBe("advx")
    expect(project.version).toBe(1)
    expect(project.meta.name).toBe("桥接")
    expect(project.doc.pages.length).toBe(2)
    const login = project.doc.pages[0]
    expect(login.comps.length).toBe(3)
    expect(login.comps[2].link).toBe(project.doc.pages[1].id)
    expect(project.doc.pages[0].comps[0].x % 4).toBe(0)
  })

  it("非法设计以非零码退出", () => {
    const dir = tmp()
    const input = join(dir, "bad.json")
    writeFileSync(input, JSON.stringify({ screens: [{ name: "x", nodes: [] }] }), "utf8")
    let code = 0
    let stderr = ""
    try {
      execFileSync(process.execPath, [scriptPath, input, "--out", join(dir, "x.json")], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
    } catch (e) {
      const err = e as { status?: number; stderr?: string }
      code = err.status || 1
      stderr = err.stderr || ""
    }
    expect(code).toBe(1)
    expect(stderr).toContain("未通过校验")
  })

  it("缺少输入参数给出帮助提示", () => {
    let code = 0
    let stderr = ""
    try {
      execFileSync(process.execPath, [scriptPath], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
    } catch (e) {
      const err = e as { status?: number; stderr?: string }
      code = err.status || 1
      stderr = err.stderr || ""
    }
    expect(code).toBe(1)
    expect(stderr).toContain("缺少输入文件")
  })
})
