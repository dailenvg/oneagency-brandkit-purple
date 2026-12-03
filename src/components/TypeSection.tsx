import { FACE } from '../data/type'
import { KIT } from '../lib/kit'
import { Section } from './layout/Section'
import { SubHeading } from './layout/SubHeading'
import { AdTextStyles } from './type/AdTextStyles'
import { HighlightBand } from './type/HighlightBand'
import { FaceSpecimen } from './type/FaceSpecimen'
import { TypeScaleTable } from './type/TypeScaleTable'
import { Badge } from './ui/Badge'
import { Reveal } from './ui/Reveal'
import { SourceNote } from './ui/SourceNote'
import { ZipButton } from './ui/ZipButton'

/** Typography: the brand face and its two roles, the type scale, and the ad text styles. */
export function TypeSection() {
  return (
    <Section
      id="type"
      eyebrow="Typography"
      title="Geist from headline to caption"
      accent={[0]}
      lede="One face for headlines, numerals and body copy. It is free under the SIL Open Font License."
      actions={<ZipButton group="fonts" label="All fonts" />}
    >
      <div className="flex flex-col gap-section">
        <Reveal stagger>
          <FaceSpecimen face={FACE} />
        </Reveal>

        <div>
          <SubHeading title="Type scale">The kit&apos;s fluid steps. Values grow with the screen between the two widths shown.</SubHeading>
          <TypeScaleTable />
        </div>

        <div>
          <SubHeading title="Ad text styles" badge={<Badge>Proposed</Badge>}>
            Fixed px sizes for the two ad scales. Taller social formats (1080x1350, 1080x1920) use the 1080 sizes with more space between blocks.
          </SubHeading>
          <AdTextStyles />
        </div>

        <div>
          <SubHeading title="Highlight band" badge={<Badge>Derived</Badge>}>
            A solid band behind part of a title, from the reference ads. It replaces the accent word on that title: use one or the other.
          </SubHeading>
          <HighlightBand />
        </div>

        <SourceNote>
          Geist comes with the rebrand (concept 01 &ldquo;Nova&rdquo;, moodboard {KIT.board}). It replaces Lato and Metal, the old site&apos;s faces,
          which are retired.
        </SourceNote>
      </div>
    </Section>
  )
}
