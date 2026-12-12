/**
 * 提示词优化 —— 与 WorkBuddy 同一种做法：**一次模型改写**。
 *
 * ## 为什么不套模板
 *
 * 旧实现（`localOptimize`）把一句话硬塞进「角色 / 目标 / 要求 / 约束 / 交付」五段壳里。
 * 那是 prompt-optimizer 那类工具的结构化生成思路：模板越整齐，越容易把用户自己的
 * 措辞与重点稀释掉 —— 一句「做一个设置页」会被加上它根本没要求的角色设定，
 * 而真正的关键信息（哪块屏、哪些组件、什么风格）还是没补上。
 * 用户点「优化」要的是「把我说清楚」，不是「换一种文风」。
 *
 * ## 现在的逻辑（与 WorkBuddy 一致）
 *
 * 把用户原话交给模型，让它在**不改原意**的前提下补全可执行细节
 * （目标屏幕、组件、布局层级、视觉风格、话里已隐含的约束），保持原文语言，
 * 长度可控，只输出改写后的正文。原文已经清楚时只做轻度润色。
 *
 * 只有一档：需要一次模型请求。**不做「本地规则」档** —— 规则档正是模板思路，
 * 留着它等于把被否掉的做法换个名字塞回来。
 */

export type OptimizeLocale = 'zh' | 'en' | 'ja' | 'ko'

/** AI 优化的 system 提示词。放在这里而不是 prompt.ts：它只服务这一个动作。 */
export function optimizeSystem(locale: OptimizeLocale = 'zh'): string {
  const dict: Record<OptimizeLocale, string[]> = {
    zh: [
      '你是提示词工程师，服务对象是一位在设计工具里搭界面的产品设计师。',
      '任务：把用户这句话改写成更清晰、可执行的提示词，交给 AI 设计助手执行。',
      '要求：',
      '1. 保留用户的意图、措辞偏好和语言；不要增加用户没提的需求；',
      '2. 把含糊处补成可执行细节：目标页面/屏幕、需要哪些组件、布局与层级、视觉风格，以及用户话里已经隐含的约束；',
      '3. 不要套用固定模板（不要写成「角色 / 目标 / 要求 / 约束 / 交付」那种五段壳），写成自然连贯的一段或简短列表即可；',
      '4. 长度控制在原文的 3 倍以内；原文已经很清楚时只做轻度润色，不要为了「像提示词」而扩写；',
      '5. 只输出改写后的提示词正文，不要解释、不要加「优化后：」这类前缀、不要用引号包裹。',
    ],
    en: [
      'You are a prompt engineer working with a product designer who builds UI in a design tool.',
      'Task: rewrite the user’s message into a clearer, executable prompt for an AI design assistant.',
      'Rules:',
      '1. Preserve the user’s intent, wording preferences, and language; never add requirements they did not ask for;',
      '2. Make vague parts concrete: target page/screen, which components, layout and hierarchy, visual style, and constraints already implied by their words;',
      '3. Do not force a rigid template (no role / goal / requirements / constraints / deliverable shell); write one coherent paragraph or a short list;',
      '4. Stay under 3x the original length; if the original is already clear, only lightly polish it;',
      '5. Output only the rewritten prompt — no explanation, no “Optimized:” prefix, no surrounding quotes.',
    ],
    ja: [
      'あなたはプロンプトエンジニアで、デザインツールで UI を作るプロダクトデザイナーの依頼を受けています。',
      'タスク：ユーザーの文を、より明確で実行可能なプロンプトに書き換え、AI デザインアシスタントに渡す。',
      '要件：',
      '1. ユーザーの意図・言い回しの好み・言語を保つ。依頼にない要件を足さない；',
      '2. 曖昧な部分を実行可能な具体に：対象ページ/画面、必要なコンポーネント、レイアウトと階層、ビジュアルの方向性、文に既に含まれる制約；',
      '3. 固定テンプレート（役割／目的／要件／制約／成果物の五段）に当てはめない。自然な一段落か短いリストで書く；',
      '4. 長さは原文の 3 倍以内。原文が既に明確なら軽い推敲に留める；',
      '5. 書き換えたプロンプト本文だけを出力し、説明や「最適化後：」の前置き、引用符を付けない。',
    ],
    ko: [
      '당신은 디자인 도구로 UI를 만드는 프로덕트 디자이너를 돕는 프롬프트 엔지니어입니다.',
      '작업: 사용자의 문장을 더 명확하고 실행 가능한 프롬프트로 다시 써서 AI 디자인 어시스턴트에게 전달합니다.',
      '요구사항:',
      '1. 사용자의 의도·표현 취향·언어를 유지합니다. 말하지 않은 요구를 추가하지 않습니다;',
      '2. 모호한 부분을 실행 가능한 구체로: 대상 페이지/화면, 필요한 컴포넌트, 레이아웃과 위계, 비주얼 방향, 문장에 이미 담긴 제약;',
      '3. 고정 템플릿(역할/목표/요구사항/제약/산출물 다섯 단)에 끼워 넣지 않습니다. 자연스러운 한 단락이나 짧은 목록으로 씁니다;',
      '4. 길이는 원문의 3배 이내. 원문이 이미 명확하면 가볍게 다듬기만 합니다;',
      '5. 다시 쓴 프롬프트 본문만 출력하고 설명이나 “최적화:” 접두사, 따옴표를 붙이지 않습니다.',
    ],
  }
  return dict[locale].join('\n')
}

export function buildOptimizeMessages(
  text: string,
  locale: OptimizeLocale = 'zh',
): { role: 'system' | 'user'; content: string }[] {
  return [
    { role: 'system', content: optimizeSystem(locale) },
    { role: 'user', content: text },
  ]
}

/**
 * 优化前后的粗略差异，用于面板上的「+N 字」。
 * 不引 diff 库：这里只需要一个数量级，精确 diff 对用户没有意义。
 */
export function optimizeDelta(before: string, after: string): { chars: number; lines: number } {
  return {
    chars: after.length - before.length,
    lines: after.split('\n').length - before.split('\n').length,
  }
}
