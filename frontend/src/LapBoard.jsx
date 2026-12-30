import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { formatDateShort, formatDelta, formatLapTime, parseLapTime } from './time';
import CarList from './Cars';
import LapCharts from './LapCharts';
import { findCar, findTrack, GAMES, PRESETS, TRACKS } from './data';

const EMPTY = { game: GAMES[0], track: '', car: '', time: '', notes: '' };

function readPick() {
  try {
    const raw = sessionStorage.getItem('pick');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function LapBoard({ onUnauthorized, driver, user }) {
  const [laps, setLaps] = useState([]);
  const [loadingLaps, setLoadingLaps] = useState(true);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(readPick() || {}) }));
  const [picking, setPicking] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [probe, setProbe] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiDraft, setAiDraft] = useState(null);
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Filter & sort riwayat lap
  const [search, setSearch] = useState('');
  const [filterGame, setFilterGame] = useState('Semua');
  const [filterTrack, setFilterTrack] = useState('Semua');
  const [sortBy, setSortBy] = useState('newest');

  const notify = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const pick = readPick();
    if (pick) {
      sessionStorage.removeItem('pick');
      setForm((prev) => ({ ...prev, ...pick }));
      const label = [pick.game, pick.track, pick.car].filter(Boolean).join(' · ');
      if (label) notify(`Form diisi otomatis: ${label}`);
    }
  }, []);

  const handle = (err) => {
    if (err.status === 401) return onUnauthorized();
    setError(err.message);
  };

  const load = () => {
    setLoadingLaps(true);
    return api('/laps')
      .then(setLaps)
      .catch(handle)
      .finally(() => setLoadingLaps(false));
  };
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

  const uniqueTracks = useMemo(() => [...new Set(laps.map((l) => l.track))].sort(), [laps]);
  const usedGames = useMemo(() => [...new Set(laps.map((l) => l.game))].sort(), [laps]);

  const filteredLaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = laps.filter((l) => {
      if (filterGame !== 'Semua' && l.game !== filterGame) return false;
      if (filterTrack !== 'Semua' && l.track !== filterTrack) return false;
      if (!q) return true;
      return (
        l.track.toLowerCase().includes(q)
        || l.car.toLowerCase().includes(q)
        || l.game.toLowerCase().includes(q)
        || (l.notes || '').toLowerCase().includes(q)
      );
    });
    const sorted = list.slice();
    if (sortBy === 'fastest') sorted.sort((a, b) => a.lapTimeMs - b.lapTimeMs);
    else if (sortBy === 'oldest') sorted.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    else if (sortBy === 'track') sorted.sort((a, b) => a.track.localeCompare(b.track) || a.lapTimeMs - b.lapTimeMs);
    else sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return sorted;
  }, [laps, search, filterGame, filterTrack, sortBy]);

  const matchedTrack = useMemo(() => findTrack(form.track), [form.track]);
  const matchedCar = useMemo(() => findCar(form.car), [form.car]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError('');
    const lapTimeMs = parseLapTime(form.time);
    if (!lapTimeMs) return setError('Format waktu harus 1:48.532 atau 58.432 (detik 00–59)');
    const body = { game: form.game, track: form.track.trim(), car: form.car.trim(), lapTimeMs, notes: form.notes.trim() || undefined };
    try {
      if (editingId) {
        await api(`/laps/${editingId}`, { method: 'PATCH', body });
        notify('Catatan lap berhasil diperbarui.');
      } else {
        await api('/laps', { method: 'POST', body });
        notify('Lap baru berhasil disimpan!');
      }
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
    notify('Draf AI diterapkan ke form Catat Lap.');
    document.getElementById('catat-lap')?.scrollIntoView({ behavior: 'smooth' });
  }

  function edit(l) {
    setEditingId(l.id);
    setConfirmDeleteId(null);
    setForm({ game: l.game, track: l.track, car: l.car, time: formatLapTime(l.lapTimeMs), notes: l.notes ?? '' });
    document.getElementById('catat-lap')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function remove(id) {
    try {
      await api(`/laps/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      if (editingId === id) { setEditingId(null); setForm(EMPTY); }
      notify('Catatan lap dihapus.');
      load();
    } catch (err) { handle(err); }
  }

  function exportCsv() {
    if (!filteredLaps.length) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Tanggal', 'Game', 'Trek', 'Mobil', 'Waktu', 'Waktu (ms)', 'Catatan'];
    const rows = filteredLaps.map((l) => [
      l.createdAt ? new Date(l.createdAt).toISOString() : '',
      l.game,
      l.track,
      l.car,
      formatLapTime(l.lapTimeMs),
      l.lapTimeMs,
      l.notes || '',
    ]);
    const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pitwall-laps-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`${filteredLaps.length} lap diekspor ke CSV.`);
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
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="status-dot" />
          {toast}
        </div>
      )}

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
            <p>Catat lap time terbaikmu di setiap trek dan mobil. Analisis grafik performa, buat draf lap cepat dengan AI, dan pantau rekor tercepat di satu pusat telemetri motorsport.</p>
            <div className="hero-actions">
              <a className="primary" href="#catat-lap">＋ Catat lap baru</a>
              <a className="ghost" href="#grafik-lap">📈 Grafik lap</a>
              <a className="ghost" href="#buat-draf">✦ Draf AI</a>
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
              <span className="stat-caption">{uniqueTracks.length} trek · {usedGames.length} game</span>
            </article>
            <article className="stat-card">
              <span className="stat-label">Driver aktif</span>
              <strong className="stat-value driver-value">
                {user?.raceNumber != null ? `#${user.raceNumber} ` : ''}{driver}
              </strong>
              <span className="stat-caption online-caption"><span className="status-dot" /> {user?.team || 'Pit Wall online'}</span>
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
                  <button
                    type="button"
                    className="ghost preset-btn"
                    key={name}
                    onClick={() => { setEditingId(null); setForm({ ...form, ...values }); }}
                  >
                    {name}
                  </button>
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

              {(matchedTrack || matchedCar) && (
                <div className="selection-preview">
                  {matchedTrack && (
                    <div className="preview-chip">
                      <img src={matchedTrack.image} alt={matchedTrack.name} className="preview-thumb track-thumb" />
                      <div>
                        <small className="muted">Trek</small>
                        <strong>{matchedTrack.name}</strong>
                      </div>
                    </div>
                  )}
                  {matchedCar && (
                    <div className="preview-chip">
                      <img src={matchedCar.image} alt={matchedCar.name} className="preview-thumb" />
                      <div>
                        <small className="muted">{matchedCar.cls}</small>
                        <strong>{matchedCar.name}</strong>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button type="button" className="ghost" aria-expanded={picking} onClick={() => setPicking(!picking)}>
                {picking ? 'Tutup daftar mobil' : 'Pilih mobil dari daftar'}
              </button>
              {picking && <CarList game={form.game} laps={laps} onPick={(c) => { setForm({ ...form, car: c.name }); setPicking(false); }} />}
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

        <LapCharts laps={laps} />

        <section id="riwayat-lap" className="panel history-panel">
          <header className="history-heading">
            <div className="section-heading">
              <div>
                <span className="section-kicker">SESSION LOG</span>
                <h2><span className="section-symbol" aria-hidden="true">▤</span> Riwayat lap</h2>
                <p>Bandingkan performa, filter sesi, dan ekspor catatan ke CSV.</p>
              </div>
            </div>
            <div className="history-header-actions">
              <span className="legend"><span className="swatch" /> Personal Best</span>
              <button type="button" className="ghost export-btn" disabled={!filteredLaps.length} onClick={exportCsv}>
                ↓ Ekspor CSV
              </button>
            </div>
          </header>

          {laps.length > 0 && (
            <div className="history-toolbar">
              <input
                type="search"
                aria-label="Cari riwayat lap"
                placeholder="Cari trek, mobil, atau catatan setup..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select aria-label="Filter game" value={filterGame} onChange={(e) => setFilterGame(e.target.value)}>
                <option value="Semua">Semua game</option>
                {usedGames.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              <select aria-label="Filter trek" value={filterTrack} onChange={(e) => setFilterTrack(e.target.value)}>
                <option value="Semua">Semua trek</option>
                {uniqueTracks.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select aria-label="Urutkan lap" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">Terbaru</option>
                <option value="fastest">Tercepat</option>
                <option value="oldest">Terlama</option>
                <option value="track">Trek (A–Z)</option>
              </select>
            </div>
          )}

          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Trek</th>
                  <th>Mobil</th>
                  <th>Game</th>
                  <th className="num">Waktu</th>
                  <th className="num">Delta PB</th>
                  <th>Catatan</th>
                  <th className="num">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loadingLaps && laps.length === 0 ? (
                  <tr><td className="empty-table" colSpan={7}>Memuat riwayat lap...</td></tr>
                ) : filteredLaps.length === 0 ? (
                  <tr>
                    <td className="empty-table" colSpan={7}>
                      {laps.length === 0
                        ? 'Belum ada lap tersimpan. Catat lap pertamamu untuk mulai membangun riwayat.'
                        : 'Tidak ada lap yang cocok dengan filter saat ini.'}
                    </td>
                  </tr>
                ) : filteredLaps.map((l) => {
                  const key = `${l.game}|${l.track}|${l.car}`;
                  const delta = l.lapTimeMs - best[key];
                  const isPb = delta === 0;
                  return (
                    <tr key={l.id}>
                      <td className="track-cell">
                        <div>{l.track}</div>
                        <small className="cell-sub">{formatDateShort(l.createdAt)}</small>
                      </td>
                      <td>{l.car}</td>
                      <td className="game-cell">{l.game}</td>
                      <td className={`num time mono ${isPb ? 'pb' : ''}`}>
                        {formatLapTime(l.lapTimeMs)}
                      </td>
                      <td className="num mono">
                        <span className={isPb ? 'delta-badge pb-badge' : 'delta-badge'}>
                          {isPb ? '★ PB' : formatDelta(delta)}
                        </span>
                      </td>
                      <td className="notes-cell">{l.notes || '—'}</td>
                      <td className="actions">
                        {confirmDeleteId === l.id ? (
                          <span className="confirm-inline">
                            <button type="button" className="link danger" onClick={() => remove(l.id)}>Ya</button>
                            <button type="button" className="link" onClick={() => setConfirmDeleteId(null)}>Batal</button>
                          </span>
                        ) : (
                          <>
                            <button type="button" className="link" onClick={() => edit(l)}>Ubah</button>
                            <button type="button" className="link danger" onClick={() => setConfirmDeleteId(l.id)}>Hapus</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
            <ul className="security-notes">
              <li><span>JWT</span> Bearer token wajib di setiap endpoint privat</li>
              <li><span>Bcrypt</span> Password disimpan sebagai hash satu arah</li>
              <li><span>Rate limit</span> Percobaan login dibatasi 5× / menit</li>
            </ul>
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
