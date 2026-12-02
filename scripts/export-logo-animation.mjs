#!/usr/bin/env node
/**
 * Renders the logo animation (public/kit/logos/animation/source/, from scripts/build-logo-animation.mjs) frame by frame
 * and encodes every cut in src/data/logo-animation.ts to public/kit/logos/animation/:
 *   ..._[lockup]-[ground]_[WxH].mp4    H.264, 30 fps
 *   ..._[lockup]-[ground]_[WxH].gif    960 px wide at most, 15 fps, best effort under 4 MB
 *   ..._[lockup]-[ground]_[WxH].png    the end frame
 *   ..._[lockup]-transparent_[WxH].mov ProRes 4444 with alpha, for editors
 *   ..._[lockup]-transparent_[WxH].webm VP9 with alpha, for the web
 * Needs ffmpeg (and gifsicle for smaller GIFs); without it, it writes the end-frame PNGs only and says so, so `npm run kit`
 * carries on.
 *
 * Usage: node scripts/export-logo-animation.mjs
 */
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { LOGO_ANIMATION_DURATION, LOGO_ANIMATION_SOURCE, LOGO_ANIMATIONS, logoAnimationFile, logoAnimationSlug } from '../src/data/logo-animation.ts'
import { FFMPEG, MB, encodeMp4, encodeProres, encodeWebmAlpha, frames, gifWithinBudget, openClock, removeFrames, serve, still } from './lib/render-frames.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = resolve(ROOT, 'public')
const out = (a, ext) => resolve(PUBLIC, logoAnimationFile(a, ext).slice(1))

await mkdir(dirname(out(LOGO_ANIMATIONS[0], 'mp4')), { recursive: true })
const server = await serve(PUBLIC)
const base = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch()
const report = []
if (!FFMPEG) report.push('No ffmpeg: end frames only. Install ffmpeg (and gifsicle) for MP4, GIF, MOV and WebM.')
try {
  for (const a of LOGO_ANIMATIONS) {
    const transparent = a.ground === 'transparent'
    const page = await openClock(browser, `${base}${LOGO_ANIMATION_SOURCE}?export&lockup=${a.lockup}&ground=${a.ground}`, a.width, a.height)
    if (a.files.includes('png')) await still(page, LOGO_ANIMATION_DURATION, out(a, 'png'), transparent)
    if (!FFMPEG) {
      await page.close()
      report.push(`${logoAnimationSlug(a)} ${a.width}x${a.height}: ${a.files.includes('png') ? 'end frame' : 'skipped (video only)'}`)
      continue
    }
    const { dir, count } = await frames(page, LOGO_ANIMATION_DURATION, transparent)
    await page.close()
    const sizes = []
    try {
      if (a.files.includes('mp4')) sizes.push(`MP4 ${((await encodeMp4(dir, out(a, 'mp4'))) / MB).toFixed(2)} MB`)
      if (a.files.includes('mov')) sizes.push(`MOV ${((await encodeProres(dir, out(a, 'mov'))) / MB).toFixed(2)} MB`)
      if (a.files.includes('webm')) sizes.push(`WebM ${((await encodeWebmAlpha(dir, out(a, 'webm'))) / MB).toFixed(2)} MB`)
      if (a.files.includes('gif')) {
        const gif = await gifWithinBudget(dir, out(a, 'gif'), { budget: 4 * MB, lossy: 40, width: Math.min(960, a.width) })
        sizes.push(`GIF ${(gif.bytes / MB).toFixed(2)} MB`)
      }
    } finally {
      await removeFrames(dir)
    }
    report.push(`${logoAnimationSlug(a)} ${a.width}x${a.height}: ${count} frames · ${sizes.join(' · ')}`)
  }
} finally {
  await browser.close()
  server.close()
}
console.log(report.join('\n'))
