import { useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import AuthForm from './AuthForm';
import LapBoard from './LapBoard';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pulihkan sesi: jika token tersimpan, cek ke /auth/me (endpoint privat).
  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setChecking(false));
  }, []);

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="nav-shell">
          <a className="brand" href={user ? '#overview' : '#top'}>
            <img className="brand-mark" src="/images/logo.jpeg" alt="" aria-hidden="true" />
            <span className="brand-copy">
              <strong>PIT WALL</strong>
              <small>SIM TELEMETRY HUB</small>
            </span>
          </a>
          {user && (
            <nav className="desktop-nav" aria-label="Navigasi utama">
              <a href="#overview">Overview</a>
              <a href="#buat-draf">Draf AI</a>
              <a href="#catat-lap">Catat Lap</a>
              <a href="#riwayat-lap">Riwayat Lap</a>
              <a href="#uji-keamanan">Uji Keamanan</a>
            </nav>
          )}
          <div className="nav-actions">
            {user && <span className="driver-badge"><span aria-hidden="true">●</span>{user.username}</span>}
            {user && <button type="button" className="ghost" onClick={logout}>Keluar</button>}
            {user && (
              <button
                type="button"
                className="menu-toggle"
                aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? '×' : '☰'}
              </button>
            )}
          </div>
        </div>
        {user && mobileMenuOpen && (
          <nav className="mobile-nav" aria-label="Navigasi seluler">
            <a href="#overview" onClick={() => setMobileMenuOpen(false)}>Overview</a>
            <a href="#buat-draf" onClick={() => setMobileMenuOpen(false)}>Buat draf lap dengan AI</a>
            <a href="#catat-lap" onClick={() => setMobileMenuOpen(false)}>Catat lap baru</a>
            <a href="#riwayat-lap" onClick={() => setMobileMenuOpen(false)}>Riwayat lap</a>
            <a href="#uji-keamanan" onClick={() => setMobileMenuOpen(false)}>Uji keamanan</a>
          </nav>
        )}
      </header>
      {checking ? (
        <main className="page-status"><p className="muted">Memeriksa sesi...</p></main>
      ) : user ? (
        <LapBoard onUnauthorized={logout} driver={user.username} />
      ) : (
        <main className="auth-stage" id="top">
          <section className="auth-intro">
            <span className="eyebrow"><span className="status-dot" /> SIM RACING TELEMETRY</span>
            <h1>Setiap milidetik<br /><span>punya cerita.</span></h1>
            <p>Catat performa, rapikan detail setup, dan pantau lap tercepatmu dalam satu pit wall.</p>
            <div className="auth-values">
              <span>01 <b>Catat lap</b></span>
              <span>02 <b>Analisis setup</b></span>
              <span>03 <b>Kejar personal best</b></span>
            </div>
          </section>
          <AuthForm onLogin={setUser} />
        </main>
      )}
      <footer className="site-footer">
        <a className="footer-brand" href={user ? '#overview' : '#top'}><span className="footer-mark" />Pit Wall</a>
        <span>Dark motorsport telemetry for sim racers.</span>
        {user && (
          <nav aria-label="Navigasi footer">
            <a href="#buat-draf">Draf AI</a>
            <a href="#catat-lap">Catat lap</a>
            <a href="#riwayat-lap">Riwayat</a>
          </nav>
        )}
      </footer>
    </div>
  );
}
