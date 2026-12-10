import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

export default function AuctionSummaryPage() {
  const { id } = useParams()
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAuction() {
      try {
        const { data, error } = await supabase
          .from('auctions')
          .select('name, status')
          .eq('id', id)
          .abortSignal(controller.signal)
          .maybeSingle()
        if (!controller.signal.aborted) setResult({ id, data, error })
      } catch {
        if (!controller.signal.aborted) setResult({ id, error: true })
      }
    }

    loadAuction()
    return () => controller.abort()
  }, [id])

  return (
    <main className={styles.panel}>
      <Link to="/dashboard">Back to dashboard</Link>
      <h1>{result?.id === id && result.data ? result.data.name : 'Auction'}</h1>
      {result?.id !== id && <p role="status">Loading auction…</p>}
      {result?.id === id && result.error && <p role="alert">Could not load the auction. Refresh to try again.</p>}
      {result?.id === id && !result.error && (
        <p>{result.data ? `Status: ${result.data.status}` : 'Auction not found.'}</p>
      )}
    </main>
  )
}
