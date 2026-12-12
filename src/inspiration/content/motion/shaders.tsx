/**
 * 着色器风格动效（24 条）。
 *
 * ── 为什么不用 `@paper-design/shaders` ───────────────────────────────────
 * 那个库是 WebGL canvas：预览很漂亮，但**拖到画布就死了**。画布里的组件是
 * `sandbox=""` 的 iframe + 一段自包含 HTML（不变量 11：禁 `<script>`），
 * 运行时代码带不进去，canvas 只能被 `serializeDemo` 光栅化成一张静态图。
 * 「能预览不能使用」正是这次要避免的结果。
 *
 * 所以这里用 **CSS 渐变 + 混合模式 + 滤镜** 复刻同一类视觉：它们由浏览器渲染、
 * 能被序列化成关键帧、拖到画布后仍然在动，也能被导出器带到 HTML / React 产物里。
 * 代价是做不到真正的逐像素折射 —— 每条 description 里都写明了它属于哪一类近似。
 */
import type { EntryDraft } from '@/lib/registry/types'
import { KF, Stage } from '@/lib/kit'

const full = { position: 'absolute' as const, inset: 0 }

function MeshGradient() {
  return (
    <Stage bg="#08080C">
      <KF css="@keyframes s70a{0%,100%{transform:translate(-8%,-6%) scale(1.1)}50%{transform:translate(8%,6%) scale(1.25)}}" />
      <div style={{ ...full, overflow: 'hidden', filter: 'blur(12px)' }}>
        <div style={{ ...full, background: 'radial-gradient(circle at 30% 30%,#7C3AED,transparent 55%),radial-gradient(circle at 70% 40%,#22D3EE,transparent 52%),radial-gradient(circle at 50% 80%,#F472B6,transparent 55%)', animation: 's70a 12s ease-in-out infinite' }} />
      </div>
      <span style={{ position: 'relative', fontSize: 11, letterSpacing: '.24em', color: 'rgba(255,255,255,.85)' }}>MESH</span>
    </Stage>
  )
}

function AuroraVeil() {
  return (
    <Stage bg="#05060A">
      <KF css="@keyframes s70b{0%,100%{transform:translateY(-10%) rotate(-4deg)}50%{transform:translateY(10%) rotate(4deg)}}@keyframes s70c{0%,100%{opacity:.55}50%{opacity:.95}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '-20%', right: '-20%', top: '10%', height: '120%', background: 'conic-gradient(from 180deg at 50% 50%,#0EA5E9,#22C55E,#A855F7,#0EA5E9)', filter: 'blur(28px)', opacity: 0.5, animation: 's70b 14s ease-in-out infinite, s70c 9s ease-in-out infinite' }} />
      </div>
    </Stage>
  )
}

function LiquidMetal() {
  return (
    <Stage bg="#0A0A0C">
      <KF css="@keyframes s70d{to{transform:rotate(360deg)}}@keyframes s70e{0%,100%{filter:blur(6px) contrast(1.4)}50%{filter:blur(10px) contrast(1.9)}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: -40, background: 'conic-gradient(from 0deg,#8E9BAE,#F8FAFC,#6B7280,#E5E7EB,#4B5563,#F8FAFC,#8E9BAE)', animation: 's70d 18s linear infinite, s70e 7s ease-in-out infinite' }} />
      </div>
      <div style={{ position: 'relative', width: 120, height: 58, borderRadius: 12, background: 'rgba(10,10,12,.55)', backdropFilter: 'blur(6px)', border: '1px solid rgba(255,255,255,.28)' }} />
    </Stage>
  )
}

