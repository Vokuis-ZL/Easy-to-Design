/**
 * SmoothUI-inspired visual forms, re-implemented in plain HTML + CSS.
 *
 * The upstream library (smoothui.dev, MIT) is React 19 + Tailwind v4 + Motion/GSAP,
 * which is not compatible with this project's stack. So nothing here is copied: each
 * entry re-implements the *visual / motion intent* of a SmoothUI component using only
 * self-contained HTML + CSS, the same shape as the galaxy snippets in `src/galaxy/**`.
 *
 * Hard rules every entry obeys (enforced by `smoothui.test.ts`):
 *   - self-contained: inline `<style>`, no `<script>`, no external URL
 *   - fluid: fills whatever box it is dropped into (100% / 100% + clamp + vmin)
 *   - `prefers-reduced-motion: reduce` shuts every animation off
 *   - at most 3 concurrent infinite `animation`s (a few text-stagger entries are the
 *     documented exception: transform + opacity on inline spans only)
 */
export interface SmoothItem {
  /** Unique id, must start with "sm-", e.g. "sm-aurora-curtain" */
  id: string;
  /** Display name, English, e.g. "Aurora Curtain" */
  name: string;
  /** One-line summary of what this form does, English, max 80 chars */
  desc: string;
  /** Comma separated lowercase English tags for library search */
  tags: string;
  /** Self-contained HTML fragment; may contain <style>, no <script>, no external refs */
  code: string;
}

