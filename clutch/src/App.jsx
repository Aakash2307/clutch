import { useEffect, useState } from 'react'
import { Navigate, Outlet, Routes, Route, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase.js'
import DashboardPage from './pages/DashboardPage.jsx'
import CreateAuctionPage from './pages/CreateAuctionPage.jsx'
import AuctionDetailPage from './pages/AuctionDetailPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import OrganiserAuthPage from './pages/OrganiserAuthPage.jsx'
import VerifyEmailPage from './pages/VerifyEmailPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import CaptainJoinPage from './pages/CaptainJoinPage.jsx'
import CaptainDashboardPage from './pages/CaptainDashboardPage.jsx'
import PlayerRegistrationPage from './pages/PlayerRegistrationPage.jsx'
import PublicAuctionPage from './pages/PublicAuctionPage.jsx'
import AuctionResultsPage from './pages/AuctionResultsPage.jsx'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const { pathname, state } = useLocation()
  const invitePath = typeof state?.invitePath === 'string' && /^\/join\/[0-9a-f]{64}$/.test(state.invitePath)
    ? state.invitePath
    : null
  const captainDashboard = state?.captainDashboard === true
  const authDestination = invitePath ?? (captainDashboard ? '/captain' : '/dashboard')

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
      <Route path="/join/:token" element={<CaptainJoinPage session={session} loading={loading} />} />
      <Route path="/register-player/:token" element={<PlayerRegistrationPage />} />
      <Route path="/a/:token" element={<PublicAuctionPage />} />
      <Route path="/a/:token/results" element={<AuctionResultsPage audience="spectator" />} />
      <Route path="/login" element={
        session ? <Navigate to={authDestination} replace /> : <OrganiserAuthPage key="login" loading={loading} invitePath={invitePath} captainDashboard={captainDashboard} />
      } />
      <Route path="/signup" element={
        session ? <Navigate to={authDestination} replace /> : <OrganiserAuthPage key="signup" loading={loading} invitePath={invitePath} captainDashboard={captainDashboard} signUp />
      } />
      <Route path="/verify-email" element={
        session ? <Navigate to={authDestination} replace /> : <VerifyEmailPage loading={loading} invitePath={invitePath} captainDashboard={captainDashboard} />
      } />
      <Route path="/reset-password" element={<ResetPasswordPage loading={loading} session={session} invitePath={invitePath} captainDashboard={captainDashboard} />} />
      <Route element={
        loading ? <main><p role="status">Checking your session…</p></main> :
          session ? <Outlet /> : <Navigate to="/login" state={{ captainDashboard: /^\/captain(?:\/|$)/i.test(pathname) }} replace />
      }>
        <Route path="/dashboard" element={<DashboardPage key={session?.user.id} email={session?.user.email} />} />
        <Route path="/captain" element={<CaptainDashboardPage key={session?.user.id} email={session?.user.email} />} />
        <Route path="/captain/:id/results" element={<AuctionResultsPage key={session?.user.id} audience="captain" />} />
        <Route path="/auctions/new" element={<CreateAuctionPage />} />
        <Route path="/auctions/:id" element={<AuctionDetailPage key={session?.user.id} />} />
        <Route path="/auctions/:id/results" element={<AuctionResultsPage key={session?.user.id} audience="organiser" />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
