import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <>
      <section style={{ position: 'relative', padding: '100px 0 90px', overflow: 'hidden', textAlign: 'center' }}>
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse 80% 60% at 50% -20%, rgba(59,130,246,0.25), transparent)'
        }} />
        <div className="container" style={{ position: 'relative', maxWidth: 820 }}>
          <div style={{
            display: 'inline-block', background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)',
            color: '#93c5fd', fontSize: '0.85rem', fontWeight: 600, padding: '6px 16px', borderRadius: 100, marginBottom: 28
          }}>
            Global Marketplace · Starting in Kenya
          </div>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 'clamp(2.6rem, 6vw, 4.2rem)',
            fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 24
          }}>
            Where commerce<br />
            <span style={{ background: 'var(--gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              finds its way
            </span>
          </h1>
          <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', maxWidth: 580, margin: '0 auto 36px', lineHeight: 1.7 }}>
            Advertise what you have. Request what you need. Connect with buyers, sellers, transporters and partners across borders.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', justifyContent: 'center', flexWrap: 'wrap', marginBottom: 56 }}>
            <Link to="/register" className="btn btn-primary btn-lg">Start free</Link>
            <Link to="/explore" className="btn btn-outline btn-lg">Explore marketplace</Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, flexWrap: 'wrap' }}>
            {[['6', 'Departments'], ['2-way', 'Supply & Demand'], ['∞', 'Roles per account']].map(([n, l]) => (
              <div key={l} style={{ textAlign: 'center' }}>
                <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 700 }}>{n}</span>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-dim)' }}>{l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '90px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 56px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--primary)' }}>The differentiator</span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem,4vw,2.5rem)', fontWeight: 700, margin: '12px 0 14px' }}>
              Not just listings. Real two-way commerce.
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div className="card">
              <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(59,130,246,0.15)', color: '#60a5fa', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, marginBottom: 20 }}>↑</div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 12 }}>What I Have</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Publish products, services, digital assets, property or opportunities with full details.</p>
              <Link to="/explore" style={{ fontWeight: 600, color: 'var(--primary)' }}>Browse listings →</Link>
            </div>
            <div className="card" style={{ borderColor: 'rgba(34,197,94,0.35)', background: 'linear-gradient(180deg, rgba(34,197,94,0.06) 0%, var(--bg-card) 100%)' }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(34,197,94,0.15)', color: '#4ade80', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, marginBottom: 20 }}>↓</div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 12 }}>What I Need</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>Post a Wanted request. Suppliers respond with offers and quotations.</p>
              <Link to="/wanted" style={{ fontWeight: 600, color: 'var(--primary)' }}>Post a request →</Link>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '60px 0 100px', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem,4vw,2.4rem)', marginBottom: 14 }}>Ready to make commerce find its way?</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.15rem', marginBottom: 32 }}>Join free. List what you have or post what you need.</p>
          <Link to="/register" className="btn btn-primary btn-lg">Create free account</Link>
        </div>
      </section>
    </>
  )
}
