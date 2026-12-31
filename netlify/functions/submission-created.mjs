/* Runs after Netlify verifies (and spam-filters) a form submission, and passes it on to Resend.
   Netlify signs these events, so this function can't be called from outside.
   Does nothing until RESEND_API_KEY is set in Netlify environment variables.

   waitlist         → create or update the Resend contact (properties + segments), then send the
                      "waitlist.joined" event. The "Waitlist welcome series" automation in Resend
                      sends the welcome and the follow-ups, with Resend's own unsubscribe link.
   waitlist-update  → save the "what's been hardest" answer on the contact.
   vet-application  → confirmation to the applicant + notice to TEAM_EMAIL (needs EMAIL_FROM).
   intake           → the assessment: confirmation to the owner (no health details) + notice to TEAM_EMAIL.
                      Looks the owner up in Resend to record whether they joined the waitlist before launch.
   side-effect      → acknowledgment to the owner + urgent notice to TEAM_EMAIL.
   vet-referral     → a prescription from an outside veterinarian who examined the patient themselves:
                      confirmation to that veterinarian, an invite to the owner (which names no drug), and a
                      notice to TEAM_EMAIL, flagged when the exam was telehealth rather than in person.
   checkin          → the 30/60/90 day score. The link's token IS the Resend contact id, so the owner's
                      email is looked up rather than carried in the URL. Confirmation to the owner (with
                      the progress link) + notice to TEAM_EMAIL, flagged when the score has gone down.

   Env: RESEND_API_KEY (secret), EMAIL_FROM ("More Days <hello@mail.joinmoredays.com>"),
        EMAIL_REPLY_TO (default hello@joinmoredays.com), TEAM_EMAIL (where applications, assessments and
        side-effect reports go), BOOKING_URL (optional: the telehealth partner's booking link; {ref} is replaced
        with the assessment reference. Without it the email says the care team will send a link).
   Logs carry submission IDs and Resend errors only, never names or email addresses. */

import { resend, why, segmentsByName, clean, WAITLIST } from '../lib/resend.mjs';
import { welcomeCopy, vetApplicant, vetTeamNotice, intakeReceived, intakeTeamNotice, sideEffectReceived, sideEffectTeamNotice, checkinReceived, checkinTeamNotice, rxVet, rxOwnerInvite, rxTeamNotice } from '../lib/emails.mjs';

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
const EVENT = WAITLIST.event;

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
    else if (form === 'intake') await intake(data, id);
    else if (form === 'side-effect') await sideEffect(data, id);
    else if (form === 'checkin') await checkin(data, id);
    else if (form === 'vet-referral') await vetReferral(data, id);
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
  const segIds = [WAITLIST.all, WAITLIST.segmentFor(state)].map(n => segs[n]).filter(Boolean);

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

/* ---------- shared: send one email, log failures without personal data ---------- */
const team = () => String(process.env.TEAM_EMAIL || '').split(',').map(x => x.trim()).filter(okEmail);
async function mail(id, what, body, idem) {
  const r = await resend('POST', '/emails', body, { idem });
  if (!r.ok) console.error(`[resend] ${what} ${id}: ${why(r)}`);
  return r.ok;
}

/* ---------- a prescription from an outside veterinarian ---------- */
const RX_FIELDS = [['vet_first', 'Vet first name'], ['vet_last', 'Vet last name'], ['vet_email', 'Vet email'], ['vet_phone', 'Vet phone'], ['clinic', 'Practice'], ['license', 'License number'], ['vet_state', 'Vet licensed in'], ['pet_name', 'Patient'], ['pet_age', 'Age'], ['weight', 'Weight'], ['exam_date', 'Examined on'], ['exam_type', 'Exam type'], ['duration', 'Length'], ['compounds', 'Prescribed'], ['notes', 'Notes for the pharmacist'], ['owner_first', 'Owner first name'], ['owner_last', 'Owner last name'], ['owner_email', 'Owner email'], ['owner_phone', 'Owner phone'], ['owner_state', 'Patient lives in'], ['attest_exam', 'Attests: examined'], ['attest_licensed', 'Attests: licensed in state'], ['attest_choice', 'Attests: told client of pharmacy choice'], ['attest_compounded', 'Attests: discussed compounded status'], ['attest_judgment', 'Attests: own clinical decision'], ['attest_told_owner', 'Attests: told client to expect us'], ['src', 'Source'], ['ts', 'Submitted']];
const ATTESTS = ['attest_exam', 'attest_licensed', 'attest_choice', 'attest_compounded', 'attest_judgment', 'attest_told_owner'];

