"""Build the five legal pages for joinmoredays.com from the owner-document drafts.

  python3 scripts/legal-pages.py <drafts folder> .            draft mode: hidden, noindex, [brackets] highlighted
  python3 scripts/legal-pages.py <drafts folder> . --public   go-live: fails if any [bracket] is left

Needs the markdown package (pip install markdown). The drafts are the owner documents counsel reviews; they are
not in this repo. Re-run after every counsel edit. Draft mode keeps the pages team-only (see MD.LEGAL_REVIEWED).
"""
import sys, re, html, pathlib, datetime, markdown

SRC, SITE = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
PUBLIC = '--public' in sys.argv
TODAY = datetime.date.today().strftime('%B %d, %Y').replace(' 0', ' ')

PAGES = [  # (page id, file, draft, h1, description)
    ('terms', 'terms.html', '2 Terms of service.md', 'Terms of service',
     'The terms for using More Days, a veterinary telehealth service for dogs.'),
    ('subscription-terms', 'subscription-terms.html', '3 Subscription terms.md', 'Care plan subscription terms',
     'How More Days care plans start, renew, pause and cancel.'),
    ('consent', 'consent.html', '1 Telehealth consent.md', 'Telehealth consent',
     'What a More Days video visit can and can’t do, and what to know before your vet prescribes anything.'),
    ('side-effects', 'side-effects.html', '5 Side effects and how to report them.md', 'Side effects and how to report them',
     'What to watch for, when to get help now, and how to report a side effect to More Days.'),
    ('privacy-launch', 'privacy-launch.html', '4 Privacy policy.md', 'Privacy policy',
     'What More Days collects, how we use it, who we share it with, and your choices.'),
]
LINKS = [  # first mention in body text links to the page (never on its own page)
    ('terms', r'Terms of Service', 'terms.html'),
    ('subscription-terms', r'[Ss]ubscription [Tt]erms', 'subscription-terms.html'),
    ('privacy-launch', r'Privacy Policy', 'privacy.html' if PUBLIC else 'privacy-launch.html'),
    ('side-effects', r'"Side effects and how to report them"', 'side-effects.html'),
    ('consent', r'[Tt]elehealth [Cc]onsent', 'consent.html'),
]

def body_md(page, text):
    lines = text.splitlines()
    out = []
    for ln in lines[1:]:  # drop the draft's own H1
        if re.match(r'^## (Notes for counsel|Appendix)', ln) or (page == 'side-effects' and ln.startswith('## Part 2')):
            break
        if ln.startswith('*Draft for ') or ln.strip() == '---' or ln.startswith('## Part 1'):
            continue
        out.append(ln)
    md = '\n'.join(out).strip() + '\n'
    if page == 'side-effects':
        md = md.replace('\n### ', '\n## ')
        md = md.replace('**How to tell us:** message us from your account or email hello@joinmoredays.com, with "Side effect" in the subject.',
                        '**How to tell us:** use the [report form below](#report), or email hello@joinmoredays.com with "Side effect" in the subject.')
    if page == 'consent':
        md = md.replace('- ☐ ', '- ')
        md = re.sub(r'^Typed full name:.*$', 'When you book, you check each box above and type your full name. We record the date and time.', md, flags=re.M)
    if page == 'privacy-launch':  # we run the Meta Pixel, so Option B applies (counsel to confirm)
        md = re.sub(r'^\[\*\*Option A, no ad pixels:\*\*.*\]\n', '', md, flags=re.M)
        md = md.replace('[**Option B, ad pixels:**\n', '')
        md = md.replace('- **Do Not Track.** Our site doesn\'t respond to Do Not Track signals.]', '- **Do Not Track.** Our site doesn\'t respond to Do Not Track signals.')
        md = md.replace('[If we use advertising pixels or tags: see "Ads and analytics" below.]', 'Advertising pixels: see "Ads and analytics" below.')
        md = md.replace('[We don\'t share it for cross-context behavioral advertising. / See "Ads and analytics."]', 'See "Ads and analytics."')
    # Last updated line
    md = re.sub(r'^Last updated: \[date\]$', 'LASTUPDATED', md, flags=re.M)
    # cross-links, first mention outside headings
    for pid, pat, href in LINKS:
        if pid == page: continue
        done = False
        new = []
        for ln in md.splitlines():
            if not done and not ln.startswith('#'):
                m = re.search(r'(?<![\w/\[])(' + pat + r')(?![\w\]])', ln)
                if m:
                    ln = ln[:m.start()] + '[' + m.group(1) + '](' + href + ')' + ln[m.end():]
                    done = True
            new.append(ln)
        md = '\n'.join(new)
    return md

