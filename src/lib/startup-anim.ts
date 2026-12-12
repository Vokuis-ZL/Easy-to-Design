/**
 * 启动动画的时间常量与测试开关。
 *
 * 全部以毫秒计；帧率无关 —— 动画用 CSS transition/keyframes + 少量 JS 编排，
 * 不依赖 Remotion（已与用户确认：全原生实现）。
 *
 * 时间线（appReady 及时就绪时，总计约 7.2s）：
 *   0            hello 开始书写（5 组 / 9 笔，笔尖沿真实笔迹推进）
 *   2300         书写完成，保持
 *   2600         hello 逆序收笔（最后一笔先收，像笔尖往回走）
 *   3300         hello 结束，ETD 图标下滑进入视口正中
 *   4000         图标到位；开始停留（≥2000ms，且必须等 appReady）
 *   max(6000, ready)  图标移向侧栏 logo（1.1s）；**同一时刻**文字渐显 + 组件缓入
 *   +1100        与侧栏 logo 重合：占位图标可见、移除浮动图标
 *   +1200        移除整个启动层
 */
export const STARTUP = {
  helloWrite: 2300,
  helloHold: 300,
  helloExit: 700,
  iconEnter: 700,
  iconHoldMin: 2000,
  iconMove: 1100,
  logoSwap: 100,
  revealFade: 350,
} as const

/**
 * hello 的书写/退场节奏由**笔迹长度**决定，不在这里写死。
 *
 * 9 条笔迹（5 个字母组，每组主体 + 连笔/起收锋）按「时长 ∝ 笔迹长度」
 * 背靠背推进 —— 笔速恒定、笔不停；只在真提笔处（相邻两笔端点距离大）
 * 留一小段停顿。退场是同一条时间轴的**倒放**：逆序收笔 + 等比缩放，
 * 笔尖沿来路往回退，字被「吸回」笔尖。
 * 具体排期见 `StartupAnimation` 里的 `HELLO_TIMING`。
 */

/** hello 三小段合计（书写 + 保持 + 逆序收笔）。 */
export const HELLO_TOTAL = STARTUP.helloWrite + STARTUP.helloHold + STARTUP.helloExit

/** 图标进入结束（相对启动时刻）。 */
export const ICON_READY_AT = HELLO_TOTAL + STARTUP.iconEnter

declare global {
  interface Window {
    /**
     * 测试环境跳过启动覆盖层。
     *
     * 为什么需要它：覆盖层带真实定时器，jsdom 不会推进时间，用例结束后定时器
     * 仍在跑 → `act()` 警告 + 卸载后 setState。`src/test/setup.ts` 默认置 true；
     * 想测动画本身的用例直接渲染 `StartupAnimation`，不经过 Boot。
     */
    __ETD_SKIP_STARTUP_ANIM__?: boolean
  }
}

export function skipStartupAnim(): boolean {
  return typeof window !== "undefined" && window.__ETD_SKIP_STARTUP_ANIM__ === true
}
