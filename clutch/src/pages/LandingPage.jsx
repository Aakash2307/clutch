import { Link } from 'react-router-dom'
import AppBar from '../components/AppBar.jsx'
import styles from './LandingPage.module.css'

const ticker = [
  'Sold · R. Iyer → Night Owls · ₹48,000',
  'New lot · K. Bhatt · All-rounder',
  'Unsold · M. Das',
  'Sold · A. Khan → Harbour XI · ₹31,500',
  'Final call · 5 seconds',
  'Sold · S. Pillai → Ridge Riders · ₹62,000',
]

const roles = [
  ['01', 'Organisers', 'Set the purse, base price and squad size. Add teams and players, then run the room with pause, restart and dissolve controls.'],
  ['02', 'Captains', 'Join from an invite link, check in when ready and bid from your phone. Your purse and squad update after every sale.'],
  ['03', 'Spectators', 'Open a public link and watch the full auction table: the current lot, every bid, and each team’s purse and squad.'],
]

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <AppBar>
        <Link to="/captain">Captain dashboard</Link>
        <Link to="/login">Organiser login</Link>
      </AppBar>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}><span className={styles.live} aria-hidden="true" /> Live player auctions</p>
            <h1>
              <span>Every bid.</span>
              <span>Every team.</span>
              <span className={styles.accent}>One table.</span>
            </h1>
            <p className={styles.tagline}>
              CLUTCH runs the whole player auction for your tournament: teams, purses, timed lots and live bidding, from the browser.
            </p>
            <div className={styles.ctas}>
              <Link to="/signup" className={styles.primary}>Start an auction <span aria-hidden="true">→</span></Link>
              <Link to="/login" className={styles.ghost}>I already organise</Link>
            </div>
          </div>

          <div className={styles.demo} aria-hidden="true">
            <div className={styles.demoHead}>
              <span>Lot 14</span>
              <span className={styles.demoLive}><i /> Live</span>
            </div>
            <p className={styles.demoRole}>All-rounder · #27</p>
            <p className={styles.demoName}>K. Bhatt</p>
            <div className={styles.demoBid}>
              <span>Highest bid</span>
              <strong>₹42,500</strong>
              <em>Night Owls</em>
            </div>
            <div className={styles.demoClock}><span /></div>
            <ol className={styles.demoBids}>
              <li><span>Night Owls</span><b>₹42,500</b></li>
              <li><span>Harbour XI</span><b>₹40,000</b></li>
              <li><span>Ridge Riders</span><b>₹37,500</b></li>
            </ol>
          </div>
        </section>

        <div className={styles.ticker} aria-hidden="true">
          <div className={styles.track}>
            {[...ticker, ...ticker].map((item, index) => <span key={index}>{item}</span>)}
          </div>
        </div>

        <section className={styles.roles} aria-label="Who CLUTCH is for">
          {roles.map(([number, title, text]) => (
            <article key={number} className={styles.role}>
              <span className={styles.roleNumber}>{number}</span>
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className={styles.footer}>
        <span>CLUTCH</span>
        <span>Sports auction management</span>
      </footer>
    </div>
  )
}
