/* More Days shared shell: launch mode, header/footer, CTAs, image slots, sample content. Load after config.js. */
main:{
const D=document,root=D.documentElement;
const $=(s,r=D)=>r.querySelector(s),$$=(s,r=D)=>[...r.querySelectorAll(s)];
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---- public lock (see MD.PUBLIC in config.js) ---- */
const qs=new URLSearchParams(location.search);
if(qs.has('preview')){const ok=qs.get('preview')===MD.PREVIEW_KEY;store.set('md-preview',ok?'1':'0');if(ok)store.set('md-proto2','1')}
const locked=!!MD.PUBLIC&&store.get('md-preview','0')!=='1';MD.locked=locked;
MD.privatePages=[...(MD.PRIVATE_PAGES||[]),...(MD.LEGAL_REVIEWED?[]:MD.LEGAL_PAGES||[])];
if(locked&&MD.privatePages.includes(D.body.dataset.page)){location.replace('index.html');break main}
root.style.visibility='';

/* ---- launch mode ---- */
let mode=locked?MD.DEFAULT_MODE:store.get('md-mode2',MD.DEFAULT_MODE);if(!MD.MODES[mode])mode=MD.DEFAULT_MODE;
const M=MD.MODES[mode];
MD.mode=mode;MD.flags=M.flags;MD.primary=M.primary;MD.samples=!locked&&store.get('md-samples2','0')==='1';
root.classList.add('mode-'+mode);if(MD.samples)root.classList.add('samples');
Object.entries(M.flags).forEach(([k,v])=>v&&root.classList.add('f-'+k));
Object.assign(MD,{$,$$,esc,store});

/* ---- helpers ---- */
MD.priceOf=(p,sz)=>typeof p.price==='number'?p.price:p.price[sz||'s'];
MD.sized=p=>typeof p.price!=='number';
MD.priceRange=p=>MD.sized(p)?`$${p.price.s} to $${p.price.l}`:`$${p.price}`;
MD.plan=id=>MD.PLANS.find(p=>p.id===id);
MD.area=id=>MD.CARE_AREAS.find(a=>a.id===id);
/* Sends a form entry to MD.FORMS.endpoint (if set) as form fields. Fire-and-forget: the visitor never waits on it. */
MD.send=(kind,data)=>{const F=MD.FORMS||{},h=location.hostname;
 const net=!F.endpoint&&F.netlify&&(/\.netlify\.app$/i.test(h)||/(^|\.)joinmoredays\.com$/i.test(h));const url=F.endpoint||(net?'/':'');if(!url)return;
 try{const b=new URLSearchParams();if(net)b.append('form-name',kind);b.append('_kind',kind);b.append('_page',location.pathname.split('/').pop()||'index.html');
 Object.entries(data).forEach(([k,v])=>b.append(k,Array.isArray(v)?v.join(', '):v==null?'':String(v)));
 fetch(url,net?{method:'POST',body:b,keepalive:true}:{method:'POST',body:b,mode:'no-cors',keepalive:true}).catch(()=>{})}catch(e){}};
MD.waitlist={all(){try{return JSON.parse(store.get('md-waitlist','[]'))}catch(e){return[]}},add(e){const a=MD.waitlist.all();a.push(e);store.set('md-waitlist',JSON.stringify(a));MD.send('waitlist',e);MD.track('Lead')}};
/* Where a visitor came from: ad tags (utm_*), an invite link (?ref=) or a landing page (data-lp on <body>).
   The latest is kept in this browser and sent with a waitlist signup as the src field. */
{const o={};['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(k=>{const v=qs.get(k);if(v)o[k]=v.replace(/[;=]/g,' ').slice(0,80)});
 const via=qs.get('ref');if(via&&/^[a-z0-9]{4,12}$/i.test(via))o.via=via;
 if(D.body.dataset.lp)o.lp=D.body.dataset.lp;
 const n=Object.keys(o).length,cur=store.get('md-src','');
 if(n&&!(n===1&&o.lp&&(cur+';').includes('lp='+o.lp+';')))store.set('md-src',Object.entries(o).map(([k,v])=>k+'='+v).join('; '))}
MD.src=()=>store.get('md-src','');
/* ---- ads measurement: Meta Pixel + Conversions API (rules in config.js, choices on privacy.html#choices) ---- */
MD.adsOptedOut=()=>store.get('md-ads-optout','0')==='1'||navigator.globalPrivacyControl===true;
MD.setAdsOptOut=on=>{store.set('md-ads-optout',on?'1':'0');if(on){store.set('md-fbc','');['','.'+location.hostname.replace(/^www\./,''),location.hostname].forEach(d=>['_fbp','_fbc'].forEach(n=>{D.cookie=n+'=; Max-Age=0; path=/'+(d?'; domain='+d:'')}))}};
MD.adsOn=()=>!!String((MD.PIXEL||{}).id||'').replace(/\D/g,'')&&locked&&/(^|\.)joinmoredays\.com$/i.test(location.hostname)&&D.body.hasAttribute('data-pixel')&&!MD.adsOptedOut();
const cookie=n=>{const m=D.cookie.match('(?:^|; )'+n+'=([^;]*)');return m?decodeURIComponent(m[1]):''};
if(MD.adsOn()){const id=String(MD.PIXEL.id).replace(/\D/g,'');
 /* Keep the ad-click ID so a later signup still matches the ad, even if the pixel script is blocked */
 {const c=qs.get('fbclid');if(c&&/^[\w-]{8,500}$/.test(c))store.set('md-fbc','fb.1.'+Date.now()+'.'+c)}
 !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,D,'script','https://connect.facebook.net/en_US/fbevents.js');
 fbq('set','autoConfig',false,id);fbq('init',id);fbq('track','PageView')}
/* Sends an event from the browser; a Lead also goes from our server (netlify/functions/meta-lead.mjs) with the
   same event ID, so Meta counts it once. Neither copy carries anything typed into a form. */
MD.track=ev=>{if(!MD.adsOn())return;const eid=ev+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 try{if(window.fbq)window.fbq('track',ev,{},{eventID:eid})}catch(e){}
 if(ev==='Lead')try{fetch('/.netlify/functions/meta-lead',{method:'POST',headers:{'content-type':'application/json'},keepalive:true,
  body:JSON.stringify({event_id:eid,event_source_url:location.href,fbp:cookie('_fbp'),fbc:cookie('_fbc')||store.get('md-fbc','')})}).catch(()=>{})}catch(e){}};
MD.vetApps={all(){try{return JSON.parse(store.get('md-vet-apps','[]'))}catch(e){return[]}},add(e){const a=MD.vetApps.all();a.push(e);store.set('md-vet-apps',JSON.stringify(a));MD.send('vet-application',e)}};
MD.slot=(key,cls='')=>`<div class="slot ${cls}" data-img="${key}"></div>`;
const toastEl=D.createElement('div');toastEl.className='toast';toastEl.setAttribute('role','status');toastEl.setAttribute('aria-live','polite');
let tt;MD.toast=m=>{toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),3400)};

