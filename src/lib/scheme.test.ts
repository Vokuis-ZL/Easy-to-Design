import { describe, expect, it } from "vitest"
import { contrastRatio, hexToLch, relativeLuminance, tone } from "./color"
import { DARK_PRESETS, PRESETS, darkPresetOf, lightKeyOfDark } from "../material"
import { DARK_CHROMA, DARK_TONES, bodyPairs, darkSchemeOf, keyPairs, type Role } from "./scheme"

const HEX6 = /^#[0-9a-fA-F]{6}$/
const ROLES = Object.keys(DARK_TONES) as Role[]

/** --accent 的 OKLCH 色相（Lab 尺度）—— 深色 surface 必须与它同族 */
const ACCENT_HUE = (hexToLch("#0B57D0") as { h: number }).h

const lightOf = (key: string) => PRESETS.find((p) => p.key === key)!.p
const darkOf = (key: string) => darkPresetOf(key)

describe("深色调色板推导（scheme）", () => {
  it("6 个浅色预设各有深色版，key 为 <浅色key>Dark 且互不重复", () => {
    expect(DARK_PRESETS.length).toBe(PRESETS.length)
    expect(DARK_PRESETS.map((d) => d.key)).toEqual(PRESETS.map((p) => p.key + "Dark"))
    const all = [...PRESETS.map((p) => p.key), ...DARK_PRESETS.map((d) => d.key)]
    expect(new Set(all).size, "浅色 key 与深色 key 有重复").toBe(all.length)
  })

  it("深色版刻意不进 PRESETS（预设选择器不该多出 6 个假选项）", () => {
    expect(DARK_PRESETS.some((d) => PRESETS.some((p) => p.key === d.key))).toBe(false)
    for (const d of DARK_PRESETS) expect(d.label.length).toBeGreaterThan(0)
  })

  it("深色版字段集与浅色版**完全一致**（一个不多一个不少）", () => {
    for (const pre of PRESETS) {
      const lightKeys = Object.keys(pre.p).sort()
      const dark = darkOf(pre.key)
      expect(Object.keys(dark).sort(), `${pre.key} 深色字段集不一致`).toEqual(lightKeys)
    }
  })

  it("每个字段都是合法 6 位 hex", () => {
    for (const d of DARK_PRESETS) {
      for (const r of ROLES) expect(String(d.p[r]), `${d.key}.${r}`).toMatch(HEX6)
    }
  })

  it("确定性：同一输入永远同一输出（导出器要求）", () => {
    for (const pre of PRESETS) {
      expect(darkOf(pre.key)).toEqual(darkOf(pre.key))
      expect(darkSchemeOf(pre.p)).toEqual(darkSchemeOf(pre.p))
    }
  })

  it("tone 表覆盖 Palette 的全部 21 个角色（漏一个就出 undefined）", () => {
    expect(ROLES.length).toBe(21)
    // 与 interface 同步：多一个少一个都算漏
    expect([...ROLES].sort()).toEqual(Object.keys(PRESETS[0].p).sort())
    for (const r of ROLES) {
      expect(DARK_TONES[r], `DARK_TONES 缺 ${r}`).toBeTypeOf("number")
      expect(DARK_CHROMA[r], `DARK_CHROMA 缺 ${r}`).toBeTruthy()
    }
    // 容器类 tone 必须比其上的前景 tone 暗，否则前景压不住容器
    expect(DARK_TONES.primaryContainer).toBeLessThan(DARK_TONES.onPrimaryContainer)
    expect(DARK_TONES.secondaryContainer).toBeLessThan(DARK_TONES.onSecondaryContainer)
    expect(DARK_TONES.tertiaryContainer).toBeLessThan(DARK_TONES.onTertiaryContainer)
  })

  it("深色下容器阶梯单调抬升（surface < Low < Container < High < Highest）", () => {
    for (const d of DARK_PRESETS) {
      const l = (r: Role) => relativeLuminance(d.p[r])
      expect(l("surfaceContainerLow"), `${d.key} Low`).toBeGreaterThan(l("surface"))
      expect(l("surfaceContainer"), `${d.key} Container`).toBeGreaterThan(l("surfaceContainerLow"))
      expect(l("surfaceContainerHigh"), `${d.key} High`).toBeGreaterThan(l("surfaceContainer"))
      expect(l("surfaceContainerHighest"), `${d.key} Highest`).toBeGreaterThan(l("surfaceContainerHigh"))
    }
  })

  it("不是亮度反转：容器色相仍与浅色版同族（signal 蓝、forest 绿、brick 红）", () => {
    // 反转会把 primaryContainer 推到与 surface 相反的一侧；逐角色映射不会
    for (const key of ["signal", "forest", "brick", "violet"]) {
      const light = lightOf(key)
      const dark = darkOf(key)
      const dl = Math.abs(((hexToLch(light.primaryContainer)!.h - hexToLch(dark.primaryContainer)!.h) + 540) % 360 - 180)
      const dp = Math.abs(((hexToLch(light.primary)!.h - hexToLch(dark.primary)!.h) + 540) % 360 - 180)
      expect(dp, `${key} primary 色相应保留`).toBeLessThan(12)
      expect(dl, `${key} primaryContainer 色相应保留`).toBeLessThan(20)
    }
  })

  it("深色 surface 是带蓝相的深灰（与 --accent #0B57D0 同族，不是纯黑）", () => {
    for (const d of DARK_PRESETS) {
      const s = hexToLch(d.p.surface)!
      const dh = Math.abs(((s.h - ACCENT_HUE + 540) % 360) - 180)
      expect(dh, `${d.key} surface 色相偏离强调蓝`).toBeLessThan(35)
      // 不是纯黑：亮度要低但非零，且确有彩度
      expect(relativeLuminance(d.p.surface), `${d.key} surface 不该是纯黑`).toBeGreaterThan(0)
      expect(relativeLuminance(d.p.surface), `${d.key} surface 太亮`).toBeLessThan(0.02)
      expect(s.C, `${d.key} surface 应带蓝相（C 太小就是纯灰）`).toBeGreaterThan(3)
      // 蓝相 = b 通道明显高于 r（在 L6 这种极低亮度上 r 与 g 常常相等，别断言 g）
      const n = parseInt(d.p.surface.slice(1), 16)
      const r = (n >> 16) & 255
      const b = n & 255
      expect(b, `${d.key} surface = ${d.p.surface} 缺蓝相`).toBeGreaterThan(r)
      expect(b - r, `${d.key} surface 蓝相偏移不足`).toBeGreaterThanOrEqual(4)
    }
  })

  it("彩色预设的彩色角色仍是彩色的；黑白派不被染色", () => {
    for (const key of ["signal", "forest", "brick", "violet"]) {
      expect(hexToLch(darkOf(key).primary)!.C, `${key} 深色主色应保留彩度`).toBeGreaterThan(10)
    }
    // ink / graphite 的主色本来无彩色，深色版也不能给它们硬塞颜色
    for (const key of ["ink", "graphite"]) {
      expect(hexToLch(darkOf(key).primary)!.C, `${key} 深色主色不该被染色`).toBeLessThan(1)
    }
  })
})

