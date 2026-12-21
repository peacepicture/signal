// Signal: "next edition in your inbox" card.
//
// build.py adds this script to every Signal edition and story page. After a
// reader has had the page open and visible for 90 seconds (counted across
// Signal pages in the same tab), a small card rises from the bottom with an
// email box and a close button. It posts to the site's own /api/subscribe,
// the endpoint the newsletter form on markfaizi.dev uses, with Signal ticked.
//
// It stays away for 21 days after it is closed and for good once someone
// subscribes. Add ?subscribe=now to any Signal page to see it straight away
// (nothing is remembered in that case).
(() => {
  'use strict';
  if (window.__signalSubscribe) return;
  window.__signalSubscribe = true;

  const READ_MS = 90 * 1000;
  const SNOOZE_DAYS = 21;
  const KEY = 'signal:subscribe';
  const CLOCK = 'signal:subscribe:read-ms';
  const preview = /[?&]subscribe=now\b/.test(location.search);

  const store = {
    get(k, s = localStorage) { try { return JSON.parse(s.getItem(k)); } catch { return null; } },
    set(k, v, s = localStorage) { try { s.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  if (!preview) {
    const seen = store.get(KEY);
    if (seen && seen.state === 'subscribed') return;
    if (seen && seen.state === 'closed' && Date.now() - seen.at < SNOOZE_DAYS * 864e5) return;
  }

  const css = `
.sgs{--p:#F4F1EE;--p2:#EDEAE7;--i:#17110F;--is:#4C423E;--if:#6B605B;--r:#C9C2BC;--a:#8E1F2F;--aw:#E3D5D6;
  position:fixed;z-index:60;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));
  width:min(400px,calc(100vw - 24px));color:var(--i);background:var(--p);
  border:1px solid var(--r);border-top:3px solid var(--a);border-radius:6px;
  box-shadow:0 1px 2px rgba(23,17,15,.06),0 18px 48px -12px rgba(23,17,15,.28);
  padding:22px 24px 18px;font:400 17px/1.45 "Newsreader",Georgia,"Times New Roman",serif;
  -webkit-font-smoothing:antialiased;opacity:0;transform:translateY(28px) scale(.98);
  transition:opacity .45s ease,transform .7s cubic-bezier(.2,.9,.25,1.12);text-align:left}
.sgs.in{opacity:1;transform:none}
.sgs.out{opacity:0;transform:translateY(18px);transition:opacity .25s ease,transform .3s ease}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sgs{--p:#1D1917;--p2:#141110;--i:#EDE7E3;--is:#BFB4AE;--if:#938782;--r:#3A3331;--a:#D96076;--aw:#33201F;
  box-shadow:0 18px 48px -12px rgba(0,0,0,.6)}}
:root[data-theme="dark"] .sgs{--p:#1D1917;--p2:#141110;--i:#EDE7E3;--is:#BFB4AE;--if:#938782;--r:#3A3331;--a:#D96076;--aw:#33201F;box-shadow:0 18px 48px -12px rgba(0,0,0,.6)}
.sgs *{box-sizing:border-box}
.sgs-top{display:flex;align-items:center;gap:10px;margin:0 36px 14px 0}
.sgs-mark{position:relative;width:30px;height:30px;flex:none}
.sgs-mark svg{display:block;width:100%;height:100%;overflow:visible}
.sgs-mark .arc{fill:none;stroke:var(--a);stroke-width:5.5;stroke-linecap:round;stroke-dasharray:60;stroke-dashoffset:60}
.sgs-mark .dot{fill:var(--a);transform-origin:14px 50px;transform:scale(0)}
.sgs.in .sgs-mark .dot{animation:sgs-dot .4s .35s cubic-bezier(.3,1.6,.5,1) forwards}
.sgs.in .sgs-mark .a1{animation:sgs-draw .45s .6s ease-out forwards}
.sgs.in .sgs-mark .a2{animation:sgs-draw .45s .75s ease-out forwards}
.sgs.in .sgs-mark .a3{animation:sgs-draw .45s .9s ease-out forwards}
.sgs.live .sgs-mark .arc{stroke-dashoffset:0;animation:sgs-beam 3.6s ease-in-out infinite}
.sgs.live .sgs-mark .a2{animation-delay:.18s}
.sgs.live .sgs-mark .a3{animation-delay:.36s}
.sgs.live .sgs-mark .dot{transform:scale(1)}
.sgs.sent .sgs-mark .arc{stroke-dashoffset:0;animation:sgs-send .5s ease-out 3}
.sgs.sent .sgs-mark .dot{transform:scale(1)}
.sgs.sent .sgs-mark .a2{animation-delay:.1s}
.sgs.sent .sgs-mark .a3{animation-delay:.2s}
.sgs-ring{position:absolute;left:-1px;bottom:-1px;width:14px;height:14px;border-radius:50%;border:1.5px solid var(--a);opacity:0;pointer-events:none}
.sgs.live .sgs-ring{animation:sgs-ring 3.6s 1.1s ease-out infinite}
@keyframes sgs-dot{to{transform:scale(1)}}
@keyframes sgs-draw{to{stroke-dashoffset:0}}
@keyframes sgs-beam{0%,62%,100%{opacity:1}74%{opacity:.25}86%{opacity:1}}
@keyframes sgs-send{0%{opacity:.35;stroke-width:5.5}50%{opacity:1;stroke-width:7}100%{opacity:1;stroke-width:5.5}}
@keyframes sgs-ring{0%{opacity:.55;transform:scale(.6)}70%,100%{opacity:0;transform:scale(4.2)}}
.sgs-name{font-family:"TimeBurner","Chakra Petch","Eurostile","Bahnschrift","Trebuchet MS",sans-serif;font-size:19px;letter-spacing:.02em;line-height:1;color:var(--i)}
.sgs-when{font:500 11px/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--if);margin-left:auto;white-space:nowrap}
.sgs-x{position:absolute;top:8px;right:8px;width:40px;height:40px;display:grid;place-items:center;border:0;border-radius:50%;background:none;color:var(--if);cursor:pointer;transition:background .2s,color .2s,transform .3s}
.sgs-x:hover{background:var(--aw);color:var(--a);transform:rotate(90deg)}
.sgs-x:focus-visible{outline:2px solid var(--a);outline-offset:1px}
.sgs-x svg{width:16px;height:16px}
.sgs h2{font:500 clamp(1.35rem,4.6vw,1.6rem)/1.18 "Newsreader",Georgia,serif;letter-spacing:-.01em;margin:0 0 8px;color:var(--i);text-wrap:pretty}
.sgs h2 em{font-style:italic;color:var(--a)}
.sgs p.sgs-blurb{margin:0 0 16px;color:var(--is);font-size:16px}
.sgs form{display:flex;gap:8px;margin:0}
.sgs input[type=email]{flex:1;min-width:0;height:46px;padding:0 14px;font:400 16px/1 "Newsreader",Georgia,serif;color:var(--i);background:var(--p2);border:1px solid var(--r);border-radius:4px;transition:border-color .2s,box-shadow .2s}
.sgs input[type=email]::placeholder{color:var(--if)}
.sgs input[type=email]:focus{outline:none;border-color:var(--a);box-shadow:0 0 0 3px var(--aw)}
.sgs button.sgs-go{flex:none;height:46px;padding:0 16px;border:0;border-radius:4px;background:var(--a);color:#F4F1EE;font:500 13px/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;display:inline-flex;align-items:center;gap:8px;transition:filter .2s,transform .15s}
.sgs button.sgs-go:hover{filter:brightness(1.12)}
.sgs button.sgs-go:active{transform:translateY(1px)}
.sgs button.sgs-go:focus-visible{outline:2px solid var(--i);outline-offset:2px}
.sgs button.sgs-go .ar{transition:transform .25s}
.sgs button.sgs-go:hover .ar{transform:translateX(3px)}
.sgs button.sgs-go[disabled]{opacity:.7;cursor:wait}
.sgs .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sgs-small{display:flex;justify-content:space-between;gap:12px;margin-top:12px;font:400 11px/1.4 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;color:var(--if)}
.sgs-small a{color:inherit;text-decoration:none;border-bottom:1px solid var(--r)}
.sgs-small a:hover{color:var(--a);border-color:var(--a)}
.sgs-status{min-height:0;margin:10px 0 0;font-size:15px;color:var(--is)}
.sgs-status:empty{display:none}
.sgs-status[data-kind=error]{color:var(--a)}
.sgs.sent form,.sgs.sent .sgs-blurb,.sgs.sent .sgs-small{display:none}
.sgs.sent .sgs-status{font-size:16px;color:var(--is)}
@media (max-width:560px){
  .sgs{left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));width:auto;padding:20px 18px 16px}
  .sgs-when{display:none}
}
@media (max-width:360px){.sgs form{flex-direction:column}.sgs button.sgs-go{justify-content:center}}
@media (prefers-reduced-motion:reduce){
  .sgs,.sgs.out{transform:none!important;transition:opacity .2s ease}
  .sgs .sgs-mark .arc{stroke-dashoffset:0;animation:none!important}
  .sgs .sgs-mark .dot{transform:scale(1);animation:none!important}
  .sgs .sgs-ring{display:none}
  .sgs-x:hover{transform:none}
}
@media print{.sgs{display:none!important}}`;

  const mark = `<span class="sgs-mark" aria-hidden="true"><span class="sgs-ring"></span>
<svg viewBox="8 8 48 48"><path class="arc a1" d="M14 34A16 16 0 0 1 30 50"/><path class="arc a2" d="M14 24A26 26 0 0 1 40 50" opacity=".72"/>
<path class="arc a3" d="M14 14A36 36 0 0 1 50 50" opacity=".46"/><circle class="dot" cx="14" cy="50" r="6.5"/></svg></span>`;

  function show() {
    if (document.querySelector('.sgs')) return;
    if (!document.querySelector('link[href*="/assets/fonts/fonts.css"]')) {
      const f = document.createElement('link');
      f.rel = 'stylesheet'; f.href = 'https://markfaizi.dev/assets/fonts/fonts.css';
      document.head.append(f);
    }
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);

    const card = document.createElement('aside');
    card.className = 'sgs';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'sgs-h');
    card.innerHTML = `
<button class="sgs-x" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
<div class="sgs-top">${mark}<span class="sgs-name">SIGNAL</span><span class="sgs-when">Mon &amp; Thu</span></div>
<h2 id="sgs-h">Get the <em>next edition</em> in your inbox.</h2>
<p class="sgs-blurb">What happened in tech, AI and finance, and why the numbers mean what they mean. Twice a week, free.</p>
<form action="/api/subscribe" method="post" novalidate>
  <label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
  <input type="hidden" name="signal" value="1">
  <label style="flex:1;display:flex;min-width:0"><span class="hp">Email address</span>
  <input name="email" type="email" required placeholder="you@email.com" autocomplete="email" maxlength="254" enterkeyhint="send"></label>
  <button class="sgs-go" type="submit">Subscribe <span class="ar" aria-hidden="true">→</span></button>
</form>
<p class="sgs-status" role="status" aria-live="polite"></p>
<div class="sgs-small"><span>Unsubscribe any time.</span><a href="/privacy/">Privacy</a></div>`;
    document.body.append(card);

    const form = card.querySelector('form');
    const email = form.querySelector('input[type=email]');
    const go = form.querySelector('.sgs-go');
    const status = card.querySelector('.sgs-status');
    const say = (t, kind) => { status.textContent = t; status.dataset.kind = kind || ''; };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.classList.add('in');
      setTimeout(() => card.classList.add('live'), reduced ? 0 : 1400);
    }));

    const close = () => {
      if (!preview && !card.classList.contains('sent')) store.set(KEY, {state: 'closed', at: Date.now()});
      card.classList.add('out');
      setTimeout(() => card.remove(), reduced ? 200 : 320);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    card.querySelector('.sgs-x').addEventListener('click', close);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!email.value.trim() || !email.checkValidity()) {
        say('Please check your email address.', 'error');
        email.focus();
        return;
      }
      go.disabled = true;
      say('Sending…');
      try {
        const res = await fetch(form.action, {
          method: 'POST', body: new FormData(form),
          headers: {accept: 'application/json'}, credentials: 'same-origin'
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.message || 'failed');
        if (!preview) store.set(KEY, {state: 'subscribed', at: Date.now()});
        card.querySelector('#sgs-h').innerHTML = 'You’re <em>in</em>.';
        say(String(data.message || '').replace(/^\s*You[’']re in[.!]?\s*/i, '') || 'The next edition will be in your inbox.', 'ok');
        card.classList.remove('live');
        void card.offsetWidth;
        card.classList.add('sent');
        setTimeout(() => { card.classList.add('live'); }, 1700);
        setTimeout(close, 9000);
      } catch (err) {
        say(err.message && err.message !== 'failed' ? err.message : 'That didn’t go through. Please try again in a minute.', 'error');
      } finally {
        go.disabled = false;
      }
    });
  }

  if (preview) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
    else show();
    return;
  }

  // Count only time the page is open and on screen, carried across Signal
  // pages in this tab, so a reader who goes from a story to the edition
  // keeps their minute and a half.
  let read = Number(store.get(CLOCK, sessionStorage)) || 0;
  let last = document.visibilityState === 'visible' ? performance.now() : null;
  const tick = () => {
    const now = performance.now();
    if (last !== null) read += now - last;
    last = document.visibilityState === 'visible' ? now : null;
    store.set(CLOCK, Math.round(read), sessionStorage);
    if (read >= READ_MS) { clearInterval(timer); show(); }
  };
  const timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);
})();
