/* Shared More Days email layout: table-based, inline styles, 600px, safe in Gmail, Apple Mail and Outlook.
   Values passed in must already be HTML-safe (use esc() for anything a visitor typed). */

export const SITE = 'https://joinmoredays.com';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SERIF = "'Newsreader',Georgia,'Times New Roman',serif";
const SANS = 'Arial,Helvetica,sans-serif';
export const C = { forest: '#17382F', ivory: '#F4F2E8', sage: '#A5B8A5', sageLight: '#E3E8DA', moss: '#3E5F52', ink: '#242826', mute: '#525A55', line: '#DCD9CB' };

export const h1 = html => `<h1 style="margin:0 0 18px;font-family:${SERIF};font-weight:400;font-size:32px;line-height:1.15;letter-spacing:-.01em;color:${C.forest}" class="h1">${html}</h1>`;
export const em = html => `<em style="font-style:italic;color:${C.moss}">${html}</em>`;
export const p = (html, extra = '') => `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.ink};${extra}">${html}</p>`;
export const small = html => `<p style="margin:0 0 12px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.mute}">${html}</p>`;
export const h2 = html => `<h2 style="margin:28px 0 12px;font-family:${SERIF};font-weight:400;font-size:22px;line-height:1.25;color:${C.forest}">${html}</h2>`;
export const link = (href, text) => `<a href="${href}" style="color:${C.forest};text-decoration:underline">${text}</a>`;

/* Numbered steps in sage cards */
export const steps = items => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px">${items.map(([t, d], i) => `
<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sageLight};border-radius:14px"><tr>
<td width="44" valign="top" style="padding:18px 0 18px 18px"><div style="width:30px;height:30px;line-height:30px;border-radius:15px;background:${C.forest};color:${C.ivory};text-align:center;font-family:${SANS};font-size:14px;font-weight:bold">${i + 1}</div></td>
<td valign="top" style="padding:16px 18px 16px 12px;font-family:${SANS}"><div style="font-family:${SERIF};font-size:19px;line-height:1.3;color:${C.forest}">${t}</div>${d ? `<div style="font-size:14px;line-height:1.5;color:${C.mute};margin-top:4px">${d}</div>` : ''}</td>
</tr></table></td></tr>`).join('')}</table>`;

/* Check-mark list */
export const ticks = items => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 20px">${items.map(t => `
<tr><td width="30" valign="top" style="padding:3px 0 9px"><div style="width:20px;height:20px;line-height:20px;border-radius:10px;background:${C.forest};color:${C.ivory};text-align:center;font-family:${SANS};font-size:12px;font-weight:bold">&#10003;</div></td>
<td valign="top" style="padding:2px 0 9px 6px;font-family:${SANS};font-size:16px;line-height:1.45;color:${C.ink}">${t}</td></tr>`).join('')}</table>`;

/* Bulletproof pill button */
export const button = (href, text) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px"><tr>
<td style="border-radius:999px;background:${C.forest}"><a href="${href}" style="display:inline-block;padding:14px 26px;font-family:${SANS};font-size:15px;font-weight:bold;color:${C.ivory};text-decoration:none;border-radius:999px">${text}</a></td></tr></table>`;

/* Highlighted note box */
export const note = html => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 20px"><tr><td style="background:${C.ivory};border-left:4px solid ${C.sage};border-radius:10px;padding:16px 18px;font-family:${SANS};font-size:15px;line-height:1.55;color:${C.ink}">${html}</td></tr></table>`;

/**
 * Full email document.
 * subject, preheader: plain text. body: HTML. hero: {src, alt} or null.
 * reason: why they get it (HTML). unsubscribe: URL or a template placeholder, or '' to omit.
 * address: postal address (plain text) or ''.
 */
export function layout({ subject, preheader = '', body, hero = null, reason = '', unsubscribe = '', address = '', signoff = true }) {
  const pad = '&#8199;&#65279;&#847;'.repeat(40);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<title>${esc(subject)}</title>
<style>body{margin:0;padding:0;background:${C.ivory}}a{color:${C.forest}}
@media (max-width:620px){.wrap{width:100%!important}.pad{padding-left:24px!important;padding-right:24px!important}.h1{font-size:28px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${C.ivory}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(preheader)}${pad}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ivory}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#FFFFFF;border-radius:18px;overflow:hidden">
<tr><td class="pad" style="background:${C.forest};padding:24px 40px"><a href="${SITE}/" style="text-decoration:none"><img src="${SITE}/email/wordmark-ivory.png" width="136" height="42" alt="more days." style="display:block;border:0;color:${C.ivory};font-family:${SANS};font-size:22px;font-weight:bold"></a></td></tr>
${hero ? `<tr><td style="border-bottom:4px solid ${C.sage}"><img src="${hero.src}" width="600" alt="${esc(hero.alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>` : ''}
<tr><td class="pad" style="padding:36px 40px ${signoff ? '8px' : '32px'}">${body}</td></tr>
${signoff ? `<tr><td class="pad" style="padding:0 40px 34px"><p style="margin:0;font-family:${SERIF};font-style:italic;font-size:18px;line-height:1.4;color:${C.moss}">Because forever isn't long enough.</p><p style="margin:6px 0 0;font-family:${SANS};font-size:15px;color:${C.ink}">The More Days team</p></td></tr>` : ''}
</table>
<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px"><tr><td class="pad" style="padding:22px 40px 8px;text-align:center;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.mute}">
<p style="margin:0 0 10px"><strong>In an emergency,</strong> contact your veterinarian or the nearest emergency animal hospital. More Days does not provide emergency care.</p>
${reason ? `<p style="margin:0 0 10px">${reason}</p>` : ''}
<p style="margin:0 0 10px">${unsubscribe ? `<a href="${unsubscribe}" style="color:${C.mute}">Unsubscribe</a> &middot; ` : ''}<a href="${SITE}/privacy" style="color:${C.mute}">Privacy</a> &middot; <a href="mailto:hello@joinmoredays.com" style="color:${C.mute}">hello@joinmoredays.com</a></p>
${address ? `<p style="margin:0">More Days &middot; ${esc(address)}</p>` : ''}
</td></tr></table>
</td></tr></table>
</body></html>`;
}
