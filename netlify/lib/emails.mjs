/* More Days email content. Each function returns { subject, preheader, html, text }.
   Inputs must be HTML-safe: escape visitor-typed values with esc(), or pass template placeholders.
   Rules: no drug, ingredient or compounding names; no promised results; your vet decides;
   always the emergency line (in the layout footer). */
import { layout, h1, h2, em, p, small, steps, ticks, button, note, link, esc, SITE } from './email-layout.mjs';

const textFooter = ({ reason, unsubscribe, address }) => [
  '',
  '—',
  'In an emergency, contact your veterinarian or the nearest emergency animal hospital. More Days does not provide emergency care.',
  reason || '',
  unsubscribe ? `Unsubscribe: ${unsubscribe}` : '',
  `Privacy: ${SITE}/privacy · hello@joinmoredays.com`,
  address ? `More Days · ${address}` : '',
].filter(Boolean).join('\n');

const WAITLIST_REASON = `You're getting this because you joined the More Days waitlist at joinmoredays.com.`;

/* Welcome copy that depends on the signup's state. Plain text: dog and state must already be cleaned
   (no < > & " { }), because the result is sent to Resend as an automation variable. */
export const LAUNCH_STATES = ['Arizona', 'Florida'];
const launchList = () => LAUNCH_STATES.join(' and ');
export function welcomeCopy({ dog, state }) {
  const inLaunch = LAUNCH_STATES.includes(state);
  if (!state) return { where: `We'll email you the day we open near you.`, next: `You'll hear from us the day we open near you.` };
  return inLaunch
    ? { where: `Good news: we're open in ${state}, so you can start ${dog}'s assessment whenever you're ready.`, next: `You'll get a link to book ${dog}'s first video visit with a licensed veterinarian.` }
    : { where: `We're not in ${state} yet. A veterinarian has to be licensed in your state to see ${dog}, and ours are in ${launchList()} so far. Every signup from ${state} helps us decide where to go next, and we'll email you the day we arrive.`, next: `You'll hear from us the day we reach ${state}.` };
}

/* 1. Welcome: sent right after a waitlist signup.
   where and next come from welcomeCopy(); inviteUrl is the person's invite link. All HTML-safe or placeholders. */
