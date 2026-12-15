import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { formatLapTime, parseLapTime } from './time';

const GAMES = ['Assetto Corsa Competizione', 'Assetto Corsa', 'iRacing', 'F1 24', 'rFactor 2', 'Le Mans Ultimate'];
const EMPTY = { game: GAMES[0], track: '', car: '', time: '', notes: '' };

export default function LapBoard({ onUnauthorized }) {
  const [laps, setLaps] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [probe, setProbe] = useState('');

  const handle = (err) => {
    if (err.status === 401) return onUnauthorized();
    setError(err.message);
  };

  const load = () => api('/laps').then(setLaps).catch(handle);
  useEffect(() => { load(); }, []);

  // Lap tercepat per kombinasi game + trek + mobil.
  const best = useMemo(() => {
    const m = {};
    for (const l of laps) {
      const k = `${l.game}|${l.track}|${l.car}`;
      if (!(k in m) || l.lapTimeMs < m[k]) m[k] = l.lapTimeMs;
    }
    return m;
  }, [laps]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError('');
    const lapTimeMs = parseLapTime(form.time);
    if (!lapTimeMs) return setError('Format waktu harus 1:48.532 atau 58.432');
    const body = { game: form.game, track: form.track, car: form.car, lapTimeMs, notes: form.notes || undefined };
    try {
      if (editingId) await api(`/laps/${editingId}`, { method: 'PATCH', body });
      else await api('/laps', { method: 'POST', body });
      setForm(EMPTY);
      setEditingId(null);
      load();
    } catch (err) { handle(err); }
  }

  function edit(l) {
    setEditingId(l.id);
    setForm({ game: l.game, track: l.track, car: l.car, time: formatLapTime(l.lapTimeMs), notes: l.notes ?? '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function remove(id) {
    try { await api(`/laps/${id}`, { method: 'DELETE' }); load(); } catch (err) { handle(err); }
  }

  // Demo untuk bukti tugas: request ke endpoint privat TANPA header Authorization -> 401.
  async function probeWithoutToken() {
    try {
      await api('/laps', { skipToken: true });
      setProbe('Tidak diharapkan: request berhasil tanpa token');
    } catch (err) {
      setProbe(`GET /laps tanpa token -> ${err.status} ${err.message}`);
    }
  }

  return (
    <>
      <form className="panel" onSubmit={save}>
        <h2>{editingId ? 'Ubah lap' : 'Catat lap baru'}</h2>
        <div className="grid">
          <label>Game
            <select value={form.game} onChange={set('game')}>
              {GAMES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label>Trek
            <input required maxLength={80} placeholder="Monza" value={form.track} onChange={set('track')} />
          </label>
          <label>Mobil
            <input required maxLength={80} placeholder="BMW M4 GT3" value={form.car} onChange={set('car')} />
          </label>
          <label>Waktu lap
            <input required className="time" placeholder="1:48.532" value={form.time} onChange={set('time')} />
          </label>
        </div>
        <label>Catatan setup
          <input maxLength={500} placeholder="Wing 5, tekanan ban 27.5 psi" value={form.notes} onChange={set('notes')} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="primary">{editingId ? 'Simpan perubahan' : 'Simpan lap'}</button>
          {editingId && <button type="button" className="ghost" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Batal</button>}
        </div>
      </form>

      <section className="panel">
        <h2>Riwayat lap</h2>
        {laps.length === 0 ? (
          <p className="muted">Belum ada lap. Isi form di atas untuk mencatat lap pertamamu.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Trek</th><th>Mobil</th><th>Game</th><th className="num">Waktu</th><th>Catatan</th><th /></tr>
              </thead>
              <tbody>
                {laps.map((l) => (
                  <tr key={l.id}>
                    <td>{l.track}</td>
                    <td>{l.car}</td>
                    <td>{l.game}</td>
                    <td className={`num time ${best[`${l.game}|${l.track}|${l.car}`] === l.lapTimeMs ? 'pb' : ''}`}>
                      {formatLapTime(l.lapTimeMs)}
                    </td>
                    {/* Teks biasa: React meng-escape otomatis, tidak ada dangerouslySetInnerHTML */}
                    <td>{l.notes}</td>
                    <td className="actions">
                      <button className="link" onClick={() => edit(l)}>Ubah</button>
                      <button className="link danger" onClick={() => remove(l.id)}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="legend"><span className="swatch" /> Ungu: lap tercepat untuk trek dan mobil tersebut</p>
      </section>

      <section className="panel">
        <h2>Uji keamanan</h2>
        <p className="muted">Kirim request ke endpoint privat tanpa token untuk melihat respons 401.</p>
        <button className="ghost" onClick={probeWithoutToken}>Akses /laps tanpa token</button>
        {probe && <p className="probe">{probe}</p>}
      </section>
    </>
  );
}
