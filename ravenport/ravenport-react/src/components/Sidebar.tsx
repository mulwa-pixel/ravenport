import { Link, useLocation } from 'react-router-dom'

const links = [
  { section: 'Marketplace', items: [
    { to: '/app', label: 'Overview' },
    { to: '/app/listings', label: 'My Listings' },
    { to: '/app/wanted', label: 'My Wanted' },
    { to: '/app/listings/new', label: '+ New Listing' },
    { to: '/app/wanted/new', label: '+ New Wanted' },
  ]},
  { section: 'Commerce', items: [
    { to: '/app/transactions', label: 'Transactions' },
    { to: '/app/messages', label: 'Messages' },
    { to: '/app/offers', label: 'Offers' },
    { to: '/app/disputes', label: 'Disputes' },
  ]},
  { section: 'Operations', items: [
    { to: '/app/logistics', label: 'Logistics' },
    { to: '/app/wallet', label: 'Wallet' },
  ]},
  { section: 'Intelligence', items: [
    { to: '/app/analytics', label: 'Analytics' },
    { to: '/app/matches', label: 'Smart Matches' },
  ]},
  { section: 'Account', items: [
    { to: '/app/profile', label: 'Profile & Verification' },
    { to: '/app/settings', label: 'Settings' },
    { to: '/app/international', label: 'International' },
  ]},
]

export default function Sidebar() {
  const { pathname } = useLocation()

  return (
    <aside style={{
      background: 'var(--bg-elevated)', borderRight: '1px solid var(--border)',
      padding: '28px 16px', position: 'sticky', top: 68, height: 'calc(100vh - 68px)', overflowY: 'auto'
    }}>
      {links.map(group => (
        <div key={group.section} style={{ marginBottom: 28 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)', padding: '0 12px', marginBottom: 10 }}>
            {group.section}
          </div>
          {group.items.map(item => {
            const active = pathname === item.to
            return (
              <Link key={item.to} to={item.to} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8,
                color: active ? '#93c5fd' : 'var(--text-muted)', fontSize: '0.92rem', fontWeight: 500,
                background: active ? 'rgba(59,130,246,0.12)' : 'transparent', marginBottom: 2
              }}>
                {item.label}
              </Link>
            )
          })}
        </div>
      ))}
    </aside>
  )
}
