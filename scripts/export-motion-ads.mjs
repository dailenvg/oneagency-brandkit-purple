#!/usr/bin/env node
/**
 * Renders the HTML5 motion ads (public/kit/motion/ads/, from scripts/build-motion-ads.mjs) frame by frame in headless
 * Chromium, seeking the ad's own clock (window.oneAd.seek(t)) so every frame is exact, then encodes to
 * public/kit/motion/exports/:
 *   one-agency_motion-[concept]_[WxH].mp4   H.264, 30 fps (ffmpeg)
 *   one-agency_motion-[concept]_[WxH].gif   15 fps; 300x250 must fit 3 MB
 *   one-agency_motion-[concept]_[WxH].png   the end frame (also the video poster)
 * Without ffmpeg it writes the end frames only and says so.
 *
 * Usage: node scripts/export-motion-ads.mjs [audit proof award] [--stills]
 *   --stills   end-frame PNGs only (fast layout check)
 */
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { MOTION_AD_CONCEPTS, MOTION_AD_DURATION, MOTION_AD_SIZES, motionAdExport, motionAdSlug } from '../src/data/motion-ads.ts'
import { FFMPEG, MB, encodeMp4, frames, gifWithinBudget, openClock, removeFrames, serve, still } from './lib/render-frames.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = resolve(ROOT, 'public')
/** GIF budgets: the banner is a hard limit (ad-server rule); the 1080s are best effort. */
const GIF_BUDGET = { banner: 3 * MB, social: 6 * MB }
const GIF_LOSSY = { banner: 0, social: 40 }

const out = (concept, size, ext) => resolve(PUBLIC, motionAdExport(concept, size, ext).slice(1))

const args = process.argv.slice(2)
const stillsOnly = args.includes('--stills') || !FFMPEG
const concepts = args.filter((a) => !a.startsWith('--')).filter((a) => MOTION_AD_CONCEPTS.includes(a))
await mkdir(resolve(PUBLIC, 'kit/motion/exports'), { recursive: true })
const server = await serve(PUBLIC)
const base = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch()
const report = []
if (!FFMPEG) report.push('No ffmpeg: end frames only. Install ffmpeg (and gifsicle) for MP4 and GIF.')
try {
  for (const concept of concepts.length ? concepts : MOTION_AD_CONCEPTS) {
    for (const size of MOTION_AD_SIZES) {
      const name = `${concept} ${size.width}x${size.height}`
      const duration = MOTION_AD_DURATION[concept]
      const page = await openClock(browser, `${base}/kit/motion/ads/${motionAdSlug(concept, size)}/index.html?export`, size.width, size.height)
      await still(page, duration, out(concept, size, 'png'))
      if (stillsOnly) {
        await page.close()
        report.push(`${name}: end frame`)
        continue
      }
      const { dir, count } = await frames(page, duration)
      await page.close()
      try {
        const mp4 = await encodeMp4(dir, out(concept, size, 'mp4'))
        const budget = GIF_BUDGET[size.scale]
        const gif = await gifWithinBudget(dir, out(concept, size, 'gif'), { budget, lossy: GIF_LOSSY[size.scale] })
        report.push(
          `${name}: ${count} frames, ${duration} s · MP4 ${(mp4 / MB).toFixed(2)} MB · GIF ${(gif.bytes / MB).toFixed(2)} MB at ${gif.fps} fps/${gif.colors} colours${gif.lossy ? `, lossy ${gif.lossy}` : ''}${gif.bytes > budget ? ' (OVER BUDGET)' : ''}`,
        )
      } finally {
        await removeFrames(dir)
      }
    }
  }
} finally {
  await browser.close()
  server.close()
}
console.log(report.join('\n'))