/* ---- prototype bar ---- */
const page=D.body.dataset.page||'';
const PAGES=[['Public',[['home','index.html','Home'],['care','care.html','Care'],['pricing','pricing.html','Pricing'],['science','science.html','Science and standards'],['waitlist','waitlist.html','Waitlist'],['vets','veterinarians.html','For veterinarians'],['privacy','privacy.html','Privacy'],['mobility','mobility.html','Mobility landing page'],['careers','careers.html','Careers (vet recruiting)'],['assessment','assessment.html','Assessment']]],['Private',[['account','account.html','Owner account'],['clinician','clinician.html','Veterinarian portal'],['ops','ops.html','Operations console']]],['Design',[['brand','brand.html','Brand']]]];
/* Hidden for sharing. Show it with ?proto=1 on any page (remembered; ?proto=0 hides it) or Alt+Shift+P.
   While the public lock is on, it only appears after ?preview=<key>. */
if(qs.has('proto'))store.set('md-proto2',qs.get('proto')==='0'?'0':'1');
if(!locked)D.addEventListener('keydown',e=>{if(e.altKey&&e.shiftKey&&e.code==='KeyP'&&!e.target.closest('input,select,textarea')){store.set('md-proto2',store.get('md-proto2','0')==='1'?'0':'1');location.reload()}});
if(!locked&&store.get('md-proto2','0')==='1'){
const proto=D.createElement('div');proto.className='proto';proto.setAttribute('role','region');proto.setAttribute('aria-label','Prototype controls');
proto.innerHTML=`<b>Prototype</b>
<span class="ctl">Launch mode <span class="seg2">${Object.entries(MD.MODES).map(([k,v])=>`<button type="button" data-mode="${k}" aria-pressed="${k===mode}">${v.label}</button>`).join('')}</span></span>
<span class="ctl">Sample content <span class="seg2"><button type="button" data-smp="1" aria-pressed="${MD.samples}">Shown</button><button type="button" data-smp="0" aria-pressed="${!MD.samples}">Hidden</button></span></span>
<details><summary>All pages</summary><nav aria-label="All prototype pages">${PAGES.map(([g,l])=>`<small>${g}</small>`+l.map(([id,h,t])=>`<a href="${h}"${id===page?' aria-current="page"':''}>${t}</a>`).join('')).join('')}</nav></details>`;
D.body.prepend(proto);
proto.addEventListener('click',e=>{const m=e.target.closest('[data-mode]'),s=e.target.closest('[data-smp]');
 if(m&&m.dataset.mode!==mode){store.set('md-mode2',m.dataset.mode);location.reload()}
 if(s&&(s.dataset.smp==='1')!==MD.samples){store.set('md-samples2',s.dataset.smp);location.reload()}});
}
const skip=D.createElement('a');skip.className='skip';skip.href='#main';skip.textContent='Skip to content';D.body.prepend(skip);

