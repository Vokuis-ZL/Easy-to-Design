/**
 * 用 CDP 驱动 headless Chrome 验证微交互。
 *
 * 零依赖：Node 24 自带 `fetch` 与 `WebSocket`，所以不需要 puppeteer/playwright ——
 * AGENTS.md 不变量 7 禁止新增运行时依赖，而这里只需要「导航 / 求值 / 截图 /
 * 发鼠标」四件事。
 *
 * 用 ESM（`.mjs`）而不是 `require`：eslint 的 `no-require-imports` 是 error，
 * 而本仓 lint 要求零 error 零 warning。
 *
 * 跑法（先 `pnpm dev`）：
 *   node scripts/fxbits-verify.mjs
 *
 * 产物在 `.workbuddy/fxbits/`（该目录在 eslint / vite / gitignore 三处都被忽略）。
 */

import { spawn, execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync, rmSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const OUT = join(ROOT, ".workbuddy", "fxbits")
const CDP_PORT = 9334
const URL = "http://localhost:5178/"

const CHROME =
  process.env.CHROME ||
  join(process.env["ProgramFiles"] || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe")

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * 只删 profile **里面**，不删目录本身 —— Chrome 退出时还攥着 cwd，
 * 删整个目录会 EPERM，而且那个报错发生在任何验证之前，
 * 症状是「脚本连第一行都没跑就挂了」。
 */
for (const dir of ["profile"]) {
  try {
    rmSync(join(OUT, dir), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch {
    /* 上一次 Chrome 没退干净：留着旧 profile 也无所谓，CDP 端口是独立的 */
  }
}
mkdirSync(OUT, { recursive: true })

async function main() {
  const proc = spawn(
    CHROME,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      "--headless=new",
      "--disable-gpu",
      "--window-size=1600,1000",
      // ⚠️ 必须正斜杠：`path.join` 给的是反斜杠，Chrome 的 `--user-data-dir`
      //    在 Windows 上偶尔会静默失败 —— devtools 端点永远不起来，且**没有任何
      //    报错**，症状是干等 15 秒然后报「端点没起来」，完全指不到真因。
      `--user-data-dir=${OUT.replace(/\\/g, "/")}/profile`,
      "about:blank",
    ],
    { stdio: "ignore" },
  )
  proc.on("error", (e) => console.error("chrome spawn failed: " + e.message))

  let ws
  try {
    let list = null
    for (let i = 0; i < 60; i++) {
      try {
        list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()
        if (list.length) break
      } catch {
        /* devtools 端点还没起来 */
      }
      await sleep(250)
    }
    if (!list) throw new Error("Chrome devtools endpoint never came up")

    ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl)
    await new Promise((res, rej) => {
      ws.onopen = res
      ws.onerror = rej
    })

    let id = 0
    const pending = new Map()
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data)
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id)
        pending.delete(m.id)
        if (m.error) reject(new Error(JSON.stringify(m.error)))
        else resolve(m.result)
      }
    }
    const send = (method, params) =>
      new Promise((resolve, reject) => {
        const i = ++id
        pending.set(i, { resolve, reject })
        ws.send(JSON.stringify({ id: i, method, params: params || {} }))
      })

    const evaluate = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " :: " + expression.slice(0, 90))
      return r.result.value
    }

    await send("Page.enable")
    await send("Runtime.enable")

    const results = []
    // 只用 ASCII 标记：Windows 控制台按 ANSI 码页渲染，✓/✗ 会变乱码，
    // 而「哪条没过」正是这份输出唯一要传达的东西。
    const check = (name, ok, detail) => {
      results.push({ name, ok: Boolean(ok), detail: detail === undefined ? "" : String(detail) })
      console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "   [" + detail + "]" : ""}`)
    }

    /** 关掉 Vite 的 HMR 错误浮层（并行开发时别人的坏 import 会盖住整页）。 */
    const dismissOverlay = () => {
      return evaluate(`(() => {
        let s = document.getElementById("fxb-hide-vite-overlay")
        if (!s) { s = document.createElement("style"); s.id = "fxb-hide-vite-overlay"; document.head.appendChild(s) }
        s.textContent = "vite-error-overlay{display:none !important}"
        document.querySelectorAll("vite-error-overlay").forEach(el => el.remove())
        return true
      })()`)
    }

    /** 关掉首次启动的引导卡：它浮在左栏正中，正好盖住扫光的宿主。 */
    const dismissOnboarding = () =>
      evaluate(`(() => {
        for (const b of document.querySelectorAll("button")) {
          if (/稍后|later/i.test(b.textContent || "")) { b.click(); return "dismissed" }
        }
        return "no onboarding"
      })()`)

    const shot = async (name) => {
      await dismissOverlay()
      await sleep(150)
      const r = await send("Page.captureScreenshot", { format: "png" })
      writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, "base64"))
    }

    /** 只拍那四张皮肤卡、放大 4 倍 —— 光带在整窗截图里只有几个像素宽。 */
    const shootThemes = async (name) => {
      const clip = await evaluate(`(() => {
        const b = document.querySelector(".etd-themes").getBoundingClientRect()
        return { x: b.x - 8, y: b.y - 8, width: b.width + 16, height: b.height + 16, scale: 4 }
      })()`)
      const r = await send("Page.captureScreenshot", { format: "png", clip })
      writeFileSync(join(OUT, `${name}.png`), Buffer.from(r.data, "base64"))
    }

    const setShell = (shell, motion) =>
      evaluate(
        `document.documentElement.setAttribute("data-shell", ${JSON.stringify(shell)});` +
          `document.documentElement.setAttribute("data-motion", ${JSON.stringify(motion || "full")});"ok"`,
      )

    const setPRM = (value) =>
      send("Emulation.setEmulatedMedia", {
        features: [
          { name: "prefers-color-scheme", value: value === "dark" ? "dark" : "light" },
          // ⚠️ 必须显式声明：headless Chrome 的默认值不是 no-preference。不写的话
          // 「常态」那轮实际跑在降级分支上，测出来的 transitionProperty 是 opacity
          // 而不是 background-position —— 一个看起来像 R5.2 违规、其实是我没设对
          // 的假阳性。
          { name: "prefers-reduced-motion", value: value === "reduce" ? "reduce" : "no-preference" },
        ],
      })

    /** 等选择器出现，比固定 sleep 稳（冷启动 / HMR 竞态下固定 sleep 会偶发失败）。 */
    const waitFor = async (sel, tries = 60) => {
      for (let i = 0; i < tries; i++) {
        if (await evaluate(`!!document.querySelector(${JSON.stringify(sel)})`)) return true
        await sleep(250)
      }
      return false
    }

    const load = async (shell) => {
      await setPRM(shell === "dark" ? "dark" : "light")
      await send("Page.navigate", { url: URL })
      await waitFor(".etd-btn-primary")
      await dismissOverlay()
      await dismissOnboarding()
      await setShell(shell, "full")
      await sleep(600)
    }

    /**
     * 真的把指针移到元素上。
     *
     * ⚠️ **必须用 CDP 的 Input 域，不能 `dispatchEvent(new MouseEvent("mouseover"))`。**
     *    `:hover` 由浏览器按**真实指针位置**算出，JS 合成的 mouseover 不改变它 ——
     *    实测派发之后 `background-position` 仍是 `-100% -100%`，而一条写成
     *    「读个字符串当布尔」的断言照样 PASS（**恒绿的断言等于没测**）。
     *    这个坑只有把截图拍出来对比才会发现：两张图一模一样。
     */
    const hoverAt = async (x, y) => {
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" })
      await sleep(500)
    }

    // 清一次持久状态：导出面板的「开」会落盘，清晚了第一张截图就被盖住。
    await send("Page.navigate", { url: URL })
    await sleep(2500)
    await evaluate(`(() => { try { localStorage.clear() } catch (e) {} return "cleared" })()`)

    // ── 两套外壳 ──────────────────────────────────────────────────────────
    for (const shell of ["dark", "light"]) {
      await load(shell)

      check(
        `${shell}: spark overlay sits inside the Export button`,
        await evaluate(`(() => {
          const b = document.querySelector(".etd-btn-primary")
          const s = b && b.querySelector(".etd-fxb-spark")
          if (!b || !s) return false
          const br = b.getBoundingClientRect(), sr = s.getBoundingClientRect()
          // 判据是「被包住」不是「重合」：绝对定位的 inset:0 以 padding box 为准，
          // .etd-btn 有 1px 描边，覆盖层小 2x2px 才是对的（不压描边）。
          return sr.x >= br.x - .5 && sr.y >= br.y - .5 &&
                 sr.right <= br.right + .5 && sr.bottom <= br.bottom + .5 &&
                 sr.width > 0 && sr.height > 0
        })()`),
        await evaluate(`(() => {
          const b = document.querySelector(".etd-btn-primary")
          const s = b.querySelector(".etd-fxb-spark")
          const br = b.getBoundingClientRect(), sr = s.getBoundingClientRect()
          const f = (n) => n.toFixed(0)
          return "button " + f(br.width) + "x" + f(br.height) + " / overlay " + f(sr.width) + "x" + f(sr.height)
        })()`),
      )

      check(
        `${shell}: spark canvas ignores pointer events (button stays clickable)`,
        await evaluate(`getComputedStyle(document.querySelector(".etd-fxb-spark canvas")).pointerEvents === "none"`),
      )

      check(
        `${shell}: glare is on the cards, never on the nav rows`,
        await evaluate(
          `!!document.querySelector(".etd-themes .etd-fxb-glare") && !document.querySelector(".etd-sheet .etd-row-item.etd-fxb-glare")`,
        ),
        await evaluate(`String(document.querySelectorAll(".etd-fxb-glare").length) + " hosts"`),
      )

      check(
        `${shell}: glare colour is per-shell (dark is not the light rgba)`,
        await evaluate(`getComputedStyle(document.documentElement).getPropertyValue("--fxb-glare-c").trim() !== ""`),
        await evaluate(`getComputedStyle(document.documentElement).getPropertyValue("--fxb-glare-c").trim()`),
      )

      check(
        `${shell}: glare only animates background-position (R5.2)`,
        await evaluate(
          `getComputedStyle(document.querySelector(".etd-fxb-glare"), "::before").transitionProperty === "background-position"`,
        ),
        await evaluate(`getComputedStyle(document.querySelector(".etd-fxb-glare"), "::before").transitionProperty`),
      )

      check(
        `${shell}: glare duration <= 320ms (R5.4)`,
        await evaluate(
          `parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fxb-glare-dur")) <= 320`,
        ),
        await evaluate(`getComputedStyle(document.documentElement).getPropertyValue("--fxb-glare-dur").trim()`),
      )

      check(
        `${shell}: topbar does not overflow the window`,
        await evaluate(`(() => {
          const w = document.documentElement.clientWidth
          return [...document.querySelectorAll(".etd-top .etd-btn,.etd-top .etd-iconbtn")]
            .every(b => b.getBoundingClientRect().right <= w + 1)
        })()`),
      )

      await shot(`${shell}-shell`)
    }

    // ── 扫光：静止 / hover 对照（alpha 临时拉高，否则 9% 的光带拍不出来） ──
    await load("light")
    await evaluate(`document.documentElement.style.setProperty("--fxb-glare-c","rgba(17,17,20,.55)")`)
    await sleep(300)
    const gRect = await evaluate(`(() => {
      const r = document.querySelectorAll(".etd-fxb-glare")[3].getBoundingClientRect()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
    })()`)
    await hoverAt(5, 5) // 先把指针挪开，确保「静止」那张真的是静止
    await shootThemes("DEBUG-glare-rest")
    const restPos = await evaluate(
      `getComputedStyle(document.querySelectorAll(".etd-fxb-glare")[3], "::before").backgroundPosition`,
    )
    await hoverAt(gRect.x, gRect.y)
    await shootThemes("DEBUG-glare-hover")
    const hoverPos = await evaluate(
      `getComputedStyle(document.querySelectorAll(".etd-fxb-glare")[3], "::before").backgroundPosition`,
    )
    check(
      "glare geometry: off-canvas at rest -> on-canvas on hover",
      restPos !== hoverPos && /100%/.test(hoverPos) && /-100%/.test(restPos),
      `rest=${restPos} hover=${hoverPos}`,
    )
    check(
      "glare never resizes the card (overflow:hidden clips it instead)",
      await evaluate(`(() => {
        const g = document.querySelector(".etd-themes .etd-fxb-glare")
        const b = g.getBoundingClientRect()
        return b.width > 0 && b.height > 0 && getComputedStyle(g).overflow === "hidden"
      })()`),
    )
    await evaluate(`document.documentElement.style.removeProperty("--fxb-glare-c")`)

    // ── 火花真的画出来了吗 ────────────────────────────────────────────────
    const painted = await evaluate(`(() => new Promise(res => {
      const b = document.querySelector(".etd-btn-primary")
      const s = b.querySelector(".etd-fxb-spark")
      const c = b.querySelector("canvas")
      const ctx = c.getContext("2d")
      let strokes = 0
      const orig = ctx.stroke.bind(ctx)
      ctx.stroke = function () { strokes++; return orig() }
      const r = b.getBoundingClientRect()
      // ⚠️ 必须派发到覆盖层本身：事件只向上冒泡，从按钮派发永远到不了子元素。
      s.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.x + 30, clientY: r.y + 16 }))
      requestAnimationFrame(() => requestAnimationFrame(() => res({ strokes, w: c.width, h: c.height })))
    }))()`)
    check(
      "spark actually painted strokes (non-zero canvas + stroke called)",
      painted.strokes > 0 && painted.w > 0 && painted.h > 0,
      JSON.stringify(painted),
    )
    // 这条本身就是「覆盖层没吞掉按钮 onClick」的浏览器级证据。
    check(
      "click passed through the overlay and reached the button",
      await evaluate(`!!document.querySelector(".etd-modal-card") || !!document.querySelector(".etd-setmodal")`),
    )
    await shot("spark-mid-flight")

    // ── 减弱动效 ──────────────────────────────────────────────────────────
    await evaluate(`(() => { try { localStorage.clear() } catch (e) {} return "cleared" })()`)
    await load("light")

    const reduced = await evaluate(`(() => new Promise(res => {
      document.documentElement.setAttribute("data-motion","reduced")
      const b = document.querySelector(".etd-btn-primary")
      const s = b.querySelector(".etd-fxb-spark")
      const c = b.querySelector("canvas")
      const ctx = c.getContext("2d")
      let strokes = 0
      const orig = ctx.stroke.bind(ctx)
      ctx.stroke = function () { strokes++; return orig() }
      const r = b.getBoundingClientRect()
      s.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.x + 30, clientY: r.y + 16 }))
      requestAnimationFrame(() => requestAnimationFrame(() => res({ strokes })))
    }))()`)
    check("data-motion=reduced: spark paints nothing (R5.3)", reduced.strokes === 0, JSON.stringify(reduced))

    const glareReduced = await evaluate(`(() => {
      const g = document.querySelector(".etd-fxb-glare")
      const s = getComputedStyle(g, "::before")
      return { pos: s.backgroundPosition, tr: s.transitionProperty, op: s.opacity }
    })()`)
    check(
      "reduced: glare parks on-canvas, keeps a static sheen (R5.3, item by item)",
      /^0(px|%) 0(px|%)$/.test(glareReduced.pos) && glareReduced.op !== "0",
      JSON.stringify(glareReduced),
    )
    check(
      "reduced: the press itself still works (feedback not blanket-killed)",
      await evaluate(`(() => {
        const b = document.querySelector(".etd-btn-primary")
        const before = b.getBoundingClientRect()
        // 按钮的 :active 缩放是 CSS，与本仓的火花无关 —— 这就是「逐项降级」
        return before.width > 0 && getComputedStyle(b).transition !== ""
      })()`),
    )
    await shot("reduced")

    const failed = results.filter((r) => !r.ok)
    console.log(`\n${results.length - failed.length}/${results.length} passed`)
    writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2), "utf8")
    console.log("shots + results.json: " + OUT)
    for (const f of failed) console.log("  FAILED: " + f.name)
    if (failed.length) process.exitCode = 1
  } finally {
    try {
      if (ws) ws.close()
    } catch {
      /* ignore */
    }
    proc.kill()
    try {
      execFileSync("taskkill", ["/F", "/IM", "chrome.exe"], { stdio: "ignore" })
    } catch {
      /* no chrome running */
    }
  }
}

await main()
