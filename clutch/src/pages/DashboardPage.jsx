import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import AppBar from '../components/AppBar.jsx'
import styles from './DashboardPage.module.css'

const createdDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })

export default function DashboardPage({ email }) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [auctionResult, setAuctionResult] = useState(null)
  const [request, setRequest] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAuctions() {
      try {
        const { data, error: loadError } = await supabase
          .from('auctions')
          .select('id, name, sport, status, created_at')
          .order('created_at', { ascending: false })
          .order('id')
          .abortSignal(controller.signal)

        if (!controller.signal.aborted) setAuctionResult({ data, error: Boolean(loadError) })
      } catch {
        if (!controller.signal.aborted) setAuctionResult({ error: true })
      }
    }

    loadAuctions()
    return () => controller.abort()
  }, [request])

  async function handleSignOut() {
    setSigningOut(true)
    setError('')

    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) setError(signOutError.message)
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppBar home="/dashboard" label="Organiser">
        <span>{email}</span>
        <button type="button" onClick={handleSignOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </AppBar>

      <main className={`${styles.container} ${styles.content}`}>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.kicker}>Organiser</p>
            <h1>Your auctions</h1>
          </div>
          <Link className={styles.action} to="/auctions/new"><span aria-hidden="true">+</span> New auction</Link>
        </header>

        {auctionResult?.data?.length > 0 && (
          <dl className={styles.summary}>
            {[
              ['Total', auctionResult.data.length],
              ['Live', auctionResult.data.filter(auction => ['live', 'paused'].includes(auction.status)).length],
              ['Drafts', auctionResult.data.filter(auction => auction.status === 'draft').length],
              ['Completed', auctionResult.data.filter(auction => auction.status === 'completed').length],
            ].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}

        <section className={styles.auctions} aria-labelledby="auctions-heading">
          <h2 id="auctions-heading">All auctions</h2>
          {!auctionResult && <p className={styles.listMessage} role="status">Loading auctions…</p>}
          {auctionResult?.error && (
            <div className={styles.listMessage}>
              <p className={styles.error} role="alert">Could not load your auctions.</p>
              <button type="button" onClick={() => {
                setAuctionResult(null)
                setRequest(current => current + 1)
              }}>Try again</button>
            </div>
          )}
          {auctionResult?.data?.length === 0 && (
            <div className={styles.listMessage}>
              <p>No auctions yet. Create one to set the purse, teams and players.</p>
              <Link className={styles.action} to="/auctions/new"><span aria-hidden="true">+</span> Create your first auction</Link>
            </div>
          )}
          {auctionResult?.data?.length > 0 && (
            <ul className={styles.auctionList}>
              {auctionResult.data.map((auction, index) => (
                <li key={auction.id} style={{ animationDelay: `${Math.min(index, 12) * 35}ms` }}>
                  <Link className={styles.auctionRow} to={`/auctions/${auction.id}`} aria-label={auction.name}>
                    <div className={styles.auctionIdentity}>
                      <strong>{auction.name}</strong>
                      <span>{auction.sport}</span>
                    </div>
                    <span className={styles.status} data-status={auction.status}>{auction.status}</span>
                    <time dateTime={auction.created_at}>{createdDate.format(new Date(auction.created_at))}</time>
                    <span className={styles.arrow} aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
