/* More Days: launch configuration and catalog.
   One place decides what is public. In production these values come from server-side
   feature flags (never trusted from the browser); this prototype lets you preview both modes. */
window.MD = window.MD || {};

MD.MODES = {
  prelaunch: {
    label: 'Prelaunch',
    primary: { text: 'Join the Waitlist', href: 'waitlist.html' },
    flags: { waitlist: true, assess: false, checkout: false, rx: false, treat: true, price: true }
  },
  open: {
    label: 'Open',
    primary: { text: 'Get Started', href: 'assessment.html' },
    flags: { waitlist: false, assess: true, checkout: false, rx: false, treat: true, price: true }
  },
  live: {
    label: 'Live',
    primary: { text: 'Get Started', href: 'assessment.html' },
    flags: { waitlist: false, assess: true, checkout: true, rx: true, treat: true, price: true }
  }
};
/* Prelaunch shows the whole site (care plans, peptides, product imagery, launch pricing) but nothing can be bought:
   every conversion CTA goes to the waitlist, and the assessment, checkout and prescriptions stay off.
   Open drops the waitlist and runs the real funnel: the assessment collects the case, then the owner books
   and pays for the consultation on the telehealth partner's own form (BOOKING.url below). We take no payment
   ourselves, so checkout stays off. With BOOKING.url empty the assessment tells the owner the care team will
   send the link, which is the honest fallback until the partner's booking form exists.
   flags: assess = assessment funnel open · checkout = payments · rx = prescription orders
   treat = treatment-specific plans, compounds and product imagery public · price = public pricing */
MD.DEFAULT_MODE = 'open';

/* Public site lock. It is on everywhere except previews: the claude.ai prototype, localhost and files opened
   directly, which keep the full prototype. While it's on, every visitor sees prelaunch (waitlist) mode with sample content off,
   the prototype bar is off, and the private pages below send visitors to the home page.
   To see everything yourself, open any page with ?preview=<PREVIEW_KEY> added to the address. That browser
   remembers it and shows the prototype bar; ?preview=off turns it off. The key keeps casual visitors out;
   it is not a password (anyone who reads this file can find it). */
MD.PUBLIC = !/claude|^localhost$|^127\.0\.0\.1$|^$/i.test(location.hostname);
MD.PREVIEW_KEY = 'moredays-team';
MD.PRIVATE_PAGES = ['account', 'clinician', 'ops', 'brand'];
/* LegitScript certification seal. Leave seal empty until LegitScript issues the certification: showing a seal or
   saying "certified" before then is a false claim, and LegitScript and ad reviewers check it.
   Once issued, paste the seal ID from LegitScript's email (the number in static.legitscript.com/seals/<ID>.png).
   The seal then appears in every page footer, linked to the verification page for this domain. */
MD.LEGITSCRIPT = { seal: '', domain: 'joinmoredays.com' };
/* Meta Pixel (measures which Facebook and Instagram ads lead to waitlist signups).
   It loads only on joinmoredays.com, only on pages whose <body> has data-pixel (home, waitlist, careers),
   never in a team preview browser, and never for visitors who opted out on the privacy page or whose browser
   sends Global Privacy Control. Automatic page scanning (button clicks, page metadata) is off.
   Events: PageView on load, and Lead when a waitlist signup is submitted. No form data is ever sent.
   The Lead is also sent from our server (Conversions API, netlify/functions/meta-lead.mjs) with the same event ID,
   so Meta counts it once. It needs META_CAPI_TOKEN set in Netlify's environment variables; without it, it does nothing.
   Keep it off pages about specific treatments and off the assessment, account, booking and checkout pages. */
MD.PIXEL = { id: '1829583398140230' };
MD.SECONDARY = { text: 'Explore Our Care', href: 'care.html' };
MD.CONSULT = 49;
MD.FOLLOWUP = 49; // follow-up video visit, billed by the vet practice only when the vet needs one. Not part of the monthly plan.
MD.LAUNCH_STATES = ['Arizona', 'Florida'];