function ChromaAberration() {
  return (
    <Stage bg="#08080B">
      <KF css="@keyframes s70f{0%,100%{transform:translate(-2px,0)}50%{transform:translate(2px,0)}}" />
      <div style={{ position: 'relative', fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
        <span style={{ position: 'absolute', inset: 0, color: '#22D3EE', mixBlendMode: 'screen', animation: 's70f 2.4s ease-in-out infinite' }}>REFRACT</span>
        <span style={{ position: 'absolute', inset: 0, color: '#F472B6', mixBlendMode: 'screen', animation: 's70f 2.4s ease-in-out infinite reverse' }}>REFRACT</span>
        <span style={{ position: 'relative', color: '#F8FAFC' }}>REFRACT</span>
      </div>
    </Stage>
  )
}

function HalftoneDots() {
  return (
    <Stage bg="#0B0B0F">
      <KF css="@keyframes s70g{0%,100%{background-size:6px 6px}50%{background-size:10px 10px}}" />
      <div
        style={{
          ...full,
          backgroundImage: 'radial-gradient(circle,#A5B4FC 1.4px,transparent 1.6px)',
          backgroundSize: '7px 7px',
          animation: 's70g 6s ease-in-out infinite',
          opacity: 0.85,
        }}
      />
    </Stage>
  )
}

function CrtScanlines() {
  return (
    <Stage bg="#04120C">
      <KF css="@keyframes s70h{0%,100%{opacity:.18}50%{opacity:.32}}@keyframes s70i{0%{transform:translateY(-100%)}100%{transform:translateY(100%)}}" />
      <div style={{ ...full, backgroundImage: 'repeating-linear-gradient(0deg,rgba(52,211,153,.45) 0 1px,transparent 1px 3px)', animation: 's70h 1.2s steps(2) infinite' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, height: 40, background: 'linear-gradient(180deg,transparent,rgba(52,211,153,.18),transparent)', animation: 's70i 3.4s linear infinite' }} />
    </Stage>
  )
}

function Caustics() {
  return (
    <Stage bg="#03121A">
      <KF css="@keyframes s70j{0%,100%{transform:translate(-10px,-6px) scale(1)}50%{transform:translate(12px,8px) scale(1.2)}}@keyframes s70k{0%,100%{transform:translate(10px,6px) scale(1.1)}50%{transform:translate(-12px,-8px) scale(.95)}}" />
      <div style={{ ...full, overflow: 'hidden', filter: 'blur(9px)' }}>
        <div style={{ position: 'absolute', left: 30, top: 10, width: 120, height: 90, borderRadius: '50% 40% 60% 45%', background: 'radial-gradient(circle,rgba(125,211,252,.75),transparent 70%)', animation: 's70j 8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', right: 20, bottom: 0, width: 130, height: 100, borderRadius: '45% 55% 40% 60%', background: 'radial-gradient(circle,rgba(56,189,248,.55),transparent 70%)', animation: 's70k 10s ease-in-out infinite' }} />
      </div>
    </Stage>
  )
}

function IridescentFoil() {
  return (
    <Stage bg="#0A0A0C">
      <KF css="@keyframes s70l{0%{filter:hue-rotate(0) saturate(1.2)}100%{filter:hue-rotate(360deg) saturate(1.2)}}@keyframes s70m{to{transform:rotate(360deg)}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: -30, background: 'conic-gradient(from 90deg,#FDE68A,#FCA5A5,#C4B5FD,#67E8F9,#A7F3D0,#FDE68A)', animation: 's70m 12s linear infinite, s70l 9s linear infinite' }} />
        <div style={{ ...full, background: 'linear-gradient(120deg,rgba(0,0,0,.65),transparent 45%,rgba(255,255,255,.28) 60%,rgba(0,0,0,.7))' }} />
      </div>
    </Stage>
  )
}

function PlasmaBlend() {
  return (
    <Stage bg="#07070A">
      <KF css="@keyframes s70n{to{transform:rotate(360deg)}}@keyframes s70o{to{transform:rotate(-360deg)}}" />
      <div style={{ ...full, overflow: 'hidden', filter: 'blur(14px) saturate(1.4)' }}>
        <div style={{ position: 'absolute', inset: -30, background: 'conic-gradient(from 0deg,#7C3AED,#0EA5E9,#7C3AED)', animation: 's70n 9s linear infinite' }} />
        <div style={{ position: 'absolute', inset: -30, background: 'conic-gradient(from 120deg,#F472B6,transparent 40%,#22D3EE,transparent 80%)', mixBlendMode: 'screen', animation: 's70o 13s linear infinite' }} />
      </div>
    </Stage>
  )
}

function WaterRipple() {
  return (
    <Stage bg="#041018">
      <KF css="@keyframes s70p{0%{transform:scale(.2);opacity:.9}100%{transform:scale(1.9);opacity:0}}" />
      <div style={{ position: 'relative', width: 130, height: 130, display: 'grid', placeItems: 'center' }}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ position: 'absolute', width: 60, height: 60, borderRadius: 99, border: '1.5px solid rgba(125,211,252,.7)', animation: `s70p 3.2s ${i * 0.8}s ease-out infinite` }} />
        ))}
        <span style={{ width: 12, height: 12, borderRadius: 99, background: 'rgba(125,211,252,.9)' }} />
      </div>
    </Stage>
  )
}

