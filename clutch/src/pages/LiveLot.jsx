import { playerRoles } from '../lib/playerRoles.js'
import AuctionPhoto from '../components/AuctionPhoto.jsx'
import { Portrait } from '../components/AuctionFloor.jsx'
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

function PlayerReveal({ player }) {
  const initials = player.name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('')
  const jersey = player.jersey_number

  return (
    <div className={styles.player}>
      <div className={styles.revealCards}>
        <div className={styles.photoCard}>
          <span className={styles.initials} aria-hidden="true">{initials}</span>
          <AuctionPhoto path={player.photo_path} alt={`Photo of ${player.name}`} className={styles.portrait} size={480} expiresIn={60} />
          <div className={styles.playerText}>
            <p className={styles.role}>{playerRoles[player.role] ?? player.role}</p>
            <p className={styles.name}>{player.name}</p>
          </div>
        </div>
        <div className={styles.jerseyCard} data-jersey={jersey ? 'assigned' : 'missing'}>
          <span className={styles.jerseyLabel}>Jersey number</span>
          <div className={styles.jerseyGraphic}>
            <strong>{jersey || '—'}</strong>
          </div>
          {!jersey && <span className={styles.jerseyStatus}>Unassigned</span>}
        </div>
      </div>
    </div>
  )
}

function LastLot({ result, formatMoney }) {
  const replay = result.status === 'sold' && result.final_bids?.length > 0
  const endDelay = replay ? result.final_bids.length * 340 : 0

  return (
    <section className={styles.result} data-result={result.status} aria-label="Last lot">
      <h3>{replay ? 'Final Paddle Replay' : 'Last lot'}</h3>
      {replay && (
        <ol className={styles.replayBids} aria-label="Final bids in order">
          {result.final_bids.map((bid, index) => (
            <li key={bid.id} data-winning={index === result.final_bids.length - 1}
              style={{ '--replay-delay': `${index * 340}ms` }}>
              <span>{bid.team}</span>
              <strong>{formatMoney(bid.amount)}</strong>
            </li>
          ))}
        </ol>
      )}
      <div className={styles.replaySale} data-replay={replay || undefined}
        style={{ '--replay-delay': `${endDelay}ms` }}>
        {replay && (
          <div className={styles.replayPortrait}>
            <Portrait path={result.photo_path} name={result.name} size="lg" />
            <span className={styles.stamp} aria-hidden="true">Sold</span>
          </div>
        )}
        <div role="status">
          <p className={styles.nextName}>{result.name}</p>
          <span className={replay ? styles.srOnly : styles.stamp}>{result.status === 'sold' ? 'Sold' : 'Unsold'}</span>
          {result.status === 'sold' && (
            <p className={styles.replayWinner}>
              {replay && <i className={styles.replayPaddle} aria-hidden="true" />}
              <span>{result.team} · {formatMoney(result.price)}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export default function LiveLot({ snapshot, formatMoney, showNextPlayer = false, presentation = false, children }) {
  const { current_player: player, next_player: next, last_result: result } = snapshot
  const status = snapshot.auction_status
  const dissolved = status === 'dissolved'
  const live = status === 'live'
  const clock = useLotPhase(snapshot)
  const intro = clock?.phase === 'intro'

  return (
    <div className={styles.board} data-status={status} data-phase={clock?.phase} data-presentation={presentation || undefined}>
      <div className={styles.current}>
        <div className={styles.header}>
          <span className={styles.tag}>
            {live && player && <i aria-hidden="true" />}
            {player ? (live ? (intro ? 'Coming up' : 'On the block') : status === 'paused' ? 'Paused' : 'Current player') : 'Auction floor'}
          </span>
          {player && live && <LotClock clock={clock} />}
        </div>

        {player ? (
          <>
            <p className={styles.rotateHint}>Rotate your phone for the landscape view.</p>
            <PlayerReveal key={player.id} player={player} />
          </>
        ) : (
          <p className={styles.idle}>
            {dissolved ? 'Auction dissolved by the organiser' : status === 'completed' ? 'Auction complete' : 'Waiting to open the first lot'}
          </p>
        )}

        <div className={styles.lotDetails}>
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
      </div>

      {(showNextPlayer || result) && <div className={styles.side}>
        {showNextPlayer && <div className={styles.next}>
          <h3>{dissolved ? 'Bidding ended' : 'Up next'}</h3>
          {dissolved ? (
            <p className={styles.meta}>Completed sales are preserved.</p>
          ) : next ? (
            <>
              <p className={styles.nextName}>{next.name}</p>
              <p className={styles.meta}>{roleLine(next)}</p>
            </>
          ) : <p className={styles.meta}>No more players in the queue.</p>}
        </div>}
        {result && (
          <LastLot key={`${result.id ?? result.name}-${result.resolved_at ?? result.status}-${result.price}`}
            result={result} formatMoney={formatMoney} />
        )}
      </div>}
    </div>
  )
}