/* The veterinarian examined the patient and is handing us the logistics, so three emails go out: their
   own copy, the owner's setup invite, and the team notice. The owner's email never names a drug or an
   ingredient. CHECKOUT_URL, when set, becomes the owner's setup link; without it the email promises one.
   A missing confirmation holds the owner's email back: nothing is sent to a client until the handoff is sound. */
async function vetReferral(data, id) {
  const from = process.env.EMAIL_FROM;
  if (!from) return console.warn(`[resend] vet-referral ${id}: EMAIL_FROM not set, no emails sent`);
  const replyTo = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
  const vetEmail = String(data.vet_email || '').trim().toLowerCase();
  const ownerEmail = String(data.owner_email || '').trim().toLowerCase();
  const vetLast = clean(data.vet_last, 40) || clean(data.vet_first, 40) || 'there';
  const pet = clean(data.pet_name, 40);
  const clinic = clean(data.clinic, 80);
  const compounds = clean(data.compounds, 120);
  const state = clean(data.owner_state, 30) || clean(data.vet_state, 30) || 'state not given';

  /* The in-person examination is what satisfies the federal VCPR for a compounded drug (21 CFR 530.3(i)),
     so a telehealth exam from an outside clinic waits for a person to look rather than passing through. */
  const telehealth = /telehealth/i.test(String(data.exam_type || ''));
  const missing = ATTESTS.filter(k => !String(data[k] || '').trim()).length;
  const flag = missing ? `${missing} of 6 confirmations missing. Do not fill until this is checked.`
    : telehealth ? 'Examined by telehealth, not in person. Check the state rule before this is filled.' : '';

  /* A link back to the form with this veterinarian's own details filled in, so a repeat
     prescriber doesn't retype them. It carries only who they are: never a patient, never an
     owner, and never an attestation. It rides in the URL fragment, which browsers do not send
     to servers, so it stays out of request logs and Referer headers. There is no signature
     because there is nothing to forge: every field in it is self-asserted on the form anyway. */
  const relink = (() => {
    try {
      const who = { f: data.vet_first, l: data.vet_last, e: vetEmail, p: data.vet_phone,
                    c: data.clinic, n: data.license, s: data.vet_state, t: today() };
      const b64 = Buffer.from(JSON.stringify(who), 'utf8').toString('base64')
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return `${SITE}/referral.html#v=${b64}`;
    } catch { return ''; }
  })();

  if (okEmail(vetEmail)) {
    const m = rxVet({ name: vetLast, pet: pet || 'your patient', compounds, relink });
    await mail(id, 'vet-referral vet', {
      from, to: [vetEmail], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'rx_vet' }],
    }, `rx-vet/${id}`);
  }

  if (okEmail(ownerEmail) && !missing) {
    const m = rxOwnerInvite({ first: clean(data.owner_first, 40), pet, vet: vetLast, clinic, url: process.env.CHECKOUT_URL || '' });
    await mail(id, 'vet-referral owner', {
      from, to: [ownerEmail], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'rx_owner' }],
    }, `rx-owner/${id}`);
  }

  const to = team();
  if (to.length) {
    const fields = RX_FIELDS.map(([k, label]) => [label, String(data[k] ?? '').slice(0, 2000)]);
    const m = rxTeamNotice({ pet: pet || 'patient', vet: vetLast, state, fields, flag });
    await mail(id, 'vet-referral team', {
      from, to, subject: m.subject, html: m.html, text: m.text,
      ...(okEmail(vetEmail) ? { reply_to: vetEmail } : {}),
      tags: [{ name: 'flow', value: 'rx_team' }],
    }, `rx-team/${id}`);
  }
  console.log(`[resend] vet-referral ${id}: done${flag ? ' (flagged)' : ''}`);
}

/* ---------- assessment (intake) ---------- */
const OFFER_DEADLINE = '2026-12-31'; // joined by this date counts as a pre-launch waitlist member on the team notice