function GradientNoise() {
  return (
    <Stage bg="#0A0A0F">
      <KF css="@keyframes s70q{0%,100%{transform:translate(0,0)}33%{transform:translate(-2%,1%)}66%{transform:translate(1%,-2%)}}@keyframes s70r{0%,100%{opacity:.22}50%{opacity:.34}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        <div style={{ ...full, background: 'linear-gradient(135deg,#1E1B4B,#0B1120 55%,#052E2B)' }} />
        <div
          style={{
            ...full,
            backgroundImage: 'radial-gradient(rgba(255,255,255,.85) .4px,transparent .5px),radial-gradient(rgba(255,255,255,.5) .4px,transparent .5px)',
            backgroundSize: '3px 3px, 5px 5px',
            backgroundPosition: '0 0, 1px 2px',
            animation: 's70q .8s steps(3) infinite, s70r 4s ease-in-out infinite',
          }}
        />
      </div>
    </Stage>
  )
}

function NeonTube() {
  return (
    <Stage bg="#07070A">
      <KF css="@keyframes s70s{0%,100%{box-shadow:0 0 8px #F472B6,0 0 24px rgba(244,114,182,.6);opacity:.75}50%{box-shadow:0 0 16px #F472B6,0 0 48px rgba(244,114,182,.85);opacity:1}}" />
      <div style={{ width: 150, height: 3, borderRadius: 3, background: '#FBCFE8', animation: 's70s 2.4s ease-in-out infinite' }} />
    </Stage>
  )
}

