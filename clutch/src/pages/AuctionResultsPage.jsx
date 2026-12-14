import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AppBar from '../components/AppBar.jsx'
import CompletedResultsEditor from './CompletedResultsEditor.jsx'
import AuctionFloor, { UnsoldBoard } from '../components/AuctionFloor.jsx'
import { playerRoles } from '../lib/playerRoles.js'
import { downloadTeamResult } from '../lib/downloadTeamResult.js'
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

function Highlights({ results, showPrices }) {
  const signed = results.teams.flatMap(team => team.players.map(player => ({ ...player, team: team.name })))
  const spent = signed.reduce((total, player) => total + (player.sale_price ?? 0), 0)
  const top = showPrices ? signed.filter(player => player.sale_price > 0).sort((a, b) => b.sale_price - a.sale_price)[0] : null
  return (
    <>
      <dl className={styles.stats}>
        <div><dt>Teams</dt><dd>{results.teams.length}</dd></div>
        <div><dt>Signed</dt><dd className={styles.sold}>{signed.length}</dd></div>
        <div><dt>Unsold</dt><dd className={styles.unsold}>{results.unsold.length}</dd></div>
        {showPrices && <div><dt>Total spend</dt><dd>{rupees.format(spent)}</dd></div>}
      </dl>
      {top && (
        <p className={styles.topBuy}>
          <span>Top buy</span>
          <strong>{top.name}</strong>
          <em>{playerRoles[top.role] ?? top.role} · {top.team} · {rupees.format(top.sale_price)}</em>
        </p>
      )}
    </>
  )
}

function TeamCardDownloads({ auctionName, teams }) {
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')

  async function download(team, showPrices) {
    setDownloading(true)
    setError('')
    try {
      await downloadTeamResult(auctionName, team, showPrices)
    } catch {
      setError('Could not download the team card. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <section className={styles.downloads} aria-labelledby="team-card-downloads">
      <h2 id="team-card-downloads">Download team cards</h2>
      <ul className={styles.downloadList}>
        {teams.map(team => (
          <li key={team.id}>
            <h3>{team.name}</h3>
            <div className={styles.downloadActions}>
              <button type="button" disabled={downloading} onClick={() => download(team, true)}
                aria-label={`Download ${team.name} card with prices`}>With prices</button>
              <button type="button" disabled={downloading} onClick={() => download(team, false)}
                aria-label={`Download ${team.name} squad card without prices`}>Squad only</button>
            </div>
          </li>
        ))}
      </ul>
      {downloading && <p role="status">Preparing team card…</p>}
      {error && <p role="alert">{error}</p>}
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
      <AppBar label={spectator ? 'Spectator' : audience === 'captain' ? 'Captain' : 'Organiser'} wide>
        <Link to={back}>{spectator ? 'Home' : audience === 'captain' ? 'Captain dashboard' : 'Auction overview'}</Link>
      </AppBar>
      <main className={styles.main}>
        <header className={styles.title}>
          <div>
            <p className={styles.kicker}>{results ? `${results.sport} · Final results` : 'Final results'}</p>
            <h1>{results?.auction_name ?? 'Final auction results'}</h1>
          </div>
          <span className={styles.gavel} aria-hidden="true">Gavel down</span>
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
            <Highlights results={results} showPrices={!spectator} />
            {audience === 'organiser' && results.teams.length > 0 && (
              <>
                <CompletedResultsEditor key={resource} auctionId={resource} results={results}
                  onSave={data => setResponse(previous => previous?.resource === resource && previous.audience === audience
                    ? { resource, audience, data, error: null } : previous)} />
                <TeamCardDownloads key={resource} auctionName={results.auction_name} teams={results.teams} />
              </>
            )}
            <AuctionFloor title={audience === 'captain' ? 'Your table' : 'Final tables'} teams={results.teams}
              squadSize={results.max_squad_size} teamPurse={results.team_purse}
              formatMoney={spectator ? null : rupees.format} />
            <UnsoldBoard players={results.unsold} />
          </>
        )}
      </main>
    </div>
  )
}