async function intake(data, id) {
  const from = process.env.EMAIL_FROM;
  if (!from) return console.warn(`[resend] intake ${id}: EMAIL_FROM not set, no emails sent`);
  const replyTo = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
  const email = String(data.email || '').trim().toLowerCase();
  const ref = /^MD-[A-Z0-9]{6}$/.test(data.ref || '') ? data.ref : id.slice(0, 12);
  const first = clean(data.owner_first, 40), last = clean(data.owner_last, 40);
  const dog = clean(data.pet_name, 40) || 'your dog';
  const state = /^[A-Za-z .]{2,30}$/.test(data.state || '') ? data.state.trim() : '';
  const consult = /^\d{1,4}$/.test(String(data.fee || '')) ? +data.fee : 0;
  const tpl = String(process.env.BOOKING_URL || '');
  const booking = /^https:\/\/\S+$/.test(tpl) ? tpl.replace(/\{ref\}/g, encodeURIComponent(ref)).replace(/\{state\}/g, encodeURIComponent(state)) : '';

  // Flag pre-launch waitlist members on the team notice. No customer-facing offer attaches to this.
  let offer = false;
  if (okEmail(email)) {
    const got = await resend('GET', `/contacts/${encodeURIComponent(email)}`);
    const joined = got.ok ? String(got.data?.properties?.waitlist_joined?.value || '') : '';
    offer = /^\d{4}-\d{2}-\d{2}$/.test(joined) && joined <= OFFER_DEADLINE;
    const m = intakeReceived({ first, dog, ref, booking, offer, consult });
    await mail(id, 'intake owner email', { from, to: [email], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'intake' }] }, `intake-owner/${id}`);
  } else console.warn(`[resend] intake ${id}: invalid email, no owner email`);

  const to = team();
  if (to.length) {
    const m = intakeTeamNotice({ ref, state, dog, areas: clean(data.areas, 200), owner: `${first} ${last}`.trim(), email,
      phone: clean(data.phone, 30), offer, booking });
    await mail(id, 'intake team email', { from, to, subject: m.subject, html: m.html, text: m.text,
      ...(okEmail(email) ? { reply_to: email } : {}), tags: [{ name: 'flow', value: 'intake_team' }] }, `intake-team/${id}`);
  }
  console.log(`[resend] intake ${id}: done${offer ? ' (waitlist offer)' : ''}`);
}

/* ---------- side-effect report ---------- */
const SIDE_FIELDS = [['first', 'First name'], ['last', 'Last name'], ['email', 'Email'], ['phone', 'Phone'], ['dog', 'Dog'],
  ['product', 'What the dog is taking (label)'], ['lot', 'Lot number'], ['started', 'Started giving it'], ['began', 'When it began'],
  ['happened', 'What happened'], ['still_giving', 'Still giving it'], ['ts', 'Submitted']];

async function sideEffect(data, id) {
  const from = process.env.EMAIL_FROM;
  if (!from) return console.warn(`[resend] side-effect ${id}: EMAIL_FROM not set, no emails sent`);
  const replyTo = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
  const email = String(data.email || '').trim().toLowerCase();
  const dog = clean(data.dog, 40) || 'your dog';
  if (okEmail(email)) {
    const m = sideEffectReceived({ first: clean(data.first, 40), dog });
    await mail(id, 'side-effect owner email', { from, to: [email], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'side_effect' }] }, `side-owner/${id}`);
  }
  const to = team();
  if (to.length) {
    const fields = SIDE_FIELDS.map(([k, label]) => [label, String(data[k] ?? '').slice(0, 2000)]);
    const m = sideEffectTeamNotice({ dog, fields });
    await mail(id, 'side-effect team email', { from, to, subject: m.subject, html: m.html, text: m.text,
      ...(okEmail(email) ? { reply_to: email } : {}), tags: [{ name: 'flow', value: 'side_effect_team' }] }, `side-team/${id}`);
  } else console.error(`[resend] side-effect ${id}: TEAM_EMAIL not set, nobody was told`);
  console.log(`[resend] side-effect ${id}: done`);
}

/* ---------- the 30 / 60 / 90 day check-in ---------- */
/* Score labels for the team email, per question set. Keep in step with MD.CHECKIN in config.js. */
const CHECKIN_SETS = {
  mobility: [['rise', 'Getting up'], ['stairs', 'Stairs or car'], ['walk', 'Walk length'], ['stiff', 'Stiffness'], ['greet', 'Play and greeting']],
  digestive: [['stool', 'Stool'], ['regular', 'Regular days'], ['vomit', 'Vomiting'], ['appetite', 'Appetite'], ['comfort', 'Comfort']],
};

