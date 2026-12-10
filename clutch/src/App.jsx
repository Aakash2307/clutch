import { useEffect, useState } from 'react'
import { Navigate, Outlet, Routes, Route } from 'react-router-dom'
import { supabase } from './lib/supabase.js'
import DashboardPage from './pages/DashboardPage.jsx'
import CreateAuctionPage from './pages/CreateAuctionPage.jsx'
import AuctionDetailPage from './pages/AuctionDetailPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import OrganiserAuthPage from './pages/OrganiserAuthPage.jsx'
import VerifyEmailPage from './pages/VerifyEmailPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={
        session ? <Navigate to="/dashboard" replace /> : <OrganiserAuthPage key="login" loading={loading} />
      } />
      <Route path="/signup" element={
        session ? <Navigate to="/dashboard" replace /> : <OrganiserAuthPage key="signup" loading={loading} signUp />
      } />
      <Route path="/verify-email" element={
        session ? <Navigate to="/dashboard" replace /> : <VerifyEmailPage loading={loading} />
      } />
      <Route element={
        loading ? <main><p role="status">Checking your session…</p></main> :
          session ? <Outlet /> : <Navigate to="/login" replace />
      }>
        <Route path="/dashboard" element={<DashboardPage key={session?.user.id} email={session?.user.email} />} />
        <Route path="/auctions/new" element={<CreateAuctionPage />} />
        <Route path="/auctions/:id" element={<AuctionDetailPage key={session?.user.id} />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
