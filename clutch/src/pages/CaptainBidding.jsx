import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './DashboardPage.module.css'
import LiveLot from './LiveLot.jsx'
import { useLotPhase } from '../lib/lotClock.js'
import controls from './CustomBid.module.css'

export default function CaptainBidding({ team, formatMoney, refresh }) {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const player = team.current_player
  const live = team.auction_status === 'live'
  const completed = team.auction_status === 'completed'
  const dissolved = team.auction_status === 'dissolved'
  const clock = useLotPhase(team)
  const intro = clock?.phase === 'intro'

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

  function placeBid(amount, form) {
    if (!Number.isInteger(amount) || amount < team.next_bid || amount > team.purse_remaining) {
      setError(`Enter a whole-rupee bid between ${formatMoney(team.next_bid)} and ${formatMoney(team.purse_remaining)}.`)
      return
    }
    send('place_current_player_bid', { auction_id: team.auction_id, player_id: player.id, amount }, () => {
      form?.reset()
      setConfirmation('Bid placed.')
    })
  }

  if (!live && !completed && !dissolved && team.auction_status !== 'paused') return null

  return (
    <section className={styles.biddingPanel} aria-label="Live bidding">
      <LiveLot snapshot={team} formatMoney={formatMoney}>
      {!live ? (team.auction_status === 'paused' && <p>Bidding is paused by the organiser.</p>) : player ? (
        <>
          {intro ? <p className={styles.leading}>Get your paddle ready. Bidding opens in {clock.seconds}s at {formatMoney(team.next_bid)}.</p> :
            team.team_is_leading ? <p className={styles.leading}>Your team has the highest bid.</p> :
            team.next_bid > team.purse_remaining ? <p>The minimum bid is above your remaining purse.</p> : (
              <div className={controls.actions}>
                <button className={styles.bidButton} type="button" disabled={busy} onClick={() => placeBid(team.next_bid)}>
                  {busy ? 'Placing bid…' : `Bid ${formatMoney(team.next_bid)}`}
                </button>
                <form key={player.id} className={controls.form} onSubmit={event => {
                  event.preventDefault()
                  const form = event.currentTarget
                  placeBid(Number(new FormData(form).get('amount')), form)
                }}>
                  <label>
                    Custom bid amount (₹)
                    <input name="amount" type="number" inputMode="numeric" min={team.next_bid}
                      max={team.purse_remaining} step="1" placeholder={String(team.next_bid)} required disabled={busy} />
                  </label>
                  <button type="submit" disabled={busy}>Place custom bid</button>
                </form>
              </div>
            )}
        </>
      ) : (
        <>
          <p>Waiting for at least two captains to be ready. {team.ready_count} ready.</p>
          <button type="button" className={styles.bidButton} disabled={busy} onClick={() => send(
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
