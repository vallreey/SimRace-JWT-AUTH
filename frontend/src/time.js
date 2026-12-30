// "1:48.532" -> 108532 ms. Mengembalikan null jika format salah atau tidak valid.
export function parseLapTime(text) {
  if (typeof text !== 'string') return null;
  const m = /^(?:(\d{1,2}):)?(\d{1,2})\.(\d{1,3})$/.exec(text.trim());
  if (!m) return null;
  const [, min = '0', sec, frac] = m;
  const s = Number(sec);
  if (s > 59) return null;
  const total = Number(min) * 60000 + s * 1000 + Number(frac.padEnd(3, '0'));
  if (total < 1 || total > 3_600_000) return null;
  return total;
}

export function formatLapTime(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const rest = Math.round(ms % 1000);
  return `${min}:${String(sec).padStart(2, '0')}.${String(rest).padStart(3, '0')}`;
}

export function formatDelta(deltaMs) {
  if (!Number.isFinite(deltaMs)) return '—';
  if (Math.abs(deltaMs) < 1) return 'PB';
  const sign = deltaMs > 0 ? '+' : '-';
  const abs = Math.abs(deltaMs);
  const sec = Math.floor(abs / 1000);
  const rest = Math.round(abs % 1000);
  return `${sign}${sec}.${String(rest).padStart(3, '0')}s`;
}

export function formatDateShort(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}
