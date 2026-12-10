import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionDetailPage.module.css'

export default function CaptainInvite({ teamId, disabled }) {
  const [open, setOpen] = useState(false)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')

  async function generate() {
    if (busy || disabled) return
    setBusy(true)
    setLink('')
    setError('')
    setCopyStatus('')
    try {
      const { data: token, error } = await supabase.rpc('create_captain_invite', { team_id: teamId })
      if (error) {
        setError(error.message)
      } else {
        setLink(new URL('/join/' + encodeURIComponent(token), window.location.origin).href)
      }
    } catch {
      setError('Could not generate the invitation. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopyStatus('Invitation link copied.')
    } catch {
      setCopyStatus('Select the link and copy it manually.')
    }
  }

  return (
    <div className={styles.invite}>
      <button className={styles.secondaryButton} type="button" aria-expanded={open} disabled={disabled} onClick={() => setOpen(value => !value)}>
        {open ? 'Hide captain invite' : 'Captain invite'}
      </button>
      {open && (
        <div className={styles.invitePanel}>
          <p>Invites expire after 7 days. Generating a link replaces any previous unused link for this team.</p>
          {link && (
            <label>
              Captain invitation link
              <input readOnly value={link} onFocus={event => event.target.select()} />
            </label>
          )}
          <div className={styles.teamActions}>
            {link && <button className={styles.teamPrimary} type="button" onClick={copy}>Copy link</button>}
            <button className={link ? styles.secondaryButton : styles.teamPrimary} type="button" disabled={busy || disabled} onClick={generate}>
              {busy ? 'Generating…' : link ? 'Generate replacement' : 'Generate link'}
            </button>
          </div>
          {error && <p className={styles.teamError} role="alert">{error}</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
        </div>
      )}
    </div>
  )
}
