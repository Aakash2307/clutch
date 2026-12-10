import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import AppBar from '../components/AppBar.jsx'
import styles from './DashboardPage.module.css'
import CaptainBidding from './CaptainBidding.jsx'
import { playerRoles } from '../lib/playerRoles.js'

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export default function CaptainDashboardPage({ email }) {
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(0)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const refresh = useCallback(() => setRequest(value => value + 1), [])

  useEffect(() => {
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    let timer

    async function loadTeams() {
      let delay = 4_000
      try {
        const { data, error } = await supabase.rpc('get_captain_dashboard').abortSignal(controller.signal)
        if (!controller.signal.aborted) {
          setResult(error ? previous => ({ ...previous, error }) : { teams: data, error: null })
          if (data?.some(team => team.auction_status === 'live')) delay = 1_000
        }
      } catch {
        if (!controller.signal.aborted) setResult(previous => ({ ...previous, error: true }))
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(() => {
          if (document.visibilityState === 'visible') loadTeams()
          else refresh()
        }, delay)
      }
    }

    loadTeams()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [request, refresh])

  async function signOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) setSignOutError(error.message)
    } catch {
      setSignOutError('Could not sign out. Try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className={styles.page}>
      <AppBar home="/captain" label="Captain">
        <span>{email}</span>
        <button type="button" onClick={signOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </AppBar>
      <main className={`${styles.container} ${styles.content}`}>
        {signOutError && <p className={styles.error} role="alert">{signOutError}</p>}
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.kicker}>Captain</p>
            <h1>Your teams</h1>
          </div>
        </header>
        {!result && <p role="status">Loading your teams…</p>}
        {result?.error && (
          <section className={`${styles.auctions} ${styles.captainCard}`} aria-label="Loading error">
            <p className={styles.error} role="alert">Could not load your teams.</p>
            <button type="button" onClick={() => {
              setResult(null)
              setRequest(value => value + 1)
            }}>Try again</button>
          </section>
        )}
        {result?.teams?.length === 0 && (
          <section className={`${styles.auctions} ${styles.captainCard}`} aria-label="Team assignments">
            <h2>No teams assigned</h2>
            <p>Open a captain invitation from your organiser to join a team.</p>
          </section>
        )}
        <div className={styles.captainTeams}>
          {result?.teams?.map(team => (
            <section className={`${styles.auctions} ${styles.captainCard}`} key={team.team_id} aria-labelledby={`team-${team.team_id}`}>
              <div className={styles.captainTeamHeader}>
                <div>
                  <h2 id={`team-${team.team_id}`}>{team.team_name}</h2>
                  <p>{team.auction_name} <span className={styles.status} data-status={team.auction_status}>{team.auction_status}</span></p>
                </div>
                <dl className={styles.captainPurse}>
                  <dt>Remaining purse</dt>
                  <dd key={team.purse_remaining}>{rupees.format(team.purse_remaining)}</dd>
                </dl>
              </div>
              <CaptainBidding team={team} formatMoney={rupees.format} refresh={refresh} />
              {team.auction_status === 'completed' && (
                <p><Link to={`/captain/${team.auction_id}/results`}>View final results</Link></p>
              )}
              <h3 className={styles.squadHeading}>Squad <span>{team.squad.length}</span></h3>
              {team.squad.length === 0 && <p>No players in your squad yet.</p>}
              {team.squad.length > 0 && (
                <ul className={styles.auctionList}>
                  {team.squad.map(player => (
                    <li className={styles.squadRow} key={player.id}>
                      <strong>{player.name}</strong>
                      <span>{playerRoles[player.role] ?? player.role}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
