import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { photoBucket } from '../lib/auctionPhotos.js'
import LiveLot from './LiveLot.jsx'
import styles from './AuctionDetailPage.module.css'
import controls from './OrganiserLiveAuction.module.css'

export default function OrganiserLiveAuction({ id, status, formatMoney, onStatus }) {
  const navigate = useNavigate()
  const [snapshot, setSnapshot] = useState(null)
  const [error, setError] = useState(false)
  const [pending, setPending] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (pending) return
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
            if (data.auction_status === 'completed' || data.auction_status === 'dissolved') return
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
  }, [id, onStatus, pending])

  async function runAction(endpoint, params = {}) {
    if (pending) return
    if (endpoint === 'dissolve_auction' && !window.confirm('Dissolve this auction permanently? Completed sales will be kept and the current lot will close without a sale.')) return

    setPending(true)
    setActionError('')
    setActionMessage('')
    try {
      const { data, error } = await supabase.rpc(endpoint, { auction_id: id, ...params })
      if (error) {
        setActionError(error.message)
      } else if (endpoint === 'copy_completed_auction') {
        navigate(`/auctions/${data}`)
      } else {
        onStatus(data)
        setSnapshot(null)
        if (endpoint === 'restart_auction_lot_countdown') setActionMessage('Countdown restarted. Existing bids are kept.')
      }
    } catch {
      setActionError('Could not update bidding. Try again.')
    } finally {
      setPending(false)
    }
  }

  async function deleteAuction() {
    if (pending || !window.confirm('Permanently delete this completed auction, including its teams, players, bids, results, and uploaded photos?')) return
    setPending(true)
    setDeleting(true)
    setActionError('')
    setActionMessage('')
    try {
      const { data: paths, error: prepareError } = await supabase.rpc('prepare_completed_auction_deletion', { auction_id: id })
      if (prepareError) throw new Error(prepareError.message)

      for (let offset = 0; offset < paths.length; offset += 100) {
        const { error } = await supabase.storage.from(photoBucket).remove(paths.slice(offset, offset + 100))
        if (error) throw new Error(error.message)
      }

      const { error } = await supabase.rpc('delete_completed_auction', { auction_id: id })
      if (error) throw new Error(error.message)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setActionError(error.message || 'Could not delete the auction. Try again.')
    } finally {
      setPending(false)
      setDeleting(false)
    }
  }

  const live = status === 'live'
  const paused = status === 'paused'
  const completed = status === 'completed'

  return (
    <section className={styles.liveOverview} aria-label="Live auction">
      {(live || paused) && (
        <div className={controls.bar} role="group" aria-labelledby="bidding-controls-heading">
          <div>
            <h2 id="bidding-controls-heading">Bidding controls</h2>
            {paused && <p>The countdown will continue when you resume.</p>}
          </div>
          <div className={styles.teamActions}>
            <button type="button" className={styles.teamPrimary} disabled={pending}
              onClick={() => runAction(live ? 'pause_auction' : 'resume_auction')}>
              {live ? 'Pause bidding' : 'Resume bidding'}
            </button>
            <button type="button" className={styles.secondaryButton}
              disabled={pending || !snapshot?.current_player}
              onClick={() => runAction('restart_auction_lot_countdown', { player_id: snapshot.current_player.id })}>
              Restart countdown
            </button>
            <button type="button" className={`${styles.secondaryButton} ${controls.dissolve}`} disabled={pending}
              onClick={() => runAction('dissolve_auction')}>Dissolve auction</button>
          </div>
        </div>
      )}
      {completed && (
        <div className={controls.bar}>
          <h2>Final results</h2>
          <div className={styles.teamActions}>
            <Link className={styles.teamPrimary} to={`/auctions/${id}/results`}>View final results</Link>
            <button type="button" className={`${styles.secondaryButton} ${controls.dissolve}`} disabled={pending}
              onClick={deleteAuction}>{deleting ? 'Deleting auction…' : 'Delete auction'}</button>
          </div>
        </div>
      )}
      {completed && (
        <div className={controls.restartOptions} role="group" aria-label="Restart auction">
          <section className={styles.card}>
            <h2>Start a fresh run</h2>
            <p>Copy all players, teams, and captain assignments into a new draft with reset purses. This auction stays in your history.</p>
            <button type="button" className={styles.teamPrimary} disabled={pending}
              onClick={() => runAction('copy_completed_auction')}>Start a fresh run</button>
          </section>
          <section className={styles.card}>
            <h2>Reopen unsold players</h2>
            <p>Continue this auction with unsold players, using the same squads and remaining purses.</p>
            <button type="button" className={styles.secondaryButton} disabled={pending}
              onClick={() => runAction('reopen_unsold_players')}>Reopen unsold players</button>
          </section>
        </div>
      )}
      {error && <p className={styles.teamError} role="alert">Could not refresh the live auction. Retrying…</p>}
      {actionError && <p className={styles.teamError} role="alert">{actionError}</p>}
      {actionMessage && <p role="status">{actionMessage}</p>}
      {!snapshot && !error && <p role="status">Loading the live auction…</p>}
      {snapshot && <LiveLot snapshot={snapshot} formatMoney={formatMoney} showNextPlayer>
        {live && !snapshot.current_player && (
          <p>Waiting for two ready captains. {snapshot.ready_count} ready.</p>
        )}
      </LiveLot>}
    </section>
  )
}
