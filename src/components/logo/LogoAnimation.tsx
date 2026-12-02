import { ArrowClockwise, ArrowUpRight, WarningCircle } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import {
  LOGO_ANIMATION_DURATION,
  LOGO_ANIMATION_GROUNDS,
  LOGO_ANIMATION_SOURCE,
  LOGO_ANIMATIONS,
  logoAnimationFile,
  type LogoAnimation as Cut,
  type LogoAnimationGround,
  type LogoAnimationLockup,
} from '../../data/logo-animation'
import { LOGOS } from '../../data/logos'
import { easeOutCubic, logoReveal, player, prepareLogo, seg, type Player } from '../../kit/motion/vanilla'
import { assetFor } from '../../lib/assets'
import { useOnScreen } from '../../lib/hooks'
import { fade, reveal, sequence, stagger, swap, viewport } from '../../lib/motion'
import { Button } from '../ui/Button'
import { buttonClass } from '../ui/button-styles'
import { DownloadMenu } from '../ui/DownloadMenu'
import { FilterTabs } from '../ui/FilterTabs'

const LOCKUPS: { id: LogoAnimationLockup; label: string }[] = [
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'stacked', label: 'Stacked' },
]

const EXT_LABEL: Record<string, string> = { mp4: 'MP4', gif: 'GIF', png: 'PNG end frame', mov: 'MOV ProRes 4444 (alpha)', webm: 'WebM VP9 (alpha)' }