/* ---- header ---- */
const NAV=[['how','index.html#how','How it works'],['care','care.html','Care'],['science','science.html','Science'],['pricing','pricing.html','Pricing']];
const hdr=$('#hdr'),lp=D.body.hasAttribute('data-lp');
/* landing pages: wordmark and one call to action, no navigation */
if(hdr&&lp){hdr.className='top';hdr.innerHTML=`<div class="bar"><a class="logo" href="index.html" aria-label="More Days, home">more<i></i>days.</a><a class="btn" data-cta="primary" href="#" style="margin-left:auto"></a></div>`}
else if(hdr){hdr.className='top';hdr.innerHTML=`<div class="bar">
<a class="logo" href="index.html" aria-label="More Days, home">more<i></i>days.</a>
<nav class="nav" id="nav" aria-label="Main">${NAV.map(([id,h,t])=>`<a href="${h}"${id===page?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
<a class="signin forvets" href="veterinarians.html">For veterinarians</a>
<a class="signin" href="account.html" data-req="checkout">Sign in</a>
<a class="btn" data-cta="primary" href="#"></a>
<button class="menu" id="menuBtn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true"><path d="M1 2h16M1 7h16M1 12h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>`;
 const menu=$('#menuBtn'),nav=$('#nav'),close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')};
 menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open')));
 nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
 D.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){close();menu.focus()}});
}

/* ---- footer ---- */
const ftr=$('#ftr');
/* The real LegitScript seal once MD.LEGITSCRIPT.seal is set; until then only a placeholder, and only with samples on */
function sealHtml(){const L=MD.LEGITSCRIPT||{},id=String(L.seal||'').replace(/\D/g,''),dom=esc(L.domain||'joinmoredays.com');
 return id?`<a class="lsseal" href="https://www.legitscript.com/websites/?checker_keywords=${dom}" target="_blank" rel="noopener" title="Verify LegitScript Approval for www.${dom}"><img src="https://static.legitscript.com/seals/${id}.png" alt="Verify LegitScript Approval for www.${dom}" width="73" height="79"></a>`
 :'<div class="slot deep seal" data-req="samples"><span>LegitScript seal</span></div>'}
