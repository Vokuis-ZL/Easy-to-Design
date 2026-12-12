/**
 * TSX → 可运行 JS。第二入口 `react-preview.html` 的转译层，纯逻辑，无 DOM、无 React。
 *
 * ── 为什么用 sucrase 而不是别的 ──
 * 画布渲染的是自己的 `Doc` 节点（4dp 网格 IR），不是 TSX。要在画布上真跑第三方 demo
 * 就得有个运行时转译器，`sucrase` 只做「剥类型 + 剥 JSX」不做类型检查，够用且只有一份。
 *
 * ── 为什么 `transforms` 里必须有 `imports` ──
 * 源码是 ESM（`import` / `export default`），而我们是在浏览器里用 `new Function` 跑它，
 * 那里既没有模块系统也不能有 `import` 语法。`imports` 这一步把两者都变成 CJS 形状：
 * `import React from "react"` → `require("react")`，`export default A` → `exports.default = A`。
 * 于是 `exports.default` 是 default 的**唯一**入口，不再需要 `typeof default !== "undefined"`
 * 那种双轨判断（那种写法只对「保留 ESM」的转译成立）。
 *
 *  `jsxRuntime: "classic"`：classic 产出的是裸的 `React.createElement` 调用（见下），
 *   也就是说**没写 `import React` 的 demo（灵感库里绝大多数）也能跑** —— `React` 由调用方
 *   作为函数参数注入。`automatic` 会让 sucrase 自己 `require("react/jsx-runtime")`，
 *   还得额外开一条 require 分支；两条都支持，默认走 classic。
 */
import { transform } from "sucrase";

export type JsxRuntime = "classic" | "automatic";

export type CompileResult =
  | { js: string; error: null }
  | { js: null; error: string };

/**
 * iframe 里真的拿得到的模块。
 *
 *  这份清单是**能力边界**，不是待办：第三方的 `import { motion } from "motion"` /
 * `import { X } from "@/components/ui/*"` 在这里**拿不到**。不静默兜底成空对象 ——
 * 那样只会得到一个白框，看起来像 demo 坏了。所以静态扫一遍 import，
 * 缺的直接列出来告诉用户「缺哪个依赖」。
 */
const AVAILABLE: Record<string, true> = {
  react: true,
  "react/jsx-runtime": true,
  "react/jsx-dev-runtime": true,
};

/** `import x from "m"` / `import "m"` / `import x, {y} from "m"`。
 *  `[^'"]*?` 保证不会跨过字符串字面量去误配正文里的 `from`。 */
const STATIC_IMPORT = /\bimport\s+(?:[^'"]*?\bfrom\s*)?["']([^"']+)["']/g;
/** `export { A } from "m"` —— 重导出同样是一条依赖 */
const REEXPORT = /\bexport\s+[^'"]*?\bfrom\s*["']([^"']+)["']/g;
/** `await import("m")` */
const DYNAMIC_IMPORT = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

/** 源码里引用到、但 iframe 满足不了的模块说明符（去重、保持首次出现顺序） */
export function missingDeps(code: string): string[] {
  const miss: string[] = []
  for (const re of [STATIC_IMPORT, REEXPORT, DYNAMIC_IMPORT]) {
    re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = re.exec(code))) {
      const spec = m[1]
      if (!AVAILABLE[spec] && !miss.includes(spec)) miss.push(spec)
    }
  }
  return miss
}

/**
 * sucrase 的语法错误消息形如 `Unexpected token (3:17)`（行:列，1 起）。
 * 抽出来是为了让用户能直接点到出错的那一行，而不是在 8KB 的源码里猜。
 */
function withPosition(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  const at = /\((\d+):(\d+)\)/.exec(msg)
  return at ? `第 ${at[1]} 行第 ${at[2]} 列：${msg}` : msg
}

/**
 * 编译一段 TSX。
 *
 * **绝不抛**：一个写错的 demo 不许把整个预览页带崩（父页面只会显示这一行红字）。
 * 错误一律收敛成 `error: string`。
 */
export function compileTsx(code: string, jsxRuntime: JsxRuntime = "classic"): CompileResult {
  const missing = missingDeps(code)
  if (missing.length > 0) {
    return {
      js: null,
      error:
        "缺少依赖：" + missing.join("、") +
        "。预览页只提供 react —— 换成自带 import 的完整文件，或把它挪回 React 工程里跑。",
    }
  }
  try {
    const out = transform(code, {
      transforms: ["typescript", "jsx", "imports"],
      jsxRuntime,
      // automatic 模式在非 production 下会 require `react/jsx-dev-runtime`（带调试参数），
      // production 下才走 `react/jsx-runtime`。我们要的是后者。
      production: true,
      jsxPragma: "React.createElement",
      jsxFragmentPragma: "React.Fragment",
      filePath: "demo.tsx",
    })
    // `exports.default` 是 default 的唯一出口（见文件头）。
    // 没有 default 导出时传 null，渲染层负责说人话，而不是 undefined 崩在 createElement。
    return { js: out.code + "\n;__ETD_RENDER__(exports.default == null ? null : exports.default)", error: null }
  } catch (err) {
    return { js: null, error: withPosition(err) }
  }
}