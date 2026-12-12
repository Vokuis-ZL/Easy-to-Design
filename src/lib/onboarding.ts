/**
 * 「是否看过首次引导」的持久化。
 *
 * 单独成文件而不是写在组件里：组件文件只导出组件（`react-refresh` 要求），
 * 而这两件事（读标记 / 写标记）要被 `App`、测试和引导自己同时用到。
 *
 * 存的是 localStorage 而不是项目级存储：它关于**这台机器上的这个人**，
 * 与打开了哪个工程无关；换工程不该重看一遍教程。
 */
export const ONBOARDED_KEY = "etd.onboarded.v1"

export function isOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "1"
  } catch {
    // 存储不可用（隐私模式）时不要再反复弹：宁可少教一次，也别每次启动都挡路
    return true
  }
}

export function markOnboarded(): void {
  try {
    localStorage.setItem(ONBOARDED_KEY, "1")
  } catch {
    /* 存不下只影响下次是否再弹 */
  }
}

/**
 * 清掉「看过引导」的标记 —— 设置页的「重新体验教学模式」用它。
 *
 * 只清标记不够：`Boot` 在挂载时读一次，所以调用方还要 `reloadApp()`。
 * 两件事分开是因为「什么时候重载」是 UI 的决定，不该由这个模块替它做主。
 */
export function clearOnboarded(): void {
  try {
    localStorage.removeItem(ONBOARDED_KEY)
  } catch {
    /* 清不掉就还是老样子，不抛 */
  }
}
