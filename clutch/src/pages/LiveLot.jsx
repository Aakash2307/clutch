import { useEffect, useState } from 'react'
import { playerRoles } from '../lib/playerRoles.js'
import styles from './LiveLot.module.css'

function LotClock({ closesAt, serverNow }) {
  const [seconds, setSeconds] = useState(null)

  useEffect(() => {
    if (!closesAt || !serverNow) return
    const received = Date.now()
    const duration = Date.parse(closesAt) - Date.parse(serverNow)
    const update = () => setSeconds(Math.max(0, Math.ceil((duration - (Date.now() - received)) / 1000)))
    update()
    const interval = window.setInterval(update, 200)
    return () => window.clearInterval(interval)
  }, [closesAt, serverNow])

  if (!closesAt || seconds === null) return null
  const finalCall = seconds <= 5

  return (
    <div className={styles.clock} data-final={finalCall}>
      <span>{seconds === 0 ? 'Closing lot' : finalCall ? 'Final call' : 'Bidding closes in'}</span>
      <strong>{seconds === 0 ? '00' : String(finalCall ? seconds : seconds - 5).padStart(2, '0')}s</strong>
    </div>
  )
}

export default function LiveLot({ snapshot, formatMoney, children }) {
  const { current_player: player, next_player: next, last_result: result } = snapshot
  const dissolved = snapshot.auction_status === 'dissolved'

  return (
    <div className={styles.board}>
      <div className={styles.current}>
        <div className={styles.header}>
          <div>
            <h3>Current player</h3>
            {player ? (
              <>
                <p className={styles.player}>{player.name}</p>
                <p className={styles.meta}>{playerRoles[player.role] ?? player.role}{player.jersey_number && ` · Jersey #${player.jersey_number}`}</p>
              </>
            ) : (
              <p className={styles.meta}>
                {dissolved ? 'Auction dissolved by the organiser' : snapshot.auction_status === 'completed' ? 'Auction complete' : 'Waiting to open the first lot'}
              </p>
            )}
          </div>
          {player && snapshot.auction_status === 'live' && <LotClock closesAt={snapshot.lot_closes_at} serverNow={snapshot.server_now} />}
        </div>
        {player && (
          <p className={styles.bid}>
            {snapshot.highest_bid == null
              ? 'No bids yet'
              : `Highest bid ${formatMoney(snapshot.highest_bid)} · ${snapshot.highest_team}`}
          </p>
        )}
        {children}
      </div>
      <div className={styles.upcoming}>
        {!dissolved && <h3>Coming up next</h3>}
        {dissolved ? (
          <p className={styles.meta}>Bidding has ended. Completed sales are preserved.</p>
        ) : next ? (
          <>
            <p className={styles.nextPlayer}>{next.name}</p>
            <p className={styles.meta}>{playerRoles[next.role] ?? next.role}{next.jersey_number && ` · Jersey #${next.jersey_number}`}</p>
          </>
        ) : <p className={styles.meta}>No more players in the queue.</p>}
        {result && (
          <div className={styles.result}>
            <h3>Last result</h3>
            <p>{result.name} · {result.status === 'sold' ? `Sold to ${result.team} for ${formatMoney(result.price)}` : 'Unsold'}</p>
          </div>
        )}
      </div>
    </div>
  )
}
