#!/usr/bin/env node
/**
 * Builds the download ZIPs and the asset list from whatever is in public/kit/ right now, so it can be re-run any time
 * (for example after the Magnific templates and imagery land):
 *   public/kit/zips/one-agency_kit_[group].zip   one per group with files (logos, colour, fonts, elements, glass,
 *                                                templates, ads, imagery, motion, copy)
 *   public/kit/zips/one-agency_kit_full.zip      everything, under one-agency_kit/
 *   src/data/assets.generated.json              every listed file with format, dimensions, size and preview
 *
 * A group is public/kit/[group] unless src/lib/kit.ts gives it `paths` (glass: illustrations, textures, references and
 * the ConversionIQ credit). Inside the ZIPs, paths drop the leading kit/.
 *
 * The full kit keeps one raster format per illustration: the WebP twin of an illustration PNG is left out of
 * one-agency_kit_full.zip (its README says so) to stay under GitHub's 100 MiB file limit. The glass ZIP has both.
 * For the same reason, the Möbius stills (elements/mobius/, rendered by scripts/build-mobius.mjs) and the creative ads
 * (ads/creative/, designed in Magnific and imported by scripts/import-magnific-ads.py) are on the site and in their group ZIPs (elements and
 * ads) but not in the full kit.
 *
 * The HTML5 ad source folders (motion/ads/) go into the ZIPs but are not listed one by one: each ad is listed as its
 * package, motion/exports/one-agency_motion-[concept]_[WxH].zip. The logo animation's HTML source
 * (logos/animation/source/) is zipped the same way and the site links to it; its renders are listed.
 *
 * Usage: node scripts/build-zips.mjs   (npm run kit:zips)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mediaInfo } from './lib/media-info.mjs'
import { zipFiles } from './lib/zip.mjs'
import { ASSET_GROUPS, FULL_KIT_URL, groupPaths, KIT, VERSION_NOTE, zipUrl } from '../src/lib/kit.ts'
import { BRAND_PHOTOS, photoCredit } from '../src/data/imagery-photos.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC = resolve(ROOT, 'public')
const ZIPS = resolve(PUBLIC, 'kit/zips')
const MANIFEST = resolve(ROOT, 'src/data/assets.generated.json')

const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i
const VIDEO = /\.(mp4|webm|mov)$/i
const UNLISTED = /^kit\/(motion\/ads|logos\/animation\/source)\//

const README = `ONE Agency brand kit
${VERSION_NOTE}

Digital only: RGB colour, px sizes, SVG/PNG/JPG/WebP, web fonts, MP4/GIF and HTML5.
File names follow one-agency_[asset]_[variant]_[size].[ext].

Folders
  logos/      horizontal (primary), stacked, wordmark and mark lockups (on light, on navy, navy, white), app tiles,
              favicons, social images; animation/: the logo animation (MP4, GIF, PNG end frames, transparent MOV
              ProRes 4444 and WebM for editors, and its HTML source)
  colour/     the brand colour tokens as CSS and JSON
  fonts/      Geist, the single brand face (display at 700, body at 400 to 600 with 700 for emphasis), TTF and WOFF2, with its licence
  elements/   signature devices, patterns and illustrations (on dark and on light), the Möbius loop stills
              (elements/mobius/, not in the full kit), laurel, CTA buttons, proof bar, award badge, icons
  illustrations/, textures/  glass illustrations (AI-generated in Magnific) and textures (made in code)
  references/ the reference ads: visual style references for new ads, in the kit palette
  vendor/ciq/ ConversionIQ's README for the Möbius loop, the source of its credit, and RECOLOUR.md (the Mint recolour)
  templates/  ad templates and sample ads (editable versions live in Magnific)
  ads/        the creative ads: three concepts in four sizes, PNG and WebP, designed in Magnific (not in the full kit)
  imagery/    photos/: the photo set, one per palette mood (credits below); the starter image
              library, AI-generated in Magnific (no real people or clients); stand-ins until real client work exists
  motion/     one-motion.js (the motion runtime), HTML5 ad sources, and exports (MP4, GIF, end frames, HTML5 ZIPs)
  copy/       the copy bank (Markdown and JSON)

Licences
  Geist is under the SIL Open Font License 1.1 (see fonts/one-agency_font_geist_ofl.txt).
  Logos and all other brand assets belong to ONE Agency, LLC. Use them only for ONE Agency work.
  The 2026 ARDY Award belongs to ConversionIQ.ai; say so wherever it appears.
  The Möbius loop is ConversionIQ's key visual, recoloured to Mint for ONE Agency (vendor/ciq/RECOLOUR.md): the
  stills in elements/mobius/ and the three ads in ads/ built on them. The recolour changes colour only. Never edit or
  redraw it, and credit it wherever it appears:
  "Möbius loop: ConversionIQ key visual, recoloured to Mint."

Sources
  Colour and logo: the rebrand moodboard (${KIT.board}, exported ${KIT.boardExported})
  Proof figures 10M+, $100M+, 7B+, 450K+: as published on oneagency.com, November 2026.

Photo credits (imagery/photos/)
${BRAND_PHOTOS.map((p) => {
  const credit = photoCredit(p.source)
  return `  ${p.url.split('/').pop()}: ${credit.label}, ${credit.url}`
}).join('\n')}
`

/** Every file under a folder (or the file itself), as paths relative to public/ with forward slashes. Dotfiles are skipped. */
function walk(path) {
  if (!existsSync(path)) return []
  if (!statSync(path).isDirectory()) return [relative(PUBLIC, path).split(sep).join('/')]
  return readdirSync(path, { withFileTypes: true }).flatMap((d) => (d.name.startsWith('.') ? [] : walk(resolve(path, d.name))))
}