def render(page, md):
    h = markdown.markdown(md, extensions=['toc', 'tables', 'sane_lists'])
    h = h.replace('<p>LASTUPDATED</p>', f'<p class="upd">Last updated {"[date]" if not PUBLIC else TODAY}</p>')
    h = re.sub(r'(?<![\w.:/"])hello@joinmoredays\.com(?![\w"<])', '<a href="mailto:hello@joinmoredays.com">hello@joinmoredays.com</a>', h)
    # highlight [decisions] (innermost first, then enclosing ones)
    left = re.findall(r'\[[^\[\]<]*', re.sub(r'<[^>]+>', '', h))
    if PUBLIC and left:
        sys.exit(f'{page}: {len(left)} [bracket] decision(s) still open, e.g. {left[0][:80]!r}. Fill them in the draft first.')
    prev = None
    while prev != h:
        prev = h
        h = re.sub(r'(?<!class="tbd">)\[([^\[\]]*)\](?!\()', r'<mark class="tbd">⁅\1⁆</mark>', h)
    h = h.replace('⁅', '[').replace('⁆', ']')
    return h

HIDE = '<script>/* hidden on the public site unless previewing, until counsel signs off: see MD.LEGAL_REVIEWED in config.js */try{if(localStorage.getItem("md-preview")!=="1"&&!/[?&]preview=/.test(location.search))document.documentElement.style.visibility="hidden"}catch(e){}</script>\n'

CHOICES = '''<h2 id="choices">Your privacy choices</h2>
<p id="adsstate" role="status">You can turn off the Meta Pixel on this site for this browser.</p>
<p><button class="btn ghost sm" type="button" id="adsbtn" hidden>Turn off the Meta Pixel</button></p>
<p>We save this choice in your browser, so if you clear your browser's storage or switch browsers or devices, you'll need to choose again. If your browser sends a <b>Global Privacy Control</b> signal, we treat it as an opt-out.</p>
'''
CHOICES_JS = '''<script>
(()=>{const b=document.getElementById('adsbtn'),s=document.getElementById('adsstate');if(!b||!s)return;
 const gpc=navigator.globalPrivacyControl===true;
 const draw=()=>{const off=MD.adsOptedOut();
  s.textContent=gpc?'Your browser sends Global Privacy Control, so the Meta Pixel is off for you on this site.':off?'The Meta Pixel is off for this browser.':'The Meta Pixel is on for this browser. You can turn it off here.';
  b.textContent=off?'Turn the Meta Pixel back on':'Turn off the Meta Pixel';b.hidden=gpc};
 b.addEventListener('click',()=>{MD.setAdsOptOut(!MD.adsOptedOut());draw();MD.toast(MD.adsOptedOut()?'Done. The Meta Pixel is off for this browser.':'The Meta Pixel is back on for this browser.')});
 draw()})();
</script>
'''

