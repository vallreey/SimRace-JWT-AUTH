import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import CarList from './Cars';
import LapCharts from './LapCharts';
import { AVATAR_PRESETS, CARS, GAME_BIO, GAMES, TRACKS } from './data';
import { formatDateShort, formatLapTime } from './time';

const useInLog = (pick) => {
  sessionStorage.setItem('pick', JSON.stringify(pick));
  window.location.hash = 'catat-lap';
};

function useUserLaps(onUnauthorized) {
  const [laps, setLaps] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/laps')
      .then(setLaps)
      .catch((e) => (e.status === 401 ? onUnauthorized() : setError(e.message)));
  }, []);
  return { laps, error };
}

function Garage({ onUnauthorized }) {
  const { laps } = useUserLaps(onUnauthorized);
  return (
    <div className="subpage-stack">
      <p className="subpage-lead muted">
        Jelajahi koleksi mobil sim racing lengkap dengan spesifikasi singkat dan Personal Best milikmu. Pilih mobil untuk langsung mengisi form Catat Lap.
      </p>
      <CarList fullPage laps={laps} onPick={(c) => useInLog({ car: c.name, game: c.games[0] })} />
    </div>
  );
}

function Tracks({ onUnauthorized }) {
  const { laps } = useUserLaps(onUnauthorized);
  const [q, setQ] = useState('');

  const trackStats = useMemo(() => {
    const map = {};
    for (const l of laps) {
      const key = l.track.toLowerCase();
      if (!map[key]) map[key] = { count: 0, best: l.lapTimeMs, car: l.car };
      map[key].count += 1;
      if (l.lapTimeMs < map[key].best) {
        map[key].best = l.lapTimeMs;
        map[key].car = l.car;
      }
    }
    return map;
  }, [laps]);

  const list = TRACKS.filter((t) => (
    t.name.toLowerCase().includes(q.trim().toLowerCase())
    || t.country.toLowerCase().includes(q.trim().toLowerCase())
  ));

  return (
    <div className="subpage-stack">
      <div className="subpage-toolbar">
        <p className="subpage-lead muted">Denah lintasan, referensi rekor, dan catatan terbaikmu di setiap sirkuit.</p>
        <input
          type="search"
          aria-label="Cari sirkuit"
          placeholder="Cari trek atau negara..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="card-grid track-grid">
        {list.map((t) => {
          const stat = trackStats[t.name.toLowerCase()];
          return (
            <article className="panel track-card" key={t.id}>
              <div className="track-map-wrap">
                <img src={t.image} alt={`Denah sirkuit ${t.name}`} loading="lazy" />
                <span className="track-flag-badge">{t.flag} · {t.country}</span>
                <span className={`track-diff-badge diff-${t.difficulty.toLowerCase()}`}>{t.difficulty}</span>
              </div>
              <div className="track-card-body">
                <div className="track-title-row">
                  <h2>{t.name}</h2>
                  {stat && <span className="car-pb-inline mono">PB {formatLapTime(stat.best)}</span>}
                </div>
                <div className="track-metrics mono">
                  <span>{t.km} km</span>
                  <span>{t.turns} tikungan</span>
                  <span>Ref {t.record}</span>
                </div>
                <p className="track-tip">{t.tip}</p>
                <div className="track-card-footer">
                  <small className="muted">
                    {stat ? `${stat.count} lap tercatat (${stat.car})` : 'Belum ada lap tercatat'}
                  </small>
                  <button type="button" className="ghost" onClick={() => useInLog({ track: t.name })}>
                    Catat lap di sini
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!list.length && <p className="muted">Tidak ada sirkuit yang cocok dengan pencarian.</p>}
    </div>
  );
}

function Games({ onUnauthorized }) {
  const { laps } = useUserLaps(onUnauthorized);

  const gameStats = useMemo(() => {
    const map = {};
    for (const l of laps) {
      if (!map[l.game]) map[l.game] = { count: 0, best: l.lapTimeMs, track: l.track };
      map[l.game].count += 1;
      if (l.lapTimeMs < map[l.game].best) {
        map[l.game].best = l.lapTimeMs;
        map[l.game].track = l.track;
      }
    }
    return map;
  }, [laps]);

  return (
    <div className="subpage-stack">
      <p className="subpage-lead muted">
        Ringkasan platform simulator balap yang didukung Pit Wall, lengkap dengan fitur unggulan dan statistik lap milikmu.
      </p>
      <div className="card-grid game-grid">
        {GAME_BIO.map((g) => {
          const stat = gameStats[g.name];
          return (
            <article className="panel game-card" key={g.id} style={{ '--game-accent': g.accent }}>
              <div className="game-banner">
                <span className="game-short mono">{g.short}</span>
                <span className="game-year mono">{g.year}</span>
              </div>
              <div className="game-card-body">
                <div>
                  <h2>{g.name}</h2>
                  <p className="muted game-meta">{g.dev} · {g.platforms}</p>
                </div>
                <p>{g.bio}</p>
                <p className="game-highlight">{g.highlights}</p>
                <div className="game-tags">
                  {g.tags.map((tag) => <span key={tag}>{tag}</span>)}
                </div>
                <div className="game-stat-row">
                  <div>
                    <small className="muted">Lap tersimpan</small>
                    <strong className="mono">{stat ? stat.count : 0}</strong>
                  </div>
                  <div>
                    <small className="muted">Tercepat</small>
                    <strong className="mono fastest-value">{stat ? formatLapTime(stat.best) : '—'}</strong>
                  </div>
                </div>
                <button type="button" className="ghost" onClick={() => useInLog({ game: g.name })}>
                  Catat lap di {g.short}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Profile({ user, onUnauthorized, onUserUpdate }) {
  const [form, setForm] = useState({
    username: user.username || '',
    raceNumber: user.raceNumber ?? '',
    team: user.team || '',
    favoriteCar: user.favoriteCar || '',
    favoriteGame: user.favoriteGame || GAMES[0],
    bio: user.bio || '',
    avatarPreset: user.avatarPreset || 'red',
  });
  const { laps, error: lapsError } = useUserLaps(onUnauthorized);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({
      username: user.username || '',
      raceNumber: user.raceNumber ?? '',
      team: user.team || '',
      favoriteCar: user.favoriteCar || '',
      favoriteGame: user.favoriteGame || GAMES[0],
      bio: user.bio || '',
      avatarPreset: user.avatarPreset || 'red',
    });
  }, [user]);

  const avatarObj = AVATAR_PRESETS.find((a) => a.id === form.avatarPreset) || AVATAR_PRESETS[0];
  const initials = (form.username || user.username || 'DR').slice(0, 2).toUpperCase();

  const top = (k) => {
    const n = {};
    laps.forEach((l) => { n[l[k]] = (n[l[k]] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'Belum ada';
  };

  const bestList = useMemo(() => {
    const map = {};
    laps.forEach((l) => {
      const k = `${l.track}|${l.car}|${l.game}`;
      if (!map[k] || l.lapTimeMs < map[k].lapTimeMs) map[k] = l;
    });
    return Object.values(map).sort((a, b) => a.lapTimeMs - b.lapTimeMs);
  }, [laps]);

  const uniqueTracks = new Set(laps.map((l) => l.track)).size;
  const uniqueCars = new Set(laps.map((l) => l.car)).size;

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setMsg('');
    setErrMsg('');
  };

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setErrMsg('');
    setBusy(true);
    try {
      const payload = {
        username: form.username.trim(),
        raceNumber: form.raceNumber === '' ? null : Number(form.raceNumber),
        team: form.team.trim() || null,
        favoriteCar: form.favoriteCar.trim() || null,
        favoriteGame: form.favoriteGame || null,
        bio: form.bio.trim() || null,
        avatarPreset: form.avatarPreset,
      };
      const updated = await api('/auth/profile', { method: 'PATCH', body: payload });
      onUserUpdate?.(updated);
      setMsg('Profil pembalap berhasil disimpan ke database.');
    } catch (err) {
      if (err.status === 401) return onUnauthorized();
      setErrMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="subpage-stack">
      <section className="panel paddock-card">
        <div className="paddock-avatar" style={{ background: avatarObj.bg }}>
          <span>{initials}</span>
          {form.raceNumber !== '' && <strong className="mono">#{form.raceNumber}</strong>}
        </div>
        <div className="paddock-info">
          <span className="section-kicker">DRIVER LICENSE</span>
          <h2>{form.username || user.username}</h2>
          <p className="muted">{form.team || 'Independent Driver'} · {user.email}</p>
          {form.bio && <p className="paddock-bio">{form.bio}</p>}
          <div className="paddock-tags">
            {form.favoriteGame && <span>{form.favoriteGame}</span>}
            {form.favoriteCar && <span>{form.favoriteCar}</span>}
            {user.createdAt && <span>Bergabung {formatDateShort(user.createdAt)}</span>}
          </div>
        </div>
        <div className="paddock-quick-stats">
          <div><small>Lap</small><strong className="mono">{laps.length}</strong></div>
          <div><small>Trek</small><strong className="mono">{uniqueTracks}</strong></div>
          <div><small>Mobil</small><strong className="mono">{uniqueCars}</strong></div>
        </div>
      </section>

      <div className="profile-grid">
        <form className="panel form-stack profile-form-card" onSubmit={save}>
          <header className="section-heading">
            <div>
              <span className="section-kicker">EDIT PROFILE</span>
              <h2>Identitas Pembalap</h2>
            </div>
          </header>

          <div>
            <span className="label-title">Warna Livery Avatar</span>
            <div className="avatar-picker">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.label}
                  aria-label={preset.label}
                  aria-pressed={form.avatarPreset === preset.id}
                  className={`avatar-swatch ${form.avatarPreset === preset.id ? 'selected' : ''}`}
                  style={{ background: preset.bg }}
                  onClick={() => { setForm({ ...form, avatarPreset: preset.id }); setMsg(''); }}
                />
              ))}
            </div>
          </div>

          <div className="field-grid">
            <label>Nama pembalap
              <input required minLength={3} maxLength={40} value={form.username} onChange={set('username')} />
            </label>
            <label>Nomor balap
              <input type="number" min={0} max={999} placeholder="44" value={form.raceNumber} onChange={set('raceNumber')} />
            </label>
            <label>Tim / Komunitas
              <input maxLength={60} placeholder="Pit Wall Racing" value={form.team} onChange={set('team')} />
            </label>
            <label>Game utama
              <select value={form.favoriteGame} onChange={set('favoriteGame')}>
                {GAMES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          </div>

          <label>Mobil favorit
            <input maxLength={80} list="fav-cars" placeholder="BMW M4 GT3" value={form.favoriteCar} onChange={set('favoriteCar')} />
            <datalist id="fav-cars">{CARS.map((c) => <option key={c.id} value={c.name} />)}</datalist>
          </label>

          <label>Bio pembalap
            <textarea maxLength={200} rows={3} placeholder="Ceritakan gaya balap atau target lapmu..." value={form.bio} onChange={set('bio')} />
          </label>

          {errMsg && <p className="error" role="alert">{errMsg}</p>}
          {lapsError && <p className="error" role="alert">{lapsError}</p>}
          {msg && <p className="success-msg" role="status">{msg}</p>}

          <button className="primary" disabled={busy}>
            {busy ? 'Menyimpan...' : '▣ Simpan profil'}
          </button>
        </form>

        <article className="panel profile-stats-card">
          <header className="section-heading">
            <div>
              <span className="section-kicker">DRIVER STATS</span>
              <h2>Statistik &amp; Personal Best</h2>
            </div>
          </header>
          <dl className="stats-summary-list">
            <div><dt>Game tersering</dt><dd>{top('game')}</dd></div>
            <div><dt>Trek tersering</dt><dd>{top('track')}</dd></div>
            <div><dt>Mobil tersering</dt><dd>{top('car')}</dd></div>
          </dl>
          <h3 className="pb-list-title">Daftar Personal Best ({bestList.length})</h3>
          {bestList.length ? (
            <ul className="pb-list">
              {bestList.map((l) => (
                <li key={l.id}>
                  <div>
                    <strong>{l.track}</strong>
                    <small className="muted">{l.car} · {l.game}</small>
                  </div>
                  <span className="mono fastest-value">{formatLapTime(l.lapTimeMs)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Belum ada catatan lap untuk ditampilkan.</p>
          )}
        </article>
      </div>

      <LapCharts laps={laps} compact />
    </div>
  );
}

export const PAGES = {
  garasi: ['Garasi', Garage],
  trek: ['Trek', Tracks],
  game: ['Bio game', Games],
  profil: ['Profil', Profile],
};
