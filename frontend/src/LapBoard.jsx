import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { formatLapTime, parseLapTime } from './time';
import CarList from './Cars';
import { TRACKS, PRESETS } from './data';

const GAMES = ['Assetto Corsa Competizione', 'Assetto Corsa', 'iRacing', 'F1 24', 'rFactor 2', 'Le Mans Ultimate'];
const EMPTY = { game: GAMES[0], track: '', car: '', time: '', notes: '' };

export default function LapBoard({ onUnauthorized, driver }) {
  const [laps, setLaps] = useState([]);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...JSON.parse(sessionStorage.getItem('pick') || '{}') }));
  const [picking, setPicking] = useState(false);
  useEffect(() => { sessionStorage.removeItem('pick'); }, []);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [probe, setProbe] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiDraft, setAiDraft] = useState(null);
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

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
  const fastestLap = useMemo(
    () => laps.reduce((fastest, lap) => (!fastest || lap.lapTimeMs < fastest.lapTimeMs ? lap : fastest), null),
    [laps],
  );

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

  async function generateDraft(e) {
    e.preventDefault();
    setAiError('');
    setAiDraft(null);
    setAiBusy(true);
    try {
      const draft = await api('/ai/lap-draft', {
        method: 'POST',
        body: { text: aiText },
      });
      setAiDraft(draft);
    } catch (err) {
      if (err.status === 401) return onUnauthorized();
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  }

  function applyDraft() {
    if (!aiDraft) return;
    setEditingId(null);
    setForm({
      game: aiDraft.game,
      track: aiDraft.track,
      car: aiDraft.car,
      time: aiDraft.time,
      notes: aiDraft.notes,
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <main className="dashboard">
      <section id="overview" className="hero">
        <img
          className="hero-image"
          src="/images/12-collection-banner_turnkey_desktop_2560x1080_ce0957af-fe29-45ed-9b55-0437555f886a.jpg"
          alt=""
          aria-hidden="true"
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
        <div className="hero-content">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow"><span className="status-dot" /> ACC · IRACING · LE MANS ULTIMATE</span>
            <h1>Pit Wall<span className="hero-period">.</span></h1>
            <p>Catat lap time terbaikmu di setiap trek dan mobil. Analisis catatan setup, buat draf lap cepat dengan AI, dan pantau rekor tercepat di satu pusat telemetri motorsport.</p>
            <div className="hero-actions">
              <a className="primary" href="#catat-lap">＋ Catat lap baru</a>
              <a className="ghost" href="#buat-draf">✦ Buat draf dengan AI</a>
            </div>
          </div>
          <div className="telemetry-stats" aria-label="Ringkasan telemetry">
            <article className="stat-card">
              <span className="stat-label">Lap tercepat</span>
              <strong className="stat-value fastest-value">{fastestLap ? formatLapTime(fastestLap.lapTimeMs) : '—'}</strong>
              <span className="stat-caption">{fastestLap ? `${fastestLap.track} · ${fastestLap.car}` : 'Belum ada catatan'}</span>
            </article>
            <article className="stat-card">
              <span className="stat-label">Total catatan</span>
              <strong className="stat-value">{laps.length}</strong>
              <span className="stat-caption">Lap tersimpan</span>
            </article>
            <article className="stat-card">
              <span className="stat-label">Driver aktif</span>
              <strong className="stat-value driver-value">{driver}</strong>
              <span className="stat-caption online-caption"><span className="status-dot" /> Pit Wall online</span>
            </article>
          </div>
        </div>
        <div className="hero-grid-pattern" aria-hidden="true" />
      </section>

      <div className="content-wrap">
        <section className="workspace-grid">
          <article id="buat-draf" className="panel workspace-card">
            <header className="section-heading">
              <div>
                <span className="section-kicker">AI ASSISTANT</span>
                <h2><span className="section-symbol" aria-hidden="true">✦</span> Buat draf lap dengan AI</h2>
                <p>Jelaskan catatan lap dengan bahasa bebas. AI hanya membuat draf; periksa dan simpan sendiri.</p>
              </div>
              <span className="section-index">01</span>
            </header>
            <form className="form-stack" onSubmit={generateDraft}>
              <label>Deskripsi lap
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Contoh: ACC di Monza dengan BMW M4 GT3, waktu 1:48.532, setup wing 5."
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                />
              </label>
              <div className="form-meta"><span>Bahasa bebas · Maksimal 500 karakter</span><span>{aiText.length}/500</span></div>
              {aiError && <p className="error" role="alert">{aiError}</p>}
              <button className="primary" disabled={aiBusy || !aiText.trim()}>
                {aiBusy ? 'Membuat draf...' : '⚡ Buat draf'}
              </button>
            </form>
            {aiDraft ? (
              <div className="draft" aria-live="polite">
                <div className="draft-heading">
                  <h3>Draf AI — belum disimpan</h3>
                  <span className="draft-badge">SIAP DITINJAU</span>
                </div>
                <dl className="draft-fields">
                  <div><dt>Game</dt><dd>{aiDraft.game || '(belum terdeteksi)'}</dd></div>
                  <div><dt>Trek</dt><dd>{aiDraft.track || '(belum terdeteksi)'}</dd></div>
                  <div><dt>Mobil</dt><dd>{aiDraft.car || '(belum terdeteksi)'}</dd></div>
                  <div><dt>Waktu</dt><dd className="mono fastest-value">{aiDraft.time || '(belum terdeteksi)'}</dd></div>
                  <div className="draft-notes"><dt>Catatan</dt><dd>{aiDraft.notes || '(kosong)'}</dd></div>
                </dl>
                <button type="button" className="ghost apply-draft" onClick={applyDraft}>↘ Terapkan draf ke form</button>
              </div>
            ) : (
              <div className="draft-empty">
                <span aria-hidden="true">✦</span>
                <p>Hasil draf akan tampil di sini untuk kamu tinjau.</p>
              </div>
            )}
          </article>

          <article id="catat-lap" className="panel workspace-card">
            <header className="section-heading">
              <div>
                <span className="section-kicker">LAP LOGGER</span>
                <h2><span className="section-symbol" aria-hidden="true">＋</span> {editingId ? 'Ubah catatan lap' : 'Catat lap baru'}</h2>
                <p>Simpan waktu lap beserta detail sirkuit, mobil, dan setelan kendaraan.</p>
              </div>
              <span className="section-index">02</span>
            </header>
            <form className="form-stack lap-form" onSubmit={save}>
              <div className="presets" aria-label="Preset cepat">
                {PRESETS.map(([name, values]) => (
                  <button type="button" className="ghost" key={name} onClick={() => setForm({ ...form, ...values })}>{name}</button>
                ))}
              </div>
              <div className="field-grid">
                <label>Game
                  <select value={form.game} onChange={set('game')}>
                    {GAMES.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </label>
                <label>Trek
                  <input required maxLength={80} list="track-list" placeholder="Monza" value={form.track} onChange={set('track')} />
                  <datalist id="track-list">{TRACKS.map((t) => <option key={t.name} value={t.name} />)}</datalist>
                </label>
                <label>Mobil
                  <input required maxLength={80} placeholder="BMW M4 GT3" value={form.car} onChange={set('car')} />
                </label>
                <label>Waktu lap
                  <input required className="time mono" placeholder="1:48.532" value={form.time} onChange={set('time')} />
                </label>
              </div>
              <button type="button" className="ghost" aria-expanded={picking} onClick={() => setPicking(!picking)}>
                {picking ? 'Tutup daftar mobil' : 'Pilih mobil dari daftar'}
              </button>
              {picking && <CarList game={form.game} onPick={(c) => { setForm({ ...form, car: c.name }); setPicking(false); }} />}
              <label>Catatan setup
                <input maxLength={500} placeholder="Wing 5, tekanan ban 27.5 psi" value={form.notes} onChange={set('notes')} />
              </label>
              {error && <p className="error" role="alert">{error}</p>}
              <div className="form-submit">
                {editingId && <button type="button" className="ghost" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Batal</button>}
                <button className="primary">{editingId ? 'Simpan perubahan' : '▣ Simpan lap'}</button>
              </div>
            </form>
          </article>
        </section>

        <section id="riwayat-lap" className="panel history-panel">
          <header className="history-heading">
            <div className="section-heading">
              <div>
                <span className="section-kicker">SESSION LOG</span>
                <h2><span className="section-symbol" aria-hidden="true">▤</span> Riwayat lap</h2>
                <p>Bandingkan performa antar trek, mobil, dan platform simulasi.</p>
              </div>
            </div>
            <span className="legend"><span className="swatch" /> Lap tercepat per trek dan mobil</span>
          </header>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Trek</th><th>Mobil</th><th>Game</th><th className="num">Waktu</th><th>Catatan</th><th className="num">Aksi</th></tr>
              </thead>
              <tbody>
                {laps.length === 0 ? (
                  <tr><td className="empty-table" colSpan={6}>Belum ada lap tersimpan. Catat lap pertamamu untuk mulai membangun riwayat.</td></tr>
                ) : laps.map((l) => (
                  <tr key={l.id}>
                    <td className="track-cell">{l.track}</td>
                    <td>{l.car}</td>
                    <td className="game-cell">{l.game}</td>
                    <td className={`num time mono ${best[`${l.game}|${l.track}|${l.car}`] === l.lapTimeMs ? 'pb' : ''}`}>
                      {formatLapTime(l.lapTimeMs)}
                    </td>
                    <td>{l.notes || '—'}</td>
                    <td className="actions">
                      <button type="button" className="link" onClick={() => edit(l)}>Ubah</button>
                      <button type="button" className="link danger" onClick={() => remove(l.id)}>Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lower-grid">
          <article id="uji-keamanan" className="panel security-card">
            <header className="section-heading">
              <div>
                <span className="section-kicker">AUTH CHECK</span>
                <h2><span className="section-symbol" aria-hidden="true">⬡</span> Uji keamanan</h2>
                <p>Kirim request ke endpoint privat tanpa token untuk melihat respons 401.</p>
              </div>
              <code className="endpoint-badge">GET /laps</code>
            </header>
            <button type="button" className="ghost security-button" onClick={probeWithoutToken}>⌘ Akses /laps tanpa token</button>
            {probe && <pre className="probe" role="status">{probe}</pre>}
          </article>
          <article className="panel cockpit-card">
            <div className="cockpit-art">
              <img
                src="/images/MOZA-R12-vs-Logitech-Pro-Wheel.jpg"
                alt=""
                aria-hidden="true"
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
              <span className="cockpit-image-overlay" aria-hidden="true" />
            </div>
            <div className="cockpit-copy">
              <span className="section-kicker">RACE READY</span>
              <h2>Lingkungan simulasi didukung</h2>
              <p>Kalibrasi konsisten untuk game balap favoritmu.</p>
              <div className="game-tags"><span>ACC GT3</span><span>iRacing</span><span>LMU Hypercar</span></div>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
