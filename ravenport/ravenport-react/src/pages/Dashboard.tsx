import { Link } from 'react-router-dom'

const stats = [
  { label: 'Active Listings', value: '7', change: '+2 this week' },
  { label: 'Open Wanted', value: '3', change: '12 offers received' },
  { label: 'Active Transactions', value: '4', change: '2 awaiting payment' },
  { label: 'Unread Messages', value: '9', change: '3 new today' },
]

const transactions = [
  { ref: 'RVN-24091', item: 'Grade A Avocados · 2 tonnes', party: 'FreshMart Ltd', amount: 'KES 360,000', status: 'pending', label: 'Awaiting payment' },
  { ref: 'RVN-24087', item: 'Refrigerated transport', party: 'GreenValley Farms', amount: 'KES 52,000', status: 'active', label: 'In transit' },
  { ref: 'RVN-24082', item: 'Inventory SaaS license', party: 'TechFlow KE', amount: 'USD 299', status: 'completed', label: 'Completed' },
  { ref: 'RVN-24079', item: 'Construction steel · 5 tons', party: 'BuildRight Co.', amount: 'KES 625,000', status: 'disputed', label: 'Dispute open' },
]

export default function Dashboard() {
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, gap: 20, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', letterSpacing: '-0.02em' }}>Welcome back</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Here’s what’s happening in your marketplace today.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/app/listings/new" className="btn btn-primary">+ New Listing</Link>
          <Link to="/app/wanted/new" className="btn btn-outline">+ Wanted Request</Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
        {stats.map(s => (
          <div key={s.label} className="card" style={{ padding: 20 }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginBottom: 8 }}>{s.label}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700 }}>{s.value}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--accent)', marginTop: 6 }}>{s.change}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '1.05rem' }}>Recent Transactions</h3>
          <Link to="/app/transactions" style={{ fontWeight: 600, color: 'var(--primary)', fontSize: '0.95rem' }}>View all →</Link>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Reference', 'Item', 'Counterparty', 'Amount', 'Status'].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '12px 22px', fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-dim)', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map(tx => (
              <tr key={tx.ref}>
                <td style={{ padding: '14px 22px', fontSize: '0.92rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>{tx.ref}</td>
                <td style={{ padding: '14px 22px', fontSize: '0.92rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>{tx.item}</td>
                <td style={{ padding: '14px 22px', fontSize: '0.92rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>{tx.party}</td>
                <td style={{ padding: '14px 22px', fontSize: '0.92rem', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>{tx.amount}</td>
                <td style={{ padding: '14px 22px', fontSize: '0.92rem', borderBottom: '1px solid var(--border)' }}>
                  <span className={`status status-${tx.status}`}>{tx.label}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
