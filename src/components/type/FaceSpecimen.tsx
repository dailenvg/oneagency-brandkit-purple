import { ArrowUpRight } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { WEIGHT_NAMES, type Face } from '../../data/type'
import { reveal } from '../../lib/motion'
import { DownloadMenu } from '../ui/DownloadMenu'

/**
 * The brand face in one card: its name, then a block per role (display, body) with the role's job, CSS variable and a
 * specimen per weight, then one set of licence links and one download menu (a row per weight). One family, so one
 * heading, one licence and one file set: nothing is repeated for screen readers or in the downloads.
 */
export function FaceSpecimen({ face }: { face: Face }) {
  return (
    <motion.article variants={reveal} className="flex flex-col gap-8 rounded-site border border-edge bg-surface p-6 sm:p-8">
      <h2 className="accent-word text-step-3 leading-display">{face.family}</h2>
      {face.roles.map((r) => (
        <div key={r.id} className="flex flex-col gap-4 border-t border-edge pt-6">
          <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-step-1 font-semibold text-text">{r.label}</h3>
            <code className="font-code text-step-small text-text-3">{r.cssVar}</code>
          </header>
          <p className="max-w-prose text-step--1 text-text-2">{r.role}</p>
          <ul className="flex flex-col gap-4">
            {r.weights.map((w) => (
              <li key={w} className="flex flex-col gap-1">
                <span className="text-step-small text-text-3">
                  {WEIGHT_NAMES[w]} {w}
                </span>
                <span className={`text-step-2 leading-tight text-balance ${r.className}`} style={{ fontWeight: w }}>
                  {r.specimen}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="flex items-center justify-between gap-4 border-t border-edge pt-4">
        <p className="flex flex-wrap gap-x-4 gap-y-2 text-step-small">
          <a href={face.page} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-touch items-center gap-1 font-semibold text-accent hover:text-text">
            {face.family} on Google Fonts <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
          <a href={face.licence} className="inline-flex min-h-touch items-center gap-1 font-semibold text-accent hover:text-text">
            SIL Open Font License 1.1 (TXT)
          </a>
        </p>
        <DownloadMenu title={`${face.family} font files`} files={face.files} />
      </div>
    </motion.article>
  )
}
