import AuctionPhoto from './AuctionPhoto.jsx'
import { playerRoles } from '../lib/playerRoles.js'
import styles from './AuctionFloor.module.css'

const roleShort = { batter: 'BAT', bowler: 'BWL', 'all-rounder': 'AR', wicketkeeper: 'WK' }
const maxSeatsShown = 16

function initials(name) {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

export function Portrait({ path, name, size = 'md' }) {
  return (
    <span className={styles.portrait} data-size={size}>
      <span className={styles.initials} aria-hidden="true">{initials(name)}</span>
      <AuctionPhoto path={path} alt={name ? `Photo of ${name}` : ''} className={styles.photo} size={96} expiresIn={600} />
    </span>
  )
}

function Seat({ player, formatMoney, fresh }) {
  return (
    <li className={styles.seat} data-fresh={fresh || undefined}>
      <Portrait path={player.photo_path} name={player.name} size="sm" />
      <span className={styles.seatText}>
        <strong>{player.name}</strong>
        <span>{roleShort[player.role] ?? playerRoles[player.role] ?? player.role}{player.jersey_number ? ` · #${player.jersey_number}` : ''}</span>
      </span>
      <span className={styles.ticket}>
        Sold{player.sale_price != null && formatMoney ? ` · ${formatMoney(player.sale_price)}` : ''}
      </span>
    </li>
  )
}

function TeamTable({ team, index, squadSize, teamPurse, leading, leadingBid, justSigned, formatMoney }) {
  const players = team.players ?? []
  const empty = squadSize ? Math.max(0, Math.min(squadSize, maxSeatsShown) - players.length) : 0
  const share = teamPurse && team.purse_remaining != null ? team.purse_remaining / teamPurse : null
  const paddle = String(index + 1).padStart(2, '0')

  return (
    <article className={styles.table} data-leading={leading || undefined} style={{ animationDelay: `${index * 70}ms` }}
      aria-labelledby={`floor-team-${team.id}`}>
      <div className={styles.top}>
        <div className={styles.cloth}>
          <div className={styles.tent}>
            <span className={styles.tentBack} aria-hidden="true" />
            <h3 id={`floor-team-${team.id}`}>{team.name}</h3>
          </div>

          <div className={styles.paddle} aria-hidden="true">
            <span className={styles.paddleFace}>{paddle}</span>
            <span className={styles.paddleHandle} />
          </div>

          {leading && (
            <p className={styles.bidCall} key={leadingBid}>Paddle up · {formatMoney && leadingBid != null ? formatMoney(leadingBid) : 'leading'}</p>
          )}

          <dl className={styles.scorecard}>
            {team.purse_remaining != null && (
              <div>
                <dt>Purse left</dt>
                <dd key={team.purse_remaining} className={styles.purse}>{formatMoney ? formatMoney(team.purse_remaining) : team.purse_remaining}</dd>
                {share !== null && <span className={styles.meter} aria-hidden="true"><span style={{ transform: `scaleX(${share})` }} /></span>}
              </div>
            )}
            <div>
              <dt>Squad</dt>
              <dd>{players.length}{squadSize ? <small>/{squadSize}</small> : null}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className={styles.captain}>
        <Portrait path={team.captain_photo_path} name={team.captain_name || team.name} size="lg" />
        <div>
          <span className={styles.captainTag}>Captain{team.captain_jersey_number != null && ` · #${team.captain_jersey_number}`}</span>
          <strong>{team.captain_name || 'To be confirmed'}</strong>
        </div>
      </div>

      {justSigned && <p className={styles.signed} key={justSigned}>Just signed · {justSigned}</p>}

      <ul className={styles.seats} aria-label={`${team.name} squad`}>
        {players.map(player => (
          <Seat key={player.id} player={player} formatMoney={formatMoney} fresh={player.name === justSigned} />
        ))}
        {Array.from({ length: empty }, (_, seat) => (
          <li key={`empty-${seat}`} className={styles.emptySeat} aria-hidden="true"><span /></li>
        ))}
      </ul>
      {players.length === 0 && <p className={styles.noSignings}>No signings yet</p>}
    </article>
  )
}

export function UnsoldBoard({ players }) {
  if (!players?.length) return null
  return (
    <section className={styles.unsold} aria-labelledby="unsold-board">
      <div className={styles.unsoldHead}>
        <h2 id="unsold-board">Unsold</h2>
        <span>{players.length} {players.length === 1 ? 'player' : 'players'}</span>
      </div>
      <ul>
        {players.map((player, index) => (
          <li key={player.id} style={{ '--tilt': `${(index % 3 - 1) * 1.4}deg` }}>
            <Portrait path={player.photo_path} name={player.name} size="sm" />
            <span className={styles.seatText}>
              <strong>{player.name}</strong>
              <span>{playerRoles[player.role] ?? player.role}</span>
            </span>
            <span className={styles.unsoldStamp}>Unsold</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function AuctionFloor({ teams, squadSize, teamPurse, leader, leadingBid, lastResult, formatMoney, title = 'The floor' }) {
  const signedTo = lastResult?.status === 'sold' ? lastResult.team : null
  return (
    <section className={styles.floor} aria-labelledby="floor-heading">
      <div className={styles.floorHead}>
        <h2 id="floor-heading">{title}</h2>
        <span>{teams.length} {teams.length === 1 ? 'table' : 'tables'}</span>
      </div>
      {teams.length === 0 ? <p className={styles.noSignings}>No teams yet.</p> : (
        <div className={styles.grid}>
          {teams.map((team, index) => (
            <TeamTable key={team.id} team={team} index={index} squadSize={squadSize} teamPurse={teamPurse}
              leading={Boolean(leader) && team.name === leader} leadingBid={leadingBid}
              justSigned={signedTo === team.name ? lastResult.name : null} formatMoney={formatMoney} />
          ))}
        </div>
      )}
    </section>
  )
}
