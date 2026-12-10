import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './DashboardPage.module.css'
import LiveLot from './LiveLot.jsx'

export default function CaptainBidding({ team, formatMoney, refresh }) {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const player = team.current_player
  const live = team.auction_status === 'live'
  const completed = team.auction_status === 'completed'
  const dissolved = team.auction_status === 'dissolved'

  useEffect(() => {
    if (!live || !ready || player) return

    async function renewReadiness() {
      if (document.visibilityState !== 'visible') return
      try {
        const { error } = await supabase.rpc('set_captain_ready', { auction_id: team.auction_id })
        if (!error) refresh()
      } catch {
        // The lease expires if the connection stays down.
      }
    }

    const timer = window.setInterval(renewReadiness, 15_000)
    return () => window.clearInterval(timer)
  }, [live, ready, player, team.auction_id, refresh])

  async function send(endpoint, params, success) {
    if (busy) return
    setBusy(true)
    setError('')
    setConfirmation('')
    try {
      const { error } = await supabase.rpc(endpoint, params)
      if (error) setError(error.message)
      else success()
      refresh()
    } catch {
      setError('Could not complete the request. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (!live && !completed && !dissolved && team.auction_status !== 'paused') return null

  return (
    <section className={styles.biddingPanel} aria-label="Live bidding">
      <h3>Live bidding</h3>
      <LiveLot snapshot={team} formatMoney={formatMoney}>
      {!live ? (team.auction_status === 'paused' && <p>Bidding is paused by the organiser.</p>) : player ? (
        <>
          {team.team_is_leading ? <p>Your team has the highest bid.</p> : (
            <button type="button" disabled={busy || team.next_bid > team.purse_remaining} onClick={() => send(
              'place_current_player_bid',
              { auction_id: team.auction_id, player_id: player.id, amount: team.next_bid },
              () => setConfirmation('Bid placed.'),
            )}>{busy ? 'Placing bid…' : `Bid ${formatMoney(team.next_bid)}`}</button>
          )}
          {!team.team_is_leading && team.next_bid > team.purse_remaining && <p>This bid is above your remaining purse.</p>}
        </>
      ) : (
        <>
          <p>Waiting for at least two captains to be ready. {team.ready_count} ready.</p>
          <button type="button" disabled={busy} onClick={() => send(
            'set_captain_ready', { auction_id: team.auction_id }, () => setReady(true),
          )}>{busy ? 'Checking in…' : ready ? 'Refresh my readiness' : 'Ready to bid'}</button>
        </>
      )}
      {confirmation && <p role="status">{confirmation}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      </LiveLot>
    </section>
  )
}
