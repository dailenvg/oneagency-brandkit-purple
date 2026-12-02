#!/usr/bin/env node
/**
 * Writes the animated HTML5 ads: public/kit/motion/ads/[concept]-[WxH]/index.html for the three sample concepts
 * (src/data/ad-copy.ts, verbatim) at 1080x1920, 1080x1080 and 300x250 (src/data/motion-ads.ts).
 *
 * Every ad opens with the logo animation (OneMotion.logoReveal, the kit's own logo inlined), docks the logo in its
 * corner, then tells the offer with the kit's glass illustrations:
 *   audit   four audit tiles land, a scan line passes over them and each one gets a Mint check
 *   proof   the growth stairs build left to right while the four site figures count up
 *   award   a star turns into a laurel over slow light rays, with sparkles
 *
 * Each folder is self-contained: index.html, one-motion.js, the font subsets and the illustrations it uses (cropped to
 * their content and sized for the format, PNG), so it can be zipped and uploaded to an ad server as is. Each ad also
 * gets that ZIP, as public/kit/motion/exports/one-agency_motion-[concept]_[WxH].zip.
 *
 * The ads are pure functions of time on the one-motion.js player: ?t=3.2 renders that frame, ?export stops autoplay and
 * exposes window.oneAd.seek(t) for scripts/export-motion-ads.mjs. They play once and hold the final frame; under
 * prefers-reduced-motion they open on the final frame.
 *
 * Usage: node scripts/build-motion-ads.mjs   (after kit:tokens, kit:logos, kit:motion and kit:elements; needs Pillow)
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipFiles } from './lib/zip.mjs'
import { AD_CONCEPTS } from '../src/data/ad-copy.ts'
import { AD_TEXT_STYLES } from '../src/data/ad-styles.ts'
import { MOTION_AD_CONCEPTS, MOTION_AD_DURATION, MOTION_AD_SIZES, motionAdExport, motionAdSlug } from '../src/data/motion-ads.ts'
import { TOKENS } from '../src/data/tokens.ts'
import { KIT } from '../src/lib/kit.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = resolve(ROOT, 'public')
const ADS = resolve(PUBLIC, 'kit/motion/ads')
const CLICK_URL = 'https://oneagency.com'

/** Files every ad folder carries, from where they are built. */
const SHARED = {
  'one-motion.js': 'public/kit/motion/one-motion.js',
  'fonts/geist-500.woff2': 'src/assets/fonts/geist-500.woff2',
  'fonts/geist-600.woff2': 'src/assets/fonts/geist-600.woff2',
  'fonts/geist-700.woff2': 'src/assets/fonts/geist-700.woff2',
  'fonts/unbounded-600.woff2': 'src/assets/fonts/unbounded-600.woff2',
}
const LAUREL = 'public/kit/elements/one-agency_element_laurel.svg'
const LOGO = readFileSync(resolve(PUBLIC, 'kit/logos/horizontal/one-agency_logo_horizontal-on-navy.svg'), 'utf8')
  .replace(/<title>.*?<\/title>/, '')
  .replace('<svg ', '<svg class="logo" aria-hidden="true" ')

const illustration = (name) => `public/kit/illustrations/one-agency_illustration-${name}_transparent_1200x1200.png`

/* ------------------------------------------------------------------ formats */

const formatOf = (size) => (size.scale === 'banner' ? 'banner' : size.height > size.width ? 'story' : 'square')

/** Outer frame per format, px: padding, the logo's top (story keeps its top 220 px clear), docked and intro logo widths. */
const FRAME = {
  square: { pad: 72, top: 72, logo: 300, intro: 760, check: 58 },
  story: { pad: 80, top: 220, logo: 340, intro: 820, check: 66 },
  banner: { pad: 14, top: 14, logo: 92, intro: 232, check: 18 },
}

/**
 * Layout per concept and format. Boxes are px: `top` and `foot` are text blocks (foot anchored by its bottom), `art` is
 * the illustration box. Art items place a cropped illustration by its centre (fractions of the box) and width
 * (fraction of the box width).
 */
