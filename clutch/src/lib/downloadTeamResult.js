import { playerRoles } from './playerRoles.js'

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
})

function filePart(name) {
  return name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60).toLowerCase()
}

export async function downloadTeamResult(auctionName, team, showPrices) {
  const canvas = document.createElement('canvas')
  const width = 1080
  const inset = 72
  const rosterY = showPrices ? 550 : 350
  const rowHeight = 88
  const height = rosterY + Math.max(team.players.length, 1) * rowHeight + 104
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Unable to create a team card on this device.')

  function label(value, x, y, { size = 24, color = '#f8f6eb', weight = 600, maxWidth, align = 'left' } = {}) {
    ctx.font = `${weight} ${size}px system-ui, sans-serif`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y, maxWidth)
  }

  const right = width - inset
  const innerWidth = right - inset
  const accent = '#ffd25f'
  const muted = '#b7c7bf'
  const background = ctx.createLinearGradient(0, 0, width, height)
  background.addColorStop(0, '#144331')
  background.addColorStop(1, '#0b1712')
  ctx.fillStyle = background
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, width, 12)

  label('CLUTCH', inset, 78, { size: 28, color: accent, weight: 900 })
  label('FINAL RESULTS', right, 78, { color: muted, align: 'right' })
  label(auctionName, inset, 136, { size: 28, color: muted, maxWidth: innerWidth })
  label(team.name, inset, 217, { size: 66, weight: 900, maxWidth: innerWidth })
  label(team.captain_jersey_number == null ? 'CAPTAIN' : `CAPTAIN · #${team.captain_jersey_number}`,
    inset, 266, { size: 20, color: accent, weight: 800 })
  label(team.captain_name || 'Unassigned', inset, 301, { size: 30, maxWidth: innerWidth })

  if (showPrices) {
    const priced = team.players.filter(player => typeof player.sale_price === 'number')
    const spent = priced.reduce((total, player) => total + player.sale_price, 0)
    const highest = priced.reduce((top, player) => !top || player.sale_price > top.sale_price ? player : top, null)
    const stats = [
      { title: 'TOTAL SPENT', value: priced.length === team.players.length ? money.format(spent) : 'Unavailable' },
      { title: 'PURSE LEFT', value: team.purse_remaining == null ? 'Unavailable' : money.format(team.purse_remaining) },
      { title: 'HIGHEST BUY', value: highest ? money.format(highest.sale_price) : '—', detail: highest?.name },
    ]
    const columnWidth = innerWidth / stats.length
    ctx.fillStyle = '#102a20'
    ctx.fillRect(inset, 337, innerWidth, 138)
    stats.forEach(({ title, value, detail }, index) => {
      const x = inset + index * columnWidth + 20
      label(title, x, 376, { size: 20, color: accent })
      label(value, x, 422, { size: 32, weight: 800, maxWidth: columnWidth - 40 })
      if (detail) label(detail, x, 454, { size: 21, color: muted, maxWidth: columnWidth - 40 })
    })
  }

  label(`SQUAD · ${team.players.length} SIGNED`, inset, rosterY - 18, { color: accent, weight: 800 })
  if (showPrices) label('SALE PRICE', right - 20, rosterY - 18, { color: accent, align: 'right' })
  if (!team.players.length) label('No players signed', inset, rosterY + 52, { size: 30, color: muted })

  team.players.forEach((player, index) => {
    const y = rosterY + index * rowHeight
    ctx.fillStyle = index % 2 === 0 ? '#1a392c' : '#132b21'
    ctx.fillRect(inset, y, innerWidth, rowHeight)
    const nameWidth = innerWidth - (showPrices ? 255 : 40)
    label(player.name, inset + 20, y + 36, { size: 30, weight: 800, maxWidth: nameWidth })
    const role = playerRoles[player.role] ?? player.role
    const details = [role, player.jersey_number != null ? `#${player.jersey_number}` : null].filter(Boolean)
    label(details.join('  ·  '), inset + 20, y + 66, { size: 21, color: muted, maxWidth: nameWidth })
    if (showPrices) {
      label(player.sale_price == null ? '—' : money.format(player.sale_price), right - 20, y + 52,
        { size: 29, weight: 800, maxWidth: 195, align: 'right' })
    }
  })

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Unable to export the team card. Please try again.')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filePart(auctionName) || 'clutch'}-${filePart(team.name) || 'team'}-${showPrices ? 'with-prices' : 'squad'}.png`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
