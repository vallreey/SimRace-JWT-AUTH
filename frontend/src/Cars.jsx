import { useState } from 'react';
import { CARS } from './data';
import { formatLapTime } from './time';

const CLASSES = ['Semua', 'GT3', 'Hypercar', 'Formula', 'Road'];

function CarImage({ car }) {
  const [failed, setFailed] = useState(false);
  if (!failed && car.image) {
    return <img src={car.image} alt={car.name} loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <svg viewBox="0 0 120 60" role="img" aria-label={car.name} className="car-silhouette">
      <path fill="currentColor" d="M5 42V32l22-5 18-13h28l18 13 24 5v10h-12a11 11 0 0 0-22 0H42a11 11 0 0 0-22 0z" />
      <circle cx="31" cy="43" r="8" fill="currentColor" />
      <circle cx="92" cy="43" r="8" fill="currentColor" />
    </svg>
  );
}

export default function CarList({ game, onPick, laps = [], fullPage = false }) {
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('Semua');

  const bestByCar = {};
  const countByCar = {};
  for (const l of laps) {
    const key = l.car.toLowerCase();
    countByCar[key] = (countByCar[key] || 0) + 1;
    if (!(key in bestByCar) || l.lapTimeMs < bestByCar[key]) bestByCar[key] = l.lapTimeMs;
  }

  const list = CARS.filter((c) => (!game || c.games.includes(game))
    && (cls === 'Semua' || c.cls === cls)
    && (
      c.name.toLowerCase().includes(q.trim().toLowerCase())
      || c.engine.toLowerCase().includes(q.trim().toLowerCase())
    ));

  return (
    <div className={`car-browser ${fullPage ? 'car-browser-full' : ''}`}>
      <div className="car-toolbar">
        <div className="car-filter">
          <input
            type="search"
            aria-label="Cari mobil"
            placeholder="Cari mobil atau mesin, mis. Ferrari / V10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          />
          <span className="filter-count mono">{list.length} mobil</span>
        </div>
        <div className="class-pills" role="group" aria-label="Filter kelas mobil">
          {CLASSES.map((c) => (
            <button
              key={c}
              type="button"
              className={`pill-btn ${cls === c ? 'active' : ''}`}
              onClick={() => setCls(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <ul className="car-list">
        {list.map((c) => {
          const key = c.name.toLowerCase();
          const pb = bestByCar[key];
          const count = countByCar[key] || 0;
          return (
            <li key={c.id} className="car-card">
              <div className="car-media">
                <CarImage car={c} />
                <span className="car-class-badge">{c.cls}</span>
                {pb && <span className="car-pb-badge mono">PB {formatLapTime(pb)}</span>}
              </div>
              <div className="car-info">
                <strong>{c.name}</strong>
                <div className="car-specs">
                  <span>{c.engine}</span>
                  <span>{c.power}</span>
                  <span>{c.weight}</span>
                </div>
                {fullPage && (
                  <div className="car-games">
                    {c.games.map((g) => <span key={g}>{g.replace('Assetto Corsa Competizione', 'ACC').replace('Assetto Corsa', 'AC').replace('Le Mans Ultimate', 'LMU')}</span>)}
                  </div>
                )}
              </div>
              <div className="car-card-footer">
                {count > 0 ? <small className="muted">{count} lap tercatat</small> : <small className="muted">Belum ada lap</small>}
                <button type="button" className="ghost" onClick={() => onPick(c)}>Pilih</button>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && (
        <p className="muted empty-filter-msg">
          Tidak ada mobil yang cocok. Ubah kata kunci/kelas atau ketik nama mobil manual di form.
        </p>
      )}
    </div>
  );
}
