/**
 * ONE Agency motion, framework-free. The same moves as the React components in this folder, written as pure functions
 * of time so HTML5 ads render frame-exact: call a move with the current time `t` and its start time `t0` (seconds) and
 * it writes that frame's styles. Seeking to any `t` always gives the same frame, which is what video and GIF export
 * need. Ported from the film's `UI.rise / UI.hop / UI.pop / UI.out / UI.draw`.
 *
 * Built to public/kit/motion/one-motion.js (global `OneMotion`) and one-motion.mjs by scripts/build-motion.mjs.
 */
import {
  backOut,
  clamp01,
  distance,
  duration,
  easeInOutCubic,
  easeInQuad,
  easeOutCubic,
  overshoot,
  stagger,
} from '../../lib/motion'

export { backOut, clamp01, distance, duration, easeInOutCubic, easeInQuad, easeOutCubic, overshoot, stagger }

/** Progress of `t` through the window [a, b], clamped to 0..1 (film `seg`). */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

const fixed = (n: number, digits = 3) => n.toFixed(digits)
const translateY = (y: number) => (Math.abs(y) < 0.01 ? 'none' : `translateY(${fixed(y, 2)}px)`)

type Styled = HTMLElement | SVGElement

const wordCache = new WeakMap<Element, HTMLElement[]>()
const letterCache = new WeakMap<Element, HTMLElement[]>()

/** Splits an element's text into inline-block word spans once. Words at `accent` indices get `accentClass`. */
export function splitWords(el: HTMLElement, accent: number[] = [], accentClass = 'acc'): HTMLElement[] {
  const cached = wordCache.get(el)
  if (cached) return cached
  const words = (el.textContent ?? '').trim().split(/\s+/)
  el.setAttribute('aria-label', words.join(' '))
  el.textContent = ''
  const spans = words.map((word, i) => {
    const span = document.createElement('span')
    span.textContent = word
    span.style.display = 'inline-block'
    span.setAttribute('aria-hidden', 'true')
    if (accent.includes(i)) span.className = accentClass
    el.append(span)
    if (i < words.length - 1) el.append(' ')
    return span
  })
  wordCache.set(el, spans)
  return spans
}

/** Splits an element's text into inline-block letter spans once, keeping each word unbreakable. */
export function splitLetters(el: HTMLElement): HTMLElement[] {
  const cached = letterCache.get(el)
  if (cached) return cached
  const words = (el.textContent ?? '').trim().split(/\s+/)
  el.setAttribute('aria-label', words.join(' '))
  el.textContent = ''
  const letters: HTMLElement[] = []
  words.forEach((word, wi) => {
    const wrap = document.createElement('span')
    wrap.style.display = 'inline-block'
    wrap.style.whiteSpace = 'nowrap'
    wrap.setAttribute('aria-hidden', 'true')
    for (const ch of word) {
      const span = document.createElement('span')
      span.textContent = ch
      span.style.display = 'inline-block'
      wrap.append(span)
      letters.push(span)
    }
    el.append(wrap)
    if (wi < words.length - 1) el.append(' ')
  })
  letterCache.set(el, letters)
  return letters
}

export interface RiseOptions {
  /** Start of the word-by-word exit, if the line leaves. */
  out?: number
  /** Word indices set as accent words (Geist 700, solid Mint). */
  accent?: number[]
  /** Seconds between words. */
  stagger?: number
}

/** Word rise: each word blurs and rises 34px in over 0.5s, ease-out cubic, 70ms apart. */
export function rise(el: HTMLElement, t: number, t0: number, options: RiseOptions = {}) {
  const step = options.stagger ?? stagger.word
  splitWords(el, options.accent).forEach((span, i) => {
    const e = easeOutCubic(seg(t, t0 + i * step, t0 + i * step + duration.move))
    let opacity = e
    let y = distance.riseY * (1 - e)
    if (options.out != null) {
      const q = seg(t, options.out + i * stagger.wordOut, options.out + i * stagger.wordOut + duration.wordOut)
      opacity *= 1 - q
      y -= distance.wordOutY * q * q
    }
    span.style.opacity = fixed(opacity)
    span.style.transform = translateY(y)
    span.style.filter = e > 0.995 ? 'none' : `blur(${fixed(distance.riseBlur * (1 - e), 1)}px)`
  })
}

