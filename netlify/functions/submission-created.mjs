/* Runs after Netlify verifies (and spam-filters) a form submission, and passes it on to Resend.
   Netlify signs these events, so this function can't be called from outside.
   Does nothing until RESEND_API_KEY is set in Netlify environment variables.

   waitlist         → create or update the Resend contact (properties + segments), then send the
                      "waitlist.joined" event. The "Waitlist welcome series" automation in Resend
                      sends the welcome and the follow-ups, with Resend's own unsubscribe link.
   waitlist-update  → save the "what's been hardest" answer on the contact.
   vet-application  → confirmation to the applicant + notice to TEAM_EMAIL (needs EMAIL_FROM).

   Env: RESEND_API_KEY (secret), EMAIL_FROM ("More Days <hello@mail.joinmoredays.com>"),
        EMAIL_REPLY_TO (default hello@joinmoredays.com), TEAM_EMAIL (where vet applications go).
   Logs carry submission IDs and Resend errors only, never names or email addresses. */

import { resend, why, segmentsByName, clean, WAITLIST } from '../lib/resend.mjs';
import { welcomeCopy, vetApplicant, vetTeamNotice, LAUNCH_STATES } from '../lib/emails.mjs';

const SITE = 'https://joinmoredays.com';
const EMAIL_RE = /^[^\s@<>"(),;:]+@[^\s@<>"(),;:]+\.[a-z]{2,}$/i;
const okEmail = e => e.length <= 254 && EMAIL_RE.test(e);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
/* Contact properties must exist in Resend first (scripts/resend-setup.mjs creates them).
   If they don't yet, save the contact without them rather than lose the signup. */
async function withoutPropsIfMissing(call, body, id) {
  const r = await call(body);
  if (r.ok || r.status !== 422 || !/propert/i.test(r.data?.message || '')) return r;
  console.warn(`[resend] ${id}: contact properties missing in Resend (run scripts/resend-setup.mjs): ${why(r)}`);
  const { properties, ...rest } = body;
  return call(rest);
}
const { segments: SEGMENTS, event: EVENT } = WAITLIST;

export default async req => {
  if (!process.env.RESEND_API_KEY) return new Response('resend off');
  let payload;
  try { ({ payload } = await req.json()) } catch { return new Response('bad json', { status: 400 }) }
  const data = payload?.data || {};
  const form = payload?.form_name || data._kind;
  const id = String(payload?.id || data.ts || Date.now()).replace(/[^\w.-]/g, '').slice(0, 80);
  try {
    if (form === 'waitlist') await waitlist(data, id);
    else if (form === 'waitlist-update') await waitlistUpdate(data, id);
    else if (form === 'vet-application') await vetApplication(data, id);
  } catch (e) {
    console.error(`[resend] ${form} ${id}: ${e?.message || e}`);
  }
  return new Response('ok');
};

/* ---------- waitlist ---------- */
async function waitlist(data, id) {
  const email = String(data.email || '').trim().toLowerCase();
  if (!okEmail(email)) return console.warn(`[resend] waitlist ${id}: invalid email, skipped`);
  const first = clean(data.first, 40);
  const dog = clean(data.dog, 40) || 'your dog';
  const state = /^[A-Za-z .]{2,30}$/.test(data.state || '') ? data.state.trim() : '';
  const ref = /^[a-z0-9]{4,12}$/.test(data.ref || '') ? data.ref : '';
  const props = {
    dog_name: dog === 'your dog' ? '' : dog,
    dog_age: clean(data.age, 30),
    state,
    interests: clean(data.interests, 200),
    ref_code: ref,
    source: clean(data.src, 200),
  };

  const segs = await segmentsByName();
  const stateSeg = LAUNCH_STATES.includes(state) ? SEGMENTS[state] : SEGMENTS.other;
  const segIds = [SEGMENTS.all, stateSeg].map(n => segs[n]).filter(Boolean);

  // Contacts are one per email. Look first: Resend doesn't document what POST does with an existing email.
  const got = await resend('GET', `/contacts/${encodeURIComponent(email)}`);
  let contactId, isNew = false, alreadyJoined = false;
  if (got.ok && got.data?.id) {
    contactId = got.data.id;
    const had = k => got.data.properties?.[k]?.value;
    alreadyJoined = !!had('waitlist_joined');
    // Keep the first invite code (it's in their welcome email) and the first traffic source.
    const keep = Object.fromEntries(['ref_code', 'source'].filter(k => had(k)).map(k => [k, undefined]));
    const body = {
      ...(first ? { first_name: first } : {}),
      unsubscribed: false, // they just asked to hear from us again
      properties: JSON.parse(JSON.stringify({ ...props, ...keep, ...(alreadyJoined ? {} : { waitlist_joined: today() }) })),
    };
    const r = await withoutPropsIfMissing(b => resend('PATCH', `/contacts/${contactId}`, b), body, id);
    if (!r.ok) throw new Error(`update contact: ${why(r)}`);
    for (const s of segIds) {
      const a = await resend('POST', `/contacts/${contactId}/segments/${s}`);
      if (!a.ok && a.status !== 409) console.warn(`[resend] waitlist ${id}: add to segment: ${why(a)}`);
    }
  } else if (got.status === 404) {
    const r = await withoutPropsIfMissing(b => resend('POST', '/contacts', b), {
      email, first_name: first, unsubscribed: false,
      properties: { ...props, waitlist_joined: today() },
      ...(segIds.length ? { segments: segIds.map(s => ({ id: s })) } : {}),
    }, id);
    if (!r.ok) throw new Error(`create contact: ${why(r)}`);
    contactId = r.data?.id; isNew = true;
  } else {
    throw new Error(`look up contact: ${why(got)}`);
  }

  // Start the welcome series once per person (a second signup with the same email doesn't restart it).
  if (alreadyJoined) return console.log(`[resend] waitlist ${id}: contact updated (already joined, no new emails)`);
  const { where, next } = welcomeCopy({ dog, state });
  const ev = await resend('POST', '/events/send', {
    event: EVENT,
    ...(contactId ? { contact_id: contactId } : { email }),
    payload: {
      first: first || 'friend',
      dog,
      where,
      next,
      invite_url: ref ? `${SITE}/?ref=${ref}` : `${SITE}/`,
    },
  }, { idem: `${EVENT}/${id}` });
  if (!ev.ok) throw new Error(`send event: ${why(ev)}`);
  console.log(`[resend] waitlist ${id}: ${isNew ? 'contact created' : 'contact updated'}, welcome series started`);
}

