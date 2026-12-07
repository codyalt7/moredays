# More Days website

The static site for More Days (JoinMoreDays.com): plain HTML, CSS and JavaScript, with no build step.

## Pages

- **Public:** `index.html`, `care.html`, `pricing.html`, `science.html`, `waitlist.html`, `veterinarians.html`, `privacy.html`, `404.html`
- **Private mockups:** `assessment.html`, `account.html`, `clinician.html`, `ops.html` and `brand.html`. On the public site these send visitors to the home page.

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

## Before turning on search indexing

Every page has `<meta name="robots" content="noindex">` until an attorney has reviewed the copy and the privacy policy. After that review, remove the tag from the public pages only.
