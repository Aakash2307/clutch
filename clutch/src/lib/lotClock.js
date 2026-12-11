import { useEffect, useState } from 'react'

export const introSeconds = 10
export const biddingSeconds = 20
export const warningSeconds = 15
export const finalSeconds = 5

// Phases of one lot, measured against the server clock:
//   intro   - player announced at base price; bidding opens when the intro ends
//   open    - bidding, more than 15 seconds left
//   warning - 15 seconds or less left
//   final   - 5 seconds or less left (final call)
//   closing - deadline reached, waiting for the server to settle the lot
export function phaseFor(snapshot, now) {
  if (snapshot?.auction_status !== 'live' || !snapshot.current_player || !snapshot.lot_closes_at) return null
  const opens = snapshot.bidding_opens_at ? Date.parse(snapshot.bidding_opens_at) : null
  const closes = Date.parse(snapshot.lot_closes_at)

  if (opens && now < opens) {
    const left = opens - now
    return { phase: 'intro', seconds: Math.ceil(left / 1000), fraction: Math.min(1, left / (introSeconds * 1000)) }
  }
  const left = Math.max(0, closes - now)
  const seconds = Math.ceil(left / 1000)
  const phase = seconds === 0 ? 'closing' : seconds <= finalSeconds ? 'final' : seconds <= warningSeconds ? 'warning' : 'open'
  return { phase, seconds, fraction: Math.min(1, left / (biddingSeconds * 1000)) }
}

// Returns the current phase, ticking every 200ms, corrected for the gap between
// the browser clock and the server clock reported in the snapshot.
export function useLotPhase(snapshot) {
  const [now, setNow] = useState(null)
  const serverNow = snapshot?.server_now
  const active = snapshot?.auction_status === 'live' && Boolean(snapshot.current_player)

  useEffect(() => {
    if (!active || !serverNow) return
    const offset = Date.parse(serverNow) - Date.now()
    const tick = () => setNow(Date.now() + offset)
    const first = window.setTimeout(tick, 0)
    const timer = window.setInterval(tick, 200)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [active, serverNow])

  return phaseFor(snapshot, now ?? (serverNow ? Date.parse(serverNow) : 0))
}
