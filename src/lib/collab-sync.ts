/**
 * 画布 ⇄ 房间的双向同步。
 *
 * ## 为什么不是「再抄一份协议」
 *
 * 消息形状与八个 command 全在 `components/collab/protocol.ts`（与 `collab.rs` 逐字对齐），
 * 这里只做三件那边**故意不做**的事：去抖、挡回声、决定远端改动怎么落到本地 store。
 *
 * ## 线上真实的三种消息（抄自 `collab.rs`，不是抄自 TS 注释）
 *
 * · `patch` —— `{"t":"patch","page":<当前屏 id>,"pages":<整份 Page[]>,"seq":N,"from":"c1","fromName":"ann"}`
 * · `act`   —— `{"t":"act","page":<屏 id>,"what":"add|remove|switch","seq":N,"from":…,"fromName":…}`
 * · `doc`   —— `{"t":"doc","to":"<peer id>","pages":<整份 Page[]>,"seq":N,"from":…,"fromName":…}`
 *
 *  `doc` 在 Rust 里**只能点对点**：`dispatch_local` / `on_line` 都在 `to` 为空时直接丢掉。
 * 所以「全房间广播一份完整文档」只能用 `patch` —— `pages` 对 Rust 是**不透明**的
 * （collab.rs 头注释：「Rust 什么都不知道」），它只管盖章和转发。
 * 于是两种消息在本文件里是同一条路径：都把 `pages` 当成**整份页面表**。
 *
 * ## 冲突策略：last-write-wins，不合并
 *
 * `collab.rs` 头部写明「它对**内容**没有权威性，两个人改同一个组件是静默的
 * last-write-wins」。前端要做的不是发明第二套合并算法（那必然与 Rust 的真相分叉），
 * 而是**让用户知道这一下不是他自己干的**：远端覆盖前给一次 toast。
 *
 * ## 远端改动**不进**本地撤销栈
 *
 * store 里 `begin()` 才是压撤销栈的那一步（`commit` / `setDoc` 都不会）。
 * 这里**故意不调** `begin()`：撤销栈里装的是「用户自己的意图」，
 * 混进别人的操作会让 Ctrl+Z 变得不可预测（按一下回到一个自己从没做过的状态）。
 * 远端覆盖是**换掉真相**，不是「用户改了一下」。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "../store/context";
import { useToast } from "../components/toast-context";
import { useG11n } from "../components/g11n-context";
import {
  collabSend,
  collabState,
  isRelay,
  useCollabFeed,
  type CollabMember,
  type CollabMessage,
  type CollabState,
} from "../components/collab/protocol";
import { applyPresence, setPresenceRoom } from "./presence";
import type { Doc, Page } from "../types";

/**
 * 尾沿去抖。文档每敲一个字就变一次，逐次发包会把 Rust 的 16MiB 帧上限打爆 ——
 * 一屏带内嵌 HTML 的工程全量就有几百 KB。
 */
const SEND_MS = 250;

/** toast 限流：对方连续操作时别把自己的界面糊满提示。 */
const TOAST_MS = 2200;
const TOAST_EVERY = 2600;

// ---------------------------------------------------------------- 会话状态（模块级）

type Listener = () => void;

/**
 * 「我有没有在房间里」放**模块级**而不是组件 state：
 * `collab_state` 是 command（一次性返回），不是事件，浮层关掉再打开时答案在 Rust 那边。
 * AGENTS.md「组件会卸载的状态」同款。
 */
let cached: CollabState | null = null;
const listeners = new Set<Listener>();

function setCached(next: CollabState): void {
  cached = next;
  for (const l of Array.from(listeners)) l();
}

/** 当前会话（未问过 Rust 时是 `null`）。 */
export function collabStatus(): CollabState | null {
  return cached;
}

