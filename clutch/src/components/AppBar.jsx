import { Link } from 'react-router-dom'
import styles from './AppBar.module.css'

export function Wordmark({ to = '/' }) {
  return (
    <Link className={styles.wordmark} to={to} aria-label="CLUTCH home">
      <span className={styles.mark} aria-hidden="true" />
      CLUTCH
    </Link>
  )
}

export default function AppBar({ home = '/', label, wide = false, children }) {
  return (
    <header className={styles.bar}>
      <div className={styles.inner} data-wide={wide || undefined}>
        <div className={styles.left}>
          <Wordmark to={home} />
          {label && <span className={styles.label}>{label}</span>}
        </div>
        {children && <div className={styles.right}>{children}</div>}
      </div>
    </header>
  )
}