/* What each launch state allows, read from its own statute. days = how long a prescription written
   from a video visit alone may run before someone has to examine the dog in person. In every state
   so far that examination must be performed by the veterinarian who then prescribes, so a record
   from the owner's usual vet does not carry over.
   kpvFirst: whether a plan containing KPV needs the in-person visit before anything is prescribed.
   Florida's statute requires it for compounded antibacterials; whether KPV is one is with the
   pharmacy, so it stays null until they answer rather than being guessed either way. */
MD.STATE_RULES = {
  Arizona: { days: 60, note: 'A.R.S. 32-2240.03(B): 30 days, renewable once by video.', kpvFirst: false },
  Florida: { days: 14, note: 'Fla. Stat. 474.2021(4)(e): 14 days, no renewal without an in-person exam.', kpvFirst: null }
};
MD.stateRule = st => MD.STATE_RULES[st] || null;
// Launch day shown on the waitlist page with a countdown (the date is also written out in waitlist.html and netlify/lib/emails.mjs)
MD.LAUNCH_DATE = '2027-01-01';

/* ---- Launch plug-ins: fill these in as partners are ready (step by step in "Launch runbook" in the team docs) ----
   Going live is one change: set MD.DEFAULT_MODE above to 'live'. Every "Join the Waitlist" button becomes
   "Get Started" and the assessment opens. Before launch, the assessment page says it opens at launch.
   BOOKING.url     the telehealth partner's booking link. {ref} and {state} are replaced with the assessment reference
                   and the dog's state. Empty: the confirmation says our care team emails a booking link within one
                   business day. Set the same link as BOOKING_URL in Netlify so the confirmation email matches.
   CHECKOUT.url    the payment processor's hosted page for the visit fee ({ref} is replaced). Empty: no payment button,
                   and the care team sends the payment link with the booking link.
   LEGAL_REVIEWED  true once counsel signs off. Until then the terms, consent, side-effect and launch privacy pages
                   are team-preview only. Turn it on before going live: the assessment links to them. */
MD.BOOKING = { url: '' };
MD.CHECKOUT = { url: '' };
MD.LEGAL_REVIEWED = true;
MD.LEGAL_PAGES = ['terms', 'subscription-terms', 'consent', 'side-effects', 'privacy-launch'];
MD.CONSENT_VERSION = 'Telehealth consent, version of December 31, 2026';

/* Image map. src = desktop file, m = phone crop (both WebP), pos = focal point.
   status: ready (file in /img) · pending (you've made it, file not received) · needed (not created yet).
   Illustrative photography only: never presented as real patients, staff, facilities or outcomes. */