export function welcome({ first, where, next, inviteUrl, unsubscribe = '', address = '' }) {
  const subject = `You're on the list`;
  const preheader = `Here's what happens next, and how to bring a friend along.`;
  const html = layout({
    subject, preheader, unsubscribe, address, reason: WAITLIST_REASON,
    hero: { src: `${SITE}/email/welcome-lab.jpg`, alt: 'A gray-muzzled senior Labrador resting its head on its owner\'s lap' },
    body: [
      h1(`You're on the list, ${em(first + '.')}`),
      p(where),
      h2('What happens next'),
      steps([
        ['We email you when we open', next],
        ['Meet a licensed vet by video', `From your living room, with a vet licensed in your state.`],
        ['Your vet decides', `Sometimes that's a care plan, sometimes it's no treatment, and sometimes it's an in-person visit. You'll see everything before you pay for anything.`],
      ]),
      note(`<strong>Know someone whose dog could use more days?</strong><br>Send them your invite link:<br>${link(inviteUrl, inviteUrl)}`),
      p(`Questions in the meantime? Just reply to this email. A real person reads every one.`),
    ].join(''),
  });
  const text = [
    `You're on the list, ${first}.`, '', where, '',
    'What happens next:',
    `1. We email you when we open. ${next}`,
    '2. You meet a licensed vet by video, from your living room, with a vet licensed in your state.',
    '3. Your vet decides. Sometimes that\'s a care plan, sometimes it\'s no treatment, and sometimes it\'s an in-person visit. You\'ll see everything before you pay for anything.',
    '', `Know someone whose dog could use more days? Send them your invite link: ${inviteUrl}`,
    '', 'Questions in the meantime? Just reply to this email. A real person reads every one.', '',
    "Because forever isn't long enough.", 'The More Days team',
    textFooter({ reason: WAITLIST_REASON, unsubscribe, address }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* 2. While you wait, day 3: how a visit works. */
export function howItWorks({ first, dog, unsubscribe = '', address = '' }) {
  const subject = 'How a More Days visit will work';
  const preheader = 'Three steps, and your vet decides every one.';
  const html = layout({
    subject, preheader, unsubscribe, address, reason: WAITLIST_REASON,
    body: [
      h1(`Vet care for senior dogs, ${em('from home.')}`),
      p(`Hi ${first}, here's what a visit will look like once we open.`),
      steps([
        ['Tell us about your dog', `What have you noticed in ${dog} lately? Stiffness, appetite, energy. A few questions, no forms to print.`],
        ['Meet a licensed vet by video', 'Your vet watches how your dog moves at home: on your floors, your stairs, your couch. No car ride and no waiting room.'],
        ['Get a plan that fits, or none at all', 'Your vet decides what care, if any, is right, and explains why.'],
      ]),
      note(`<strong>Video isn't right for everything.</strong> When ${dog} needs hands-on care, your vet will say so and point you to in-person care.`),
      button(`${SITE}/#how`, 'See how it works'),
    ].join(''),
  });
  const text = [
    `Hi ${first}, here's what a More Days visit will look like once we open.`, '',
    `1. Tell us about your dog. What have you noticed in ${dog} lately? Stiffness, appetite, energy.`,
    '2. Meet a licensed vet by video. Your vet watches how your dog moves at home. No car ride and no waiting room.',
    '3. Get a plan that fits, or none at all. Your vet decides what care, if any, is right, and explains why.', '',
    `Video isn't right for everything. When ${dog} needs hands-on care, your vet will say so and point you to in-person care.`, '',
    `See how it works: ${SITE}/#how`, '',
    "Because forever isn't long enough.", 'The More Days team',
    textFooter({ reason: WAITLIST_REASON, unsubscribe, address }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* 3. While you wait, day 8: signs of slowing down. */
export function slowingDown({ first, dog, unsubscribe = '', address = '' }) {
  const subject = '5 signs your dog may be slowing down';
  const preheader = 'Some of it is normal aging. Some of it is worth a call to your vet.';
  const signs = ['Stiff when getting up after a nap', 'Hesitating at stairs or the car', 'Shorter walks, or lagging behind', 'Slipping on smooth floors', 'Less interest in play'];
  const html = layout({
    subject, preheader, unsubscribe, address, reason: WAITLIST_REASON,
    hero: { src: `${SITE}/email/slowing-beagle.jpg`, alt: 'A senior beagle pausing at the top of wooden patio steps' },
    body: [
      h1(`5 signs your dog may be ${em('slowing down')}`),
      p(`Hi ${first}, older dogs rarely complain. The changes show up in small ways first:`),
      ticks(signs),
      p(`Some of this is normal aging. Some of it can be a sign of pain. Either way, it's worth a conversation with your vet, and it's exactly what we'll ask about at ${dog}'s first visit.`),
      note(`<strong>Don't wait if it's sudden.</strong> If your dog can't put weight on a leg, cries out when moving, or can't get up, call your vet or an emergency clinic today.`),
    ].join(''),
  });
  const text = [
    `Hi ${first}, older dogs rarely complain. The changes show up in small ways first:`, '',
    ...signs.map(s => `- ${s}`), '',
    `Some of this is normal aging. Some of it can be a sign of pain. Either way, it's worth a conversation with your vet, and it's exactly what we'll ask about at ${dog}'s first visit.`, '',
    "Don't wait if it's sudden. If your dog can't put weight on a leg, cries out when moving, or can't get up, call your vet or an emergency clinic today.", '',
    "Because forever isn't long enough.", 'The More Days team',
    textFooter({ reason: WAITLIST_REASON, unsubscribe, address }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Vet applicant confirmation (transactional). name is raw text (escaped here). */
export function vetApplicant({ name }) {
  const safe = esc(name);
  const subject = 'We received your application';
  const preheader = 'Thanks for your interest in practicing with More Days.';
  const reason = `You're getting this because you applied to practice with More Days at joinmoredays.com.`;
  const html = layout({
    subject, preheader, reason, signoff: true,
    body: [
      h1(`Thank you, ${em(safe + '.')}`),
      p(`We received your application to practice with More Days. A member of our team reviews every application and will contact you about next steps.`),
      p(`More Days is a telehealth service for senior dogs, launching in Arizona and California. Veterinarians are paid per visit or by the hour, never per prescription, and every care decision is yours.`),
      p(`Questions? Just reply to this email.`),
    ].join(''),
  });
  const text = [
    `Thank you, ${name}.`, '',
    'We received your application to practice with More Days. A member of our team reviews every application and will contact you about next steps.', '',
    'More Days is a telehealth service for senior dogs, launching in Arizona and California. Veterinarians are paid per visit or by the hour, never per prescription, and every care decision is yours.', '',
    'Questions? Just reply to this email.', '', 'The More Days team',
    textFooter({ reason }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Team notification for a vet application (internal). name and fields are raw (unescaped) text. */
export function vetTeamNotice({ name, fields }) {
  const subject = `New vet application: ${name}`;
  const rows = fields.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-family:Arial,sans-serif;font-size:14px;color:#525A55;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-family:Arial,sans-serif;font-size:14px;color:#242826">${esc(v) || '—'}</td></tr>`).join('');
  const html = layout({ subject, signoff: false, body: h1(`New vet application`) + `<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>` + small('Full entry: Netlify → Forms → vet-application.') });
  const text = [`New vet application: ${name}`, '', ...fields.map(([k, v]) => `${k}: ${v || '—'}`), '', 'Full entry: Netlify → Forms → vet-application.'].join('\n');
  return { subject, preheader: '', html, text };
}

/* ---------- Assessment (intake) ---------- */
const INTAKE_REASON = `You're getting this because you sent us your dog's assessment at joinmoredays.com.`;

/* Owner confirmation after an assessment. Never repeats health details (email previews show on lock screens).
   first, dog: raw text (escaped here). booking: a booking link or '' (then the care team emails one).
   offer: true when the person joined the waitlist before launch. Recorded for the team, never shown to the owner.
   consult: visit fee in dollars. */
export function intakeReceived({ first, dog, ref, booking = '', offer = false, consult = 0 }) {
  const f = esc(first || 'there'), d = esc(dog || 'your dog'), r = esc(ref);
  const subject = `We've got ${dog || 'your dog'}'s answers`;
  const preheader = booking ? 'Next: choose a time for your video visit.' : 'Next: we email you a link to choose a time.';
  const fee = consult ? `The visit is $${consult}.` : '';
  const nextHtml = booking
    ? p(`Next, choose a time for ${d}'s video visit with a licensed veterinarian.`) + button(esc(booking), 'Choose a time')
    : p(`Our care team will email you within one business day with a link to choose a time for ${d}'s video visit with a licensed veterinarian.`);
  const html = layout({
    subject, preheader, reason: INTAKE_REASON,
    body: [
      h1(`Thanks, ${em(f + '.')} We've got ${d}'s answers.`),
      nextHtml,
      fee ? note(fee) : '',
      h2('Before the visit'),
      ticks([
        'Your vet reads your answers before the visit.',
        'Find a quiet spot with good light, and keep your dog nearby.',
        'Have any medications or supplements on hand.',
        'Your vet decides what is right for your dog. Not every dog is prescribed treatment.',
      ]),
      small(`Your reference: ${r}. Questions? Just reply to this email.`),
    ].join(''),
  });
  const text = [
    `Thanks, ${first || 'there'}. We've got ${dog || 'your dog'}'s answers.`, '',
    booking ? `Next, choose a time for ${dog || 'your dog'}'s video visit: ${booking}` : `Our care team will email you within one business day with a link to choose a time for ${dog || 'your dog'}'s video visit with a licensed veterinarian.`,
    fee ? `\n${fee}` : '', '',
    'Before the visit:',
    '- Your vet reads your answers before the visit.',
    '- Find a quiet spot with good light, and keep your dog nearby.',
    '- Have any medications or supplements on hand.',
    '- Your vet decides what is right for your dog. Not every dog is prescribed treatment.', '',
    `Your reference: ${ref}. Questions? Just reply to this email.`, '', 'The More Days team',
    textFooter({ reason: INTAKE_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Team notice for a new assessment (internal). Contact details and the booking essentials only:
   health answers stay in Netlify Forms. All values raw (escaped here). */
export function intakeTeamNotice({ ref, state, dog, areas, owner, email, phone, offer, booking }) {
  const subject = `New assessment ${ref}: ${dog || 'dog'} in ${state || '?'}`;
  const rows = [['Reference', ref], ['State', state], ['Dog', dog], ['Help with', areas], ['Owner', owner], ['Email', email], ['Phone', phone],
    ['Waitlist member', offer ? 'Yes, joined before launch' : 'No'],
    ['Next step', booking ? 'Owner was sent the booking link' : 'Email the owner a booking link within one business day']];
  const table = `<table role="presentation" cellpadding="0" cellspacing="0">${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-family:Arial,sans-serif;font-size:14px;color:#525A55;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-family:Arial,sans-serif;font-size:14px;color:#242826">${esc(v) || '—'}</td></tr>`).join('')}</table>`;
  const html = layout({ subject, signoff: false, body: h1('New assessment') + table + small('Health answers, consent and any vet records: Netlify → Forms → intake.') });
  const text = [subject, '', ...rows.map(([k, v]) => `${k}: ${v || '—'}`), '', 'Health answers, consent and any vet records: Netlify → Forms → intake.'].join('\n');
  return { subject, preheader: '', html, text };
}

/* ---------- Side-effect reports ---------- */
const SIDE_REASON = `You're getting this because you reported a side effect at joinmoredays.com.`;

export function sideEffectReceived({ first, dog }) {
  const f = esc(first || 'there'), d = esc(dog || 'your dog');
  const subject = `We got your report about ${dog || 'your dog'}`;
  const preheader = 'A veterinarian reviews every report.';
  const html = layout({
    subject, preheader, reason: SIDE_REASON,
    body: [
      h1(`Thank you, ${em(f + '.')}`),
      p(`We received your report about ${d}. A veterinarian reviews every report, and we'll contact you soon.`),
      note(`<b>Don't give the next dose until your vet replies</b>, unless your vet has told you otherwise.`),
      p(`If ${d} has trouble breathing, collapses, has a seizure, or has repeated or bloody vomiting or diarrhea, go to your vet or the nearest emergency animal hospital now. For suspected poisoning, call ASPCA Animal Poison Control at (888) 426-4435 (a fee may apply).`),
      small('You can also report it to the FDA at 1-888-FDA-VETS (1-888-332-8387). Questions? Just reply to this email.'),
    ].join(''),
  });
  const text = [
    `Thank you, ${first || 'there'}.`, '',
    `We received your report about ${dog || 'your dog'}. A veterinarian reviews every report, and we'll contact you soon.`, '',
    `Don't give the next dose until your vet replies, unless your vet has told you otherwise.`, '',
    `If ${dog || 'your dog'} has trouble breathing, collapses, has a seizure, or has repeated or bloody vomiting or diarrhea, go to your vet or the nearest emergency animal hospital now. For suspected poisoning, call ASPCA Animal Poison Control at (888) 426-4435 (a fee may apply).`, '',
    'You can also report it to the FDA at 1-888-FDA-VETS (1-888-332-8387).', '', 'The More Days team',
    textFooter({ reason: SIDE_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Team notice for a side-effect report (internal, urgent). fields: [label, raw value] pairs. */
export function sideEffectTeamNotice({ dog, fields }) {
  const subject = `SIDE EFFECT REPORT: ${dog || 'dog'} (vet review needed)`;
  const rows = fields.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-family:Arial,sans-serif;font-size:14px;color:#525A55;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-family:Arial,sans-serif;font-size:14px;color:#242826">${esc(v) || '—'}</td></tr>`).join('');
  const html = layout({ subject, signoff: false, body: h1('Side-effect report') + note('<b>Steps:</b> log it, triage (emergency signs: tell the owner to go to an emergency hospital now), send to the treating or on-call vet the same day, hold shipments if the vet pauses treatment, tell the pharmacy the lot number within 1 business day.') + `<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>` + small('Full entry: Netlify → Forms → side-effect.') });
  const text = [subject, '', 'Steps: log it, triage, vet review the same day, hold shipments if paused, tell the pharmacy the lot within 1 business day.', '', ...fields.map(([k, v]) => `${k}: ${v || '—'}`), '', 'Full entry: Netlify → Forms → side-effect.'].join('\n');
  return { subject, preheader: '', html, text };
}

/* ---------- the 30 / 60 / 90 day check-in ---------- */
const CARE_REASON = `You're getting this because you have a care plan with More Days.`;

/* The ask. Resend's "Check-in series" automation sends these on a schedule; the copy lives here so
   it stays in one place. url: the tokenized checkin.html link for this owner and this milestone. */
export function checkinPrompt({ first, dog, day, url }) {
  const f = esc(first || 'there'), d = esc(dog || 'your dog'), D = dog || 'your dog';
  const subject = day === 30 ? `${D}'s first thirty days` : `${day} days in. How is ${D} doing?`;
  const preheader = 'Five questions, about ninety seconds.';
  const html = layout({
    subject, preheader, reason: CARE_REASON,
    body: [
      h1(`It's been ${em(day + ' days.')}`),
      p(`Would you take ninety seconds to tell us how ${d} is doing?`),
      p(`Five questions &mdash; the same ones you answered at the start. We ask them the same way every time so we can show you what's actually changed, rather than relying on anyone's memory, including ours.`),
      button(url, `Score ${d}'s month`),
      p(`Your answers go to ${d}'s veterinarian before your next visit.`),
      small(`Anything you'd rather just tell us? Reply to this email. A real person reads these.`),
    ].join(''),
  });
  const text = [
    `It's been ${day} days.`, '',
    `Would you take ninety seconds to tell us how ${D} is doing?`, '',
    `Five questions - the same ones you answered at the start. We ask them the same way every time so we can show you what's actually changed.`, '',
    `Score ${D}'s month: ${url}`, '',
    `Your answers go to ${D}'s veterinarian before your next visit.`, '',
    `Anything you'd rather just tell us? Reply to this email.`, '', 'The More Days team',
    textFooter({ reason: CARE_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* The day-45 nudge: the in-person exam. The single most important email in the sequence -
   a dog examined before day 60 stays on the plan, one that isn't becomes a refund. */
export function examPrep({ first, dog, url }) {
  const f = esc(first || 'there'), d = esc(dog || 'your dog'), D = dog || 'your dog';
  const subject = `One thing to arrange before day 60`;
  const preheader = `The least exciting email we'll send you, and the most important.`;
  const html = layout({
    subject, preheader, reason: CARE_REASON,
    body: [
      h1(`One thing to ${em('arrange.')}`),
      p(`This is the least exciting email we'll send you, and the most important one.`),
      p(`Arizona asks that after sixty days on a prescription started by video, ${d} is seen in person by a veterinarian. Not by us &mdash; by any licensed vet, including the one you already use. Once that's done, ${d} can stay on the plan without the sixty-day limit coming up again.`),
      h2(`We've made it as easy as we can`),
      ticks([
        `<b>If ${d} already has a vet,</b> book a regular appointment in the next two weeks. Tell us which clinic and we'll send them ${d}'s records and everything they need.`,
        `<b>If you don't have one,</b> we work with clinics nearby and can get you an appointment.`,
      ]),
      button(url, 'Tell us which'),
      p(`We'd rather nudge you early than have your refill stop because of a date on a calendar.`),
    ].join(''),
  });
  const text = [
    `One thing to arrange.`, '',
    `This is the least exciting email we'll send you, and the most important one.`, '',
    `Arizona asks that after sixty days on a prescription started by video, ${D} is seen in person by a veterinarian. Not by us - by any licensed vet, including the one you already use. Once that's done, ${D} can stay on the plan without the sixty-day limit coming up again.`, '',
    `If ${D} already has a vet, book a regular appointment in the next two weeks. Tell us which clinic and we'll send them ${D}'s records and everything they need.`,
    `If you don't have one, we work with clinics nearby and can get you an appointment.`, '',
    `Tell us which: ${url}`, '',
    `We'd rather nudge you early than have your refill stop because of a date on a calendar.`, '', 'The More Days team',
    textFooter({ reason: CARE_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Sent back as soon as a check-in lands. */
export function checkinReceived({ first, dog, day, url }) {
  const f = esc(first || 'there'), d = esc(dog || 'your dog'), D = dog || 'your dog';
  const base = !day;
  const subject = base ? `${D}'s starting point is saved` : `Thank you. Here's ${D}'s progress`;
  const preheader = base ? `That's what everything else gets measured against.` : `Your answers, side by side.`;
  const html = layout({
    subject, preheader, reason: CARE_REASON,
    body: [
      h1(`Thank you, ${em(f + '.')}`),
      base
        ? p(`That's ${d}'s starting point saved &mdash; it's what every check-in from here gets measured against. We'll be in touch in a few days to see how the first doses went, and again at thirty days.`)
        : p(`${d}'s veterinarian will see this before your next visit. You can look at the months side by side here:`),
      base ? '' : button(url, `See ${d}'s progress`),
      base ? '' : p(`Some dogs change a lot in a month. Some don't change much, and some get worse for reasons that have nothing to do with the plan. We show you what the answers say, not a version of it that makes us look good.`),
      small(`If something doesn't look right, reply to this email.`),
    ].filter(Boolean).join(''),
  });
  const text = [
    `Thank you, ${first || 'there'}.`, '',
    base
      ? `That's ${D}'s starting point saved - it's what every check-in from here gets measured against. We'll be in touch in a few days to see how the first doses went, and again at thirty days.`
      : `${D}'s veterinarian will see this before your next visit. You can look at the months side by side here:\n\n${url}\n\nSome dogs change a lot in a month. Some don't change much, and some get worse for reasons that have nothing to do with the plan. We show you what the answers say, not a version of it that makes us look good.`,
    '', `If something doesn't look right, reply to this email.`, '', 'The More Days team',
    textFooter({ reason: CARE_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Internal. Flags a drop so a human looks before the automation sends anything cheerful. */
export function checkinTeamNotice({ dog, day, total, prior, fields }) {
  const drop = prior != null && total != null && total < prior;
  const subject = `${drop ? 'CHECK-IN, SCORE DOWN' : 'Check-in'}: ${dog || 'dog'}, day ${day}${total != null ? ` (${total}/20)` : ''}`;
  const rows = fields.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-family:Arial,sans-serif;font-size:14px;color:#525A55;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-family:Arial,sans-serif;font-size:14px;color:#242826">${esc(v) || '—'}</td></tr>`).join('');
  const html = layout({
    subject, signoff: false,
    body: h1('Check-in')
      + (drop ? note(`<b>Score went down</b> (${prior}/20 to ${total}/20). Someone reads this before the next automated email goes out, and the treating vet sees it before the next visit.`) : '')
      + `<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>`
      + small('Full entry: Netlify → Forms → checkin.'),
  });
  const text = [subject, '', drop ? `Score went down (${prior}/20 to ${total}/20). Read before the next automated email goes out.` : '', ...fields.map(([k, v]) => `${k}: ${v || '—'}`), '', 'Full entry: Netlify → Forms → checkin.'].filter(Boolean).join('\n');
  return { subject, preheader: '', html, text };
}

/* ---------- Prescription sent in by an outside veterinarian (clinic channel) ---------- */
const RX_VET_REASON = `You're getting this because you sent a prescription to More Days at joinmoredays.com.`;
const RX_OWNER_REASON = `You're getting this because your veterinarian asked us to arrange your dog's prescription delivery.`;

/* Confirmation to the prescribing veterinarian. A professional audience, so the compounds are named.
   name, pet, clinic, compounds: raw text (escaped here). */
export function rxVet({ name, pet, compounds, relink = '' }) {
  const safe = esc(name), dog = esc(pet), rx = esc(compounds);
  const subject = `We received your prescription for ${pet}`;
  const preheader = `Nothing ships until the owner sets up delivery.`;
  const html = layout({
    subject, preheader, reason: RX_VET_REASON, signoff: true,
    body: [
      h1(`Thank you, ${em('Dr. ' + safe + '.')}`),
      p(`We have your prescription for ${em(dog)}${rx ? `: ${rx}` : ''}. Here's what happens next.`),
      steps([
        `We route it to a pharmacy licensed in your patient's state.`,
        `We email the owner a link to set up delivery and billing. Nothing ships and nobody is charged until they complete it.`,
        `Refills go out monthly. You get the 30, 60 and 90 day owner check-ins.`,
      ]),
      p(`If the pharmacist needs anything, we'll reply to this address rather than contact your client.`),
      note(`Your client can fill this anywhere. If they'd rather use their own pharmacy, tell us and we'll step aside.`),
      p(`We don't pay you for this and we never will &mdash; your examination fee is yours, and this prescription is your clinical decision. Reply to this email with anything at all.`),
      relink ? note(`<strong>Prescribing for another patient?</strong> <a href="${relink}" style="color:inherit">Start a new one with your details already filled in</a>. The link carries only your own details &mdash; never a patient or an owner &mdash; and you confirm each patient afresh.`) : '',
    ].join(''),
  });
  const text = [
    `Thank you, Dr. ${name}.`, '',
    `We have your prescription for ${pet}${compounds ? `: ${compounds}` : ''}. Here's what happens next.`, '',
    `1. We route it to a pharmacy licensed in your patient's state.`,
    `2. We email the owner a link to set up delivery and billing. Nothing ships and nobody is charged until they complete it.`,
    `3. Refills go out monthly. You get the 30, 60 and 90 day owner check-ins.`, '',
    `If the pharmacist needs anything, we'll reply to this address rather than contact your client.`, '',
    `Your client can fill this anywhere. If they'd rather use their own pharmacy, tell us and we'll step aside.`, '',
    `We don't pay you for this and we never will - your examination fee is yours, and this prescription is your clinical decision.`,
    ...(relink ? ['', `Prescribing for another patient? Start one with your details filled in: ${relink}`] : []),
    '', 'The More Days team',
    textFooter({ reason: RX_VET_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Owner invite. Never names a drug, an ingredient or a condition: previews show on lock screens.
   first, pet, vet, clinic: raw text (escaped here). url: the setup link, or '' to promise one. */
export function rxOwnerInvite({ first, pet, vet, clinic, url = '' }) {
  const safe = esc(first) || 'there', dog = esc(pet) || 'your dog';
  const who = esc(vet ? `Dr. ${vet}` : 'Your veterinarian') + (clinic ? ` at ${esc(clinic)}` : '');
  const subject = `${pet ? pet + "'s" : 'Your dog\u2019s'} vet asked us to set up delivery`;
  const preheader = `Nothing is charged until you set it up.`;
  const html = layout({
    subject, preheader, reason: RX_OWNER_REASON, signoff: true,
    body: [
      h1(`Hello ${em(safe + '.')}`),
      p(`${who} asked us to arrange monthly delivery for ${em(dog)}. We handle the pharmacy, the shipping and the billing. Your vet stays in charge of the care.`),
      url ? button('Set up delivery', url) : p(`We'll send you a secure link to set up delivery and billing shortly. Nothing is charged before then.`),
      p(`A licensed pharmacy prepares it for ${dog} specifically and ships it to your door. You can cancel at any time, and you're free to have the prescription filled at any pharmacy you like &mdash; we'd just be the convenient option.`),
      p(`Anything about ${dog}'s health goes to your own vet, who knows ${dog}. Anything about delivery or billing, reply here and a person will answer.`),
    ].join(''),
  });
  const text = [
    `Hello ${first || 'there'}.`, '',
    `${vet ? `Dr. ${vet}` : 'Your veterinarian'}${clinic ? ` at ${clinic}` : ''} asked us to arrange monthly delivery for ${pet || 'your dog'}. We handle the pharmacy, the shipping and the billing. Your vet stays in charge of the care.`, '',
    url ? `Set up delivery: ${url}` : `We'll send you a secure link to set up delivery and billing shortly. Nothing is charged before then.`, '',
    `A licensed pharmacy prepares it for ${pet || 'your dog'} specifically and ships it to your door. You can cancel at any time, and you're free to have the prescription filled at any pharmacy you like.`, '',
    `Anything about your dog's health goes to your own vet. Anything about delivery or billing, reply here.`,
    '', 'The More Days team',
    textFooter({ reason: RX_OWNER_REASON }),
  ].join('\n');
  return { subject, preheader, html, text };
}

/* Team notification for an incoming prescription (internal). All values raw (unescaped). */
export function rxTeamNotice({ pet, vet, state, fields, flag }) {
  const subject = `${flag ? 'CHECK: ' : ''}Rx from Dr. ${vet}: ${pet} (${state})`;
  const rows = fields.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;font-family:Arial,sans-serif;font-size:14px;color:#525A55;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;font-family:Arial,sans-serif;font-size:14px;color:#242826">${esc(v) || '—'}</td></tr>`).join('');
  const html = layout({
    subject, signoff: false,
    body: h1(`Prescription from an outside veterinarian`)
      + (flag ? note(`<strong>${esc(flag)}</strong>`) : '')
      + `<table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>`
      + small('Full entry: Netlify → Forms → vet-referral.'),
  });
  const text = [subject, '', flag ? `** ${flag} **` : '', ...fields.map(([k, v]) => `${k}: ${v || '—'}`), '', 'Full entry: Netlify → Forms → vet-referral.'].filter(Boolean).join('\n');
  return { subject, preheader: '', html, text };
}