REPORT = '''<h2 id="report">Report a side effect</h2>
<div class="urgent"><b>If your dog has any of the signs at the top of this page, don't wait for a reply.</b> Go to your vet or the nearest emergency animal hospital now.</div>
<form class="panel" name="side-effect" id="se" method="POST" data-netlify="true" netlify-honeypot="bot-field" novalidate>
  <input type="hidden" name="form-name" value="side-effect"><input type="hidden" name="ts">
  <p hidden><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
  <div class="row2">
    <div><label for="first">Your first name</label><input id="first" name="first" type="text" autocomplete="given-name" aria-describedby="first-e"><p class="err" id="first-e" hidden></p></div>
    <div><label for="last">Your last name</label><input id="last" name="last" type="text" autocomplete="family-name"></div>
  </div>
  <div class="row2">
    <div><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" inputmode="email" aria-describedby="email-e"><p class="err" id="email-e" hidden></p></div>
    <div><label for="phone">Phone</label><input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" aria-describedby="phone-e"><p class="err" id="phone-e" hidden></p></div>
  </div>
  <div class="row2">
    <div><label for="dog">Your dog's name</label><input id="dog" name="dog" type="text" aria-describedby="dog-e"><p class="err" id="dog-e" hidden></p></div>
    <div><label for="product">What your dog is taking <span class="opt">(as on the label)</span></label><input id="product" name="product" type="text" aria-describedby="product-e"><p class="err" id="product-e" hidden></p></div>
  </div>
  <div class="row2">
    <div><label for="lot">Lot number <span class="opt">(optional, on the label)</span></label><input id="lot" name="lot" type="text" autocomplete="off"></div>
    <div><label for="started">Date you started giving it <span class="opt">(optional)</span></label><input id="started" name="started" type="date"></div>
  </div>
  <div><label for="began">When did you first notice it?</label><input id="began" name="began" type="text" placeholder="For example: this morning, about 2 hours after the dose" aria-describedby="began-e"><p class="err" id="began-e" hidden></p></div>
  <div><label for="happened">What happened?</label><textarea id="happened" name="happened" placeholder="What you noticed, how often, and whether it's getting better or worse" aria-describedby="happened-e"></textarea><p class="err" id="happened-e" hidden></p></div>
  <fieldset aria-describedby="still_giving-e"><legend class="lbl">Are you still giving it?</legend><div class="checks wrap"><label class="check inline"><input type="radio" name="still_giving" value="Yes"><span>Yes</span></label><label class="check inline"><input type="radio" name="still_giving" value="No, I stopped"><span>No, I stopped</span></label></div><p class="err" id="still_giving-e" hidden></p></fieldset>
  <p class="fine">Don't give the next dose until your vet replies, unless your vet has told you otherwise.</p>
  <p class="err" id="sendFail" role="alert" hidden>We couldn't send your report. Check your connection and try again, or email <a href="mailto:hello@joinmoredays.com">hello@joinmoredays.com</a> with "Side effect" in the subject.</p>
  <div><button class="btn arrow" type="submit">Send report</button></div>
</form>
<div class="done" id="done" hidden tabindex="-1" aria-live="polite"></div>
'''
REPORT_JS = '''<script>
{
const {$,esc}=MD,f=$('#se'),done=$('#done');
const test=()=>!MD.LEGAL_REVIEWED; /* until counsel signs off, the team's test reports are never sent */
const show=(id,msg)=>{const e=$('#'+id+'-e');e.textContent=msg||'';e.hidden=!msg;const i=f.querySelector('#'+id);if(i)i.setAttribute('aria-invalid',msg?'true':'false');return !msg};
const val=n=>(f.querySelector(`[name=${n}]:checked`)||{}).value||'';
const checks={
 first:()=>show('first',f.first.value.trim()?'':'Enter your first name.'),
 email:()=>{const v=f.email.value.trim();return show('email',!v?'Enter your email address.':/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)?'':'Enter an email address like name@example.com.')},
 phone:()=>show('phone',f.phone.value.replace(/\\D/g,'').length>=10?'':'Enter a phone number with area code, so a vet can call you.'),
 dog:()=>show('dog',f.dog.value.trim()?'':'Enter your dog\\'s name.'),
 product:()=>show('product',f.product.value.trim()?'':'Enter what your dog is taking, as it appears on the label.'),
 began:()=>show('began',f.began.value.trim()?'':'Tell us roughly when it started.'),
 happened:()=>show('happened',f.happened.value.trim()?'':'Tell us what happened.'),
 still_giving:()=>show('still_giving',val('still_giving')?'':'Choose one.')
};
f.addEventListener('submit',async e=>{
 e.preventDefault();$('#sendFail').hidden=true;
 const bad=Object.keys(checks).filter(k=>!checks[k]());
 if(bad.length){(f.querySelector('#'+bad[0])||f.querySelector(`[name=${bad[0]}]`)).focus();return}
 f.ts.value=new Date().toISOString();
 const btn=f.querySelector('button[type=submit]');btn.disabled=true;
 if(!test()){
  try{const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f)).toString()});if(!r.ok)throw new Error(r.status)}
  catch(err){btn.disabled=false;$('#sendFail').hidden=false;return}
 }
 const dog=esc(f.dog.value.trim());
 done.innerHTML=`<h3>Thank you. We've got your report about ${dog}.</h3><p>A veterinarian reviews every report, and we'll contact you soon at the email and phone you gave us.</p><p><b>Don't give the next dose until your vet replies</b>, unless your vet has told you otherwise. If ${dog} gets worse, or shows any of the signs at the top of this page, go to an emergency animal hospital now.</p>${test()?'<p class="fine">Team test version: this report was not sent.</p>':''}`;
 f.hidden=true;done.hidden=false;done.focus();
});
}
</script>
'''

