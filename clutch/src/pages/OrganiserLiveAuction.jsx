import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import LiveLot from './LiveLot.jsx'
import styles from './AuctionDetailPage.module.css'

export default function OrganiserLiveAuction({ id, formatMoney, onStatus }) {
  const [snapshot, setSnapshot] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let timer

    async function refresh() {
      try {
        const { data, error } = await supabase.rpc('get_organiser_live_auction', { auction_id: id })
          .abortSignal(controller.signal)
        if (!controller.signal.aborted) {
          setError(Boolean(error))
          if (!error && data) {
            setSnapshot(data)
            onStatus(data.auction_status)
            if (data.auction_status === 'completed') return
          }
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 1_000)
    }

    refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [id, onStatus])

  return (
    <section className={styles.liveOverview} aria-label="Live auction">
      {error && <p className={styles.teamError} role="alert">Could not refresh the live auction. Retrying…</p>}
      {!snapshot && !error && <p role="status">Loading the live auction…</p>}
      {snapshot && <LiveLot snapshot={snapshot} formatMoney={formatMoney}>
        {snapshot.auction_status === 'live' && !snapshot.current_player && (
          <p>Waiting for two ready captains. {snapshot.ready_count} ready.</p>
        )}
        {snapshot.auction_status === 'paused' && <p>The auction is paused.</p>}
      </LiveLot>}
    </section>
  )
}
