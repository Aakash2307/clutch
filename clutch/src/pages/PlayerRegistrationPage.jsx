import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { playerRoles } from '../lib/playerRoles.js'
import { supabase } from '../lib/supabase.js'
import { uploadAuctionPhoto } from '../lib/auctionPhotos.js'
import { AuctionPhotoField } from '../components/AuctionPhoto.jsx'
import styles from './AuctionDetailPage.module.css'

function newRegistrationId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

function RegistrationForm({ token }) {
  const requestId = useRef(null)
  const upload = useRef(null)
  const [photo, setPhoto] = useState(null)
  const [pending, setPending] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (pending || submitted) return
    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    if (!name) {
      setError('Enter your name.')
      return
    }

    setPending(true)
    setError('')
    try {
      requestId.current ??= newRegistrationId()
      const params = {
        token,
        player_name: name,
        player_role: form.get('role'),
        request_id: requestId.current,
        player_jersey_number: form.get('jersey_number').trim() || null,
      }
      if (photo) {
        upload.current = await uploadAuctionPhoto(photo, token, 'player', upload.current)
        params.photo_path = upload.current.path
      }
      const { error } = await supabase.rpc(photo ? 'register_auction_player_with_photo' : 'register_auction_player', params)
      if (error) setError(error.message)
      else setSubmitted(true)
    } catch (error) {
      setError(error.message || 'Could not submit your registration. Try again.')
    } finally {
      setPending(false)
    }
  }

  if (submitted) return <p role="status">Registration submitted. The organiser can now see you in the player list.</p>

  return (
    <form className={styles.teamForm} onSubmit={submit}>
      <fieldset disabled={pending}>
        <label>Your name<input name="name" autoComplete="name" maxLength={120} required /></label>
        <div>
          <label htmlFor="registration-role">Cricket role</label>
          <select id="registration-role" name="role" defaultValue="" required>
            <option value="" disabled>Choose a role</option>
            {Object.entries(playerRoles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <label>
          Jersey number (optional)
          <input name="jersey_number" inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} title="Enter one to three digits" />
        </label>
        <AuctionPhotoField label="Player photo" onChange={setPhoto} />
        <div><button className={styles.teamPrimary} type="submit">{pending ? 'Submitting…' : 'Register as player'}</button></div>
      </fieldset>
      {error && <p className={styles.teamError} role="alert">{error}</p>}
    </form>
  )
}

export default function PlayerRegistrationPage() {
  const { token } = useParams()
  const validFormat = /^[0-9a-f]{64}$/.test(token)
  const [result, setResult] = useState(null)
  const [request, setRequest] = useState(0)

  useEffect(() => {
    if (!supabase || !validFormat) return
    const controller = new AbortController()

    async function loadAuction() {
      try {
        const { data, error } = await supabase.rpc('lookup_player_registration_link', { token })
          .abortSignal(controller.signal)
        if (!controller.signal.aborted) setResult({ token, name: data, error })
      } catch {
        if (!controller.signal.aborted) setResult({ token, error: true })
      }
    }

    loadAuction()
    return () => controller.abort()
  }, [token, validFormat, request])

  const current = result?.token === token ? result : null

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.container}><Link className={styles.wordmark} to="/">CLUTCH</Link></div>
      </header>
      <main className={`${styles.container} ${styles.content}`}>
        <header className={styles.auctionHeader}>
          <div><h1>Player registration</h1>{current?.name && <p>{current.name}</p>}</div>
        </header>
        <section className={styles.card} aria-label="Register as a player">
          {(!validFormat || (current && !current.error && !current.name)) && (
            <p>This registration link is unavailable. Ask the organiser for a current link.</p>
          )}
          {validFormat && (!supabase || current?.error) && (
            <>
              <p role="alert">Could not check the registration link.</p>
              {supabase && <button className={styles.secondaryButton} type="button" onClick={() => {
                setResult(null)
                setRequest(value => value + 1)
              }}>Try again</button>}
            </>
          )}
          {validFormat && supabase && !current && <p role="status">Checking registration link…</p>}
          {current?.name && <RegistrationForm key={token} token={token} />}
        </section>
      </main>
    </div>
  )
}
