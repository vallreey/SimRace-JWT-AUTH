import { useEffect, useState } from 'react';
import { CARS } from './data';

const cache = {};
// Urutan gambar: public/cars/<id>.jpg milikmu, lalu foto Wikipedia, lalu siluet.
function CarImage({ car }) {
  const [src, setSrc] = useState(`/cars/${car.id}.jpg`);
  const fallback = async () => {
    if (!src.startsWith('/cars/')) return setSrc('');
    cache[car.id] ??= fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(car.wiki)}`)
      .then((r) => r.json()).then((d) => d.thumbnail?.source || '').catch(() => '');
    setSrc(await cache[car.id]);
  };
  if (src) return <img src={src} alt={car.name} loading="lazy" onError={fallback} />;
  return (
    <svg viewBox="0 0 120 60" role="img" aria-label={car.name}>
      <path fill="currentColor" d="M5 42V32l22-5 18-13h28l18 13 24 5v10h-12a11 11 0 0 0-22 0H42a11 11 0 0 0-22 0z" />
      <circle cx="31" cy="43" r="8" fill="currentColor" /><circle cx="92" cy="43" r="8" fill="currentColor" />
    </svg>
  );
}

export default function CarList({ game, onPick }) {
  const [q, setQ] = useState('');
  const [cls, setCls] = useState('Semua');
  const list = CARS.filter((c) => (!game || c.games.includes(game))
    && (cls === 'Semua' || c.cls === cls)
    && c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="car-browser">
      <div className="car-filter">
        <input type="search" aria-label="Cari mobil" placeholder="Cari mobil, mis. Ferrari" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
        <select aria-label="Kelas mobil" value={cls} onChange={(e) => setCls(e.target.value)}>
          {['Semua', 'GT3', 'Hypercar', 'Formula', 'Road'].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <ul className="car-list">
        {list.map((c) => (
          <li key={c.id}>
            <CarImage car={c} />
            <span><strong>{c.name}</strong><small>{c.cls}</small></span>
            <button type="button" className="ghost" onClick={() => onPick(c)}>Pilih</button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="muted">Tidak ada mobil yang cocok. Ubah kata kunci atau ketik nama mobil manual di form.</p>}
    </div>
  );
}
