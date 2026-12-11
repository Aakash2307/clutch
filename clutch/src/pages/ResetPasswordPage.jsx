import { useState } from 'react'
import { Link } from 'react-router-dom'
import AppBar from '../components/AppBar.jsx'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

export default function ResetPasswordPage({ loading, session, invitePath, captainDashboard }) {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState('request')
  const [recoveryUserId, setRecoveryUserId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const loginState = { invitePath, captainDashboard }

  function changeEmail() {
    setError('')
    setStep('request')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!supabase || loading || busy) return

    const form = new FormData(event.currentTarget)
    const resend = event.nativeEvent.submitter?.value === 'resend'
    setBusy(true)
    setError('')

    try {
      if (step === 'request' || resend) {
        const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim())
        if (requestError) throw requestError
        setStep('verify')
      } else if (step === 'verify') {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: form.get('code').trim(),
          type: 'recovery',
        })
        if (verifyError) throw verifyError
        if (!data.session) throw new Error('Request a new reset code and try again.')
        setRecoveryUserId(data.session.user.id)
        setStep('password')
      } else if (step === 'password') {
        if (session?.user.id !== recoveryUserId) {
          setStep('request')
          throw new Error('Your recovery session ended. Request a new code to continue.')
        }

        const password = form.get('password')
        if (password !== form.get('confirmation')) throw new Error('The passwords do not match.')
        const { error: updateError } = await supabase.auth.updateUser({ password })
        if (updateError) throw updateError
        setStep('done')
      }
    } catch (error) {
      setError(error.message || 'Unable to reset your password. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.screen}>
      <AppBar />
      <main className={styles.panel}>
        {step !== 'done' && <Link className={styles.back} to="/login" state={loginState}>Back to login</Link>}
        <h1>Reset your password</h1>
        {!supabase && <p role="status">Password recovery is unavailable until Supabase is configured.</p>}
        {step === 'done' ? (
          <>
            <p role="status">Your password has been updated.</p>
            <p className={styles.accountLink}>
              <Link to="/login" state={loginState}>{invitePath ? 'Return to invitation' : 'Continue to CLUTCH'}</Link>
            </p>
          </>
        ) : (
          <form key={step} className={styles.form} onSubmit={handleSubmit}>
            <fieldset disabled={!supabase || loading || busy}>
              {step === 'request' && (
                <>
                  <label>
                    Account email
                    <input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />
                  </label>
                  <button type="submit">Send reset code</button>
                </>
              )}
              {step === 'verify' && (
                <>
                  <p role="status">If an account exists for {email}, check that inbox for a reset code.</p>
                  <label>
                    Reset code
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]+" required />
                  </label>
                  <button type="submit">Verify code</button>
                  <button className={styles.secondary} type="submit" value="resend" formNoValidate>Send a new code</button>
                  <button className={styles.secondary} type="button" onClick={changeEmail}>Change email</button>
                </>
              )}
              {step === 'password' && (
                <>
                  <label>
                    New password
                    <input name="password" type="password" autoComplete="new-password" required />
                  </label>
                  <label>
                    Confirm new password
                    <input name="confirmation" type="password" autoComplete="new-password" required />
                  </label>
                  <button type="submit">Save new password</button>
                </>
              )}
            </fieldset>
            {error && <p role="alert">{error}</p>}
          </form>
        )}
      </main>
    </div>
  )
}
