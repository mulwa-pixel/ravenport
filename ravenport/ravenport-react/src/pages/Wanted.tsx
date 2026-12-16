import { Link } from 'react-router-dom'

const requests = [
  { cat: 'Agriculture', title: 'Looking for 10 tonnes of maize — Grade 1', budget: 'KES 2.5M', loc: 'Nairobi, KE', time: 'Within 14 days', offers: 7 },
  { cat: 'Services · Transport', title: 'Need refrigerated transport — 15 pallets, Mombasa to Kampala', budget: 'KES 80k–120k', loc: 'Mombasa → Kampala', time: 'Next week', offers: 3 },
  { cat: 'Digital', title: 'Custom inventory + invoicing web app for SME', budget: 'USD 1,500–3,000', loc: 'Remote / Nairobi', time: '6–8 weeks', offers: 12 },
  { cat: 'Property', title: 'Seeking commercial land — 1–3 acres near major road', budget: 'Up to KES 45M', loc: 'Greater Nairobi', time: 'Flexible', offers: 4 },
]

export default function Wanted() {
  return (
    <div className="container" style={{ padding: '60px 24px 80px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem,4vw,2.6rem)', marginBottom: 12 }}>Wanted requests</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: 560, marginBottom: 16 }}>
        Buyers post what they need. Suppliers respond with offers.
      </p>
      <Link to="/register" className="btn btn-primary" style={{ marginBottom: 32 }}>Post a Wanted request</Link>

      <div style={{ display: 'grid', gap: 20, maxWidth: 800 }}>
        {requests.map((r, i) => (
          <div key={i} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary)' }}>{r.cat}</div>
              <span style={{ background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600, fontSize: '0.9rem', padding: '4px 12px', borderRadius: 100 }}>Budget: {r.budget}</span>
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, marginBottom: 8 }}>{r.title}</h3>
            <div style={{ display: 'flex', gap: 20, fontSize: '0.85rem', color: 'var(--text-dim)', flexWrap: 'wrap' }}>
              <span>📍 {r.loc}</span>
              <span>⏱ {r.time}</span>
              <span>💬 {r.offers} offers</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
