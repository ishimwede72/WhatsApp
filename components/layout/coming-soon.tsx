import type { ReactNode } from 'react'
import { Page, Panel, Note } from './page'
import type { FeatureState } from '@/lib/features'

/**
 * Honest placeholder for a surface that is part of the route manifest but whose backend is not
 * finished. It states the real state instead of showing fake data or a fake success path.
 */
export function ComingSoon({
  title,
  description,
  state,
  back,
  plan,
  children,
}: {
  title: string
  description?: string
  state: FeatureState
  back?: { href: string; label?: string }
  plan: string[]
  children?: ReactNode
}) {
  return (
    <Page title={title} description={description} back={back}>
      <div className="space-y-4">
        <Panel title="Status">
          <p className="text-[13px] text-[var(--text-secondary)]">
            This screen is wired into the app shell and routing, but its data layer is not finished. Current state:
          </p>
          <p className="mt-2 inline-flex rounded-full bg-[var(--warning)]/12 px-2.5 py-1 text-[12px] font-semibold text-[var(--warning)]">
            {state}
          </p>
        </Panel>
        <Panel title="What still has to happen">
          <ul className="list-disc space-y-1.5 pl-5 text-[13px] text-[var(--text-secondary)]">
            {plan.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Panel>
        {children}
        <Note>
          Nothing on this page pretends to work. When the backend lands, this placeholder is replaced with the real
          screen and the feature tracker in <code>docs/feature-status.md</code> is updated in the same change.
        </Note>
      </div>
    </Page>
  )
}
