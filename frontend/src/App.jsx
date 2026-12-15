import { useEffect, useState } from 'react';
import { api, tokenStore } from './api';
import AuthForm from './AuthForm';
import LapBoard from './LapBoard';

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(tokenStore.get()));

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
  };

  return (
    <>
      <div className="kerb" aria-hidden="true" />
      <header className="top">
        <h1>Pit Wall</h1>
        <p>Catat lap time terbaikmu di setiap trek dan mobil.</p>
        {user && (
          <div className="who">
            <span>{user.username}</span>
            <button className="ghost" onClick={logout}>Keluar</button>
          </div>
        )}
      </header>
      <main>
        {checking ? (
          <p className="muted">Memeriksa sesi...</p>
        ) : user ? (
          <LapBoard onUnauthorized={logout} />
        ) : (
          <AuthForm onLogin={setUser} />
        )}
      </main>
    </>
  );
}
