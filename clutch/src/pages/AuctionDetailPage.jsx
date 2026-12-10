import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import AuctionTeams from './AuctionTeams.jsx'
import AuctionPlayers from './AuctionPlayers.jsx'
import AuctionSettingsForm from './AuctionSettingsForm.jsx'
import AuctionReadiness from './AuctionReadiness.jsx'
import StartAuctionButton from './StartAuctionButton.jsx'
import OrganiserLiveAuction from './OrganiserLiveAuction.jsx'
import ShareInvite from './ShareInvite.jsx'
import publicView from './PublicAuctionPage.module.css'
import styles from './AuctionDetailPage.module.css'

const sections = ['Overview', 'Teams', 'Players']
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
const createdDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' })

export default function AuctionDetailPage() {
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const section = sections.find(label => label.toLowerCase() === searchParams.get('section')) ?? 'Overview'
  const [result, setResult] = useState(null)
  const [savedId, setSavedId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAuction() {
      try {
        const { data, error } = await supabase
          .from('auctions')
          .select('name, sport, status, team_count, max_squad_size, team_purse, base_price, bid_increment, created_at')
          .eq('id', id)
          .abortSignal(controller.signal)
          .maybeSingle()
        if (!controller.signal.aborted) setResult({ id, data, error: error?.code === '22P02' ? null : error })
      } catch {
        if (!controller.signal.aborted) setResult({ id, error: true })
      }
    }

    loadAuction()
    return () => controller.abort()
  }, [id])

  const current = result?.id === id ? result : null
  const auction = current?.data
  const editing = section === 'Overview' && auction?.status === 'draft' && searchParams.get('edit') === 'settings'
  const updateAuctionStatus = useCallback(status => {
    setResult(previous => previous?.id === id && previous.data?.status !== status
      ? { ...previous, data: { ...previous.data, status } }
      : previous)
  }, [id])

  function saveSettings(data) {
    setResult({ id, data, error: null })
    setSavedId(id)
    setSearchParams({}, { replace: true })
  }

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.container}>
          <Link className={styles.wordmark} to="/dashboard">CLUTCH</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>
      </header>

      <main className={`${styles.container} ${styles.content}`}>
        {!current && <p role="status">Loading auction…</p>}
        {current?.error && <p role="alert">Could not load the auction. Refresh to try again.</p>}
        {current && !current.error && !auction && <h1>Auction not found</h1>}

        {auction && (
          <>
            <header className={styles.auctionHeader}>
              <div>
                <h1>{auction.name}</h1>
                <p>
                  <span className={styles.sport}>{auction.sport}</span>
                  {' · Created '}
                  <time dateTime={auction.created_at}>{createdDate.format(new Date(auction.created_at))}</time>
                </p>
              </div>
              <div className={styles.teamActions}>
                <span className={styles.status}>{auction.status}</span>
                {section === 'Overview' && auction.status === 'draft' && !editing && (
                  <Link className={styles.secondaryButton} to="?edit=settings" onClick={() => setSavedId(null)}>Edit settings</Link>
                )}
              </div>
            </header>

            <nav className={styles.sections} aria-label="Auction sections">
              {sections.map(label => (
                <Link
                  key={label}
                  to={label === 'Overview' ? { search: '' } : { search: `?section=${label.toLowerCase()}` }}
                  aria-current={section === label ? 'page' : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>

            {section === 'Overview' && !editing && savedId === id && <p role="status">Auction settings saved.</p>}
            {editing ? (
              <AuctionSettingsForm
                key={id}
                auctionId={id}
                auction={auction}
                onSaved={saveSettings}
                onCancel={() => setSearchParams({}, { replace: true })}
              />
            ) : section === 'Overview' ? (
              <div className={styles.settings}>
                <section className={styles.card} aria-labelledby="bidding-settings">
                  <h2 id="bidding-settings">Bidding settings</h2>
                  <dl className={styles.values}>
                    <div><dt>Purse per team</dt><dd>{rupees.format(auction.team_purse)}</dd></div>
                    <div><dt>Base price</dt><dd>{rupees.format(auction.base_price)}</dd></div>
                    <div><dt>Bid increment</dt><dd>{rupees.format(auction.bid_increment)}</dd></div>
                  </dl>
                </section>
                <section className={styles.card} aria-labelledby="team-settings">
                  <h2 id="team-settings">Team setup</h2>
                  <dl className={styles.values}>
                    <div><dt>Number of teams</dt><dd>{auction.team_count}</dd></div>
                    <div><dt>Maximum squad size</dt><dd>{auction.max_squad_size}</dd></div>
                  </dl>
                </section>
                {auction.status === 'draft' && (
                  <AuctionReadiness key={id} auctionId={id} onReady={data => {
                    setResult(previous => previous?.id === id ? { id, data, error: null } : previous)
                    setSavedId(null)
                  }} />
                )}
                {auction.status === 'ready' && (
                  <StartAuctionButton key={id} id={id} onStarted={updateAuctionStatus} />
                )}
                {['live', 'paused', 'completed', 'dissolved'].includes(auction.status) && (
                  <OrganiserLiveAuction key={id} id={id} status={auction.status} formatMoney={rupees.format} onStatus={updateAuctionStatus} />
                )}
                <section className={`${styles.card} ${publicView.shareCard}`} aria-labelledby="public-view-heading">
                  <h2 id="public-view-heading">Spectator view</h2>
                  <ShareInvite
                    key={id}
                    label="Share live view"
                    instructions="Anyone with this link can watch the auction. Generating a new link replaces the previous one."
                    endpoint="create_auction_view_link"
                    params={{ auction_id: id }}
                    path="/a"
                  />
                </section>
              </div>
            ) : section === 'Teams' ? (
              <AuctionTeams key={id} auctionId={id} auction={auction} formatMoney={rupees.format} />
            ) : (
              <AuctionPlayers key={id} auctionId={id} auctionStatus={auction.status} />
            )}
          </>
        )}
      </main>
    </div>
  )
}
