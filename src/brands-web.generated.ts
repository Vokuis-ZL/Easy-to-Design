/**
 * 品牌官网的真实样式 —— **生成文件**，别手改（改 `scripts/gen-brand-styles.mjs` 后重跑）。
 *
 * 每条都是「从官网首页抓回来的」：主色 / 背景 / 墨色取 CSS 里的频次统计，
 * 字体与圆角取众数，og 是该站自己的分享封面。`ok:false` = 没抓到（403 / 超时 / 没有官网），
 * 调用方此时回落到 `brands.ts` 里那份人工值。
 */

export interface BrandWebStyle {
  id: string
  url: string
  ok: boolean
  /** 抓失败时下面几项一律缺席（而不是给假值）—— 调用方据此回落到人工值 */
  og?: string
  primary?: string
  bg?: string
  ink?: string
  radius?: number
  font?: string
}

export const BRANDS_WEB: Record<string, BrandWebStyle> = {
 airbnb: {
  id: "airbnb",
  url: "https://www.airbnb.com/",
  ok: true,
  og: "https://a0.muscache.com/im/pictures/fe7217ff-0b24-438d-880d-b94722c75bf5.jpg?im_w=1200",
  primary: "#d70466",
  bg: "#ffffff",
  ink: "#000000",
  radius: 8,
  font: "Airbnb Cereal VF"
 },
 airtable: {
  id: "airtable",
  url: "https://www.airtable.com/",
  ok: true,
  og: "",
  primary: "#040e20",
  bg: "#ffffff",
  ink: "#040e20",
  radius: 0,
  font: ""
 },
 apple: {
  id: "apple",
  url: "https://www.apple.com/",
  ok: true,
  og: "https://www.apple.com/ac/structured-data/images/open_graph_logo.png?202610011401",
  primary: "#300402",
  bg: "#f4f8fb",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 binance: {
  id: "binance",
  url: "https://binance.com",
  ok: false
 },
 bmw: {
  id: "bmw",
  url: "https://www.bmw.com.cn/zh/index_new.html",
  ok: true,
  og: "",
  primary: "#1c69d4",
  bg: "#e6e6e6",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 "bmw-m": {
  id: "bmw-m",
  url: "https://www.bmw-m.com/en/index.html",
  ok: true,
  og: "",
  primary: "#1c69d4",
  bg: "#ffffff",
  ink: "#262626",
  radius: 0,
  font: ""
 },
 bugatti: {
  id: "bugatti",
  url: "https://bugatti.com",
  ok: false
 },
 cal: {
  id: "cal",
  url: "https://cal.com/",
  ok: true,
  og: "https://framerusercontent.com/images/pPSh5HDe1qaySb4R7xBgMHudhU.png",
  primary: "#0099ff",
  bg: "#e1e2e3",
  ink: "#242424",
  radius: 16,
  font: "Cal Sans"
 },
 claude: {
  id: "claude",
  url: "https://claude.com/",
  ok: true,
  og: "",
  primary: "#e3dacc",
  bg: "#e3dacc",
  ink: "",
  radius: 0,
  font: ""
 },
 clickhouse: {
  id: "clickhouse",
  url: "https://clickhouse.com/",
  ok: true,
  og: "https://clickhouse.com/_next/image?url=%2Fopengraph-image.png&amp;w=1200&amp;h=630&amp;q=75",
  primary: "#faff69",
  bg: "#ffffff",
  ink: "#161517",
  radius: 0,
  font: ""
 },
 cohere: {
  id: "cohere",
  url: "https://cohere.com/",
  ok: true,
  og: "https://cdn.sanity.io/images/rjtqmwfu/web3-prod/85811b8ce33b1579bac01f1fe8f4989c2749d6ba-1200x630.png?w=1200&amp;h=630&amp;q=80&amp;fit=crop&amp;auto=format",
  primary: "#4c6ee6",
  bg: "#f2f2f2",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 coinbase: {
  id: "coinbase",
  url: "https://coinbase.com",
  ok: false
 },
 composio: {
  id: "composio",
  url: "https://composio.dev/",
  ok: true,
  og: "https://composio.dev/og.png",
  primary: "",
  bg: "",
  ink: "#000000",
  radius: 24,
  font: ""
 },
 cursor: {
  id: "cursor",
  url: "https://cursor.com/",
  ok: true,
  og: "https://ptht05hbb1ssoooe.public.blob.vercel-storage.com/assets/og/opengraph-default.png",
  primary: "#3b82f6",
  bg: "#edecec",
  ink: "#000000",
  radius: 2,
  font: "var(--font-serif)"
 },
 elevenlabs: {
  id: "elevenlabs",
  url: "https://elevenlabs.io/",
  ok: true,
  og: "https://elevenlabs.io/cover.png",
  primary: "#2b7fff",
  bg: "#fdfcfc",
  ink: "#000000",
  radius: 9999,
  font: "Waldenburg Fallback"
 },
 expo: {
  id: "expo",
  url: "https://expo.com",
  ok: false
 },
 ferrari: {
  id: "ferrari",
  url: "https://www.ferrari.com/zh-CN",
  ok: true,
  og: "https://ferrari.scene7.com/is/image/ferrari/672cc53db6f3320011b98384-share-card-generic-2",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 figma: {
  id: "figma",
  url: "https://www.figma.com/",
  ok: true,
  og: "https://cdn.sanity.io/images/599r6htc/regionalized/b08d37520f7d5ad8d6562975b5932dd2d9a862bb-1200x630.gif?w=1200&amp;q=70&amp;fit=max&amp;auto=format",
  primary: "#00b6ff",
  bg: "#ffffff",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 framer: {
  id: "framer",
  url: "https://www.framer.com/",
  ok: true,
  og: "https://framerusercontent.com/images/vt65Mbfi3w8ymfTyRfbmgM4Tyo.png",
  primary: "#0099ff",
  bg: "#ffffff",
  ink: "#000000",
  radius: 8,
  font: "EB Garamond"
 },
 hashicorp: {
  id: "hashicorp",
  url: "https://hashicorp.com",
  ok: false
 },
 hp: {
  id: "hp",
  url: "https://www.hp.com/cn-zh/home.html",
  ok: true,
  og: "https://www.hp.com/content/dam/sites/worldwide/dems/hp_og_image.jpg",
  primary: "#024ad8",
  bg: "#ffffff",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 ibm: {
  id: "ibm",
  url: "https://ibm.com",
  ok: false
 },
 intercom: {
  id: "intercom",
  url: "https://www.intercom.com/",
  ok: true,
  og: "",
  primary: "#0007cb",
  bg: "#ffffff",
  ink: "#000000",
  radius: 1,
  font: "var(--font-sans)"
 },
 kraken: {
  id: "kraken",
  url: "https://kraken.com",
  ok: false
 },
 lamborghini: {
  id: "lamborghini",
  url: "https://www.lamborghini.com/cn-en",
  ok: true,
  og: "https://www.lamborghini.com/sites/it-en/files/DAM/lamborghini/logos/2024/03_26/home_og_2024.jpg",
  primary: "#1e90ff",
  bg: "#ffffff",
  ink: "#000000",
  radius: 10,
  font: "LamboType"
 },
 "linear.app": {
  id: "linear.app",
  url: "https://linear.app/",
  ok: true,
  og: "https://linear.app/api/og/main?title=Linear&amp;v=4",
  primary: "",
  bg: "",
  ink: "#08090a",
  radius: 0,
  font: "var(--font-monospace)"
 },
 lovable: {
  id: "lovable",
  url: "https://lovable.com",
  ok: false
 },
 mastercard: {
  id: "mastercard",
  url: "https://www.mastercard.com/cn/zh.html",
  ok: true,
  og: "https://www.mastercard.com/content/dam/mccom/shared/socialmedia/mastercard-og-image.png",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: "MarkForMC"
 },
 meta: {
  id: "meta",
  url: "https://meta.com",
  ok: false
 },
 minimax: {
  id: "minimax",
  url: "https://www.minimax.com/cn/en/",
  ok: true,
  og: "",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 mintlify: {
  id: "mintlify",
  url: "https://www.mintlify.com/",
  ok: true,
  og: "https://www.mintlify.com/_next/static/media/og.28576e75.png",
  primary: "#1fa77a",
  bg: "#f9f6f3",
  ink: "#0f0f12",
  radius: 0,
  font: "var(--font-inter)"
 },
 miro: {
  id: "miro",
  url: "https://miro.com/",
  ok: true,
  og: "https://framerusercontent.com/assets/Bab0War93Jeq5MpDPwqKFiyI.png",
  primary: "#3859ff",
  bg: "#ffffff",
  ink: "#000000",
  radius: 12,
  font: "Noto Sans"
 },
 "mistral.ai": {
  id: "mistral.ai",
  url: "https://mistral.ai",
  ok: false
 },
 mongodb: {
  id: "mongodb",
  url: "https://www.mongodb.com/",
  ok: true,
  og: "https://images.contentstack.io/v3/assets/blt7151619cb9560896/bltfe3bee7877352896/Meta_Generic.png",
  primary: "#00ed64",
  bg: "#fdfff5",
  ink: "#001e2b",
  radius: 16,
  font: "Sohne"
 },
 nike: {
  id: "nike",
  url: "https://www.nike.com.cn/",
  ok: true,
  og: "https://c.static-nike.com/a/images/w_1920,c_limit/mdbgldn6yg1gg88jomci/image.jpg",
  primary: "#1151ff",
  bg: "#ffffff",
  ink: "#111111",
  radius: 24,
  font: "Helvetica Neue"
 },
 notion: {
  id: "notion",
  url: "https://www.notion.com/",
  ok: true,
  og: "https://www.notion.com/front-static/meta/teams-and-agents.jpg",
  primary: "#ffb110",
  bg: "#ffffff",
  ink: "",
  radius: 0,
  font: ""
 },
 nvidia: {
  id: "nvidia",
  url: "https://nvidia.com",
  ok: false
 },
 ollama: {
  id: "ollama",
  url: "https://ollama.com/",
  ok: true,
  og: "https://ollama.com/public/og.png",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 "opencode.ai": {
  id: "opencode.ai",
  url: "https://opencode.ai/",
  ok: true,
  og: "https://opencode.ai/social-share.png",
  primary: "#03b000",
  bg: "#cfcecd",
  ink: "",
  radius: 0,
  font: ""
 },
 pinterest: {
  id: "pinterest",
  url: "https://pinterest.com",
  ok: false
 },
 playstation: {
  id: "playstation",
  url: "https://www.playstation.com/zh-hans-cn/",
  ok: true,
  og: "",
  primary: "#ef4123",
  bg: "#ffffff",
  ink: "#1f1f1f",
  radius: 0,
  font: ""
 },
 posthog: {
  id: "posthog",
  url: "https://posthog.com/",
  ok: true,
  og: "https://posthog.com/images/og/default.png",
  primary: "#f7a501",
  bg: "#ffffff",
  ink: "#000000",
  radius: 6,
  font: "Source Code Pro"
 },
 raycast: {
  id: "raycast",
  url: "https://www.raycast.com/",
  ok: true,
  og: "https://www.raycast.com/opengraph-image-pwu6ef.png?opengraph-image.1f-98etzkaz5s.png",
  primary: "#070d4f",
  bg: "#d8d8d8",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 renault: {
  id: "renault",
  url: "https://www.renaultgroup.com/",
  ok: true,
  og: "https://assets.renaultgroup.com/uploads/2025/06/Logo-RG-yoast.png",
  primary: "#003399",
  bg: "",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 replicate: {
  id: "replicate",
  url: "https://replicate.com/",
  ok: true,
  og: "",
  primary: "",
  bg: "",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 resend: {
  id: "resend",
  url: "https://resend.com/",
  ok: true,
  og: "https://resend.com/static/cover.jpg",
  primary: "#00a3ff",
  bg: "#ebeced",
  ink: "#000000",
  radius: 0,
  font: "Helvetica"
 },
 revolut: {
  id: "revolut",
  url: "https://revolut.com",
  ok: false
 },
 runwayml: {
  id: "runwayml",
  url: "https://runway.com/",
  ok: true,
  og: "https://d3phaj0sisr2ct.cloudfront.net/site/assets/homepage-og-card-v3.webp",
  primary: "#fa433f",
  bg: "#ffffff",
  ink: "#0c0c0c",
  radius: 8,
  font: "abcNormal"
 },
 sanity: {
  id: "sanity",
  url: "https://sanity.com/",
  ok: true,
  og: "",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 sentry: {
  id: "sentry",
  url: "https://sentry.com",
  ok: false
 },
 shopify: {
  id: "shopify",
  url: "https://www.shopify.com/",
  ok: true,
  og: "https://cdn.shopify.com/b/shopify-brochure2-assets/d617483c5e5cdd01ae8b4f2571c76f34.png?originalWidth=2400&amp;originalHeight=1260",
  primary: "#061a1c",
  bg: "#ffffff",
  ink: "#000000",
  radius: 5,
  font: "Shopify-Inter"
 },
 slack: {
  id: "slack",
  url: "https://slack.com/",
  ok: true,
  og: "https://a.slack-edge.com/73a2348/marketing/img/homepage/revamped-24/unfurl/hp-revamp-unfurl.jpg",
  primary: "",
  bg: "#ffffff",
  ink: "#1d1c1d",
  radius: 0,
  font: ""
 },
 spacex: {
  id: "spacex",
  url: "https://spacex.com",
  ok: false
 },
 spotify: {
  id: "spotify",
  url: "https://spotify.com",
  ok: false
 },
 starbucks: {
  id: "starbucks",
  url: "https://www.starbucks.com/",
  ok: true,
  og: "https://www.starbucks.com/assets/icons/summary_square.png",
  primary: "#006242",
  bg: "#ffffff",
  ink: "#006242",
  radius: 50,
  font: ""
 },
 stripe: {
  id: "stripe",
  url: "https://stripe.com/cn",
  ok: true,
  og: "https://b.stripecdn.com/mkt-ssr-statics/assets/_next/static/media/stripe.37119086.jpg",
  primary: "#ff6201",
  bg: "#ffffff",
  ink: "#000000",
  radius: 0,
  font: ""
 },
 supabase: {
  id: "supabase",
  url: "https://supabase.com/",
  ok: true,
  og: "https://supabase.com/images/og/supabase-og.png",
  primary: "#bda4ff",
  bg: "#ffffff",
  ink: "#15593b",
  radius: 8,
  font: "var(--font-heading)"
 },
 superhuman: {
  id: "superhuman",
  url: "https://superhuman.com/",
  ok: true,
  og: "https://superhumanstatic.com/vwfkeyj6n9ac/70d5WBekIRRrA200BtyOob/7ecef93df6ed744b4e7df600140732e1/HP-Meta-Image-8-12-2026__1_.gif",
  primary: "#fbbc05",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 tesla: {
  id: "tesla",
  url: "https://tesla.com",
  ok: false
 },
 theverge: {
  id: "theverge",
  url: "https://theverge.com",
  ok: false
 },
 "together.ai": {
  id: "together.ai",
  url: "https://www.together.ai/",
  ok: true,
  og: "https://cdn.prod.website-files.com/69654e88dce9154b5f1206dd/69a49f86fc70648ca04854f6_OG-image-home.png",
  primary: "#fc4c02",
  bg: "#ffffff",
  ink: "#000000",
  radius: 3,
  font: ""
 },
 uber: {
  id: "uber",
  url: "https://uber.com",
  ok: false
 },
 vercel: {
  id: "vercel",
  url: "https://vercel.com/",
  ok: true,
  og: "https://lishhsx6kmthaacj.public.blob.vercel-storage.com/og-home-not-x.png",
  primary: "",
  bg: "#ffffff",
  ink: "#000000",
  radius: 0,
  font: "var(--font-mono)"
 },
 vodafone: {
  id: "vodafone",
  url: "https://www.vodafone.com/",
  ok: true,
  og: "https://www.vodafone.com/~/media/Images/V/vodafone/universal/logos/og-logo.jpg",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: "Inter"
 },
 voltagent: {
  id: "voltagent",
  url: "https://voltagent.com/",
  ok: true,
  og: "",
  primary: "",
  bg: "",
  ink: "",
  radius: 0,
  font: ""
 },
 warp: {
  id: "warp",
  url: "https://warp.com",
  ok: false
 },
 webflow: {
  id: "webflow",
  url: "https://webflow.com/",
  ok: true,
  og: "https://cdn.prod.website-files.com/686294e263eb7e215bd232f7/6a048234cec10a58c38e1758_webflow-og.jpg",
  primary: "#146ef5",
  bg: "#ffffff",
  ink: "#080808",
  radius: 10,
  font: "Inconsolata"
 },
 wired: {
  id: "wired",
  url: "https://wired.com",
  ok: false
 },
 wise: {
  id: "wise",
  url: "https://wise.com/",
  ok: true,
  og: "https://wise.com/public-resources/assets/icons/wise-personal/share_landscape.png",
  primary: "#083400",
  bg: "",
  ink: "#083400",
  radius: 0,
  font: ""
 },
 "x.ai": {
  id: "x.ai",
  url: "https://x.ai",
  ok: false
 },
 zapier: {
  id: "zapier",
  url: "https://zapier.com/",
  ok: true,
  og: "https://res.cloudinary.com/zapier-media/image/upload/q_auto/f_auto/v1776210705/Governance/og-image-homepage_mskeaq.png",
  primary: "#201515",
  bg: "#f9f7f3",
  ink: "#201515",
  radius: 0,
  font: ""
 },
 dji: {
  id: "dji",
  url: "https://www.dji.com/cn",
  ok: true,
  og: "https://www-cdn.djiits.com/dps/de46652dd99c67d4f8d17607e3bf0dce.jpg",
  primary: "#3b63a9",
  bg: "#ffffff",
  ink: "#000000",
  radius: 6,
  font: ""
 }
}
