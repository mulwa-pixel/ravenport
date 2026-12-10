import { Link } from 'react-router-dom'

const listings = [
  { cat: 'Agriculture', title: 'Grade A Avocados — 5 tonnes available', price: 'KES 180/kg', loc: "Murang'a, KE", icon: '🌾' },
  { cat: 'Services · Transport', title: 'Refrigerated truck — Nairobi to Mombasa', price: 'From KES 45,000', loc: 'Nairobi, KE', icon: '🚛' },
  { cat: 'Digital', title: 'Inventory management SaaS — annual license', price: 'USD 299/yr', loc: 'Global', icon: '💻' },
  { cat: 'Merchandise', title: 'Construction steel — 20mm & 16mm rods', price: 'KES 125,000/ton', loc: 'Athi River, KE', icon: '🏗️' },
  { cat: 'Property', title: 'Warehouse for lease — 2,400 m²', price: 'KES 850k/mo', loc: 'Industrial Area, KE', icon: '🏢' },
  { cat: 'Opportunities', title: 'Distributor wanted — organic fertilizers', price: 'Partnership', loc: 'East Africa', icon: '🤝' },
]

export default function Explore() {
  return (
    <div className="container" style={{ padding: '60px 24px 80px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem,4vw,2.6rem)', marginBottom: 12 }}>Explore the marketplace</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: 560, marginBottom: 32 }}>
        Discover products, services, digital assets, property and opportunities.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24 }}>
        {listings.map((l, i) => (
          <div key={i} className="card" style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }}>
            <div style={{ height: 160, background: 'linear-gradient(135deg, #1e293b, #0f172a)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>{l.icon}</div>
            <div style={{ padding: 20 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--primary)', marginBottom: 8 }}>{l.cat}</div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: 8, lineHeight: 1.35 }}>{l.title}</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                <span style={{ fontWeight: 700, color: 'var(--text)', fontSize: '1.1rem' }}>{l.price}</span>
                <span>📍 {l.loc}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40, textAlign: 'center' }}>
        <Link to="/register" className="btn btn-primary">Join to list or enquire</Link>
      </div>
    </div>
  )
}
