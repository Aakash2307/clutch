import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

export default function OrganiserAuthPage({ loading, signUp = false }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    if (!supabase || submitting || loading) return

    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    setError('')

    try {
      const credentials = {
        email: form.get('email').trim(),
        password: form.get('password'),
      }
      const { data, error: authError } = signUp
        ? await supabase.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: new URL('/login', window.location.origin).href },
          })
        : await supabase.auth.signInWithPassword(credentials)

      if (authError) {
        setError(authError.message)
      } else if (signUp && !data.session) {
        navigate('/verify-email', { state: { email: credentials.email, codeRequested: true } })
      }
    } catch {
      setError(signUp ? 'Unable to create an account. Please try again.' : 'Unable to sign in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className={styles.panel}>
      <Link to="/">Back to home</Link>
      <h1>{signUp ? 'Create an organiser account' : 'Organiser login'}</h1>
      {loading && <p role="status">Checking your session…</p>}
      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          {!supabase && <p role="status">Organiser authentication is unavailable until Supabase is configured.</p>}
          <fieldset disabled={!supabase || submitting}>
            <label>
              Email
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              Password
              <input name="password" type="password" autoComplete={signUp ? 'new-password' : 'current-password'} required />
            </label>
            <button type="submit" aria-busy={submitting}>
              {signUp ? 'Create account' : 'Sign in'}
            </button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      <p className={styles.accountLink}>
        {signUp ? <Link to="/login">Sign in to an existing account</Link> : <Link to="/signup">Create an organiser account</Link>}
      </p>
      {!signUp && (
        <p className={styles.accountLink}><Link to="/verify-email">Confirm your email with a code</Link></p>
      )}
    </main>
  )
}