function DotMatrixWave() {
  return (
    <Stage bg="#08080C">
      <KF css="@keyframes s70t{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12,10px)', gap: 7 }}>
        {Array.from({ length: 48 }).map((_, i) => (
          <span
            key={i}
            style={{
              width: 10,
              height: 10,
              borderRadius: 99,
              background: '#A5B4FC',
              animation: `s70t 2.4s ${((i % 12) * 0.09 + Math.floor(i / 12) * 0.06).toFixed(2)}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </Stage>
  )
}

function PixelSort() {
  return (
    <Stage bg="#0B0B10">
      <KF css="@keyframes s70u{0%,100%{transform:translateX(0)}50%{transform:translateX(-18px)}}@keyframes s70v{0%,100%{transform:translateX(0)}50%{transform:translateX(22px)}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: -20,
              right: -20,
              top: i * 17,
              height: i % 3 === 0 ? 9 : 4,
              background: ['linear-gradient(90deg,#7C3AED,transparent)', 'linear-gradient(90deg,transparent,#22D3EE)', 'linear-gradient(90deg,#F472B6,transparent)'][i % 3],
              opacity: 0.65,
              animation: `${i % 2 ? 's70u' : 's70v'} ${3 + (i % 4)}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </Stage>
  )
}

function LiquidBlob() {
  return (
    <Stage bg="#07070B">
      <KF css="@keyframes s70w{0%,100%{border-radius:46% 54% 58% 42%/52% 44% 56% 48%;transform:rotate(0) scale(1)}50%{border-radius:58% 42% 44% 56%/44% 58% 42% 56%;transform:rotate(18deg) scale(1.08)}}" />
      <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 92, height: 92, background: 'linear-gradient(140deg,#22D3EE,#7C3AED 60%,#F472B6)', filter: 'blur(2px)', animation: 's70w 9s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 60, height: 60, borderRadius: 99, background: 'rgba(255,255,255,.14)', backdropFilter: 'blur(4px)' }} />
      </div>
    </Stage>
  )
}

function HolographicCard() {
  return (
    <Stage bg="#0A0A0D">
      <KF css="@keyframes s70x{0%{filter:hue-rotate(0)}100%{filter:hue-rotate(360deg)}}@keyframes s70y{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}" />
      <div style={{ position: 'relative', width: 168, height: 96, borderRadius: 12, overflow: 'hidden', animation: 's70y 5s ease-in-out infinite' }}>
        <div style={{ ...full, background: 'linear-gradient(115deg,#FDE68A,#F9A8D4,#A5B4FC,#67E8F9,#FDE68A)', animation: 's70x 10s linear infinite' }} />
        <div style={{ ...full, background: 'linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,.15) 40%,rgba(0,0,0,.6))' }} />
        <div style={{ position: 'absolute', left: 12, bottom: 12, fontSize: 10, letterSpacing: '.18em', color: 'rgba(255,255,255,.9)' }}>HOLO · 04</div>
      </div>
    </Stage>
  )
}

function VolumetricBeams() {
  return (
    <Stage bg="#05060A">
      <KF css="@keyframes s70z{0%,100%{transform:rotate(-6deg);opacity:.55}50%{transform:rotate(6deg);opacity:.9}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: '50%',
              top: '-40%',
              width: 60,
              height: '180%',
              marginLeft: -30 + i * 34,
              background: 'linear-gradient(180deg,rgba(255,255,255,.22),transparent 70%)',
              filter: 'blur(10px)',
              transformOrigin: 'top center',
              animation: `s70z ${7 + i * 1.5}s ${i * 0.4}s ease-in-out infinite`,
            }}
          />
        ))}
      </div>
    </Stage>
  )
}

function StaticNoise() {
  return (
    <Stage bg="#0B0B0F">
      <KF css="@keyframes s71a{0%{background-position:0 0}25%{background-position:-3px 2px}50%{background-position:2px -3px}75%{background-position:-2px -2px}100%{background-position:0 0}}" />
      <div
        style={{
          ...full,
          backgroundImage: 'radial-gradient(rgba(255,255,255,.55) .5px,transparent .6px)',
          backgroundSize: '2px 2px',
          opacity: 0.35,
          animation: 's71a .35s steps(4) infinite',
        }}
      />
      <span style={{ position: 'relative', fontSize: 10, letterSpacing: '.3em', color: 'rgba(255,255,255,.7)' }}>NO SIGNAL</span>
    </Stage>
  )
}

function MoltenGradient() {
  return (
    <Stage bg="#0A0605">
      <KF css="@keyframes s71b{0%,100%{transform:translate(-12px,6px) scale(1.1)}50%{transform:translate(14px,-8px) scale(1.3)}}@keyframes s71c{0%,100%{transform:translate(10px,-6px) scale(1.2)}50%{transform:translate(-14px,10px) scale(.95)}}" />
      <div style={{ ...full, overflow: 'hidden', filter: 'blur(10px) saturate(1.5) contrast(1.2)' }}>
        <div style={{ position: 'absolute', left: 20, top: 20, width: 150, height: 110, borderRadius: 99, background: 'radial-gradient(circle,#F59E0B,#DC2626 55%,transparent 72%)', animation: 's71b 11s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', right: 10, bottom: 0, width: 130, height: 110, borderRadius: 99, background: 'radial-gradient(circle,#7C2D12,#450A0A 60%,transparent 75%)', animation: 's71c 13s ease-in-out infinite' }} />
      </div>
    </Stage>
  )
}

