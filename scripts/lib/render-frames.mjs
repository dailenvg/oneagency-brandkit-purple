/**
 * Frame-exact rendering for the kit's HTML motion (the HTML5 ads and the logo animation): serves public/ over http,
 * seeks a page's own clock (window.oneAd.seek(t)) frame by frame in headless Chromium, and encodes with ffmpeg.
 * Shared by scripts/export-motion-ads.mjs and scripts/export-logo-animation.mjs.
 */
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { promisify } from 'node:util'

export const FPS = 30
export const MB = 1024 * 1024
export const FFMPEG = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', '/usr/bin/ffmpeg'].find(existsSync) ?? process.env.FFMPEG
const GIFSICLE = ['/opt/homebrew/bin/gifsicle', '/usr/local/bin/gifsicle', '/usr/bin/gifsicle'].find(existsSync)

const run = promisify(execFile)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp' }

/** Static server for a folder (public/), so pages load fonts, scripts and images over http as an ad server would. */
export function serve(root) {
  const server = createServer(async (req, res) => {
    const path = resolve(root, `.${decodeURIComponent(new URL(req.url, 'http://x').pathname)}`)
    if (!path.startsWith(root)) return res.writeHead(403).end()
    try {
      res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path))
    } catch {
      res.writeHead(404).end()
    }
  })
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)))
}

/** Opens a page at its export size and waits for its clock and assets. */
export async function openClock(browser, url, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' })
  await page.goto(url)
  await page.waitForFunction(() => window.oneAd)
  await page.evaluate(() => window.oneAd.ready)
  return page
}

/** One frame as PNG. `transparent` keeps the alpha channel (the page's ground must be transparent). */
export async function still(page, t, path, transparent = false) {
  await page.evaluate((s) => window.oneAd.seek(s), t)
  await page.screenshot({ path, omitBackground: transparent })
}

/** Every frame of [0, duration) into a temp folder as 0000.png…; returns the folder (remove it when done). */
export async function frames(page, duration, transparent = false) {
  const dir = await mkdtemp(join(tmpdir(), 'one-frames-'))
  const count = Math.round(duration * FPS)
  for (let i = 0; i < count; i++) await still(page, i / FPS, join(dir, `${String(i).padStart(4, '0')}.png`), transparent)
  return { dir, count }
}

const input = (dir) => ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%04d.png')]
const size = async (file) => (await stat(file)).size

/** H.264 MP4, CRF 18, web-ready. */
export async function encodeMp4(dir, file) {
  await run(FFMPEG, [...input(dir), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file])
  return size(file)
}

/** ProRes 4444 MOV with alpha: the editor-friendly transparent cut (Premiere, After Effects, Final Cut, CapCut). */
export async function encodeProres(dir, file) {
  await run(FFMPEG, [...input(dir), '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16', '-vendor', 'apl0', file])
  return size(file)
}

/** VP9 WebM with alpha: the web transparent cut (Chrome, Firefox, Edge). */
export async function encodeWebmAlpha(dir, file) {
  await run(FFMPEG, [...input(dir), '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '30', '-row-mt', '1', '-auto-alt-ref', '0', file])
  return size(file)
}

async function encodeGif(dir, file, { fps, colors, lossy, width }) {
  const scale = width ? `,scale=${width}:-1:flags=lanczos` : ''
  const filter = `fps=${fps}${scale},split[a][b];[a]palettegen=stats_mode=diff:max_colors=${colors}[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle`
  await run(FFMPEG, [...input(dir), '-filter_complex', filter, '-loop', '0', file])
  if (GIFSICLE) await run(GIFSICLE, ['-O3', ...(lossy ? [`--lossy=${lossy}`] : []), '--batch', file])
  return size(file)
}

/**
 * Tries richer settings first and steps down until the GIF fits its budget. `lossy` is gifsicle's lossy level (40 is
 * about 2.5x smaller with no visible banding on the gradients; 0 keeps it lossless). `width` scales it down.
 */
export async function gifWithinBudget(dir, file, { budget, lossy = 0, width, fps = 15 }) {
  const steps = [
    { fps, colors: 256 },
    { fps, colors: 128 },
    { fps: 10, colors: 128 },
    { fps: 10, colors: 64 },
  ]
  for (const step of steps) {
    const bytes = await encodeGif(dir, file, { ...step, lossy, width })
    if (bytes <= budget || step === steps.at(-1)) return { bytes, ...step, lossy }
  }
}

export const removeFrames = (dir) => rm(dir, { recursive: true, force: true })
