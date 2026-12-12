/**
 * 预览页运行时（Vite 的第二个入口，配套 `react-preview.html`）。
 *
 * 这一页**不 import 主应用的任何东西**：没有 `styles.css`、没有 store、没有 g11n。
 * 它的全部职责是：收一段 TSX → sucrase 转译 → 挂 React root → 把错误与内容高度回传父页面。
 *
 *  样式不泄漏靠的是「独立文档」，不是 `<style>` 技巧：主文档的令牌若进来，
 * 预览出来的就不是用户写的那段代码了（AGENTS.md：画布上必须原样渲染自己的代码）。
 */
import { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as React from "react";
import * as JsxRuntime from "react/jsx-runtime";
import { compileTsx } from "./compile";

const HOST = document.getElementById("root");
if (!HOST) throw new Error("react-preview: #root 没了");

/**
 * iframe 里能提供的模块表。`react/jsx-runtime` 只有 `jsxRuntime: "automatic"` 时才会被 require，
 * 但列在这儿没有成本 —— 免得哪天切过去才发现少一条分支。
 */
const MODULES: Record<string, unknown> = {
  react: React,
  "react/jsx-runtime": JsxRuntime,
  "react/jsx-dev-runtime": JsxRuntime,
};

/**  边界错误必须**回传**：父页面要显示一行红字，而不是一个空白框。 */
class Boundary extends Component<{ children: ReactNode; onError: (m: string) => void }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(err: Error, info: ErrorInfo) {
    this.props.onError((err && err.message ? err.message : String(err)) + (info.componentStack || ""));
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function post(msg: { type: "ready" | "ack" | "error" | "size"; message?: string; height?: number }) {
  // 父页面是 `sandbox="allow-scripts"` 的不透明源，目标 origin 只能是 "*"。
  parent.postMessage({ __etd: true, ...msg }, "*");
}

let root: Root | null = null;

/**
 * 换源码 = **先 unmount 再挂新 root**，绝不在同一棵树里热替换。
 * 第三方 demo 的 `useEffect` 清理普遍不干净，热替换会把上一份的定时器 / 监听器
 * 泄漏进下一份，表现为「改一次代码，动效跑得越来越快」这种没法查的问题。
 */
function show(node: ReactNode) {
  if (root) {
    root.unmount()
    root = null
  }
  root = createRoot(HOST!)
  root.render(node)
}

function render(code: string) {
  const out = compileTsx(code);
  if (out.error !== null) {
    show(<p style={{ margin: 0, font: "12px/1.5 ui-monospace, monospace", color: "#b3261e", whiteSpace: "pre-wrap" }}>{out.error}</p>)
    post({ type: "error", message: out.error })
    return;
  }
  let def: unknown = null;
  try {
    // `imports` 转译把源码变成 CJS 形状，所以这里用 `exports.default` 取 default；
    // `React` 作为参数注入 —— 没写 `import React` 的 demo 也能编出 `React.createElement`。
    const run = new Function("React", "exports", "require", "__ETD_RENDER__", out.js) as (
      r: unknown,
      e: Record<string, unknown>,
      q: (id: string) => unknown,
      done: (v: unknown) => void,
    ) => void;
    run(React, {}, (id) => {
      const m = MODULES[id];
      if (!m) throw new Error("缺少依赖：" + id);
      return m;
    }, (v) => {
      def = v;
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    post({ type: "error", message })
    show(<p style={{ margin: 0, font: "12px/1.5 ui-monospace, monospace", color: "#b3261e", whiteSpace: "pre-wrap" }}>{message}</p>)
    return;
  }
  if (typeof def !== "function" && typeof def !== "object") {
    const message = "这段源码没有 export default —— 画布上渲染的是一个组件。";
    post({ type: "error", message })
    show(<p style={{ margin: 0, font: "12px/1.5 ui-monospace, monospace", color: "#b3261e" }}>{message}</p>)
    return;
  }
  const Comp = def as React.ComponentType;
  show(
    <Boundary onError={(m) => post({ type: "error", message: m })}>
      <Comp />
    </Boundary>,
  );
  post({ type: "ack" })
}

window.addEventListener("message", (e: MessageEvent) => {
  const d = e.data as { __etd?: boolean; type?: string; code?: string } | null;
  if (!d || d.__etd !== true || d.type !== "render") return;
  render(typeof d.code === "string" ? d.code : "");
});

// 父页面可能在 iframe 的模块脚本跑完之前就 post 了（模块脚本是 deferred 的）。
// 这条 `ready` 让它知道这一页活着，并补发一次源码。
post({ type: "ready" });
