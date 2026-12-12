/**
 * 灵感库面板 —— **只保留「参考」页签**。
 *
 * ── 为什么只剩一页 ───────────────────────────────────────────────────────
 * 这个面板原本有 7 个页签（动效 / 模板 / 网页模板 / 图标 / 音效 / 品牌 / 参考）。
 * 那些页签的价值是「把素材拖进画布」，但它们的本体要么是别人的成品整页、要么是
 * 付费/视频内容，复刻既失真也越界；同时画布本身已经有插入组件的正路。
 * 于是产品上收窄成一句话：**这里只回答「去哪看」**，不再回答「拿什么用」。
 *
 * 结果就是这一页：一张外链列表（`src/reference/sites.ts`），点一行用系统浏览器打开。
 *
 * ── 删掉了什么（别再把它们加回来）─────────────────────────────────────────
 * 动效库（`src/galaxy` 3802 条 + `src/inspiration` 879 条）、模板、网页模板、
 * 图标、音效、品牌网格，以及它们的收藏 / 标签 / 筛选 / 虚拟滚动 / 详情抽屉 /
 * 拖拽落画布一整套接线。**数据模块本身没有删**：`galaxy` / `inspire` 仍被
 * `node.tsx`（画布渲染）与 `codegen`（导出）用来渲染**已有工程里**的 html 片段 ——
 * 面板不提供入口 ≠ 旧工程里的组件可以不渲染。
 *
 * 因此这里不再 import 任何素材数据，也就不再有「懒加载注册表」这件事：
 * 面板打开时只加载参考列表本身（`LazyReferenceLibrary`）。
 */
import { useEffect } from "react";
import { useG11n } from "./g11n-context";
import { LUCIDE } from "../lucide/icons";
import ReferenceLibraryLazy from "../reference/LazyReferenceLibrary";

function Li({ name, size }: { name: string; size?: number }) {
  const C = LUCIDE[name];
  return C ? <C size={size ?? 14} /> : null;
}

export default function Library({ close }: { close: () => void }) {
  const { t } = useG11n();

  /**
   * Esc 关面板。面板自己收这条键，而不是指望 App 层 ——
   * 参考页签里没有任何「更内层」的浮层要 Esc 先吃，所以这里直接关掉是对的。
   */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="etd-lib" onClick={close}>
      <div className="etd-lib-win" onClick={(e) => e.stopPropagation()}>
        <div className="etd-lib-head">
          <div className="brand">
            <b>{t("library.title")}</b>
          </div>
          {/* 头部是「左 flank / tab / 右 flank」三段：左右两个 flank 都是 `flex:1 1 0`
              （等宽基），tab `flex:0 0 auto`，于是 tab 精确落在头部中轴。
              只剩一个页签时这个结构照旧 —— 它保证的是「tab 居中」，不是「多页签」。 */}
          <div className="etd-tabsrow etd-lib-tabs">
            <button className="on" type="button" aria-current="page">
              <Li name="compass" />
              {t("library.tab.ref")}
            </button>
          </div>
          <div className="etd-lib-headend">
            {/* 关闭按钮：`.etd-close` 全站共享一套，主人是 `floats.css`。 */}
            <button className="etd-close" onClick={close} title={t("app.close")}>
              <Li name="x" />
              {t("app.close")}
            </button>
          </div>
        </div>

        <ReferenceLibraryLazy />
      </div>
    </div>
  );
}
