#!/usr/bin/env node
/* One-time (safe to re-run) Resend setup for the More Days waitlist emails.

   Creates what's missing and updates what's there:
     1. contact properties (dog_name, state, ...)       the form handler saves these on each contact
     2. segments (Waitlist, Waitlist Arizona, ...)      for launch announcements by state (see WAITLIST.states)
     3. three templates, published                      welcome, how a visit works, signs of slowing down
     4. the "Waitlist welcome series" automation        waitlist.joined → welcome → 3 days → how → 5 days → signs
        It's created turned off. Add --enable to turn it on (Resend checks every email step first).

   Usage:
     RESEND_API_KEY=re_... \
     EMAIL_FROM='More Days <hello@mail.joinmoredays.com>' \
     MAILING_ADDRESS='1234 Example Rd, Suite 100, Scottsdale, AZ 85251' \
     node scripts/resend-setup.mjs [--enable] [--dry]

   EMAIL_REPLY_TO defaults to hello@joinmoredays.com. --dry only reads and reports.
   The mailing address is printed in every waitlist email's footer (CAN-SPAM requires a postal address;
   a PO box or a registered mailbox service is fine). */

import { resend, why, WAITLIST } from '../netlify/lib/resend.mjs';
import { welcome, howItWorks, slowingDown } from '../netlify/lib/emails.mjs';

const args = process.argv.slice(2);
const ENABLE = args.includes('--enable');
const DRY = args.includes('--dry');
const FROM = process.env.EMAIL_FROM || '';
const REPLY_TO = process.env.EMAIL_REPLY_TO || 'hello@joinmoredays.com';
const ADDRESS = (process.env.MAILING_ADDRESS || '').trim();

const die = msg => { console.error(`\n✗ ${msg}`); process.exit(1) };
if (!process.env.RESEND_API_KEY) die('Set RESEND_API_KEY.');
if (!/^.+<[^@\s]+@[^@\s]+>$|^[^@\s<>]+@[^@\s<>]+$/.test(FROM)) die(`Set EMAIL_FROM, like: More Days <hello@mail.joinmoredays.com>`);
if (ADDRESS.length < 10) die('Set MAILING_ADDRESS (the postal address shown in the email footer).');

const UNSUB = '{{{RESEND_UNSUBSCRIBE_URL}}}';
const V = k => `{{{${k}}}}`;
const FIRST = { key: 'FIRST', type: 'string', fallback_value: 'friend' };
const DOG = { key: 'DOG', type: 'string', fallback_value: 'your dog' };

/* Template variables are filled from the waitlist.joined event payload (see netlify/functions/submission-created.mjs). */
const TEMPLATES = [
  {
    step: 'welcome', alias: 'waitlist-welcome', name: 'Waitlist 1: Welcome',
    email: () => welcome({ first: V('FIRST'), where: V('WHERE'), next: V('NEXT'), inviteUrl: V('INVITE_URL'), unsubscribe: UNSUB, address: ADDRESS }),
    variables: [FIRST,
      { key: 'WHERE', type: 'string', fallback_value: `We'll email you the day we open near you.` },
      { key: 'NEXT', type: 'string', fallback_value: `You'll hear from us the day we open near you.` },
      { key: 'INVITE_URL', type: 'string', fallback_value: 'https://joinmoredays.com/' }],
    from: { FIRST: 'event.first', WHERE: 'event.where', NEXT: 'event.next', INVITE_URL: 'event.invite_url' },
  },
  {
    step: 'how', alias: 'waitlist-how-it-works', name: 'Waitlist 2: How a visit works (day 3)',
    email: () => howItWorks({ first: V('FIRST'), dog: V('DOG'), unsubscribe: UNSUB, address: ADDRESS }),
    variables: [FIRST, DOG], from: { FIRST: 'event.first', DOG: 'event.dog' },
  },
  {
    step: 'signs', alias: 'waitlist-signs', name: 'Waitlist 3: Signs of slowing down (day 8)',
    email: () => slowingDown({ first: V('FIRST'), dog: V('DOG'), unsubscribe: UNSUB, address: ADDRESS }),
    variables: [FIRST, DOG], from: { FIRST: 'event.first', DOG: 'event.dog' },
  },
];

