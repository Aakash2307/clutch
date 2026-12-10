import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import styles from './CreateAuctionPage.module.css'

const maxInteger = 2_147_483_647
const integerFields = [
  ['team_count', 'Number of teams'],
  ['max_squad_size', 'Maximum squad size'],
  ['team_purse', 'Purse per team (₹)'],
  ['base_price', 'Base price (₹)'],
  ['bid_increment', 'Bid increment (₹)'],
]
const presets = {
  gully: { label: 'Gully league', team_count: '4', max_squad_size: '8', team_purse: '10000', base_price: '200', bid_increment: '100' },
  club: { label: 'Club tournament', team_count: '6', max_squad_size: '12', team_purse: '100000', base_price: '2000', bid_increment: '500' },
  corporate: { label: 'Corporate cup', team_count: '8', max_squad_size: '15', team_purse: '1000000', base_price: '20000', bid_increment: '5000' },
}
const emptyForm = { name: '', sport: 'cricket', team_count: '', max_squad_size: '', team_purse: '', base_price: '', bid_increment: '' }
const previewRows = 10

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const count = new Intl.NumberFormat('en-IN')

function toWhole(value) {
  const number = Number(value)
  return value !== '' && Number.isInteger(number) && number >= 1 && number <= maxInteger ? number : null
}

function shortRupees(value) {
  if (value >= 1e7) return `₹${+(value / 1e7).toFixed(2)} Cr`
  if (value >= 1e5) return `₹${+(value / 1e5).toFixed(2)} L`
  return rupees.format(value)
}

function MoneyInput({ name, label, hint, value, onChange, invalid }) {
  const number = toWhole(value)
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.affix} data-invalid={invalid || undefined}>
        <span aria-hidden="true">₹</span>
        <input name={name} type="number" inputMode="numeric" min="1" max={maxInteger} step="1" required
          value={value} onChange={onChange} aria-invalid={invalid || undefined} />
      </span>
      <span className={styles.fieldHint}>{number ? shortRupees(number) : hint}</span>
    </label>
  )
}

function CountInput({ name, label, hint, unit, value, onChange, invalid }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.affix} data-invalid={invalid || undefined}>
        <input name={name} type="number" inputMode="numeric" min="1" max={maxInteger} step="1" required
          value={value} onChange={onChange} aria-invalid={invalid || undefined} />
        <span aria-hidden="true">{unit}</span>
      </span>
      <span className={styles.fieldHint}>{hint}</span>
    </label>
  )
}

