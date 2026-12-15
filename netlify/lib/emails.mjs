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
export const LAUNCH_STATES = ['Arizona', 'California'];
export function welcomeCopy({ dog, state }) {
  const inLaunch = LAUNCH_STATES.includes(state);
  if (!state) return { where: `We'll email you the day we open near you.`, next: `You'll hear from us the day we open near you.` };
  return inLaunch
    ? { where: `We open in ${state} on January 1, 2027, and you and ${dog} will be among the first we invite.`, next: `You'll get a link to book ${dog}'s first video visit, at 50% off for waitlist members.` }
    : { where: `We're not in ${state} yet. We're starting in Arizona and California on January 1, 2027, and every signup from ${state} helps us decide where to go next. We'll email you the day we arrive.`, next: `You'll hear from us the day we reach ${state}, and your first video visit will be 50% off.` };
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
