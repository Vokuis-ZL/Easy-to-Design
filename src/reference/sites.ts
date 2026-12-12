/**
 * 参考网站清单 —— 灵感库「参考」页签的唯一数据源。
 *
 * ── 这里只收「设计网页」─────────────────────────────────────────────────
 * 本页签**只放设计类网站**：能看别人怎么设计、怎么排、怎么动的地方。
 * 组件库（React Bits / Magic UI）、动效引擎（GSAP / Motion）、开源项目
 * （opencode / hallmark …）**不在这里** —— 它们已经各归其位：
 *   · 运行依赖 → 「关于」页的外部组件清单（`lib/dependencies.ts`，对着 package.json 锁死）
 *   · 借鉴过的作品 → 「关于」页的作品引用（`AboutPanel` 的 `CREDITS`）
 * 三处混在一起会让「这个软件到底用了什么」这个问题的答案失真：站点是**看**的，
 * 依赖是**装**的，作品是**引**的，三种关系不一样。
 *
 * ── 为什么是「列表 + 外链」，而不是把网站搬进来 ─────────────────────────
 * 这些站点的价值是**看**（获奖站点、动效录屏、真实 App 截图），本体要么是视频、
 * 要么是付费内容、要么是整站作品 —— 没有可以直接落进画布的代码。
 * 之前把它们逐条复刻成组件/整页，既做不出原效果，也踩到著作权边界。
 * 现在只做一件事：**列出名字、说清它是什么、点一下用系统默认浏览器打开**。
 *
 * ── 分组 ─────────────────────────────────────────────────────────────────
 * · gallery  网站画廊：成品站点，看整体风格（Awwwards / Godly / Land-book …）
 * · product  产品与 App 界面：真实产品的屏幕与流程（Mobbin / Refero / Page Flows …）
 * · pattern  组件与设计系统：同一个组件各家怎么实现（Component Gallery / Dribbble …）
 * · craft    字体与色彩：排版、字对、配色工具（Typewolf / Fonts In Use / Coolors）
 *
 * ── 文案 ─────────────────────────────────────────────────────────────────
 * 每条都必须有可打开的 https URL；`desc` 是**一句话**，说清「它提供什么」，
 * 不写营销词。**四语齐全**（zh / en / ja / ko）：这一页是给四种语言的用户看的，
 * 靠英文回落会让日韩用户读到一段英文说明，等于没翻译。
 * 列表里不做缩略图：几十个站的 og:image 会把面板拖成一张加载图墙。
 */
import type { Locale } from "../lib/g11n"

export type SiteGroup = "gallery" | "product" | "pattern" | "craft"

/** 一句话说明，四语齐全。 */
export type SiteDesc = Record<Locale, string>

export interface RefSite {
  id: string
  name: string
  url: string
  desc: SiteDesc
  group: SiteGroup
}

export const SITE_GROUPS: { id: SiteGroup; label: Record<Locale, string> }[] = [
  {
    id: "gallery",
    label: {
      zh: "网站画廊",
      en: "Web design galleries",
      ja: "ウェブデザインギャラリー",
      ko: "웹 디자인 갤러리",
    },
  },
  {
    id: "product",
    label: {
      zh: "产品与 App 界面",
      en: "Product & app UI",
      ja: "プロダクトとアプリ UI",
      ko: "프로덕트·앱 UI",
    },
  },
  {
    id: "pattern",
    label: {
      zh: "组件与设计系统",
      en: "Components & design systems",
      ja: "コンポーネントとデザインシステム",
      ko: "컴포넌트·디자인 시스템",
    },
  },
  {
    id: "craft",
    label: { zh: "字体与色彩", en: "Type & color", ja: "書体と配色", ko: "타이포·컬러" },
  },
]