/** Letter hop: letters land with a back-out overshoot from alternating 50/80px lifts and -5/7 degree tilts. */
export function hop(el: HTMLElement, t: number, t0: number, step: number = stagger.letter) {
  const ease = backOut(overshoot.hop)
  splitLetters(el).forEach((span, i) => {
    const p = seg(t, t0 + i * step, t0 + i * step + duration.move)
    const e = ease(p)
    const y = (1 - e) * distance.hopY[i % 2]
    const r = (1 - e) * distance.hopRotate[i % 2]
    span.style.opacity = fixed(clamp01(p * 4))
    span.style.transform = Math.abs(y) < 0.01 ? 'none' : `translateY(${fixed(y, 2)}px) rotate(${fixed(r, 2)}deg)`
  })
}

export interface PopOptions {
  duration?: number
  /** Starting scale. 0.6 for chips and icons, 0.8 for the logo. */
  from?: number
  /** Starting blur in px (the logo scale-in uses 10). */
  blur?: number
  overshoot?: number
}

/** Pop: scale in with a back-out overshoot; opacity lands in the first third. */
export function pop(el: Styled, t: number, t0: number, options: PopOptions = {}) {
  const d = options.duration ?? duration.move
  const from = options.from ?? distance.popFrom
  const p = seg(t, t0, t0 + d)
  const e = backOut(options.overshoot ?? overshoot.pop)(p)
  el.style.opacity = fixed(clamp01(p * 3))
  el.style.transform = p >= 1 ? 'none' : `scale(${fixed(lerp(from, 1, e), 4)})`
  if (options.blur) el.style.filter = p >= 1 ? 'none' : `blur(${fixed(options.blur * (1 - easeOutCubic(p)), 1)}px)`
}

/** Logo scale-in: from 80% and 10px blur, settling with a gentle overshoot over 1.1s. */
export function logoIn(el: Styled, t: number, t0: number) {
  pop(el, t, t0, { duration: duration.logo, from: distance.logoFrom, blur: distance.logoBlur, overshoot: overshoot.logo })
}

/** Exit: rises 30px and fades over 0.35s, accelerating. Call after the element's entrance move for the same frame. */
export function out(el: Styled, t: number, t0: number) {
  const p = seg(t, t0, t0 + duration.out)
  if (p <= 0) return
  const e = easeInQuad(p)
  const current = el.style.transform === 'none' ? '' : el.style.transform
  el.style.opacity = fixed((1 - e) * parseFloat(el.style.opacity || '1'))
  el.style.transform = `${current} translateY(${fixed(distance.outY * e, 2)}px)`.trim()
}

/** Line draw: strokes a path from start to end between a and b. The path needs pathLength="1". */
export function draw(path: SVGGeometryElement, t: number, a: number, b: number) {
  const p = seg(t, a, b)
  path.style.strokeDasharray = '1'
  path.style.strokeDashoffset = fixed(1 - easeOutCubic(p), 4)
  path.style.opacity = p > 0 ? '1' : '0'
}

export interface LineParts {
  path: SVGGeometryElement
  /** The result dot at the end of the line; set transform-box: fill-box and transform-origin: center. */
  dot: SVGElement
  /** A ring the same size as the dot that pulses out once it lands. */
  ring: SVGElement
}

/** The full line move: draw over 1.1s, the end dot pops as the line arrives, then the ring pulses out once. */
export function lineDraw(parts: LineParts, t: number, t0: number) {
  draw(parts.path, t, t0, t0 + duration.draw)
  const dotStart = t0 + duration.draw - 0.15
  const d = seg(t, dotStart, dotStart + duration.dot)
  parts.dot.style.opacity = d > 0 ? '1' : '0'
  parts.dot.style.transform = `scale(${fixed(backOut(overshoot.dot)(d), 4)})`
  const r = seg(t, dotStart + 0.2, dotStart + 0.2 + duration.ring)
  parts.ring.style.opacity = fixed(r > 0 ? 1 - r : 0)
  parts.ring.style.transform = `scale(${fixed(1 + (distance.ringScale - 1) * easeOutCubic(r))})`
}