MD.IMAGES = {
  hero:            { src: 'img/hero.webp', m: 'img/hero-m.webp', status: 'ready', label: 'Homepage hero · woman walking her senior golden retriever (approved composite, copy in image, baked-in wordmark removed)' },
  mission:         { src: 'img/closing-embrace-brindle.webp', m: 'img/closing-embrace-brindle-m.webp', pos: '80% 40%', status: 'ready', label: 'Our mission · woman embracing her senior brindle mixed-breed dog (swapped with the final CTA so it doesn\'t echo the hero walk)' },
  closing:         { src: 'img/mission-coast-terrier.webp', m: 'img/mission-coast-terrier-m.webp', pos: '25% 6%', status: 'ready', label: 'Final CTA · woman and terrier on a coastal trail ("More walks. More adventures.")' },
  'area-mobility': { src: 'img/mobility-lab-fetch.webp', m: 'img/mobility-lab-fetch-m.webp', pos: '35% 50%', status: 'ready', label: 'Mobility · man playing fetch with his senior Labrador in a park' },
  'area-recovery': { src: 'img/recovery-beagle-couch.webp', m: 'img/recovery-beagle-couch-m.webp', pos: '75% 50%', status: 'standin', label: 'Recovery · stand-in: woman and beagle resting at home (brief: young woman comforting a French bulldog)' },
  'area-digestive':{ src: 'img/digestive-kitchen-frenchie.webp', m: 'img/digestive-kitchen-frenchie-m.webp', pos: '55% 50%', status: 'ready', label: 'Digestive health · older woman preparing food for her French bulldog in a bright kitchen' },
  'area-healthy-aging': { src: 'img/aging-golden-home.webp', m: 'img/aging-golden-home-m.webp', pos: '70% 50%', status: 'standin', label: 'Healthy aging · stand-in: older man and senior golden at home (brief: retired man with a gray-muzzled German shepherd)' },
  waitlist:        { src: 'img/recovery-beagle-couch.webp', m: 'img/recovery-beagle-couch-m.webp', pos: '80% 50%', status: 'ready', label: 'Waitlist · woman and beagle resting at home' },
  clinical:        { src: 'img/clinical-exam-collie.webp', m: 'img/clinical-exam-collie-m.webp', pos: '60% 40%', status: 'ready', label: 'Clinical approach · veterinarian examining a border collie with its owner in a modern clinic' },
  telehealth:      { src: 'img/telehealth-video-beagle.webp', m: 'img/telehealth-video-beagle-m.webp', pos: '80% 50%', status: 'ready', label: 'How it works · man on a veterinary video consultation with his beagle' },
  science:         { src: 'img/science-lab.webp', m: 'img/science-lab-m.webp', pos: '40% 50%', status: 'ready', label: 'Our science · clean, contemporary laboratory, no people or botanicals' },
  unboxing:        { src: 'img/delivery-unboxing.webp', m: 'img/delivery-unboxing-m.webp', status: 'ready', label: 'Delivery · plain shipping box with three unbranded oral dropper bottles and an instruction card' },
  lineup:          { src: 'img/product-lineup.webp', status: 'ready', label: 'Care-plan preview · unbranded oral dropper bottles: BPC-157, TB-500 and KPV' },
  'core-recovery': { src: 'img/product-core-recovery.webp', status: 'ready', label: 'Recovery Protocol · one unbranded oral dropper bottle, BPC-157' },
  'vet-recruit':      { src: 'img/vet-telehealth-laptop.webp', status: 'ready', label: 'Careers · veterinarian on a video consult at home, golden retriever nearby' },
  'mobility-protocol':{ src: 'img/product-mobility-protocol.webp', status: 'ready', label: 'Mobility Protocol · two unbranded oral dropper bottles, BPC-157 and TB-500' },
  'gut-reset':     { src: 'img/product-gut-reset.webp', status: 'ready', label: 'Digestive Protocol · two unbranded oral dropper bottles, BPC-157 and KPV' },
  comprehensive:   { src: 'img/product-comprehensive.webp', status: 'ready', label: 'Comprehensive Protocol · three unbranded oral dropper bottles' },
  bpc157:          { src: 'img/product-bpc157.webp', status: 'ready', label: 'BPC-157 · unbranded oral dropper bottle' },
  tb500:           { src: 'img/product-tb500.webp', status: 'ready', label: 'TB-500 · unbranded oral dropper bottle' },
  kpv:             { src: 'img/product-kpv.webp', status: 'ready', label: 'KPV · unbranded oral dropper bottle' },
  'vet-1':         { src: 'img/vet-portrait-1.webp', pos: '50% 20%', status: 'ready', label: 'DVM portrait · shown only with the sample vet profiles until a real veterinarian is named' },
  'vet-2':         { src: '', status: 'needed', label: 'Real DVM portrait · 4:5' },
  'vet-3':         { src: '', status: 'needed', label: 'Real DVM portrait · 4:5' },
  'vet-4':         { src: '', status: 'needed', label: 'Real DVM portrait · 4:5' },
  'story-1':       { src: '', status: 'needed', label: 'Real customer photo, with permission · 3:2' },
  'story-2':       { src: '', status: 'needed', label: 'Real customer photo, with permission · 3:2' },
  'story-3':       { src: '', status: 'needed', label: 'Real customer photo, with permission · 3:2' }
};

