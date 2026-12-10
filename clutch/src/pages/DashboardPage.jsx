import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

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
    <main className={`${styles.panel} ${styles.dashboard}`}>
      <h1>Organiser dashboard</h1>
      <p>Signed in as {email}</p>
      <p><Link className={styles.action} to="/auctions/new">Create auction</Link></p>
      <button type="button" onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert">{error}</p>}
      <section className={styles.auctions} aria-labelledby="auctions-heading">
        <h2 id="auctions-heading">Your auctions</h2>
        {!auctionResult && <p role="status">Loading auctions…</p>}
        {auctionResult?.error && (
          <>
            <p role="alert">Could not load your auctions.</p>
            <button type="button" onClick={() => {
              setAuctionResult(null)
              setRequest(current => current + 1)
            }}>Try again</button>
          </>
        )}
        {auctionResult?.data?.length === 0 && <p>No auctions yet.</p>}
        {auctionResult?.data?.length > 0 && (
          <ul className={styles.auctionList}>
            {auctionResult.data.map(auction => (
              <li key={auction.id}>
                <Link to={`/auctions/${auction.id}`}>{auction.name}</Link>
                <div className={styles.auctionMetadata}>
                  <span>{auction.sport}</span>
                  <span>{auction.status}</span>
                  <time dateTime={auction.created_at}>{createdDate.format(new Date(auction.created_at))}</time>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
