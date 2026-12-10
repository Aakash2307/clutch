import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './OrganiserPage.module.css'

const integerFields = [
  ['team_count', 'Number of teams'],
  ['team_purse', 'Purse per team (₹)'],
  ['base_price', 'Base price (₹)'],
  ['bid_increment', 'Bid increment (₹)'],
  ['max_squad_size', 'Maximum squad size'],
]
const maxInteger = 2_147_483_647

export default function CreateAuctionPage() {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    if (!name) {
      setError('Enter an auction name.')
      return
    }

    const auction = { name, sport: form.get('sport') }
    for (const [field, label] of integerFields) {
      const value = Number(form.get(field))
      if (!Number.isInteger(value) || value < 1 || value > maxInteger) {
        setError(`${label} must be a whole number from 1 to 2,147,483,647.`)
        return
      }
      auction[field] = value
    }

    setSaving(true)
    setError('')
    try {
      const { data, error: insertError } = await supabase
        .from('auctions')
        .insert(auction)
        .select('id')
        .single()

      if (insertError) {
        setError(`Could not save the draft. ${insertError.message}`)
        return
      }
      navigate(`/auctions/${data.id}`, { replace: true })
    } catch {
      setError('Could not save the draft. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className={styles.panel}>
      <Link to="/dashboard">Back to dashboard</Link>
      <h1>Create auction</h1>
      <form className={styles.form} onSubmit={handleSubmit}>
        <fieldset disabled={saving}>
          <label>
            Auction name
            <input name="name" required />
          </label>
          <label>
            Sport
            <select name="sport">
              <option value="cricket">Cricket</option>
            </select>
          </label>
          {integerFields.map(([field, label]) => (
            <label key={field}>
              {label}
              <input name={field} type="number" min="1" max={maxInteger} step="1" required />
            </label>
          ))}
          <button type="submit">{saving ? 'Saving draft…' : 'Create draft'}</button>
        </fieldset>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  )
}
