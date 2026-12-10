import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

export default function DashboardPage({ email }) {
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  async function handleSignOut() {
    setSigningOut(true)
    setError('')

    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) setError(signOutError.message)
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className={styles.panel}>
      <h1>Organiser dashboard</h1>
      <p>Signed in as {email}</p>
      <p><Link className={styles.action} to="/auctions/new">Create auction</Link></p>
      <button type="button" onClick={handleSignOut} disabled={signingOut}>
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
