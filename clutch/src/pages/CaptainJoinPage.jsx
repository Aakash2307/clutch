import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { uploadAuctionPhoto } from '../lib/auctionPhotos.js'
import { AuctionPhotoField } from '../components/AuctionPhoto.jsx'
import AppBar from '../components/AppBar.jsx'
import styles from './RegistrationPage.module.css'

function AcceptInvitation({ token, email, teamName }) {
  const upload = useRef(null)
  const [photo, setPhoto] = useState(null)
  const [pending, setPending] = useState(null)
  const [accepted, setAccepted] = useState(null)
  const [error, setError] = useState('')

  async function accept(event) {
    event.preventDefault()
    if (pending) return
    const jersey = new FormData(event.currentTarget).get('jersey_number').trim()
    if (!/^[0-9]{1,3}$/.test(jersey)) {
      setError('Enter a jersey number with one to three digits.')
      return
    }
    setPending('accept')
    setError('')
    try {
      const params = { token, captain_jersey_number: jersey }
      if (photo) {
        upload.current = await uploadAuctionPhoto(photo, token, 'captain', upload.current)
        params.photo_path = upload.current.path
      }
      const { error } = await supabase.rpc('redeem_captain_invite', params)
      if (error) {
        setError(error.message)
      } else {
        setAccepted(jersey)
      }
    } catch (error) {
      setError(error.message || 'Could not accept the invitation. Try again.')
    } finally {
      setPending(null)
    }
  }

  async function switchAccount() {
    if (pending) return
    setPending('switch')
    setError('')
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) setError(error.message)
    } catch {
      setError('Could not sign out. Try again.')
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      {accepted ? (
        <div className={styles.receipt}>
          <h2>Invitation accepted</h2>
          <p role="status">You are now the captain of {teamName} · Jersey #{accepted}.</p>
          {photo && <p className={styles.saved}>Image saved</p>}
          <Link className={styles.submit} to="/captain">Open captain dashboard</Link>
        </div>
      ) : (
        <form className={styles.form} onSubmit={accept}>
          <fieldset disabled={Boolean(pending)}>
            <h2>Captain details</h2>
            <p className={styles.account}>Signed in as <strong>{email}</strong>.</p>
            <label>
              Jersey number
              <input name="jersey_number" inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3}
                aria-describedby="captain-jersey-help" required />
              <span id="captain-jersey-help" className={styles.hint}>Required · 1–3 digits</span>
            </label>
            <div className={styles.photoUpload}>
              <AuctionPhotoField label="Captain photo" onChange={setPhoto} />
            </div>
            <button className={styles.submit} type="submit">
              {pending === 'accept' ? 'Accepting invitation…' : 'Accept invitation'}
            </button>
            <button className={styles.secondary} type="button" onClick={switchAccount}>
              {pending === 'switch' ? 'Signing out…' : 'Use a different account'}
            </button>
          </fieldset>
        </form>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </>
  )
}

export default function CaptainJoinPage({ session, loading }) {
  const { token } = useParams()
  const validFormat = /^[0-9a-f]{64}$/.test(token)
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!supabase || !validFormat || loading) return
    const controller = new AbortController()

    async function lookupInvite() {
      try {
        const { data, error } = await supabase.rpc('lookup_captain_invite', { token })
          .abortSignal(controller.signal)
        if (!controller.signal.aborted) setResult({ token, data, error })
      } catch {
        if (!controller.signal.aborted) setResult({ token, error: true })
      }
    }

    lookupInvite()
    return () => controller.abort()
  }, [token, validFormat, loading, retry])

  const current = result?.token === token ? result : null
  const invitation = current?.data
  const invitePath = `/join/${token}`
  const unavailable = !validFormat || (current && !current.error && !invitation)
  const loadFailed = !unavailable && (!supabase || current?.error)

  return (
    <div className={styles.page}>
      <AppBar label="Captain invite" />
      <main className={styles.layout}>
        <header className={styles.hero}>
          <h1>{invitation ? `Join ${invitation.team_name}` : 'Captain invitation'}</h1>
          {invitation && <p>{invitation.auction_name}</p>}
        </header>
        <section className={styles.card} aria-label="Invitation status">
          {unavailable && <p>This invitation is invalid, expired, or already used. Ask your organiser for a new link.</p>}
          {loadFailed && (
            <>
              <p role="alert">Could not check this invitation.</p>
              {supabase && <button type="button" className={styles.secondary} onClick={() => {
                setResult(null)
                setRetry(value => value + 1)
              }}>Try again</button>}
            </>
          )}
          {!unavailable && !loadFailed && !invitation && <p role="status">Checking invitation…</p>}
          {invitation && (session ? (
            <AcceptInvitation key={token + session.user.id} token={token} email={session.user.email} teamName={invitation.team_name} />
          ) : (
            <>
              <p>Sign in or create an account to continue with this invitation.</p>
              <div className={styles.actions}>
                <Link className={styles.submit} to="/login" state={{ invitePath }}>Sign in</Link>
                <Link className={styles.secondary} to="/signup" state={{ invitePath }}>Create account</Link>
              </div>
            </>
          ))}
        </section>
      </main>
    </div>
  )
}
