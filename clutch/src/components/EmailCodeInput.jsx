import { useId, useState } from 'react'
import styles from './EmailCodeInput.module.css'

export default function EmailCodeInput({ label }) {
  const hintId = useId()
  const [code, setCode] = useState('')

  function pasteCode(event) {
    const pasted = event.clipboardData.getData('text').trim().replace(/[\s-]/g, '')
    if (!/^[0-9]{6,10}$/.test(pasted)) return
    event.preventDefault()
    setCode(pasted)
  }

  return (
    <label>
      {label}
      <span className={styles.field}>
        <input className={styles.input} name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6,10}" maxLength={10} value={code} required aria-describedby={hintId}
          onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ''))}
          onPaste={pasteCode} />
        <span className={styles.boxes} aria-hidden="true">
          {Array.from({ length: Math.max(6, code.length) }, (_, index) => (
            <span className={styles.box} key={index}>{code[index]}</span>
          ))}
        </span>
      </span>
      <span className={styles.hint} id={hintId}>Type the code or paste it from your email.</span>
    </label>
  )
}