/* Where form submissions go. Every waitlist signup and veterinarian application is always kept in the visitor's
   own browser, and is also sent as form fields (_kind = 'waitlist', 'waitlist-update' or 'vet-application'):
   - netlify: true  -> on Netlify (a *.netlify.app address or joinmoredays.com), to Netlify Forms. Turn on form
     detection in the Netlify dashboard (Forms) and redeploy once. The hidden form definitions are in
     waitlist.html and veterinarians.html.
   - endpoint: a form-backend URL (Formspree, a Google Apps Script web app, Basin, Getform...). Used instead of
     Netlify Forms when set. */
MD.FORMS = { endpoint: '', netlify: true };

/* Care areas are always public: they describe concerns a vet evaluates, not treatments. */
MD.CARE_AREAS = [
  { id: 'mobility', tag: 'For the love of movement.', name: 'Mobility and joint health', short: 'Mobility', plan: 'mobility-protocol', tint: 't1',
    blurb: 'For dogs who are slowing down: stiffness after rest, shorter walks, a pause at the stairs.',
    concerns: ['Stiffness after rest', 'Slower on stairs or getting into the car', 'Shorter walks, more time lying down', 'Changes in how they sit, stand or jump'] },
  { id: 'recovery', tag: 'Care for every step of the journey.', name: 'Recovery and rehabilitation', short: 'Recovery', plan: 'core-recovery', tint: 't2',
    blurb: 'For dogs recovering from surgery or injury, and getting back to normal activity at the right pace.',
    concerns: ['Recovery after surgery or an injury', 'Soft-tissue strains and sprains', 'Returning to activity safely', 'Comfort and rest during recovery'] },
  { id: 'digestive', tag: 'Thoughtful care for digestive wellness.', name: 'Digestive wellness', short: 'Digestive health', plan: 'gut-reset', tint: 't3',
    blurb: 'For dogs with stomach trouble that keeps coming back.',
    concerns: ['Recurring loose stools or vomiting', 'Changes in appetite or weight', 'A sensitive stomach that flares up', 'Food sensitivities your vet wants to rule out'] },
  { id: 'healthy-aging', tag: 'Make the good years count.', name: 'Healthy aging', short: 'Healthy aging', plan: 'longevity', tint: 't4',
    blurb: 'For older dogs, and the owners who want to stay ahead of the changes.',
    concerns: ['Changes in energy, sleep or interest in play', 'Weight and muscle changes with age', 'Keeping up with senior screening', 'Quality of life as they get older'] }
];

/* Care plans: treatment-specific, shown only when flags.treat is on; prices only when flags.price is on.
   A plan (a "protocol") is a set of SEPARATE single-ingredient prescriptions (one bottle per peptide), never a blend:
   the 2026 HHS peptide policy and LegitScript's review criteria treat blends as outside single-ingredient compounding.
   Ballpark pricing, by dog weight (doses scale with weight, so cost does too). Placeholders until the pharmacy quotes.
   A vet decides whether and what to prescribe.
   Form: oral drops (tinctures) given by mouth or on food. Injectable TB-500 is available on request.
   The pharmacy confirms each formulation. */
/* Screening that ends an assessment before a visit is booked, so no one pays for a
   consultation their dog cannot be treated at, and no veterinarian is paid for a visit
   that could not go anywhere.

   THESE ARE SET BY OUR VETERINARIANS, NOT BY MORE DAYS. The list below is a placeholder
   drafted from the cautions already on our science page; it is not clinical policy and
   must not be described as such to owners or veterinarians until a licensed veterinarian
   has reviewed and signed off on it, at which point set MD.SCREENING.reviewed to true. */
MD.SCREENING = {
  reviewed: false,
  rules: [
    { id: 'cancer',   reason: 'a current or suspected cancer, or a mass a veterinarian is watching' },
    { id: 'pregnant', reason: 'pregnancy or nursing' },
    { id: 'age',      reason: 'being under a year old and still growing', maxAgeYears: 1 }
  ],
  question: 'Is your dog pregnant or nursing?',
  heading: 'We’re not the right care for __DOG__ right now',
  lead: 'Our veterinarians set limits on who this care suits, and __DOG__ falls outside them because of __REASON__. That is a safety standard, not a judgement about how __DOG__ is doing.',
  next: 'The best next step is an in-person visit with a veterinarian who can examine __DOG__ and look at the whole picture.',
  privacy: 'Nothing has been sent and you have not been charged.'
};