/** Name inside a ZIP: the path under public/kit/, or under public/ for anything outside kit/. */
const zipName = (rel) => rel.replace(/^kit\//, '')

function previewFor(rel, files) {
  if (IMAGE.test(rel)) return `/${rel}`
  if (VIDEO.test(rel)) {
    const poster = rel.replace(VIDEO, '.png')
    return files.includes(poster) ? `/${poster}` : null
  }
  return null
}

function entry(rel, group, files) {
  const path = resolve(PUBLIC, rel)
  const buf = readFileSync(path)
  const name = rel.slice(rel.lastIndexOf('/') + 1)
  return {
    url: `/${rel}`,
    name,
    group,
    format: name.slice(name.lastIndexOf('.') + 1).toUpperCase(),
    bytes: buf.length,
    ...mediaInfo(path, buf),
    preview: previewFor(rel, files),
  }
}

/** An illustration WebP whose PNG twin is in the kit: the full ZIP carries the PNG only. */
const WEBP_TWIN = /^kit\/illustrations\/(.+)\.webp$/
const isWebpTwin = (rel, all) => WEBP_TWIN.test(rel) && all.has(rel.replace(/\.webp$/, '.png'))
/** The Möbius stills: in the elements ZIP, not in the full kit (size). */
const MOBIUS_STILL = /^kit\/elements\/mobius\//
/** The creative ads: in the ads ZIP, not in the full kit (size). */
const CREATIVE_ADS = /^kit\/ads\//
/** The 1080 px motion GIFs: in the motion ZIP, not in the full kit (size; their MP4s carry the same ads). */
const MOTION_GIF_1080 = /^kit\/motion\/exports\/[^/]+_1080x\d+\.gif$/
/** The logo animation's ProRes 4444 cuts: in the logos ZIP, not in the full kit (size; the WebMs carry the same alpha cuts). */
const LOGO_PRORES = /^kit\/logos\/animation\/[^/]+\.mov$/
const leftOutOfFull = (rel, all) => isWebpTwin(rel, all) || MOBIUS_STILL.test(rel) || CREATIVE_ADS.test(rel) || MOTION_GIF_1080.test(rel) || LOGO_PRORES.test(rel)

const FULL_NOTE = `
Full kit only
  Illustrations come as PNG only here, to keep this ZIP under 100 MiB. Their WebP versions are in
  one-agency_kit_glass.zip and on the site.
  The Möbius loop stills (elements/mobius/) are in one-agency_kit_elements.zip and on the site, not here.
  The creative ads (ads/creative/) are in one-agency_kit_ads.zip and on the site, not here.
  The six 1080 px motion GIFs are in one-agency_kit_motion.zip and on the site; the MP4s here carry the same ads.
  The logo animation's transparent ProRes 4444 MOVs are in one-agency_kit_logos.zip and on the site; the WebMs here
  carry the same transparent cuts.
`

const zipEntries = (rels, prefix = '', note = '') => [
  { name: `${prefix}README.txt`, data: Buffer.from(README + note) },
  ...rels.map((rel) => ({ name: `${prefix}${zipName(rel)}`, data: readFileSync(resolve(PUBLIC, rel)) })),
]

rmSync(ZIPS, { recursive: true, force: true })
mkdirSync(ZIPS, { recursive: true })

const groups = []
const listed = []
const everything = []
for (const g of ASSET_GROUPS) {
  const rels = groupPaths(g.id)
    .flatMap((p) => walk(resolve(PUBLIC, p)))
    .sort()
  everything.push(...rels)
  const shown = rels.filter((rel) => !UNLISTED.test(rel))
  listed.push(...shown.map((rel) => entry(rel, g.id, rels)))
  let zip = null
  if (rels.length) {
    const data = zipFiles(zipEntries(rels))
    writeFileSync(resolve(PUBLIC, zipUrl(g.id).slice(1)), data)
    zip = { url: zipUrl(g.id), bytes: data.length, files: rels.length }
  }
  groups.push({ id: g.id, label: g.label, count: shown.length, bytes: shown.reduce((n, rel) => n + statSync(resolve(PUBLIC, rel)).size, 0), zip })
}

const everyRel = new Set(everything)
const fullRels = everything.filter((rel) => !leftOutOfFull(rel, everyRel))
const full = zipFiles(zipEntries(fullRels, 'one-agency_kit/', FULL_NOTE))
writeFileSync(resolve(PUBLIC, FULL_KIT_URL.slice(1)), full)

const manifest = {
  generatedAt: new Date().toISOString(),
  version: VERSION_NOTE,
  groups,
  full: { url: FULL_KIT_URL, bytes: full.length, files: fullRels.length },
  files: listed,
}
writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)

const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MB`
for (const g of groups) console.log(`${g.id.padEnd(10)} ${String(g.count).padStart(4)} listed  ${g.zip ? `${mb(g.zip.bytes).padStart(8)} ZIP (${g.zip.files} files)` : '  (empty, no ZIP)'}`)
console.log(`full kit   ${mb(full.length)} (${fullRels.length} files; ${everything.length - fullRels.length} left out: illustration WebP twins, Möbius stills, creative ads, 1080 px motion GIFs, logo animation MOVs) · ${listed.length} files listed in src/data/assets.generated.json`)
