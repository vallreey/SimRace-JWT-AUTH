import { useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import AuthForm from './AuthForm';
import LapBoard from './LapBoard';
import { PAGES } from './Pages';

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

  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const change = () => setHash(window.location.hash);
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const page = PAGES[hash.slice(2)];
  const Page = page?.[1];
  useEffect(() => {
    if (page) window.scrollTo(0, 0);
    else document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, user]);
  const links = [
    ['#overview', 'Overview'],
    ['#catat-lap', 'Catat lap'],
    ['#grafik-lap', 'Grafik'],
    ...Object.entries(PAGES).map(([k, [label]]) => [`#/${k}`, label]),
  ];

  const isActive = (h) => {
    if (h.startsWith('#/')) return hash === h;
    if (!page && h === '#overview') return !hash || hash === '#overview';
    return hash === h;
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    setMobileMenuOpen(false);
    window.location.hash = '';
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
              {links.map(([h, t]) => (
                <a key={h} href={h} className={isActive(h) ? 'active' : ''}>{t}</a>
              ))}
            </nav>
          )}
          <div className="nav-actions">
            {user && (
              <a className="driver-badge" href="#/profil" title="Lihat profil pembalap">
                <span aria-hidden="true">●</span>
                {user.raceNumber != null ? `#${user.raceNumber} ` : ''}{user.username}
              </a>
            )}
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
            {links.map(([h, t]) => (
              <a key={h} href={h} className={isActive(h) ? 'active' : ''} onClick={() => setMobileMenuOpen(false)}>{t}</a>
            ))}
          </nav>
        )}
      </header>
      {checking ? (
        <main className="page-status"><p className="muted">Memeriksa sesi...</p></main>
      ) : user && page ? (
        <main className="page">
          <div className="page-header">
            <span className="section-kicker">PIT WALL MODULE</span>
            <h1>{page[0]}</h1>
          </div>
          <Page user={user} onUnauthorized={logout} onUserUpdate={setUser} />
        </main>
      ) : user ? (
        <LapBoard onUnauthorized={logout} driver={user.username} user={user} />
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