MD.PLANS = [
  { id: 'core-recovery', name: 'Recovery Protocol', area: 'recovery', img: 'core-recovery', price: { s: 149, m: 179, l: 219 },
    tagline: 'Our foundational plan for recovery and getting back to normal activity.', compounds: ['bpc157'], extras: [] },
  { id: 'mobility-protocol', name: 'Mobility Protocol', area: 'mobility', img: 'mobility-protocol', price: { s: 239, m: 269, l: 309 },
    tagline: 'Joint, movement and recovery support for dogs who are slowing down.', compounds: ['bpc157', 'tb500'], extras: ['Joint Support soft chews (120)'] },
  { id: 'gut-reset', name: 'Digestive Protocol', area: 'digestive', img: 'gut-reset', price: { s: 219, m: 249, l: 289 },
    tagline: 'Digestive and immune support for sensitive stomachs.', compounds: ['bpc157', 'kpv'], extras: ['Probiotic+ powder'] },
  { id: 'comprehensive', name: 'Comprehensive Protocol', area: 'mobility', img: 'comprehensive', price: { s: 259, m: 289, l: 329 }, confirm: true,
    tagline: 'Our most complete plan, for ongoing orthopedic concerns.', compounds: ['bpc157', 'tb500', 'kpv'], extras: [] }
];
MD.SIZES = [['s', 'Under 30 lb'], ['m', '30 to 60 lb'], ['l', 'Over 60 lb']];
MD.LATER = [
  { name: 'Longevity', note: 'A healthy-aging plan' },
  { name: 'More Days Daily', note: 'Vet-formulated daily supplements' },
  { name: 'Diagnostics', note: 'At-home tests and lab work' }
];

/* The 30 / 60 / 90 day check-in. Owner-reported, five questions scored 0 to 4, asked at
   baseline and again at each milestone, so the progress report compares like with like.
   Our own plain-language scale, written to be fast on a phone. If we ever want data a
   journal or a board will take seriously, license a validated instrument instead
   (Canine Brief Pain Inventory, or LOAD) - both need a commercial licence. */
MD.CHECKIN = {
  days: [0, 30, 60, 90],
  /* The question asked at intake and never changed. The whole company in one line. */
  oneThing: {
    ask: "What's one thing your dog used to do that they've stopped doing?",
    hint: 'In your own words. Greeting you at the door, getting on the couch, the long walk on Sundays.',
    again: 'Have they done it since?',
    options: ['Yes', 'A little', 'Not yet']
  },
  scale: ['0', '1', '2', '3', '4'],
  sets: {
    mobility: {
      label: 'movement',
      q: [
        { id: 'rise', ask: 'Getting up from lying down', low: 'Needs help', high: 'No hesitation' },
        { id: 'stairs', ask: 'Stairs, or jumping into the car', low: "Won't attempt", high: 'Does it easily' },
        { id: 'walk', ask: "How far they'll walk before wanting to stop", low: 'Much shorter than before', high: 'As far as ever' },
        { id: 'stiff', ask: 'Stiffness after rest', low: 'Severe', high: 'None' },
        { id: 'greet', ask: 'Willingness to play, or to greet you at the door', low: 'Not interested', high: 'Like they used to' }
      ]
    },
    digestive: {
      label: 'digestion',
      q: [
        { id: 'stool', ask: 'Stool consistency', low: 'Liquid, or very hard', high: 'Firm and formed' },
        { id: 'regular', ask: 'Days this week with a normal bowel movement', low: 'None, or one', high: 'Six or seven' },
        { id: 'vomit', ask: 'Vomiting or regurgitation this week', low: 'Four times or more', high: 'None' },
        { id: 'appetite', ask: 'Appetite', low: 'Refusing food', high: 'Eats eagerly' },
        { id: 'comfort', ask: 'Visible discomfort, gas or straining', low: 'Every day', high: 'None' }
      ]
    }
  },
  /* Which set each plan uses. Comprehensive asks the movement questions: that's what it's bought for. */
  setFor: { 'core-recovery': 'mobility', 'mobility-protocol': 'mobility', 'gut-reset': 'digestive', comprehensive: 'mobility' }
};

