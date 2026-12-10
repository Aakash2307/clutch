import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { uploadAuctionPhoto } from '../lib/auctionPhotos.js'
import { AuctionPhotoField } from '../components/AuctionPhoto.jsx'
import styles from './AuctionDetailPage.module.css'

function AcceptInvitation({ token, email, teamName }) {
  const upload = useRef(null)
  const [photo, setPhoto] = useState(null)
  const [pending, setPending] = useState(null)
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')

  async function accept() {
    if (pending) return
    setPending('accept')
    setError('')
    try {
      const params = { token }
      if (photo) {
        upload.current = await uploadAuctionPhoto(photo, token, 'captain', upload.current)
        params.photo_path = upload.current.path
      }
      const { error } = await supabase.rpc(photo ? 'redeem_captain_invite_with_photo' : 'redeem_captain_invite', params)
      if (error) {
        setError(error.message)
      } else {
        setAccepted(true)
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
      <p>Signed in as {email}.</p>
      {accepted ? (
        <>
          <p role="status">Invitation accepted. You are now the captain of {teamName}.</p>
          <Link className={styles.teamPrimary} to="/captain">Open captain dashboard</Link>
        </>
      ) : (
        <>
          <AuctionPhotoField label="Captain photo" disabled={Boolean(pending)} onChange={setPhoto} />
          <div className={styles.teamActions}>
            <button className={styles.teamPrimary} type="button" onClick={accept} disabled={Boolean(pending)}>
              {pending === 'accept' ? 'Accepting invitation…' : 'Accept invitation'}
            </button>
            <button className={styles.secondaryButton} type="button" onClick={switchAccount} disabled={Boolean(pending)}>
              {pending === 'switch' ? 'Signing out…' : 'Use a different account'}
            </button>
          </div>
        </>
      )}
      {error && <p className={styles.teamError} role="alert">{error}</p>}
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
      <header className={styles.topBar}>
        <div className={styles.container}>
          <Link className={styles.wordmark} to="/">CLUTCH</Link>
        </div>
      </header>
      <main className={`${styles.container} ${styles.content}`}>
        <header className={styles.auctionHeader}>
          <div>
            <h1>{invitation ? `Join ${invitation.team_name}` : 'Captain invitation'}</h1>
            {invitation && <p>{invitation.auction_name}</p>}
          </div>
        </header>
        <section className={styles.card} aria-label="Invitation status">
          {unavailable && <p>This invitation is invalid, expired, or already used. Ask your organiser for a new link.</p>}
          {loadFailed && (
            <>
              <p role="alert">Could not check this invitation.</p>
              {supabase && <button type="button" className={styles.secondaryButton} onClick={() => {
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
              <div className={styles.teamActions}>
                <Link className={styles.teamPrimary} to="/login" state={{ invitePath }}>Sign in</Link>
                <Link className={styles.secondaryButton} to="/signup" state={{ invitePath }}>Create account</Link>
              </div>
            </>
          ))}
        </section>
      </main>
    </div>
  )
}
