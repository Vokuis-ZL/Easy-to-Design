import { Suspense, lazy } from "react"

/**
 * 参考网站清单的动态入口。
 *
 * 列表本身很小，但它是「灵感库」的一条独立路径：只有点开「参考」页签才需要。
 * `Library.tsx` 只 import 本文件，懒边界因此成立（与灵感库、素材库同一套做法）。
 *
 * 参考页签现在是**纯外链列表**（名称 + 说明 + 打开原站），不再向画布落任何东西，
 * 所以这里没有 props —— 旧版需要 `onAdd` / `onDrag` 的那套接线已随克隆模块一起删除。
 */
const ReferenceSites = lazy(() => import("./ReferenceSites"))

export default function LazyReferenceLibrary() {
  return (
    <Suspense fallback={<div className="etd-refsite-empty">…</div>}>
      <ReferenceSites />
    </Suspense>
  )
}
