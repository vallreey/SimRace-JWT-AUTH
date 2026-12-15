// "1:48.532" -> 108532 ms. Mengembalikan null jika format salah.
export function parseLapTime(text) {
  const m = /^(?:(\d{1,2}):)?(\d{1,2})\.(\d{1,3})$/.exec(text.trim());
  if (!m) return null;
  const [, min = '0', sec, frac] = m;
  return Number(min) * 60000 + Number(sec) * 1000 + Number(frac.padEnd(3, '0'));
}

export function formatLapTime(ms) {
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const rest = ms % 1000;
  return `${min}:${String(sec).padStart(2, '0')}.${String(rest).padStart(3, '0')}`;
}
