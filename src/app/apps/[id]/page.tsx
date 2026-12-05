'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { apiFetch, getAuthToken } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

interface AppDetailResponse {
  app: {
    id: number
    title: string
    shortDesc: string
    fullDesc: string
    platform: string
    appSizeMb: number
    mainImage: string
    thumbnails: Array<{ url: string; type: string }>
    viewsCount: number
    publicAvgRating: number
    reviewerRating: number | null
    category?: { name: string }
    developer?: { fullName: string }
  }
  topComments: Array<{
    id: number
    body: string
    user?: { fullName: string }
  }>
  commentsCount: number
}

function toTitleCase(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(' ')
}

function AppDetailsContent() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const [data, setData] = useState<AppDetailResponse | null>(null)
  const [activeImage, setActiveImage] = useState<string>('')
  const [selectedStars, setSelectedStars] = useState<number>(5)
  const [ratingMsg, setRatingMsg] = useState<string | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [mounted, setMounted] = useState(false)
  const MEDIA_ENDPOINT = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api'}/media`

  useEffect(() => {
    setMounted(true)
    setIsLoggedIn(Boolean(getAuthToken()))
  }, [])

  useEffect(() => {
    async function load() {
      const res = await apiFetch<AppDetailResponse>(`/apps/${params.id}`)
      setData(res)
      setActiveImage(res.app.mainImage)
    }
    load()
  }, [params.id])

  async function handleRate() {
    const res = await apiFetch<{ publicAvgRating: number }>(`/apps/${params.id}/interact`, {
      method: 'POST',
      body: JSON.stringify({ action: 'rate', stars: selectedStars }),
    })
    setData((prev) =>
      prev ? { ...prev, app: { ...prev.app, publicAvgRating: res.publicAvgRating } } : prev
    )
    setRatingMsg(`Rated ${selectedStars} stars!`)
  }

  function handleCommentClick() {
    const token = getAuthToken()
    if (!token) {
      router.push(`/login?redirect=/apps/${params.id}/comments`)
    } else {
      router.push(`/apps/${params.id}/comments`)
    }
  }

  if (!data) return <div className="p-6 text-sm text-muted-foreground">Loading app details...</div>

  const { app, topComments, commentsCount } = data
  const displayedImage = activeImage || app.mainImage
  const formattedTitle = toTitleCase(app.title)

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <Link href="/">
            <h1 className="text-3xl font-bold tracking-tight text-[#030104]">AppYard</h1>
          </Link>
          <p className="py-2 text-sm text-muted-foreground">
            Your QA-verified apps audited for stability, speed, and user safety.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/" className="rounded-md border px-3 py-2 font-medium hover:bg-slate-50">
            Continue Browsing
          </Link>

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

      {/* Row 1: Gallery Left | Metadata Right */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-7">
          <img
            src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(displayedImage)}`}
            alt={formattedTitle}
            className="h-80 w-full rounded-xl border bg-slate-100 object-cover"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveImage(app.mainImage)}
              className={`overflow-hidden rounded-lg border-2 ${
                displayedImage === app.mainImage ? 'border-slate-900' : 'border-transparent'
              }`}
            >
              <img
                src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(app.mainImage)}`}
                alt="Main"
                className="h-16 w-24 object-cover"
              />
            </button>
            {app.thumbnails?.map((thumb, i) => (
              <button
                type="button"
                key={thumb.url + i}
                onClick={() => setActiveImage(thumb.url)}
                className={`overflow-hidden rounded-lg border ${
                  displayedImage === thumb.url
                    ? 'border-2 border-slate-900'
                    : 'hover:border-slate-900'
                }`}
              >
                <img
                  src={`${MEDIA_ENDPOINT}?key=${encodeURIComponent(thumb.url)}`}
                  alt={thumb.type}
                  className="h-16 w-24 object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border bg-card p-5 md:col-span-5">
          <h2 className="text-base font-semibold">App Specifications</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Platform</span>
              <span className="font-medium uppercase">{app.platform}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Size</span>
              <span className="font-medium">{app.appSizeMb} MB</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Author</span>
              <span className="font-medium">{app.developer?.fullName || 'Verified Developer'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Main Category</span>
              <span className="font-medium">{app.category?.name || 'General'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Stars, Viewers & Comments Count */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border bg-slate-50 p-4 text-sm sm:grid-cols-4">
        <div>
          <div className="text-xs text-muted-foreground">User Stars</div>
          <div className="text-lg font-bold">★ {app.publicAvgRating}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Reviewer Stars</div>
          <div className="text-lg font-bold">★ {app.reviewerRating ?? 'Pending'}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Viewers</div>
          <div className="text-lg font-bold">{app.viewsCount}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Comments</div>
          <div className="text-lg font-bold">{commentsCount}</div>
        </div>
      </div>

      {/* Title, Short Desc & Full Desc */}
      <div className="space-y-2 rounded-xl border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-bold">{formattedTitle}</h2>
          <Link
            href="/"
            className="rounded-md bg-black px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Continue Browsing
          </Link>
        </div>
        <p className="text-base font-medium text-muted-foreground">{app.shortDesc}</p>
        <p className="whitespace-pre-line pt-2 text-sm leading-relaxed">{app.fullDesc}</p>
      </div>

      {/* Top 5 Comments + Rate & Comment Actions */}
      <div className="space-y-4 rounded-xl border bg-card p-6">
        <h3 className="text-lg font-semibold">Top Comments</h3>
        <div className="space-y-2">
          {topComments.map((c) => (
            <div key={c.id} className="rounded-lg border bg-slate-50 p-3 text-sm">
              <div className="font-medium">{c.user?.fullName || 'User'}</div>
              <p className="mt-1 text-muted-foreground">{c.body}</p>
            </div>
          ))}
          {topComments.length === 0 && (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <select
            value={selectedStars}
            onChange={(e) => setSelectedStars(Number(e.target.value))}
            className="rounded-md border px-3 py-2 text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Stars
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRate}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600"
          >
            Rate App
          </button>
          <button
            type="button"
            onClick={handleCommentClick}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Comment / View All Comments
          </button>
          {ratingMsg && <span className="text-sm text-emerald-700">{ratingMsg}</span>}
        </div>
      </div>
    </div>
  )
}

export default function AppDetailsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading app details...</div>}>
      <AppDetailsContent />
    </Suspense>
  )
}