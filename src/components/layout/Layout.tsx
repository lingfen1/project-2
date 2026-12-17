import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Header } from './Header'
import { Footer } from './Footer'
import { MobileNav } from './MobileNav'
import { Toaster } from '../ui'
export function Layout() {
  const loc = useLocation()
  useEffect(() => {
    if (!loc.hash) window.scrollTo({ top: 0 })
  }, [loc.pathname, loc.hash])
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 pt-16 sm:pt-[72px]">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
      <Toaster />
    </div>
  )
}
