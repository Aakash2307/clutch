import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import ShareInvite from './ShareInvite.jsx'
import AuctionPhoto from '../components/AuctionPhoto.jsx'
import styles from './AuctionDetailPage.module.css'

const columns = 'id, name, captain_name, purse_remaining'

export default function AuctionTeams({ auctionId, auction, formatMoney }) {
  const [teams, setTeams] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [assignments, setAssignments] = useState(null)
  const [assignmentError, setAssignmentError] = useState(false)
  const [captainRemovalError, setCaptainRemovalError] = useState('')
  const [assignmentRequest, setAssignmentRequest] = useState(0)
  const nameInput = useRef(null)
  const atLimit = teams?.length >= auction.team_count

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  useEffect(() => {
    const controller = new AbortController()

    async function loadTeams() {
      try {
        const { data, error } = await supabase.from('teams').select(columns)
          .eq('auction_id', auctionId).order('name').order('id').abortSignal(controller.signal)
        if (!controller.signal.aborted) {
          setTeams(data)
          setLoadError(Boolean(error))
        }
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }

    loadTeams()
    return () => controller.abort()
  }, [auctionId, retry])

  useEffect(() => {
    function refreshAssignments() {
      setAssignmentRequest(request => request + 1)
    }

    window.addEventListener('focus', refreshAssignments)
    return () => window.removeEventListener('focus', refreshAssignments)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadAssignments() {
      try {
        const { data, error } = await supabase.rpc('get_auction_captain_assignments', { auction_id: auctionId })
          .abortSignal(controller.signal)
        if (!controller.signal.aborted) {
          setAssignments(error ? null : new Map(data.map(row => [row.team_id, row])))
          setAssignmentError(Boolean(error))
        }
      } catch {
        if (!controller.signal.aborted) {
          setAssignments(null)
          setAssignmentError(true)
        }
      }
    }

    loadAssignments()
    return () => controller.abort()
  }, [auctionId, assignmentRequest])

  async function saveTeam(event) {
    event.preventDefault()
    if (busy || (!editing && atLimit)) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const name = fields.get('name').trim()
    const captainName = fields.get('captain_name').trim()
    if (!name) {
      setError('Enter a team name.')
      return
    }

    setBusy(true)
    setError('')
    const values = { name, captain_name: captainName || null }
    try {
      const table = supabase.from('teams')
      const query = editing
        ? table.update(values).eq('auction_id', auctionId).eq('id', editing.id)
        : table.insert({ auction_id: auctionId, ...values })
      const { data, error } = await query.select(columns).single()
      if (error) {
        setError(error.message)
        return
      }
      setTeams(previous => [...previous.filter(team => team.id !== data.id), data]
        .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)))
      form.reset()
      setEditing(null)
    } catch {
      setError('Could not save the team. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function removeTeam(team) {
    if (busy || !window.confirm(`Delete ${team.name}?`)) return
    setBusy(true)
    setError('')
    try {
      const { error } = await supabase.from('teams').delete()
        .eq('auction_id', auctionId).eq('id', team.id).select('id').single()
      if (error) {
        setError(error.message)
        return
      }
      setTeams(previous => previous.filter(item => item.id !== team.id))
      if (editing?.id === team.id) setEditing(null)
    } catch {
      setError('Could not delete the team. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function removeCaptain(team) {
    if (busy || !window.confirm(`Remove the captain from ${team.name}? You can then send a new invite.`)) return
    setBusy(true)
    setCaptainRemovalError('')
    try {
      const { error } = await supabase.rpc('remove_team_captain', { team_id: team.id })
      if (error) {
        setCaptainRemovalError(error.message)
        return
      }
      setAssignments(previous => {
        if (!previous) return previous
        const updated = new Map(previous)
        updated.delete(team.id)
        return updated
      })
      setAssignmentRequest(request => request + 1)
    } catch {
      setCaptainRemovalError('Could not remove the captain. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.teamWorkspace}>
      <section className={styles.card} aria-labelledby="team-list-heading">
        <h2 id="team-list-heading">Teams {teams && <span className={styles.teamCount}>{teams.length} / {auction.team_count}</span>}</h2>
        {!teams && !loadError && <p role="status">Loading teams…</p>}
        {loadError && (
          <>
            <p role="alert">Could not load the teams.</p>
            <button className={styles.secondaryButton} type="button" onClick={() => {
              setLoadError(false)
              setRetry(value => value + 1)
            }}>Try again</button>
          </>
        )}
        {teams?.length === 0 && <p className={styles.teamCount}>No teams yet.</p>}
        {teams?.length > 0 && (
          <div className={styles.captainStatusBar}>
            {assignmentError && <span role="alert">Could not load captain status.</span>}
            {!assignments && !assignmentError && <span role="status">Checking captain status…</span>}
            <button className={styles.secondaryButton} type="button" onClick={() => {
              setAssignmentError(false)
              setAssignments(null)
              setAssignmentRequest(request => request + 1)
            }}>Refresh captain status</button>
          </div>
        )}
        {!editing && error && <p className={styles.teamError} role="alert">{error}</p>}
        {captainRemovalError && <p className={styles.teamError} role="alert">{captainRemovalError}</p>}
        {teams?.length > 0 && (
          <ul className={styles.teamList}>
            {teams.map(team => {
              const joined = assignments?.has(team.id)
              const captain = assignments?.get(team.id)
              const captainEmail = captain?.captain_email
              return (
                <li key={team.id}>
                  <div className={styles.teamIdentity}>
                    <AuctionPhoto path={captain?.photo_path} alt={`Captain of ${team.name}`} />
                    <strong>{team.name}</strong>
                    {team.captain_name && <span>Captain: {team.captain_name}</span>}
                    <span>{formatMoney(team.purse_remaining)} remaining</span>
                    {assignments && (
                      <span className={joined ? styles.captainJoined : undefined}>
                        {joined ? (captainEmail ? `Captain joined · ${captainEmail}` : 'Captain joined') : 'Captain has not joined'}
                      </span>
                    )}
                  </div>
                  <div className={styles.teamActions}>
                    <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => {
                      setError('')
                      setEditing(team)
                    }}>Edit team</button>
                    {joined && (
                      <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => removeCaptain(team)}>
                        Remove captain
                      </button>
                    )}
                    {auction.status === 'draft' && (
                      <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => removeTeam(team)}>Delete</button>
                    )}
                  </div>
                  {!joined && (
                    <ShareInvite
                      label="Captain invite"
                      instructions="Invites expire after 7 days. Generating a link replaces any previous unused link for this team."
                      endpoint="create_captain_invite"
                      params={{ team_id: team.id }}
                      path="/join"
                      disabled={busy}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className={styles.card} aria-labelledby="team-form-heading">
        <h2 id="team-form-heading">{editing ? 'Edit team' : 'Add a team'}</h2>
        {editing && error && <p className={styles.teamError} role="alert">{error}</p>}
        {atLimit && !editing && <p className={styles.teamCount}>Team limit reached.</p>}
        <form key={editing?.id ?? 'new'} className={styles.teamForm} onSubmit={saveTeam}>
          <fieldset disabled={!teams || busy || (!editing && atLimit)}>
            <label>Team name<input ref={nameInput} name="name" defaultValue={editing?.name} required /></label>
            <label>Captain name (optional)<input name="captain_name" defaultValue={editing?.captain_name ?? ''} /></label>
            <div className={styles.teamActions}>
              <button className={styles.teamPrimary} type="submit">{editing ? 'Save changes' : 'Add team'}</button>
              {editing && <button className={styles.secondaryButton} type="button" onClick={() => {
                setError('')
                setEditing(null)
              }}>Cancel</button>}
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  )
}
