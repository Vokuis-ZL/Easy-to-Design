import type { Ir, Platform } from "../ir"
import { bundleOf } from "../ir"
import {
  toCssVars,
  toDtcg,
  toKotlinColorScheme,
  toMiniProgramVars,
  toSwiftColorScheme,
  toTailwindTheme,
} from "../tokens"
import { exportCompose } from "./compose"
import { exportFlutter } from "./flutter"
import { exportHtml } from "./html"
import { exportMiniProgram } from "./miniprogram"
import { exportReact } from "./react"
import { exportSwiftUI } from "./swiftui"
import type { ExportedFile, ExportResult } from "./common"

export const EXPORTERS: Record<Platform, (ir: Ir) => ExportResult> = {
  // `web` is the zero-framework HTML/CSS build; `react` is the component build.
  // See the `Platform` doc comment in `ir.ts` for why they are two targets, not one.
  web: exportHtml,
  react: exportReact,
  android: exportCompose,
  ios: exportSwiftUI,
  miniprogram: exportMiniProgram,
  flutter: exportFlutter,
}

export const PLATFORMS: Platform[] = ["android", "ios", "miniprogram", "web", "react", "flutter"]

export const PLATFORM_LABELS: Record<Platform, string> = {
  android: "Android Compose",
  ios: "iOS SwiftUI",
  miniprogram: "微信小程序",
  web: "纯 HTML/CSS",
  react: "React",
  flutter: "Flutter",
}

export const PLATFORM_KEYS: Record<Platform, string> = {
  android: "export.android",
  ios: "export.ios",
  miniprogram: "export.miniprogram",
  web: "export.web",
  react: "export.react",
  flutter: "export.flutter",
}

export function exportIr(ir: Ir, target: Platform): ExportResult {
  return EXPORTERS[target](ir)
}

export function exportAll(ir: Ir): Record<Platform, ExportResult> {
  return {
    web: exportHtml(ir),
    react: exportReact(ir),
    android: exportCompose(ir),
    ios: exportSwiftUI(ir),
    miniprogram: exportMiniProgram(ir),
    flutter: exportFlutter(ir),
  }
}

export function exportTokens(ir: Ir): ExportedFile[] {
  const light = bundleOf(ir, "light")
  const dark = bundleOf(ir, "dark")
  return [
    { path: "tokens/tokens.light.json", content: toDtcg(light) + "\n", lang: "json" },
    { path: "tokens/tokens.dark.json", content: toDtcg(dark) + "\n", lang: "json" },
    { path: "tokens/tokens.css", content: toCssVars(light, ":root") + "\n\n" + toCssVars(dark, '[data-theme="dark"]') + "\n", lang: "css" },
    { path: "tokens/Color.kt", content: toKotlinColorScheme(light) + "\n\n" + toKotlinColorScheme(dark) + "\n", lang: "kotlin" },
    { path: "tokens/Theme.swift", content: toSwiftColorScheme(light) + "\n", lang: "swift" },
    { path: "tokens/tailwind.css", content: toTailwindTheme(light) + "\n", lang: "css" },
    { path: "tokens/app.wxss", content: toMiniProgramVars(light) + "\n", lang: "css" },
  ]
}

export function exportZipEntries(ir: Ir, target: Platform): { path: string; content: string }[] {
  const result = exportIr(ir, target)
  return [
    ...result.files.map((f) => ({ path: target + "/" + f.path, content: f.content })),
    ...exportTokens(ir).map((f) => ({ path: f.path, content: f.content })),
  ]
}