/** Gradient bar: the --gradient rule grows from the left. Set transform-origin: left center. */
export function bar(el: Styled, t: number, t0: number) {
  el.style.transform = `scaleX(${fixed(easeOutCubic(seg(t, t0, t0 + duration.bar)), 4)})`
}

export interface WipeParts {
  /** The vertical gradient bar that sweeps across. */
  sweep: HTMLElement
  /** What is on screen now; clipped away behind the bar. Optional. */
  from?: HTMLElement
  /** What the wipe reveals. */
  to: HTMLElement
  /** Width of the area being wiped, in px. */
  width: number
}

/** Gradient wipe: a bar sweeps left to right (ease-in-out, 0.65s), revealing `to` and clipping `from` behind it. */
export function wipe(parts: WipeParts, t: number, t0: number) {
  const x = easeInOutCubic(seg(t, t0, t0 + duration.wipe))
  const X = lerp(-20, parts.width + 20, x)
  parts.sweep.style.transform = `translateX(${fixed(X, 1)}px)`
  parts.sweep.style.opacity = x > 0 && x < 1 ? '1' : '0'
  if (parts.from) parts.from.style.clipPath = x <= 0 ? 'none' : `inset(0 0 0 ${fixed(X, 1)}px)`
  parts.to.style.clipPath = x >= 1 ? 'none' : `inset(0 ${fixed(Math.max(0, parts.width - X), 1)}px 0 0)`
}

/* ---------------------------------------------------------------- enter, dock and count */

export interface EnterOptions {
  /** Seconds. Default: the move duration. */
  duration?: number
  /** Start offset in px and degrees, and the starting scale. */
  x?: number
  y?: number
  rotate?: number
  scale?: number
  /** Starting blur in px. */
  blur?: number
  /** Back-out overshoot; omit for ease-out cubic. */
  overshoot?: number
}

/** Enter: an illustration or block arrives from an offset, scale and blur and settles still. Opacity lands in the first 40%. */
export function enter(el: Styled, t: number, t0: number, o: EnterOptions = {}) {
  const p = seg(t, t0, t0 + (o.duration ?? duration.move))
  const e = o.overshoot ? backOut(o.overshoot)(p) : easeOutCubic(p)
  const k = 1 - e
  el.style.opacity = fixed(clamp01(p / 0.4))
  el.style.transform =
    p >= 1
      ? 'none'
      : `translate(${fixed((o.x ?? 0) * k, 2)}px, ${fixed((o.y ?? 0) * k, 2)}px) rotate(${fixed((o.rotate ?? 0) * k, 2)}deg) scale(${fixed(lerp(o.scale ?? 1, 1, e), 4)})`
  if (o.blur) el.style.filter = p >= 1 ? 'none' : `blur(${fixed(o.blur * (1 - easeOutCubic(p)), 1)}px)`
}

export interface DockFrom {
  x: number
  y: number
  scale: number
}

/**
 * Dock: an element that opened somewhere else (the logo, centred and large, during the reveal) travels to its place
 * in the layout. `from` is the offset and scale it starts at; set transform-origin: 0 0.
 */
export function dock(el: Styled, t: number, t0: number, from: DockFrom, d = 0.7) {
  const k = 1 - easeInOutCubic(seg(t, t0, t0 + d))
  el.style.transform = k <= 0 ? 'none' : `translate(${fixed(from.x * k, 2)}px, ${fixed(from.y * k, 2)}px) scale(${fixed(lerp(1, from.scale, k), 4)})`
}

/** Splits a stat like "$100M+" or "13,618" into prefix, number and suffix; null when there is no number. */
export function parseStat(value: string) {
  const m = value.match(/^(\D*)([\d,]*\.?\d+)(.*)$/)
  if (!m) return null
  const digits = m[2].replace(/,/g, '')
  return { prefix: m[1], value: Number(digits), decimals: digits.includes('.') ? digits.split('.')[1].length : 0, commas: m[2].includes(','), suffix: m[3] }
}

