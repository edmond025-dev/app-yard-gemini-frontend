'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

interface CommentRecord {
  id: number
  userId: number
  body: string
  user?: { id: number; fullName: string }
}

interface AppSummary {
  id: number
  title: string
  shortDesc?: string
  platform?: string
  category?: { name: string }
}

interface AppDetailApiResponse {
  app?: AppSummary
  id?: number
  title?: string
  shortDesc?: string
  platform?: string
  category?: { name: string }
}

const ITEMS_PER_PAGE = 10

function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(' ')
}

function AllCommentsContent() {
  const params = useParams<{ id: string }>()
  const [appInfo, setAppInfo] = useState<AppSummary | null>(null)
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [page, setPage] = useState(1)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [currentYear, setCurrentYear] = useState<number>(2026)
  const [newBody, setNewBody] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingBody, setEditingBody] = useState('')

  async function loadAll() {
    const [me, list, appRes] = await Promise.all([
      apiFetch<{ id: number }>('/auth/me').catch(() => null),
      apiFetch<CommentRecord[]>(`/apps/${params.id}/comments`),
      apiFetch<AppDetailApiResponse>(`/apps/${params.id}`).catch(() => null),
    ])

    setCurrentUserId(me?.id ?? null)
    setComments(list)
    const maxPage = Math.max(1, Math.ceil(list.length / ITEMS_PER_PAGE))
    setPage((prev) => Math.min(prev, maxPage))

    const resolvedApp = appRes?.app ?? (appRes?.title ? (appRes as AppSummary) : null)
    if (resolvedApp) {
      setAppInfo(resolvedApp)
    }
  }

  useEffect(() => {
    setCurrentYear(new Date().getFullYear())
  }, [])

  useEffect(() => {
    setPage(1)
    loadAll()
  }, [params.id])

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault()
    if (!newBody.trim()) return
    await apiFetch(`/apps/${params.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: newBody }),
    })
    setNewBody('')
    setPage(1)
    await loadAll()
  }

  async function handleSaveEdit(commentId: number) {
    await apiFetch(`/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ body: editingBody }),
    })
    setEditingId(null)
    await loadAll()
  }

  async function handleDelete(commentId: number) {
    await apiFetch(`/comments/${commentId}`, { method: 'DELETE' })
    await loadAll()
  }

  const totalPages = Math.max(1, Math.ceil(comments.length / ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const paginatedComments = comments.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  function goToPage(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages)
    setPage(clamped)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const formattedAppTitle = appInfo?.title ? toTitleCase(appInfo.title) : `App #${params.id}`

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col justify-between p-6">
      <div className="space-y-6">
        {/* Shared Storefront-Style Header (Logout Only on Right) */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <Link href="/">
              <h1 className="text-3xl font-bold tracking-tight text-[#030104]">AppYard</h1>
            </Link>
            <p className="py-2 text-sm text-muted-foreground">
              Your QA-verified apps audited for stability, speed, and user safety.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <LogoutButton />
          </div>
        </header>

        <div className="mx-auto max-w-3xl space-y-6">
          {/* App Context & Continue Browsing Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4 shadow-sm">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Commenting On
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">{formattedAppTitle}</h2>
                {appInfo?.platform && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase">
                    {appInfo.platform}
                  </span>
                )}
                {appInfo?.category?.name && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-muted-foreground">
                    {appInfo.category.name}
                  </span>
                )}
              </div>
              {appInfo?.shortDesc && (
                <p className="mt-1 text-xs text-muted-foreground">{appInfo.shortDesc}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            
              <Link
                href="/"
                className="rounded-md bg-black px-3.5 py-2 text-white hover:bg-slate-800"
              >
                Continue Browsing
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-bold tracking-tight">All App Comments</h3>
            {comments.length > 0 && (
              <span className="text-xs text-muted-foreground">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                {Math.min(currentPage * ITEMS_PER_PAGE, comments.length)} of {comments.length}
              </span>
            )}
          </div>

          <form onSubmit={handleAddComment} className="space-y-3 rounded-xl border bg-card p-4">
            <textarea
              required
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder={`Write your comment about ${formattedAppTitle}...`}
              className="w-full rounded-md border p-3 text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Post Comment
            </button>
          </form>

          <div className="space-y-3">
            {paginatedComments.map((c) => {
              const isOwner = currentUserId !== null && c.userId === currentUserId
              return (
                <div key={c.id} className="space-y-2 rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{c.user?.fullName || 'User'}</span>
                    {isOwner && (
                      <div className="flex gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c.id)
                            setEditingBody(c.body)
                          }}
                          className="rounded border px-2 py-1 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="rounded border border-red-200 px-2 py-1 text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  {editingId === c.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        className="w-full rounded border p-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(c.id)}
                          className="rounded bg-slate-900 px-3 py-1 text-xs text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded border px-3 py-1 text-xs hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{c.body}</p>
                  )}
                </div>
              )
            })}

            {comments.length === 0 && (
              <div className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
                No comments yet. Be the first to leave one above.
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4 text-sm">
              <span className="text-xs text-muted-foreground">
                Page {currentPage} of {totalPages} ({ITEMS_PER_PAGE} per page)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => goToPage(pageNum)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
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
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Shared Footer */}
      <footer className="mt-12 border-t pt-6 text-center text-sm text-muted-foreground">
        Copyright © NodeTrust {currentYear}
      </footer>
    </div>
  )
}

export default function AllCommentsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading comments...</div>}>
      <AllCommentsContent />
    </Suspense>
  )
}