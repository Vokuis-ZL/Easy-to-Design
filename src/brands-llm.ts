/**
 * Awesome LLM Apps 的应用品牌卡（40 条）。
 *
 * ── 这是什么，不是什么 ───────────────────────────────────────────────────
 * `awesome-llm-apps` 是一个**示例应用合集**（RAG / Agent / 多智能体 / 语音 / 生成式 UI），
 * 里面的条目没有品牌资产，只有「这个应用在做什么」。所以这里把它们**当作应用原型**
 * 来建卡：每张卡给一套能直接套到画布上的视觉语言（主色 / 底色 / 圆角 / 字体 / 一句
 * 设计说明），而不是复刻某个真实公司的官网。
 *
 * ── 为什么单独成文件 ─────────────────────────────────────────────────────
 * `brands.ts` 的 76 条是「真实品牌」，有明确的出处与校对成本；这 40 条是「原型」，
 * 两者的维护节奏不同。混在一个数组里会让下一个人分不清哪条能改。
 * 导出时合并进 `BRANDS`，灵感库与调色板都照旧只认 `BRANDS`。
 *
 * 字段约束与 `brands.ts` 完全一致（`brands.test.ts` 逐条校验）：
 * desc 55–110 字符、ASCII、以句号结尾；font 至少两段且以 sans-serif / serif 收尾。
 */
import type { Brand } from './brands'

const SANS = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
const SERIF = "Georgia, 'Times New Roman', 'Songti SC', serif"
// 等宽栈末尾补 `sans-serif`：`brands.test.ts` 要求以 sans-serif / serif 收尾
// （导出到六平台时最后一个通用族是兜底，monospace 作为通用族不在白名单里）。
// 真正的等宽仍然由前面四个具体字族命中，收尾只影响「全都没装」时的回落。
const MONO = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace, sans-serif"