/** Count up: a stat's number runs from 0 to its value (ease-out cubic), then holds. The text is the final value. */
export function countUp(el: HTMLElement, t: number, t0: number, d = 1.2) {
  const final = el.dataset.value ?? (el.dataset.value = el.textContent ?? '')
  const stat = parseStat(final)
  if (!stat) return
  const p = seg(t, t0, t0 + d)
  if (p >= 1) {
    el.textContent = final
    return
  }
  const n = stat.value * easeOutCubic(p)
  const text = stat.commas ? Math.round(n).toLocaleString('en-US') : n.toFixed(stat.decimals)
  el.textContent = `${stat.prefix}${text}${stat.suffix}`
}

/* ---------------------------------------------------------------- logo reveal */

const SVG_NS = 'http://www.w3.org/2000/svg'
let logoIds = 0

export interface LogoRevealColours {
  /** Outline stroke, start to end. */
  from: string
  to: string
  /** The comet's glow. */
  comet: string
  /** The glint across the mark. */
  glint: string
}

export interface LogoParts {
  svg: SVGSVGElement
  outlines: SVGPathElement[]
  /** Sampled points along the first outline, for the comet. */
  track: { x: number; y: number }[]
  comet: SVGGElement
  sweep: SVGRectElement
  glint: SVGRectElement
  letters: SVGGElement[]
  /** ONE's width in its own units, and AGENCY's height, for move distances. */
  glyphWidth: number
  letterLift: number
}

/** Seconds the logo reveal takes at speed 1, before any hold. */
export const LOGO_REVEAL = 2.5

const svgEl = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}) => {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
  return el
}

/**
 * Prepares an inline kit logo SVG (horizontal, stacked or mark: first path ONE, second path AGENCY) for logoReveal:
 * adds outline copies of ONE, the comet, the fill sweep mask and the glint, and splits AGENCY into letters. The
 * artwork itself is untouched: the filled paths are the master's, revealed by mask and moved as whole letters.
 */