const LAYOUT = {
  audit: {
    items: [
      { name: 'seo-document', cx: 0.83, cy: 0.17, w: 0.3 },
      { name: 'magnifier', cx: 0.44, cy: 0.42, w: 0.54 },
      { name: 'review-star', cx: 0.13, cy: 0.83, w: 0.25 },
      { name: 'cro-window', cx: 0.76, cy: 0.8, w: 0.4 },
    ],
    square: { top: { x: 72, y: 176, w: 520, size: 64 }, foot: { x: 72, bottom: 72, w: 900 }, art: { x: 590, y: 170, w: 450, h: 640 } },
    story: { top: { x: 80, y: 330, w: 900 }, foot: { x: 80, bottom: 340, w: 900 }, art: { x: 150, y: 850, w: 780, h: 500 } },
    banner: { top: { x: 14, y: 38, w: 156 }, foot: { x: 14, bottom: 10, w: 170 }, art: { x: 170, y: 40, w: 122, h: 140 } },
  },
  proof: {
    items: [{ name: 'growth-stairs', cx: 0.5, cy: 0.5, w: 1, tip: true }],
    square: { top: { x: 72, y: 176, w: 560, size: 68 }, stats: { x: 72, y: 512, w: 936 }, foot: { x: 72, bottom: 72, w: 936 }, art: { x: 660, y: 126, w: 360, h: 360 } },
    story: { top: { x: 80, y: 330, w: 920 }, stats: { x: 80, y: 1100, w: 920 }, foot: { x: 80, bottom: 340, w: 920 }, art: { x: 230, y: 560, w: 620, h: 500 } },
    banner: { top: { x: 14, y: 38, w: 164 }, stats: { x: 14, y: 106, w: 176 }, foot: { x: 14, bottom: 8, w: 272 }, art: { x: 192, y: 52, w: 98, h: 98 } },
  },
  award: {
    items: [{ name: 'review-star', cx: 0.5, cy: 0.47, w: 0.5, star: true }],
    square: { top: { x: 90, y: 452, w: 900, center: true }, foot: { x: 90, bottom: 72, w: 900, center: true }, art: { x: 380, y: 100, w: 320, h: 320 } },
    story: { top: { x: 80, y: 860, w: 920, center: true }, foot: { x: 80, bottom: 340, w: 920, center: true }, art: { x: 290, y: 330, w: 500, h: 500 } },
    banner: { top: { x: 118, y: 40, w: 172 }, foot: { x: 118, bottom: 9, w: 172 }, art: { x: 10, y: 52, w: 104, h: 104 } },
  },
}

/** Sparkles around the award emblem: centre (fractions of the art box) and size (fraction of its width). */
const SPARKS = [
  { cx: 0.08, cy: 0.18, s: 0.09 },
  { cx: 0.93, cy: 0.12, s: 0.07 },
  { cx: 0.98, cy: 0.62, s: 0.1 },
  { cx: 0.02, cy: 0.7, s: 0.06 },
  { cx: 0.62, cy: -0.04, s: 0.05 },
]

/* ------------------------------------------------------------------ styles */

const token = (name) => TOKENS.find((t) => t.name === name)
/** Brand tokens the ads use, written as resolved values (an ad folder carries no tokens.css). */
const TOKEN_CSS = ['--navy', '--mint', '--violet', '--violet-light', '--text', '--text-2', '--on-accent', '--edge', '--surface']
  .map((n) => `${n}:${token(n).hex}`)
  .join(';')

const style = (id, scale) => {
  const s = AD_TEXT_STYLES.find((x) => x.id === id)
  return `font-family:${s.face};font-weight:${s.weight};font-size:${s[scale]}px;line-height:${s.lineHeight};letter-spacing:${s.tracking}em${s.uppercase ? ';text-transform:uppercase' : ''}`
}

const fontFaces = Object.keys(SHARED)
  .filter((f) => f.startsWith('fonts/'))
  .map((f) => {
    const [, family, weight] = f.match(/fonts\/(\w+)-(\d+)/)
    return `@font-face{font-family:"${family[0].toUpperCase()}${family.slice(1)}";font-weight:${weight};src:url(${f}) format("woff2")}`
  })
  .join('\n')

const box = (b) => `left:${b.x}px;top:${b.y}px;width:${b.w}px${b.h ? `;height:${b.h}px` : ''}`
const footBox = (b) => `left:${b.x}px;bottom:${b.bottom}px;width:${b.w}px`
const align = (b) => (b.center ? 'align-items:center;text-align:center' : 'align-items:flex-start;text-align:left')

