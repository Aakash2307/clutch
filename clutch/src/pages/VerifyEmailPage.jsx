import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import AppBar from '../components/AppBar.jsx'
import styles from './OrganiserPage.module.css'

export default function VerifyEmailPage({ loading, invitePath, captainDashboard }) {
  const { state } = useLocation()
  const [email, setEmail] = useState(state?.email ?? '')
  const [busy, setBusy] = useState(false)
  const [codeRequested, setCodeRequested] = useState(Boolean(state?.codeRequested))
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (!supabase || loading || busy) return

    const resend = event.nativeEvent.submitter?.value === 'resend'
    if (resend && !event.currentTarget.elements.email.reportValidity()) return

    const form = new FormData(event.currentTarget)
    const address = email.trim()
    setBusy(true)
    setError('')

    try {
      const { error: authError } = resend
        ? await supabase.auth.resend({
            type: 'signup',
            email: address,
            options: { emailRedirectTo: new URL('/login', window.location.origin).href },
          })
        : await supabase.auth.verifyOtp({
            type: 'email',
            email: address,
            token: form.get('code').trim(),
          })

      if (authError) setError(authError.message)
      else if (resend) setCodeRequested(true)
    } catch {
      setError('Unable to complete verification. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.screen}>
    <AppBar />
    <main className={styles.panel}>
      <Link className={styles.back} to="/login" state={{ invitePath, captainDashboard }}>Back to login</Link>
      <h1>Confirm your email</h1>
      {codeRequested && <p role="status">Check your email for the latest confirmation code.</p>}
      {!supabase && <p role="status">Email verification is unavailable until Supabase is configured.</p>}
      <form className={styles.form} onSubmit={handleSubmit}>
        <fieldset disabled={!supabase || loading || busy}>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" value={email} onChange={event => {
              setEmail(event.target.value)
              setCodeRequested(false)
            }} required />
          </label>
          <label>
            Confirmation code
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]+" required />
          </label>
          <button type="submit">Verify code</button>
          <button type="submit" className={styles.secondary} value="resend" formNoValidate disabled={!email.trim()}>Send a new code</button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
    </div>
  )
}
