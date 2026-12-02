import { CREATIVE_CONCEPTS, creativeSize } from '../../data/ad-creative'
import { AdImage } from '../ads/creative/AdImage'
import { DashboardCard } from './DashboardCard'

/** The creative ad templates (Local SEO, Web design, Testimonial) as square thumbnails captioned with their concept. */
export function LatestAdsCard({ className }: { className?: string }) {
  const square = creativeSize('square')!
  return (
    <DashboardCard title="Ad templates" view="ads" linkLabel="All ads" className={className}>
      <ul className="grid grid-cols-3 gap-3">
        {CREATIVE_CONCEPTS.map((concept) => (
          <li key={concept.id} className="flex flex-col gap-2">
            <AdImage concept={concept} size={square} className="rounded-site-sm border border-edge" />
            <span className="truncate text-step-small text-text-2">{concept.name}</span>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