if(ftr){ftr.className='foot';ftr.setAttribute('data-hide-dock','');ftr.innerHTML=`<div class="fgrid">
<div><a class="logo" href="index.html" aria-label="More Days, home">more<i></i>days.</a><p class="tagline">Because forever isn't long enough.</p>${sealHtml()}</div>
<div><p class="fh">Care</p><ul>${MD.CARE_AREAS.map(a=>`<li><a href="care.html#${a.id}">${a.short}</a></li>`).join('')}<li><a href="pricing.html">Pricing</a></li></ul></div>
<div><p class="fh">More Days</p><ul><li><a href="index.html#how">How it works</a></li><li><a href="science.html">Science and standards</a></li><li><a href="science.html#vets">Our veterinarians</a></li><li><a href="index.html#faq">FAQ</a></li><li><a href="veterinarians.html">For veterinarians</a></li></ul></div>
<div><p class="fh">Policies</p><ul><li><a href="privacy.html">Privacy</a></li><li><a href="privacy.html#choices">Your Privacy Choices</a></li>${locked&&!MD.LEGAL_REVIEWED?'':'<li><a href="terms.html">Terms</a></li><li><a href="subscription-terms.html">Care plan terms</a></li><li><a href="consent.html">Telehealth consent</a></li><li><a href="side-effects.html">Side effects</a></li>'}</ul></div>
<div><p class="fh">Contact</p><p><a href="mailto:hello@joinmoredays.com">hello@joinmoredays.com</a></p><p class="fh" style="margin-top:18px">Availability</p><p data-req="pre">Launching first in ${MD.LAUNCH_STATES.join(' and ')}, with more states soon</p><p data-req="live">Now in ${MD.LAUNCH_STATES.join(' and ')}</p></div></div>
<div class="fsos" role="note"><strong>In an emergency,</strong> contact your veterinarian or the nearest emergency animal hospital. More Days does not provide emergency care.</div>
<div class="legal"><p>© <span class="yr">2026</span> More Days · JoinMoreDays.com</p><p>Veterinary services are provided by independently licensed veterinarians. Medications are compounded and dispensed by a licensed partner pharmacy, named here with its license numbers before launch.</p><p>Photography is illustrative. People and dogs shown are not patients, veterinarians or treatment results.</p></div>`;}

/* ---- sticky mobile CTA ---- */
if(D.body.hasAttribute('data-dock')){const dock=D.createElement('div');dock.className='dock';dock.innerHTML='<a class="btn" data-cta="primary" href="#"></a>';D.body.append(dock);
 const seen=new Set(),io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?seen.add(e.target):seen.delete(e.target);dock.classList.toggle('show',seen.size===0)});
 requestAnimationFrame(()=>$$('[data-hide-dock]').forEach(el=>io.observe(el)));}
D.body.append(toastEl);

/* ---- CTAs follow launch mode ---- */
MD.bindCtas=(r=D)=>{$$('[data-cta=primary]',r).forEach(a=>{a.href=MD.primary.href;a.textContent=MD.primary.text;a.classList.add('arrow')});$$('[data-cta=secondary]',r).forEach(a=>{a.href=MD.SECONDARY.href;a.textContent=MD.SECONDARY.text})};

/* ---- image slots ---- */
MD.fillSlots=(r=D)=>$$('[data-img]',r).forEach(el=>{const im=MD.IMAGES[el.dataset.img];if(!im||el.dataset.filled)return;if(!im.src&&el.hasAttribute('data-optional')){el.remove();return}el.dataset.filled='1';
 if(im.src){el.classList.add('has-img');const crop=el.dataset.crop==='m'&&im.m,pos=im.pos?` style="object-position:${im.pos}"`:'',alt=esc(el.dataset.alt||'');
  el.insertAdjacentHTML('afterbegin',crop?`<img src="${im.m}" alt="${alt}" loading="lazy" decoding="async"${pos}>`
   :`<picture>${im.m?`<source media="(max-width:760px)" srcset="${im.m}">`:''}<img src="${im.src}" alt="${alt}" loading="${el.dataset.eager?'eager':'lazy'}" decoding="async"${pos}></picture>`)}
 else el.insertAdjacentHTML('beforeend',`<span><b>${im.status==='pending'?'File needed':'Image to create'}</b> · ${esc(im.label)}</span>`)});

