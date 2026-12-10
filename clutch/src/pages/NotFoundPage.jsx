import { Link } from 'react-router-dom'
import AppBar from '../components/AppBar.jsx'
import styles from './NotFoundPage.module.css'

export default function NotFoundPage() {
  return (
    <div className={styles.screen}>
      <AppBar />
      <main className={styles.main}>
        <p className={styles.code} aria-hidden="true">404</p>
        <h1>Out of bounds</h1>
        <p className={styles.text}>The page you are looking for does not exist.</p>
        <Link className={styles.home} to="/">Back to home</Link>
      </main>
    </div>
  )
}
