/**
 * opencode.json 解析 + **只读契约**。
 *
 *  「只读」不是注释里的一句话，是**机器断言**：下面那条
 * 「本模块从不写盘」直接读源码找写调用。理由在 `opencode.ts` 的文件头 ——
 * 那是**别人应用**的配置文件，写坏了 opencode 下次启动读到一个半截 JSON。
 */
import { describe, expect, it } from "vitest"
// @ts-expect-error node:fs 没有类型声明（项目刻意没装 @types/node）
import { readFileSync } from "node:fs"
// @ts-expect-error node:path 没有类型声明
import { resolve } from "node:path"

import { parseOpencodeConfig } from "./opencode"

declare const process: { cwd: () => string }

const FIXTURE = JSON.stringify({
  $schema: "https://opencode.ai/config.json",
  provider: {
    litho: {
      name: "Litho",
      npm: "@ai-sdk/openai-compatible",
      options: { baseURL: "https://api.aflare.top/v1", apiKey: "sk-x" },
      models: { "gpt-5.6-sol": {} },
    },
    aflare: {
      name: "Aflare",
      options: { baseURL: "https://api.aflare.top/v1", apiKey: "sk-y" },
      models: { "claude-opus-5-5": {}, "deepseek-v4-flash": {}, "codex-auto-review": {} },
    },
  },
})

describe("parseOpencodeConfig", () => {
  it("抽出 provider / baseURL / apiKey / 模型 id 列表", () => {
    const { providers, error } = parseOpencodeConfig(FIXTURE)
    expect(error).toBe("")
    expect(providers).toHaveLength(2)
    const aflare = providers.find((p) => p.id === "aflare")
    expect(aflare?.name).toBe("Aflare")
    expect(aflare?.baseUrl).toBe("https://api.aflare.top/v1")
    expect(aflare?.apiKey).toBe("sk-y")
    // models 是对象，**键**才是模型 id
    expect(aflare?.models.sort()).toEqual(["claude-opus-5-5", "codex-auto-review", "deepseek-v4-flash"])
  })

  it("★ 按 name 排序：opencode 不保证 provider 顺序，界面必须稳定", () => {
    const { providers } = parseOpencodeConfig(FIXTURE)
    expect(providers.map((p) => p.name)).toEqual(["Aflare", "Litho"])
  })

  it("name 缺失时回落到 id（不是空串 —— 界面上会是一个没有名字的按钮）", () => {
    const { providers } = parseOpencodeConfig(JSON.stringify({ provider: { x: { options: {} } } }))
    expect(providers[0].name).toBe("x")
  })

  it("没有 options / models 时给空串与空数组，不是 undefined", () => {
    const { providers } = parseOpencodeConfig(JSON.stringify({ provider: { x: { name: "X" } } }))
    expect(providers[0].baseUrl).toBe("")
    expect(providers[0].apiKey).toBe("")
    expect(providers[0].models).toEqual([])
  })

  it("★ 坏 JSON 不抛，返回错误码（这是锦上添花的功能，坏了不该红整个面板）", () => {
    expect(parseOpencodeConfig("{not json").error).toBe("json-invalid")
    expect(parseOpencodeConfig("{not json").providers).toEqual([])
  })

  it("没有 provider 段 → no-provider", () => {
    expect(parseOpencodeConfig('{"$schema":"x"}').error).toBe("no-provider")
  })

  it("provider 是数组/字符串时也只当「没有」", () => {
    expect(parseOpencodeConfig('{"provider":[1,2]}').error).toBe("no-provider")
    expect(parseOpencodeConfig('{"provider":"x"}').error).toBe("no-provider")
  })

  it("provider 里混入非对象条目时被跳过，其余照常返回", () => {
    const { providers } = parseOpencodeConfig(
      JSON.stringify({ provider: { good: { name: "Good" }, bad: 42, alsoBad: null } }),
    )
    expect(providers.map((p) => p.id)).toEqual(["good"])
  })
})

describe("只读契约", () => {
  it("★ 本模块从不写盘", () => {
    // 这是本次任务里最贵的一条不变量：opencode.json 是**别人应用**的配置。
    // 写成测试而不是注释，是因为注释不会被 review 到，而 grep 得出来。
    const src = readFileSync(resolve(process.cwd(), "src", "components", "ai", "opencode.ts"), "utf8")
    // 去掉注释再扫 —— 本文件大量引用被禁写法本身（见 depth.test.ts 的同类说明）
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "")
    const writes = ["writeTextFile", "writeBinaryFile", "write_text_file", "write_binary_file", "setItem", "workspaceWrite", "invoke"]
    const hit = writes.filter((w) => code.includes(w))
    expect(hit, `opencode.ts 出现了写调用：${hit.join(", ")}`).toEqual([])
  })
})