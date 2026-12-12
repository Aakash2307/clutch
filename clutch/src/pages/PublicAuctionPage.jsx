import { useEffect, useRef, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import AppBar from '../components/AppBar.jsx'
import AuctionFloor, { UnsoldBoard } from '../components/AuctionFloor.jsx'
import LiveLot from './LiveLot.jsx'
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

function BidLadder({ bids, tvMode }) {
  const top = bids[0]?.amount ?? 1
  const visibleBids = tvMode ? bids.slice(0, 5) : bids
  return (
    <section className={styles.panel} aria-labelledby="recent-bids-heading">
      <div className={styles.panelHead}>
        <h2 id="recent-bids-heading">Bid ladder</h2>
        <span>{visibleBids.length < bids.length && `${visibleBids.length} of `}{bids.length} {bids.length === 1 ? 'bid' : 'bids'}</span>
      </div>
      {bids.length ? (
        <ol className={styles.ladder}>
          {visibleBids.map((bid, index) => (
            <li key={bid.id} data-top={index === 0 || undefined}>
              <span className={styles.ladderBar} style={{ transform: `scaleX(${bid.amount / top})` }} aria-hidden="true" />
              <span className={styles.ladderTeam}>{bid.team}</span>
              <strong>{rupees.format(bid.amount)}</strong>
            </li>
          ))}
        </ol>
      ) : <p className={styles.empty}>No bids on this player yet.</p>}
    </section>
  )
}

export default function PublicAuctionPage() {
  const { token } = useParams()
  const valid = /^[0-9a-f]{64}$/.test(token)
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(0)
  const [tvMode, setTvMode] = useState(false)
  const screenRef = useRef(null)
  const enteredFullscreen = useRef(false)

  useEffect(() => {
    function syncFullscreen() {
      if (screenRef.current && document.fullscreenElement === screenRef.current) {
        enteredFullscreen.current = true
      } else if (enteredFullscreen.current) {
        enteredFullscreen.current = false
        setTvMode(false)
      }
    }

    function exitOnEscape(event) {
      if (event.key === 'Escape' && !document.fullscreenElement) setTvMode(false)
    }

    document.addEventListener('fullscreenchange', syncFullscreen)
    document.addEventListener('keydown', exitOnEscape)
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen)
      document.removeEventListener('keydown', exitOnEscape)
    }
  }, [])

  async function toggleTvMode() {
    if (tvMode) {
      setTvMode(false)
      if (document.fullscreenElement === screenRef.current) {
        await document.exitFullscreen().catch(() => setTvMode(true))
      }
      return
    }

    setTvMode(true)
    await screenRef.current?.requestFullscreen?.().catch(() => {})
  }

  useEffect(() => {
    if (!valid || !supabase) return
    const controller = new AbortController()
    let timer
    let watchingLive = false

    async function refresh() {
      let delay = 3_000
      try {
        const { data, error } = await supabase.rpc('get_public_auction_view', { token })
          .abortSignal(controller.signal)
        if (controller.signal.aborted) return
        if (error) {
          setResult(previous => ({ token, data: previous?.token === token ? previous.data : null, error: true }))
        } else {
          const finalReplay = watchingLive && data?.lot.auction_status === 'completed'
            && data.lot.last_result?.final_bids?.length > 0
          setResult({ token, data, error: false, finalReplay })
          if (!data) return
          if (data.lot.auction_status === 'completed') {
            if (finalReplay) {
              timer = window.setTimeout(() => setResult({ token, data, error: false }), 3_000)
            }
            return
          }
          if (data.lot.auction_status === 'live') {
            watchingLive = true
            delay = 1_000
          }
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
  const tally = view?.tally
  const teams = Array.isArray(view?.teams) ? view.teams : null
  const leader = view?.lot.current_player ? view.lot.highest_team : null

  if (status === 'completed' && !current.finalReplay) return <Navigate to="results" replace />

  return (
    <div className={styles.page} data-tv={tvMode || undefined} ref={screenRef}>
      <AppBar label="Spectator" wide>
        {status === 'live' && <span className={styles.onAir}><i aria-hidden="true" /> On air</span>}
        {view && (
          <button type="button" className={styles.tvButton} onClick={toggleTvMode}>
            {tvMode ? 'Exit TV mode' : 'Watch in full screen'}
          </button>
        )}
      </AppBar>

      <main className={styles.content}>
        <header className={styles.scoreboard}>
          <div className={styles.title}>
            <p className={styles.kicker}>{view ? view.sport : 'Live auction'}</p>
            <h1>{view?.auction_name ?? 'Watch auction'}</h1>
          </div>
          {status && (
            <dl className={styles.stats}>
              <div><dt>Status</dt><dd className={styles.status} data-status={status}>{status}</dd></div>
              {tally && <div><dt>Sold</dt><dd>{tally.sold}</dd></div>}
              {tally && <div><dt>Unsold</dt><dd>{tally.unsold}</dd></div>}
              {tally && <div><dt>In queue</dt><dd>{tally.remaining}</dd></div>}
            </dl>
          )}
        </header>

        {(!valid || (current && !current.error && !view)) && (
          <p className={styles.notice}>This viewing link is unavailable. Ask the organiser for the current link.</p>
        )}
        {valid && (!supabase || current?.error) && (
          <p className={styles.notice} role="alert">Could not refresh the auction. {supabase && (
            <button type="button" className={styles.retry} onClick={() => setRequest(value => value + 1)}>Try again</button>
          )}</p>
        )}
        {valid && supabase && !current && <p role="status" className={styles.loading}>Loading auction…</p>}

        {view && (
          <>
            <div className={styles.stage} data-has-bids={Boolean(view.lot.current_player) || undefined}>
              <LiveLot snapshot={view.lot} formatMoney={rupees.format} presentation={tvMode}>
                {statusMessages[status] && <p className={styles.muted}>{statusMessages[status]}</p>}
              </LiveLot>
              {view.lot.current_player && <BidLadder bids={view.recent_bids} tvMode={tvMode} />}
            </div>
            {!tvMode && teams && (
              <AuctionFloor teams={teams} squadSize={view.max_squad_size} teamPurse={view.team_purse}
                leader={leader} leadingBid={view.lot.highest_bid} lastResult={view.lot.last_result} formatMoney={rupees.format} />
            )}
            {!tvMode && <UnsoldBoard players={view.unsold} />}
          </>
        )}
      </main>
    </div>
  )
}
