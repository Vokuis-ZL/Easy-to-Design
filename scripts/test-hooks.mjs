import fs from "node:fs"
import { fileURLToPath } from "node:url"

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "vitest") {
    return { url: new URL("./vitest-shim.mjs", import.meta.url).href, shortCircuit: true }
  }
  if (specifier.includes("?raw")) {
    const clean = specifier.replace(/\?raw$/, "")
    const resolved = await resolve(clean, context, nextResolve)
    return { url: resolved.url + "?raw", shortCircuit: true }
  }
  try {
    return await nextResolve(specifier, context)
  } catch (err) {
    if (specifier.startsWith(".") || specifier.startsWith("/")) {
      for (const ext of [".ts", ".tsx", "/index.ts", "/index.tsx"]) {
        try {
          return await nextResolve(specifier + ext, context)
        } catch {
          void 0
        }
      }
    }
    throw err
  }
}

export async function load(url, context, nextLoad) {
  if (url.includes("?raw")) {
    const file = fileURLToPath(url.split("?")[0])
    const source = fs.readFileSync(file, "utf8")
    return { format: "module", source: "export default " + JSON.stringify(source), shortCircuit: true }
  }
  if (url.endsWith(".css")) {
    return { format: "module", source: "export default ''", shortCircuit: true }
  }
  if (url.endsWith(".tsx")) {
    const esbuild = await import("esbuild")
    const source = fs.readFileSync(fileURLToPath(url), "utf8")
    const out = esbuild.transformSync(source, {
      loader: "tsx",
      jsx: "automatic",
      target: "es2022",
      format: "esm",
      sourcefile: url,
    })
    return { format: "module", source: out.code, shortCircuit: true }
  }
  return nextLoad(url, context)
}
