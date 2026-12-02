'use client'

import React, { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'
import { AuthGuard } from '@/components/auth-guard'

interface InvoiceItem {
  id: number
  amount: number
  isFreeTier: boolean
  kind: string
  status: 'unpaid' | 'paid'
}

interface AppItem {
  id: number
  title: string
  shortDesc: string
  fullDesc: string
  platform: string
  accessTarget: string
  appSizeMb: number
  moduleCount: number
  status:
    | 'draft'
    | 'submitted'
    | 'pending_payment'
    | 'queued_for_review'
    | 'under_review'
    | 'changes_requested'
    | 'resubmitted'
    | 'approved'
    | 'rejected'
    | 'published'
  declineReason: string | null
  invoices?: InvoiceItem[]
}

const ITEMS_PER_PAGE = 10

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  submitted: 'bg-blue-100 text-blue-800',
  pending_payment: 'bg-amber-100 text-amber-800',
  queued_for_review: 'bg-indigo-100 text-indigo-800',
  under_review: 'bg-purple-100 text-purple-800',
  changes_requested: 'bg-orange-100 text-orange-800',
  resubmitted: 'bg-cyan-100 text-cyan-800',
  approved: 'bg-teal-100 text-teal-800',
  rejected: 'bg-red-100 text-red-800',
  published: 'bg-emerald-100 text-emerald-800',
}

