import { useState } from 'react';
import { api, tokenStore } from './api';

export default function AuthForm({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') await api('/auth/register', { method: 'POST', body: form });
      const res = await api('/auth/login', {
        method: 'POST',
        body: { email: form.email, password: form.password },
      });
      tokenStore.set(res.accessToken);
      onLogin(res.user);
    } catch (err) {
      setError(`${err.status ?? ''} ${err.message}`.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel auth" onSubmit={submit}>
      <div className="auth-heading">
        <span className="eyebrow">DRIVER ACCESS</span>
        <h2>{mode === 'login' ? 'Masuk ke pit wall' : 'Buat akun pembalap'}</h2>
        <p className="muted">Akses catatan lap dan telemetry pribadimu.</p>
      </div>

      <label>Email
        <input type="email" autoComplete="email" placeholder="driver@example.com" required value={form.email} onChange={set('email')} />
      </label>
      {mode === 'register' && (
        <label>Nama pembalap
          <input autoComplete="username" placeholder="Nama pembalap" required minLength={3} maxLength={40} value={form.username} onChange={set('username')} />
        </label>
      )}
      <label>Password
        <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Minimal 8 karakter" required minLength={8} maxLength={72} value={form.password} onChange={set('password')} />
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      <button className="primary" disabled={busy}>
        {mode === 'login' ? 'Masuk' : 'Daftar dan masuk'}
      </button>
      <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
      </button>
    </form>
  );
}