export function prepareLogo(svg: SVGSVGElement, colours: LogoRevealColours): LogoParts {
  const id = `oa-reveal-${++logoIds}`
  const [glyph, word] = Array.from(svg.querySelectorAll('path'))
  const transform = glyph.getAttribute('transform') ?? ''
  const box = glyph.getBBox()
  const W = box.width
  const defs = svg.querySelector('defs') ?? svg.insertBefore(svgEl('defs'), svg.firstChild)

  const stroke = svgEl('linearGradient', { id: `${id}-stroke`, x1: 0, y1: 0, x2: 1, y2: 0.4 })
  stroke.append(svgEl('stop', { 'stop-color': colours.from }), svgEl('stop', { offset: 1, 'stop-color': colours.to }))
  // The sweep rect is 4W wide with its soft edge in the middle, so the edge can travel from left of ONE to right of it.
  const soft = 0.015
  const sweepGrad = svgEl('linearGradient', { id: `${id}-sweep`, x1: 0, y1: 0, x2: 1, y2: 0 })
  sweepGrad.append(
    svgEl('stop', { offset: 0, 'stop-color': '#fff' }),
    svgEl('stop', { offset: 0.5 - soft, 'stop-color': '#fff' }),
    svgEl('stop', { offset: 0.5 + soft, 'stop-color': '#000' }),
  )
  const mask = svgEl('mask', { id: `${id}-mask`, maskUnits: 'userSpaceOnUse', x: box.x - W, y: box.y - W, width: W * 3, height: box.height + W * 2 })
  const sweep = svgEl('rect', { x: box.x, y: box.y - W, width: W * 4, height: box.height + W * 2, fill: `url(#${id}-sweep)` })
  mask.append(sweep)
  const glintGrad = svgEl('linearGradient', { id: `${id}-glint`, x1: 0, y1: 0, x2: 1, y2: 0 })
  glintGrad.append(
    svgEl('stop', { offset: 0, 'stop-color': colours.glint, 'stop-opacity': 0 }),
    svgEl('stop', { offset: 0.5, 'stop-color': colours.glint, 'stop-opacity': 0.85 }),
    svgEl('stop', { offset: 1, 'stop-color': colours.glint, 'stop-opacity': 0 }),
  )
  const clip = svgEl('clipPath', { id: `${id}-clip` })
  clip.append(svgEl('path', { d: glyph.getAttribute('d') ?? '', transform }))
  const cometGrad = svgEl('radialGradient', { id: `${id}-comet` })
  cometGrad.append(
    svgEl('stop', { offset: 0, 'stop-color': '#fff' }),
    svgEl('stop', { offset: 0.25, 'stop-color': colours.comet }),
    svgEl('stop', { offset: 1, 'stop-color': colours.comet, 'stop-opacity': 0 }),
  )
  defs.append(stroke, sweepGrad, mask, glintGrad, clip, cometGrad)

  // ONE: filled master under the sweep mask, then its outlines (one per subpath) and the comet on top.
  const fillGroup = svgEl('g', { mask: `url(#${id}-mask)` })
  glyph.replaceWith(fillGroup)
  fillGroup.append(glyph)
  const lines = svgEl('g', { transform, fill: 'none', stroke: `url(#${id}-stroke)`, 'stroke-width': fixed(W * 0.012, 2), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })
  const outlines = (glyph.getAttribute('d') ?? '').split(/(?=M)/).map((d) => {
    const path = svgEl('path', { d })
    lines.append(path)
    return path
  })
  fillGroup.after(lines)
  const first = outlines[0]
  const total = first.getTotalLength()
  const track = Array.from({ length: 241 }, (_, i) => {
    const pt = first.getPointAtLength((total * i) / 240)
    return { x: pt.x, y: pt.y }
  })
  for (const path of outlines) path.setAttribute('pathLength', '1')
  const comet = svgEl('g', { opacity: 0 })
  comet.append(svgEl('circle', { r: fixed(W * 0.05, 2), fill: `url(#${id}-comet)` }))
  const cometWrap = svgEl('g', { transform })
  cometWrap.append(comet)
  lines.after(cometWrap)

  const glintGroup = svgEl('g', { 'clip-path': `url(#${id}-clip)` })
  const glint = svgEl('rect', { x: box.x, y: box.y - box.height, width: W * 0.14, height: box.height * 3, fill: `url(#${id}-glint)`, opacity: 0 })
  glint.style.transformBox = 'fill-box'
  glint.style.transformOrigin = 'center'
  glintGroup.append(glint)
  cometWrap.after(glintGroup)

  // AGENCY: one path per letter (a letter's counters stay in its path), grouped by horizontal extent.
  const letters: SVGGElement[] = []
  let letterLift = box.height * 0.3
  if (word) {
    const wordTransform = word.getAttribute('transform') ?? ''
    const fill = word.getAttribute('fill') ?? 'currentColor'
    const parts = (word.getAttribute('d') ?? '').split(/(?=M)/).map((d) => {
      const probe = svgEl('path', { d })
      svg.append(probe)
      const b = probe.getBBox()
      probe.remove()
      return { d, x0: b.x, x1: b.x + b.width, h: b.height }
    })
    // Widest first, so every outer contour exists before the counters it holds; then letters left to right, so the
    // stagger reads A, G, E, N, C, Y whatever order the master stores its subpaths in.
    const groups: { d: string[]; x0: number; x1: number }[] = []
    for (const part of [...parts].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0))) {
      const host = groups.find((g) => part.x0 >= g.x0 - 1 && part.x1 <= g.x1 + 1)
      if (host) host.d.push(part.d)
      else groups.push({ d: [part.d], x0: part.x0, x1: part.x1 })
    }
    groups.sort((a, b) => a.x0 - b.x0)
    letterLift = Math.max(...parts.map((p) => p.h)) * 0.7
    const holder = svgEl('g', { transform: wordTransform, fill })
    for (const g of groups) {
      const letter = svgEl('g')
      letter.append(svgEl('path', { d: g.d.join('') }))
      holder.append(letter)
      letters.push(letter)
    }
    word.replaceWith(holder)
  }

  return { svg, outlines, track, comet, sweep, glint, letters, glyphWidth: W, letterLift }
}