/* ---------- "what's been hardest" follow-up answer ---------- */
async function waitlistUpdate(data, id) {
  const email = String(data.email || '').trim().toLowerCase();
  const hardest = clean(data.hardest, 80);
  if (!okEmail(email) || !hardest) return;
  // The signup may still be on its way to Resend: look for the contact twice.
  let got = await resend('GET', `/contacts/${encodeURIComponent(email)}`);
  if (got.status === 404) { await sleep(3000); got = await resend('GET', `/contacts/${encodeURIComponent(email)}`) }
  if (!got.ok || !got.data?.id) return console.warn(`[resend] waitlist-update ${id}: contact not found (${got.status})`);
  // Only the browser that made the signup knows its invite code, so a stranger can't edit someone else's answers.
  const code = got.data.properties?.ref_code?.value || '';
  if (code && data.ref !== code) return console.warn(`[resend] waitlist-update ${id}: invite code mismatch, skipped`);
  const r = await resend('PATCH', `/contacts/${got.data.id}`, { properties: { hardest } });
  if (!r.ok) throw new Error(`save answer: ${why(r)}`);
  console.log(`[resend] waitlist-update ${id}: saved`);
}

/* ---------- vet application ---------- */
const VET_FIELDS = [['first', 'First name'], ['last', 'Last name'], ['email', 'Email'], ['phone', 'Phone'], ['states', 'States licensed'], ['status', 'License status'], ['license', 'License number'], ['roles', 'Roles'], ['focus', 'Focus'], ['years', 'Years in practice'], ['hours', 'Hours per week'], ['city', 'City'], ['link', 'LinkedIn or website'], ['message', 'Message'], ['src', 'Source'], ['ts', 'Submitted']];

async function vetApplication(data, id) {
  const from = process.env.EMAIL_FROM;
  if (!from) return console.warn(`[resend] vet-application ${id}: EMAIL_FROM not set, no emails sent`);
  const replyTo = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
  const email = String(data.email || '').trim().toLowerCase();
  const name = clean(`${data.first || ''} ${data.last || ''}`, 80) || 'there';

  if (okEmail(email)) {
    const m = vetApplicant({ name: clean(data.first, 40) || name });
    const r = await resend('POST', '/emails', {
      from, to: [email], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'vet_application' }],
    }, { idem: `vet-applicant/${id}` });
    if (!r.ok) console.error(`[resend] vet-application ${id}: applicant email: ${why(r)}`);
  }

  const team = process.env.TEAM_EMAIL;
  if (team) {
    const fields = VET_FIELDS.map(([k, label]) => [label, String(data[k] ?? '').slice(0, 2000)]);
    const m = vetTeamNotice({ name, fields });
    const r = await resend('POST', '/emails', {
      from, to: team.split(',').map(s => s.trim()).filter(Boolean), subject: m.subject, html: m.html, text: m.text,
      ...(okEmail(email) ? { reply_to: email } : {}),
      tags: [{ name: 'flow', value: 'vet_application_team' }],
    }, { idem: `vet-team/${id}` });
    if (!r.ok) console.error(`[resend] vet-application ${id}: team email: ${why(r)}`);
  }
  console.log(`[resend] vet-application ${id}: done`);
}