/* The score at the milestone before this one, so a decline can be flagged for a human.
   Best effort: needs NETLIFY_API_TOKEN, and returns null if the history isn't readable. */
async function priorTotal(token, day, id) {
  const base = process.env.URL || process.env.DEPLOY_PRIME_URL;
  if (!base || !process.env.NETLIFY_API_TOKEN) return null;
  try {
    const r = await fetch(`${base}/.netlify/functions/progress?t=${encodeURIComponent(token)}`);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d?.ready) return null;
    const before = (d.points || []).filter(p => p.day > 0 && p.day < day).sort((x, y) => y.day - x.day)[0];
    return before ? before.total : null;
  } catch (e) {
    console.warn(`[resend] checkin ${id}: prior score unavailable (${e?.message || e})`);
    return null;
  }
}

async function checkin(data, id) {
  const from = process.env.EMAIL_FROM;
  if (!from) return console.warn(`[resend] checkin ${id}: EMAIL_FROM not set, no emails sent`);
  const replyTo = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
  const token = String(data.token || '').trim();
  if (!/^[\w-]{6,64}$/.test(token)) return console.warn(`[resend] checkin ${id}: no usable token`);
  const day = Math.max(0, Math.min(999, parseInt(data.day, 10) || 0));
  const setKey = data.set === 'digestive' ? 'digestive' : 'mobility';
  const ids = CHECKIN_SETS[setKey];
  const total = ids.reduce((t, [k]) => t + (parseInt(data[k], 10) || 0), 0);
  const scored = ids.some(([k]) => data[k] !== undefined && data[k] !== '');

  /* The token is the Resend contact id: that is where the email address lives. */
  let email = '', first = '', dog = clean(data.dog, 40);
  const got = await resend('GET', `/contacts/${token}`);
  if (got.ok) {
    email = String(got.data?.email || '').trim().toLowerCase();
    first = clean(got.data?.first_name, 40);
    dog = clean(got.data?.properties?.dog_name, 40) || dog;
  } else if (got.status !== 404) {
    console.error(`[resend] checkin ${id}: contact lookup failed: ${why(got)}`);
  }
  dog = dog || 'your dog';

  if (okEmail(email)) {
    const site = process.env.URL || SITE;
    const url = `${site}/progress.html?t=${encodeURIComponent(token)}`;
    const m = checkinReceived({ first, dog, day, url });
    await mail(id, 'checkin owner email', { from, to: [email], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text,
      tags: [{ name: 'flow', value: 'checkin' }, { name: 'day', value: String(day) }] }, `checkin-owner/${id}`);
  } else console.warn(`[resend] checkin ${id}: no contact email, owner not told`);

  const to = team();
  if (to.length) {
    const prior = scored ? await priorTotal(token, day, id) : null;
    const fields = [
      ['Day', String(day)],
      ['Dog', dog],
      ['Questions', setKey],
      ...(scored ? [['Total', `${total} / 20`]] : []),
      ...(prior != null ? [['Previous total', `${prior} / 20`]] : []),
      ...ids.map(([k, label]) => [label, data[k] === undefined || data[k] === '' ? '' : `${data[k]} / 4`]),
      ...(data.one_thing ? [['The one thing', String(data.one_thing).slice(0, 600)]] : []),
      ...(data.one_again ? [['Done it since', String(data.one_again).slice(0, 40)]] : []),
      ...(data.note ? [['What they told us', String(data.note).slice(0, 2000)]] : []),
    ];
    const m = checkinTeamNotice({ dog, day, total: scored ? total : null, prior, fields });
    await mail(id, 'checkin team email', { from, to, subject: m.subject, html: m.html, text: m.text,
      ...(okEmail(email) ? { reply_to: email } : {}), tags: [{ name: 'flow', value: 'checkin_team' }] }, `checkin-team/${id}`);
  } else console.error(`[resend] checkin ${id}: TEAM_EMAIL not set, nobody was told`);
  console.log(`[resend] checkin ${id}: day ${day}${scored ? `, ${total}/20` : ', baseline'}, done`);
}