function GridDistortion() {
  return (
    <Stage bg="#07070C">
      <KF css="@keyframes s71d{0%,100%{transform:perspective(220px) rotateX(48deg) translateY(0)}50%{transform:perspective(220px) rotateX(48deg) translateY(10px)}}@keyframes s71e{0%,100%{opacity:.35}50%{opacity:.8}}" />
      <div style={{ ...full, overflow: 'hidden' }}>
        <div
          style={{
            position: 'absolute',
            inset: '-40%',
            backgroundImage: 'linear-gradient(rgba(129,140,248,.55) 1px,transparent 1px),linear-gradient(90deg,rgba(129,140,248,.35) 1px,transparent 1px)',
            backgroundSize: '24px 24px',
            animation: 's71d 5s ease-in-out infinite, s71e 5s ease-in-out infinite',
          }}
        />
      </div>
    </Stage>
  )
}

function SoftBody() {
  return (
    <Stage bg="#08080D">
      <KF css="@keyframes s71f{0%,100%{transform:scale(1,1)}30%{transform:scale(1.18,.86)}60%{transform:scale(.9,1.12)}80%{transform:scale(1.04,.97)}}" />
      <div style={{ width: 74, height: 74, borderRadius: '42% 58% 55% 45%/48% 52% 48% 52%', background: 'linear-gradient(150deg,#34D399,#0EA5E9)', filter: 'blur(.5px)', animation: 's71f 5.5s cubic-bezier(.4,0,.2,1) infinite' }} />
    </Stage>
  )
}

function RefractionGlass() {
  return (
    <Stage bg="#0A0A0F">
      <KF css="@keyframes s71g{0%,100%{transform:translate(-4px,-2px)}50%{transform:translate(6px,4px)}}" />
      <div style={{ ...full, background: 'linear-gradient(135deg,#1E1B4B,#0B1120 60%,#3B0764)' }} />
      <div
        style={{
          position: 'absolute',
          left: '32%',
          top: '18%',
          width: 110,
          height: 74,
          borderRadius: 16,
          background: 'linear-gradient(140deg,rgba(255,255,255,.24),rgba(255,255,255,.04))',
          border: '1px solid rgba(255,255,255,.35)',
          backdropFilter: 'blur(3px)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.6)',
          animation: 's71g 6s ease-in-out infinite',
        }}
      />
    </Stage>
  )
}

function ChromaticRipple() {
  return (
    <Stage bg="#08080C">
      <KF css="@keyframes s71h{0%{transform:scale(.4);opacity:.9}100%{transform:scale(2);opacity:0}}" />
      <div style={{ position: 'relative', display: 'grid', placeItems: 'center', width: 120, height: 120 }}>
        {['#22D3EE', '#F472B6', '#A3E635'].map((c, i) => (
          <span
            key={c}
            style={{
              position: 'absolute',
              width: 70,
              height: 70,
              borderRadius: 99,
              border: `1.5px solid ${c}`,
              mixBlendMode: 'screen',
              animation: `s71h 2.8s ${i * 0.18}s ease-out infinite`,
            }}
          />
        ))}
      </div>
    </Stage>
  )
}

function DitherField() {
  return (
    <Stage bg="#07070A">
      <KF css="@keyframes s71i{0%,100%{background-size:4px 4px}50%{background-size:8px 8px}}@keyframes s71j{0%,100%{transform:translate(0,0)}50%{transform:translate(-2px,1px)}}" />
      <div
        style={{
          ...full,
          backgroundImage:
            'radial-gradient(rgba(255,255,255,.85) .5px,transparent .6px),radial-gradient(rgba(34,211,238,.7) .5px,transparent .6px)',
          backgroundSize: '4px 4px, 6px 6px',
          backgroundPosition: '0 0, 2px 2px',
          animation: 's71i 5s ease-in-out infinite, s71j .5s steps(2) infinite',
        }}
      />
    </Stage>
  )
}

