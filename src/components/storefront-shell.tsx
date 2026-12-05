'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getAuthToken } from '@/lib/api'
import { LogoutButton } from '@/components/logout-button'

interface StorefrontShellProps {
  children: React.ReactNode
}

export function StorefrontShell({ children }: StorefrontShellProps) {
  const pathname = usePathname()
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [currentYear, setCurrentYear] = useState<number>(2026)

  useEffect(() => {
    setMounted(true)
    setIsLoggedIn(Boolean(getAuthToken()))
    setCurrentYear(new Date().getFullYear())
  }, [pathname])

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col justify-between p-6">
      <div className="space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <Link href="/">
              <h1 className="text-3xl font-bold tracking-tight text-[#EE9B1C]">AppYard</h1>
            </Link>
            <p className="py-2 text-sm text-muted-foreground">
              Your QA-verified apps audited for stability, speed, and user safety.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/how_it_works"
              className={`rounded-md px-3 py-2 transition ${
                pathname === '/how_it_works'
                  ? 'border-slate-900 bg-slate-100 font-medium text-slate-900'
                  : 'hover:bg-slate-50'
              }`}
            >
              How it works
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

        {children}
      </div>

      <footer className="mt-12 border-t pt-6 text-center text-sm text-muted-foreground">
        Copyright © NodeTrust {currentYear}
      </footer>
    </div>
  )
}