export default function Placeholder({ title }: { title: string }) {
  return (
    <div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', marginBottom: 12 }}>{title}</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
        This screen is scaffolded and ready for full implementation. The static HTML prototype has the complete UI for this page.
      </p>
      <div className="card">
        <p style={{ color: 'var(--text-muted)' }}>
          Next steps: connect Supabase tables, wire forms, and port the detailed UI from the HTML prototype into this React page.
        </p>
      </div>
    </div>
  )
}