export default [
  {
    id: 'shader-mesh-gradient',
    name: { zh: '网格渐变', en: 'Mesh gradient' },
    description: {
      zh: '三团径向渐变在模糊层里互相穿插并缓慢缩放 —— 最通用的「贵一点的背景」。',
      en: 'Three radial gradients drift and scale inside a blur layer: the most general “expensive background”.',
    },
    category: 'shader',
    tags: ['shader', 'mesh', 'gradient', 'background'],
    engines: ['css'],
    deps: [],
    demo: MeshGradient,
  },
  {
    id: 'shader-aurora',
    name: { zh: '极光幕', en: 'Aurora veil' },
    description: {
      zh: '锥形渐变加 28px 模糊横向铺开，整体上下摆动 —— 近似大气极光，不是体积光。',
      en: 'A conic gradient blurred 28px and swayed vertically: an approximation of aurora, not volumetric light.',
    },
    category: 'shader',
    tags: ['shader', 'aurora', 'conic', 'blur'],
    engines: ['css'],
    deps: [],
    demo: AuroraVeil,
  },
  {
    id: 'shader-liquid-metal',
    name: { zh: '液态金属', en: 'Liquid metal' },
    description: {
      zh: '明暗交替的锥形渐变 18s 转一圈，模糊与对比度同时呼吸 —— 近似拉丝金属。',
      en: 'A light/dark conic gradient rotates over 18s while blur and contrast breathe: brushed-metal approximation.',
    },
    category: 'shader',
    tags: ['shader', 'metal', 'conic', 'surface'],
    engines: ['css'],
    deps: [],
    demo: LiquidMetal,
  },
  {
    id: 'shader-chroma',
    name: { zh: '色散文字', en: 'Chromatic text' },
    description: {
      zh: '青与品红两层以 screen 混合错位 2px，主字保持白色 —— 近似镜头色散。',
      en: 'Cyan and magenta copies offset 2px on screen blend under a white master: lens dispersion, approximated.',
    },
    category: 'shader',
    tags: ['shader', 'chromatic', 'text', 'blend'],
    engines: ['css'],
    deps: [],
    demo: ChromaAberration,
  },
  {
    id: 'shader-halftone',
    name: { zh: '半调网点', en: 'Halftone dots' },
    description: {
      zh: '点阵背景的 `background-size` 在 6–10px 之间呼吸，模拟印刷网点的疏密变化。',
      en: 'The dot lattice’s background-size breathes between 6 and 10px, mimicking halftone density.',
    },
    category: 'shader',
    tags: ['shader', 'halftone', 'dots', 'print'],
    engines: ['css'],
    deps: [],
    demo: HalftoneDots,
  },
  {
    id: 'shader-crt',
    name: { zh: 'CRT 扫描线', en: 'CRT scanlines' },
    description: {
      zh: '1px 横线以 steps(2) 抖动，再叠一道缓慢下移的亮带 —— 老显示器的两种缺陷。',
      en: '1px lines jitter on steps(2) under a slow bright band: two artefacts of an old display.',
    },
    category: 'shader',
    tags: ['shader', 'crt', 'scanline', 'retro'],
    engines: ['css'],
    deps: [],
    demo: CrtScanlines,
  },
  {
    id: 'shader-caustics',
    name: { zh: '水面焦散', en: 'Water caustics' },
    description: {
      zh: '两个不规则圆角光斑在深青底上缓慢游动，9px 模糊把它们揉成水光。',
      en: 'Two irregular light patches drift on deep teal; a 9px blur blends them into water light.',
    },
    category: 'shader',
    tags: ['shader', 'caustics', 'water', 'light'],
    engines: ['css'],
    deps: [],
    demo: Caustics,
  },
  {
    id: 'shader-iridescent',
    name: { zh: '虹彩箔', en: 'Iridescent foil' },
    description: {
      zh: '锥形彩虹渐变旋转 + `hue-rotate` 循环，再压一层斜向高光 —— 近似镭射纸。',
      en: 'A rotating rainbow conic plus a hue-rotate loop under a diagonal sheen: laser foil, approximated.',
    },
    category: 'shader',
    tags: ['shader', 'iridescent', 'foil', 'hue'],
    engines: ['css'],
    deps: [],
    demo: IridescentFoil,
  },
  {
    id: 'shader-plasma',
    name: { zh: '等离子', en: 'Plasma' },
    description: {
      zh: '两层锥形渐变反向旋转并以 screen 叠加，模糊后颜色互相渗透。',
      en: 'Two conic gradients rotate in opposite directions on screen blend; blur lets the colours bleed.',
    },
    category: 'shader',
    tags: ['shader', 'plasma', 'conic', 'blend'],
    engines: ['css'],
    deps: [],
    demo: PlasmaBlend,
  },
  {
    id: 'shader-ripple',
    name: { zh: '水波扩散', en: 'Water ripple' },
    description: {
      zh: '四圈同心圆按 0.8s 错相放大到 1.9 并淡出 —— 一次落水，四次余波。',
      en: 'Four rings scale to 1.9 and fade 0.8s apart: one drop, four aftershocks.',
    },
    category: 'shader',
    tags: ['shader', 'ripple', 'rings', 'water'],
    engines: ['css'],
    deps: [],
    demo: WaterRipple,
  },
  {
    id: 'shader-gradient-noise',
    name: { zh: '渐变噪点', en: 'Gradient noise' },
    description: {
      zh: '深色渐变上盖两层不同步的点阵，颗粒以 steps(3) 抖动 —— 近似胶片噪声。',
      en: 'Two out-of-sync dot lattices jitter on steps(3) over a dark gradient: film-noise approximation.',
    },
    category: 'shader',
    tags: ['shader', 'noise', 'grain', 'gradient'],
    engines: ['css'],
    deps: [],
    demo: GradientNoise,
  },
  {
    id: 'shader-neon-tube',
    name: { zh: '霓虹灯管', en: 'Neon tube' },
    description: {
      zh: '一根 3px 灯管的两层 box-shadow 同步呼吸 —— 霓虹靠外发光，不靠亮度。',
      en: 'A 3px tube breathes two layers of box-shadow: neon is outer glow, not brightness.',
    },
    category: 'shader',
    tags: ['shader', 'neon', 'glow', 'light'],
    engines: ['css'],
    deps: [],
    demo: NeonTube,
  },
  {
    id: 'shader-dot-matrix',
    name: { zh: '点阵波', en: 'Dot matrix wave' },
    description: {
      zh: '48 个点按「列 × 行」的延迟放大到 1 再收回，波沿对角线扫过。',
      en: 'Forty-eight dots scale to 1 on a column-plus-row delay, so the wave sweeps diagonally.',
    },
    category: 'shader',
    tags: ['shader', 'dots', 'wave', 'matrix'],
    engines: ['css'],
    deps: [],
    demo: DotMatrixWave,
  },
  {
    id: 'shader-pixel-sort',
    name: { zh: '像素排序', en: 'Pixel sort' },
    description: {
      zh: '九条横向色带以不同周期左右错位，模拟 glitch 艺术里的像素排序。',
      en: 'Nine horizontal bands shift on different periods, imitating pixel-sorting glitch art.',
    },
    category: 'shader',
    tags: ['shader', 'glitch', 'pixelsort', 'bands'],
    engines: ['css'],
    deps: [],
    demo: PixelSort,
  },
  {
    id: 'shader-liquid-blob',
    name: { zh: '液态色块', en: 'Liquid blob' },
    description: {
      zh: '八个圆角值各不相同的形状在 9s 内往复变化，中间压一块半透明玻璃。',
      en: 'A shape cycles through eight different corner radii over 9s with a glass disc on top.',
    },
    category: 'shader',
    tags: ['shader', 'blob', 'liquid', 'morph'],
    engines: ['css'],
    deps: [],
    demo: LiquidBlob,
  },
  {
    id: 'shader-holographic',
    name: { zh: '全息卡', en: 'Holographic card' },
    description: {
      zh: '彩虹渐变以 `hue-rotate` 循环，再叠一层上下压暗 —— 卡片在光下换色的近似。',
      en: 'A rainbow gradient cycles on hue-rotate under top/bottom darkening: a card shifting colour in light.',
    },
    category: 'shader',
    tags: ['shader', 'holo', 'card', 'gradient'],
    engines: ['css'],
    deps: [],
    demo: HolographicCard,
  },
  {
    id: 'shader-volumetric',
    name: { zh: '体积光', en: 'Volumetric beams' },
    description: {
      zh: '三道光柱以不同周期摆动并模糊 10px —— 近似舞台灯，不是真的体积散射。',
      en: 'Three blurred beams sway on different periods: stage-light approximation, not true scattering.',
    },
    category: 'shader',
    tags: ['shader', 'beams', 'light', 'stage'],
    engines: ['css'],
    deps: [],
    demo: VolumetricBeams,
  },
  {
    id: 'shader-static',
    name: { zh: '电视雪花', en: 'Static noise' },
    description: {
      zh: '2px 点阵以 steps(4) 在四个方向抖动，0.35s 一轮 —— 雪花是「换得快」而不是「变得多」。',
      en: 'A 2px dot lattice jitters across four offsets on steps(4) every 0.35s: static is speed, not variety.',
    },
    category: 'shader',
    tags: ['shader', 'static', 'noise', 'tv'],
    engines: ['css'],
    deps: [],
    demo: StaticNoise,
  },
  {
    id: 'shader-molten',
    name: { zh: '熔岩渐变', en: 'Molten gradient' },
    description: {
      zh: '两团橙红光斑反向漂移，模糊 + 提高饱和度与对比 —— 近似热辐射。',
      en: 'Two orange blobs drift in opposite directions under blur, saturation and contrast: heat, approximated.',
    },
    category: 'shader',
    tags: ['shader', 'molten', 'warm', 'gradient'],
    engines: ['css'],
    deps: [],
    demo: MoltenGradient,
  },
  {
    id: 'shader-grid-distortion',
    name: { zh: '网格透视扭曲', en: 'Grid distortion' },
    description: {
      zh: '网格整体绕 X 轴倾斜 48°，再上下平移 10px —— 透视本身就是一种扭曲。',
      en: 'The grid tilts 48° on X and pans 10px: perspective alone is a form of distortion.',
    },
    category: 'shader',
    tags: ['shader', 'grid', 'perspective', 'distortion'],
    engines: ['css'],
    deps: [],
    demo: GridDistortion,
  },
  {
    id: 'shader-soft-body',
    name: { zh: '软体挤压', en: 'Soft body squash' },
    description: {
      zh: '形状在 X/Y 上交替压扁与拉长（1.18/0.86），体积感来自变形而不是阴影。',
      en: 'The shape alternates squash and stretch (1.18/0.86); volume comes from deformation, not shadow.',
    },
    category: 'shader',
    tags: ['shader', 'squash', 'softbody', 'morph'],
    engines: ['css'],
    deps: [],
    demo: SoftBody,
  },
  {
    id: 'shader-refraction',
    name: { zh: '玻璃折射', en: 'Glass refraction' },
    description: {
      zh: '半透明玻璃面板带 3px 背景模糊与内高光，缓慢平移 —— 折射的近似做法。',
      en: 'A translucent panel with 3px backdrop blur and an inset highlight drifts slowly: refraction, approximated.',
    },
    category: 'shader',
    tags: ['shader', 'glass', 'refraction', 'blur'],
    engines: ['css'],
    deps: [],
    demo: RefractionGlass,
  },
  {
    id: 'shader-chromatic-ripple',
    name: { zh: '色差涟漪', en: 'Chromatic ripple' },
    description: {
      zh: '青、品红、柠檬三圈以 screen 混合错相扩散 —— 三通道分离的涟漪。',
      en: 'Cyan, magenta and lime rings expand out of phase on screen blend: a ripple split into channels.',
    },
    category: 'shader',
    tags: ['shader', 'chromatic', 'ripple', 'blend'],
    engines: ['css'],
    deps: [],
    demo: ChromaticRipple,
  },
  {
    id: 'shader-dither',
    name: { zh: '抖动网点', en: 'Dither field' },
    description: {
      zh: '两层不同步的点阵在 4–8px 之间呼吸并轻微抖动，模拟有序抖动的灰度过渡。',
      en: 'Two out-of-sync dot lattices breathe between 4 and 8px while jittering: ordered dithering, approximated.',
    },
    category: 'shader',
    tags: ['shader', 'dither', 'dots', 'retro'],
    engines: ['css'],
    deps: [],
    demo: DitherField,
  },
] satisfies EntryDraft[]
