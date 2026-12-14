import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionResultsPage.module.css'

export default function CompletedResultsEditor({ auctionId, results, onSave }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const players = [
    ...results.teams.flatMap(team => team.players.map(player => ({ ...player, teamId: team.id }))),
    ...results.unsold.map(player => ({ ...player, teamId: null })),
  ]

  async function save(event) {
    event.preventDefault()
    if (busy) return

    const fields = new FormData(event.currentTarget)
    const teamEdits = results.teams.map(team => ({
      id: team.id,
      name: fields.get(`team-${team.id}`).trim(),
      captain_name: fields.get(`captain-${team.id}`).trim() || null,
      original_name: team.name,
      original_captain_name: team.captain_name ?? null,
    })).filter(team => team.name !== team.original_name || team.captain_name !== team.original_captain_name)
    const playerEdits = players.map(player => ({
      id: player.id,
      name: fields.get(`player-${player.id}`).trim(),
      team_id: fields.get(`assignment-${player.id}`) || null,
      original_name: player.name,
      original_team_id: player.teamId,
    })).filter(player => player.name !== player.original_name || player.team_id !== player.original_team_id)

    setError('')
    if (!teamEdits.length && !playerEdits.length) {
      setMessage('No changes to save.')
      return
    }

    setMessage('')
    setBusy(true)
    try {
      const { data, error } = await supabase.rpc('edit_completed_auction_results', {
        auction_id: auctionId, team_edits: teamEdits, player_edits: playerEdits,
      })
      if (error) throw error

      onSave(data)
      setMessage('Final results updated.')
      setOpen(false)
    } catch (error) {
      setError(error.message || 'Could not save the results. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.editor} aria-labelledby="results-editor-heading">
      <h2 id="results-editor-heading">Edit final results</h2>
      {open ? (
        <form onSubmit={save}>
          <p>Transfers keep the original sale price and move the charge to the receiving team. Unsold players can join for ₹0. Save swaps together to keep squads within their limits.</p>
          <fieldset disabled={busy}>
            <legend>Team and captain names</legend>
            {results.teams.map(team => (
              <div className={styles.editorRow} key={team.id}>
                <label>Team name for {team.name}
                  <input name={`team-${team.id}`} defaultValue={team.name} required />
                </label>
                <label>Captain name for {team.name}
                  <input name={`captain-${team.id}`} defaultValue={team.captain_name ?? ''} />
                </label>
              </div>
            ))}
          </fieldset>
          <fieldset disabled={busy}>
            <legend>Players and assignments</legend>
            {players.map(player => (
              <div className={styles.editorRow} key={player.id}>
                <label>Player name
                  <input name={`player-${player.id}`} defaultValue={player.name} required maxLength={Math.max(120, player.name.length)}
                    aria-label={`Player name for ${player.name}`} />
                </label>
                <label>Team
                  <select name={`assignment-${player.id}`} defaultValue={player.teamId ?? ''}
                    aria-label={`Team for ${player.name}`}>
                    {!player.teamId && <option value="">Unsold</option>}
                    {results.teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </select>
                </label>
              </div>
            ))}
          </fieldset>
          <div className={styles.editorActions}>
            <button type="submit" className={styles.editorPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className={styles.retry} disabled={busy} onClick={() => {
              setOpen(false)
              setError('')
              setMessage('')
            }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={styles.editorPrimary} onClick={() => {
          setMessage('')
          setOpen(true)
        }}>Open results editor</button>
      )}
      {error && <p role="alert" className={styles.editorError}>{error}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
