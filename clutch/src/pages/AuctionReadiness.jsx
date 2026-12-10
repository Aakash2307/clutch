import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionDetailPage.module.css'

export default function AuctionReadiness({ auctionId, onReady }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function markReady() {
    if (busy) return
    setBusy(true)
    setError('')

    try {
      const { data, error: readyError } = await supabase.rpc('mark_auction_ready', { auction_id: auctionId })
      if (readyError) {
        setError(readyError.message)
      } else {
        onReady(data)
      }
    } catch {
      setError('Could not mark the auction ready. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`${styles.card} ${styles.readiness}`} aria-labelledby="auction-readiness">
      <div>
        <h2 id="auction-readiness">Prepare for bidding</h2>
        <p>Add all configured teams and at least one player. Marking the auction ready locks its settings.</p>
      </div>
      <button className={styles.teamPrimary} type="button" onClick={markReady} disabled={busy}>
        {busy ? 'Checking auction…' : 'Mark as ready'}
      </button>
      {error && <p className={styles.readinessError} role="alert">{error}</p>}
    </section>
  )
}
