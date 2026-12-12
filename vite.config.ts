import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { fileURLToPath, URL } from "node:url"

export default defineConfig({
  base: "./",
  plugins: [
    react({
      // 生成的 4.8 万行图标文件交给 esbuild（与生产构建走同一条路径）：
      // 跳过 Babel 可消除 "code generator has deoptimised … exceeds the max of 500KB" 提示，
      // 并显著加快该模块在 dev 下的转换速度。该文件无 Fast Refresh 需求（纯静态生成）。
      exclude: [/[/\\]src[/\\]lucide[/\\]icons\.tsx$/],
    }),
    /**
     * Tailwind 4 只服务灵感库子树（见 `src/inspiration/styles/tailwind.css`）。
     * 独立样式入口 + 独立 token 作用域，与 ETD 自己的纯 CSS 完全隔离：
     * `styles.css` 与 `ui/*.css` 不含任何 Tailwind 层，
     * 三个 CSS 守卫照旧只扫那 6 个文件。
     */
    tailwindcss(),
  ],
  resolve: {
    // 与 tsconfig.json 的 paths 保持一致：复刻 fengkuang 的目录形状，
    // 让那批内容文件零改动地搬过来。
    alias: { "@": fileURLToPath(new URL("./src/inspiration", import.meta.url)) },
  },
  /**
   * `assetsInlineLimit` 保持极大值是**刻意的**，不是为了产物小：
   * `src/styles.test.ts` 有一条守卫断言 Inter 是 base64 内联进 CSS 的
   * （路径错 / 包没装 / 阈值被调低，浏览器一律静默回退 system-ui，jsdom 测不到）。
   * 调低它字体就会变成独立文件，那条守卫会红。
   */
  build: {
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 5000,
    /**
     * 第二个入口：画布上那个 `html` kind 的 TSX 预览。
     *
     * 必须是**独立文档**而不是 srcdoc：srcdoc 继承父文档的 CSP
     * （`tauri.conf.json` 的 `script-src 'self'` 会拒掉内联脚本，症状是一个零报错的空白框），
     * 而且主文档的令牌与第三方 demo 的全局 CSS 会互相串。
     * 顺带的收益：React 与 sucrase 只打进这一页自己的 chunk，不进首屏。
     *
     * `vite-plugin-singlefile` **没有**接在插件链上（只在 devDependencies 里躺着），
     * 所以多页不会被合并成一个文件 —— 这是这条注释存在的原因：一旦有人把它加回 plugins，
     * 两个 html 会塌成一个，`react-preview.html` 直接消失，且没有任何报错。
     */
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        "react-preview": fileURLToPath(new URL("./react-preview.html", import.meta.url)),
      },
    },
  },
  optimizeDeps: {
    /**
     * 默认是全项目 html 通配，于是会爬进 `vendor/`。
     * `vendor/morphicons/playground/` 自带一个 index.html，引了一个并不存在的
     * `lucide` 包，扫描直接失败：
     *   "Failed to run dependency scan. Skipping dependency pre-bundling."
     * 预打包被跳过之后 dev 首屏会慢一截，而且报错指向 vendor 里的第三方代码，
     * 看起来像本项目坏了。只认根入口即可。
     *
     * ⚠️ 这条注释本身踩过一个坑：把「通配符」原样写进块注释里（星号加斜杠），
     *    会当场把注释关掉，后面半段被当成代码解析，vite.config.ts 直接
     *    esbuild 语法报错，而且报的行号落在注释里的引号上，完全看不出成因。
     *    描述这个通配符时不能写出它本身。
     */
    entries: ["index.html", "react-preview.html"],
  },
  /**
   * ⚠️ 必须显式忽略 `.workbuddy/`。
   *
   * 那是**浏览器自动化工具落在仓库目录里的 Chrome profile**（cdp-profile + shots，
   * 实测 7.6MB）。它跟本项目毫无关系，却被 Vite 的监听器当成源码的一部分：
   * Chrome 运行时 SQLite 的 `Cookies`/`History` 等文件是**排他锁**，
   * 一被占用监听器就抛
   *   `EBUSY: resource busy or locked, watch '…/.workbuddy/cdp-profile/Default/Network/Cookies'`
   * 而这个 error 事件在 FSWatcher 上是**未捕获**的 —— 它会**直接把 dev server 整个带崩**
   * （实测：`[ELIFECYCLE] Command failed with exit code 1`，整个进程退出）。
   *
   * ⚠️ 症状具有欺骗性：崩溃行号指向一个**毫不相关的文件**
   * （那次指向 `.workbuddy/…/Cookies`，上一次指向 `src/lib/ruler.ts`），
   * 让人以为是自己的代码写坏了。日志里真正该看的是**最后那个 `EBUSY`**。
   *
   * 顺带：`server.watch.ignored` 同时作用于 HMR 轮询，比 `fs.watch` 的原生排除更可靠。
   */
  server: {
    // Tauri 的 devUrl 必须与这里的监听地址一致。
    // 之前写成 host:"127.0.0.1" 而 devUrl 是 localhost —— 首屏能连上，
    // 但 HMR 的 websocket 握手跨了 host，**热更新静默失效**：
    // 改了前端代码，窗口里什么都没变，很容易误判成"改错了地方"。
    // strictPort 同理：自动 +1 会让 tauri 仍连 5178，表现为「启动了但白屏」。
    port: 5178,
    strictPort: true,
    watch: { ignored: ["**/.workbuddy/**", "**/dist/**", "**/.git/**", "**/src-tauri/**", "**/vendor/**"] },
  },
})