/** The stage ground per cut: navy, the light radial (white to Lavender), or a dark checkerboard for the alpha cut. */
const GROUND_STYLE: Record<LogoAnimationGround, React.CSSProperties> = {
  navy: { background: 'var(--navy)' },
  light: { background: 'radial-gradient(70% 70% at 50% 45%, var(--paper) 0%, var(--lavender) 100%)' },
  transparent: { background: 'repeating-conic-gradient(color-mix(in srgb, var(--navy) 55%, var(--void)) 0% 25%, var(--void) 0% 50%) 0 0 / 20px 20px' },
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/**
 * The logo animation, live: the kit's own SVG revealed by the same one-motion.js move the ads and exports use (comet
 * trace, fill sweep, AGENCY rise, glint). Plays once when it scrolls into view and holds; Replay runs it again. Under
 * reduced motion it shows the finished logo.
 */
function Stage({ ground, lockup }: { ground: LogoAnimationGround; lockup: LogoAnimationLockup }) {
  const frame = useRef<HTMLDivElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  const bloom = useRef<HTMLDivElement>(null)
  const clock = useRef<Player | null>(null)
  const played = useRef(false)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const onScreen = useOnScreen(frame)
  const variant = ground === 'light' ? 'on-light' : 'on-navy'
  const src = LOGOS.find((l) => l.lockup === lockup && l.variant === variant)?.svg.url

  useEffect(() => {
    if (!src) return
    const request = new AbortController()
    played.current = false
    fetch(src, { signal: request.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(r.statusText))))
      .then((text) => {
        const host = holder.current
        if (request.signal.aborted || !host) return
        // The kit's own logo file, parsed as SVG and adopted (never injected as HTML).
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
        const svg = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement
        svg.querySelector('title')?.remove()
        svg.removeAttribute('width')
        svg.removeAttribute('height')
        svg.setAttribute('aria-hidden', 'true')
        svg.style.cssText = 'display:block;width:100%;height:auto;overflow:visible'
        host.replaceChildren(svg)
        const colours =
          ground === 'light'
            ? { from: cssVar('--violet'), to: cssVar('--mint'), comet: cssVar('--violet'), glint: cssVar('--paper') }
            : { from: cssVar('--mint'), to: cssVar('--violet-light'), comet: cssVar('--mint'), glint: cssVar('--paper') }
        const parts = prepareLogo(svg, colours)
        clock.current = player(
          (t) => {
            logoReveal(parts, t, 0)
            const b = easeOutCubic(seg(t, 0.9, 2.2))
            if (bloom.current) {
              bloom.current.style.opacity = (0.9 * b).toFixed(3)
              bloom.current.style.transform = `scale(${(0.7 + 0.3 * b).toFixed(4)})`
            }
          },
          { duration: LOGO_ANIMATION_DURATION, autoplay: false },
        )
        setState('ready')
      })
      .catch(() => !request.signal.aborted && setState('error'))
    return () => {
      request.abort()
      clock.current?.pause()
      clock.current = null
    }
  }, [src, ground, attempt])

  useEffect(() => {
    if (state !== 'ready' || !onScreen || played.current) return
    played.current = true
    clock.current?.play()
  }, [state, onScreen])

  const retry = () => {
    setState('loading')
    setAttempt((n) => n + 1)
  }
  const shown = src ? state : 'error'

  const replay = () => {
    clock.current?.seek(0)
    clock.current?.play()
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={frame}
        data-theme={ground === 'light' ? 'light' : 'dark'}
        className="relative grid aspect-video place-items-center overflow-hidden rounded-site border border-edge"
        style={GROUND_STYLE[ground]}
      >
        {ground !== 'transparent' && (
          <div
            ref={bloom}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{
              background:
                ground === 'light'
                  ? 'radial-gradient(circle, color-mix(in srgb, var(--mint) 30%, transparent) 0%, transparent 65%)'
                  : 'radial-gradient(circle, color-mix(in srgb, var(--violet) 55%, transparent) 0%, color-mix(in srgb, var(--violet) 18%, transparent) 40%, transparent 70%)',
            }}
          />
        )}
        <div ref={holder} role="img" aria-label="ONE Agency logo animation" className={`relative ${lockup === 'horizontal' ? 'w-[62%]' : 'w-[34%]'}`} />
        <AnimatePresence>
          {shown === 'loading' && (
            <motion.div key="loading" variants={fade} initial="hidden" animate="show" exit="exit" aria-hidden className="absolute inset-0 grid place-items-center">
              <div className={`h-[12%] animate-pulse rounded-full bg-white/10 motion-reduce:animate-none ${lockup === 'horizontal' ? 'w-[62%]' : 'w-[34%]'}`} />
            </motion.div>
          )}
          {shown === 'error' && (
            <motion.div key="error" variants={fade} initial="hidden" animate="show" exit="exit" role="alert" className="absolute inset-0 grid place-items-center p-6 text-center">
              <div className="flex flex-col items-center gap-3 text-step-small text-text-2">
                <WarningCircle className="size-6" aria-hidden />
                The logo file did not load.
                <Button variant="quiet" size="sm" onClick={retry}>
                  Try again
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" onClick={replay} disabled={state !== 'ready'} aria-label="Replay the logo animation">
          <ArrowClockwise aria-hidden />
          Replay
        </Button>
        <a
          href={`${LOGO_ANIMATION_SOURCE}?lockup=${lockup}&ground=${ground}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open the HTML source of this cut (opens in a new tab)"
          className={buttonClass('link', 'sm')}
        >
          Open HTML source <ArrowUpRight aria-hidden />
        </a>
        <p className="text-step-small text-text-3 sm:ml-auto">2.5 s reveal, then holds · plays once</p>
      </div>
    </div>
  )
}

function CutCard({ cut }: { cut: Cut }) {
  const files = cut.files.map((ext) => ({ ext, asset: assetFor(logoAnimationFile(cut, ext)) })).filter((f) => f.asset)
  const lockup = LOCKUPS.find((l) => l.id === cut.lockup)!.label
  return (
    <motion.li variants={reveal} className="flex items-start justify-between gap-3 rounded-site border border-edge bg-surface p-5">
      <div>
        <h3 className="font-semibold text-text">
          {lockup} <span className="tabular-nums font-normal text-text-2">{cut.width}×{cut.height}</span>
        </h3>
        <p className="mt-1 text-step-small text-text-3">{cut.use}</p>
      </div>
      {files.length ? (
        <DownloadMenu
          title={`Logo animation, ${lockup}, ${LOGO_ANIMATION_GROUNDS.find((g) => g.id === cut.ground)!.label.toLowerCase()}, ${cut.width}×${cut.height}`}
          files={files.map(({ ext, asset }) => ({ url: asset!.url, label: EXT_LABEL[ext] }))}
        />
      ) : (
        <p className="text-step-small text-text-3">Export pending</p>
      )}
    </motion.li>
  )
}

/** Logo animation: the live stage, then every exported cut for the chosen ground. */
export function LogoAnimation() {
  const [ground, setGround] = useState<LogoAnimationGround>('navy')
  const [lockup, setLockup] = useState<LogoAnimationLockup>('horizontal')
  const cuts = LOGO_ANIMATIONS.filter((a) => a.ground === ground)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterTabs label="Logo animation ground" layoutId="logo-animation-ground" options={LOGO_ANIMATION_GROUNDS} value={ground} onChange={setGround} controls="logo-animation" />
        <FilterTabs label="Logo animation lockup" layoutId="logo-animation-lockup" options={LOCKUPS} value={lockup} onChange={setLockup} controls="logo-animation" />
      </div>
      <div id="logo-animation" role="tabpanel" aria-label="Logo animation preview" className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Stage key={`${ground}-${lockup}`} ground={ground} lockup={lockup} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={ground} variants={swap} initial="hidden" animate="show" exit="exit">
            <motion.ul className="flex flex-col gap-3" variants={sequence(stagger.children)} initial="hidden" whileInView="show" viewport={viewport}>
              {cuts.map((cut) => (
                <CutCard key={`${cut.lockup}-${cut.width}x${cut.height}`} cut={cut} />
              ))}
            </motion.ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
