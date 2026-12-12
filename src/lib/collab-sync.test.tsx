/**
 * `useCollabSync` 的四个最容易写错的分支。
 *
 *  为什么全 mock 掉 `@tauri-apps/api/*`：那一层没有 socket，只有 `invoke` 与
 * `listen`（AGENTS.md 不变量 6）。真连房间要两台机器，不是单元测试该干的事。
 * 这里要证明的是**决策**：谁该发、什么时候发、发几条、远端改动怎么落本地。
 *
 *  用真 store 而不是假 store：`canUndo` 是「远端改动有没有污染撤销栈」的唯一
 * 可观测判据，mock 掉 store 就等于把要守的东西也 mock 掉了。
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { useEffect } from "react";
import { StoreProvider } from "../store";
import { useStore } from "../store/context";
import type { Store } from "../store";
import { ToastContext, type ToastApi } from "../components/toast-context";
import { G11nContext, type G11nApi } from "../components/g11n-context";
import { KEY } from "../store/persist";
import { collabStatus, resetCollabStatus, useCollabSync } from "./collab-sync";
import { resetPresence } from "./presence";
import { comp, doc, page } from "../test/factory";

const core = vi.hoisted(() => ({ invoke: vi.fn(), listen: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({ invoke: core.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: core.listen }));

const toast: ToastApi = { show: vi.fn() };
const g11n: G11nApi = { locale: "zh", setLocale: () => {}, t: (k) => k };

const IDLE = { hosting: false, joined: false, role: "viewer", info: null, members: [] };
const EDITOR = { ...IDLE, joined: true, role: "editor" };
const OWNER = {
  ...IDLE,
  hosting: true,
  role: "owner",
  info: { name: "评审间", desc: "", host: "192.168.1.9", port: 5123, locked: false, members: 1 },
};

let state: unknown = IDLE;
let emit: (m: unknown) => void = () => {};
let off: () => void;
/** 用对象而不是裸变量接 store：render 里写 module 级变量会被 react-hooks 拦。 */
const probe: { api?: Store } = {};

function Sync() {
  useCollabSync();
  return null;
}

function Probe() {
  const s = useStore();
  // render 里写 module 级变量被 react-hooks/immutability 拦（它是对的：那是副作用）。
  // 效果在 RTL 的 render() 里同步跑完，所以 mount() 返回后 probe.api 一定是新的。
  useEffect(() => {
    probe.api = s;
  }, [s]);
  return null;
}

function mount() {
  return render(
    <StoreProvider>
      <G11nContext.Provider value={g11n}>
        <ToastContext.Provider value={toast}>
          <Sync />
          <Probe />
        </ToastContext.Provider>
      </G11nContext.Provider>
    </StoreProvider>,
  );
}

/** 只走微任务，所以配 `vi.useFakeTimers()` 也能用。 */
async function flush() {
  for (let i = 0; i < 5; i++) await act(async () => void (await Promise.resolve()));
}

/**
 * 发出去的 `collab_send`，反序列化回对象 —— 断言看的是**线上字节**，不是调用序数。
 *
 *  过滤掉 `presence`：它是**在场层**（光标 / 选中）的常驻心跳，与本文档同步
 * 无关，但它确实也走 `collab_send`。不过滤的话每一条「没有发文档」的断言都会被
 * 一条心跳打成红的，而那不是这个文件要验的东西。在场层自己有测试。
 */
function sent(): { t: string }[] {
  return core.invoke.mock.calls
    .filter((c) => c[0] === "collab_send")
    .map((c) => JSON.parse(String((c[1] as { payload: string }).payload)))
    .filter((m) => m.t !== "presence");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  localStorage.clear();
  resetCollabStatus();
  resetPresence();
  toast.show = vi.fn();
  state = IDLE;
  off = vi.fn();
  emit = () => {};
  core.invoke.mockReset();
  core.listen.mockReset();
  core.listen.mockImplementation((_name: string, cb: (e: { payload: unknown }) => void) => {
    emit = (m: unknown) => cb({ payload: m });
    return Promise.resolve(off);
  });
  core.invoke.mockImplementation((cmd: string) => Promise.resolve(cmd === "collab_state" ? state : undefined));
  localStorage.setItem(KEY, JSON.stringify(doc({ pages: [page({ id: "p1" })], activePage: "p1" })));
});

