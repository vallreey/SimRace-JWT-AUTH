import { useMemo, useState } from 'react';
import { formatDateShort, formatDelta, formatLapTime } from './time';

export default function LapCharts({ laps, compact = false }) {
  const tracks = useMemo(() => {
    const counts = {};
    for (const l of laps) counts[l.track] = (counts[l.track] || 0) + 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name]) => name);
  }, [laps]);

  const [selectedTrack, setSelectedTrack] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const activeTrack = tracks.includes(selectedTrack) ? selectedTrack : tracks[0] || '';

  // Urutkan kronologis (lama -> baru) untuk grafik perkembangan lap time
  const series = useMemo(() => {
    if (!activeTrack) return [];
    return laps
      .filter((l) => l.track === activeTrack)
      .slice()
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  }, [laps, activeTrack]);

  const stats = useMemo(() => {
    if (!series.length) return null;
    const times = series.map((l) => l.lapTimeMs);
    const min = Math.min(...times);
    const max = Math.max(...times);
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    return { min, max, avg, spread: max - min };
  }, [series]);

  // Personal Best per trek (maks 6 tercepat/tersering untuk bar chart)
  const trackBests = useMemo(() => {
    const map = {};
    for (const l of laps) {
      if (!map[l.track] || l.lapTimeMs < map[l.track].lapTimeMs) {
        map[l.track] = { track: l.track, lapTimeMs: l.lapTimeMs, car: l.car, count: (map[l.track]?.count || 0) + 1 };
      } else {
        map[l.track].count += 1;
      }
    }
    return Object.values(map).sort((a, b) => b.count - a.count || a.lapTimeMs - b.lapTimeMs).slice(0, 6);
  }, [laps]);

  // Distribusi game
  const gameDist = useMemo(() => {
    const counts = {};
    for (const l of laps) counts[l.game] = (counts[l.game] || 0) + 1;
    const total = laps.length || 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([game, count]) => ({ game, count, pct: Math.round((count / total) * 100) }));
  }, [laps]);

  if (!laps.length) {
    return (
      <section className="panel chart-empty-panel" id="grafik-lap">
        <div className="chart-empty-content">
          <span className="chart-empty-icon" aria-hidden="true">📈</span>
          <h3>Grafik lap belum tersedia</h3>
          <p>Catat minimal 1–2 lap di trek yang sama untuk melihat tren progres dan perbandingan Personal Best.</p>
        </div>
      </section>
    );
  }

  // Dimensi SVG
  const W = 720;
  const H = 240;
  const PAD = { top: 24, right: 24, bottom: 38, left: 72 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const yMin = stats ? Math.max(0, stats.min - Math.max(stats.spread * 0.2, 500)) : 0;
  const yMax = stats ? stats.max + Math.max(stats.spread * 0.2, 500) : 1000;
  const ySpan = Math.max(yMax - yMin, 1);

  const getX = (i) => (series.length === 1 ? PAD.left + plotW / 2 : PAD.left + (i / (series.length - 1)) * plotW);
  // Semakin kecil waktu (semakin cepat), semakin tinggi posisinya di grafik
  const getY = (ms) => PAD.top + ((ms - yMin) / ySpan) * plotH;

  const linePath = series.map((l, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(l.lapTimeMs).toFixed(1)}`).join(' ');
  const areaPath = series.length > 1
    ? `${linePath} L ${getX(series.length - 1).toFixed(1)} ${(PAD.top + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(PAD.top + plotH).toFixed(1)} Z`
    : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => yMin + t * ySpan);
  const pbY = stats ? getY(stats.min) : 0;
  const activePoint = hoveredIdx !== null && series[hoveredIdx] ? series[hoveredIdx] : null;
  const maxBarMs = trackBests.length ? Math.max(...trackBests.map((t) => t.lapTimeMs)) : 1;

  return (
    <section id="grafik-lap" className={`charts-section ${compact ? 'charts-compact' : ''}`}>
      <article className="panel chart-card chart-main">
        <header className="chart-header">
          <div>
            <span className="section-kicker">TELEMETRY TRENDS</span>
            <h2><span className="section-symbol" aria-hidden="true">📈</span> Grafik Lap Time</h2>
            <p className="muted">Posisi lebih tinggi berarti waktu lap lebih cepat. Arahkan kursor atau ketuk titik untuk detail.</p>
          </div>
          {tracks.length > 1 && (
            <label className="chart-track-select">
              Trek
              <select value={activeTrack} onChange={(e) => { setSelectedTrack(e.target.value); setHoveredIdx(null); }}>
                {tracks.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          )}
        </header>

        {stats && (
          <div className="chart-kpis">
            <div className="chart-kpi">
              <span>PB ({activeTrack})</span>
              <strong className="mono fastest-value">{formatLapTime(stats.min)}</strong>
            </div>
            <div className="chart-kpi">
              <span>Rata-rata</span>
              <strong className="mono">{formatLapTime(stats.avg)}</strong>
            </div>
            <div className="chart-kpi">
              <span>Rentang</span>
              <strong className="mono">{formatDelta(stats.spread).replace('PB', '0.000s')}</strong>
            </div>
            <div className="chart-kpi">
              <span>Total Sesi</span>
              <strong className="mono">{series.length} lap</strong>
            </div>
          </div>
        )}

        <div className="chart-svg-wrap">
          <svg viewBox={`0 0 ${W} ${H}`} className="telemetry-svg" role="img" aria-label={`Grafik perkembangan lap time di ${activeTrack}`}>
            <defs>
              <linearGradient id="lapAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#c084fc" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#c084fc" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((val, idx) => {
              const y = getY(val);
              return (
                <g key={idx}>
                  <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
                  <text x={PAD.left - 10} y={y + 4} textAnchor="end" className="svg-axis-text">
                    {formatLapTime(val)}
                  </text>
                </g>
              );
            })}

            {stats && (
              <g>
                <line x1={PAD.left} y1={pbY} x2={W - PAD.right} y2={pbY} stroke="#c084fc" strokeOpacity="0.55" strokeDasharray="5 5" />
                <text x={W - PAD.right} y={pbY - 6} textAnchor="end" className="svg-pb-label">PB {formatLapTime(stats.min)}</text>
              </g>
            )}

            {areaPath && <path d={areaPath} fill="url(#lapAreaGrad)" />}
            {series.length > 1 && (
              <path d={linePath} fill="none" stroke="#c084fc" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            )}

            {series.map((l, i) => {
              const cx = getX(i);
              const cy = getY(l.lapTimeMs);
              const isPb = stats && l.lapTimeMs === stats.min;
              const isActive = hoveredIdx === i;
              return (
                <g
                  key={l.id || i}
                  className="svg-point-group"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx(null)}
                >
                  <circle cx={cx} cy={cy} r={14} fill="transparent" />
                  {isActive && (
                    <circle cx={cx} cy={cy} r={9} fill={isPb ? 'rgba(192,132,252,0.28)' : 'rgba(225,6,0,0.25)'} />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 5.5 : isPb ? 5 : 4}
                    fill={isPb ? '#c084fc' : '#e10600'}
                    stroke="#0b0b0d"
                    strokeWidth="2"
                  />
                  {(series.length <= 10 || i === 0 || i === series.length - 1 || i % Math.ceil(series.length / 8) === 0) && (
                    <text x={cx} y={H - 12} textAnchor="middle" className="svg-axis-text">
                      #{i + 1}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {activePoint ? (
            <div className="chart-tooltip" role="status">
              <strong className="mono fastest-value">{formatLapTime(activePoint.lapTimeMs)}</strong>
              <span className="chart-tooltip-delta">{formatDelta(activePoint.lapTimeMs - (stats?.min || 0))}</span>
              <span>{activePoint.car}</span>
              <span className="muted">{formatDateShort(activePoint.createdAt)}</span>
            </div>
          ) : (
            <div className="chart-tooltip chart-tooltip-hint">
              <span className="muted">Sorot titik data pada grafik untuk melihat detail waktu, mobil, dan selisih dari PB.</span>
            </div>
          )}
        </div>
      </article>

      {!compact && (
        <div className="charts-side-grid">
          <article className="panel chart-card">
            <header className="chart-mini-header">
              <span className="section-kicker">TRACK BENCHMARKS</span>
              <h3>Personal Best per Trek</h3>
            </header>
            <ul className="bar-list">
              {trackBests.map((item) => {
                const widthPct = Math.max(22, Math.round((item.lapTimeMs / maxBarMs) * 100));
                return (
                  <li key={item.track}>
                    <div className="bar-meta">
                      <strong>{item.track}</strong>
                      <span className="mono fastest-value">{formatLapTime(item.lapTimeMs)}</span>
                    </div>
                    <div className="bar-track">
                      <div className="bar-fill bar-fill-purple" style={{ width: `${widthPct}%` }} />
                    </div>
                    <small className="muted">{item.car} · {item.count} lap</small>
                  </li>
                );
              })}
            </ul>
          </article>

          <article className="panel chart-card">
            <header className="chart-mini-header">
              <span className="section-kicker">PLATFORM SPLIT</span>
              <h3>Distribusi Sesi per Game</h3>
            </header>
            <ul className="bar-list">
              {gameDist.map((item) => (
                <li key={item.game}>
                  <div className="bar-meta">
                    <span className="bar-name">{item.game}</span>
                    <span className="mono">{item.count} lap ({item.pct}%)</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill bar-fill-red" style={{ width: `${Math.max(8, item.pct)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </article>
        </div>
      )}
    </section>
  );
}
