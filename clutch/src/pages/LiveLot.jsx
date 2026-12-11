import { playerRoles } from '../lib/playerRoles.js'
import AuctionPhoto from '../components/AuctionPhoto.jsx'
import { useLotPhase } from '../lib/lotClock.js'
import styles from './LiveLot.module.css'

const phaseLabels = {
  open: 'Bidding open',
  warning: 'Going once',
  final: 'Final call',
  closing: 'Going… gone',
}

function LotClock({ clock }) {
  if (!clock || clock.phase === 'intro') return null
  return (
    <div className={styles.clock} data-phase={clock.phase}>
      <div className={styles.clockText}>
        <span>{phaseLabels[clock.phase]}</span>
        <strong key={clock.phase === 'open' ? undefined : clock.seconds}>{String(clock.seconds).padStart(2, '0')}<small>s</small></strong>
      </div>
      <div className={styles.clockBar} aria-hidden="true">
        <span style={{ transform: `scaleX(${clock.fraction})` }} />
      </div>
    </div>
  )
}

function Intro({ clock, basePrice, formatMoney }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius
  return (
    <div className={styles.intro} role="status">
      <div className={styles.introText}>
        <span className={styles.introKicker}>Coming up · base price</span>
        <strong>{basePrice != null ? formatMoney(basePrice) : '—'}</strong>
        <span>Bidding opens in {clock.seconds}s</span>
      </div>
      <svg className={styles.ring} viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r={radius} className={styles.ringTrack} />
        <circle cx="40" cy="40" r={radius} className={styles.ringFill}
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - clock.fraction)} />
        <text x="40" y="40" dominantBaseline="central" textAnchor="middle" key={clock.seconds}>{clock.seconds}</text>
      </svg>
    </div>
  )
}

function Warning({ clock }) {
  if (!clock || !['warning', 'final', 'closing'].includes(clock.phase)) return null
  const text = clock.phase === 'warning' ? '15 seconds — going once' : clock.phase === 'final' ? 'Final call — going twice' : 'Going… gone'
  return <p className={styles.warning} data-phase={clock.phase} key={clock.phase} role="status">{text}</p>
}

function roleLine(player) {
  return `${playerRoles[player.role] ?? player.role}${player.jersey_number ? ` · #${player.jersey_number}` : ''}`
}

export default function LiveLot({ snapshot, formatMoney, children }) {
  const { current_player: player, next_player: next, last_result: result } = snapshot
  const status = snapshot.auction_status
  const dissolved = status === 'dissolved'
  const live = status === 'live'
  const clock = useLotPhase(snapshot)
  const intro = clock?.phase === 'intro'

  return (
    <div className={styles.board} data-status={status} data-phase={clock?.phase}>
      <div className={styles.current}>
        <div className={styles.header}>
          <span className={styles.tag}>
            {live && player && <i aria-hidden="true" />}
            {player ? (live ? (intro ? 'Coming up' : 'On the block') : status === 'paused' ? 'Paused' : 'Current player') : 'Auction floor'}
          </span>
          {player && live && <LotClock clock={clock} />}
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

        {intro && <Intro clock={clock} basePrice={snapshot.base_price} formatMoney={formatMoney} />}
        <Warning clock={clock} />
        {player && !intro && (
          <div className={styles.bid} aria-live="polite">
            {snapshot.highest_bid == null ? (
              <>
                <span>{snapshot.base_price != null ? `Base price ${formatMoney(snapshot.base_price)}` : 'Opening'}</span>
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
