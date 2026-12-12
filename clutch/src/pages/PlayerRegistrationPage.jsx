import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { playerRoles } from '../lib/playerRoles.js'
import { supabase } from '../lib/supabase.js'
import { photoTypes, uploadAuctionPhoto, validateAuctionPhoto } from '../lib/auctionPhotos.js'
import AppBar from '../components/AppBar.jsx'
import styles from './RegistrationPage.module.css'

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
  const [photoError, setPhotoError] = useState('')
  const [pending, setPending] = useState(false)
  const [submitted, setSubmitted] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.preview)
  }, [photo])

  function selectPhoto(event) {
    const file = event.target.files?.[0]
    setPhotoError('')
    if (!file) {
      setPhoto(null)
      return
    }

    try {
      validateAuctionPhoto(file)
      setPhoto({ file, preview: URL.createObjectURL(file) })
    } catch (error) {
      event.target.value = ''
      setPhoto(null)
      setPhotoError(error.message)
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (pending || submitted) return
    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    const jersey = form.get('jersey_number').trim()
    if (!name) {
      setError('Enter your name.')
      return
    }
    if (!/^[0-9]{1,3}$/.test(jersey)) {
      setError('Enter a jersey number with one to three digits.')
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
        player_jersey_number: jersey,
      }
      if (photo) {
        upload.current = await uploadAuctionPhoto(photo.file, token, 'player', upload.current)
        params.photo_path = upload.current.path
      }
      const { error } = await supabase.rpc(photo ? 'register_auction_player_with_photo' : 'register_auction_player', params)
      if (error) setError(error.message)
      else setSubmitted({ name, jersey })
    } catch (error) {
      setError(error.message || 'Could not submit your registration. Try again.')
    } finally {
      setPending(false)
    }
  }

  if (submitted) return (
    <div className={styles.receipt} role="status">
      <h2>Registration submitted</h2>
      <p><strong>{submitted.name}</strong> · Jersey #{submitted.jersey}</p>
      <p>The organiser can now see you in the player list.</p>
      {photo && (
        <figure className={styles.preview}>
          <img src={photo.preview} alt="Your saved player photo" />
          <figcaption className={styles.saved}>Image saved</figcaption>
        </figure>
      )}
    </div>
  )

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset disabled={pending}>
        <h2>Player details</h2>
        <label>Full name<input name="name" autoComplete="name" maxLength={120} placeholder="Enter your name" required /></label>
        <div className={styles.fieldRow}>
          <label>
            Cricket role
            <select name="role" defaultValue="" required>
              <option value="" disabled>Choose a role</option>
              {Object.entries(playerRoles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Jersey number
            <input name="jersey_number" inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3}
              aria-describedby="registration-jersey-help" required />
            <span id="registration-jersey-help" className={styles.hint}>Required · 1–3 digits</span>
          </label>
        </div>
        <div className={styles.photoUpload}>
          <label>
            Player photo (optional)
            <input type="file" accept={photoTypes} onChange={selectPhoto} aria-describedby="registration-photo-help" />
          </label>
          <span id="registration-photo-help" className={styles.hint}>JPEG, PNG or WebP · up to 5 MB</span>
          {photoError && <p className={styles.error} role="alert">{photoError}</p>}
          {photo && (
            <figure className={styles.preview}>
              <img src={photo.preview} alt="Preview of your player photo" />
              <figcaption role="status">Image selected. It will be saved with your registration.</figcaption>
            </figure>
          )}
        </div>
        <button className={styles.submit} type="submit">{pending ? 'Submitting…' : 'Register as player'}</button>
      </fieldset>
      {error && <p className={styles.error} role="alert">{error}</p>}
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
      <AppBar label="Player registration" />
      <main className={styles.layout}>
        <header className={styles.hero}>
          <h1>Player registration</h1>
          {current?.name && <p>{current.name}</p>}
        </header>
        <section className={styles.card} aria-label="Register as a player">
          {(!validFormat || (current && !current.error && !current.name)) && (
            <p>This registration link is unavailable. Ask the organiser for a current link.</p>
          )}
          {validFormat && (!supabase || current?.error) && (
            <>
              <p role="alert">Could not check the registration link.</p>
              {supabase && <button className={styles.submit} type="button" onClick={() => {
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