/* ---- sample people (only with sample content shown) ---- */
const check='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M5 8.2l2 2 4-4.4"/></svg>';
MD.renderVets=el=>{const smp=!!MD.SAMPLE_DATA,e=MD.esc;/* real vets from config.js show on any page; the fictional ones in samples.js only with the team's samples switch */
 el.innerHTML=MD.VETS.length&&(!smp||MD.samples)?`<div class="vets">${MD.VETS.map(v=>`<article class="vet">${MD.slot(v.img,'deep')}<h3>${e(v.name)}${smp?'<span class="smp">Sample</span>':''}</h3><p class="role">${e(v.role)}</p><ul class="vf"><li>${e(v.years)} years in practice</li><li>Licensed in ${e(v.states)}</li><li>Focus: ${e(v.focus)}</li></ul><p class="ver">${check}License verified ${e(v.verified||'Nov 2026')}</p></article>`).join('')}</div>`
 :`<div class="empty"><strong>Our veterinarians</strong><p>Each veterinarian's profile appears here once their license and credentials are verified. We don't publish placeholder names, photos or credentials.</p></div>`;MD.fillSlots(el)};
MD.renderStories=el=>{el.innerHTML=MD.samples&&MD.STORIES.length?`<div class="stories">${MD.STORIES.map(s=>`<figure class="story">${MD.slot(s.img)}<blockquote>"${s.quote}"</blockquote><figcaption><b>${s.who}</b> and ${s.dog} · ${s.area}<span class="smp">Sample</span></figcaption></figure>`).join('')}</div>`:'';MD.fillSlots(el)};
$$('[data-vets]').forEach(MD.renderVets);$$('[data-stories]').forEach(MD.renderStories);

/* ---- care-plan cards (shared by home, care, pricing) ---- */
MD.planCard=(p,full)=>`<article class="plan" id="plan-${p.id}">${MD.slot(p.img,'ivory')}<div class="pb"><h3>${p.name}${p.confirm?'<span class="smp">Contents to confirm</span>':''}</h3><p class="tag">${p.tagline}</p>
<div class="rx"><b>What your vet may prescribe</b><span>${p.compounds.map(c=>MD.COMPOUNDS[c].name).join(' · ')}${p.extras.length?' + '+p.extras.join(', '):''}</span><small class="fine">${p.compounds.length>1?'Oral drops, given by mouth or on food. Each peptide is its own prescription, compounded and dispensed separately. Never blended.':'Oral drops, given by mouth or on food. A single-ingredient prescription, compounded for your dog.'}</small></div>
${full&&MD.sized(p)?`<fieldset class="sizes" data-req="price"><legend class="lbl">Your dog's weight</legend><div class="seg">${MD.SIZES.map(([k,l])=>`<label><input type="radio" name="sz-${p.id}" value="${k}"${k==='m'?' checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>`:''}
<p class="price" data-req="price"><span class="from">${MD.sized(p)&&!full?'From':'Per month'}</span><span data-pp="${p.id}">$${MD.priceOf(p,full?'m':'s')}</span><small>/mo</small></p>
<p class="fine" data-unless="price">Pricing is published at launch.</p><p class="fine" data-req="pre">Available at launch, if your vet prescribes it. Join the waitlist for early access.</p>
<a class="btn" data-cta="primary" href="#"></a></div></article>`;
MD.renderPlans=(el,full)=>{el.innerHTML=MD.PLANS.map(p=>MD.planCard(p,full)).join('');MD.bindCtas(el);MD.fillSlots(el)};
D.addEventListener('change',e=>{const r=e.target;if(r.name&&r.name.startsWith('sz-')){const p=MD.plan(r.name.slice(3));$$(`[data-pp="${p.id}"]`).forEach(n=>n.textContent='$'+MD.priceOf(p,r.value))}});

/* ---- later-build links, year ---- */
D.addEventListener('click',e=>{const a=e.target.closest('[data-soon]');if(a){e.preventDefault();MD.toast(a.dataset.soon)}});
$$('.yr').forEach(y=>y.textContent=new Date().getFullYear());
MD.bindCtas();MD.fillSlots();
}