function css(concept, size) {
  const scale = size.scale
  const format = formatOf(size)
  const F = FRAME[format]
  const L = LAYOUT[concept][format]
  const banner = format === 'banner'
  const gap = { square: 26, story: 34, banner: 6 }[format]
  const artCx = L.art.x + L.art.w / 2
  const artCy = L.art.y + L.art.h / 2
  return `${fontFaces}
:root{${TOKEN_CSS}}
*{box-sizing:border-box;margin:0}
html,body{width:${size.width}px;height:${size.height}px;overflow:hidden;background:var(--navy)}
#ad{position:relative;display:block;width:${size.width}px;height:${size.height}px;overflow:hidden;color:var(--text);text-decoration:none;font-family:Geist,system-ui,sans-serif;-webkit-font-smoothing:antialiased;background:var(--navy)}
.glow{position:absolute;border-radius:50%;pointer-events:none;opacity:0}
#glow-art{left:${artCx - L.art.w * 0.9}px;top:${artCy - L.art.w * 0.9}px;width:${L.art.w * 1.8}px;height:${L.art.w * 1.8}px;background:radial-gradient(circle,color-mix(in srgb,var(--violet) 62%,transparent) 0%,color-mix(in srgb,var(--violet) 22%,transparent) 38%,transparent 68%)}
#glow-intro{left:50%;top:50%;width:${F.intro * 1.1}px;height:${F.intro * 1.1}px;margin:${-F.intro * 0.55}px 0 0 ${-F.intro * 0.55}px;background:radial-gradient(circle,color-mix(in srgb,var(--violet) 45%,transparent) 0%,transparent 65%)}
#dots{position:absolute;${box({ x: L.art.x - L.art.w * 0.25, y: L.art.y - L.art.h * 0.25, w: L.art.w * 1.5, h: L.art.h * 1.5 })};opacity:0;background-image:radial-gradient(color-mix(in srgb,var(--violet-light) 55%,transparent) ${banner ? 0.7 : 1.6}px,transparent ${banner ? 1 : 2.2}px);background-size:${banner ? 9 : 30}px ${banner ? 9 : 30}px;-webkit-mask-image:radial-gradient(closest-side,#000 30%,transparent);mask-image:radial-gradient(closest-side,#000 30%,transparent)}
#brand{position:absolute;left:${F.pad}px;top:${F.top}px;width:${F.logo}px;transform-origin:0 0}
.logo{display:block;width:100%;height:auto;overflow:visible}
.art{position:absolute;${box(L.art)}}
.item{position:absolute;display:block;height:auto;transform-origin:50% 60%;opacity:0}
.block{position:absolute;display:flex;flex-direction:column;gap:${gap}px}
#top{${box(L.top)};${align(L.top)}}
#foot{${footBox(L.foot)};${align(L.foot)}}
${L.top.size ? `#top .headline{font-size:${L.top.size}px}` : ''}
${L.stats ? `#stats{position:absolute;${box(L.stats)}}` : ''}
.eyebrow{${style('eyebrow', scale)};color:var(--mint)}
.tag{display:inline-block;padding:${banner ? '3px 6px 2px' : '12px 22px 10px'};border:${banner ? 1 : 2}px solid color-mix(in srgb,var(--mint) 70%,transparent);border-radius:999px;${style('eyebrow', scale)};color:var(--mint)}
.headline{${style('headline', scale)};text-wrap:balance}
.acc{color:var(--mint)}
.sub{${style('subhead', scale)};color:var(--text-2);text-wrap:balance}
.body{${style(banner ? 'legal' : 'body', scale)};color:var(--text-2);text-wrap:balance}
.attr{${style(banner ? 'legal' : 'body', scale)};font-weight:700;color:var(--text)}
.cta{display:inline-flex;white-space:nowrap;align-items:center;justify-content:center;gap:${banner ? 6 : 18}px;border-radius:999px;background:var(--mint);color:var(--on-accent);${style('cta', scale)};padding:${banner ? '7px 12px' : '28px 52px'};opacity:0;box-shadow:0 ${banner ? 4 : 18}px ${banner ? 14 : 60}px color-mix(in srgb,var(--mint) 30%,transparent)}
.cta svg{width:${banner ? 10 : 34}px;height:${banner ? 10 : 34}px}
.small{${style('legal', scale)};color:var(--text-2)}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${banner ? '6px 8px' : `${gap * 1.4}px ${gap * 2}px`};list-style:none;padding:0}
.stat{position:relative;display:flex;flex-direction:column;gap:${banner ? 1 : 6}px;padding-left:${banner ? 6 : 24}px;opacity:0}
.stat::before{content:"";position:absolute;left:0;top:6%;bottom:6%;width:${banner ? 1.5 : 3}px;border-radius:3px;background:linear-gradient(180deg,var(--mint),var(--violet-light))}
.num{${style('stat', scale)};color:var(--mint);font-variant-numeric:tabular-nums;white-space:nowrap}
.label{${style('statLabel', scale)}}
.scan{position:absolute;left:-6%;width:112%;height:${banner ? 2 : 5}px;border-radius:9px;background:linear-gradient(90deg,transparent,var(--mint) 20%,#fff 50%,var(--mint) 80%,transparent);box-shadow:0 0 ${banner ? 8 : 28}px ${banner ? 2 : 6}px color-mix(in srgb,var(--mint) 55%,transparent);opacity:0}
.scan::before{content:"";position:absolute;left:8%;right:8%;bottom:100%;height:${banner ? 26 : 140}px;background:linear-gradient(0deg,color-mix(in srgb,var(--mint) 22%,transparent),transparent)}
.check{position:absolute;width:${F.check}px;height:${F.check}px;margin:${-F.check / 2}px 0 0 ${-F.check / 2}px;border-radius:50%;background:var(--mint);box-shadow:0 0 0 ${banner ? 2 : 6}px color-mix(in srgb,var(--mint) 25%,transparent),0 ${banner ? 3 : 12}px ${banner ? 8 : 30}px color-mix(in srgb,var(--navy) 70%,transparent);opacity:0}
.check svg{display:block;width:100%;height:100%}
.ring{position:absolute;width:${F.check * 1.6}px;height:${F.check * 1.6}px;margin:${-F.check * 0.8}px 0 0 ${-F.check * 0.8}px;border-radius:50%;border:${banner ? 1.5 : 4}px solid var(--mint);opacity:0}
.tipdot{position:absolute;width:${F.check * 0.5}px;height:${F.check * 0.5}px;margin:${-F.check * 0.25}px 0 0 ${-F.check * 0.25}px;border-radius:50%;background:#fff;box-shadow:0 0 ${banner ? 8 : 30}px ${banner ? 3 : 10}px var(--mint);opacity:0}
.rays{position:absolute;left:-30%;top:-30%;width:160%;height:160%;border-radius:50%;opacity:0;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--violet-light) 30%,transparent) 0deg 5deg,transparent 5deg 15deg);-webkit-mask-image:radial-gradient(closest-side,#000 15%,transparent 75%);mask-image:radial-gradient(closest-side,#000 15%,transparent 75%)}
.laurel{position:absolute;inset:0;width:100%;height:100%;opacity:0}
.spark{position:absolute;opacity:0;color:#fff}
.spark svg{display:block;width:100%;height:100%;filter:drop-shadow(0 0 ${banner ? 3 : 10}px var(--mint))}
.wipe{position:relative;display:inline-block}
.sweep{position:absolute;top:-10%;bottom:-10%;left:0;width:${banner ? 3 : 10}px;background:linear-gradient(180deg,var(--mint) 0%,var(--violet) 100%);opacity:0}`
}

/* ------------------------------------------------------------------ illustrations */

/**
 * Crops an illustration to its content (plus a 3% margin) and writes it as an optimised PNG at `width` px (PNG, not
 * WebP: Google Ads and most ad servers accept only GIF, PNG, JPG and SVG images in an HTML5 package). Returns the
 * crop's height-to-width ratio and its box on the 1200 px master. Needs Pillow.
 */
function writeIllustration(name, width, to) {
  const py = `
import sys
from PIL import Image
src, out, w = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src).convert('RGBA')
x0, y0, x1, y1 = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
m = round(0.03 * im.width)
box = (max(0, x0 - m), max(0, y0 - m), min(im.width, x1 + m), min(im.height, y1 + m))
im = im.crop(box)
h = round(im.height * w / im.width)
im.resize((w, h), Image.LANCZOS).save(out, 'PNG', optimize=True)
print(*box)
`
  const [x0, y0, x1, y1] = execFileSync('python3', ['-c', py, resolve(ROOT, illustration(name)), to, String(width)], { encoding: 'utf8' }).trim().split(' ').map(Number)
  return { ratio: (y1 - y0) / (x1 - x0), crop: { x0, y0, x1, y1 } }
}

/** The growth stairs' arrow tip on the 1200 px master, px. */
const STAIRS_TIP = { x: 930, y: 216 }

/* ------------------------------------------------------------------ markup */

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="tick" pathLength="1" d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="color:var(--on-accent)"/></svg>'
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C12.9 7.6 16.4 11.1 24 12 16.4 12.9 12.9 16.4 12 24 11.1 16.4 7.6 12.9 0 12 7.6 11.1 11.1 7.6 12 0Z" fill="currentColor"/></svg>'

/** The art layer: illustrations placed by centre, plus each concept's devices (scan and checks, tip, rays and laurel). */
function art(concept, format, crops) {
  const L = LAYOUT[concept]
  const A = L[format].art
  const items = L.items.map((it) => {
    const w = A.w * it.w
    const h = w * crops[it.name].ratio
    const left = A.w * it.cx - w / 2
    const top = A.h * it.cy - h / 2
    return { ...it, w, h, left, top }
  })
  const imgs = items.map((it) => `<img class="item" id="item-${it.name}" src="${it.name}.png" alt="" style="left:${it.left.toFixed(1)}px;top:${it.top.toFixed(1)}px;width:${it.w.toFixed(1)}px">`).join('\n  ')
  let extra = ''
  if (concept === 'audit') {
    const checks = items
      .map((it, i) => `<span class="check" id="check-${i}" data-y="${((it.top + it.h * 0.5) / A.h).toFixed(3)}" style="left:${(it.left + it.w * 0.92).toFixed(1)}px;top:${(it.top + it.h * 0.1).toFixed(1)}px">${CHECK}</span>`)
      .join('\n  ')
    extra = `<span class="scan" id="scan"></span>\n  ${checks}`
  }
  if (concept === 'proof') {
    const it = items[0]
    const c = crops[it.name].crop
    const tx = it.left + (it.w * (STAIRS_TIP.x - c.x0)) / (c.x1 - c.x0)
    const ty = it.top + (it.h * (STAIRS_TIP.y - c.y0)) / (c.y1 - c.y0)
    extra = `<span class="ring" id="tip-ring" style="left:${tx.toFixed(1)}px;top:${ty.toFixed(1)}px"></span><span class="tipdot" id="tip-dot" style="left:${tx.toFixed(1)}px;top:${ty.toFixed(1)}px"></span>`
  }
  if (concept === 'award') {
    const sparks = SPARKS.map((s, i) => {
      const size = A.w * s.s
      return `<span class="spark" id="spark-${i}" style="left:${(A.w * s.cx - size / 2).toFixed(1)}px;top:${(A.h * s.cy - size / 2).toFixed(1)}px;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px">${SPARK}</span>`
    }).join('\n  ')
    return `<span class="rays" id="rays"></span>\n  <img class="laurel" id="laurel" src="laurel.svg" alt="">\n  ${imgs}\n  ${sparks}`
  }
  return `${imgs}\n  ${extra}`
}

function body(concept, size, crops) {
  const c = AD_CONCEPTS.find((x) => x.id === concept)
  const format = formatOf(size)
  const banner = format === 'banner'
  const eyebrow = (text) => `<p class="${banner ? 'eyebrow' : 'tag'}" id="eyebrow">${esc(text)}</p>`
  const cta = `<span class="cta" id="cta">${esc(c.cta)}${banner ? '' : ARROW}</span>`
  const head = `<div class="glow" id="glow-art"></div>
<div class="glow" id="glow-intro"></div>
<div id="dots"></div>
<div class="art" id="art">
  ${art(concept, format, crops)}
</div>`
  const brand = `<div id="brand">${LOGO}</div>`
  if (concept === 'audit') {
    return `${head}
<div class="block" id="top">
  ${eyebrow(c.eyebrow)}
  <h1 class="headline" id="headline">${esc(c.headline)}</h1>
  <p class="sub" id="sub"${banner ? ' style="font-size:11px"' : ''}>${esc(c.sub)}</p>
</div>
<div class="block" id="foot">
  ${cta}
  <p class="small" id="small">${esc(c.small)}</p>
</div>
${brand}`
  }
  if (concept === 'proof') {
    return `${head}
<div class="block" id="top">
  <h1 class="headline" id="headline">${esc(c.headline)}</h1>
</div>
<ul class="stats" id="stats">
  ${c.stats.map((s, i) => `<li class="stat" id="stat-${i}"><span class="num">${esc(s.value)}</span><span class="label">${esc(s.label)}</span></li>`).join('\n  ')}
</ul>
<div class="block" id="foot">
  ${cta}
  <p class="small" id="small">${esc(c.legal)}</p>
</div>
${brand}`
  }
  return `${head}
<div class="block" id="top">
  ${eyebrow(c.eyebrow)}
  <h1 class="headline" id="headline">${esc(c.headline)}</h1>
  <p class="body" id="sub">${esc(c.sub)}</p>
  <p class="wipe"><span class="attr" id="attr">${esc(c.attribution)}</span><span class="sweep" id="sweep" aria-hidden="true"></span></p>
</div>
<div class="block" id="foot">
  ${cta}
  <p class="small" id="small">${esc(c.small)}</p>
</div>
${brand}`
}

/* ------------------------------------------------------------------ timelines (seconds) */

/**
 * Shared opening: the logo reveal centred and large (0 to 1.9 s at speed 1.3) over a soft bloom, then the logo docks
 * into its corner (1.85 to 2.55 s) as the art glow and dot field come up. Each concept's story runs on its own clock,
 * STORY_DELAY behind, so its first move lands as the logo settles.
 */
const STORY_DELAY = 0.35
const OPEN = `
  M.logoReveal(logo, t, 0, 1.3)
  M.dock(el.brand, t, 1.85, from, 0.7)
  var intro = M.seg(t, 0.4, 1.4) * (1 - M.seg(t, 1.9, 2.6))
  el.glowIntro.style.opacity = (0.9 * intro).toFixed(3)
  el.glowArt.style.opacity = (0.95 * M.easeOutCubic(M.seg(t, 1.9, 3.1))).toFixed(3)
  el.dots.style.opacity = (0.8 * M.seg(t, 2.3, 3.3)).toFixed(3)`

const TIMELINES = {
  audit: (accent) => `
  M.pop(el.eyebrow, t, 2.1)
  M.rise(el.headline, t, 2.3, { accent: [${accent}] })
  el.items.forEach(function (item, i) { M.enter(item, t, 2.6 + i * 0.16, { y: 90, scale: 0.7, blur: 12, rotate: i % 2 ? 6 : -6, duration: 0.7, overshoot: 1.3 }) })
  var s = M.easeInOutCubic(M.seg(t, 3.75, 4.95))
  el.scan.style.top = (-4 + 108 * s).toFixed(2) + '%'
  el.scan.style.opacity = s > 0 && s < 1 ? (Math.min(1, s * 6, (1 - s) * 6)).toFixed(3) : '0'
  el.checks.forEach(function (check) {
    var at = 3.75 + 1.2 * Math.min(1, Math.max(0, (Number(check.dataset.y) + 0.04) / 1.08))
    M.pop(check, t, at, { overshoot: 1.9, from: 0.3 })
    var tick = check.querySelector('.tick')
    if (tick) M.draw(tick, t, at + 0.08, at + 0.4)
  })
  M.rise(el.sub, t, 3.1)
  M.pop(el.cta, t, 5.3)
  M.rise(el.small, t, 5.7)`,
  proof: (accent) => `
  M.rise(el.headline, t, 2.1, { accent: [${accent}] })
  var stairs = el.items[0]
  var b = M.easeInOutCubic(M.seg(t, 2.5, 3.7))
  stairs.style.opacity = M.seg(t, 2.5, 2.8).toFixed(3)
  stairs.style.clipPath = b >= 1 ? 'none' : 'inset(0 ' + ((1 - b) * 100).toFixed(2) + '% 0 0)'
  stairs.style.transform = b >= 1 ? 'none' : 'translateY(' + (40 * (1 - M.easeOutCubic(M.seg(t, 2.5, 3.4)))).toFixed(2) + 'px)'
  M.pop(el.tipDot, t, 3.6, { overshoot: 1.8, from: 0.2 })
  var r = M.seg(t, 3.7, 4.4)
  el.tipRing.style.opacity = r > 0 && r < 1 ? (1 - r).toFixed(3) : '0'
  el.tipRing.style.transform = 'scale(' + (0.6 + 1.8 * M.easeOutCubic(r)).toFixed(4) + ')'
  el.stats.forEach(function (stat, i) {
    M.enter(stat, t, 2.9 + i * 0.18, { y: 30, duration: 0.5 })
    M.countUp(stat.querySelector('.num'), t, 2.9 + i * 0.18, 1.4)
  })
  M.pop(el.cta, t, 5.0)
  M.rise(el.small, t, 5.4)`,
  award: (accent) => `
  var rays = M.seg(t, 2.0, 2.9)
  el.rays.style.opacity = (0.9 * M.easeOutCubic(rays)).toFixed(3)
  el.rays.style.transform = 'rotate(' + (40 * M.easeOutCubic(M.seg(t, 2.0, 5.5))).toFixed(2) + 'deg) scale(' + (0.7 + 0.3 * M.easeOutCubic(rays)).toFixed(4) + ')'
  var grow = M.easeOutCubic(M.seg(t, 2.25, 3.25))
  el.laurel.style.opacity = M.seg(t, 2.25, 2.5).toFixed(3)
  el.laurel.style.clipPath = grow >= 1 ? 'none' : 'inset(' + ((1 - grow) * 100).toFixed(2) + '% 0 0 0)'
  var star = el.items[0]
  var f = M.seg(t, 2.4, 3.6)
  var e = M.easeOutCubic(f)
  star.style.opacity = M.clamp01(f * 4).toFixed(3)
  star.style.transform = f >= 1 ? 'none' : 'perspective(900px) rotateY(' + (540 * (1 - e)).toFixed(2) + 'deg) scale(' + (0.35 + 0.65 * M.backOut(1.4)(f)).toFixed(4) + ')'
  el.sparks.forEach(function (spark, i) {
    var p = M.seg(t, 3.3 + i * 0.14, 3.3 + i * 0.14 + 0.7)
    var s = p <= 0 ? 0 : 0.7 + 0.6 * Math.sin(Math.PI * Math.min(1, p * 1.25)) * (1 - p)
    spark.style.opacity = M.clamp01(p * 3).toFixed(3)
    spark.style.transform = 'scale(' + s.toFixed(4) + ') rotate(' + (90 * (1 - M.easeOutCubic(p))).toFixed(2) + 'deg)'
  })
  M.pop(el.eyebrow, t, 2.9)
  M.rise(el.headline, t, 3.1, { accent: [${accent}] })
  M.rise(el.sub, t, 3.7)
  M.wipe({ sweep: el.sweep, to: el.attr, width: el.attr.offsetWidth }, t, 4.3)
  M.pop(el.cta, t, 4.9)
  M.rise(el.small, t, 5.3)`,
}

function html(concept, size, crops) {
  const c = AD_CONCEPTS.find((x) => x.id === concept)
  const F = FRAME[formatOf(size)]
  const dims = `${size.width}x${size.height}`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="ad.size" content="width=${size.width},height=${size.height}">
<meta name="viewport" content="width=${size.width},initial-scale=1">
<title>ONE Agency · ${esc(c.name)} · ${dims}</title>
<!-- ONE Agency brand kit v${KIT.version} (${KIT.updated}). Concept ${c.letter}: ${esc(c.name)}. Generated by scripts/build-motion-ads.mjs; edit the copy in src/data/ad-copy.ts and rebuild. -->
<style>
${css(concept, size)}
</style>
</head>
<body>
<a id="ad" href="${CLICK_URL}" target="_blank" rel="noopener" aria-label="ONE Agency: ${esc(c.headline)}">
${body(concept, size, crops)}
</a>
<script src="one-motion.js"></script>
<script>
var clickTag = '${CLICK_URL}'
document.getElementById('ad').addEventListener('click', function (e) { e.preventDefault(); window.open(clickTag, '_blank') })
;(function () {
  var M = window.OneMotion
  var $ = function (id) { return document.getElementById(id) }
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)) }
  var el = {
    brand: $('brand'), eyebrow: $('eyebrow'), headline: $('headline'), sub: $('sub'), attr: $('attr'), sweep: $('sweep'),
    cta: $('cta'), small: $('small'), glowArt: $('glow-art'), glowIntro: $('glow-intro'), dots: $('dots'), scan: $('scan'),
    rays: $('rays'), laurel: $('laurel'), tipDot: $('tip-dot'), tipRing: $('tip-ring'),
    items: all('.item'), checks: all('.check'), stats: all('.stat'), sparks: all('.spark')
  }
  var css = getComputedStyle(document.documentElement)
  var v = function (n) { return css.getPropertyValue(n).trim() }
  var logo, from
  function open(t) {${OPEN}
  }
  function story(t) {${TIMELINES[concept](c.accent)}
  }
  function render(t) {
    open(t)
    story(t - ${STORY_DELAY})
  }
  var params = new URLSearchParams(location.search)
  var still = params.has('export') || params.has('t')
  var ready = Promise.all([document.fonts.ready].concat(all('img').map(function (img) { return img.decode ? img.decode().catch(function () {}) : null })))
  var ad
  ready.then(function () {
    logo = M.prepareLogo(el.brand.querySelector('svg'), { from: v('--mint'), to: v('--violet-light'), comet: v('--mint'), glint: '#ffffff' })
    var r = el.brand.getBoundingClientRect()
    var k = ${F.intro} / r.width
    from = { x: (${size.width} - ${F.intro}) / 2 - r.left, y: (${size.height} - r.height * k) / 2 - r.top, scale: k }
    ad = M.player(render, { duration: ${MOTION_AD_DURATION[concept]}, autoplay: false })
    if (params.has('t')) ad.seek(Number(params.get('t')))
    else if (!still) ad.play()
  })
  window.oneAd = { duration: ${MOTION_AD_DURATION[concept]}, width: ${size.width}, height: ${size.height}, seek: function (t) { ad.seek(t) }, ready: ready }
})()
</script>
</body>
</html>
`
}

/* ------------------------------------------------------------------ write */

rmSync(ADS, { recursive: true, force: true })
mkdirSync(resolve(PUBLIC, 'kit/motion/exports'), { recursive: true })
for (const concept of MOTION_AD_CONCEPTS) {
  for (const size of MOTION_AD_SIZES) {
    const slug = motionAdSlug(concept, size)
    const dir = resolve(ADS, slug)
    const format = formatOf(size)
    mkdirSync(resolve(dir, 'fonts'), { recursive: true })
    for (const [name, from] of Object.entries(SHARED)) copyFileSync(resolve(ROOT, from), resolve(dir, name))
    const assets = [...Object.keys(SHARED)]
    if (concept === 'award') {
      copyFileSync(resolve(ROOT, LAUREL), resolve(dir, 'laurel.svg'))
      assets.push('laurel.svg')
    }
    // Each illustration at twice its largest on-screen width (sharp on retina), capped at the master's crop.
    const crops = {}
    for (const it of LAYOUT[concept].items) {
      const width = Math.min(900, Math.round(LAYOUT[concept][format].art.w * it.w * 2))
      crops[it.name] = writeIllustration(it.name, width, resolve(dir, `${it.name}.png`))
      assets.push(`${it.name}.png`)
    }
    writeFileSync(resolve(dir, 'index.html'), html(concept, size, crops))
    const files = ['index.html', ...assets].map((name) => ({ name, data: readFileSync(resolve(dir, name)) }))
    writeFileSync(resolve(PUBLIC, motionAdExport(concept, size, 'zip').slice(1)), zipFiles(files))
  }
}
console.log(`motion ads: ${MOTION_AD_CONCEPTS.length * MOTION_AD_SIZES.length} HTML5 ads in public/kit/motion/ads, packages in public/kit/motion/exports`)