export default function DeveloperDashboardPage() {
  const [apps, setApps] = useState<AppItem[]>([])
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // New app form state
  const [title, setTitle] = useState('')
  const [shortDesc, setShortDesc] = useState('')
  const [fullDesc, setFullDesc] = useState('')
  const [platform, setPlatform] = useState('web')
  const [categoryId, setCategoryId] = useState('1')
  const [appSizeMb, setAppSizeMb] = useState('15')
  const [moduleCount, setModuleCount] = useState('3')
  const [accessUrl, setAccessUrl] = useState('')
  const [mainImage, setMainImage] = useState<File | null>(null)
  const [exeFile, setExeFile] = useState<File | null>(null)
  const [thumbFiles, setThumbFiles] = useState<File[]>([])
  const [thumbTypes, setThumbTypes] = useState<string[]>([])

  // Edit / Resubmit drawer state (for Draft or Changes Requested)
  const [editingApp, setEditingApp] = useState<AppItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editShortDesc, setEditShortDesc] = useState('')
  const [editFullDesc, setEditFullDesc] = useState('')
  const [editAccessUrl, setEditAccessUrl] = useState('')
  const [editSizeMb, setEditSizeMb] = useState('')
  const [editModules, setEditModules] = useState('')

  async function loadApps() {
    try {
      setError(null)
      const list = await apiFetch<AppItem[]>('/dev/apps')
      setApps(list)
      const maxPage = Math.max(1, Math.ceil(list.length / ITEMS_PER_PAGE))
      setPage((prev) => Math.min(prev, maxPage))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    loadApps()
  }, [])

  function handleThumbnailsChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    setThumbFiles(files)
    setThumbTypes(files.map(() => 'screenshot'))
  }

  async function handleCreateApp(saveAsDraft: boolean) {
    setError(null)
    setSuccess(null)

    if (!saveAsDraft && (platform === 'ios' || platform === 'gaming')) {
      setError('iOS and Gaming apps are not supported on AppYard yet.')
      return
    }
    if (!saveAsDraft && !mainImage) {
      setError('Main cover image is required when submitting for assessment.')
      return
    }

    try {
      setSubmitting(true)
      const formData = new FormData()
      formData.append('title', title)
      formData.append('shortDesc', shortDesc)
      formData.append('fullDesc', fullDesc)
      formData.append('platform', platform)
      formData.append('categoryId', categoryId)
      formData.append('appSizeMb', appSizeMb)
      formData.append('moduleCount', moduleCount)
      formData.append('saveAsDraft', String(saveAsDraft))
      if (accessUrl) formData.append('accessUrl', accessUrl)
      if (mainImage) formData.append('mainImage', mainImage)
      if (exeFile) formData.append('exeFile', exeFile)

      thumbFiles.forEach((file, idx) => {
        formData.append('thumbnails', file)
        formData.append('thumbnailTypes[]', thumbTypes[idx] || 'screenshot')
      })

      await apiFetch('/dev/apps', { method: 'POST', body: formData })

      setSuccess(
        saveAsDraft
          ? 'Saved as Draft. You can continue editing or submit it whenever ready.'
          : 'Application submitted for assessment!'
      )
      setTitle('')
      setShortDesc('')
      setFullDesc('')
      setAccessUrl('')
      setMainImage(null)
      setExeFile(null)
      setThumbFiles([])
      await loadApps()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmitDraft(appId: number) {
    setError(null)
    setSuccess(null)
    try {
      await apiFetch(`/dev/apps/${appId}/submit`, { method: 'POST' })
      setSuccess('Draft submitted for assessment.')
      await loadApps()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handlePayInvoice(invoiceId: number) {
    setError(null)
    setSuccess(null)
    try {
      const res = await apiFetch<{ message: string }>(`/dev/invoices/${invoiceId}/pay`, {
        method: 'POST',
      })
      setSuccess(res.message)
      await loadApps()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  function openEditModal(app: AppItem) {
    setEditingApp(app)
    setEditTitle(app.title)
    setEditShortDesc(app.shortDesc)
    setEditFullDesc(app.fullDesc)
    setEditAccessUrl(app.accessTarget)
    setEditSizeMb(String(app.appSizeMb))
    setEditModules(String(app.moduleCount))
  }

  async function handleSaveRevision(submitNow: boolean) {
    if (!editingApp) return
    setError(null)
    setSuccess(null)
    try {
      await apiFetch(`/dev/apps/${editingApp.id}/resubmit`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          shortDesc: editShortDesc,
          fullDesc: editFullDesc,
          accessUrl: editAccessUrl,
          appSizeMb: Number(editSizeMb),
          moduleCount: Number(editModules),
          submitNow,
        }),
      })
      setSuccess(
        submitNow
          ? 'Revised application submitted for reassessment.'
          : 'Changes saved.'
      )
      setEditingApp(null)
      await loadApps()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const totalPages = Math.max(1, Math.ceil(apps.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginatedApps = apps.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  return (
    <AuthGuard requiredRole="developer">
      <div className="mx-auto max-w-6xl space-y-8 p-6">
        <header className="flex items-center justify-between gap-4 border-b bg-white py-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Developer Console</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create drafts, submit for assessment, settle review invoices (first 2 small apps are free), and respond to reviewer change requests.
            </p>
          </div>
          <LogoutButton />
        </header>

        {error && (
          <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {/* Applications Pipeline Table */}
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">My Applications</h2>
            {apps.length > 0 && (
              <span className="text-xs text-muted-foreground">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                {Math.min(currentPage * ITEMS_PER_PAGE, apps.length)} of {apps.length}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Application</th>
                  <th className="py-2 pr-4">Platform</th>
                  <th className="py-2 pr-4">Stage</th>
                  <th className="py-2 pr-4">Reviewer Feedback</th>
                  <th className="py-2 text-right">Next Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {paginatedApps.map((app) => {
                  const unpaidInvoice = app.invoices?.find(
                    (inv) => inv.status === 'unpaid' && inv.kind === 'review_fee'
                  )
                  return (
                    <tr key={app.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{app.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {app.appSizeMb} MB · {app.moduleCount} modules
                        </div>
                      </td>
                      <td className="py-3 pr-4 uppercase">{app.platform}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            STATUS_BADGE[app.status] || 'bg-slate-100'
                          }`}
                        >
                          {app.status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td className="max-w-xs py-3 pr-4 text-xs text-muted-foreground">
                        {app.declineReason || '—'}
                      </td>
                      <td className="space-x-2 py-3 text-right">
                        {app.status === 'draft' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(app)}
                              className="rounded border px-2.5 py-1 text-xs hover:bg-slate-50"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSubmitDraft(app.id)}
                              className="rounded bg-black px-3 py-1 text-xs text-white hover:bg-slate-800"
                            >
                              Submit
                            </button>
                          </>
                        )}
                        {app.status === 'pending_payment' && unpaidInvoice && (
                          <button
                            type="button"
                            onClick={() => handlePayInvoice(unpaidInvoice.id)}
                            className="rounded bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700"
                          >
                            Confirm Payment (${unpaidInvoice.amount})
                          </button>
                        )}
                        {app.status === 'changes_requested' && (
                          <button
                            type="button"
                            onClick={() => openEditModal(app)}
                            className="rounded bg-orange-600 px-3 py-1 text-xs font-medium text-white hover:bg-orange-700"
                          >
                            Revise & Resubmit
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
                {paginatedApps.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No applications yet. Create a draft or submit your first app below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs">
              <span className="text-muted-foreground">
                Page {currentPage} of {totalPages} ({ITEMS_PER_PAGE} per page)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`rounded border px-2.5 py-1 font-medium ${
                      pageNum === currentPage
                        ? 'border-black bg-black text-white'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Edit / Resubmit Drawer */}
        {editingApp && (
          <section className="space-y-4 rounded-xl border-2 border-orange-300 bg-orange-50/40 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingApp.status === 'changes_requested'
                  ? `Address Changes Requested: ${editingApp.title}`
                  : `Edit Draft: ${editingApp.title}`}
              </h2>
              <button type="button" onClick={() => setEditingApp(null)} className="text-xs underline">
                Close
              </button>
            </div>
            {editingApp.declineReason && (
              <div className="rounded border border-orange-200 bg-white p-3 text-xs text-orange-900">
                <strong>Reviewer Notes:</strong> {editingApp.declineReason}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Title"
                className="rounded border bg-white px-3 py-2 text-sm"
              />
              <input
                value={editAccessUrl}
                onChange={(e) => setEditAccessUrl(e.target.value)}
                placeholder="Access URL / Link"
                className="rounded border bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.1"
                value={editSizeMb}
                onChange={(e) => setEditSizeMb(e.target.value)}
                placeholder="Size (MB)"
                className="rounded border bg-white px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={editModules}
                onChange={(e) => setEditModules(e.target.value)}
                placeholder="Module count"
                className="rounded border bg-white px-3 py-2 text-sm"
              />
              <input
                value={editShortDesc}
                onChange={(e) => setEditShortDesc(e.target.value)}
                placeholder="Short description"
                className="rounded border bg-white px-3 py-2 text-sm md:col-span-2"
              />
              <textarea
                rows={3}
                value={editFullDesc}
                onChange={(e) => setEditFullDesc(e.target.value)}
                placeholder="Full description"
                className="rounded border bg-white px-3 py-2 text-sm md:col-span-2"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleSaveRevision(false)}
                className="rounded border bg-white px-4 py-2 text-xs font-medium"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => handleSaveRevision(true)}
                className="rounded bg-slate-900 px-4 py-2 text-xs font-medium text-white"
              >
                {editingApp.status === 'changes_requested' ? 'Resubmit Application' : 'Submit Now'}
              </button>
            </div>
          </section>
        )}

        {/* Create New Application (Draft or Submit) */}
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Create New Application</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">App Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="e.g., RetailLedger POS"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              >
                <option value="web">Web App (URL)</option>
                <option value="android">Android (Play Store Link)</option>
                <option value="windows">Windows (.exe Upload)</option>
                <option value="ios">iOS (Not Supported Yet)</option>
                <option value="gaming">Gaming (Not Supported Yet)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              >
                <option value="1">POS & Retail</option>
                <option value="2">Productivity</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-medium">App Size (MB)</label>
                <input
                  type="number"
                  step="0.1"
                  value={appSizeMb}
                  onChange={(e) => setAppSizeMb(e.target.value)}
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Pages / Modules</label>
                <input
                  type="number"
                  min="1"
                  value={moduleCount}
                  onChange={(e) => setModuleCount(e.target.value)}
                  className="w-full rounded-md border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Web Link / Play Store URL</label>
              <input
                value={accessUrl}
                onChange={(e) => setAccessUrl(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Windows Installer (.exe)</label>
              <input
                type="file"
                accept=".exe"
                onChange={(e) => setExeFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Main Cover Image</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setMainImage(e.target.files?.[0] ?? null)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Demo Preview Thumbnails</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleThumbnailsChange}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
              {thumbFiles.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {thumbFiles.map((file, idx) => (
                    <div
                      key={file.name + idx}
                      className="flex items-center justify-between rounded border p-2 text-xs"
                    >
                      <span className="truncate pr-3">{file.name}</span>
                      <select
                        value={thumbTypes[idx] || 'screenshot'}
                        onChange={(e) =>
                          setThumbTypes((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="rounded border px-2 py-1"
                      >
                        <option value="screenshot">Screenshot</option>
                        <option value="dashboard">Dashboard View</option>
                        <option value="workflow">Feature Workflow</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Short Description</label>
              <input
                maxLength={240}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium">Full Description</label>
              <textarea
                rows={4}
                value={fullDesc}
                onChange={(e) => setFullDesc(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 md:col-span-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCreateApp(true)}
                className="rounded-lg border px-5 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleCreateApp(false)}
                className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit for Assessment'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </AuthGuard>
  )
}