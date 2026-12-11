import { useEffect, useState } from 'react'
import { photoBucket, photoTypes } from '../lib/auctionPhotos.js'
import { supabase } from '../lib/supabase.js'
import styles from './AuctionPhoto.module.css'

export function AuctionPhotoField({ label, disabled, onChange }) {
  return (
    <label className={styles.field}>
      {label} (optional)
      <input type="file" accept={photoTypes} disabled={disabled}
        onChange={event => onChange(event.target.files[0] ?? null)} />
      <span>JPEG, PNG, or WebP · up to 5 MB</span>
    </label>
  )
}

export default function AuctionPhoto({ path, alt, className, size = 56, expiresIn = 300 }) {
  const [signedUrl, setSignedUrl] = useState(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false
    supabase.storage.from(photoBucket).createSignedUrl(path, expiresIn).then(({ data }) => {
      if (!cancelled && data?.signedUrl) setSignedUrl({ path, url: data.signedUrl })
    }).catch(() => {})
    return () => { cancelled = true }
  }, [path, expiresIn])

  if (!path || signedUrl?.path !== path) return null
  return <img className={className ?? styles.avatar} src={signedUrl.url} alt={alt} width={size} height={size} />
}