export const LLM_APP_BRANDS: Brand[] = [
  { id: 'ai-sdr-agent', name: 'AI SDR Agent', primary: '#6366F1', bg: '#0B0B10', ink: '#F5F5F7', radius: 12, font: SANS, desc: 'Indigo agent console on near-black, 12px cards, pipeline columns and monospace lead scores.', dark: true, category: 'ai' },
  { id: 'rag-knowledge', name: 'RAG Knowledge', primary: '#0EA5E9', bg: '#FFFFFF', ink: '#0B1220', radius: 8, font: SANS, desc: 'Sky-blue citations on white, 8px corners, source chips under every answer and a doc tree.', dark: false, category: 'ai' },
  { id: 'ai-financial-analyst', name: 'AI Financial Analyst', primary: '#10B981', bg: '#0A0F0D', ink: '#ECFDF5', radius: 6, font: SANS, desc: 'Emerald numbers on charcoal, 6px corners, dense tables and a ticker strip above the chart.', dark: true, category: 'ai' },
  { id: 'ai-travel-planner', name: 'AI Travel Planner', primary: '#F59E0B', bg: '#FFFBF2', ink: '#2A1B05', radius: 20, font: SANS, desc: 'Amber sun on cream, 20px cards, day-by-day itinerary rows and photo-led destination tiles.', dark: false, category: 'ai' },
  { id: 'voice-rag', name: 'Voice RAG', primary: '#A855F7', bg: '#0C0714', ink: '#F5F3FF', radius: 32, font: SANS, desc: 'Violet waveform on deep plum, 32px rounds, a single mic button and a live mono transcript.', dark: true, category: 'ai' },
  { id: 'multi-agent-research', name: 'Multi-Agent Research', primary: '#22D3EE', bg: '#060A0C', ink: '#E6FEFF', radius: 10, font: SANS, desc: 'Cyan graph edges on near-black, 10px nodes, branching agent lanes and a shared scratchpad.', dark: true, category: 'ai' },
  { id: 'ai-code-reviewer', name: 'AI Code Reviewer', primary: '#F97316', bg: '#0B0B0C', ink: '#FAFAFA', radius: 4, font: MONO, desc: 'Orange diff marks on black, 4px corners, side-by-side hunks and a severity rail on the left.', dark: true, category: 'ai' },
  { id: 'ai-resume-matcher', name: 'AI Resume Matcher', primary: '#2563EB', bg: '#F8FAFC', ink: '#0F172A', radius: 14, font: SANS, desc: 'Blue score rings on slate white, 14px cards, keyword chips and a two-column candidate compare.', dark: false, category: 'ai' },
  { id: 'ai-medical-imaging', name: 'AI Medical Imaging', primary: '#0D9488', bg: '#F0FDFA', ink: '#042F2E', radius: 6, font: SANS, desc: 'Teal scan overlays on clinical white, 6px corners, a DICOM viewer frame and a findings list.', dark: false, category: 'ai' },
  { id: 'ai-legal-assistant', name: 'AI Legal Assistant', primary: '#7C3AED', bg: '#FAF8FF', ink: '#1E1B4B', radius: 8, font: SERIF, desc: 'Violet clause highlights on ivory, 8px corners, a document column and a citation gutter.', dark: false, category: 'ai' },
  { id: 'ai-email-writer', name: 'AI Email Writer', primary: '#EC4899', bg: '#FFF7FB', ink: '#3B0721', radius: 16, font: SANS, desc: 'Pink tone chips on blush white, 16px rounds, a composer card and a variant picker row.', dark: false, category: 'ai' },
  { id: 'ai-data-analyst', name: 'AI Data Analyst', primary: '#84CC16', bg: '#0B0F08', ink: '#F7FEE7', radius: 4, font: MONO, desc: 'Lime query results on near-black, 4px corners, a SQL pane stacked above a result grid.', dark: true, category: 'ai' },
  { id: 'ai-call-center', name: 'AI Call Center', primary: '#38BDF8', bg: '#071018', ink: '#E0F2FE', radius: 12, font: SANS, desc: 'Sky call waves on navy, 12px cards, a live sentiment bar and a rolling call transcript.', dark: true, category: 'ai' },
  { id: 'ai-image-studio', name: 'AI Image Studio', primary: '#F43F5E', bg: '#0B0B0D', ink: '#FFF1F2', radius: 10, font: SANS, desc: 'Rose prompt bar on charcoal, 10px tiles, a 3x3 result grid and seed controls set in mono.', dark: true, category: 'ai' },
  { id: 'ai-video-summarizer', name: 'AI Video Summarizer', primary: '#8B5CF6', bg: '#08080C', ink: '#EDE9FE', radius: 8, font: SANS, desc: 'Violet chapter marks on black, 8px corners, a timeline rail and bullet summaries beside it.', dark: true, category: 'ai' },
  { id: 'ai-meeting-notes', name: 'AI Meeting Notes', primary: '#14B8A6', bg: '#F9FAFB', ink: '#0F172A', radius: 12, font: SANS, desc: 'Teal speaker tags on paper white, 12px cards, action items as checkboxes and a recap header.', dark: false, category: 'ai' },
  { id: 'ai-support-desk', name: 'AI Support Desk', primary: '#3B82F6', bg: '#0B1220', ink: '#EFF6FF', radius: 10, font: SANS, desc: 'Blue ticket lanes on navy, 10px cards, confidence badges and a suggested-reply drawer.', dark: true, category: 'ai' },
  { id: 'ai-shopping-agent', name: 'AI Shopping Agent', primary: '#DB2777', bg: '#FFFFFF', ink: '#500724', radius: 18, font: SANS, desc: 'Magenta price tags on white, 18px cards, product carousels and a chat bubble checkout.', dark: false, category: 'ai' },
  { id: 'ai-news-digest', name: 'AI News Digest', primary: '#64748B', bg: '#F8FAFC', ink: '#0F172A', radius: 6, font: SERIF, desc: 'Slate rules on newsprint white, 6px corners, a digest column and topic filters in caps.', dark: false, category: 'ai' },
  { id: 'ai-threat-detector', name: 'AI Threat Detector', primary: '#EF4444', bg: '#0A0A0B', ink: '#FEE2E2', radius: 4, font: MONO, desc: 'Red alert rows on black, 4px corners, a severity matrix and a live event stream.', dark: true, category: 'ai' },
  { id: 'ai-recipe-generator', name: 'AI Recipe Generator', primary: '#EA580C', bg: '#FFFBF5', ink: '#431407', radius: 22, font: SANS, desc: 'Warm orange on cream, 22px rounds, ingredient chips and step cards with inline timers.', dark: false, category: 'ai' },
  { id: 'ai-language-tutor', name: 'AI Language Tutor', primary: '#06B6D4', bg: '#F0FDFF', ink: '#083344', radius: 16, font: SANS, desc: 'Cyan pronunciation bars on pale blue, 16px rounds, a chat thread and a correction card.', dark: false, category: 'ai' },
  { id: 'ai-portfolio-advisor', name: 'AI Portfolio Advisor', primary: '#059669', bg: '#0B1410', ink: '#D1FAE5', radius: 6, font: SANS, desc: 'Green allocation rings on deep green, 6px corners, a donut chart and risk bands in mono.', dark: true, category: 'ai' },
  { id: 'ai-contract-analyzer', name: 'AI Contract Analyzer', primary: '#4F46E5', bg: '#FFFFFF', ink: '#1E1B4B', radius: 8, font: SERIF, desc: 'Indigo risk flags on white, 8px corners, a clause table and a side-by-side redline view.', dark: false, category: 'ai' },
  { id: 'ai-paper-reader', name: 'AI Paper Reader', primary: '#0F766E', bg: '#FBFEFD', ink: '#042F2E', radius: 4, font: SERIF, desc: 'Teal citation lines on off-white, 4px corners, an abstract block and a numbered reference list.', dark: false, category: 'ai' },
  { id: 'ai-trip-budget', name: 'AI Trip Budget', primary: '#EAB308', bg: '#0C0B06', ink: '#FEFCE8', radius: 12, font: SANS, desc: 'Gold totals on near-black, 12px cards, stacked cost bars and per-day budget chips.', dark: true, category: 'ai' },
  { id: 'ai-fitness-coach', name: 'AI Fitness Coach', primary: '#22C55E', bg: '#0A0F0B', ink: '#DCFCE7', radius: 20, font: SANS, desc: 'Green rep rings on charcoal, 20px rounds, a weekly streak grid and a workout list.', dark: true, category: 'ai' },
  { id: 'ai-music-generator', name: 'AI Music Generator', primary: '#C026D3', bg: '#0B0610', ink: '#FAE8FF', radius: 10, font: SANS, desc: 'Fuchsia waveform on near-black, 10px tiles, stem toggles and a prompt-to-track card.', dark: true, category: 'ai' },
  { id: 'ai-slide-maker', name: 'AI Slide Maker', primary: '#F97316', bg: '#FFFFFF', ink: '#1C1917', radius: 6, font: SANS, desc: 'Orange slide thumbnails on white, 6px corners, an outline rail and a sixteen-nine canvas.', dark: false, category: 'ai' },
  { id: 'ai-job-hunter', name: 'AI Job Hunter', primary: '#0284C7', bg: '#F7FBFF', ink: '#082F49', radius: 14, font: SANS, desc: 'Blue application stages on ice white, 14px cards, a kanban board and match scores.', dark: false, category: 'ai' },
  { id: 'ai-seo-writer', name: 'AI SEO Writer', primary: '#65A30D', bg: '#FAFDF7', ink: '#1A2E05', radius: 8, font: SANS, desc: 'Olive keyword density bars on paper, 8px corners, a serp preview and an outline tree.', dark: false, category: 'ai' },
  { id: 'ai-chat-with-pdf', name: 'AI Chat with PDF', primary: '#DC2626', bg: '#0A0A0B', ink: '#FEE2E2', radius: 8, font: SANS, desc: 'Red page markers on black, 8px corners, a split pdf viewer and a citation drawer.', dark: true, category: 'ai' },
  { id: 'ai-voice-cloner', name: 'AI Voice Cloner', primary: '#7DD3FC', bg: '#06121A', ink: '#E0F2FE', radius: 24, font: SANS, desc: 'Ice blue sample waves on deep sea, 24px rounds, a record button and a quality meter.', dark: true, category: 'ai' },
  { id: 'ai-translator', name: 'AI Translator', primary: '#0891B2', bg: '#FFFFFF', ink: '#083344', radius: 10, font: SANS, desc: 'Cyan swap arrow on white, 10px corners, two mirrored panes and a tone selector.', dark: false, category: 'ai' },
  { id: 'ai-expense-audit', name: 'AI Expense Audit', primary: '#CA8A04', bg: '#0C0A04', ink: '#FEF9C3', radius: 4, font: MONO, desc: 'Ochre receipt lines on ink, 4px corners, a flagged rows table and a policy sidebar.', dark: true, category: 'ai' },
  { id: 'ai-warehouse-ops', name: 'AI Warehouse Ops', primary: '#475569', bg: '#F8FAFC', ink: '#0F172A', radius: 6, font: SANS, desc: 'Slate bin labels on white, 6px corners, a floor map and a scan-first task list.', dark: false, category: 'ai' },
  { id: 'ai-grant-writer', name: 'AI Grant Writer', primary: '#9333EA', bg: '#FCFAFF', ink: '#2E1065', radius: 10, font: SERIF, desc: 'Purple rubric scores on ivory, 10px cards, a proposal outline and reviewer notes.', dark: false, category: 'ai' },
  { id: 'ai-podcast-clipper', name: 'AI Podcast Clipper', primary: '#FB7185', bg: '#0B0B0E', ink: '#FFE4E6', radius: 12, font: SANS, desc: 'Coral clip marks on black, 12px cards, a waveform with cut regions and caption rows.', dark: true, category: 'ai' },
  { id: 'ai-ocr-inbox', name: 'AI OCR Inbox', primary: '#0EA5E9', bg: '#F8FAFC', ink: '#0C4A6E', radius: 6, font: SANS, desc: 'Sky scan lines on white, 6px corners, a document queue and extracted fields in mono.', dark: false, category: 'ai' },
  { id: 'ai-agent-marketplace', name: 'AI Agent Marketplace', primary: '#6D28D9', bg: '#0A0714', ink: '#EDE9FE', radius: 16, font: SANS, desc: 'Violet agent tiles on near-black, 16px cards, install counts and category rails.', dark: true, category: 'ai' },
]
