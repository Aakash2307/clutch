import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionDetailPage.module.css'

export default function StartAuctionButton({ id, onStarted }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function start() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      const { data, error } = await supabase.rpc('start_auction', { auction_id: id })
      if (error) setError(error.message)
      else onStarted(data)
    } catch {
      setError('Could not start the auction. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className={`${styles.card} ${styles.readiness}`} aria-labelledby="start-auction">
      <div><h2 id="start-auction">Auction is ready</h2><p>The first player opens automatically when two captains are ready.</p></div>
      <button className={styles.teamPrimary} type="button" disabled={pending} onClick={start}>
        {pending ? 'Starting auction…' : 'Make auction live'}
      </button>
      {error && <p className={styles.readinessError} role="alert">{error}</p>}
    </section>
  )
}
