import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { playerRoles } from '../lib/playerRoles.js'
import AppBar from '../components/AppBar.jsx'
import LiveLot from './LiveLot.jsx'
import styles from './PublicAuctionPage.module.css'

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const statusMessages = {
  draft: 'The auction has not started.',
  ready: 'Waiting for the organiser to start the auction.',
  paused: 'Bidding is paused.',
}

const roleShort = { batter: 'BAT', bowler: 'BWL', 'all-rounder': 'AR', wicketkeeper: 'WK' }

function BidLadder({ bids }) {
  const top = bids[0]?.amount ?? 1
  return (
    <section className={styles.panel} aria-labelledby="recent-bids-heading">
      <div className={styles.panelHead}>
        <h2 id="recent-bids-heading">Bid ladder</h2>
        <span>{bids.length} {bids.length === 1 ? 'bid' : 'bids'}</span>
      </div>
      {bids.length ? (
        <ol className={styles.ladder}>
          {bids.map((bid, index) => (
            <li key={bid.id} data-top={index === 0 || undefined}>
              <span className={styles.ladderBar} style={{ transform: `scaleX(${bid.amount / top})` }} aria-hidden="true" />
              <span className={styles.ladderTeam}>{bid.team}</span>
              <strong>{rupees.format(bid.amount)}</strong>
            </li>
          ))}
        </ol>
      ) : <p className={styles.empty}>No bids on this player yet.</p>}
    </section>
  )
}

function AuctionTable({ teams, purse, squadSize, leader }) {
  return (
    <section className={styles.tableWrap} aria-labelledby="table-heading">
      <div className={styles.panelHead}>
        <h2 id="table-heading">Auction table</h2>
        <span>{teams.length} teams</span>
      </div>
      {teams.length === 0 ? <p className={styles.empty}>No teams yet.</p> : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Team</th>
                <th scope="col" className={styles.num}>Purse left</th>
                <th scope="col" className={`${styles.num} ${styles.extra}`}>Spent</th>
                <th scope="col" className={styles.num}>Squad</th>
                <th scope="col" className={styles.extra}>Signings</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team, index) => {
                const spent = purse ? Math.max(0, purse - team.purse_remaining) : null
                const share = purse ? team.purse_remaining / purse : null
                const leading = leader && team.name === leader
                return (
                  <tr key={team.id} data-leading={leading || undefined} style={{ animationDelay: `${index * 40}ms` }}>
                    <td className={styles.rank}>{String(index + 1).padStart(2, '0')}</td>
                    <th scope="row">
                      <div className={styles.teamCell}>
                      <span className={styles.badge} aria-hidden="true">{(team.short_name || team.name).slice(0, 3)}</span>
                      <span>
                        {team.name}
                        {leading && <em className={styles.leadTag}>Leading</em>}
                      </span>
                      </div>
                    </th>
                    <td className={styles.num}>
                      <strong key={team.purse_remaining} className={styles.purse}>{rupees.format(team.purse_remaining)}</strong>
                      {share !== null && (
                        <span className={styles.meter} aria-hidden="true"><span style={{ transform: `scaleX(${share})` }} /></span>
                      )}
                    </td>
                    <td className={`${styles.num} ${styles.muted} ${styles.extra}`}>{spent === null ? '—' : rupees.format(spent)}</td>
                    <td className={styles.num}>
                      {team.squad.length}{squadSize ? <span className={styles.muted}>/{squadSize}</span> : null}
                    </td>
                    <td className={styles.extra}>
                      {team.squad.length === 0 ? <span className={styles.muted}>—</span> : (
                        <ul className={styles.signings}>
                          {team.squad.map((player, playerIndex) => (
                            <li key={`${player.name}-${playerIndex}`} title={`${playerRoles[player.role] ?? player.role} · ${rupees.format(player.price)}`}>
                              <b>{roleShort[player.role] ?? '—'}</b>{player.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function PublicAuctionPage() {
  const { token } = useParams()
  const valid = /^[0-9a-f]{64}$/.test(token)
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(0)

  useEffect(() => {
    if (!valid || !supabase) return
    const controller = new AbortController()
    let timer

    async function refresh() {
      let delay = 3_000
      try {
        const { data, error } = await supabase.rpc('get_public_auction_view', { token })
          .abortSignal(controller.signal)
        if (controller.signal.aborted) return
        if (error) {
          setResult(previous => ({ token, data: previous?.token === token ? previous.data : null, error: true }))
        } else {
          setResult({ token, data, error: false })
          if (!data) return
          if (data.lot.auction_status === 'live') delay = 1_000
        }
      } catch {
        if (controller.signal.aborted) return
        setResult(previous => ({ token, data: previous?.token === token ? previous.data : null, error: true }))
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, delay)
    }

    refresh()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [token, valid, request])

  const current = result?.token === token ? result : null
  const view = current?.data
  const status = view?.lot.auction_status
  const tally = view?.tally
  const teams = Array.isArray(view?.teams) ? view.teams : null
  const leader = view?.lot.current_player ? view.lot.highest_team : null

  if (status === 'completed') return <Navigate to="results" replace />

  return (
    <div className={styles.page}>
      <AppBar label="Spectator" wide>
        {status === 'live' && <span className={styles.onAir}><i aria-hidden="true" /> On air</span>}
      </AppBar>

      <main className={styles.content}>
        <header className={styles.scoreboard}>
          <div className={styles.title}>
            <p className={styles.kicker}>{view ? view.sport : 'Live auction'}</p>
            <h1>{view?.auction_name ?? 'Watch auction'}</h1>
          </div>
          {status && (
            <dl className={styles.stats}>
              <div><dt>Status</dt><dd className={styles.status} data-status={status}>{status}</dd></div>
              {tally && <div><dt>Sold</dt><dd>{tally.sold}</dd></div>}
              {tally && <div><dt>Unsold</dt><dd>{tally.unsold}</dd></div>}
              {tally && <div><dt>In queue</dt><dd>{tally.remaining}</dd></div>}
            </dl>
          )}
        </header>

        {(!valid || (current && !current.error && !view)) && (
          <p className={styles.notice}>This viewing link is unavailable. Ask the organiser for the current link.</p>
        )}
        {valid && (!supabase || current?.error) && (
          <p className={styles.notice} role="alert">Could not refresh the auction. {supabase && (
            <button type="button" className={styles.retry} onClick={() => setRequest(value => value + 1)}>Try again</button>
          )}</p>
        )}
        {valid && supabase && !current && <p role="status" className={styles.loading}>Loading auction…</p>}

        {view && (
          <>
            <div className={styles.stage} data-has-bids={Boolean(view.lot.current_player) || undefined}>
              <LiveLot snapshot={view.lot} formatMoney={rupees.format}>
                {statusMessages[status] && <p className={styles.muted}>{statusMessages[status]}</p>}
              </LiveLot>
              {view.lot.current_player && <BidLadder bids={view.recent_bids} />}
            </div>
            {teams && (
              <AuctionTable teams={teams} purse={view.team_purse} squadSize={view.max_squad_size} leader={leader} />
            )}
          </>
        )}
      </main>
    </div>
  )
}
