import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import type { Target, Transition } from "motion/react";

export interface LibDetailItem {
  /** 条目类型：galaxy=HTML素材 licon=Lucide图标 svgfx=SVG特效 combo=组合块 */
  kind: "galaxy" | "licon" | "svgfx" | "combo";
  id: string;
  name: string;
  /** 已本地化的分类文案；没有就 undefined（不要自己 t()） */
  cat?: string;
  author?: string;
  /** 已本地化的标签文案（不是 g11n 键） */
  tags?: string[];
  /** 插入画布时的默认尺寸 */
  w: number;
  h: number;
  /** 大预览内容，由调用方提供（可能是 iframe / <svg> / <Icon>） */
  preview: ReactNode;
  /** 源码，可折叠展示；没有就 undefined */
  code?: string;
  /** 附加信息行（如品牌色的色值），没有就 undefined */
  extra?: { label: string; value: string }[];
}

export interface LibDetailProps {
  item: LibDetailItem;
  /** 是否收藏 */
  fav: boolean;
  onClose: () => void;
  /** 加入画布 */
  onAdd: () => void;
  /** 复制源码 */
  onCopy: () => void;
  onFav: () => void;
  /**
   * 已本地化的文案。**只需要这 12 个键，全部已存在于词典里**：
   * lib.detail / lib.author / lib.category / lib.tags / lib.size / lib.source /
   * ui.fav / library.copyCode / app.apply / app.copied / app.close
   */
  t: (key: string) => string;
}

/** <pre> 最多展示的字符数，超出部分用省略标记收尾，避免撑爆抽屉 */
const CODE_MAX = 4000;
/** 标签最多展示的个数，多出来的折成 "+N" */
const TAGS_MAX = 12;
/** 复制成功后按钮文案停留多久（毫秒） */
const COPIED_MS = 1400;

/* 过渡：spring 用于抽屉滑入，tween 只用于 backdrop 的淡入淡出。
   全部显式标注 Transition 类型，TS strict 下不会退化成 string 推断。 */
const DRAWER_SPRING: Transition = { type: "spring", stiffness: 320, damping: 34 };
const DRAWER_INSTANT: Transition = { duration: 0 };
const FADE: Transition = { duration: 0.18 };
const FADE_INSTANT: Transition = { duration: 0 };

/** 元信息行：<dt> 标签 + <dd> 值 */
interface MetaRow {
  label: string;
  value: string;
}

/**
 * translate() 缺键时会**原样返回 key**（见 src/lib/g11n.ts）。
 * 这里用它做安全回落：先试主键，再退到另一个同样存在的键。
 * 绝不为了回落硬编码中文。
 */
function pick(t: (key: string) => string, key: string, fallbackKey: string): string {
  const v = t(key);
  if (v !== key) return v;
  return fallbackKey === key ? v : t(fallbackKey);
}

/** 源码截断：超过 CODE_MAX 就切掉尾巴并回报省略了多少字符 */
function sliceCode(code: string): { text: string; omitted: number } {
  if (code.length <= CODE_MAX) return { text: code, omitted: 0 };
  return { text: code.slice(0, CODE_MAX), omitted: code.length - CODE_MAX };
}

/**
 * 灵感库「详细信息」抽屉：从右侧滑入，不遮列表、不丢滚动位置。
 *
 * 本组件**直接输出 backdrop + aside 两个兄弟节点**，不做条件渲染；
 * 出现/消失的 AnimatePresence 由调用方负责（Library 里挂在抽屉的开关外面），
 * 这样 `exit` 才有卸载前的收尾时机。
 */
export default function LibDetail({ item, fav, onClose, onAdd, onCopy, onFav, t }: LibDetailProps): ReactNode {
  const reduced = useReducedMotion() === true;
  const closeRef = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 记录刚刚复制过的是哪个条目，换条目时不会误闪「已复制」 */
  const [copiedId, setCopiedId] = useState("");

  // 打开时把焦点交给关闭按钮，键盘用户可以直接 Tab 走 / Esc 走
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // Esc 关闭。用捕获阶段监听：灵感库浮层自己在 window 上也挂了 Esc（会关掉整个库），
  // 捕获阶段先于冒泡阶段执行，stopPropagation 能把那次冒泡掐掉，只关抽屉。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  // 复制提示的定时器随组件卸载一起清掉，避免对已卸载组件 setState
  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const handleCopy = () => {
    onCopy();
    setCopiedId(item.id);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedId(""), COPIED_MS);
  };

  // prefers-reduced-motion：JS 里判，不依赖 CSS media query。
  // 位移直接去掉（改成纯透明度），时长压到 0。
  const drawerFrom: Target = reduced ? { opacity: 0 } : { x: "100%" };
  const drawerTo: Target = reduced ? { opacity: 1 } : { x: 0 };
  const drawerExit: Target = reduced ? { opacity: 0 } : { x: "100%" };
  const drawerTransition: Transition = reduced ? DRAWER_INSTANT : DRAWER_SPRING;
  const fadeTransition: Transition = reduced ? FADE_INSTANT : FADE;

  const rows: MetaRow[] = [];
  if (item.cat) rows.push({ label: t("lib.category"), value: item.cat });
  if (item.author) rows.push({ label: t("lib.author"), value: item.author });
  rows.push({ label: t("lib.size"), value: item.w + " × " + item.h });
  const tags = item.tags;
  if (tags && tags.length) {
    const head = tags.slice(0, TAGS_MAX);
    const rest = tags.length - head.length;
    rows.push({ label: t("lib.tags"), value: head.join(", ") + (rest > 0 ? " +" + rest : "") });
  }
  if (item.extra) for (const e of item.extra) rows.push({ label: e.label, value: e.value });

  const code = item.code ? sliceCode(item.code) : null;

  return (
    <>
      <motion.div
        className="etd-libdetail-backdrop"
        onClick={onClose}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={fadeTransition}
      />
      <motion.aside
        className="etd-libdetail"
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        aria-roledescription={t("lib.detail")}
        data-kind={item.kind}
        initial={drawerFrom}
        animate={drawerTo}
        exit={drawerExit}
        transition={drawerTransition}
      >
        <header className="etd-libdetail-head">
          <b className="etd-libdetail-title">{item.name}</b>
          <button type="button" className="etd-libdetail-x" ref={closeRef} onClick={onClose} aria-label={t("app.close")}>
            ×
          </button>
        </header>

        <div className="etd-libdetail-body">
          <div className="etd-libdetail-preview">{item.preview}</div>

          <dl className="etd-libdetail-meta">
            {rows.map((r, i) => (
              <div className="etd-libdetail-row" key={r.label + ":" + r.value + ":" + i}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>

          {code && (
            <details className="etd-libdetail-src">
              <summary>{t("lib.source")}</summary>
              <pre>
                {code.text}
                {code.omitted > 0 ? "\n… +" + code.omitted : ""}
              </pre>
            </details>
          )}
        </div>

        <footer className="etd-libdetail-foot">
          <button type="button" className="etd-libdetail-add" onClick={onAdd}>
            {t("app.apply")}
          </button>
          {item.code && (
            <button type="button" onClick={handleCopy}>
              {copiedId === item.id ? t("app.copied") : pick(t, "library.copyCode", "ui.copyCode")}
            </button>
          )}
          <button
            type="button"
            className={"etd-libdetail-fav" + (fav ? " on" : "")}
            onClick={onFav}
            title={t("ui.fav")}
            aria-label={t("ui.fav")}
            aria-pressed={fav}
          >
            {fav ? "★" : "☆"}
          </button>
        </footer>
      </motion.aside>
    </>
  );
}