/** 订阅会话变化，返回退订函数。 */
export function onCollabStatus(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** 拉一次权威答案（Rust 侧的唯一真相）并广播给订阅者。 */
export async function refreshCollabStatus(): Promise<CollabState | null> {
  try {
    const s = await collabState();
    setCached(s);
    return s;
  } catch {
    return null;
  }
}

/** 只改一个字段。`cached` 还没问过 Rust 时不动 —— 别拿半份假状态驱动界面。 */
function patchStatus(next: Partial<CollabState>): void {
  if (cached) setCached({ ...cached, ...next });
}

/** 房主改了我的权限。降级成 viewer 要立刻生效，否则下一帧还在往房里发包。 */
export function setCollabRole(role: string): void {
  patchStatus({ role });
}

export function setCollabMembers(members: CollabMember[]): void {
  patchStatus({ members });
}

/** 测试复位：模块级状态跨用例污染过一次就够了。 */
export function resetCollabStatus(): void {
  cached = null;
  listeners.clear();
}

/**
 * 我该不该往房间里发东西？
 *
 * 房主**不发** —— Rust 的 `dispatch_local` 就是文档的权威出处，角色的 `allowed()`
 * 也只对 TCP 进来的房客判定。房客只有 `editor` 能发（viewer 只放行 `act` / `ping`）。
 */
export function isCollabSender(s: CollabState | null): boolean {
  return !!s && s.joined && s.role === "editor";
}

// ---------------------------------------------------------------- 页面表

/** 结构变了才算「动作」：加屏 / 删屏 / 切屏。纯属性编辑由 `patch` 承载，一条 `act` 就够。 */
function structural(before: { n: number; page: string }, d: Doc): string {
  if (d.pages.length !== before.n) return d.pages.length > before.n ? "add" : "remove";
  if (d.activePage !== before.page) return "switch";
  return "";
}

function pageOf(pages: unknown[], id: string): string {
  return pages.some((p) => (p as Page)?.id === id) ? id : (pages[0] as Page)?.id || "";
}

/** 远端来的 `pages` 能不能用：至少得有屏，且每屏得有 id（id 是画布一切引用的锚）。 */
function usable(pages: unknown): pages is Page[] {
  return Array.isArray(pages) && pages.length > 0 && pages.every((p) => typeof (p as Page)?.id === "string");
}

// ---------------------------------------------------------------- hook

/** 挂在常驻挂载点上（`Palette` 顶层调一次）。返回 void：它只做副作用。 */
export function useCollabSync(): void {
  const { doc, setDoc } = useStore();
  const toast = useToast();
  const { t } = useG11n();
  const [status, setStatus] = useState<CollabState | null>(collabStatus);

  /**
   * 事件回调必须**恒定引用**：`useCollabFeed` 按引用换订阅，
   * 而 doc 每敲一个字就换一个 —— 直接闭包捕获会变成「每敲一个字重新 listen 一次」。
   */
  const box = useRef({ doc, setDoc, toast, t });
  // 写在效果里而不是 render 里：render 阶段读 ref 是 React 明令禁止的（`react-hooks/refs`），
  // 而这里是「每次渲染后刷新一次」—— 对事件回调来说两者等价（回调总在渲染之后才跑）。
  useEffect(() => {
    box.current = { doc, setDoc, toast, t };
  });

  /** 远端改动落到本地后，那一次 doc 变化是**回声**，不能再发出去。 */
  const echo = useRef<Doc | null>(null);
  /** 上一次发出去的页面表形状，用来认「结构性动作」。 */
  const shape = useRef<{ n: number; page: string } | null>(null);
  const lastToast = useRef(0);

  useEffect(() => onCollabStatus(() => setStatus(collabStatus())), []);

  /**
   * 「我在不在房间里」推给在场层。房主（`hosting`）与房客（`joined`）都要推：
   * 前者走 `dispatch_local`，后者写 socket，两条路都能到别人那儿。
   */
  useEffect(() => {
    setPresenceRoom(!!status && (status.hosting || status.joined), {
      name: status?.name ?? "",
      role: status?.role ?? "",
    });
  }, [status]);

  useEffect(() => {
    void refreshCollabStatus();
  }, []);

  // ── 远端 → 本地
  const applyRemote = useCallback((pages: unknown, who: string, kind: string) => {
    if (!usable(pages)) return;
    const cur = box.current.doc;
    const next: Doc = {
      ...cur,
      pages,
      activePage: pageOf(pages, cur.activePage),
      // 选中的组件可能已经不在了（对方删屏 / 删块），留着就是悬空引用
      selected: "",
    };
    echo.current = next;
    box.current.setDoc(next);
    const now = Date.now();
    if (now - lastToast.current > TOAST_EVERY) {
      lastToast.current = now;
      box.current.toast.show((who ? who + " " : "") + box.current.t("collab.op." + kind), "warn", TOAST_MS);
    }
  }, []);

  const onMsg = useCallback(
    (m: CollabMessage) => {
      // 「我还在不在房间里」只有 Rust 知道：这几种消息之后必须重问一次。
      if (m.t === "welcome" || m.t === "denied" || m.t === "kicked" || m.t === "closed") {
        void refreshCollabStatus();
        return;
      }
      if (m.t === "role") {
        setCollabRole(m.role);
        return;
      }
      if (m.t === "members") {
        setCollabMembers(m.members);
        return;
      }
      if (m.t === "presence") {
        // 在场层自己的消息。`from` 是 Rust 盖的章，比消息里自报的 id 可信。
        applyPresence(m.from ?? "", m);
        return;
      }
      if (m.t === "sync") {
        // 新人到了。文档在前端（Rust 不认识 Doc），所以由**房主前端**回答一份点对点的 `doc`。
        const d = box.current.doc;
        void collabSend({ t: "doc", to: m.peer, pages: d.pages });
        return;
      }
      // `act` 只是给操作流看的（谁在加屏 / 切屏），不携带内容，不落画布。
      if (isRelay(m) && m.t !== "act") applyRemote(m.pages, m.fromName || m.from, m.t);
    },
    [applyRemote],
  );

  useCollabFeed(onMsg);

  // ── 本地 → 远端
  useEffect(() => {
    if (!isCollabSender(status)) return;
    if (echo.current === doc) {
      echo.current = null;
      return;
    }
    const timer = setTimeout(() => {
      const before = shape.current ?? { n: doc.pages.length, page: doc.activePage };
      shape.current = { n: doc.pages.length, page: doc.activePage };
      void collabSend({ t: "patch", page: doc.activePage, pages: doc.pages });
      const what = structural(before, doc);
      if (what) void collabSend({ t: "act", page: doc.activePage, what });
    }, SEND_MS);
    return () => clearTimeout(timer);
  }, [doc, status]);
}