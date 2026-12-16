import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!isSupabaseConfigured) {
      // Demo mode — no real backend
      setTimeout(() => {
        setLoading(false)
        navigate('/app')
      }, 600)
      return
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) setError(error.message)
    else navigate('/app')
  }

  return (
    <div style={{ maxWidth: 480, margin: '60px auto 100px', padding: '0 24px' }}>
      <div className="card" style={{ padding: 40 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', marginBottom: 8 }}>Welcome back</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>Log in to manage listings, requests and transactions.</p>
        {!isSupabaseConfigured && (
          <p style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: '0.9rem', color: '#93c5fd', marginBottom: 20 }}>
            Demo mode: any email/password will work. Connect Supabase for real auth.
          </p>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          {error && <p style={{ color: '#f87171', marginBottom: 12, fontSize: '0.9rem' }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Signing in…' : 'Log in'}
          </button>
        </form>
        <p style={{ marginTop: 28, textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
          Don’t have an account? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 500 }}>Join free</Link>
        </p>
      </div>
    </div>
  )
}
