/* Meta Conversions API: sends a waitlist "Lead" to Meta from our server.
   The browser pixel sends the same event with the same event_id, so Meta counts each signup once.
   Sends no form data: only the event, the page address, the visitor's IP address and browser details,
   and Meta's own cookies (_fbp, and _fbc, the ad-click ID). Visitors who opted out or send Global
   Privacy Control never call this (see site.js), and a Sec-GPC header is honored here too.

   Setup (Netlify → Site configuration → Environment variables), then redeploy:
     META_CAPI_TOKEN   required. Events Manager → the pixel → Settings → Conversions API → Generate access token.
     META_TEST_CODE    optional, only while testing. Events Manager → Test Events → the TEST code. Remove it after.
     META_API_VERSION  optional. Graph API version, default below.
   Without META_CAPI_TOKEN this does nothing. Errors show in Netlify → Logs → Functions → meta-lead. */

const PIXEL_ID = '1829583398140230';
const API_VERSION = process.env.META_API_VERSION || 'v24.0';
const SITE = /^https:\/\/(www\.)?joinmoredays\.com(\/|$)/i;
const pick = (v, re, max) => (typeof v === 'string' && v.length > 0 && v.length <= max && re.test(v) ? v : undefined);

export default async (req, context) => {
  const done = () => new Response(null, { status: 204 });
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return done();
  if (req.headers.get('sec-gpc') === '1') return done();
  if (!SITE.test((req.headers.get('origin') || '') + '/')) return done();

  let b;
  try { b = await req.json(); } catch { return done(); }
  const eventId = pick(b && b.event_id, /^Lead-[a-z0-9]{6,30}$/, 40);
  const url = pick(b && b.event_source_url, SITE, 2000);
  if (!eventId || !url) return done();

  const user_data = {
    client_ip_address: (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || undefined,
    client_user_agent: (req.headers.get('user-agent') || '').slice(0, 512) || undefined,
    fbp: pick(b.fbp, /^fb\.\d\.\d+\.[\w.-]+$/, 200),
    fbc: pick(b.fbc, /^fb\.\d\.\d+\.[\w.-]+$/, 600),
  };
  const body = {
    data: [{ event_name: 'Lead', event_time: Math.floor(Date.now() / 1000), event_id: eventId,
      action_source: 'website', event_source_url: url, user_data }],
    access_token: token,
  };
  if (process.env.META_TEST_CODE) body.test_event_code = process.env.META_TEST_CODE;

  try {
    const r = await fetch(`https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!r.ok) console.error('Meta Conversions API error', r.status, (await r.text()).slice(0, 500));
  } catch (e) {
    console.error('Meta Conversions API request failed', e && e.message);
  }
  return done();
};
