import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionDetailPage.module.css'

const financialFields = [
  ['team_purse', 'Purse per team (₹)'],
  ['base_price', 'Base price (₹)'],
  ['bid_increment', 'Bid increment (₹)'],
]
const teamFields = [
  ['team_count', 'Number of teams'],
  ['max_squad_size', 'Maximum squad size'],
]
const maxInteger = 2_147_483_647

function NumberFields({ fields, auction }) {
  return fields.map(([field, label]) => (
    <label key={field}>
      {label}
      <input name={field} type="number" min="1" max={maxInteger} step="1" defaultValue={auction[field]} required />
    </label>
  ))
}

export default function AuctionSettingsForm({ auctionId, auction, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    const fields = new FormData(event.currentTarget)
    const name = fields.get('name').trim()
    if (!name) {
      setError('Enter an auction name.')
      return
    }

    const changes = name === auction.name ? {} : { name }
    for (const [field, label] of [...financialFields, ...teamFields]) {
      const value = Number(fields.get(field))
      if (!Number.isInteger(value) || value < 1 || value > maxInteger) {
        setError(`${label} must be a whole number from 1 to 2,147,483,647.`)
        return
      }
      if (value !== auction[field]) changes[field] = value
    }

    if (Object.keys(changes).length === 0) {
      onCancel()
      return
    }

    setSaving(true)
    setError('')
    try {
      const { data, error: updateError } = await supabase.from('auctions')
        .update(changes).eq('id', auctionId)
        .select('name, sport, status, team_count, max_squad_size, team_purse, base_price, bid_increment, created_at')
        .single()
      if (updateError) {
        setError(updateError.message)
      } else {
        onSaved(data)
      }
    } catch {
      setError('Could not save the settings. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={styles.teamForm} onSubmit={handleSubmit} noValidate>
      {error && <p className={styles.teamError} role="alert">{error}</p>}
      <fieldset disabled={saving}>
        <div className={styles.settings}>
          <section className={styles.card} aria-labelledby="edit-auction-heading">
            <h2 id="edit-auction-heading">Auction and teams</h2>
            <div className={styles.settingFields}>
              <label>Auction name<input name="name" defaultValue={auction.name} required /></label>
              <NumberFields fields={teamFields} auction={auction} />
            </div>
          </section>
          <section className={styles.card} aria-labelledby="edit-bidding-heading">
            <h2 id="edit-bidding-heading">Bidding settings</h2>
            <div className={styles.settingFields}>
              <NumberFields fields={financialFields} auction={auction} />
              <p className={styles.settingsHint}>Changing the purse per team updates the starting purse of every team already added.</p>
            </div>
          </section>
        </div>
        <div className={styles.teamActions}>
          <button className={styles.teamPrimary} type="submit">{saving ? 'Saving settings…' : 'Save settings'}</button>
          <button className={styles.secondaryButton} type="button" onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
  )
}