export const REF_SITES: RefSite[] = [
  // ── 网站画廊：成品站点 ──
  {
    id: "awwwards",
    name: "Awwwards",
    url: "https://www.awwwards.com/",
    desc: {
      zh: "每日与每月获奖站点，网站设计与动效的风向标。",
      en: "Site of the Day and award winners — a barometer for web design and motion.",
      ja: "デイリー／マンスリーの受賞サイト。ウェブデザインとモーションの指標。",
      ko: "일간·월간 수상 사이트. 웹 디자인과 모션의 지표.",
    },
    group: "gallery",
  },
  {
    id: "cssdesignawards",
    name: "CSS Design Awards",
    url: "https://www.cssdesignawards.com/",
    desc: {
      zh: "按评分拆解的设计奖项，作品页常附技术实现说明。",
      en: "Scored design awards; entries often come with technical notes.",
      ja: "採点形式のデザイン賞。作品ページに技術的な解説が付くことも多い。",
      ko: "점수 기반 디자인 어워드. 수상작에 기술 설명이 붙는 경우가 많다.",
    },
    group: "gallery",
  },
  {
    id: "thefwa",
    name: "The FWA",
    url: "https://thefwa.com/",
    desc: {
      zh: "老牌互动与数字艺术奖项，偏实验性与技术驱动的作品。",
      en: "Long-running interactive and digital-art awards, heavy on experimental, tech-driven work.",
      ja: "歴史あるインタラクティブ／デジタルアート賞。実験的で技術主導の作品が多い。",
      ko: "오래된 인터랙티브·디지털 아트 어워드. 실험적이고 기술 중심인 작품이 많다.",
    },
    group: "gallery",
  },
  {
    id: "godly",
    name: "Godly",
    url: "https://godly.website/",
    desc: {
      zh: "精选的高审美网站，偏产品与品牌官网。",
      en: "Hand-picked high-taste sites, mostly product and brand homepages.",
      ja: "審美眼の高いサイトを厳選。プロダクト／ブランドの公式サイトが中心。",
      ko: "안목 있는 사이트를 선별. 프로덕트·브랜드 공식 사이트가 중심.",
    },
    group: "gallery",
  },
  {
    id: "siteofsites",
    name: "Site of Sites",
    url: "https://www.siteofsites.co/",
    desc: {
      zh: "汇总各家灵感站的策展清单，适合一次看遍风格。",
      en: "A curated index that aggregates other inspiration galleries.",
      ja: "他のインスピレーションサイトを横断するキュレーション索引。",
      ko: "다른 영감 사이트를 모아 큐레이션한 인덱스.",
    },
    group: "gallery",
  },
  {
    id: "land-book",
    name: "Land-book",
    url: "https://land-book.com/",
    desc: {
      zh: "按行业与风格筛选的落地页灵感库。",
      en: "Landing-page inspiration filtered by industry and style.",
      ja: "業種とスタイルで絞り込めるランディングページ集。",
      ko: "업종과 스타일로 필터링하는 랜딩 페이지 모음.",
    },
    group: "gallery",
  },
  {
    id: "landingfolio",
    name: "Landingfolio",
    url: "https://landingfolio.com/",
    desc: {
      zh: "落地页与区块拆解，附配色和字体信息。",
      en: "Landing pages and section breakdowns with color and font details.",
      ja: "ランディングページとセクション分解。配色・フォント情報付き。",
      ko: "랜딩 페이지와 섹션 분해. 색상·폰트 정보 포함.",
    },
    group: "gallery",
  },
  {
    id: "siteinspire",
    name: "Site Inspire",
    url: "https://www.siteinspire.com/",
    desc: {
      zh: "按风格与类型归档的网页设计精选。",
      en: "Curated web design archived by style and type.",
      ja: "スタイルと種類で整理されたウェブデザイン集。",
      ko: "스타일과 유형으로 정리한 웹 디자인 선집.",
    },
    group: "gallery",
  },
  {
    id: "httpster",
    name: "Httpster",
    url: "https://httpster.net/",
    desc: {
      zh: "偏前卫与实验风格的网站展示。",
      en: "A showcase skewed to bold, experimental sites.",
      ja: "前衛的・実験的なサイト中心のショーケース。",
      ko: "전위적이고 실험적인 사이트 중심의 쇼케이스.",
    },
    group: "gallery",
  },
  {
    id: "lapa",
    name: "Lapa Ninja",
    url: "https://www.lapa.ninja/",
    desc: {
      zh: "免费落地页与首页灵感，附配色与字体线索。",
      en: "Free landing-page and homepage inspiration with color and font clues.",
      ja: "無料のランディングページ／トップページ集。配色とフォントの手がかり付き。",
      ko: "무료 랜딩 페이지·홈페이지 영감. 색상과 폰트 힌트 포함.",
    },
    group: "gallery",
  },
  {
    id: "onepagelove",
    name: "One Page Love",
    url: "https://onepagelove.com/",
    desc: {
      zh: "单页网站与模板的经典目录。",
      en: "The classic directory of one-page sites and templates.",
      ja: "1 ページサイトとテンプレートの定番ディレクトリ。",
      ko: "원페이지 사이트와 템플릿의 고전적인 디렉터리.",
    },
    group: "gallery",
  },
  {
    id: "minimal-gallery",
    name: "Minimal Gallery",
    url: "https://minimal.gallery/",
    desc: {
      zh: "极简风格网站合集，排版与留白参考。",
      en: "A minimal website collection — typography and whitespace reference.",
      ja: "ミニマルなサイト集。タイポグラフィと余白の参考に。",
      ko: "미니멀 사이트 모음. 타이포그래피와 여백 참고용.",
    },
    group: "gallery",
  },
  {
    id: "darkmodedesign",
    name: "Dark Mode Design",
    url: "https://www.darkmodedesign.com/",
    desc: {
      zh: "深色模式网站精选，暗色配色参考。",
      en: "Curated dark-mode sites for dark palette reference.",
      ja: "ダークモードのサイト厳選。暗色配色の参考に。",
      ko: "다크 모드 사이트 선별. 어두운 배색 참고용.",
    },
    group: "gallery",
  },
  {
    id: "curated",
    name: "Curated.design",
    url: "https://www.curated.design/",
    desc: {
      zh: "人工精选的设计案例与资源合集。",
      en: "Hand-curated design examples and resource roundups.",
      ja: "人が選んだデザイン事例とリソースのまとめ。",
      ko: "사람이 고른 디자인 사례와 리소스 모음.",
    },
    group: "gallery",
  },
  {
    id: "60fps",
    name: "60fps.design",
    url: "https://60fps.design/",
    desc: {
      zh: "按应用收录的 60fps 交互录屏，看真实产品里动效怎么用。",
      en: "Curated 60fps interaction clips from real products.",
      ja: "実プロダクトの 60fps インタラクション動画をアプリ別に収録。",
      ko: "실제 프로덕트의 60fps 인터랙션 영상을 앱별로 수록.",
    },
    group: "gallery",
  },
  {
    id: "motionsites",
    name: "MotionSites",
    url: "https://motionsites.ai/",
    desc: {
      zh: "按区块拆解的动效落地页（Hero / 页脚 / 定价）。",
      en: "Motion landing-page sections broken down: hero, footer, pricing.",
      ja: "セクション単位で分解したモーション LP（ヒーロー／フッター／料金）。",
      ko: "섹션 단위로 분해한 모션 랜딩 페이지(히어로·푸터·가격).",
    },
    group: "gallery",
  },
  {
    id: "hoverstates",
    name: "Hover States",
    url: "https://www.hoverstat.es/",
    desc: {
      zh: "专注微交互与悬停状态的灵感站。",
      en: "Inspiration focused on micro-interactions and hover states.",
      ja: "マイクロインタラクションとホバー状態に特化したインスピレーション。",
      ko: "마이크로 인터랙션과 호버 상태에 집중한 영감 사이트.",
    },
    group: "gallery",
  },

  // ── 产品与 App 界面 ──
  {
    id: "mobbin",
    name: "Mobbin",
    url: "https://mobbin.com/",
    desc: {
      zh: "真实 App 的界面、流程与动效录屏，移动端参考首选。",
      en: "Real app screens, flows and motion recordings — the mobile reference standard.",
      ja: "実アプリの画面・フロー・モーション録画。モバイル参考の定番。",
      ko: "실제 앱 화면·플로우·모션 녹화. 모바일 참고의 표준.",
    },
    group: "product",
  },
  {
    id: "refero",
    name: "Refero",
    url: "https://refero.design/",
    desc: {
      zh: "按界面模式检索的真实产品截图库。",
      en: "Searchable screenshots of real products by UI pattern.",
      ja: "UI パターンで検索できる実プロダクトのスクリーンショット集。",
      ko: "UI 패턴으로 검색하는 실제 프로덕트 스크린샷 라이브러리.",
    },
    group: "product",
  },
  {
    id: "screenlane",
    name: "Screenlane",
    url: "https://screenlane.com/",
    desc: {
      zh: "按行业与流程分类的界面截图，含空状态、加载态等边缘页面。",
      en: "UI screenshots by industry and flow, including empty and loading states.",
      ja: "業種・フロー別の UI スクリーンショット。空状態や読み込み中も収録。",
      ko: "업종·플로우별 UI 스크린샷. 빈 상태·로딩 상태까지 포함.",
    },
    group: "product",
  },
  {
    id: "pageflows",
    name: "Page Flows",
    url: "https://pageflows.com/",
    desc: {
      zh: "录屏形式的用户流程库，看一个任务从进入到完成怎么走。",
      en: "Recorded user flows — how a task goes from entry to completion.",
      ja: "録画形式のユーザーフロー集。タスクの入口から完了までを追える。",
      ko: "녹화 형식의 사용자 플로우 모음. 진입부터 완료까지 따라갈 수 있다.",
    },
    group: "product",
  },
  {
    id: "pttrns",
    name: "Pttrns",
    url: "https://pttrns.com/",
    desc: {
      zh: "移动端界面模式库，按功能归类（登录、引导、结算）。",
      en: "A mobile UI pattern library grouped by function: onboarding, checkout.",
      ja: "機能別に整理されたモバイル UI パターン集（ログイン、オンボーディング、決済）。",
      ko: "기능별로 정리한 모바일 UI 패턴 라이브러리(로그인·온보딩·결제).",
    },
    group: "product",
  },
  {
    id: "saasframe",
    name: "SaaSFrame",
    url: "https://www.saasframe.io/",
    desc: {
      zh: "SaaS 产品的界面与区块拆解，适合做后台与营销页。",
      en: "SaaS UI and section breakdowns for dashboards and marketing pages.",
      ja: "SaaS 製品の UI とセクション分解。管理画面やマーケティングページ向け。",
      ko: "SaaS 제품의 UI와 섹션 분해. 대시보드·마케팅 페이지에 적합.",
    },
    group: "product",
  },
  {
    id: "uisources",
    name: "UI Sources",
    url: "https://www.uisources.com/",
    desc: {
      zh: "按交互类型归档的界面片段，附来源应用。",
      en: "UI snippets archived by interaction type, with the source app noted.",
      ja: "インタラクション種別ごとの UI 断片。出典アプリ付き。",
      ko: "인터랙션 유형별 UI 조각 모음. 출처 앱 표기.",
    },
    group: "product",
  },
  {
    id: "nicelydone",
    name: "Nicely Done",
    url: "https://nicelydone.club/",
    desc: {
      zh: "按产品与页面类型整理的网页与 App 设计案例。",
      en: "Web and app design examples organised by product and page type.",
      ja: "プロダクトとページ種別で整理された Web／アプリのデザイン事例。",
      ko: "프로덕트와 페이지 유형으로 정리한 웹·앱 디자인 사례.",
    },
    group: "product",
  },
  {
    id: "collectui",
    name: "Collect UI",
    url: "https://collectui.com/",
    desc: {
      zh: "按界面元素分类的每日 UI 灵感。",
      en: "Daily UI inspiration organised by element type.",
      ja: "UI 要素別に分類されたデイリー UI インスピレーション。",
      ko: "UI 요소별로 분류한 데일리 UI 영감.",
    },
    group: "product",
  },

  // ── 组件与设计系统 ──
  {
    id: "component-gallery",
    name: "The Component Gallery",
    url: "https://component.gallery/",
    desc: {
      zh: "同一个组件（按钮 / 表格 / 日期选择）各家设计系统怎么实现，横向对比。",
      en: "How the same component — button, table, date picker — is built across design systems.",
      ja: "同じコンポーネント（ボタン、テーブル、日付選択）を各デザインシステムがどう実装しているかを横断比較。",
      ko: "같은 컴포넌트(버튼·테이블·날짜 선택)를 각 디자인 시스템이 어떻게 구현했는지 비교.",
    },
    group: "pattern",
  },
  {
    id: "designsystemsrepo",
    name: "Design Systems Repo",
    url: "https://designsystemsrepo.com/",
    desc: {
      zh: "公开设计系统与组件库的目录，附文档与源码入口。",
      en: "A directory of public design systems and component libraries with docs and source.",
      ja: "公開デザインシステムとコンポーネントライブラリのディレクトリ。ドキュメントとソースへの入口付き。",
      ko: "공개 디자인 시스템과 컴포넌트 라이브러리 디렉터리. 문서·소스 링크 포함.",
    },
    group: "pattern",
  },
  {
    id: "dribbble",
    name: "Dribbble",
    url: "https://dribbble.com/",
    desc: {
      zh: "UI、图标与微交互的视觉碎片，看细节与潮流。",
      en: "Visual fragments of UI, icons and micro-interactions — detail and trend spotting.",
      ja: "UI・アイコン・マイクロインタラクションの断片。ディテールと潮流を見る。",
      ko: "UI·아이콘·마이크로 인터랙션의 시각 조각. 디테일과 트렌드 파악.",
    },
    group: "pattern",
  },
  {
    id: "behance",
    name: "Behance",
    url: "https://www.behance.net/",
    desc: {
      zh: "完整商业案例与作品集，看品牌、视觉到落地的全流程。",
      en: "Full commercial case studies and portfolios — brand, visual and delivery.",
      ja: "商業案件とポートフォリオ。ブランド、ビジュアル、納品までの流れ。",
      ko: "상업 사례와 포트폴리오. 브랜드·비주얼·납품까지의 흐름.",
    },
    group: "pattern",
  },
  {
    id: "figma-community",
    name: "Figma Community",
    url: "https://www.figma.com/community",
    desc: {
      zh: "社区设计文件与 UI kit，可以直接打开看图层怎么搭。",
      en: "Community design files and UI kits you can open and inspect layer by layer.",
      ja: "コミュニティのデザインファイルと UI キット。レイヤー構造まで開いて確認できる。",
      ko: "커뮤니티 디자인 파일과 UI 키트. 레이어 구조까지 열어볼 수 있다.",
    },
    group: "pattern",
  },
  {
    id: "designspiration",
    name: "Designspiration",
    url: "https://www.designspiration.com/",
    desc: {
      zh: "按颜色检索的视觉灵感库，配色与构图参考。",
      en: "Visual inspiration searchable by color — palette and composition reference.",
      ja: "色で検索できるビジュアルインスピレーション。配色と構図の参考に。",
      ko: "색상으로 검색하는 비주얼 영감. 배색과 구도 참고.",
    },
    group: "pattern",
  },
  {
    id: "zcool",
    name: "站酷 ZCOOL",
    url: "https://www.zcool.com.cn/",
    desc: {
      zh: "国内设计社区，原创插画、UI 与品牌全案。",
      en: "Chinese design community for illustration, UI and full brand projects.",
      ja: "中国のデザインコミュニティ。イラスト、UI、ブランド案件。",
      ko: "중국 디자인 커뮤니티. 일러스트·UI·브랜드 프로젝트.",
    },
    group: "pattern",
  },
  {
    id: "ui-cn",
    name: "UI 中国",
    url: "https://www.ui.cn/",
    desc: {
      zh: "国内 UI 设计门户，教程、案例与行业资讯。",
      en: "A Chinese UI design portal — tutorials, case studies and industry news.",
      ja: "中国の UI デザインポータル。チュートリアル、事例、業界ニュース。",
      ko: "중국 UI 디자인 포털. 튜토리얼·사례·업계 뉴스.",
    },
    group: "pattern",
  },
  {
    id: "uisdc",
    name: "优设 UISDC",
    url: "https://www.uisdc.com/",
    desc: {
      zh: "设计文章与教程，偏方法而非成品。",
      en: "Design articles and tutorials — method rather than finished work.",
      ja: "デザイン記事とチュートリアル。完成品より手法が中心。",
      ko: "디자인 아티클과 튜토리얼. 완성작보다 방법론 중심.",
    },
    group: "pattern",
  },
  {
    id: "huaban",
    name: "花瓣 Huaban",
    url: "https://huaban.com/",
    desc: {
      zh: "图片采集与画板，做情绪板与风格收集很快。",
      en: "Image clipping and boards — fast moodboarding and style collection.",
      ja: "画像クリップとボード。ムードボードやスタイル収集が速い。",
      ko: "이미지 스크랩과 보드. 무드보드·스타일 수집에 빠르다.",
    },
    group: "pattern",
  },

  // ── 字体与色彩 ──
  {
    id: "typewolf",
    name: "Typewolf",
    url: "https://www.typewolf.com/",
    desc: {
      zh: "字体搭配实例与推荐，看真实网站怎么组合字体。",
      en: "Font pairing examples and recommendations from real sites.",
      ja: "フォントの組み合わせ事例と推薦。実サイトでの使い方を見る。",
      ko: "폰트 조합 사례와 추천. 실제 사이트의 사용법을 본다.",
    },
    group: "craft",
  },
  {
    id: "fontsinuse",
    name: "Fonts In Use",
    url: "https://fontsinuse.com/",
    desc: {
      zh: "按字体反查真实使用场景：海报、包装、界面。",
      en: "Look up real-world uses of a typeface — posters, packaging, interfaces.",
      ja: "書体から実用例を逆引き（ポスター、パッケージ、UI）。",
      ko: "서체로 실제 사용 사례를 역검색(포스터·패키지·UI).",
    },
    group: "craft",
  },
  {
    id: "coolors",
    name: "Coolors",
    url: "https://coolors.co/",
    desc: {
      zh: "快速生成并锁定配色，导出成可直接用的色值。",
      en: "Fast palette generation with locking; exports ready-to-use color values.",
      ja: "配色の高速生成とロック。そのまま使える色値で書き出せる。",
      ko: "배색을 빠르게 생성·고정하고 바로 쓸 수 있는 색상값으로 내보낸다.",
    },
    group: "craft",
  },
]

/** 按组切分（保持组内原有顺序） */
export function sitesByGroup(group: SiteGroup): RefSite[] {
  return REF_SITES.filter((s) => s.group === group)
}

/** 搜索：名字 / 四语描述 / URL 都参与，纯 includes，不引入分词 */
export function searchSites(items: RefSite[], q: string): RefSite[] {
  const s = q.trim().toLowerCase()
  if (!s) return items
  return items.filter((x) => {
    const hay = [x.name, x.url, x.desc.zh, x.desc.en, x.desc.ja, x.desc.ko].join(" ")
    return hay.toLowerCase().includes(s)
  })
}
