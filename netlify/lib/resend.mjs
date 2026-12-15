/* Minimal Resend API client (https://resend.com/docs/api-reference).
   Resend rejects requests without a User-Agent (403), so every call sends one.
   Rate limit is 10 requests/second per team: on a 429 for that reason we wait and retry. */

const API = 'https://api.resend.com';
const UA = 'moredays-site/1.0 (+https://joinmoredays.com)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * resend(method, path, body?, { key?, idem? }) → { ok, status, data }
 * key defaults to RESEND_API_KEY. idem sets the Idempotency-Key header (kept 24h by Resend).
 * Never throws for HTTP errors; network errors propagate.
 */
export async function resend(method, path, body, { key = process.env.RESEND_API_KEY, idem } = {}) {
  const headers = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'User-Agent': UA };
  if (idem) headers['Idempotency-Key'] = String(idem).slice(0, 256);
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const raw = await res.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null } catch { data = { message: raw.slice(0, 300) } }
    const quota = /quota/.test(data?.name || '');
    if (res.status === 429 && !quota && attempt < 3) {
      const wait = Math.min(2000, 1000 * (Number(res.headers.get('retry-after')) || 0.4 * (attempt + 1)));
      await sleep(wait);
      continue;
    }
    return { ok: res.ok, status: res.status, data };
  }
}

/** Short description of a failed call, for logs (no personal data). */
export const why = r => `${r.status} ${r.data?.name || ''} ${r.data?.message || ''}`.trim();

/* Segments by name, looked up once per warm function instance. */
let segCache = null;
export async function segmentsByName() {
  if (segCache) return segCache;
  const r = await resend('GET', '/segments?limit=100');
  if (!r.ok) return {};
  const found = Object.fromEntries((r.data?.data || []).map(s => [s.name, s.id]));
  if (Object.keys(found).length) segCache = found; // don't cache "none yet": setup may run while this instance is warm
  return found;
}

/* Plain text that is safe to drop into an email template: no markup, braces or control characters. */
export const clean = (s, max = 60) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>&"{}\\`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();

/* Names shared by the form handler and scripts/resend-setup.mjs. */
export const WAITLIST = {
  event: 'waitlist.joined',
  // States we advertise in get their own segment ("Waitlist Arizona"), so each can get its own launch email.
  // Everyone else is only in "Waitlist"; their state is still saved on the contact.
  // Resend's free plan allows 3 segments, so this is Waitlist + 2 states. On a paid plan, add states here
  // and set `other` to a segment name (e.g. 'Waitlist other states'), then re-run scripts/resend-setup.mjs.
  states: ['Arizona', 'California'],
  all: 'Waitlist',
  other: null,
  properties: ['dog_name', 'dog_age', 'state', 'interests', 'ref_code', 'source', 'waitlist_joined', 'hardest'],
  automation: 'Waitlist welcome series',
};
WAITLIST.segmentFor = state => WAITLIST.states.includes(state) ? `Waitlist ${state}` : WAITLIST.other;
WAITLIST.segmentNames = [WAITLIST.all, ...WAITLIST.states.map(s => `Waitlist ${s}`), WAITLIST.other].filter(Boolean);