/**
 * Logo reveal, 2.5 s at speed 1: a comet pops at the start of the O and traces ONE in a gradient stroke (0.15 to
 * 1.25 s), the fill sweeps in behind it left to right (0.95 to 1.6 s) as the outline fades, AGENCY rises letter by
 * letter (from 1.25 s, 70 ms apart) and a glint crosses the mark (1.8 to 2.5 s). Then it holds. `speed` above 1
 * shortens it for ad entrances.
 */
export function logoReveal(parts: LogoParts, t: number, t0: number, speed = 1) {
  const at = (s: number) => t0 + s / speed
  const W = parts.glyphWidth

  const draw = easeInOutCubic(seg(t, at(0.15), at(1.25)))
  const fade = seg(t, at(1.35), at(1.75))
  parts.outlines.forEach((path, i) => {
    const e = i === 0 ? draw : easeInOutCubic(seg(t, at(0.45), at(1.2)))
    path.style.strokeDasharray = '1'
    path.style.strokeDashoffset = fixed(1 - e, 4)
    path.style.opacity = e > 0 ? fixed(1 - easeInQuad(fade)) : '0'
  })

  const pt = parts.track[Math.round(draw * (parts.track.length - 1))]
  const popIn = backOut(overshoot.dot)(seg(t, at(0), at(0.3)))
  const out = seg(t, at(1.1), at(1.45))
  parts.comet.setAttribute('transform', `translate(${fixed(pt.x, 1)} ${fixed(pt.y, 1)}) scale(${fixed(Math.max(0, popIn) * (1 - 0.6 * out), 3)})`)
  parts.comet.setAttribute('opacity', fixed(t < at(0) ? 0 : 1 - out))

  const fill = easeInOutCubic(seg(t, at(0.95), at(1.6)))
  parts.sweep.style.transform = `translateX(${fixed(lerp(-W * 2.15, -W * 0.85, fill), 1)}px)`

  parts.letters.forEach((letter, i) => {
    const e = easeOutCubic(seg(t, at(1.25 + i * 0.07), at(1.25 + i * 0.07 + duration.move)))
    letter.style.opacity = fixed(e)
    letter.style.transform = e >= 1 ? 'none' : `translateY(${fixed(parts.letterLift * (1 - e), 1)}px)`
  })

  const g = easeInOutCubic(seg(t, at(1.8), at(2.5)))
  parts.glint.style.transform = `translateX(${fixed(lerp(-W * 0.25, W * 1.15, g), 1)}px) skewX(-18deg)`
  parts.glint.setAttribute('opacity', g > 0 && g < 1 ? '1' : '0')

  const settle = easeOutCubic(seg(t, at(0), at(LOGO_REVEAL)))
  parts.svg.style.transform = settle >= 1 ? 'none' : `scale(${fixed(lerp(0.94, 1, settle), 4)})`
}

export interface Player {
  play(): void
  pause(): void
  /** Render one exact frame. Use for export: seek(frame / fps). */
  seek(t: number): void
  readonly time: number
}

export interface PlayerOptions {
  /** Total length in seconds, including the final hold. */
  duration: number
  /** Start on creation. Default true. */
  autoplay?: boolean
}

/**
 * Drives a `render(t)` function in real time. Plays once and holds the last frame, per the brand's motion rule.
 * Under prefers-reduced-motion it renders the final frame straight away: the end state, no movement.
 */
export function player(render: (t: number) => void, options: PlayerOptions): Player {
  let time = 0
  let start = 0
  let frame = 0
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const seek = (t: number) => {
    time = Math.min(Math.max(0, t), options.duration)
    render(time)
  }
  const tick = (now: number) => {
    seek((now - start) / 1000)
    frame = time < options.duration ? requestAnimationFrame(tick) : 0
  }
  const play = () => {
    if (reduced) return seek(options.duration)
    cancelAnimationFrame(frame)
    start = performance.now() - time * 1000
    frame = requestAnimationFrame(tick)
  }
  const pause = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  seek(0)
  if (options.autoplay !== false) play()
  return {
    play,
    pause,
    seek: (t) => {
      pause()
      seek(t)
    },
    get time() {
      return time
    },
  }
}
