import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionDetailPage.module.css'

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
          {unavailable && <p>This invitation is invalid or expired. Ask your organiser for a new link.</p>}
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
            <>
              <p>Signed in as {session.user.email}.</p>
              <p>Accepting invitations will be available in the next update.</p>
            </>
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
