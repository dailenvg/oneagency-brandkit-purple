import { DashboardCard } from './DashboardCard'

/** Geist in each of its jobs: display (700), numbers (700) and words. */
export function TypeSampleCard({ className }: { className?: string }) {
  return (
    <DashboardCard title="Type" view="type" linkLabel="Type rules" className={className}>
      <dl className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4 border-b border-edge pb-3">
          <dt className="order-last text-step-small text-text-3">Display, Geist 700</dt>
          <dd className="display text-step-3 leading-none">Aa</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-b border-edge pb-3">
          <dt className="order-last text-step-small text-text-3">Numbers, Geist 700</dt>
          <dd className="stat-num text-step-3 leading-none">10M+</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="order-last text-step-small text-text-3">Words, Geist</dt>
          <dd className="text-step-2 leading-none font-semibold">
            Aa Geist
          </dd>
        </div>
      </dl>
    </DashboardCard>
  )
}