export const SMOOTHUI: SmoothItem[] = [
  {
    id: "sm-aurora-curtain",
    name: "Aurora Curtain",
    desc: "Northern-light ribbons drifting behind a dark sky, bright core with soft halo.",
    tags: "aurora, gradient, blur, animated, shader",
    code: `<style>
html,body{margin:0;height:100%}
.c01{position:relative;width:100%;height:100%;overflow:hidden;background:radial-gradient(130% 95% at 50% 115%,#101a33,#070b16 55%,#03050b)}
.c01 i{position:absolute;left:-40%;width:180%;height:40%;border-radius:50%;filter:blur(28px);mix-blend-mode:screen;opacity:.5}
.c01 i:nth-child(1){top:2%;background:linear-gradient(90deg,#0000,#25f0a6,#0af,#9df3ff,#0000);animation:k1a 14s ease-in-out infinite}
.c01 i:nth-child(2){top:30%;background:linear-gradient(90deg,#0000,#4a6bff,#b06bff,#38f0c8,#0000);animation:k1a 19s ease-in-out infinite reverse}
.c01 i:nth-child(3){top:56%;background:linear-gradient(90deg,#0000,#ff5fd0,#7a5cff,#22e0ff,#0000);animation:k1a 24s ease-in-out infinite}
@keyframes k1a{0%,100%{transform:translate3d(-7%,0,0) rotate(-9deg) scaleY(.9)}50%{transform:translate3d(9%,-16%,0) rotate(11deg) scaleY(1.4)}}
@media (prefers-reduced-motion:reduce){.c01 i{animation:none}}
</style>
<div class="c01"><i></i><i></i><i></i></div>`,
  },
  {
    id: "sm-glass-card",
    name: "Glass Card",
    desc: "Frosted panel floating over living colour, with a specular band crossing it.",
    tags: "glass, blur, card, gradient, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c02{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(140deg,#1b2a4a,#3d1f4d 50%,#0f2b3a)}
.c02 b{position:absolute;width:60%;aspect-ratio:1;border-radius:50%;filter:blur(48px);opacity:.72}
.c02 b:nth-of-type(1){background:#ff7a59;left:-14%;top:-16%;animation:k2a 13s ease-in-out infinite}
.c02 b:nth-of-type(2){background:#38bdf8;right:-12%;bottom:-20%;animation:k2a 17s ease-in-out infinite reverse}
.c02 i{position:relative;display:block;width:min(74%,300px);padding:clamp(14px,4.4vmin,26px);border-radius:clamp(14px,3.4vmin,22px);background:rgba(255,255,255,.13);backdrop-filter:blur(14px) saturate(1.5);-webkit-backdrop-filter:blur(14px) saturate(1.5);border:1px solid rgba(255,255,255,.34);box-shadow:0 18px 40px rgba(8,10,24,.42),inset 0 1px 0 rgba(255,255,255,.5);overflow:hidden}
.c02 i::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,#0000 38%,rgba(255,255,255,.42) 50%,#0000 62%);background-size:260% 100%;animation:k2b 4.6s linear infinite}
.c02 u{display:block;text-decoration:none;position:relative;z-index:1;color:#fff;font:600 clamp(13px,3.4vmin,18px)/1.35 system-ui,sans-serif}
.c02 s{display:block;margin-top:6px;text-decoration:none;position:relative;z-index:1;color:rgba(255,255,255,.78);font:400 clamp(10px,2.5vmin,12.5px)/1.5 system-ui,sans-serif}
.c02 em{display:inline-block;margin-top:clamp(10px,2.6vmin,16px);padding:.55em 1.15em;border-radius:999px;position:relative;z-index:1;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.32);color:#fff;font:600 clamp(10px,2.4vmin,12px)/1 system-ui,sans-serif;font-style:normal}
@keyframes k2a{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(15%,-11%) scale(1.2)}}
@keyframes k2b{0%{background-position:180% 0}100%{background-position:-80% 0}}
@media (prefers-reduced-motion:reduce){.c02 b,.c02 i::after{animation:none}}
</style>
<div class="c02"><b></b><b></b><i><u>Glass Card</u><s>A frosted panel floating over living colour.</s><em>Explore</em></i></div>`,
  },
  {
    id: "sm-liquid-metal",
    name: "Liquid Metal",
    desc: "A chrome slab whose conic swirl is crushed by contrast into liquid metal.",
    tags: "metal, chrome, conic-gradient, animated, shader",
    code: `<style>
html,body{margin:0;height:100%}
.c03{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#07080c}
.c03::before{content:"";position:absolute;width:min(66%,260px);aspect-ratio:1.5;border-radius:34px;background:linear-gradient(120deg,#ff9a3c,#ff3d81 30%,#7b5cff 60%,#31e0c8 88%,#ff9a3c);filter:blur(28px) saturate(2);opacity:.85}
.c03 i{position:relative;display:flex;align-items:center;justify-content:center;width:min(66%,260px);aspect-ratio:1.5;border-radius:34px;background:conic-gradient(from 0deg,#ff7a3c,#3c6bff 20%,#25e0a8 40%,#ff3d81 60%,#7b5cff 80%,#ff7a3c);filter:contrast(26) saturate(1.3);animation:k3a 7s linear infinite;box-shadow:0 20px 50px rgba(0,0,0,.6)}
.c03 u{text-decoration:none;mix-blend-mode:overlay;color:#0a0b10;font:800 clamp(12px,3.2vmin,17px)/1.2 system-ui,sans-serif;letter-spacing:.32em}
@keyframes k3a{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.c03 i{animation:none}}
</style>
<div class="c03"><i><u>LIQUID</u></i></div>`,
  },
  {
    id: "sm-holographic-foil",
    name: "Holographic Foil",
    desc: "Iridescent foil card: a rotating spectral wash under a tilting specular band.",
    tags: "holographic, iridescent, gradient, card, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c04{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0a0b14}
.c04 i{position:relative;width:min(72%,290px);aspect-ratio:1.42;border-radius:clamp(14px,3vmin,24px);overflow:hidden;background:conic-gradient(from 0deg,#ff2d95,#ffd23f,#3ddc84,#2dc4ff,#7b5cff,#ff2d95);animation:k4a 9s linear infinite;box-shadow:0 18px 44px rgba(0,0,0,.55)}
.c04 i::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,#0000 34%,rgba(255,255,255,.75) 50%,#0000 66%);background-size:280% 100%;animation:k4b 3.4s linear infinite;mix-blend-mode:overlay}
.c04 i::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.34),#0000 42%,rgba(0,0,0,.4))}
.c04 u{position:relative;z-index:1;text-decoration:none;padding:clamp(8px,2.4vmin,13px) clamp(12px,3vmin,18px);border-radius:12px;background:rgba(10,10,20,.34);color:#fff;font:700 clamp(11px,2.9vmin,15px)/1 system-ui,sans-serif;letter-spacing:.2em}
@keyframes k4a{to{transform:rotate(1turn)}}
@keyframes k4b{0%{background-position:180% 0}100%{background-position:-80% 0}}
@media (prefers-reduced-motion:reduce){.c04 i,.c04 i::before{animation:none}}
</style>
<div class="c04"><i><u>FOIL</u></i></div>`,
  },
  {
    id: "sm-squircle",
    name: "Squircle",
    desc: "A shape that breathes between a perfect circle and a continuous-corner squircle.",
    tags: "squircle, shape, border-radius, morph, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c05{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(120% 100% at 50% 0%,#1a2236,#080a12)}
.c05 i{width:min(56%,190px);aspect-ratio:1;border-radius:50%;background:linear-gradient(150deg,#25e0c8,#3c6bff 55%,#b06bff);animation:k5a 6s ease-in-out infinite;box-shadow:0 0 60px rgba(60,107,255,.35)}
.c05 s{position:absolute;width:min(76%,258px);aspect-ratio:1;border-radius:50%;border:1px dashed rgba(255,255,255,.28);animation:k5a 6s ease-in-out infinite}
.c05 u{position:absolute;bottom:12%;text-decoration:none;color:rgba(255,255,255,.66);font:500 clamp(9px,2.2vmin,12px)/1 system-ui,sans-serif;letter-spacing:.24em}
@keyframes k5a{0%,100%{border-radius:50%;transform:rotate(0deg)}50%{border-radius:34% / 34%;transform:rotate(180deg)}}
@media (prefers-reduced-motion:reduce){.c05 i,.c05 s{animation:none}}
</style>
<div class="c05"><s></s><i></i><u>SQUIRCLE</u></div>`,
  },
  {
    id: "sm-emboss-surface",
    name: "Emboss Surface",
    desc: "A pressed panel whose highlight and shadow trade places as the light moves.",
    tags: "emboss, bevel, shadow, surface, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c06{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0d1018}
.c06 i{width:min(66%,270px);aspect-ratio:1.35;border-radius:clamp(12px,3vmin,22px);background:linear-gradient(150deg,#1b2233,#121722);animation:k6a 7s ease-in-out infinite;box-shadow:0 0 0 rgba(0,0,0,0)}
.c06 u{text-decoration:none;color:rgba(255,255,255,.82);font:600 clamp(11px,2.9vmin,15px)/1.4 system-ui,sans-serif;letter-spacing:.22em;text-align:center;padding:0 1em}
@keyframes k6a{
0%,100%{box-shadow:inset 3px 3px 7px rgba(255,255,255,.14),inset -3px -3px 7px rgba(0,0,0,.6),0 12px 26px rgba(0,0,0,.5)}
50%{box-shadow:inset -3px -3px 7px rgba(255,255,255,.14),inset 3px 3px 7px rgba(0,0,0,.6),0 12px 26px rgba(0,0,0,.5)}
}
@media (prefers-reduced-motion:reduce){.c06 i{animation:none}}
</style>
<div class="c06"><i><u>EMBOSSED</u></i></div>`,
  },
  {
    id: "sm-border-beam",
    name: "Border Beam",
    desc: "A dark card outlined by a conic light beam that runs around its perimeter.",
    tags: "border, beam, conic-gradient, card, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c07{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#070a12}
.c07 i{position:relative;display:grid;place-items:center;width:min(72%,288px);aspect-ratio:16/10}
.c07 i::before{content:"";position:absolute;inset:-2px;border-radius:20px;z-index:0;background:conic-gradient(from 0turn,#0000 .52turn,#3fe0ff .64turn,#8b5cff .72turn,#ff5fd0 .8turn,#0000 .92turn 1turn);animation:k7a 4.5s linear infinite}
.c07 i::after{content:"";position:absolute;inset:1.5px;border-radius:18px;z-index:1;background:linear-gradient(160deg,#151b28,#0b1018)}
.c07 u{position:relative;z-index:2;text-decoration:none;color:#e9edf5;font:600 clamp(11px,2.9vmin,15px)/1.4 system-ui,sans-serif;letter-spacing:.14em;text-align:center;padding:0 12%}
@keyframes k7a{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.c07 i::before{animation:none}}
</style>
<div class="c07"><i><u>BORDER BEAM</u></i></div>`,
  },
  {
    id: "sm-progressive-blur",
    name: "Progressive Blur",
    desc: "A colour field seen through stacked bands whose blur ramps up step by step.",
    tags: "blur, backdrop-filter, progressive, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c08{position:relative;width:100%;height:100%;overflow:hidden;background:#0a0e16}
.c08 u{position:absolute;left:-15%;right:-15%;top:-15%;bottom:-15%;background:conic-gradient(from 0deg at 50% 130%,#ff8a3c,#ff3d81,#8b5cff,#22e0c8,#ff8a3c);animation:k8a 10s linear infinite}
.c08 b{position:absolute;left:0;right:0;height:13%}
.c08 b:nth-of-type(1){top:0;backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px)}
.c08 b:nth-of-type(2){top:13%;backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
.c08 b:nth-of-type(3){top:26%;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
.c08 b:nth-of-type(4){top:39%;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.c08 b:nth-of-type(5){top:52%;backdrop-filter:blur(19px);-webkit-backdrop-filter:blur(19px)}
@keyframes k8a{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.c08 u{animation:none}}
</style>
<div class="c08"><u></u><b></b><b></b><b></b><b></b><b></b></div>`,
  },
  {
    id: "sm-gravity-stars",
    name: "Gravity Stars",
    desc: "Three star fields fall at different speeds toward a glowing horizon line.",
    tags: "stars, space, parallax, gradient, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c09{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(#04060d,#0a1020 70%,#121a2e)}
.c09 i{position:absolute;inset:-20% 0 0;background-image:radial-gradient(1.6px 1.6px at 20% 12%,#fff,#0000),radial-gradient(1.4px 1.4px at 62% 34%,#cfe6ff,#0000),radial-gradient(1.8px 1.8px at 84% 8%,#fff,#0000),radial-gradient(1.3px 1.3px at 38% 58%,#dbe9ff,#0000),radial-gradient(1.5px 1.5px at 8% 44%,#fff,#0000),radial-gradient(1.4px 1.4px at 74% 66%,#bcd4ff,#0000);background-size:100% 46%}
.c09 i:nth-of-type(1){animation:k9a 2.4s linear infinite;opacity:.95}
.c09 i:nth-of-type(2){background-size:100% 78%;animation:k9a 4.2s linear infinite;opacity:.6}
.c09 i:nth-of-type(3){background-size:100% 120%;animation:k9a 7s linear infinite;opacity:.35}
.c09::after{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(#0000,rgba(37,224,200,.28) 60%,rgba(37,224,200,.05))}
@keyframes k9a{from{transform:translateY(0)}to{transform:translateY(46%)}}
@media (prefers-reduced-motion:reduce){.c09 i{animation:none}}
</style>
<div class="c09"><i></i><i></i><i></i></div>`,
  },
  {
    id: "sm-gooey-filter",
    name: "Gooey Filter",
    desc: "Blur-then-contrast merges three drifting blobs into one molten shape.",
    tags: "gooey, metaball, filter, blob, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c10{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0a0e16}
.c10 s{position:absolute;inset:0;filter:blur(11px) contrast(24)}
.c10 s u{position:absolute;width:32%;aspect-ratio:1;border-radius:50%;background:#25e0c8;animation:k10a 4.2s ease-in-out infinite}
.c10 s em{position:absolute;width:26%;aspect-ratio:1;border-radius:50%;background:#ff3d81;animation:k10a 5.6s ease-in-out infinite reverse}
.c10 s b{position:absolute;width:17%;aspect-ratio:1;border-radius:50%;background:#ffd166;animation:k10a 3.4s ease-in-out infinite}
.c10 u{position:relative;text-decoration:none;color:rgba(255,255,255,.7);font:600 clamp(10px,2.6vmin,14px)/1 system-ui,sans-serif;letter-spacing:.3em}
@keyframes k10a{0%,100%{transform:translate(-22%,-12%)}33%{transform:translate(26%,16%)}66%{transform:translate(-6%,28%)}}
@media (prefers-reduced-motion:reduce){.c10 s u,.c10 s em,.c10 s b{animation:none}}
</style>
<div class="c10"><s><u></u><em></em><b></b></s><u>GOOEY</u></div>`,
  },
  {
    id: "sm-ascii-render",
    name: "ASCII Render",
    desc: "A glyph portrait on a CRT: a green scan band sweeps down the character grid.",
    tags: "ascii, terminal, scanline, retro, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c11{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#050a07}
.c11 pre{margin:0;position:relative;z-index:1;color:#3dffa0;font:700 clamp(6px,2.1vmin,13px)/1.05 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;text-align:center;text-shadow:0 0 10px rgba(61,255,160,.55);animation:k11a 4.4s linear infinite}
.c11 s{position:absolute;left:0;right:0;height:24%;z-index:2;background:linear-gradient(#0000,rgba(61,255,160,.22) 50%,#0000);animation:k11b 4.4s linear infinite;mix-blend-mode:screen}
.c11::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:repeating-linear-gradient(#0000 0 2px,rgba(0,0,0,.45) 2px 4px)}
@keyframes k11a{0%,100%{opacity:.72;transform:translateX(0)}5%{transform:translateX(-1px)}9%{transform:translateX(1px)}13%{transform:translateX(0)}}
@keyframes k11b{0%{top:-26%}100%{top:104%}}
@media (prefers-reduced-motion:reduce){.c11 pre,.c11 s{animation:none}}
</style>
<div class="c11"><pre>      .-"""""-.
    .'  o   o  '.
   /     __     \\
  |   .-'  '-.   |
  |  /  .--.  \\  |
   \\ |  (__)  | /
    '._  '--'  _.'
      '-.___.-'</pre><s></s></div>`,
  },
  {
    id: "sm-dither-image",
    name: "Dither Image",
    desc: "A gradient portrait quantised into a shimmering two-tone ordered dither.",
    tags: "dither, halftone, checkerboard, retro, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c12{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0a0e16}
.c12 u{position:relative;width:min(72%,280px);aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:conic-gradient(from 200deg at 32% 24%,#ff8a3c,#ff3d81 26%,#8b5cff 52%,#22e0c8 74%,#ff8a3c)}
.c12 u::before{content:"";position:absolute;inset:0;background-image:repeating-conic-gradient(#000 0 25%,#fff 0 50%),repeating-conic-gradient(#000 0 25%,#fff 0 50%);background-size:7px 7px,7px 7px;background-position:0 0,3px 3px;mix-blend-mode:overlay;opacity:.6;animation:k12a 1.6s steps(1) infinite}
.c12 u::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 44%,#0000 26%,rgba(10,14,22,.82) 100%)}
@keyframes k12a{0%{background-position:0 0,3px 3px}50%{background-position:3px 0,0 3px}100%{background-position:0 0,3px 3px}}
@media (prefers-reduced-motion:reduce){.c12 u::before{animation:none}}
</style>
<div class="c12"><u></u></div>`,
  },
  {
    id: "sm-magnetic-button",
    name: "Magnetic Button",
    desc: "A pill that leans towards a pulsing field, ring lines bending around it.",
    tags: "button, magnetic, field, interactive, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c13{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(100% 80% at 50% 120%,#16203a,#070a12)}
.c13 s{position:absolute;width:min(88%,320px);aspect-ratio:1;border-radius:50%;background:repeating-radial-gradient(circle,#3fe0ff22 0 1px,#0000 1px 15px);animation:k13a 5.4s linear infinite}
.c13 b{position:relative;padding:clamp(11px,3vmin,17px) clamp(24px,6vmin,42px);border-radius:999px;background:linear-gradient(140deg,#25e0c8,#3c6bff);color:#06121a;font:700 clamp(11px,2.8vmin,15px)/1 system-ui,sans-serif;letter-spacing:.14em;box-shadow:0 10px 30px rgba(37,224,200,.28);animation:k13b 3.4s ease-in-out infinite}
.c13 em{position:absolute;bottom:14%;font-style:normal;color:rgba(255,255,255,.4);font:500 clamp(9px,2.1vmin,11px)/1 system-ui,sans-serif;letter-spacing:.26em}
@keyframes k13a{to{transform:scale(1.5);opacity:0}}
@keyframes k13b{0%,100%{transform:translate(0,0) rotate(0)}25%{transform:translate(-7px,-4px) rotate(-3deg)}50%{transform:translate(6px,5px) rotate(2deg)}75%{transform:translate(-3px,4px) rotate(1deg)}}
@media (prefers-reduced-motion:reduce){.c13 s,.c13 b{animation:none}}
</style>
<div class="c13"><s></s><b>PULL</b><em>MAGNETIC</em></div>`,
  },
  {
    id: "sm-clip-corners-button",
    name: "Clip Corners Button",
    desc: "A cut-corner button whose clipped frame is traced by a repeating light sweep.",
    tags: "button, clip-path, corners, sweep, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c14{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(110% 90% at 50% 0%,#1a2233,#080a12)}
.c14 b{position:relative;display:inline-block;padding:clamp(13px,3.4vmin,19px) clamp(28px,7vmin,48px);background:linear-gradient(140deg,#25e0c8,#8b5cff);clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)}
.c14 b::before{content:"";position:absolute;inset:2px;z-index:0;background:#0b1020;clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)}
.c14 b::after{content:"";position:absolute;inset:2px;z-index:1;background:linear-gradient(100deg,#0000 38%,rgba(37,224,200,.85) 50%,#0000 62%);background-size:280% 100%;animation:k14a 3.2s linear infinite}
.c14 u{position:relative;z-index:2;text-decoration:none;color:#eaf2ff;font:700 clamp(11px,2.8vmin,15px)/1 system-ui,sans-serif;letter-spacing:.18em}
@keyframes k14a{0%{background-position:200% 0}100%{background-position:-80% 0}}
@media (prefers-reduced-motion:reduce){.c14 b::after{animation:none}}
</style>
<div class="c14"><b><u>DEPLOY</u></b></div>`,
  },
  {
    id: "sm-dot-morph-button",
    name: "Dot Morph Button",
    desc: "A dot grows, squares off and spins into an arrow while a label fades in.",
    tags: "button, dot, morph, arrow, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c15{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(110% 90% at 50% 110%,#1b2033,#080a12)}
.c15 i{position:relative;width:clamp(52px,15vmin,86px);aspect-ratio:1;border-radius:50%;background:linear-gradient(150deg,#25e0c8,#3c6bff);animation:k15a 4.2s cubic-bezier(.65,0,.35,1) infinite;box-shadow:0 10px 30px rgba(37,224,200,.3)}
.c15 i::before{content:"";position:absolute;left:38%;top:30%;width:22%;aspect-ratio:1;border-radius:2px;background:#06121a;box-shadow:4px 0 0 #06121a}
.c15 i::after{content:"";position:absolute;inset:0}
.c15 u{position:absolute;margin-top:clamp(72px,20vmin,110px);text-decoration:none;color:rgba(255,255,255,.66);font:600 clamp(10px,2.5vmin,13px)/1 system-ui,sans-serif;letter-spacing:.28em;animation:k15b 4.2s ease infinite}
@keyframes k15a{0%{border-radius:50%;transform:rotate(0)}30%{border-radius:30%;transform:rotate(0)}60%{border-radius:30%;transform:rotate(180deg)}100%{border-radius:50%;transform:rotate(360deg)}}
@keyframes k15b{0%,30%{opacity:0;transform:translateY(6px)}50%,90%{opacity:1;transform:translateY(0)}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.c15 i,.c15 u{animation:none}}
</style>
<div class="c15"><i></i><u>NEXT</u></div>`,
  },
  {
    id: "sm-smooth-button",
    name: "Smooth Button",
    desc: "A pill with a gloss band running across it and ripples pulsing from its core.",
    tags: "button, ripple, gloss, sheen, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c16{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 120%,#20263c,#080a12)}
.c16 b{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:clamp(12px,3.2vmin,18px) clamp(26px,6.4vmin,44px);border-radius:999px;background:linear-gradient(150deg,#ff3d81,#8b5cff);color:#fff;font:700 clamp(11px,2.8vmin,15px)/1 system-ui,sans-serif;letter-spacing:.16em;box-shadow:0 12px 30px rgba(139,92,255,.34)}
.c16 b::before{content:"";position:absolute;inset:0;background:linear-gradient(105deg,#0000 36%,rgba(255,255,255,.55) 50%,#0000 64%);background-size:260% 100%;animation:k16a 3.2s linear infinite}
.c16 s{position:absolute;left:50%;top:50%;width:60%;aspect-ratio:1;margin:-30% 0 0 -30%;border-radius:50%;border:1.5px solid rgba(255,255,255,.5);animation:k16b 2.6s ease-out infinite}
.c16 s+ s{animation-delay:1.3s}
.c16 u{position:relative;z-index:1;text-decoration:none;color:#fff;font:700 clamp(11px,2.8vmin,15px)/1 system-ui,sans-serif;letter-spacing:.16em}
@keyframes k16a{0%{background-position:190% 0}100%{background-position:-80% 0}}
@keyframes k16b{0%{transform:scale(.3);opacity:.85}100%{transform:scale(1.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.c16 b::before,.c16 s{animation:none}}
</style>
<div class="c16"><b><s></s><s></s><u>SEND</u></b></div>`,
  },
  {
    id: "sm-shimmer-sweep",
    name: "Shimmer Sweep",
    desc: "A headline clipped to a silver gradient whose highlight runs across the glyphs.",
    tags: "text, shimmer, gradient, background-clip, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c17{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(6px,1.6vmin,12px);background:radial-gradient(120% 90% at 50% 0%,#1a1f2e,#07090f)}
.c17 h1,.c17 h2{margin:0;font-family:system-ui,sans-serif;font-weight:800;letter-spacing:-.01em;line-height:1.05}
.c17 h1{font-size:clamp(20px,6.6vmin,44px);background:linear-gradient(100deg,#5c6478 0%,#5c6478 38%,#ffffff 50%,#5c6478 62%,#5c6478 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:#0000;animation:k17a 3s linear infinite}
.c17 h2{font-size:clamp(8px,2.2vmin,13px);color:rgba(255,255,255,.42);letter-spacing:.3em;font-weight:600}
@keyframes k17a{0%{background-position:180% 0}100%{background-position:-80% 0}}
@media (prefers-reduced-motion:reduce){.c17 h1{animation:none}}
</style>
<div class="c17"><h1>Shimmer</h1><h2>SMOOTH UI</h2></div>`,
  },
  {
    id: "sm-scramble-hover",
    name: "Scramble Hover",
    desc: "A word sliced into bands, each band jittering sideways like a decrypting feed.",
    tags: "text, scramble, glitch, bands, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c18{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 110%,#1c1526,#07070d)}
.c18 u{position:relative;display:block;width:100%;text-align:center;text-decoration:none;font:800 clamp(18px,6vmin,40px)/1.1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;color:#e8f4ff;text-shadow:0 0 18px rgba(120,200,255,.35)}
.c18 u::before,.c18 u::after,.c18 s{position:absolute;left:0;right:0;top:0;color:#7df0ff;content:"SCRAMBLE";clip-path:inset(0 0 66% 0)}
.c18 u::after{color:#ff5fd0;clip-path:inset(33% 0 33% 0);animation:k18a .9s steps(4) infinite}
.c18 s{clip-path:inset(66% 0 0 0);animation:k18b .7s steps(3) infinite}
.c18 u::before{clip-path:inset(0 0 88% 0);animation:k18c 1.3s steps(5) infinite}
@keyframes k18a{0%{transform:translateX(0)}50%{transform:translateX(-4px)}100%{transform:translateX(3px)}}
@keyframes k18b{0%{transform:translateX(0)}50%{transform:translateX(5px)}100%{transform:translateX(-2px)}}
@keyframes k18c{0%{transform:translateX(0)}50%{transform:translateX(2px)}100%{transform:translateX(-4px)}}
@media (prefers-reduced-motion:reduce){.c18 u::before,.c18 u::after,.c18 s{animation:none}}
</style>
<div class="c18"><u>SCRAMBLE<s></s></u></div>`,
  },
  {
    id: "sm-mask-reveal-up",
    name: "Mask Reveal Up",
    desc: "Headline lines slide up out of an overflow mask, one line after the other.",
    tags: "text, mask, reveal, overflow, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c19{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;gap:clamp(2px,1vmin,8px);padding:0 6%;background:radial-gradient(120% 90% at 50% 120%,#152033,#07090f)}
.c19 u{display:block;overflow:hidden;padding:.06em 0;text-decoration:none}
.c19 u i{display:block;font-style:normal;font:800 clamp(15px,5vmin,36px)/1.15 system-ui,sans-serif;letter-spacing:-.015em;color:#f2f6ff;animation:k19a 3.2s cubic-bezier(.22,1,.36,1) infinite}
.c19 u:nth-of-type(2) i{color:#25e0c8;animation-delay:.18s}
.c19 u:nth-of-type(3) i{color:rgba(255,255,255,.42);animation-delay:.36s;font-weight:600}
@keyframes k19a{0%{transform:translateY(112%)}42%,62%{transform:translateY(0)}82%,100%{transform:translateY(-112%)}}
@media (prefers-reduced-motion:reduce){.c19 u i{animation:none;transform:none}}
</style>
<div class="c19"><u><i>Mask Reveal</i></u><u><i>Line Two</i></u><u><i>Line Three</i></u></div>`,
  },
  {
    id: "sm-per-character-rise",
    name: "Per Character Rise",
    desc: "Each glyph lifts into place on its own clock, from blur and low, to sharp.",
    tags: "text, per-character, stagger, blur, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c20{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4vmin,18px);background:radial-gradient(120% 90% at 50% 0%,#1a2033,#07090f)}
.c20 u{display:flex;text-decoration:none;font:800 clamp(16px,5.4vmin,38px)/1 system-ui,sans-serif;letter-spacing:.04em}
.c20 u i{font-style:normal;display:inline-block;color:#f4f7ff;animation:k20a 2.6s cubic-bezier(.22,1,.36,1) infinite;transform-origin:50% 100%}
.c20 u:nth-of-type(2) i{color:#ff8a3c}
.c20 u:nth-of-type(2){font-size:clamp(8px,2.3vmin,13px);letter-spacing:.34em;color:rgba(255,255,255,.45)}
.c20 u:nth-of-type(2) i{color:rgba(255,255,255,.55);font-weight:600}
@keyframes k20a{0%{opacity:0;transform:translateY(.7em) rotateX(70deg);filter:blur(7px)}28%,72%{opacity:1;transform:translateY(0) rotateX(0);filter:blur(0)}100%{opacity:0;transform:translateY(-.5em);filter:blur(5px)}}
@media (prefers-reduced-motion:reduce){.c20 u i{animation:none}}
</style>
<div class="c20"><u><i style="animation-delay:0s">R</i><i style="animation-delay:.11s">I</i><i style="animation-delay:.22s">S</i><i style="animation-delay:.33s">E</i><i style="animation-delay:.44s">!</i></u><u><i style="animation-delay:.06s">S</i><i style="animation-delay:.17s">T</i><i style="animation-delay:.28s">A</i><i style="animation-delay:.39s">G</i><i style="animation-delay:.5s">G</i><i style="animation-delay:.61s">E</i><i style="animation-delay:.72s">R</i></u></div>`,
  },
  {
    id: "sm-typewriter-text",
    name: "Typewriter Text",
    desc: "A terminal line types itself out, holds, wipes, and types again with a caret.",
    tags: "text, typewriter, terminal, caret, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c21{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 90% at 50% 110%,#141c2b,#06080d)}
.c21 u{display:block;width:min(88%,360px);overflow:hidden;white-space:nowrap;text-decoration:none;font:600 clamp(11px,3.1vmin,18px)/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em}
.c21 u i{font-style:normal;color:#5df2b0;animation:k21a 5s steps(22) infinite}
.c21 u s{text-decoration:none;color:#5df2b0;animation:k21b 1s step-end infinite}
@keyframes k21a{0%{width:0}42%{width:100%}72%,100%{width:0}}
@keyframes k21b{0%,50%{opacity:1}51%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.c21 u i,.c21 u s{animation:none}}
</style>
<div class="c21"><u><i>&gt; smoothui --ship --now</i><s>&nbsp;</s></u></div>`,
  },
  {
    id: "sm-wave-text",
    name: "Wave Text",
    desc: "Glyphs ride a sine wave, each phase-shifted, over a deep gradient stage.",
    tags: "text, wave, sine, stagger, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c22{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 100% at 50% 120%,#241a3d,#07080f)}
.c22 u{display:flex;text-decoration:none;font:800 clamp(18px,6.4vmin,42px)/1 system-ui,sans-serif}
.c22 u i{font-style:normal;display:inline-block;color:#f0eaff;animation:k22a 1.9s ease-in-out infinite}
.c22 u i:nth-child(2n){color:#25e0c8}
.c22 u i:nth-child(3n){color:#ff8a3c}
@keyframes k22a{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-.62em) scale(1.08)}}
@media (prefers-reduced-motion:reduce){.c22 u i{animation:none}}
</style>
<div class="c22"><u><i style="animation-delay:0s">W</i><i style="animation-delay:.16s">A</i><i style="animation-delay:.32s">V</i><i style="animation-delay:.48s">E</i><i style="animation-delay:.64s">!</i></u></div>`,
  },
  {
    id: "sm-shine-text",
    name: "Shine Text",
    desc: "Outlined glyphs filled with a rotating spectrum, lit by a travelling highlight.",
    tags: "text, shine, spectrum, gradient, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c23{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.2vmin,16px);background:radial-gradient(120% 100% at 50% 120%,#0f2338,#05070c)}
.c23 h1{margin:0;font:900 clamp(22px,7.4vmin,50px)/1 system-ui,sans-serif;letter-spacing:.02em;background:conic-gradient(from 0deg,#ff2d95,#ffd23f,#3ddc84,#2dc4ff,#7b5cff,#ff2d95);background-size:100% 100%;-webkit-background-clip:text;background-clip:text;color:#0000;animation:k23a 6s linear infinite}
.c23 h1 span{position:relative}
.c23 u{position:relative;width:min(78%,340px);height:2px;overflow:hidden;border-radius:2px;background:rgba(255,255,255,.1);text-decoration:none}
.c23 u::after{content:"";position:absolute;inset:0;width:40%;border-radius:2px;background:linear-gradient(90deg,#0000,#8be9ff,#0000);animation:k23b 2.6s ease-in-out infinite}
@keyframes k23a{to{transform:rotate(1turn)}}
@keyframes k23b{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}
@media (prefers-reduced-motion:reduce){.c23 h1,.c23 u::after{animation:none}}
</style>
<div class="c23"><h1>SHINE</h1><u></u></div>`,
  },
  {
    id: "sm-siri-orb",
    name: "Siri Orb",
    desc: "Two conic layers counter-rotate under a breathing scale, like a voice assistant.",
    tags: "orb, conic-gradient, rotate, pulse, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c24{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(90% 80% at 50% 50%,#0d1424,#05060b)}
.c24 i{position:relative;width:min(46%,150px);aspect-ratio:1;border-radius:50%;animation:k24c 5.2s ease-in-out infinite}
.c24 i::before,.c24 i::after{content:"";position:absolute;inset:0;border-radius:50%;mix-blend-mode:screen;filter:blur(3px)}
.c24 i::before{background:conic-gradient(from 0deg,#ff2d95,#ffd23f,#3ddc84,#2dc4ff,#7b5cff,#ff2d95);animation:k24a 5.6s linear infinite}
.c24 i::after{background:conic-gradient(from 180deg,#2dc4ff,#7b5cff,#ff2d95,#3ddc84,#ffd23f,#2dc4ff);animation:k24b 8.4s linear infinite;opacity:.75}
.c24 b{position:absolute;width:min(46%,150px);aspect-ratio:1;border-radius:50%;box-shadow:0 0 60px rgba(124,92,255,.45) inset,0 0 40px rgba(45,196,255,.25)}
@keyframes k24a{to{transform:rotate(1turn)}}
@keyframes k24b{to{transform:rotate(-1turn)}}
@keyframes k24c{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
@media (prefers-reduced-motion:reduce){.c24 i,.c24 i::before,.c24 i::after{animation:none}}
</style>
<div class="c24"><b></b><i></i></div>`,
  },
  {
    id: "sm-ai-orb-face",
    name: "AI Orb Face",
    desc: "A soft glowing orb whose two eyes blink and drift while the core shimmers.",
    tags: "orb, ai, face, blink, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c25{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(90% 80% at 50% 50%,#141b2e,#05060b)}
.c25 i{position:relative;width:min(50%,164px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 38% 30%,#f2f7ff,#8fb6ff 32%,#4b3fa8 68%,#150f3a);box-shadow:0 0 70px rgba(120,150,255,.45),inset -10px -12px 30px rgba(0,0,0,.45);animation:k25a 4.6s ease-in-out infinite}
.c25 s{position:absolute;top:44%;left:38%;width:9%;aspect-ratio:1;border-radius:50%;background:#0a0d1c;box-shadow:0 0 10px rgba(160,200,255,.7);animation:k25b 4.6s ease-in-out infinite}
.c25 s+ s{left:auto;right:38%;animation-delay:.06s}
.c25 em{position:absolute;bottom:calc(50% - min(30%,98px));font-style:normal;color:rgba(255,255,255,.34);font:500 clamp(8px,2vmin,11px)/1 system-ui,sans-serif;letter-spacing:.3em}
@keyframes k25a{0%,100%{transform:scale(1);filter:brightness(1)}50%{transform:scale(1.06);filter:brightness(1.16)}}
@keyframes k25b{0%,86%,100%{transform:scaleY(1)}92%{transform:scaleY(.08)}96%{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){.c25 i,.c25 s{animation:none}}
</style>
<div class="c25"><i></i><s></s><s></s><em>LISTENING</em></div>`,
  },
  {
    id: "sm-radial-circles",
    name: "Radial Circles",
    desc: "Concentric rings burst from the centre as a circular transition wipe.",
    tags: "transition, circle, reveal, rings, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c26{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#07090f}
.c26 u{position:absolute;inset:0;background:conic-gradient(from 120deg at 50% 50%,#ff8a3c,#ff3d81,#8b5cff,#22e0c8,#ff8a3c)}
.c26 s{position:absolute;inset:0;background:#07090f;animation:k26a 3.6s cubic-bezier(.65,0,.35,1) infinite}
.c26 s::after{content:"";position:absolute;left:50%;top:50%;width:22%;aspect-ratio:1;margin:-11% 0 0 -11%;border-radius:50%;background:radial-gradient(circle,#fff,#0000 70%);animation:k26b 3.6s ease-in-out infinite}
@keyframes k26a{0%{clip-path:circle(120% at 50% 50%)}45%{clip-path:circle(0% at 50% 50%)}70%,100%{clip-path:circle(0% at 50% 50%)}}
@keyframes k26b{0%{opacity:0;transform:scale(.2)}18%{opacity:1}45%{opacity:0;transform:scale(1.6)}100%{opacity:0;transform:scale(1.6)}}
@media (prefers-reduced-motion:reduce){.c26 s,.c26 s::after{animation:none}}
</style>
<div class="c26"><u></u><s></s></div>`,
  },
  {
    id: "sm-prism-sweep",
    name: "Prism Sweep",
    desc: "A spectral band sweeps across the frame, splitting colour as it passes.",
    tags: "transition, prism, chromatic, sweep, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c27{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(180deg,#0a0d18,#141026)}
.c27 u{position:absolute;inset:0;background:linear-gradient(115deg,#0000 38%,rgba(255,0,64,.55) 44%,rgba(0,224,255,.6) 49%,rgba(255,230,0,.55) 54%,#0000 60%);background-size:280% 100%;mix-blend-mode:screen;animation:k27a 3.4s linear infinite}
.c27 s{position:absolute;inset:0;background:linear-gradient(115deg,#0000 40%,rgba(255,255,255,.3) 49%,#0000 58%);background-size:280% 100%;mix-blend-mode:overlay;animation:k27b 3.4s linear infinite}
.c27 b{position:absolute;left:8%;right:8%;top:50%;height:34%;border-radius:20px;transform:translateY(-50%);background:linear-gradient(120deg,rgba(255,45,149,.28),rgba(123,92,255,.28),rgba(34,224,200,.28));box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
@keyframes k27a{0%{background-position:200% 0}100%{background-position:-80% 0}}
@keyframes k27b{0%{background-position:200% 0}100%{background-position:-80% 0}}
@media (prefers-reduced-motion:reduce){.c27 u,.c27 s{animation:none}}
</style>
<div class="c27"><b></b><u></u><s></s></div>`,
  },
  {
    id: "sm-organic-merge",
    name: "Organic Merge",
    desc: "Two metaballs drift together, blur-contrast pulls them into one soft mass.",
    tags: "transition, blob, merge, gooey, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c28{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#080a12}
.c28 s{position:absolute;inset:0;filter:blur(13px) contrast(20)}
.c28 s u{position:absolute;width:34%;aspect-ratio:1;background:linear-gradient(140deg,#ff3d81,#8b5cff);border-radius:46% 54% 58% 42%/52% 44% 56% 48%;animation:k28a 5s ease-in-out infinite}
.c28 s em{position:absolute;width:30%;aspect-ratio:1;background:linear-gradient(140deg,#22e0c8,#3c6bff);border-radius:60% 40% 44% 56%/42% 58% 42% 58%;animation:k28b 5s ease-in-out infinite}
.c28 b{position:absolute;width:12%;aspect-ratio:1;border-radius:50%;background:#ffd166;filter:blur(10px);animation:k28c 5s ease-in-out infinite}
@keyframes k28a{0%,100%{transform:translate(-24%,-10%) rotate(0)}50%{transform:translate(10%,8%) rotate(24deg)}}
@keyframes k28b{0%,100%{transform:translate(24%,10%) rotate(0)}50%{transform:translate(-8%,-6%) rotate(-24deg)}}
@keyframes k28c{0%,100%{transform:translate(0,0)}50%{transform:translate(4%,14%)}}
@media (prefers-reduced-motion:reduce){.c28 s u,.c28 s em,.c28 b{animation:none}}
</style>
<div class="c28"><s><u></u><em></em></s><b></b></div>`,
  },
  {
    id: "sm-circle-reveal",
    name: "Circle Reveal",
    desc: "A mask circle opens from the centre to uncover the colour scene underneath.",
    tags: "transition, circle, mask, reveal, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c29{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#06080e}
.c29 u{position:absolute;inset:0;background:linear-gradient(140deg,#ff8a3c,#ff3d81 30%,#8b5cff 62%,#22e0c8);animation:k29a 8s linear infinite}
.c29 u::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#ffffff33,#0000 46%),repeating-linear-gradient(90deg,#0000 0 22px,rgba(0,0,0,.18) 22px 44px)}
.c29 s{position:absolute;inset:0;background:#06080e;clip-path:circle(0% at 50% 46%);animation:k29b 4.4s cubic-bezier(.65,0,.35,1) infinite}
.c29 em{position:absolute;bottom:10%;font-style:normal;color:rgba(255,255,255,.6);font:600 clamp(8px,2vmin,11px)/1 system-ui,sans-serif;letter-spacing:.3em}
@keyframes k29a{to{background-position:100% 100%}}
@keyframes k29b{0%{clip-path:circle(0% at 50% 46%)}45%,100%{clip-path:circle(85% at 50% 46%)}}
@media (prefers-reduced-motion:reduce){.c29 u,.c29 s{animation:none}}
</style>
<div class="c29"><u></u><s></s><em>CIRCLE REVEAL</em></div>`,
  },
  {
    id: "sm-stripe-shutter",
    name: "Stripe Shutter",
    desc: "Two shutter banks slide shut from both sides and snap open on the beat.",
    tags: "transition, shutter, stripes, clip, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c30{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:linear-gradient(135deg,#1b1024,#08131c)}
.c30 u{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ff8a3c 0 14px,#ff3d81 14px 28px,#8b5cff 28px 42px,#22e0c8 42px 56px);animation:k30a 7s linear infinite}
.c30 s{position:absolute;top:0;bottom:0;left:0;width:52%;background:repeating-linear-gradient(90deg,#08131c 0 11px,rgba(255,255,255,.05) 11px 22px);transform-origin:left;animation:k30b 3.4s cubic-bezier(.65,0,.35,1) infinite}
.c30 s+s{left:auto;right:0;transform-origin:right;animation-name:k30c}
@keyframes k30a{to{background-position:56px 0}}
@keyframes k30b{0%{transform:scaleX(0)}40%{transform:scaleX(1)}55%,100%{transform:scaleX(0)}}
@keyframes k30c{0%{transform:scaleX(0)}40%{transform:scaleX(1)}55%,100%{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.c30 u,.c30 s,.c30 s+s{animation:none}}
</style>
<div class="c30"><u></u><s></s><s></s></div>`,
  },
  {
    id: "sm-motion-loader",
    name: "Motion Loader",
    desc: "A conic progress ring with a satellite dot and a pulsing core square.",
    tags: "loader, spinner, conic-gradient, progress, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c31{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(90% 80% at 50% 50%,#101827,#05060b)}
.c31 i{position:relative;width:min(44%,142px);aspect-ratio:1;border-radius:50%;background:conic-gradient(#0000 0 62%,#25e0c8 78%,#8b5cff 100%);-webkit-mask:radial-gradient(circle,#0000 62%,#000 63%);mask:radial-gradient(circle,#0000 62%,#000 63%);animation:k31a 1.5s linear infinite}
.c31 s{position:absolute;width:min(44%,142px);aspect-ratio:1;border-radius:50%;animation:k31b 2.6s linear infinite}
.c31 s::after{content:"";position:absolute;top:-5px;left:50%;width:10px;aspect-ratio:1;margin-left:-5px;border-radius:50%;background:#8be9ff;box-shadow:0 0 16px #8be9ff}
.c31 b{position:absolute;width:clamp(18px,5vmin,28px);aspect-ratio:1;border-radius:8px;background:linear-gradient(140deg,#25e0c8,#8b5cff);animation:k31c 1.5s ease-in-out infinite}
@keyframes k31a{to{transform:rotate(1turn)}}
@keyframes k31b{to{transform:rotate(-1turn)}}
@keyframes k31c{0%,100%{transform:scale(.7);border-radius:8px}50%{transform:scale(1);border-radius:50%}}
@media (prefers-reduced-motion:reduce){.c31 i,.c31 s,.c31 b{animation:none}}
</style>
<div class="c31"><i></i><s></s><b></b></div>`,
  },
  {
    id: "sm-page-preloader",
    name: "Page Preloader",
    desc: "A brand mark ringed by two expanding halos while a wipe bar fills below it.",
    tags: "loader, preloader, brand, progress, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c32{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(16px,4vmin,30px);overflow:hidden;background:radial-gradient(100% 90% at 50% 50%,#101a2b,#05070c)}
.c32 s{position:absolute;width:min(40%,130px);aspect-ratio:1;border-radius:50%;border:1.5px solid rgba(139,233,255,.55);animation:k32a 2.8s ease-out infinite}
.c32 s+s{animation-delay:1.4s}
.c32 i{position:relative;width:clamp(26px,7vmin,42px);aspect-ratio:1;border-radius:12px;background:conic-gradient(from 0deg,#25e0c8,#8b5cff,#ff3d81,#25e0c8);animation:k32b 3.4s linear infinite;box-shadow:0 0 30px rgba(139,92,255,.5)}
.c32 u{position:relative;width:min(56%,190px);height:3px;border-radius:3px;overflow:hidden;background:rgba(255,255,255,.12);text-decoration:none}
.c32 u::after{content:"";position:absolute;inset:0;width:38%;border-radius:3px;background:linear-gradient(90deg,#25e0c8,#8b5cff);animation:k32c 1.6s ease-in-out infinite}
@keyframes k32a{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.9);opacity:0}}
@keyframes k32b{to{transform:rotate(1turn)}}
@keyframes k32c{0%{transform:translateX(-105%)}100%{transform:translateX(300%)}}
@media (prefers-reduced-motion:reduce){.c32 s,.c32 i,.c32 u::after{animation:none}}
</style>
<div class="c32"><s></s><s></s><i></i><u></u></div>`,
  },
  {
    id: "sm-grid-loader",
    name: "Grid Loader",
    desc: "A 3x3 cell grid lit in a three-phase column chase, like a signal relay.",
    tags: "loader, grid, cells, wave, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c33{width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(100% 90% at 50% 50%,#0f1826,#05070c)}
.c33 i{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(5px,1.6vmin,10px);width:min(42%,140px)}
.c33 i u{aspect-ratio:1;border-radius:20%;background:rgba(255,255,255,.08);display:block}
.c33 i u:nth-child(3n+1){background:#25e0c8;animation:k33a 1.35s ease-in-out infinite}
.c33 i u:nth-child(3n+2){background:#8b5cff;animation:k33a 1.35s ease-in-out .18s infinite}
.c33 i u:nth-child(3n){background:#ff3d81;animation:k33a 1.35s ease-in-out .36s infinite}
@keyframes k33a{0%,100%{opacity:.16;transform:scale(.7)}45%{opacity:1;transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.c33 i u{animation:none;opacity:.5}}
</style>
<div class="c33"><i><u></u><u></u><u></u><u></u><u></u><u></u><u></u><u></u><u></u></i></div>`,
  },
  {
    id: "sm-parallax-layers",
    name: "Parallax Layers",
    desc: "Two hills and a cloud band drift at different rates over a low sun.",
    tags: "scroll, parallax, layers, landscape, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c34{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(#0b1226 0%,#2a2246 48%,#5b3a5e 72%,#1a1226 100%)}
.c34 em{position:absolute;left:14%;top:14%;width:14%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#ffd7a0,#ff8a3c 60%,#0000);box-shadow:0 0 60px rgba(255,160,80,.5)}
.c34 u{position:absolute;left:-25%;width:150%;border-radius:50% 50% 0 0/100% 100% 0 0}
.c34 u:nth-of-type(1){bottom:24%;height:40%;background:#2a1f45;animation:k34a 18s linear infinite reverse}
.c34 u:nth-of-type(2){bottom:0;height:44%;background:#191233;animation:k34a 11s linear infinite}
.c34 s{position:absolute;left:-30%;top:8%;width:160%;height:16%;background:radial-gradient(ellipse at 30% 60%,rgba(255,255,255,.16),#0000 60%),radial-gradient(ellipse at 70% 40%,rgba(255,255,255,.12),#0000 60%);background-size:50% 100%,40% 100%;animation:k34a 34s linear infinite}
@keyframes k34a{from{transform:translateX(0)}to{transform:translateX(33.33%)}}
@media (prefers-reduced-motion:reduce){.c34 u,.c34 s{animation:none}}
</style>
<div class="c34"><em></em><s></s><u></u><u></u><u></u></div>`,
  },
  {
    id: "sm-scroll-progress",
    name: "Scroll Progress",
    desc: "Cards travel past a fixed rail while a thumb and a top bar track the offset.",
    tags: "scroll, progress, rail, cards, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c35{position:relative;width:100%;height:100%;overflow:hidden;background:linear-gradient(#0a0e18,#141a2c)}
.c35::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:rgba(255,255,255,.08)}
.c35::after{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(#25e0c8,#8b5cff);transform-origin:top;animation:k35a 4.6s cubic-bezier(.5,0,.5,1) infinite}
.c35 u{position:absolute;left:12%;right:12%;padding:clamp(6px,1.8vmin,11px) 0;text-decoration:none;text-align:center;font:600 clamp(8px,2.2vmin,12px)/1 system-ui,sans-serif;letter-spacing:.2em;color:rgba(255,255,255,.7);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);border-radius:10px;animation:k35b 4.6s cubic-bezier(.5,0,.5,1) infinite}
.c35 u:nth-of-type(1){top:16%}
.c35 u:nth-of-type(2){top:38%;animation-delay:.06s}
.c35 u:nth-of-type(3){top:60%;animation-delay:.12s}
.c35 u:nth-of-type(4){top:82%;animation-delay:.18s}
.c35 s{position:absolute;right:3%;top:14%;width:8px;height:22%;border-radius:6px;background:#8be9ff;box-shadow:0 0 14px #8be9ff;animation:k35c 4.6s cubic-bezier(.5,0,.5,1) infinite}
@keyframes k35a{0%{transform:scaleY(.04)}50%,100%{transform:scaleY(1)}}
@keyframes k35b{0%{transform:translateY(38%);opacity:0}16%,84%{opacity:1}100%{transform:translateY(-38%);opacity:0}}
@keyframes k35c{0%{transform:translateY(0)}50%,100%{transform:translateY(230%)}}
@media (prefers-reduced-motion:reduce){.c35::after,.c35 u,.c35 s{animation:none}}
</style>
<div class="c35"><u>INTRO</u><u>SECTIONS</u><u>DETAIL</u><u>FOOTER</u><s></s></div>`,
  },
  {
    id: "sm-coverflow-carousel",
    name: "Coverflow Carousel",
    desc: "Three cards turn through a 3D coverflow, the centre one facing the viewer.",
    tags: "media, carousel, coverflow, 3d, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c36{width:100%;height:100%;display:flex;align-items:center;justify-content:center;perspective:900px;background:radial-gradient(90% 90% at 50% 50%,#141a2c,#06080e)}
.c36 i{position:absolute;width:clamp(74px,22vmin,140px);aspect-ratio:3/4;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.55);transform-style:preserve-3d}
.c36 i:nth-of-type(1){background:linear-gradient(150deg,#ff3d81,#8b5cff);animation:k36a 6s ease-in-out infinite}
.c36 i:nth-of-type(2){background:linear-gradient(150deg,#22e0c8,#3c6bff);animation:k36b 6s ease-in-out infinite}
.c36 i:nth-of-type(3){background:linear-gradient(150deg,#ffd23f,#ff8a3c);animation:k36c 6s ease-in-out infinite}
.c36 i::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.28),#0000 44%,rgba(0,0,0,.34))}
@keyframes k36a{0%,100%{transform:translateX(52%) rotateY(56deg) scale(.72);z-index:1}50%{transform:translateX(52%) rotateY(56deg) scale(.72);z-index:1}}
@keyframes k36b{0%,100%{transform:translateX(-52%) rotateY(-56deg) scale(.72);z-index:1}50%{transform:translateX(0) rotateY(0) scale(1.06);z-index:3}}
@keyframes k36c{0%,100%{transform:translateX(52%) rotateY(56deg) scale(.72);z-index:1}50%{transform:translateX(-52%) rotateY(-56deg) scale(.72);z-index:1}}
@media (prefers-reduced-motion:reduce){.c36 i{animation:none}}
</style>
<div class="c36"><i></i><i></i><i></i></div>`,
  },
  {
    id: "sm-time-machine-stack",
    name: "Time Machine Stack",
    desc: "A photo stack fans out, holds, then re-squares and dives back into the pile.",
    tags: "media, stack, cards, fan, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c37{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:radial-gradient(90% 90% at 50% 60%,#1a1f30,#06080e)}
.c37 i{position:absolute;width:clamp(84px,26vmin,160px);aspect-ratio:1.3;border-radius:12px;box-shadow:0 16px 36px rgba(0,0,0,.5);transform-origin:50% 130%}
.c37 i:nth-of-type(1){background:linear-gradient(150deg,#25e0c8,#3c6bff);animation:k37a 5.2s cubic-bezier(.5,0,.5,1) infinite}
.c37 i:nth-of-type(2){background:linear-gradient(150deg,#ff3d81,#8b5cff);animation:k37b 5.2s cubic-bezier(.5,0,.5,1) infinite}
.c37 i:nth-of-type(3){background:linear-gradient(150deg,#ffd23f,#ff8a3c);animation:k37c 5.2s cubic-bezier(.5,0,.5,1) infinite}
.c37 i::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,255,255,.3),#0000 46%,rgba(0,0,0,.32))}
@keyframes k37a{0%,100%{transform:rotate(-19deg) translateX(0)}30%,70%{transform:rotate(-19deg) translateX(-62%)}}
@keyframes k37b{0%,100%{transform:rotate(0) translateY(16%)}30%,70%{transform:rotate(0) translateY(-6%)}}
@keyframes k37c{0%,100%{transform:rotate(19deg) translateX(0)}30%,70%{transform:rotate(19deg) translateX(62%)}}
@media (prefers-reduced-motion:reduce){.c37 i{animation:none}}
</style>
<div class="c37"><i></i><i></i><i></i></div>`,
  },
  {
    id: "sm-arcade-pixel",
    name: "Arcade Pixel",
    desc: "An 8-bit invader blinks on a tiled grid above a scrolling high-score marquee.",
    tags: "pixel, arcade, retro, marquee, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c38{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(12px,3.4vmin,24px);overflow:hidden;background:repeating-linear-gradient(#0b0b18 0 8px,#0e0e1e 8px 16px)}
.c38 b{display:block;width:clamp(88px,26vmin,150px);aspect-ratio:1.5;background-image:linear-gradient(#fff,#fff),linear-gradient(#fff,#fff),linear-gradient(#ff2d95,#ff2d95),linear-gradient(#ff2d95,#ff2d95);background-size:12.5% 16.6%,12.5% 16.6%,12.5% 16.6%,12.5% 16.6%;background-position:12.5% 0,87.5% 0,0 50%,75% 50%;background-repeat:no-repeat;animation:k38a 1.1s steps(1) infinite;filter:drop-shadow(0 0 10px rgba(120,200,255,.5))}
.c38 u{width:100%;overflow:hidden;white-space:nowrap;text-decoration:none;font:800 clamp(8px,2.2vmin,13px)/1.6 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:#5df2b0}
.c38 u s{display:inline-block;padding-left:100%;text-decoration:none;animation:k38b 7s linear infinite}
@keyframes k38a{0%,49%{background-image:linear-gradient(#fff,#fff),linear-gradient(#fff,#fff),linear-gradient(#ff2d95,#ff2d95),linear-gradient(#ff2d95,#ff2d95)}50%,100%{background-image:linear-gradient(#5df2b0,#5df2b0),linear-gradient(#5df2b0,#5df2b0),linear-gradient(#8be9ff,#8be9ff),linear-gradient(#8be9ff,#8be9ff)}}
@keyframes k38b{to{transform:translateX(-100%)}}
@media (prefers-reduced-motion:reduce){.c38 b,.c38 u s{animation:none}}
</style>
<div class="c38"><b></b><u><s>1UP 0300 &nbsp; 2UP 0240 &nbsp; HIGH SCORE 0920 &nbsp; 1UP 0300 &nbsp; 2UP 0240 &nbsp; HIGH SCORE 0920 &nbsp;</s></u></div>`,
  },
  {
    id: "sm-pixel-brush-canvas",
    name: "Pixel Brush Canvas",
    desc: "A tile canvas where a moving brush tip lights whole squares as it paints.",
    tags: "pixel, brush, canvas, tile, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c39{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0c1018}
.c39 i{position:relative;width:min(76%,300px);aspect-ratio:1;background-image:linear-gradient(rgba(255,255,255,.07) 1px,#0000 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,#0000 1px);background-size:12.5% 12.5%}
.c39 s{position:absolute;left:50%;top:50%;width:38%;aspect-ratio:1;margin:-19% 0 0 -19%;border-radius:50%;background:radial-gradient(circle,rgba(37,224,200,.9) 0 22%,rgba(37,224,200,.34) 22% 50%,#0000 70%);mix-blend-mode:screen;animation:k39a 4.4s cubic-bezier(.5,0,.5,1) infinite}
.c39 b{position:absolute;inset:0;background-image:linear-gradient(45deg,#25e0c8 50%,#8b5cff 50%);background-size:12.5% 12.5%;-webkit-mask:radial-gradient(circle at 50% 50%,#000 0 14%,#0000 30%);mask:radial-gradient(circle at 50% 50%,#000 0 14%,#0000 30%);animation:k39b 4.4s cubic-bezier(.5,0,.5,1) infinite;mix-blend-mode:screen;opacity:.9}
@keyframes k39a{0%{transform:translate(-58%,-52%) scale(.7)}33%{transform:translate(62%,-56%) scale(1)}66%{transform:translate(-4%,64%) scale(.85)}100%{transform:translate(-58%,-52%) scale(.7)}}
@keyframes k39b{0%{mask-position:0 0;-webkit-mask-position:0 0}33%{mask-position:12.5% 12.5%;-webkit-mask-position:12.5% 12.5%}66%{mask-position:0 25%;-webkit-mask-position:0 25%}100%{mask-position:0 0;-webkit-mask-position:0 0}}
@media (prefers-reduced-motion:reduce){.c39 s,.c39 b{animation:none}}
</style>
<div class="c39"><i></i><b></b><s></s></div>`,
  },
  {
    id: "sm-ransom-note",
    name: "Ransom Note",
    desc: "Cut-out letters in clashing typefaces, each fluttering on its own bob and tilt.",
    tags: "text, ransom, collage, mixed-fonts, animated",
    code: `<style>
html,body{margin:0;height:100%}
.c40{position:relative;width:100%;height:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(4px,1.6vmin,12px);padding:8%;overflow:hidden;background:#171310}
.c40 u{text-decoration:none;padding:.12em .34em;line-height:1.05;animation:k40a 3.4s ease-in-out infinite}
.c40 u:nth-of-type(1){background:#ffd23f;color:#1a1206;font:800 clamp(12px,4.4vmin,26px)/1 Impact,Haettenschweiler,Arial Black,sans-serif;transform:rotate(-6deg)}
.c40 u:nth-of-type(2){background:#ff3d81;color:#fff;font:400 clamp(10px,3.4vmin,19px)/1 'Courier New',Courier,monospace;transform:rotate(4deg);animation-delay:.4s}
.c40 u:nth-of-type(3){background:#22e0c8;color:#04211d;font:900 clamp(13px,4.8vmin,28px)/1 Georgia,Times,serif;font-style:italic;transform:rotate(-3deg);animation-delay:.8s}
.c40 u:nth-of-type(4){background:#e9e2d0;color:#1a1206;font:700 clamp(9px,3vmin,17px)/1 'Arial Narrow',Arial,sans-serif;letter-spacing:.14em;transform:rotate(7deg);animation-delay:1.2s}
@keyframes k40a{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -.32em;rotate:2.5deg}}
@media (prefers-reduced-motion:reduce){.c40 u{animation:none}}
</style>
<div class="c40"><u>WE</u><u>HAVE</u><u>TAKEN</u><u>YOUR</u><u>PIXELS</u></div>`,
  },
];
