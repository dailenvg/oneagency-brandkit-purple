/**
 * The reference ads: the visual style references for new ads, all in the kit palette. (The nine old-palette ads the glass
 * style was first codified from are retired; they stay in git history and the ../Ads folder.) scripts/copy-references.mjs
 * copies the source PNGs into public/kit/references/ and writes a WebP preview for each, so this file stays import-free.
 */

export interface GlassReference {
  /** File name in the source folder (/Users/.../One Agency/Ads). */
  source: string
  slug: string
  /** Width and height of the square source PNG, px. */
  size: number
  title: string
  alt: string
  /** What this ad shows of the style. */
  shows: string
}

export const GLASS_REFERENCES: GlassReference[] = [
  {
    source: 'ONE-11-Vacation-Ownership.png',
    slug: 'vacation-ownership-glass-resort',
    size: 1080,
    title: 'Vacation ownership: glass resort',
    alt: 'Ad: "Tours, owners, reviews and revenue." with a frosted glass resort building, palm and pool on a pale lavender ground, two stats (Over 80k leads delivered, 22+% website to lead conversion), the 2026 ARDY Best AI Product award and a Violet pill CTA.',
    shows: 'Kit palette on light: frosted glass architecture with a Mint rim light and a soft Violet ground glow; stat stack and award block split by hairlines.',
  },
  {
    source: 'ONE-01-Growth-Audit-Offer.png',
    slug: 'growth-audit-glass-disc',
    size: 1080,
    title: 'Growth audit: glass disc',
    alt: 'Ad on navy: "Find and close the holes in your business" with a Mint glass disc lifting out of a frosted slab with a round hole, and a Mint pill CTA, "Start My 5-Minute Audit".',
    shows: 'Kit palette on navy: one oversized glass object cropped by the frame, the Mint disc echoing the Mint accent word.',
  },
  {
    source: 'ONE-13-Growth-Audit-Glass-Grid.png',
    slug: 'growth-audit-glass-grid',
    size: 1080,
    title: 'Growth audit: glass grid',
    alt: 'Ad on navy to violet: "Find and close the holes in your business" split across a hairline grid with sparkle points, frosted glass panels carrying the copy over a glass ring and a Mint glass tile, and a frosted pill CTA.',
    shows: 'Kit palette on navy: a hairline grid with sparkle points at the crossings; frosted panels hold the copy over the glass art.',
  },
]

export const referenceFile = ({ slug, size }: Pick<GlassReference, 'slug' | 'size'>) => `/kit/references/one-agency_reference-ad_${slug}_${size}x${size}.png`

/** Display preview (not part of the downloads). */
export const REFERENCE_PREVIEW_SIZE = 640

export const referencePreview = (slug: string) => `/previews/references/one-agency_reference-ad_${slug}_${REFERENCE_PREVIEW_SIZE}x${REFERENCE_PREVIEW_SIZE}.webp`
