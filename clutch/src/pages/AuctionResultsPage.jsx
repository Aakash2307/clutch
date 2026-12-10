import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { playerRoles } from '../lib/playerRoles.js'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionResultsPage.module.css'

const endpoints = {
  organiser: 'get_organiser_auction_results',
  captain: 'get_captain_auction_results',
  spectator: 'get_public_auction_results',
}
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
})

function TeamResultCard({ team, showPrices }) {
  return (
    <section className={styles.card} aria-labelledby={`results-team-${team.id}`}>
      <header className={styles.cardHeader}>
        <p className={styles.captain}>Captain <strong>{team.captain_name || 'Name pending'}</strong></p>
        <h2 id={`results-team-${team.id}`}>{team.name}</h2>
      </header>
      <div className={styles.squadHeading}>
        <h3>Signed players</h3>
        <span>{team.players.length}</span>
      </div>
      {team.players.length ? (
        <ul className={styles.squad}>
          {team.players.map(player => (
            <li key={player.id}>
              <div>
                <strong>{player.name}</strong>
                <span className={styles.playerMeta}>
                  {playerRoles[player.role] ?? player.role}{player.jersey_number && ` · Jersey #${player.jersey_number}`}
                </span>
              </div>
              {showPrices && player.sale_price != null && <strong className={styles.price}>{rupees.format(player.sale_price)}</strong>}
            </li>
          ))}
        </ul>
      ) : <p className={styles.empty}>No players signed.</p>}
    </section>
  )
}

export default function AuctionResultsPage({ audience }) {
  const { id, token } = useParams()
  const spectator = audience === 'spectator'
  const back = spectator ? '/' : audience === 'captain' ? '/captain' : `/auctions/${id}`
  const resource = spectator ? token : id
  const [response, setResponse] = useState(null)
  const [retry, setRetry] = useState(0)
  const valid = !spectator || /^[0-9a-f]{64}$/.test(token)

  useEffect(() => {
    if (!supabase || !valid) return
    const controller = new AbortController()

    async function load() {
      try {
        const params = spectator ? { token: resource } : { auction_id: resource }
        const { data, error } = await supabase.rpc(endpoints[audience], params).abortSignal(controller.signal)
        if (!controller.signal.aborted) setResponse({ resource, audience, data, error })
      } catch {
        if (!controller.signal.aborted) setResponse({ resource, audience, error: true })
      }
    }

    load()
    return () => controller.abort()
  }, [resource, audience, spectator, valid, retry])

  const current = response?.resource === resource && response?.audience === audience ? response : null
  const results = current?.data
  const canLoad = supabase && valid

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <Link className={styles.brand} to="/">CLUTCH</Link>
          <Link to={back}>{spectator ? 'Home' : audience === 'captain' ? 'Captain dashboard' : 'Auction overview'}</Link>
        </div>
      </header>
      <main className={styles.main}>
        <header className={styles.title}>
          {results && <p>{results.auction_name}</p>}
          <h1>Final auction results</h1>
        </header>
        {canLoad && !current && <p role="status">Loading results…</p>}
        {(!valid || (current && !results && !current.error)) && <p>Results are unavailable for this auction.</p>}
        {(!supabase || current?.error) && (
          <p role="alert">Could not load results. {supabase && <button type="button" className={styles.retry} onClick={() => {
            setResponse(null)
            setRetry(value => value + 1)
          }}>Try again</button>}</p>
        )}
        {results && (
          <>
            <div className={styles.grid}>
              {results.teams.map(team => <TeamResultCard key={team.id} team={team} showPrices={!spectator} />)}
              {results.teams.length === 0 && <p>No teams to display.</p>}
            </div>
            {results.unsold.length > 0 && (
              <section className={styles.unsold} aria-labelledby="unsold-players">
                <h2 id="unsold-players">Unsold players</h2>
                <ul>{results.unsold.map(player => <li key={player.id}>{player.name}</li>)}</ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
