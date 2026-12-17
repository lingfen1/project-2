import { useState } from 'react'
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Navbar from '../components/Navbar'
import { authEnabled } from '../lib/supabase'

/** The guard keys this subtree by user id. Nothing from the previous cache survives a switch. */
export default function AppLayout() {
  const [client] = useState(() => new QueryClient())
  return (
    <QueryClientProvider client={client}>
      <div className="app-shell">
        <Navbar />
        <ScrollRestoration />
        {!authEnabled && <div className="mode">Local preview · This device only · Use fictional data</div>}
        <main className="app-main">
          <div className="app-container">
            <Outlet />
          </div>
        </main>
      </div>
    </QueryClientProvider>
  )
}
