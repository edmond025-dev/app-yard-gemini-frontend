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

interface PaginatedAppsResponse {
  data: StoreApp[]
  meta?: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

const ITEMS_PER_PAGE = 12
const MEDIA_ENDPOINT = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api'}/media`

function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(' ')
}

function StarIcon({ className = 'h-3.5 w-3.5 text-amber-500' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function EyeIcon({ className = 'h-3.5 w-3.5 text-slate-500' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function HeartIcon({
  filled = false,
  className = 'h-3.5 w-3.5 text-rose-500',
}: {
  filled?: boolean
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  )
}

export default function StorefrontPage() {
  const [apps, setApps] = useState<StoreApp[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [platform, setPlatform] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [isServerPaginated, setIsServerPaginated] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [currentYear, setCurrentYear] = useState<number>(2026)

  async function loadApps(targetPage = page) {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (platform) params.set('platform', platform)
      if (categoryId) params.set('categoryId', categoryId)
      params.set('page', String(targetPage))
      params.set('limit', String(ITEMS_PER_PAGE))

      const res = await apiFetch<StoreApp[] | PaginatedAppsResponse>(`/apps?${params.toString()}`)

      if (Array.isArray(res)) {
        setIsServerPaginated(false)
        setApps(res)
        setTotalItems(res.length)
        setTotalPages(Math.max(1, Math.ceil(res.length / ITEMS_PER_PAGE)))
      } else {
        setIsServerPaginated(true)
        setApps(res.data ?? [])
        setTotalItems(res.meta?.total ?? res.data?.length ?? 0)
        setTotalPages(Math.max(1, res.meta?.lastPage ?? 1))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setMounted(true)
    setIsLoggedIn(Boolean(getAuthToken()))
    setCurrentYear(new Date().getFullYear())
  }, [])

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1)
  }, [search, platform, categoryId])

  // Fetch apps whenever filters or page change
  useEffect(() => {
    const timer = setTimeout(() => {
      loadApps(page)
    }, 250)
    return () => clearTimeout(timer)
  }, [search, platform, categoryId, page])

  async function handleLike(appId: number) {
    const res = await apiFetch<{ likesCount: number }>(`/apps/${appId}/interact`, {
      method: 'POST',
      body: JSON.stringify({ action: 'like' }),
    })
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, likesCount: res.likesCount } : a))
    )
  }

  const visibleApps = isServerPaginated
    ? apps
    : apps.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  function goToPage(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages)
    setPage(clamped)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col justify-between p-6">
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <Link href="/">
              <h1 className="text-3xl font-bold tracking-tight text-[#1B1212]">AppYard</h1>
            </Link>
            <p className="py-2 text-sm text-muted-foreground">
              Your QA-verified apps audited for stability, speed, and user safety.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            {!mounted ? (
              <div className="h-9 w-36" />
            ) : isLoggedIn ? (
              <LogoutButton />
            ) : (
              <>
                <Link href="/register" className="rounded-md border px-3 py-2 hover:bg-slate-50">
                  Sign Up
                </Link>
                <Link
                  href="/dashboard/developer"
                  className="rounded-md border bg-black px-3 py-2 text-amber-50 hover:bg-slate-800"
                >
                  Developer Console
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search published apps (e.g., POS)..."
            className="rounded-md border px-3 py-2 text-sm sm:col-span-2"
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
        ) : visibleApps.length === 0 ? (
          <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">
            No published apps match your filters yet.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleApps.map((app) => {
                const formattedTitle = toTitleCase(app.title)
                return (
                  <article
                    key={app.id}
                    className="flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-sm"
                  >
                    <div>
                      <img
                        src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(app.mainImage)}`}
                        alt={formattedTitle}
                        className="h-44 w-full bg-slate-100 object-cover"
                      />
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-lg font-semibold">{formattedTitle}</h2>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase">
                            {app.platform}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {app.shortDesc}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
                            User: {app.publicAvgRating}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <StarIcon className="h-3.5 w-3.5 text-emerald-600" />
                            QA: {app.reviewerRating ?? '—'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
                            {app.viewsCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <HeartIcon filled className="h-3.5 w-3.5 text-rose-500" />
                            {app.likesCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleLike(app.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                      >
                        <HeartIcon
                          filled={app.likesCount > 0}
                          className="h-3.5 w-3.5 text-rose-500"
                        />
                        Like ({app.likesCount})
                      </button>
                      <Link
                        href={`/apps/${app.id}`}
                        className="rounded-md bg-black px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        View Details
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4 text-sm">
                <p className="text-muted-foreground">
                  Showing{' '}
                  <span className="font-medium text-foreground">
                    {(page - 1) * ITEMS_PER_PAGE + 1}
                  </span>
                  –
                  <span className="font-medium text-foreground">
                    {Math.min(page * ITEMS_PER_PAGE, totalItems)}
                  </span>{' '}
                  of <span className="font-medium text-foreground">{totalItems}</span> apps
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 1}
                    className="rounded-md border px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => goToPage(pageNum)}
                      className={`rounded-md border px-3 py-1.5 font-medium ${
                        pageNum === page
                          ? 'border-black bg-black text-white'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => goToPage(page + 1)}
                    disabled={page === totalPages}
                    className="rounded-md border px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-12 border-t pt-6 text-center text-sm text-muted-foreground">
        Copyright © NodeTrust {currentYear}
      </footer>
    </div>
  )
}