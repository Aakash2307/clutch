import { useEffect, useState } from 'react'
import { playerRoles } from '../lib/playerRoles.js'
import AuctionPhoto from '../components/AuctionPhoto.jsx'
import styles from './LiveLot.module.css'

function LotClock({ closesAt, serverNow }) {
  const [state, setState] = useState(null)

  useEffect(() => {
    if (!closesAt || !serverNow) return
    const received = Date.now()
    const duration = Date.parse(closesAt) - Date.parse(serverNow)
    const update = () => {
      const left = Math.max(0, duration - (Date.now() - received))
      setState({ seconds: Math.ceil(left / 1000), left, duration })
    }
    update()
    const interval = window.setInterval(update, 200)
    return () => window.clearInterval(interval)
  }, [closesAt, serverNow])

  if (!closesAt || !state) return null
  const { seconds, left, duration } = state
  const finalCall = seconds <= 5
  const shown = seconds === 0 ? 0 : finalCall ? seconds : seconds - 5
  const fraction = finalCall
    ? Math.min(1, left / 5000)
    : Math.min(1, Math.max(0, (left - 5000) / Math.max(1, duration - 5000)))

  return (
    <div className={styles.clock} data-final={finalCall}>
      <div className={styles.clockText}>
        <span>{seconds === 0 ? 'Closing lot' : finalCall ? 'Final call' : 'Bidding closes in'}</span>
        <strong key={finalCall ? shown : undefined}>{String(shown).padStart(2, '0')}<small>s</small></strong>
      </div>
      <div className={styles.clockBar} aria-hidden="true">
        <span style={{ transform: `scaleX(${fraction})` }} />
      </div>
    </div>
  )
}

function roleLine(player) {
  return `${playerRoles[player.role] ?? player.role}${player.jersey_number ? ` · #${player.jersey_number}` : ''}`
}

export default function LiveLot({ snapshot, formatMoney, children }) {
  const { current_player: player, next_player: next, last_result: result } = snapshot
  const status = snapshot.auction_status
  const dissolved = status === 'dissolved'
  const live = status === 'live'

  return (
    <div className={styles.board} data-status={status}>
      <div className={styles.current}>
        <div className={styles.header}>
          <span className={styles.tag}>
            {live && player && <i aria-hidden="true" />}
            {player ? (live ? 'On the block' : status === 'paused' ? 'Paused' : 'Current player') : 'Auction floor'}
          </span>
          {player && live && <LotClock closesAt={snapshot.lot_closes_at} serverNow={snapshot.server_now} />}
        </div>

        {player ? (
          <div className={styles.player} key={player.id}>
            <AuctionPhoto path={player.photo_path} alt={`Photo of ${player.name}`} className={styles.portrait} size={144} expiresIn={60} />
            <div className={styles.playerText}>
              <p className={styles.role}>{roleLine(player)}</p>
              <p className={styles.name}>{player.name}</p>
            </div>
          </div>
        ) : (
          <p className={styles.idle}>
            {dissolved ? 'Auction dissolved by the organiser' : status === 'completed' ? 'Auction complete' : 'Waiting to open the first lot'}
          </p>
        )}

        {player && (
          <div className={styles.bid} aria-live="polite">
            {snapshot.highest_bid == null ? (
              <>
                <span>Opening</span>
                <strong className={styles.noBid}>No bids yet</strong>
              </>
            ) : (
              <>
                <span>Highest bid</span>
                <strong key={snapshot.highest_bid}>{formatMoney(snapshot.highest_bid)}</strong>
                <em>{snapshot.highest_team}</em>
              </>
            )}
          </div>
        )}
        {children && <div className={styles.actions}>{children}</div>}
      </div>

      <div className={styles.side}>
        <div className={styles.next}>
          <h3>{dissolved ? 'Bidding ended' : 'Up next'}</h3>
          {dissolved ? (
            <p className={styles.meta}>Completed sales are preserved.</p>
          ) : next ? (
            <>
              <p className={styles.nextName}>{next.name}</p>
              <p className={styles.meta}>{roleLine(next)}</p>
            </>
          ) : <p className={styles.meta}>No more players in the queue.</p>}
        </div>
        {result && (
          <div className={styles.result} data-result={result.status} key={`${result.name}-${result.status}-${result.price}`}>
            <h3>Last lot</h3>
            <p className={styles.nextName}>{result.name}</p>
            <span className={styles.stamp}>{result.status === 'sold' ? 'Sold' : 'Unsold'}</span>
            {result.status === 'sold' && <p className={styles.meta}>{result.team} · {formatMoney(result.price)}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
