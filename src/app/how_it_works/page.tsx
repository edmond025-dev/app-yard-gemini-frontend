import React from 'react'
import Link from 'next/link'
import { StorefrontShell } from '@/components/storefront-shell'

const SUBMISSION_STEPS = [
  {
    step: '01',
    title: 'Create Draft or Submit App',
    description:
      'Developers add app metadata, platform details (Web, Android, or Windows), cover imagery, and preview thumbnails, then save a draft or submit for initial check.',
  },
  {
    step: '02',
    title: 'Scope Check & Review Fee',
    description:
      'Reviewers verify module count and app size. The first 2 small apps bypass payment directly into the review queue; larger apps settle their review invoice first.',
  },
  {
    step: '03',
    title: '6-Point QA Audit',
    description:
      'Every app is evaluated across syntax/stability, ease of use, storage/space, response speed, UX friendliness, and intended purpose.',
  },
  {
    step: '04',
    title: 'Revise, Approve, or Publish',
    description:
      'Apps needing fixes return to the developer with clear notes for resubmission. Approved apps move forward to publication on the AppYard storefront.',
  },
]

const QA_CRITERIA = [
  { name: 'Syntax & Stability', detail: 'Checks for runtime errors, crashes, and broken flows.' },
  { name: 'Ease of Use', detail: 'Evaluates onboarding clarity and everyday task flow.' },
  { name: 'Storage & Space', detail: 'Reviews footprint efficiency and asset/package size.' },
  { name: 'Response Speed', detail: 'Measures load responsiveness and UI snappiness.' },
  { name: 'UX Friendliness', detail: 'Inspects layout clarity, visual hierarchy, and feedback.' },
  { name: 'Intended Purpose', detail: 'Confirms the app delivers on its stated utility.' },
]

export default function HowItWorksPage() {
  return (
    <StorefrontShell>
      <section className="space-y-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="text-2xl font-bold tracking-tight">How AppYard Verification Works</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            AppYard pairs developer submissions with structured QA review so users can browse apps
            with confidence while developers get actionable feedback before and after approval.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link
              href="/"
              className="rounded-md bg-black px-4 py-2 font-medium text-white hover:bg-slate-800"
            >
              Browse Verified Apps
            </Link>
          
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SUBMISSION_STEPS.map((item) => (
            <div key={item.step} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                Step {item.step}
              </div>
              <h3 className="mt-1 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h3 className="text-lg font-semibold">The 6-Point QA Rubric</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Reviewers score each criterion from 1 to 5 during assessment:
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {QA_CRITERIA.map((criterion) => (
              <div key={criterion.name} className="rounded-lg border bg-slate-50/70 p-3.5">
                <div className="text-sm font-semibold">{criterion.name}</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {criterion.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </StorefrontShell>
  )
}