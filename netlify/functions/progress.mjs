/* Serves one dog's check-in history for progress.html.

   The check-in link we email is a capability URL: the token in it is the only thing that
   identifies the record, so it must be long and random (>= 24 random characters). Treat it
   like a password in a link - never put it in an ad, a referrer or a log.

   Reads the stored "checkin" form submissions through the Netlify API, which needs
   NETLIFY_API_TOKEN (a personal access token, set in Netlify environment variables) and
   SITE_ID (Netlify sets this itself). Without the token the page shows a plain
   "not ready yet" state rather than an error, so the link never looks broken.

   Returns only the dog's own scores. No owner name, no email, no address.             */

const API = 'https://api.netlify.com/api/v1';
const TTL = 60_000;                       /* cache a token's answer for a minute */
const cache = new Map();

const j = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'private, max-age=30' }
});

export default async req => {
  const token = (new URL(req.url).searchParams.get('t') || '').trim();
  if (!/^[\w-]{6,64}$/.test(token)) return j({ ready: false, reason: 'bad-token' }, 400);

  const hit = cache.get(token);
  if (hit && Date.now() - hit.at < TTL) return j(hit.body);

  const pat = process.env.NETLIFY_API_TOKEN, site = process.env.SITE_ID;
  if (!pat || !site) return j({ ready: false, reason: 'not-configured' });

  let rows = [];
  try {
    const r = await fetch(`${API}/sites/${site}/submissions?per_page=200`, {
      headers: { authorization: `Bearer ${pat}` }
    });
    if (!r.ok) throw new Error(`netlify ${r.status}`);
    rows = await r.json();
  } catch (e) {
    console.error(`[progress] ${e?.message || e}`);
    return j({ ready: false, reason: 'unavailable' }, 502);
  }

  const mine = rows
    .filter(s => (s.form_name || s.data?.['form-name']) === 'checkin' && s.data?.token === token)
    .map(s => s.data)
    .sort((a, b) => (+a.day || 0) - (+b.day || 0));

  if (!mine.length) return j({ ready: false, reason: 'no-checkins' });

  const base = mine[0];
  const setKey = base.set === 'digestive' ? 'digestive' : 'mobility';
  const ids = setKey === 'digestive'
    ? ['stool', 'regular', 'vomit', 'appetite', 'comfort']
    : ['rise', 'stairs', 'walk', 'stiff', 'greet'];

  const body = {
    ready: true,
    dog: String(base.dog || '').slice(0, 40),
    set: setKey,
    oneThing: String(mine.find(m => m.one_thing)?.one_thing || '').slice(0, 300),
    /* one entry per milestone, oldest first */
    points: mine.map(m => ({
      day: +m.day || 0,
      on: String(m.ts || '').slice(0, 10),
      again: m.one_again || '',
      note: String(m.note || '').slice(0, 600),
      scores: Object.fromEntries(ids.map(id => [id, m[id] === undefined || m[id] === '' ? null : +m[id]])),
      total: ids.reduce((t, id) => t + (+m[id] || 0), 0)
    }))
  };

  cache.set(token, { at: Date.now(), body });
  return j(body);
};
