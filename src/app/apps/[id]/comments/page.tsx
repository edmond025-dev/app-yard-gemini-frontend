'use client'

import React, { Suspense,useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

interface CommentRecord {
  id: number
  userId: number
  body: string
  user?: { id: number; fullName: string }
}

function AllCommentsContent() {
  const params = useParams<{ id: string }>()
  const [comments, setComments] = useState<CommentRecord[]>([])
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [newBody, setNewBody] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingBody, setEditingBody] = useState('')

  async function loadAll() {
    const [me, list] = await Promise.all([
      apiFetch<{ id: number }>('/auth/me').catch(() => null),
      apiFetch<CommentRecord[]>(`/apps/${params.id}/comments`),
    ])
    setCurrentUserId(me?.id ?? null)
    setComments(list)
  }

  useEffect(() => {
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

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="border-b bg-white py-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">All App Comments</h1>
         
        </div>
        <LogoutButton />
      </header>

      <form onSubmit={handleAddComment} className="space-y-3 rounded-xl border bg-card p-4">
        <textarea
          required
          rows={3}
          value={newBody}
          onChange={(e) => setNewBody(e.target.value)}
          placeholder="Write your comment about this app..."
          className="w-full rounded-md border p-3 text-sm"
        />
        <button type="submit" className="rounded-md bg-black px-4 py-2 text-sm text-white">
          Post Comment
        </button>
      </form>

      <div className="space-y-3">
        {comments.map((c) => {
          const isOwner = currentUserId !== null && c.userId === currentUserId
          return (
            <div key={c.id} className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{c.user?.fullName || 'User'}</span>
                {isOwner && (
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => {
                        setEditingId(c.id)
                        setEditingBody(c.body)
                      }}
                      className="rounded border px-2 py-1 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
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
                  <button
                    onClick={() => handleSaveEdit(c.id)}
                    className="rounded bg-slate-900 px-3 py-1 text-xs text-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{c.body}</p>
              )}
            </div>
          )
        })}
      </div>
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