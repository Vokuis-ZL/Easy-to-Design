import tseslint from "typescript-eslint"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import globals from "globals"

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "coverage/**",
      "node_modules/**",
      "**/*.min.js",
      "src/galaxy/**",
      "src/lucide/**",
      "src/brands.ts",
      "src/templates.ts",
      /**
       * ⚠️ `.workbuddy/` 是浏览器自动化工具落在仓库里的 **Chrome profile**
       * （`cdp-profile/` + `shots/`，实测 ~8MB）。
       *
       * `.gitignore` 管不到 eslint —— 三套忽略是各自独立的：
       *   git    读 `.gitignore`
       *   vite   读 `vite.config.ts` 的 `server.watch.ignored`
       *   eslint 读这里的 `ignores`
       * 漏掉任何一套都会出事，而症状都**不像「配置漏了」**：
       *   · 漏 git    → 7.6MB profile 进仓库
       *   · 漏 vite   → 监听器撞 EBUSY，dev server 整个崩（见 vite.config.ts）
       *   · 漏 eslint → profile 里 Chrome 自带的打包 JS 被逐行 lint，
       *                 一次冒出 **1292 errors / 1244 warnings**，
       *                 看起来像「整个项目烂了」，其实全在一个不该被扫的目录里。
       */
      ".workbuddy/**",
      /**
       * `vendor/` 是外部参考资源（React Bits / Magic UI / Motion Primitives /
       * Morphicons / Impeccable / Vanta / Originkit / Aceternity + 15 款字体），
       * 约 5,700 个文件，只读不参与构建。
       *
       * 同一个坑：漏掉它，一次 lint 就是几千个第三方文件的 error/warning，
       * 看起来像「整个项目烂了」，其实全在一个不该被扫的目录里。
       * 与 `.workbuddy/**` 同一处置。
       */
      "vendor/**",
      // Rust build output. `target/` holds generated JS (tauri-codegen's
      // `__global-api-script.js`) which trips no-unused-expressions. Same class of
      // mistake as `.workbuddy/**`: a generated directory that must never be linted.
      "src-tauri/target/**",
      "src-tauri/gen/**",
      /**
       * The vendored inspiration content tree (`src/inspiration/{content,components,lib,styles}`).
       *
       * These 76 files are third-party sources imported verbatim — deliberately
       * unmodified so they stay diffable against their origin. They use single quotes
       * and no semicolons; this repo's rules require the opposite. Linting them therefore
       * produces thousands of errors that are not defects but a style clash, and a wall of
       * red trains everyone to ignore lint output.
       *
       * Our own files in `src/inspiration/` — `InspirationLibrary.tsx`, `EntryCard.tsx`,
       * `InspirationDetail.tsx`, `LazyInspirationLibrary.tsx` — are **not** matched by these
       * patterns and stay fully linted. That is the line: vendor in, our code out.
       */
      "src/inspiration/content/**",
      "src/inspiration/components/**",
      "src/inspiration/lib/**",
      "src/inspiration/styles/**",
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,mjs}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.es2021, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],

      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "none" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",

      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-unreachable": "error",
      "no-unsafe-negation": "error",
      "no-self-assign": "error",
      "no-obj-calls": "error",
      "no-constant-condition": ["warn", { checkLoops: false }],
      "no-constant-binary-expression": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-fallthrough": "error",
      "no-sparse-arrays": "error",
      "require-atomic-updates": "off",
      eqeqeq: ["warn", "smart"],
      "prefer-const": "warn",
      "no-var": "error",
    },
  },
  {
    files: ["**/*.test.{ts,tsx}", "src/test/**", "src/bench/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-refresh/only-export-components": "off",
    },
  },
)
