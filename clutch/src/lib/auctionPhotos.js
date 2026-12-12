import { supabase } from './supabase.js'

export const photoBucket = 'auction-profile-photos'
export const photoTypes = 'image/jpeg,image/png,image/webp'
const maxPhotoBytes = 5 * 1024 * 1024

export function validateAuctionPhoto(file) {
  if (!photoTypes.split(',').includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, or WebP photo.')
  }
  if (file.size === 0 || file.size > maxPhotoBytes) {
    throw new Error('Choose a photo up to 5 MB.')
  }
}

export async function uploadAuctionPhoto(file, token, kind, previous) {
  validateAuctionPhoto(file)
  if (previous?.file === file && previous.expiresAt > Date.now()) return previous

  const { data: path, error: reserveError } = await supabase.rpc('reserve_auction_photo', {
    token,
    photo_kind: kind,
  })
  if (reserveError) throw new Error(reserveError.message)

  const { error } = await supabase.storage.from(photoBucket).upload(path, file, { contentType: file.type })
  if (error) throw new Error(error.message)

  return { file, path, expiresAt: Date.now() + 14 * 60_000 }
}
