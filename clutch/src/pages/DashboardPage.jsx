import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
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
      <header className={styles.topBar}>
        <div className={`${styles.container} ${styles.topBarContent}`}>
          <Link className={styles.wordmark} to="/dashboard">CLUTCH</Link>
          <div className={styles.account}>
            <span>{email}</span>
            <button type="button" onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className={`${styles.container} ${styles.content}`}>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <header className={styles.pageHeader}>
          <h1>Organiser dashboard</h1>
          <Link className={styles.action} to="/auctions/new">Create auction <span aria-hidden="true">+</span></Link>
        </header>

        <section className={styles.auctions} aria-labelledby="auctions-heading">
          <h2 id="auctions-heading">Your auctions</h2>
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
            <div className={styles.listMessage}><p>No auctions yet.</p></div>
          )}
          {auctionResult?.data?.length > 0 && (
            <ul className={styles.auctionList}>
              {auctionResult.data.map(auction => (
                <li key={auction.id}>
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
