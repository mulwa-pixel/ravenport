import { Link, useLocation } from 'react-router-dom'

export default function Navbar() {
  const { pathname } = useLocation()
  const isApp = pathname.startsWith('/app')

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: 'rgba(10,12,16,0.85)', backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border)'
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 68 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.25rem' }}>
          <span style={{
            width: 36, height: 36, background: 'var(--gradient)', borderRadius: 10,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', color: 'white', fontWeight: 800
          }}>R</span>
          RAVENPORT
        </Link>

        <nav style={{ display: 'flex', gap: 28 }}>
          {!isApp ? (
            <>
              <Link to="/explore" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Explore</Link>
              <Link to="/wanted" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Wanted</Link>
              <Link to="/how-it-works" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>How it works</Link>
              <Link to="/about" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>About</Link>
            </>
          ) : (
            <>
              <Link to="/app" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Dashboard</Link>
              <Link to="/app/listings" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>My Listings</Link>
              <Link to="/app/transactions" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Transactions</Link>
              <Link to="/app/messages" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>Messages</Link>
            </>
          )}
        </nav>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {!isApp ? (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-primary">Join free</Link>
            </>
          ) : (
            <Link to="/app/profile" className="btn btn-primary">Profile</Link>
          )}
        </div>
      </div>
    </header>
  )
}
