import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { stripTsxMarker } from "../lib/tsx-marker";

/**
 * 在同源 iframe 里跑任意 TSX（`react-preview.html` + sucrase 转译）。
 *
 * ## 为什么默认兜在 iframe 里而不是 `srcdoc`
 *
 * `srcdoc` 继承父页面的 CSP —— `tauri.conf.json` 里写着 `script-src 'self'`，
 * 于是脚本**一行都跑不了**，控件永远空白，只留一个能滚动的壳；控制台里一条错误都没有。
 * 改成真的开一个同源文档后，除了这一层壳，就为嵌入预览付出一份能被破坏宿主页的代码 ——
 * 所以 `sandbox="allow-scripts"` **不给** `allow-same-origin`。
 *
 * ## 为什么不给 `allow-same-origin`
 *
 * 同源 iframe 里的脚本能直接碰 `parent.document`。整个 demo 库要是都这么干，一个
 * 素材就能读走本页数据。而本组件只需要跨源 postMessage 收同源回执，不需要同源权限。
 *
 * ## 标记怎么来的
 *
 * `htmlCode` 以 `TSX_MARKER` 开头 = TSX 源码（走这里），否则维持 `node.tsx` 原有路径
 * （3802 条 galaxy 素材全是 HTML）。见 `lib/tsx-marker.ts`。
 */
/** 发出去 3 秒没回执就显示「预览没起来」—— 空白框是最坏的失败形态 */
const ACK_TIMEOUT = 3000;

export interface ReactPreviewFrameProps {
  /** 带 TSX_MARKER 前缀的 htmlCode，或已剥好的裸 TSX */
  code: string;
  title?: string;
  /** 运行态（`live.live`）才允许鼠标事件，否则点击会穿透去选中组件 */
  live?: boolean;
  borderRadius?: string;
}

export function ReactPreviewFrame({ code, title, live, borderRadius = "0px" }: ReactPreviewFrameProps) {
  const ref = useRef<HTMLIFrameElement | null>(null);
  /** 已经回执过的那份源码。换源码就置空，收到 render-ack 才再置上。 */
  const acked = useRef<string | null>(null);
  const [err, setErr] = useState<{ code: string; msg: string } | null>(null);
  const [dead, setDead] = useState(false);

  const send = useCallback((c: string) => {
    const w = ref.current?.contentWindow;
    if (!w) return;
    w.postMessage({ __etd: true, type: "render", code: stripTsxMarker(c) }, "*");
  }, []);

  // 源码一换就重发一次。`ready` 那条回执也会补发（见下），两者都走同一个 send。
  useEffect(() => {
    acked.current = null;
    send(code);
  }, [code, send]);

  useEffect(() => {
    if (acked.current === code) return;
    const id = window.setTimeout(() => setDead(acked.current !== code), ACK_TIMEOUT);
    return () => window.clearTimeout(id);
  }, [code]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { __etd?: boolean; type?: string; message?: string } | null;
      if (!d || d.__etd !== true) return;
      // 只认自己那个 iframe：一页上可能同时有几十个预览框
      if (!ref.current || e.source !== ref.current.contentWindow) return;
      if (d.type === "ready") {
        // 预览页比父页面的第一次 post 晚到（模块脚本是 deferred 的），补发一次
        if (acked.current !== code) send(code);
        return;
      }
      if (d.type === "ack") {
        acked.current = code;
        setDead(false);
        return;
      }
      if (d.type === "error") setErr({ code, msg: typeof d.message === "string" && d.message ? d.message : "预览出错" });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [code, send]);

  /**
   * 滚动条：**交给浏览器决定**（`overflow:auto` + iframe 钉死在 `100%×100%` 的节点盒上），
   * 不拿 iframe 回传的内容高度去改视口 —— 那是正反馈：内容高 → 视口高 → 内容更高，
   * 永远收敛不了。节点盒本身就是视口，所以拖角 / 换设备天然同步，不需要另算尺寸。
   */
  const box: CSSProperties = { position: "relative", width: "100%", height: "100%", overflow: "auto", borderRadius };
  const frame: CSSProperties = {
    display: "block",
    width: "100%",
    height: "100%",
    border: "none",
    background: "transparent",
    pointerEvents: live ? "auto" : "none",
    borderRadius,
  };
  /** 红字盖在框上：空白框是最坏的失败形态，宁可遮住也要说清哪坏了 */
  const banner: CSSProperties = {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    background: "rgba(255,255,255,.92)",
    color: "#b3261e",
    font: "12px/1.5 ui-monospace, monospace",
    whiteSpace: "pre-wrap",
    overflow: "auto",
  };

  return (
    <div style={box} data-tsx-preview="">
      <iframe ref={ref} title={title || "react preview"} src="./react-preview.html" sandbox="allow-scripts" style={frame} />
      {dead ? <div style={banner}>预览没起来（3 秒无回执）</div> : null}
      {err && err.code === code ? <div style={banner}>{err.msg}</div> : null}
    </div>
  );
}