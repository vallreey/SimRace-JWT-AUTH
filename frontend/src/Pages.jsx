import { useEffect, useState } from 'react';
import { api } from './api';
import CarList from './Cars';
import { CARS, TRACKS, GAME_BIO } from './data';
import { formatLapTime } from './time';

const useInLog = (pick) => {
  sessionStorage.setItem('pick', JSON.stringify(pick));
  window.location.hash = 'catat-lap';
};

function Garage() {
  return <CarList onPick={(c) => useInLog({ car: c.name, game: c.games[0] })} />;
}

function Tracks() {
  return (
    <div className="card-grid">
      {TRACKS.map((t) => (
        <article className="panel" key={t.name}>
          <h2>{t.name}</h2>
          <p className="muted">{t.country}, {t.km} km, {t.turns} tikungan</p>
          <p>{t.tip}</p>
          <button type="button" className="ghost" onClick={() => useInLog({ track: t.name })}>Catat lap di sini</button>
        </article>
      ))}
    </div>
  );
}

function Games() {
  return (
    <div className="card-grid">
      {GAME_BIO.map(([name, dev, year, bio]) => (
        <article className="panel" key={name}>
          <h2>{name}</h2>
          <p className="muted">{dev}, {year}</p>
          <p>{bio}</p>
        </article>
      ))}
    </div>
  );
}

function Profile({ user, onUnauthorized }) {
  const key = `profile:${user.id}`;
  const [p, setP] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  });
  const [laps, setLaps] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    api('/laps').then(setLaps).catch((e) => (e.status === 401 ? onUnauthorized() : setMsg(e.message)));
  }, []);
  const top = (k) => {
    const n = {};
    laps.forEach((l) => { n[l[k]] = (n[l[k]] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'Belum ada';
  };
  const best = {};
  laps.forEach((l) => {
    const k = `${l.track}, ${l.car}, ${l.game}`;
    best[k] = Math.min(best[k] ?? Infinity, l.lapTimeMs);
  });
  const field = (k, label, props) => (
    <label>{label}<input value={p[k] || ''} onChange={(e) => { setP({ ...p, [k]: e.target.value }); setMsg(''); }} {...props} /></label>
  );
  const save = (e) => {
    e.preventDefault();
    localStorage.setItem(key, JSON.stringify(p));
    setMsg('Profil disimpan di browser ini.');
  };
  return (
    <div className="card-grid">
      <form className="panel form-stack" onSubmit={save}>
        <h2>{user.username}</h2>
        <p className="muted">{user.email}</p>
        {field('number', 'Nomor balap', { type: 'number', min: 0, max: 999 })}
        {field('team', 'Tim', { maxLength: 40 })}
        {field('car', 'Mobil favorit', { list: 'fav-cars' })}
        <datalist id="fav-cars">{CARS.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        {field('bio', 'Bio', { maxLength: 160 })}
        <button className="primary">Simpan profil</button>
        {msg && <p role="status">{msg}</p>}
      </form>
      <article className="panel">
        <h2>Statistik</h2>
        <p>Total lap: {laps.length}</p>
        <p>Game tersering: {top('game')}</p>
        <p>Trek tersering: {top('track')}</p>
        <p>Mobil tersering: {top('car')}</p>
        <h3>Personal best</h3>
        <ul>{Object.entries(best).map(([k, ms]) => <li key={k}><b>{formatLapTime(ms)}</b> {k}</li>)}</ul>
      </article>
    </div>
  );
}

export const PAGES = {
  garasi: ['Garasi', Garage],
  trek: ['Trek', Tracks],
  game: ['Bio game', Games],
  profil: ['Profil', Profile],
};
