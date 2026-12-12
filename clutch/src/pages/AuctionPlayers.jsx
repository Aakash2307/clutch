import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { playerRoles as roles } from '../lib/playerRoles.js'
import ShareInvite from './ShareInvite.jsx'
import AuctionPhoto from '../components/AuctionPhoto.jsx'
import styles from './AuctionDetailPage.module.css'

const columns = 'id, name, role, notes, registration_request_id, jersey_number, photo_path'

export default function AuctionPlayers({ auctionId, auctionStatus }) {
  const [players, setPlayers] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [request, setRequest] = useState(0)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const nameInput = useRef(null)
  const canEdit = auctionStatus === 'draft' || auctionStatus === 'ready'

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  useEffect(() => {
    const controller = new AbortController()

    async function loadPlayers() {
      try {
        const { data, error } = await supabase.from('players').select(columns)
          .eq('auction_id', auctionId).order('name').order('id').abortSignal(controller.signal)
        if (!controller.signal.aborted) {
          setPlayers(data)
          setLoadError(Boolean(error))
        }
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }

    loadPlayers()
    return () => controller.abort()
  }, [auctionId, request])

  async function savePlayer(event) {
    event.preventDefault()
    if (busy || (editing && !canEdit)) return

    const form = event.currentTarget
    const fields = new FormData(form)
    const name = fields.get('name').trim()
    const role = fields.get('role')
    const jerseyNumber = fields.get('jersey_number').trim()
    if (!name || !Object.hasOwn(roles, role)) {
      setFormError(!name ? 'Enter a player name.' : 'Choose a player role.')
      return
    }
    if (!/^[0-9]{1,3}$/.test(jerseyNumber)) {
      setFormError('Enter a jersey number with one to three digits.')
      return
    }

    const values = { name, role, jersey_number: jerseyNumber, notes: fields.get('notes').trim() || null }
    setBusy(true)
    setFormError('')
    try {
      const table = supabase.from('players')
      const query = editing
        ? table.update(values).eq('auction_id', auctionId).eq('id', editing.id)
        : table.insert({ auction_id: auctionId, ...values })
      const { data, error } = await query.select(columns).single()
      if (error) {
        setFormError(error.message)
        return
      }
      setPlayers(previous => [...previous.filter(player => player.id !== data.id), data]
        .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)))
      form.reset()
      setEditing(null)
    } catch {
      setFormError('Could not save the player. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function deletePlayer(player) {
    if (busy || !canEdit || !window.confirm(`Delete ${player.name}?`)) return
    setBusy(true)
    setDeleteError('')
    try {
      const { error } = await supabase.from('players').delete()
        .eq('auction_id', auctionId).eq('id', player.id).select('id').single()
      if (error) {
        setDeleteError(error.message)
        return
      }
      setPlayers(previous => previous.filter(item => item.id !== player.id))
      if (editing?.id === player.id) {
        setEditing(null)
        setFormError('')
      }
    } catch {
      setDeleteError('Could not delete the player. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.teamWorkspace}>
      <section className={styles.card} aria-labelledby="player-list-heading">
        <h2 id="player-list-heading">Players {players && <span className={styles.teamCount}>{players.length}</span>}</h2>
        {canEdit && (
          <div className={styles.playerInviteActions}>
            <ShareInvite
              label="Player registration"
              instructions="Share this link with players so they can add their names to the auction. It expires after 7 days, when replaced, or when bidding starts."
              endpoint="create_player_registration_link"
              params={{ auction_id: auctionId }}
              path="/register-player"
            />
            <button className={styles.secondaryButton} type="button" disabled={busy || (!players && !loadError)} onClick={() => {
              setLoadError(false)
              setRequest(value => value + 1)
            }}>Refresh players</button>
          </div>
        )}
        {!canEdit && <p>Player registration closed when bidding started.</p>}
        {!canEdit && <p>Player edits and deletions are locked once the auction goes live.</p>}
        {!players && !loadError && <p role="status">Loading players…</p>}
        {loadError && (
          <>
            <p role="alert">Could not load the players.</p>
            <button className={styles.secondaryButton} type="button" onClick={() => {
              setLoadError(false)
              setRequest(value => value + 1)
            }}>Try again</button>
          </>
        )}
        {players?.length === 0 && <p>No players yet.</p>}
        {deleteError && <p className={styles.teamError} role="alert">{deleteError}</p>}
        {players?.length > 0 && (
          <ul className={styles.teamList}>
            {players.map(player => (
              <li key={player.id}>
                <div className={styles.teamIdentity}>
                  <AuctionPhoto path={player.photo_path} alt={`Photo of ${player.name}`} />
                  <strong>{player.name}</strong>
                  <span>{roles[player.role]}</span>
                  <span>{player.jersey_number ? `Jersey #${player.jersey_number}` : 'Jersey number missing'}</span>
                  {player.registration_request_id && <span>Self-registered</span>}
                  {player.notes && <span>{player.notes}</span>}
                </div>
                {canEdit && (
                  <div className={styles.teamActions}>
                    <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => {
                      setFormError('')
                      setEditing(player)
                    }}>Edit player</button>
                    <button className={styles.secondaryButton} type="button" disabled={busy} onClick={() => deletePlayer(player)}>Delete</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.card} aria-labelledby="player-form-heading">
        <h2 id="player-form-heading">{editing ? 'Edit player' : 'Add a player'}</h2>
        {formError && <p className={styles.teamError} role="alert">{formError}</p>}
        <form key={editing?.id ?? 'new'} className={styles.teamForm} onSubmit={savePlayer} noValidate>
          <fieldset disabled={!players || busy || Boolean(editing && !canEdit)}>
            <label>Player name<input ref={nameInput} name="name" defaultValue={editing?.name} required /></label>
            <div>
              <label htmlFor="player-role">Role</label>
              <select id="player-role" name="role" defaultValue={editing?.role ?? ''} required>
                <option value="" disabled>Choose a role</option>
                {Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <label>
              Jersey number
              <input name="jersey_number" defaultValue={editing?.jersey_number ?? ''} inputMode="numeric"
                pattern="[0-9]{1,3}" maxLength={3} required />
            </label>
            <label>Notes (optional)<textarea name="notes" rows="3" defaultValue={editing?.notes ?? ''} /></label>
            <div className={styles.teamActions}>
              <button className={styles.teamPrimary} type="submit">{busy ? 'Working…' : editing ? 'Save changes' : 'Add player'}</button>
              {editing && <button className={styles.secondaryButton} type="button" onClick={() => {
                setFormError('')
                setEditing(null)
              }}>Cancel</button>}
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  )
}