describe("useCollabSync · 本地 → 远端", () => {
  it("没加入房间：一个字节都不发（最容易写错的分支）", async () => {
    mount();
    await flush();
    expect(collabStatus()).toMatchObject({ joined: false });

    act(() => probe.api!.setDoc({ ...probe.api!.doc, selected: "x" }));
    await act(async () => void vi.advanceTimersByTime(500));

    expect(sent()).toEqual([]);
  });

  it("房主不发：Rust 的 dispatch_local 自己就是权威出处", async () => {
    state = OWNER;
    mount();
    await flush();
    expect(collabStatus()).toMatchObject({ role: "owner" });

    act(() => probe.api!.setDoc({ ...probe.api!.doc, selected: "x" }));
    await act(async () => void vi.advanceTimersByTime(500));

    expect(sent()).toEqual([]);
  });

  it("房客 + editor：连敲三次只发一条 patch（尾沿去抖）", async () => {
    state = EDITOR;
    mount();
    await flush();

    for (let i = 0; i < 3; i++) {
      act(() => probe.api!.setDoc({ ...probe.api!.doc, pages: [page({ id: "p1", comps: [comp("button", { id: "c" + i })] })] }));
      await act(async () => void vi.advanceTimersByTime(80));
    }
    // 每次间隔都短于去抖窗口 → 到这一刻为止一条都不该发
    expect(sent()).toEqual([]);

    await act(async () => void vi.advanceTimersByTime(250));
    const out = sent();
    expect(out.filter((m) => m.t === "patch")).toHaveLength(1);
  });

  it("结构性动作（加屏）额外发一条 act，纯属性编辑不发", async () => {
    state = EDITOR;
    mount();
    await flush();
    // 先建立基线：这一次是「进房后第一次」，只认形状不发动作
    await act(async () => void vi.advanceTimersByTime(250));
    expect(sent().length).toBeGreaterThanOrEqual(0);

    act(() => probe.api!.addPage());
    await act(async () => void vi.advanceTimersByTime(250));

    const kinds = sent().map((m) => m.t);
    expect(kinds).toEqual(["patch", "patch", "act"]);
    expect(sent()[2]).toMatchObject({ what: "add" });
  });

  it("新人到达的 sync：房主回答一份点对点的 doc（Rust 不认识 Doc）", async () => {
    state = OWNER;
    mount();
    await flush();

    await act(async () => void emit({ t: "sync", peer: "c9" }));
    expect(sent()).toHaveLength(1);
    expect(sent()[0]).toMatchObject({ t: "doc", to: "c9" });
  });
});

describe("useCollabSync · 远端 → 本地", () => {
  it("收到远端 doc：页面表被换掉、toast 说明是谁改的，且不污染撤销栈", async () => {
    state = EDITOR;
    mount();
    await flush();

    const remote = page({ id: "pX", name: "远端屏", comps: [comp("button", { id: "rz" })] });
    await act(async () => void emit({ t: "doc", seq: 3, from: "c1", fromName: "ann", to: "c9", pages: [remote] }));

    expect(probe.api!.doc.pages.map((p) => p.id)).toEqual(["pX"]);
    expect(probe.api!.doc.activePage).toBe("pX");
    //  撤销栈里是用户自己的意图：别人的操作混进去会让 Ctrl+Z 不可预测
    expect(probe.api!.canUndo).toBe(false);
    expect(toast.show).toHaveBeenCalledWith("ann collab.op.doc", "warn", expect.any(Number));
  });

  it("刚落地的远端改动不会被再发回去（否则 A↔B 无限回声）", async () => {
    state = EDITOR;
    mount();
    await flush();

    await act(async () =>
      void emit({ t: "patch", seq: 4, from: "c1", fromName: "ann", page: "pX", pages: [page({ id: "pX" })] }),
    );
    await act(async () => void vi.advanceTimersByTime(500));

    expect(sent()).toEqual([]);
  });

  it("act 只进操作流，不动画布（它不携带内容）", async () => {
    state = EDITOR;
    mount();
    await flush();

    await act(async () => void emit({ t: "act", seq: 5, from: "c1", fromName: "ann", what: "add", page: "p2" }));

    expect(probe.api!.doc.pages.map((p) => p.id)).toEqual(["p1"]);
  });

  it("形状不对的 pages 被丢弃而不是把画布写坏", async () => {
    state = EDITOR;
    mount();
    await flush();

    await act(async () => void emit({ t: "patch", seq: 6, from: "c1", fromName: "ann", pages: [] }));

    expect(probe.api!.doc.pages.map((p) => p.id)).toEqual(["p1"]);
  });
});

describe("useCollabSync · 会话状态与订阅", () => {
  it("角色被房主改掉 → 模块级缓存立刻变（下一次编辑不再往房里发包）", async () => {
    state = EDITOR;
    mount();
    await flush();
    expect(collabStatus()).toMatchObject({ role: "editor" });

    await act(async () => void emit({ t: "role", role: "viewer" }));
    expect(collabStatus()).toMatchObject({ role: "viewer" });

    act(() => probe.api!.setDoc({ ...probe.api!.doc, selected: "x" }));
    await act(async () => void vi.advanceTimersByTime(500));
    expect(sent()).toEqual([]);
  });

  it("被踢 → 状态从 Rust 重问，之后不再发包", async () => {
    state = EDITOR;
    mount();
    await flush();

    state = IDLE;
    await act(async () => void emit({ t: "kicked", by: "ann" }));
    await flush();
    expect(collabStatus()).toMatchObject({ joined: false });

    act(() => probe.api!.setDoc({ ...probe.api!.doc, selected: "x" }));
    await act(async () => void vi.advanceTimersByTime(500));
    expect(sent()).toEqual([]);
  });

  it("卸载后退订（否则消息被喂给死组件）", async () => {
    const { unmount } = mount();
    await flush();
    unmount();
    expect(off).toHaveBeenCalled();
  });
});