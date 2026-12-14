/**
 * Single source of truth for feature maturity, used by the UI and by docs/feature-status.md.
 * Keep the statuses honest: IMPLEMENTED means the code path exists and is reachable, VERIFIED means
 * it was exercised successfully in this environment.
 */
export type FeatureState =
  | 'NOT STARTED'
  | 'PLANNED'
  | 'IN PROGRESS'
  | 'IMPLEMENTED'
  | 'TESTING'
  | 'VERIFIED'
  | 'BLOCKED'
  | 'NOT SUPPORTED'

export const FEATURE_STATE_TONE: Record<FeatureState, 'neutral' | 'primary' | 'success' | 'warning' | 'error' | 'info'> = {
  'NOT STARTED': 'neutral',
  PLANNED: 'info',
  'IN PROGRESS': 'warning',
  IMPLEMENTED: 'primary',
  TESTING: 'warning',
  VERIFIED: 'success',
  BLOCKED: 'error',
  'NOT SUPPORTED': 'neutral',
}
