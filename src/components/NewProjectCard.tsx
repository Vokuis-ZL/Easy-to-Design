import { sampleDoc } from "../lib/sample"
import { useStore } from "../store/context"
import type { Doc } from "../types"
import { useG11n } from "./g11n-context"
import "../ui/newproject.css"

/**
 * 画布空态判据：**整份文档里一个组件都没有**。
 *
 * 为什么不是「没有页」：`seed()`（首次启动的底稿）本来就是 2 屏空白页，
 * 所以「有页」不代表有内容 —— 用它当判据会让卡片在用户**刚拖完第一个组件之前**
 * 就消失不了，或者反过来在用户主动新建了第 3、4 屏时又冒出来。
 *
 * 为什么不是「当前屏没组件」：别的屏有内容时，卡片会盖在那些屏上 ——
 * 它是浮在画布上的一张大卡，遮挡别人的内容比不显示更糟。
 * 「全文档零组件」是这个判据里唯一一个**永远不可能挡住任何已有内容**的条件。
 *
 * 为什么不是 `project.untitled`（工程名为空）：那是**命名**状态不是内容状态，
 * 用户给空工程起了名字也还是空的，而改过名又删空了的工程不该被当成「从未存在过」。
 *
 * 副作用（可接受，且是想要的）：用户把最后一个组件删掉 → 卡片回来。
 * 这正是空态该有的行为；它此时提供的是「载入示例 / 打开灵感库」两个真动作，
 * 不做任何自动改动，绝不吞掉一次拖拽。
 */
function isCanvasEmpty(doc: Doc): boolean {
  return doc.pages.every((p) => p.comps.length === 0)
}

/**
 * 空画布上的「新建工程」大卡。
 *
 * - 挂在 `.etd-stage` **内部**（`position:absolute; inset:0`），与 `Rulers` /
 *   `TrashBin` 同级；z-index 20 —— 高于标尺(5) / 画框(0) / 选中框(10)，
 *   低于框选(29) / 读数(31) / 幽灵(40) / 回收站(70)。
 * - 外层 `pointer-events:none`，只有卡片本身恢复 —— 于是平移、缩放、框选、
 *   把组件拖进来（落点判定走坐标不看 DOM）全部照旧，**空画布一点没被废掉**。
 * - 运行态不挂（父级判据，见 report）。
 * - 零 props：自己读 store 与 g11n，父级不需要传任何东西。
 *
 *  `isCanvasEmpty` **刻意不导出**：组件文件里再导出一个普通函数会触发
 *   `react-refresh/only-export-components`（HMR 退化成整页刷），
 *   而为了一行判据新建一个 lib 文件不值当 —— 它由
 *   `NewProjectCard.test.tsx` 经渲染直接覆盖。
 */
export default function NewProjectCard() {
  const { doc, begin, commit, setLib } = useStore()
  const { t } = useG11n()

  if (!isCanvasEmpty(doc)) return null

  /** 载入示例工程：程序化改文档必须先 `begin()`，否则 Ctrl+Z 退不回来（不变量 5） */
  const loadSample = () => {
    begin()
    commit(sampleDoc())
  }

  return (
    <div className="newproject" data-newproject="1">
      <section className="newproject-card" aria-labelledby="newproject-title">
        <h2 className="newproject-title" id="newproject-title">
          {t("newproject.title")}
        </h2>
        <p className="newproject-body">{t("newproject.body")}</p>
        <div className="newproject-actions">
          <button type="button" className="newproject-btn newproject-btn-primary" onClick={loadSample}>
            {t("newproject.sample")}
          </button>
          <button type="button" className="newproject-btn" onClick={() => setLib(true)}>
            {t("newproject.library")}
          </button>
        </div>
      </section>
    </div>
  )
}