def page_html(pid, fname, h1, desc, body, extra_js=''):
    canon = 'privacy.html' if (PUBLIC and pid == 'privacy-launch') else fname
    dp = 'privacy' if (PUBLIC and pid == 'privacy-launch') else pid
    head_hide = '' if PUBLIC else HIDE
    robots = '' if PUBLIC else '<meta name="robots" content="noindex, nofollow">\n'
    banner = '' if PUBLIC else '<p class="draftnote"><b>Draft for counsel review. Not in effect.</b> Highlighted items need a decision. Only the team can see this page until <code>MD.LEGAL_REVIEWED</code> is on.</p>\n'
    t = f'{h1} · More Days'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
{head_hide}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(t)}</title>
<meta name="description" content="{html.escape(desc)}">
{robots}<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta name="theme-color" content="#17382F">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap" rel="stylesheet">
<link rel="canonical" href="https://joinmoredays.com/{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="More Days">
<meta property="og:title" content="{html.escape(t)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="https://joinmoredays.com/{canon}">
<meta property="og:image" content="https://joinmoredays.com/og/og-home.jpg">
<link rel="stylesheet" href="site.css">
<style>
.doc{{max-width:760px}}
.doc h1{{font-size:clamp(40px,5vw,64px);line-height:1.02;letter-spacing:-.02em;margin:14px 0 18px}}
.doc h2{{font-size:clamp(24px,2.4vw,30px);margin:44px 0 12px}}
.doc p,.doc li,.doc td,.doc th{{font-size:17px;line-height:1.65}}
.doc ul{{padding-left:1.2em;margin:0 0 1em}}
.doc li{{margin:6px 0}}
.doc .upd{{color:var(--mute);font-size:15px}}
.doc a{{color:inherit}}
.doc .btn{{color:var(--btnink,#F4F2E8)}}
.doc mark.tbd{{background:#F3E3B5;color:#242826;border-radius:4px;padding:0 3px}}
.draftnote{{background:#F3E3B5;color:#242826;border-radius:12px;padding:12px 16px;margin-bottom:32px;font-size:15px!important}}
.urgent{{background:var(--alt);border-left:4px solid var(--err);border-radius:12px;padding:14px 18px;margin:0 0 20px;font-size:17px;line-height:1.55}}
.doc form{{margin-top:8px}}
.doc .done h3{{font-size:clamp(22px,2.2vw,28px);margin:0 0 10px}}
@media (max-width:640px){{.doc .row2{{grid-template-columns:1fr}}}}
</style>
</head>
<body data-page="{dp}">
<header id="hdr"></header>
<main id="main">
<section class="band"><div class="wrap"><article class="doc">
<p class="eyebrow">Policies</p>
<h1>{html.escape(h1)}</h1>
{banner}{body}
</article></div></section>
</main>
<footer id="ftr"></footer>
<script src="config.js"></script>
<script src="site.js"></script>
{extra_js}</body>
</html>
'''

for pid, fname, draft, h1, desc in PAGES:
    md = body_md(pid, (SRC / draft).read_text())
    body = render(pid, md)
    js = ''
    if pid == 'side-effects':
        body += REPORT; js = REPORT_JS
    if pid == 'privacy-launch':
        i = body.find('<h2 id="your-choices-and-rights">')
        assert i > 0, 'privacy: choices anchor not found'
        body = body[:i] + CHOICES + body[i:]; js = CHOICES_JS
    out = page_html(pid, fname, h1, desc, body, js)
    target = 'privacy.html' if (PUBLIC and pid == 'privacy-launch') else fname
    (SITE / target).write_text(out)
    if PUBLIC and pid == 'privacy-launch':
        (SITE / fname).write_text('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Privacy policy · More Days</title><link rel="canonical" href="https://joinmoredays.com/privacy.html"><meta http-equiv="refresh" content="0; url=privacy.html"></head><body><a href="privacy.html">Privacy policy</a></body></html>\n')
    n = len(re.findall('class="tbd"', out))
    print(f'{target}: {len(out)//1024} KB, {n} open decision(s)')