/* Plain-language evidence summaries. Drafts: the medical director must review before publishing. */
MD.COMPOUNDS = {
  bpc157: { name: 'BPC-157', img: 'bpc157',
    what: 'A 15-amino-acid peptide based on a protein found in gastric juice.',
    studied: 'Tendons, ligaments, muscle and the gut',
    evidence: 'Mostly lab and rodent studies',
    dogs: 'Very little published data in dogs',
    unknown: 'Long-term safety, the right dose for dogs, and how results in rodents carry over' },
  tb500: { name: 'TB-500', img: 'tb500',
    what: 'A synthetic fragment of thymosin beta-4, a protein involved in how cells move.',
    studied: 'Wounds and soft tissue',
    evidence: 'Lab and animal studies of thymosin beta-4 and its fragments',
    dogs: 'Very little published data in dogs',
    unknown: 'Long-term safety and dosing in dogs; no approved product exists for any species' },
  kpv: { name: 'KPV', img: 'kpv',
    what: 'A three-amino-acid peptide (lysine, proline, valine) taken from the hormone alpha-MSH.',
    studied: 'Inflammation, especially in the gut',
    evidence: 'Lab and rodent studies',
    dogs: 'No controlled studies in dogs that we know of',
    unknown: 'Whether lab results translate to dogs, and long-term safety' }
};

/* Real vets, owner stories and the pharmacy partner go here once they're verified and agreed.
   The sample versions used by the private prototype pages live in samples.js, which public pages never load.
   A vet shows on the home and science pages as soon as it's listed here, with their written OK:
   { name: 'Dr. First Last, DVM', role: 'Medical Director', years: 12, states: 'Arizona', focus: 'Rehabilitation and senior dogs',
     img: 'vet-1', verified: 'Dec 2026' }   (img: a photo added to the image map; verified: the month you checked the license) */
MD.VETS = [];
MD.STORIES = [];
MD.PHARMACY = null;

MD.STATES = ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'];
MD.INTERESTS = ['Mobility and joint health', 'Recovery and rehabilitation', 'Digestive wellness', 'Healthy aging', 'General preventative care'];
MD.AGES = ['Under 1 year', '1 to 3 years', '4 to 7 years', '8 to 10 years', '11 years or older'];

/* Line pictograms for care areas (no paws, no cartoons). */
MD.ICONS = {
  mobility: '<svg viewBox="0 0 112 72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 62h18V50h16V38h16V26h18V14h16"/><path d="M8 62h96" opacity=".35"/></svg>',
  recovery: '<svg viewBox="0 0 112 72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 62C34 62 40 40 58 38S86 22 94 12"/><circle cx="94" cy="12" r="4" fill="currentColor"/><path d="M8 62h96" opacity=".35"/></svg>',
  digestive: '<svg viewBox="0 0 112 72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 34h68c0 16-14 26-34 26S22 50 22 34Z"/><path d="M16 64h80" opacity=".35"/><circle cx="46" cy="28" r="2.5" fill="currentColor"/><circle cx="56" cy="24" r="2.5" fill="currentColor"/><circle cx="66" cy="28" r="2.5" fill="currentColor"/></svg>',
  'healthy-aging': '<svg viewBox="0 0 112 72" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M56 64V30"/><path d="M56 44c-14 0-22-8-24-20 12 0 22 6 24 20Z"/><path d="M56 36c12 0 20-8 22-20-12 0-20 6-22 20Z"/><path d="M20 64h72" opacity=".35"/></svg>'
};
