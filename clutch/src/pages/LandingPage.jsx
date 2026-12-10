import { Link } from 'react-router-dom'
import styles from './LandingPage.module.css'

function LandingPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.logo}>CLUTCH</span>
        <nav className={styles.accountLinks} aria-label="Account navigation">
          <Link to="/login">Organiser Login</Link>
          <Link to="/captain">Captain Dashboard</Link>
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <h1>Run your player auction, your way.</h1>
          <p className={styles.tagline}>
            CLUTCH lets any tournament organiser set up teams and players,
            invite captains, and conduct a live bidding auction from the browser.
          </p>
          <Link to="/signup" className={styles.button}>
            Get started
          </Link>
        </section>

        <section className={styles.features}>
          <div className={styles.card}>
            <h3>For organisers</h3>
            <p>
              Create auctions, manage teams and players, and control the
              auction from start to finish.
            </p>
          </div>
          <div className={styles.card}>
            <h3>For captains</h3>
            <p>
              Join with an invitation link, watch your purse and squad, and
              bid live for the players you want.
            </p>
          </div>
          <div className={styles.card}>
            <h3>For viewers</h3>
            <p>
              Follow any auction through a public link and see every bid and
              sale as it happens.
            </p>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>CLUTCH — Sports Auction Management</footer>
    </div>
  )
}

export default LandingPage
