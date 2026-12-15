const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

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
