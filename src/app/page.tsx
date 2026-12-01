'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch, getAuthToken } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

interface StoreApp {
  id: number
  title: string
  shortDesc: string
  platform: string
  mainImage: string
  viewsCount: number
  likesCount: number
  publicAvgRating: number
  reviewerRating: number | null
  category?: { id: number; name: string }
}

const MEDIA_ENDPOINT = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api'}/media`

export default function StorefrontPage() {
  const [apps, setApps] = useState<StoreApp[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [platform, setPlatform] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  async function loadApps() {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (platform) params.set('platform', platform)
      if (categoryId) params.set('categoryId', categoryId)

      const qs = params.toString()
      const data = await apiFetch<StoreApp[]>(`/apps${qs ? `?${qs}` : ''}`)
      setApps(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const token = getAuthToken()
    setIsLoggedIn(Boolean(token))
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadApps()
    }, 250)
    return () => clearTimeout(timer)
  }, [search, platform, categoryId])

  async function handleLike(appId: number) {
    const res = await apiFetch<{ likesCount: number }>(`/apps/${appId}/interact`, {
      method: 'POST',
      body: JSON.stringify({ action: 'like' }),
    })
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, likesCount: res.likesCount } : a))
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AppYard</h1>
          <p className="text-sm text-muted-foreground py-2">
            Your QA-verified apps audited for stability, speed, and user safety.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          {isLoggedIn ? (
            <LogoutButton />
          ) : (
            <>
              <Link href="/register" className="rounded-md border px-3 py-2 hover:bg-slate-50">
                Sign Up
              </Link>
              <Link
                href="/dashboard/developer"
                className="rounded-md border px-3 py-2 bg-black text-amber-50 hover:bg-slate-800"
              >
                Developer Console
              </Link>
            </>
          )}
        </div>


        {/* <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/register" className="rounded-md border px-3 py-2 hover:bg-slate-50">
            Sign Up
          </Link>
          <Link href="/dashboard/developer" className="rounded-md border px-3 py-2 bg-black text-amber-50 hover:bg-slate-800">
            Developer Console
          </Link>
          <Link href="/dashboard/reviewer" className="rounded-md border px-3 py-2 hover:bg-slate-50">
            Reviewer Queue
          </Link>
          <Link href="/dashboard/admin" className="rounded-md border px-3 py-2 hover:bg-slate-50">
            Admin
          </Link>
        </div> */}
      </header>

      {/* Search & Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search published apps (e.g., POS)..."
          className="sm:col-span-2 rounded-md border px-3 py-2 text-sm"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="rounded-md border px-3 py-2 text-sm"
        >
          <option value="">All Platforms</option>
          <option value="web">Web</option>
          <option value="android">Android</option>
          <option value="windows">Windows</option>
        </select>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="1">POS & Retail</option>
          <option value="2">Productivity</option>
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading verified apps...</p>
      ) : apps.length === 0 ? (
        <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
          No published apps match your filters yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <article key={app.id} className="flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-sm">
              <div>
                <img
                  src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(app.mainImage)}`}
                  alt={app.title}
                  className="h-44 w-full object-cover bg-slate-100"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold">{app.title}</h2>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs uppercase font-medium">
                      {app.platform}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {app.shortDesc}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>★ User: {app.publicAvgRating}</span>
                    <span>★ QA: {app.reviewerRating ?? '—'}</span>
                    <span>👁 {app.viewsCount}</span>
                    <span>♥ {app.likesCount}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t px-4 py-3">
                <button
                  onClick={() => handleLike(app.id)}
                  className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                >
                  ♥ Like ({app.likesCount})
                </button>
                <Link
                  href={`/apps/${app.id}`}
                  className="rounded-md bg-black px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}