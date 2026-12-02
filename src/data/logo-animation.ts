/**
 * The logo animation: the ONE Agency logo revealed by the one-motion.js `logoReveal` move (a comet traces ONE, the fill
 * sweeps in, AGENCY rises, a glint crosses the mark), for ad entrances and social. scripts/build-logo-animation.mjs
 * writes the HTML source and scripts/export-logo-animation.mjs renders the files below from it. Import-free on purpose.
 */

export type LogoAnimationGround = 'navy' | 'light' | 'transparent'
export type LogoAnimationLockup = 'horizontal' | 'stacked'
export type LogoAnimationExt = 'mp4' | 'gif' | 'png' | 'mov' | 'webm'

export interface LogoAnimation {
  ground: LogoAnimationGround
  lockup: LogoAnimationLockup
  width: number
  height: number
  /** What to render. MOV is ProRes 4444 and WebM is VP9, both with alpha, for the transparent cuts. */
  files: LogoAnimationExt[]
  use: string
}

/** Seconds: the 2.5 s reveal, then a 1.5 s hold on the finished logo. Whole frames at 30 fps. */
export const LOGO_ANIMATION_DURATION = 4

export const LOGO_ANIMATIONS: LogoAnimation[] = [
  { ground: 'navy', lockup: 'horizontal', width: 1920, height: 1080, files: ['mp4', 'gif', 'png'], use: 'Video intros and landscape posts' },
  { ground: 'navy', lockup: 'stacked', width: 1080, height: 1080, files: ['mp4', 'gif', 'png'], use: 'Feed posts and square ad openers' },
  { ground: 'navy', lockup: 'stacked', width: 1080, height: 1920, files: ['mp4', 'png'], use: 'Stories, Reels and TikTok' },
  { ground: 'light', lockup: 'horizontal', width: 1920, height: 1080, files: ['mp4', 'png'], use: 'Light video intros and decks' },
  { ground: 'light', lockup: 'stacked', width: 1080, height: 1080, files: ['mp4', 'gif', 'png'], use: 'Light feed posts' },
  { ground: 'transparent', lockup: 'horizontal', width: 1920, height: 1080, files: ['mov', 'webm'], use: 'Overlay on dark footage in an editor' },
  { ground: 'transparent', lockup: 'stacked', width: 1080, height: 1080, files: ['mov', 'webm'], use: 'Overlay on dark footage in an editor' },
]

export const LOGO_ANIMATION_GROUNDS: { id: LogoAnimationGround; label: string }[] = [
  { id: 'navy', label: 'On navy' },
  { id: 'light', label: 'On light' },
  { id: 'transparent', label: 'Transparent' },
]

export const logoAnimationSlug = (a: Pick<LogoAnimation, 'lockup' | 'ground'>) => `${a.lockup}-${a.ground}`

/** The self-contained HTML source; ?lockup=horizontal|stacked&ground=navy|light|transparent picks the cut. */
export const LOGO_ANIMATION_SOURCE = '/kit/logos/animation/source/index.html'

export const logoAnimationFile = (a: Pick<LogoAnimation, 'lockup' | 'ground' | 'width' | 'height'>, ext: LogoAnimationExt) =>
  `/kit/logos/animation/one-agency_logo-animation_${logoAnimationSlug(a)}_${a.width}x${a.height}.${ext}`
