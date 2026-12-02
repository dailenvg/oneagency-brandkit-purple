import { CheckCircle, MinusCircle } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { GLASS_DO, GLASS_DONT, USE_FLAT, USE_GLASS } from '../data/glass-rules'
import { reveal } from '../lib/motion'
import { ComponentGallery } from './glass/ComponentGallery'
import { DepthStack } from './glass/DepthStack'
import { GlassAnatomy } from './glass/GlassAnatomy'
import { GlassLibrary } from './glass/GlassLibrary'
import { GlassScene } from './glass/GlassScene'
import { GlassStudio } from './glass/studio/GlassStudio'
import { DirectionList } from './imagery/DirectionList'
import { Section } from './layout/Section'
import { SubHeading } from './layout/SubHeading'
import { Badge } from './ui/Badge'
import { Reveal } from './ui/Reveal'
import { SourceNote } from './ui/SourceNote'
import { ZipButton } from './ui/ZipButton'

function UsageList({ title, items, glass }: { title: string; items: string[]; glass: boolean }) {
  const Icon = glass ? CheckCircle : MinusCircle
  return (
    <motion.div variants={reveal} className="rounded-site border border-edge bg-surface p-6">
      <h3 className="mb-4 text-step-1 font-semibold text-text">{title}</h3>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-step-0 text-text-2">
            <Icon className={`mt-1 size-5 shrink-0 ${glass ? 'text-accent' : 'text-text-3'}`} aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </motion.div>
  )
}

/** Glass and texture: the reference ads' style as components, anatomy, depth and usage rules and Magnific files. */
export function GlassSection() {
  return (
    <Section
      id="glass"
      eyebrow="Glass & texture"
      title="Frosted glass with a Mint rim light"
      highlight={[4, 6]}
      lede="Frosted glass in the brand materials: the ONE mark, the ad icons or any shape, set over a brand ground and edged with a Mint rim light. Turn it, tune it and export a PNG. Below it, the same frosted material on the kit's cards, tiles and badges."
      actions={<ZipButton group="glass" label="All glass & texture" />}
    >
      <div className="flex flex-col gap-section">
        <Reveal>
          <GlassStudio />
        </Reveal>

        <div>
          <SubHeading title="Glass in layouts">
            The studio&apos;s frosted material on the kit components: a browser in a depth stack, a Mint halftone arc and the checklist.
          </SubHeading>
          <Reveal>
            <GlassScene />
          </Reveal>
        </div>

        <div>
          <SubHeading title="Components" badge={<Badge>Proposed</Badge>}>
            Components built to these rules from the theme tokens, so they work on dark and light. Copy a component&apos;s code to use it.
          </SubHeading>
          <ComponentGallery />
        </div>

        <div>
          <SubHeading title="Anatomy of a glass card">Five parts, numbered on the card. Values are for a 1080 px ad; the hub uses the same tokens.</SubHeading>
          <GlassAnatomy />
        </div>

        <div>
          <SubHeading title="Depth stack">How the reference ads layer cards: a few steps back, each one smaller, dimmer and softer.</SubHeading>
          <DepthStack />
        </div>

        <div>
          <SubHeading title="Glass or flat" />
          <Reveal stagger className="grid gap-4 md:grid-cols-2">
            <UsageList title="Use glass for" items={USE_GLASS} glass />
            <UsageList title="Keep it flat for" items={USE_FLAT} glass={false} />
          </Reveal>
        </div>

        <div>
          <SubHeading title="Do and don't" />
          <Reveal className="grid gap-4 md:grid-cols-2">
            <DirectionList kind="do" items={GLASS_DO} />
            <DirectionList kind="dont" items={GLASS_DONT} />
          </Reveal>
        </div>

        <div>
          <SubHeading title="Illustrations and textures">
            The illustrations are AI-generated in Magnific to this style, each on dark, on light and transparent. The textures are made in code, not generated.
          </SubHeading>
          <GlassLibrary />
        </div>

        <SourceNote>
          First codified from nine ONE Agency ads in the old palette (November 2026) and repainted in the new one; the reference ads in the Ads view are three ads already in the kit palette. The rim light and dots use Mint (--mint, #00FAB3) on navy and
          Ultra Violet on light. No glow, halo or backlight. The violet ground runs from the derived --violet-800 into --void; both are labelled derived.
        </SourceNote>
      </div>
    </Section>
  )
}
