'use client'

import React, { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

const MEDIA_ENDPOINT = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api'}/media`
const ITEMS_PER_PAGE = 10

interface QueueApp {
  id: number
  title: string
  shortDesc: string
  platform: string
  accessTarget: string
  appSizeMb: number
  moduleCount: number
  mainImage: string
  thumbnails: Array<{ url: string; type: string }>
  status:
    | 'submitted'
    | 'pending_payment'
    | 'queued_for_review'
    | 'under_review'
    | 'changes_requested'
    | 'resubmitted'
    | 'approved'
    | 'rejected'
    | 'published'
}

const WORKFLOW_FILTERS = [
  'all',
  'submitted',
  'pending_payment',
  'queued_for_review',
  'under_review',
  'resubmitted',
  'changes_requested',
  'approved',
  'rejected',
  'published',
]

export default function ReviewerDashboardPage() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [queue, setQueue] = useState<QueueApp[]>([])
  const [page, setPage] = useState(1)
  const [selectedApp, setSelectedApp] = useState<QueueApp | null>(null)
  const [activePreview, setActivePreview] = useState<string>('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Step 5-8: Assessment & Billing
  const [reconModules, setReconModules] = useState('3')
  const [reconSize, setReconSize] = useState('20')
  const [reconNotes, setReconNotes] = useState('')

  // Step 9-16: 6-Point QA + Outcome
  const [syntaxScore, setSyntaxScore] = useState('5')
  const [easeScore, setEaseScore] = useState('4')
  const [spaceScore, setSpaceScore] = useState('4')
  const [speedScore, setSpeedScore] = useState('4')
  const [uxScore, setUxScore] = useState('4')
  const [purposeScore, setPurposeScore] = useState('5')
  const [outcome, setOutcome] = useState<'changes_requested' | 'approved' | 'rejected'>('approved')
  const [summaryComment, setSummaryComment] = useState('')

  function selectQueueItem(item: QueueApp) {
    setSelectedApp(item)
    setActivePreview(item.mainImage)
    setReconModules(String(item.moduleCount))
    setReconSize(String(item.appSizeMb))
  }

  async function loadQueue(targetPage = page) {
    try {
      setError(null)
      const query = statusFilter === 'all' ? '' : `?status=${statusFilter}`
      const items = await apiFetch<QueueApp[]>(`/reviewer/queue${query}`)
      setQueue(items)

      const maxPage = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE))
      const safePage = Math.min(targetPage, maxPage)
      setPage(safePage)

      if (items.length > 0) {
        const pageSlice = items.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)
        const updated = selectedApp
          ? items.find((i) => i.id === selectedApp.id) || pageSlice[0] || items[0]
          : pageSlice[0] || items[0]
        selectQueueItem(updated)
      } else {
        setSelectedApp(null)
      }
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    setPage(1)
    loadQueue(1)
  }, [statusFilter])

  function goToPage(nextPage: number) {
    const totalPages = Math.max(1, Math.ceil(queue.length / ITEMS_PER_PAGE))
    const safePage = Math.min(Math.max(1, nextPage), totalPages)
    setPage(safePage)
    const slice = queue.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE)
    if (slice.length > 0 && (!selectedApp || !slice.some((item) => item.id === selectedApp.id))) {
      selectQueueItem(slice[0])
    }
  }

  async function handleAssessPayment(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedApp) return
    setError(null)
    setMessage(null)
    try {
      const res = await apiFetch<{ message: string }>(`/reviewer/apps/${selectedApp.id}/assess`, {
        method: 'POST',
        body: JSON.stringify({
          moduleCount: Number(reconModules),
          appSizeMb: Number(reconSize),
          reconNotes,
        }),
      })
      setMessage(res.message)
      await loadQueue(page)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handleStartReview() {
    if (!selectedApp) return
    setError(null)
    setMessage(null)
    try {
      await apiFetch(`/reviewer/apps/${selectedApp.id}/start-review`, {
        method: 'POST',
      })
      setMessage('Application moved to "Under review".')
      await loadQueue(page)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handleSubmitDecision(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedApp) return
    setError(null)
    setMessage(null)
    try {
      await apiFetch(`/reviewer/apps/${selectedApp.id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          syntaxScore: Number(syntaxScore),
          easeScore: Number(easeScore),
          spaceScore: Number(spaceScore),
          speedScore: Number(speedScore),
          uxScore: Number(uxScore),
          purposeScore: Number(purposeScore),
          outcome,
          summaryComment,
        }),
      })
      setMessage(`Assessment completed: marked as "${outcome.replaceAll('_', ' ')}".`)
      setSummaryComment('')
      await loadQueue(page)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const totalPages = Math.max(1, Math.ceil(queue.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginatedQueue = queue.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="flex items-center justify-between gap-4 border-b bg-white py-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reviewer Assessment Workbench</h1>
          <p className="text-sm text-muted-foreground">
            Assess submitted apps, inspect inline demo screenshots, request changes, or approve for publication.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <LogoutButton />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm"
          >
            {WORKFLOW_FILTERS.map((st) => (
              <option key={st} value={st}>
                Stage: {st.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {message && (
        <div className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Queue */}
        <div className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm lg:col-span-1">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Applications ({queue.length})</h2>
              {queue.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(currentPage * ITEMS_PER_PAGE, queue.length)}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {paginatedQueue.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => selectQueueItem(item)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedApp?.id === item.id
                      ? 'border-slate-900 bg-slate-50'
                      : 'hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium">{item.title}</span>
                    <span className="whitespace-nowrap rounded bg-slate-200 px-2 py-0.5 text-[11px]">
                      {item.status.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs uppercase text-muted-foreground">{item.platform}</p>
                </button>
              ))}
              {paginatedQueue.length === 0 && (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No applications match this filter.
                </p>
              )}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-xs">
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Prev
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    type="button"
                    key={pageNum}
                    onClick={() => goToPage(pageNum)}
                    className={`rounded border px-2 py-1 font-medium ${
                      pageNum === currentPage
                        ? 'border-black bg-black text-white'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Right Inspection & Workflow Actions */}
        <div className="space-y-6 lg:col-span-2">
          {!selectedApp ? (
            <div className="rounded-xl border p-8 text-center text-muted-foreground">
              Select an application from the list to inspect.
            </div>
          ) : (
            <>
              {/* Inline Demo Viewer (Play Store style, no image download needed) */}
              <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">{selectedApp.title}</h2>
                    <p className="text-xs text-muted-foreground">{selectedApp.shortDesc}</p>
                    <p className="mt-1 text-xs">
                      Access Target:{' '}
                      <span className="font-mono">{selectedApp.accessTarget || 'N/A'}</span>
                    </p>
                  </div>
                  <span className="rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
                    {selectedApp.status.replaceAll('_', ' ')}
                  </span>
                </div>

                {selectedApp.mainImage && (
                  <div className="space-y-2">
                    <img
                      src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(
                        activePreview || selectedApp.mainImage
                      )}`}
                      alt="Demo preview"
                      className="h-64 w-full rounded-lg border bg-slate-950 object-contain"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setActivePreview(selectedApp.mainImage)}
                        className="rounded border p-1 hover:border-slate-900"
                      >
                        <img
                          src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(selectedApp.mainImage)}`}
                          alt="Cover"
                          className="h-12 w-20 object-cover"
                        />
                      </button>
                      {selectedApp.thumbnails?.map((t, i) => (
                        <button
                          key={t.url + i}
                          type="button"
                          onClick={() => setActivePreview(t.url)}
                          className="rounded border p-1 hover:border-slate-900"
                        >
                          <img
                            src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(t.url)}`}
                            alt={t.type}
                            className="h-12 w-20 object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 7-10: Claim Queued/Resubmitted App -> Under Review */}
                {['queued_for_review', 'resubmitted'].includes(selectedApp.status) && (
                  <div className="border-t pt-2">
                    <button
                      type="button"
                      onClick={handleStartReview}
                      className="rounded-md bg-purple-700 px-4 py-2 text-xs font-medium text-white hover:bg-purple-800"
                    >
                      Start Assessment (Move to Under Review)
                    </button>
                  </div>
                )}
              </div>

              {/* Step 3-8: Initial Assessment & Payment Gate */}
              {['submitted', 'resubmitted'].includes(selectedApp.status) && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                  <h3 className="text-base font-semibold">Step 1: Scope & Payment Check</h3>
                  <p className="text-xs text-muted-foreground">
                    First 2 small apps bypass payment directly into Queued for Review; larger apps move to Pending Payment.
                  </p>
                  <form
                    onSubmit={handleAssessPayment}
                    className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3"
                  >
                    <div>
                      <label className="block text-xs font-medium">Verified Modules</label>
                      <input
                        type="number"
                        min="1"
                        value={reconModules}
                        onChange={(e) => setReconModules(e.target.value)}
                        className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium">Verified Size (MB)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={reconSize}
                        onChange={(e) => setReconSize(e.target.value)}
                        className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium">Scope Notes</label>
                      <input
                        value={reconNotes}
                        onChange={(e) => setReconNotes(e.target.value)}
                        className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="submit"
                        className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
                      >
                        Confirm Scope (Route to Pending Payment or Queued for Review)
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Step 9-16: 6-Point QA Assessment & Decision */}
              <div className="rounded-xl border bg-card p-5 shadow-sm">
                <h3 className="text-base font-semibold">Step 2: 6-Point Assessment & Decision</h3>
                <form
                  onSubmit={handleSubmitDecision}
                  className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3"
                >
                  {[
                    ['Syntax / Stability', syntaxScore, setSyntaxScore],
                    ['Ease of Use', easeScore, setEaseScore],
                    ['Storage / Space', spaceScore, setSpaceScore],
                    ['Response Speed', speedScore, setSpeedScore],
                    ['UX Friendliness', uxScore, setUxScore],
                    ['Intended Purpose', purposeScore, setPurposeScore],
                  ].map(([label, val, setter]) => (
                    <div key={label as string}>
                      <label className="block text-xs font-medium">{label as string}</label>
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={val as string}
                        onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                        className="mt-1 w-full rounded border px-3 py-1.5 text-sm"
                      />
                    </div>
                  ))}

                  <div className="col-span-2 sm:col-span-3">
                    <label className="block text-xs font-medium">Assessment Outcome</label>
                    <select
                      value={outcome}
                      onChange={(e) =>
                        setOutcome(
                          e.target.value as 'changes_requested' | 'approved' | 'rejected'
                        )
                      }
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                    >
                      <option value="approved">Approved (Ready for Publication)</option>
                      <option value="changes_requested">
                        Changes Requested (Push Back to Developer)
                      </option>
                      <option value="rejected">Rejected (Decline Application)</option>
                    </select>
                  </div>

                  <div className="col-span-2 sm:col-span-3">
                    <label className="block text-xs font-medium">
                      Assessment Notes / Required Changes
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={summaryComment}
                      onChange={(e) => setSummaryComment(e.target.value)}
                      className="mt-1 w-full rounded border px-3 py-2 text-sm"
                      placeholder="Explain issues to fix, rejection reason, or QA verification notes..."
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-3">
                    <button
                      type="submit"
                      className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      Submit Assessment Decision
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}