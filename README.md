# More Days website

The static site for More Days (JoinMoreDays.com): plain HTML, CSS and JavaScript, with no build step.

## Pages

- **Public:** `index.html`, `care.html`, `pricing.html`, `science.html`, `waitlist.html`, `veterinarians.html`, `privacy.html`, `404.html`
- **Landing page:** `mobility.html`, for ads to cold traffic (see below). It has no site menu, only the wordmark and the waitlist button.
- **Private mockups:** `assessment.html`, `account.html`, `clinician.html`, `ops.html` and `brand.html`. On the public site these send visitors to the home page.

## Landing pages and ad tracking

`mobility.html` (joinmoredays.com/mobility) is written for people who have never heard of More Days, using the four-sales ad framework: earn the read, explain why nothing has worked, show why More Days fits, then give a reason to join now. The brief behind it is kept outside this repository.

Every waitlist signup carries a `src` field showing where the person came from, for example `utm_source=meta; utm_campaign=tile-v1; utm_content=hook-a; lp=mobility`:

- `utm_*`: the ad tags on the link they clicked
- `lp`: the landing page they visited
- `via`: the invite code, if a friend's invite link brought them

Tag every ad link with `utm_source`, `utm_campaign` and `utm_content` (one value per hook), then compare signups by hook in Netlify Forms. Visitors from a landing page start with its care area already ticked on the waitlist form.

To add a landing page, copy `mobility.html` and set `data-lp` on its `<body>` to a new name. Add that name to the preselect map in `waitlist.html` if it matches a care area.

## LegitScript seal

When LegitScript issues the certification, open `config.js` and paste the seal ID from LegitScript's email into `MD.LEGITSCRIPT.seal` (the number in `static.legitscript.com/seals/<ID>.png`). The seal then appears in every page footer, linked to LegitScript's verification page for joinmoredays.com. Until then, the site shows no seal and doesn't say "certified".

## How the public lock works

`config.js` turns the lock on everywhere except previews: the claude.ai prototype, `localhost` and files opened directly. While the lock is on:

- every visitor sees prelaunch mode, where every button leads to the waitlist
- sample content and the prototype bar are off
- the private pages redirect to the home page

**To see everything on the live site,** add `?preview=moredays-team` to any page address. That browser remembers it and shows the prototype bar. `?preview=off` turns it off.

The key only keeps casual visitors out. It isn't a password: anyone who reads `config.js` can find it.

## Deploying on Netlify

1. In Netlify, choose **Add new site, then Import an existing project**, and pick this GitHub repository.
2. Leave the build command empty and set the publish directory to `/`.
3. In the site's **Forms** settings, turn on form detection, then deploy again.
4. Add the custom domain `joinmoredays.com` under **Domain management** and follow Netlify's DNS steps.

Waitlist signups and veterinarian applications appear under **Forms** in the Netlify dashboard:

| Form | What it holds |
|---|---|
| `waitlist` | Waitlist signups |
| `waitlist-update` | The optional "hardest part" answer from the waitlist |
| `vet-application` | Veterinarian applications |

To send submissions somewhere else instead, set `MD.FORMS.endpoint` in `config.js`. A Formspree form or a Google Apps Script web app both work.

## Emails (Resend)

Every verified form submission also runs `netlify/functions/submission-created.mjs`, which passes it on to [Resend](https://resend.com). The function does nothing until `RESEND_API_KEY` is set.

- **Waitlist signup:** creates or updates the Resend contact (with dog name, state, interests, invite code and source), adds it to the `Waitlist` segment and, for the states we advertise in (`WAITLIST.states` in `netlify/lib/resend.mjs`), a state segment such as `Waitlist Arizona`. Resend's free plan allows 3 segments, so other states are only in `Waitlist`, with their state saved on the contact, and sends the `waitlist.joined` event. The **Waitlist welcome series** automation in Resend then sends the welcome right away, "How a visit works" 3 days later and "5 signs your dog may be slowing down" 5 days after that. A second signup with the same email updates the contact and doesn't restart the series.
- **"Hardest part" answer:** saved on the contact as `hardest`.
- **Vet application:** a confirmation to the applicant and a notice to `TEAM_EMAIL`.

Email copy and layout live in `netlify/lib/emails.mjs` and `netlify/lib/email-layout.mjs`; images are in `email/`. `scripts/resend-setup.mjs` creates the contact properties, segments, templates and automation in Resend, and re-running it updates the templates. Resend's own link handles unsubscribes for waitlist emails.

| Netlify environment variable | Value |
|---|---|
| `RESEND_API_KEY` | A Resend API key (mark it secret) |
| `EMAIL_FROM` | `More Days <hello@mail.joinmoredays.com>` (on a domain verified in Resend) |
| `EMAIL_REPLY_TO` | Optional. Defaults to `hello@joinmoredays.com` |
| `TEAM_EMAIL` | Where vet applications go (comma-separate several) |

## Search, AI answers and link previews

- **Every public page** has its own title, description, canonical URL, Open Graph and Twitter tags, and a 1200×630 preview image in `og/`. The image shows the page's headline and subheadline, so a shared link shows a branded card.
- **Structured data (JSON-LD):** every public page describes the business (Organization), the site (WebSite) and the page itself (WebPage). The home, pricing and veterinarians pages are marked as FAQPage with their questions and answers. If you edit an FAQ on the page, update its JSON-LD to match.
- **Crawl files:** `sitemap.xml`, `robots.txt`, and `llms.txt`, a plain summary of More Days for AI answer engines.
- **Icons:** `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and `site.webmanifest`. They use the brand's "m." monogram.
- **Absolute URLs:** canonical links and preview images point to `https://joinmoredays.com`. Previews will show images once that domain points at the site, with the bare domain as the primary domain.

## Search indexing

Search indexing is on for the public pages (home, care, pricing, science, waitlist, veterinarians, privacy). They carry no robots tag, and robots.txt allows everything and points to sitemap.xml.

The 404 page keeps `noindex`. The private pages (assessment, account, clinician, ops, brand) keep `noindex, nofollow` and are left out of the sitemap.

After a copy change, update `lastmod` in sitemap.xml. To submit the sitemap, add joinmoredays.com in Google Search Console (verify with a DNS TXT record) and in Bing Webmaster Tools (it can import from Search Console), then submit `https://joinmoredays.com/sitemap.xml`.