describe("深色预设对比度（实测，不靠感觉）", () => {
  it("正文类组合全部 ≥ 4.5:1（WCAG AA normal text）", () => {
    for (const d of DARK_PRESETS) {
      for (const [fg, bg, r] of bodyPairs(d.p)) {
        expect(r, `${d.key} ${fg}/${bg} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it("关键组合 / 大字类全部 ≥ 3:1", () => {
    for (const d of DARK_PRESETS) {
      for (const [fg, bg, r] of keyPairs(d.p)) {
        expect(r, `${d.key} ${fg}/${bg} = ${r.toFixed(2)}:1`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it("bodyPairs / keyPairs 覆盖了所有「X on Y」的前景-底色组合", () => {
    const p = DARK_PRESETS[0].p
    const bodyRoles = new Set(bodyPairs(p).map(([f, b]) => f + "/" + b))
    for (const pair of [
      "onSurface/surface",
      "onSurfaceVariant/surface",
      "onPrimary/primary",
      "onPrimaryContainer/primaryContainer",
      "onSecondaryContainer/secondaryContainer",
      "onTertiaryContainer/tertiaryContainer",
      "onError/error",
      "inverseOnSurface/inverseSurface",
    ]) {
      expect(bodyRoles.has(pair), `bodyPairs 漏了 ${pair}`).toBe(true)
    }
    const keyRoles = new Set(keyPairs(p).map(([f, b]) => f + "/" + b))
    for (const pair of ["outline/surface", "primary/surface", "onSurface/surfaceContainer"]) {
      expect(keyRoles.has(pair), `keyPairs 漏了 ${pair}`).toBe(true)
    }
  })

  it("固定色值断言：signalDark 的关键色（改动 tone 表就会红）", () => {
    const d = darkOf("signal")
    expect(d.surface).toBe("#131319")
    expect(d.onSurface).toBe("#E2E1ED")
    expect(d.primary).toBe("#C0C2FC")
    expect(d.onPrimary).toBe("#2F2F3E")
    expect(d.primaryContainer).toBe("#164A72")
    expect(d.onPrimaryContainer).toBe("#DFE1FA")
    expect(d.outline).toBe("#908F9E")
    expect(d.error).toBe("#FFB4A3")
    // 正文对比度实测值（钉死，防止有人"顺手调亮"）
    expect(contrastRatio(d.onSurface, d.surface)).toBeCloseTo(14.2, 0)
    expect(contrastRatio(d.onSurfaceVariant, d.surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(d.onPrimary, d.primary)).toBeGreaterThanOrEqual(4.5)
  })

  it("最差正文对比度实测 ≥ 6:1（AA 要求 4.5，这里钉住实际余量）", () => {
    // 实测最差一对是 graphiteDark 的 onTertiaryContainer/tertiaryContainer ≈ 6.3:1。
    // 上限来自物理：Lab L90 与 L34 的 sRGB 相对亮度比就在 6.4 附近，
    // 再往上要靠压低容器 tone，而那会牺牲「容器 vs 画布底」的抬升感 —— 不划算。
    for (const d of DARK_PRESETS) {
      const worst = Math.min(...bodyPairs(d.p).map((x) => x[2]))
      expect(worst, `${d.key} 最差正文对比仅 ${worst.toFixed(2)}:1`).toBeGreaterThanOrEqual(6)
    }
  })
})

describe("darkPresetOf / lightKeyOfDark", () => {
  it("接受浅色 key，也接受已经是深色的 key（幂等）", () => {
    expect(darkPresetOf("signal")).toEqual(darkOf("signal"))
    expect(darkPresetOf("signalDark")).toEqual(darkOf("signal"))
    expect(lightKeyOfDark("signalDark")).toBe("signal")
    expect(lightKeyOfDark("signal")).toBe("signal")
  })

  it("未知 key 回落到默认预设，不抛错", () => {
    expect(darkPresetOf("不存在")).toEqual(darkOf("signal"))
    expect(darkPresetOf("")).toEqual(darkOf("signal"))
    expect(darkPresetOf("md3")).toEqual(darkOf("signal"))
  })

  it("浅色版与深色版逐字段不同（切换必须真的换色）", () => {
    for (const pre of PRESETS) {
      const dark = darkOf(pre.key)
      const changed = ROLES.filter((r) => dark[r] !== pre.p[r])
      expect(changed.length, `${pre.key} 深浅几乎没区别`).toBeGreaterThanOrEqual(14)
    }
  })

  it("tone() 的确定性：同参数同输出（推导链上没有隐式状态）", () => {
    expect(tone(80, 48, ACCENT_HUE)).toBe(tone(80, 48, ACCENT_HUE))
  })
})
