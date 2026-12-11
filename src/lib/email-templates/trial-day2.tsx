import * as React from 'react'
import { CeyoMessage } from './ceyo-message'
import type { TemplateEntry } from './registry'

export interface TrialEmailProps { name?: string; language?: string; trialEndsAt?: string; actionUrl?: string }

export function trialEndLabel(trialEndsAt: string | undefined, ar: boolean): string {
  const end = trialEndsAt ? new Date(trialEndsAt) : null
  if (!end || !Number.isFinite(end.getTime())) return ar ? 'قريبًا' : 'soon'
  return new Intl.DateTimeFormat(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' }).format(end)
}

/** Day-2 message for the 7-day free Plus trial: advertises the existing 50%
 * first-month offer ($10 instead of $20). No card was linked for the trial. */
export function TrialDay2Email({ name = '', language = 'en', trialEndsAt, actionUrl }: TrialEmailProps) {
  const ar = language.startsWith('ar')
  const ends = trialEndLabel(trialEndsAt, ar)
  return (
    <CeyoMessage
      name={name}
      eyebrow={ar ? 'تجربة Plus المجانية' : 'Free Plus trial'}
      title={ar ? 'انت في اليوم التاني من تجربة Plus' : "You're on day 2 of your free Plus trial"}
      message={ar
        ? `تجربتك بتخلص ${ends}. لو اشتركت قبلها هتاخد خصم ٥٠٪ على أول شهر — 10 دولار بدل 20. مفيش كارت مربوط بالتجربة، والدفع بس لو اخترت تشترك.`
        : `Your trial ends ${ends}. Subscribe before then and your first paid month is 50% off — $10 instead of $20. No card is linked to the trial; you only pay if you choose to subscribe.`}
      actionUrl={actionUrl}
      actionLabel={ar ? 'اشترك بخصم ٥٠٪' : 'Subscribe with 50% off'}
    />
  )
}

export const template = {
  component: TrialDay2Email,
  subject: (d: Record<string, any>) => (String(d?.language || '').startsWith('ar') ? 'اليوم التاني من تجربة Plus — خصم ٥٠٪ على أول شهر' : 'Day 2 of your free Plus trial — 50% off your first month'),
  displayName: 'Trial day 2',
  previewData: { name: 'Alex', language: 'en', trialEndsAt: '2026-12-18T00:00:00.000Z', actionUrl: 'https://web.ceyo.si/settings/plans' },
} satisfies TemplateEntry
