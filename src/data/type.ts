import { FONT_PAGES } from '../lib/kit'

export interface FontFile {
  label: string
  url: string
  /** Weight row in the download menu, e.g. "Regular 400": its WOFF2 and TTF sit side by side. */
  group: string
}

/** One job the face does. Geist sets both: display at 700, body at 400 to 700. */
export interface FaceRole {
  id: 'display' | 'body'
  /** Role heading inside the face card. */
  label: string
  /** Utility classes that set the role for the specimen. */
  className: string
  role: string
  cssVar: string
  /** Weights shown in the specimen (the ones the brand uses). */
  weights: number[]
  specimen: string
}

/** A brand face: one family, its roles, one licence and one set of files. */
export interface Face {
  family: string
  roles: FaceRole[]
  licence: string
  page: string
  files: FontFile[]
}

export const WEIGHT_NAMES: Record<number, string> = { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' }

const font = (name: string) => `/kit/fonts/one-agency_font_${name}`

const filesFor = (family: string, weights: number[]): FontFile[] =>
  weights.flatMap((w) => [
    { label: 'WOFF2', url: font(`${family}-${w}.woff2`), group: `${WEIGHT_NAMES[w]} ${w}` },
    { label: 'TTF', url: font(`${family}-${w}.ttf`), group: `${WEIGHT_NAMES[w]} ${w}` },
  ])

/** Geist is the single brand face: one card, its display and body roles, one licence and one file set. */
export const FACE: Face = {
  family: 'Geist',
  licence: font('geist_ofl.txt'),
  page: FONT_PAGES.geist,
  files: filesFor('geist', [400, 500, 600, 700]),
  roles: [
    {
      id: 'display',
      label: 'Display',
      className: 'display',
      role: 'Headlines, stat numerals and the accent word, in Bold 700. Tracked -0.03em, tightening to -0.04em as type grows from 36 to 60 px.',
      cssVar: '--font-display',
      weights: [700],
      specimen: 'Find and close the holes in your business',
    },
    {
      id: 'body',
      label: 'Body',
      className: 'font-sans',
      role: 'Everything that is not display: paragraphs, buttons, labels and captions, in Regular 400 to Semibold 600, with Bold 700 for emphasis.',
      cssVar: '--font-sans',
      weights: [400, 500, 600, 700],
      specimen: 'Find and close the holes in your business',
    },
  ],
}

export interface TypeStep {
  token: string
  /** Tailwind utility that applies it. */
  className: string
  value: string
  use: string
}

/** The kit's --step-* scale (mirrors the @theme block in src/index.css). Display steps are sized for Geist 700. */
export const TYPE_SCALE: TypeStep[] = [
  { token: '--step-4', className: 'text-step-4 display', value: 'clamp(2.25rem, 1.6rem + 2.7vw, 3.75rem)', use: 'Page and section headlines (Geist 700)' },
  { token: '--step-3', className: 'text-step-3 display', value: 'clamp(2.125rem, 1.7rem + 1.75vw, 3rem)', use: 'Large subheads (Geist 700)' },
  { token: '--step-num', className: 'text-step-num stat-num', value: 'clamp(2rem, 1.9rem + 0.45vw, 2.25rem)', use: 'Stat numerals (Geist 700)' },
  { token: '--step-2', className: 'text-step-2 display', value: 'clamp(1.5rem, 1.3rem + 0.9vw, 1.875rem)', use: 'Subheads and card titles (Geist 700)' },
  { token: '--step-1', className: 'text-step-1', value: 'clamp(1.125rem, 1.07rem + 0.22vw, 1.25rem)', use: 'Ledes' },
  { token: '--step-0', className: 'text-step-0', value: 'clamp(1.0625rem, 1.03rem + 0.14vw, 1.125rem)', use: 'Body' },
  { token: '--step--1', className: 'text-step--1', value: 'clamp(0.875rem, 0.85rem + 0.12vw, 0.9375rem)', use: 'Buttons, secondary text' },
  { token: '--step-small', className: 'text-step-small', value: '0.8125rem', use: 'Eyebrows, captions, legal' },
]
