import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

export default function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [country, setCountry] = useState('KE')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!isSupabaseConfigured) {
      setTimeout(() => { setLoading(false); navigate('/app') }, 600)
      return
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, country } }
    })
    setLoading(false)
    if (signUpError) setError(signUpError.message)
    else if (data.user) navigate('/app')
  }

  return (
    <div style={{ maxWidth: 480, margin: '60px auto 100px', padding: '0 24px' }}>
      <div className="card" style={{ padding: 40 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', marginBottom: 8 }}>Join RAVENPORT</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32 }}>Create your free account. One profile can buy, sell, transport and provide services.</p>
        {!isSupabaseConfigured && (
          <p style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: '0.9rem', color: '#93c5fd', marginBottom: 20 }}>
            Demo mode: registration is simulated. Connect Supabase for real accounts.
          </p>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full name</label>
            <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Jane Wanjiku" required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <div className="form-group">
            <label>Country</label>
            <select value={country} onChange={e => setCountry(e.target.value)}>
              <option value="KE">Kenya</option>
              <option value="UG">Uganda</option>
              <option value="TZ">Tanzania</option>
              <option value="RW">Rwanda</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Create a strong password" required minLength={6} />
          </div>
          {error && <p style={{ color: '#f87171', marginBottom: 12, fontSize: '0.9rem' }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Creating account…' : 'Create free account'}
          </button>
        </form>
        <p style={{ marginTop: 28, textAlign: 'center', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 500 }}>Log in</Link>
        </p>
      </div>
    </div>
  )
}
