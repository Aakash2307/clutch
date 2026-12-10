import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import LiveLot from './LiveLot.jsx'
import workspace from './AuctionDetailPage.module.css'
import styles from './PublicAuctionPage.module.css'

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const statusMessages = {
  draft: 'The auction has not started.',
  ready: 'Waiting for the organiser to start the auction.',
  paused: 'Bidding is paused.',
}

export default function PublicAuctionPage() {
  const { token } = useParams()
  const valid = /^[0-9a-f]{64}$/.test(token)
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(0)

  useEffect(() => {
    if (!valid || !supabase) return
    const controller = new AbortController()
    let timer

    async function refresh() {
      let delay = 3_000
      try {
        const { data, error } = await supabase.rpc('get_public_auction_view', { token })
          .abortSignal(controller.signal)
        if (controller.signal.aborted) return
        if (error) {
          setResult(previous => ({ token, data: previous?.token === token ? previous.data : null, error: true }))
        } else {
          setResult({ token, data, error: false })
          if (!data) return
          if (data.lot.auction_status === 'live') delay = 1_000
        }
      } catch {
        if (controller.signal.aborted) return
        setResult(previous => ({ token, data: previous?.token === token ? previous.data : null, error: true }))
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, delay)
    }

    refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [token, valid, request])

  const current = result?.token === token ? result : null
  const view = current?.data
  const status = view?.lot.auction_status

  if (status === 'completed') return <Navigate to="results" replace />

  return (
    <div className={workspace.page}>
      <header className={workspace.topBar}>
        <div className={workspace.container}>
          <Link to="/" className={workspace.wordmark}>CLUTCH</Link>
          <span className={styles.viewerLabel}>Spectator view</span>
        </div>
      </header>
      <main className={`${workspace.container} ${workspace.content}`}>
        <header className={workspace.auctionHeader}>
          <div>
            <h1>{view?.auction_name ?? 'Watch auction'}</h1>
            {view && <p className={workspace.sport}>{view.sport}</p>}
          </div>
          {status && <span className={workspace.status}>{status}</span>}
        </header>
        {(!valid || (current && !current.error && !view)) && (
          <p>This viewing link is unavailable. Ask the organiser for the current link.</p>
        )}
        {valid && (!supabase || current?.error) && (
          <p role="alert">Could not refresh the auction. {supabase && (
            <button type="button" className={workspace.secondaryButton} onClick={() => setRequest(value => value + 1)}>Try again</button>
          )}</p>
        )}
        {valid && supabase && !current && <p role="status">Loading auction…</p>}
        {view && (
          <>
            <LiveLot snapshot={view.lot} formatMoney={rupees.format}>
              {statusMessages[status] && <p>{statusMessages[status]}</p>}
            </LiveLot>
            {view.lot.current_player && (
              <section className={`${workspace.card} ${styles.bidHistory}`} aria-labelledby="recent-bids-heading">
                <h2 id="recent-bids-heading">Recent bids</h2>
                {view.recent_bids.length ? (
                  <ol>
                    {view.recent_bids.map(bid => <li key={bid.id}>
                      <span>{bid.team}</span>
                      <strong>{rupees.format(bid.amount)}</strong>
                    </li>)}
                  </ol>
                ) : <p>No bids on this player yet.</p>}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
