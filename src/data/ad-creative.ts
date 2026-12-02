/**
 * Creative ads: three concepts (Local SEO, Web design, Testimonial), each in four sizes, designed in Magnific (frosted
 * glass art, live brand type) and imported by scripts/import-magnific-ads.py; this file is the copy they set. Every claim, figure and CTA
 * is verbatim from oneagency.com (content pull of 2026-11-17) or a trim of a verbatim line: words removed, none added,
 * recorded in `trimmedFrom`. The only lines not from the site are labelled additions: eyebrows naming the service, and
 * source notes. These three are the templates for new concepts: layout, type and glass art follow them. Client stats
 * keep their client, and their date where the site gives one. The hub shows the imported images.
 */

export type CreativeConceptId = 'local-seo' | 'web-design' | 'testimonial'

export type CreativeField = 'eyebrow' | 'headline' | 'sub' | 'small' | 'award'

export interface CreativeStat {
  value: string
  label: string
  /** Client attribution for this stat alone (when the stats in one ad come from different clients). */
  source?: string
  /** The verbatim line, when the label is a trim of it. */
  trimmedFrom?: string
}

export interface CreativeAdConcept {
  id: CreativeConceptId
  name: string
  /** The oneagency.com page the copy comes from. */
  sourceUrl: string
  eyebrow: string | null
  headline: string
  /** Word index in `headline` set as the accent word (Unbounded, solid accent colour). */
  accent: number
  /** The headline is a client quote: set in quote marks, with `attribution` under it. */
  quote: boolean
  attribution: string | null
  sub: string | null
  /** Checklist items (Mint glass check badges, or the labels of the icon tiles). */
  list: string[]
  stats: CreativeStat[]
  /** Client and date for the stats, as one source line. */
  source: string | null
  /** Award lines, top to bottom. */
  award: string[]
  cta: string
  /** Small line under the CTA (secondary, or a legal line). */
  small: string | null
  /** Verbatim lines this ad trims (words removed, none added), by field. */
  trimmedFrom: Partial<Record<CreativeField, string>>
}

export const CREATIVE_CONCEPTS: CreativeAdConcept[] = [
  {
    id: 'local-seo',
    name: 'Local SEO',
    sourceUrl: 'https://oneagency.com/orlando-seo-company/',
    eyebrow: 'Local SEO',
    headline: 'Revenue, not rankings',
    accent: 0,
    quote: false,
    attribution: null,
    sub: null,
    list: [],
    stats: [
      { value: '8 of 18', label: "tracked keywords in Google's map pack" },
      { value: '2.3x', label: 'homepage impressions' },
    ],
    source: 'Boccia, June 2026',
    award: [],
    cta: 'Get your complimentary SEO audit',
    small: null,
    trimmedFrom: { headline: 'The Orlando SEO company for brands that need revenue, not rankings' },
  },
  {
    id: 'web-design',
    name: 'Web design',
    sourceUrl: 'https://oneagency.com/orlando-web-design/',
    eyebrow: 'Web design',
    headline: 'Builds for conversion, not applause',
    accent: 2,
    quote: false,
    attribution: null,
    sub: 'A beautiful site that loads slowly and buries the phone number is an expensive brochure.',
    list: [],
    stats: [],
    source: null,
    award: [],
    cta: 'Get your complimentary site audit',
    small: null,
    trimmedFrom: { headline: 'An Orlando web design company that builds for conversion, not applause' },
  },
  {
    id: 'testimonial',
    name: 'Testimonial',
    sourceUrl: 'https://oneagency.com/',
    eyebrow: null,
    headline: 'This one page is better than every single one of our competitors.',
    accent: 4,
    quote: true,
    attribution: 'Leadership, Real estate brokerage',
    sub: null,
    list: [],
    stats: [],
    source: null,
    award: [],
    cta: 'Call (689) 205-9923',
    small: null,
    trimmedFrom: {},
  },
]

export type CreativeFormat = 'square' | 'portrait' | 'story' | 'landscape'

export interface CreativeAdSize {
  format: CreativeFormat
  label: string
  width: number
  height: number
}

export const CREATIVE_AD_SIZES: CreativeAdSize[] = [
  { format: 'square', label: 'Square', width: 1080, height: 1080 },
  { format: 'portrait', label: 'Portrait', width: 1080, height: 1350 },
  { format: 'story', label: 'Story', width: 1080, height: 1920 },
  { format: 'landscape', label: 'Landscape', width: 1200, height: 627 },
]

/** Story safe zone, px at 1080x1920: nothing but ground and texture in the top 220 and bottom 340. */
export const STORY_SAFE = { top: 220, bottom: 340 } as const

export type CreativeAdExt = 'png' | 'webp'

export const creativeAdFile = (concept: CreativeConceptId, size: Pick<CreativeAdSize, 'width' | 'height'>, ext: CreativeAdExt) =>
  `/kit/ads/creative/${concept}/one-agency_ad-${concept}_${size.width}x${size.height}.${ext}`

export const creativeConcept = (id: string) => CREATIVE_CONCEPTS.find((c) => c.id === id) ?? null

export const creativeSize = (format: string) => CREATIVE_AD_SIZES.find((s) => s.format === format) ?? null