export default function CreateAuctionPage() {
  const navigate = useNavigate()
  const formRef = useRef(null)
  const [values, setValues] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [errorField, setErrorField] = useState('')

  function update(event) {
    const { name, value } = event.target
    setValues(current => ({ ...current, [name]: value }))
    if (name === errorField) {
      setErrorField('')
      setError('')
    }
  }

  function applyPreset(key) {
    const preset = { ...presets[key] }
    delete preset.label
    setValues(current => ({ ...current, ...preset }))
    setError('')
    setErrorField('')
  }

  function fail(field, message) {
    setError(message)
    setErrorField(field)
    formRef.current?.elements.namedItem(field)?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    const name = values.name.trim()
    if (!name) return fail('name', 'Enter an auction name.')

    const auction = { name, sport: values.sport }
    for (const [field, label] of integerFields) {
      const value = toWhole(values[field])
      if (value === null) {
        return fail(field, values[field] === ''
          ? `Enter a value for ${label.toLowerCase()}.`
          : `${label} must be a whole number from 1 to 2,147,483,647.`)
      }
      auction[field] = value
    }

    setSaving(true)
    setError('')
    setErrorField('')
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

  const teams = toWhole(values.team_count)
  const squad = toWhole(values.max_squad_size)
  const purse = toWhole(values.team_purse)
  const base = toWhole(values.base_price)
  const increment = toWhole(values.bid_increment)

  const notes = []
  if (purse && base && squad && base * squad > purse) {
    notes.push(`A full squad at base price costs ${shortRupees(base * squad)} — more than the purse. Teams won't fill every slot.`)
  }
  if (purse && base && base > purse) notes.push('Base price is higher than the purse. No team could afford a single player.')
  if (base && increment && increment > base) notes.push('Bid increment is bigger than the base price. Bidding will jump quickly.')
  if (teams === 1) notes.push('An auction needs at least two captains to open bidding.')

  const shownTeams = teams ? Math.min(teams, previewRows) : 0
  const fieldProps = field => ({ value: values[field], onChange: update, invalid: errorField === field })

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topBarContent}>
          <Link className={styles.wordmark} to="/dashboard">CLUTCH</Link>
          <Link className={styles.back} to="/dashboard"><span aria-hidden="true">←</span> Dashboard</Link>
        </div>
      </header>

      <main className={styles.content}>
        <header className={styles.pageHeader}>
          <p className={styles.kicker}><span className={styles.dot} aria-hidden="true" /> New auction · Draft</p>
          <h1>Set the table</h1>
          <p className={styles.lede}>Name the event, size the teams and set the money. You can change any of this until bidding opens.</p>
        </header>

        <div className={styles.layout}>
          <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
            {error && <p className={styles.alert} role="alert">{error}</p>}
            <fieldset disabled={saving}>
              <section className={styles.section} aria-labelledby="event-heading">
                <div className={styles.sectionHead}>
                  <span className={styles.step}>01</span>
                  <h2 id="event-heading">The event</h2>
                </div>
                <div className={styles.grid}>
                  <label className={`${styles.field} ${styles.wide}`}>
                    <span className={styles.fieldLabel}>Auction name</span>
                    <input className={styles.input} name="name" required placeholder="e.g. Sunday Premier League 2027"
                      autoComplete="off" value={values.name} onChange={update}
                      aria-invalid={errorField === 'name' || undefined} />
                  </label>
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Sport</span>
                    <select className={styles.input} name="sport" value={values.sport} onChange={update}>
                      <option value="cricket">Cricket</option>
                    </select>
                  </label>
                </div>
              </section>

              <section className={styles.section} aria-labelledby="teams-heading">
                <div className={styles.sectionHead}>
                  <span className={styles.step}>02</span>
                  <h2 id="teams-heading">Teams &amp; squads</h2>
                </div>
                <div className={styles.grid}>
                  <CountInput name="team_count" label="Number of teams" unit="teams" hint="One captain bids for each team" {...fieldProps('team_count')} />
                  <CountInput name="max_squad_size" label="Maximum squad size" unit="players" hint="Most players a team can buy" {...fieldProps('max_squad_size')} />
                </div>
              </section>

              <section className={styles.section} aria-labelledby="money-heading">
                <div className={styles.sectionHead}>
                  <span className={styles.step}>03</span>
                  <h2 id="money-heading">The money</h2>
                </div>
                <div className={styles.presets}>
                  <span>Quick fill</span>
                  {Object.entries(presets).map(([key, preset]) => (
                    <button key={key} type="button" className={styles.chip} onClick={() => applyPreset(key)}>{preset.label}</button>
                  ))}
                </div>
                <div className={`${styles.grid} ${styles.three}`}>
                  <MoneyInput name="team_purse" label="Purse per team" hint="Each team's budget" {...fieldProps('team_purse')} />
                  <MoneyInput name="base_price" label="Base price" hint="Opening bid for every player" {...fieldProps('base_price')} />
                  <MoneyInput name="bid_increment" label="Bid increment" hint="Each raise adds this much" {...fieldProps('bid_increment')} />
                </div>
              </section>

              <div className={styles.submitBar}>
                <p className={styles.submitNote} role={saving ? 'status' : undefined}>
                  {saving ? 'Saving your auction…' : 'Saved as a draft. Add teams and players next.'}
                </p>
                <button className={styles.submit} type="submit">
                  {saving ? 'Saving draft…' : <>Create draft <span aria-hidden="true">→</span></>}
                </button>
              </div>
            </fieldset>
          </form>

          <aside className={styles.sheet} aria-labelledby="sheet-heading">
            <div className={styles.sheetHead}>
              <h2 id="sheet-heading">Auction table</h2>
              <span>Preview</span>
            </div>
            <p className={styles.sheetTitle}>{values.name.trim() || 'Untitled auction'}</p>

            <dl className={styles.board}>
              <div><dt>Teams</dt><dd>{teams ? count.format(teams) : '—'}</dd></div>
              <div><dt>Player slots</dt><dd>{teams && squad ? count.format(teams * squad) : '—'}</dd></div>
              <div><dt>Money in room</dt><dd>{teams && purse ? shortRupees(teams * purse) : '—'}</dd></div>
              <div><dt>Raises to purse</dt><dd>{purse && base && increment && purse >= base ? count.format(Math.floor((purse - base) / increment)) : '—'}</dd></div>
            </dl>

            <table className={styles.table}>
              <thead>
                <tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">Purse</th><th scope="col">Slots</th></tr>
              </thead>
              <tbody>
                {shownTeams === 0 && (
                  <tr><td colSpan="4" className={styles.emptyRow}>Teams appear here as you fill the form.</td></tr>
                )}
                {Array.from({ length: shownTeams }, (_, index) => (
                  <tr key={index}>
                    <td>{String(index + 1).padStart(2, '0')}</td>
                    <td className={styles.muted}>Awaiting captain</td>
                    <td>{purse ? shortRupees(purse) : '—'}</td>
                    <td>{squad ? `0/${squad}` : '—'}</td>
                  </tr>
                ))}
                {teams > previewRows && (
                  <tr><td colSpan="4" className={styles.emptyRow}>+ {count.format(teams - previewRows)} more teams</td></tr>
                )}
              </tbody>
            </table>

            {notes.length > 0 && (
              <ul className={styles.notes}>
                {notes.map(note => <li key={note}>{note}</li>)}
              </ul>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
