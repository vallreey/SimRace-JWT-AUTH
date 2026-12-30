const rawBase = import.meta.env.VITE_API_URL?.trim();
if (!rawBase && import.meta.env.PROD) {
  throw new Error('VITE_API_URL wajib diset saat build production.');
}
const BASE = (rawBase || 'http://localhost:3000').replace(/\/+$/, '');

export const tokenStore = {
  get: () => localStorage.getItem('accessToken'),
  set: (t) => localStorage.setItem('accessToken', t),
  clear: () => localStorage.removeItem('accessToken'),
};

// Semua request privat otomatis membawa header Authorization: Bearer <token>.
// skipToken dipakai khusus untuk demo "akses tanpa token" (bukti 401).
export async function api(path, { method = 'GET', body, skipToken = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStore.get();
  if (token && !skipToken) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    const err = new Error(msg || res.statusText);
    err.status = res.status;
    throw err;
  }
  return data;
}