const must = (r, what) => { if (!r.ok) die(`${what}: ${why(r)}`); return r.data };
const list = async path => must(await resend('GET', `${path}?limit=100`), `list ${path}`)?.data || [];
const log = (icon, msg) => console.log(`${icon} ${msg}`);

async function main() {
  console.log(`Resend setup${DRY ? ' (dry run: nothing will change)' : ''}\n`);

  // 1. Contact properties
  const haveProps = new Set((await list('/contact-properties')).map(p => p.key));
  for (const key of WAITLIST.properties) {
    if (haveProps.has(key)) { log('·', `property ${key} exists`); continue }
    if (!DRY) must(await resend('POST', '/contact-properties', { key, type: 'string' }), `create property ${key}`);
    log('+', `property ${key}`);
  }

  // 2. Segments
  const haveSegs = new Map((await list('/segments')).map(s => [s.name, s.id]));
  for (const name of WAITLIST.segmentNames) {
    if (haveSegs.has(name)) { log('·', `segment "${name}" exists`); continue }
    if (!DRY) {
      const r = await resend('POST', '/segments', { name });
      // A plan's segment limit shouldn't block the emails: signups still land in "Waitlist" with their state saved
      if (!r.ok && /plan includes \d+ segments/i.test(why(r))) {
        log('!', `segment "${name}" skipped: ${why(r)} Free one up in Resend (Audience → Segments) and re-run.`);
        continue;
      }
      must(r, `create segment ${name}`);
    }
    log('+', `segment "${name}"`);
  }

  // 3. Templates: create or update, then publish
  const ids = {};
  for (const t of TEMPLATES) {
    const m = t.email();
    const body = { name: t.name, subject: m.subject, from: FROM, reply_to: REPLY_TO, html: m.html, text: m.text, variables: t.variables };
    const got = await resend('GET', `/templates/${t.alias}`);
    if (got.ok && got.data?.id) {
      ids[t.step] = got.data.id;
      if (!DRY) must(await resend('PATCH', `/templates/${got.data.id}`, body), `update template ${t.alias}`);
      log('~', `template ${t.alias} updated`);
    } else if (got.status === 404) {
      if (!DRY) ids[t.step] = must(await resend('POST', '/templates', { ...body, alias: t.alias }), `create template ${t.alias}`).id;
      log('+', `template ${t.alias}`);
    } else die(`look up template ${t.alias}: ${why(got)}`);
    if (!DRY) must(await resend('POST', `/templates/${ids[t.step]}/publish`), `publish template ${t.alias}`);
    log('✓', `template ${t.alias} published`);
  }

  // 4. Automation
  const steps = [{ key: 'start', type: 'trigger', config: { event_name: WAITLIST.event } }];
  const connections = [];
  const add = step => { connections.push({ from: steps[steps.length - 1].key, to: step.key }); steps.push(step) };
  TEMPLATES.forEach((t, i) => {
    if (i === 1) add({ key: 'wait_3_days', type: 'delay', config: { duration: '3 days' } });
    if (i === 2) add({ key: 'wait_5_days', type: 'delay', config: { duration: '5 days' } });
    add({ key: t.step, type: 'send_email', config: { template: { id: ids[t.step] || t.alias, variables: Object.fromEntries(Object.entries(t.from).map(([k, v]) => [k, { var: v }])) } } });
  });

  const existing = (await list('/automations')).find(a => a.name === WAITLIST.automation);
  let on = ENABLE;
  if (!existing) {
    const status = ENABLE ? 'enabled' : 'disabled';
    if (!DRY) must(await resend('POST', '/automations', { name: WAITLIST.automation, status, steps, connections }), 'create automation');
    log('+', `automation "${WAITLIST.automation}" (${status})`);
  } else if (existing.status === 'enabled') {
    on = true;
    log('·', `automation "${WAITLIST.automation}" is on; its steps can't change while it's on. To change them: turn it off in Resend, then re-run this.`);
  } else {
    if (!DRY) must(await resend('PATCH', `/automations/${existing.id}`, { steps, connections, ...(ENABLE ? { status: 'enabled' } : {}) }), 'update automation');
    log('~', `automation "${WAITLIST.automation}" updated${ENABLE ? ' and turned on' : ' (still off)'}`);
  }

  console.log(`\nDone. The welcome series is ${on ? 'ON: new waitlist signups get the emails.' : 'OFF: re-run with --enable to turn it on.'}`);
}
main().catch(e => die(e?.message || String(e)));
