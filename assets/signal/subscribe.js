// Signal: "next edition in your inbox" card.
//
// build.py adds this script to every Signal edition and story page. After a
// reader has had the page open and visible for 90 seconds (counted across
// Signal pages in the same tab), a slim bar rises from the bottom of the page,
// the masthead's mirror: the next edition's date, an email line and a close
// button. It posts to the site's own /api/subscribe,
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
.sgs{--sp:var(--paper,#EDEAE7);--si:var(--ink,#17110F);--ss:var(--ink-soft,#4C423E);--sf:var(--ink-faint,#6B605B);
  --sr:var(--rule,#C9C2BC);--sa:var(--accent,#8E1F2F);--sw:var(--accent-wash,#E3D5D6);
  position:fixed;z-index:30;left:0;right:0;bottom:0;color:var(--si);background:var(--sp);
  padding:0 0 max(18px,env(safe-area-inset-bottom));
  font:400 17px/1.45 "Newsreader",Georgia,"Times New Roman",serif;-webkit-font-smoothing:antialiased;text-align:left;
  transform:translateY(105%);transition:transform .75s cubic-bezier(.16,1,.3,1)}
.sgs.in{transform:none}
.sgs.out{transform:translateY(105%);transition:transform .45s cubic-bezier(.7,0,.84,0)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sgs{--sp:var(--paper,#141110);--si:var(--ink,#EDE7E3);--ss:var(--ink-soft,#BFB4AE);--sf:var(--ink-faint,#938782);--sr:var(--rule,#3A3331);--sa:var(--accent,#D96076);--sw:var(--accent-wash,#33201F)}}
:root[data-theme="dark"] .sgs{--sp:var(--paper,#141110);--si:var(--ink,#EDE7E3);--ss:var(--ink-soft,#BFB4AE);--sf:var(--ink-faint,#938782);--sr:var(--rule,#3A3331);--sa:var(--accent,#D96076);--sw:var(--accent-wash,#33201F)}
/* the page melts into the bar, as it does under the masthead */
.sgs::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:3rem;pointer-events:none;
  background:linear-gradient(to top,var(--sp) 0%,var(--sp) 15%,color-mix(in srgb,var(--sp) 70%,transparent) 50%,transparent 100%)}
.sgs *{box-sizing:border-box}
/* the same box as the page's .wrap, so the bar sits on the page's two edges */
.sgs-in{position:relative;max-width:calc(64rem + 32px);margin:0 auto;padding:0 max(16px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px))}
.sgs-rule{height:2px;background:var(--si);transform-origin:0 50%;transform:scaleX(0)}
.sgs.in .sgs-rule{transform:scaleX(1);transition:transform .9s .25s cubic-bezier(.65,0,.35,1)}
.sgs-grid{display:grid;grid-template-columns:1fr minmax(0,26rem);gap:.6rem 3rem;align-items:end;padding-top:1.05rem}
.sgs-when{display:flex;gap:.6rem;align-items:baseline;margin:0 0 .35rem;font:600 13px/1.2 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.04em;text-transform:uppercase;color:var(--sa)}
.sgs-when span{color:var(--sf);font-weight:400}
.sgs h2{font:400 clamp(1.3rem,3.2vw,1.75rem)/1.2 "Newsreader",Georgia,serif;letter-spacing:-.005em;margin:0;color:var(--si);text-wrap:pretty}
.sgs h2 em{font-style:italic}
.sgs form{display:flex;align-items:flex-end;gap:1.1rem;margin:0}
.sgs-field{flex:1;min-width:0;display:block}
.sgs input[type=email]{width:100%;height:44px;padding:0 0 2px;border:0;border-bottom:1px solid var(--sr);border-radius:0;background:transparent;
  font:400 19px/1 "Newsreader",Georgia,serif;color:var(--si);-webkit-appearance:none;appearance:none}
.sgs input[type=email]::placeholder{color:var(--sf);font-style:italic}
.sgs input[type=email]:focus{outline:none;border-bottom-color:var(--si)}
.sgs-line{display:block;height:1px;margin-top:-1px;background:var(--sa);transform-origin:0 50%;transform:scaleX(0);transition:transform .5s cubic-bezier(.65,0,.35,1)}
.sgs input[type=email]:focus + .sgs-line,.sgs.sent .sgs-line{transform:scaleX(1)}
.sgs-go{flex:none;height:44px;padding:0 0 6px;border:0;border-bottom:1px solid var(--sr);border-radius:0;background:none;cursor:pointer;
  font:400 13px/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--si);
  display:inline-flex;align-items:flex-end;gap:.45rem;transition:color .2s,border-color .2s}
.sgs-go:hover{color:var(--sa);border-bottom-color:var(--sa)}
.sgs-go:focus-visible{outline:2px solid var(--sa);outline-offset:3px}
.sgs-go .ar{display:inline-block;transition:transform .25s}
.sgs-go:hover .ar{transform:translateX(3px)}
.sgs-go[disabled]{color:var(--sf);cursor:wait}
.sgs .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sgs-small{grid-column:2;margin:.15rem 0 0;font:400 12.5px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;color:var(--sf)}
.sgs-small a{color:inherit;text-decoration:none;border-bottom:1px solid var(--sr)}
.sgs-small a:hover{color:var(--sa);border-bottom-color:var(--sa)}
.sgs-status{grid-column:2;margin:.15rem 0 0;font:400 12.5px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;color:var(--ss)}
.sgs-status:empty{display:none}
.sgs-status:not(:empty) + .sgs-small{display:none}
.sgs-status[data-kind=error]{color:var(--sa)}
.sgs.sent form,.sgs.sent .sgs-small{display:none}
.sgs.sent .sgs-status{grid-column:1 / -1;font:italic 400 19px/1.4 "Newsreader",Georgia,serif;color:var(--ss);margin:.2rem 0 .1rem}
.sgs-x{position:absolute;top:.55rem;right:4px;width:40px;height:40px;display:grid;place-items:center;border:0;background:none;color:var(--sf);cursor:pointer;transition:color .2s}
.sgs-x:hover{color:var(--si)}
.sgs-x:focus-visible{outline:2px solid var(--sa);outline-offset:-4px}
.sgs-x svg{width:14px;height:14px;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
.sgs-x:hover svg{transform:rotate(90deg)}
/* the date settles like a ticker */
.sgs-tick{display:inline-block;white-space:pre}
@media (max-width:760px){
  .sgs-grid{grid-template-columns:1fr;gap:.85rem}
  .sgs-small,.sgs-status{grid-column:1}
  .sgs-head{padding-right:2rem}
}
@media (max-width:560px){
  .sgs-x{top:.45rem}
  .sgs h2{font-size:1.35rem}
  .sgs-when,.sgs-small,.sgs-status{font-size:12px}
}
@media (prefers-reduced-motion:reduce){
  .sgs,.sgs.in,.sgs.out{transform:none;transition:opacity .25s ease}
  .sgs{opacity:0}.sgs.in{opacity:1}.sgs.out{opacity:0}
  .sgs-rule{transform:none!important;transition:none!important}
  .sgs-line{transition:none}
  .sgs-x:hover svg{transform:none}
}
@media print{.sgs{display:none!important}}`;

  // Signal comes out on Mondays and Thursdays: name the next one.
  const nextEdition = () => {
    const d = new Date();
    do d.setDate(d.getDate() + 1); while (d.getDay() !== 1 && d.getDay() !== 4);
    return d.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})
      .replace(',', '');
  };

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
    const when = nextEdition();
    card.innerHTML = `
<div class="sgs-in">
<div class="sgs-rule"></div>
<button class="sgs-x" type="button" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5l11 11M13.5 2.5l-11 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
<div class="sgs-grid">
  <div class="sgs-head">
    <p class="sgs-when"><span>Next edition</span><b class="sgs-tick" aria-label="${when}">${when}</b></p>
    <h2 id="sgs-h">Have it in your inbox <em>the morning it comes out.</em></h2>
  </div>
  <form action="/api/subscribe" method="post" novalidate>
    <label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
    <input type="hidden" name="signal" value="1">
    <label class="sgs-field"><span class="hp">Email address</span>
      <input name="email" type="email" required placeholder="you@email.com" autocomplete="email" maxlength="254" enterkeyhint="send"><span class="sgs-line"></span></label>
    <button class="sgs-go" type="submit">Subscribe <span class="ar" aria-hidden="true">→</span></button>
  </form>
  <p class="sgs-status" role="status" aria-live="polite"></p>
  <p class="sgs-small">Free. Unsubscribe any time. <a href="/privacy/">Privacy</a></p>
</div>
</div>`;
    document.body.append(card);

    const form = card.querySelector('form');
    const email = form.querySelector('input[type=email]');
    const go = form.querySelector('.sgs-go');
    const status = card.querySelector('.sgs-status');
    const say = (t, kind) => { status.textContent = t; status.dataset.kind = kind || ''; };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The date scrambles through mono characters and settles letter by
    // letter, like a ticker, once the rule has drawn across.
    const tick = card.querySelector('.sgs-tick');
    const settle = (el, text) => {
      if (reduced) { el.textContent = text; return; }
      const glyphs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let n = 0;
      const run = setInterval(() => {
        n += 1;
        el.textContent = [...text].map((c, i) => (c === ' ' || i < n / 2) ? c
          : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
        if (n / 2 >= text.length) { clearInterval(run); el.textContent = text; }
      }, 28);
    };
    tick.textContent = when.replace(/\S/g, '\u00a0');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.classList.add('in');
      setTimeout(() => settle(tick, when), reduced ? 0 : 900);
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
        card.querySelector('#sgs-h').innerHTML = 'You’re on the list. <em>See you ' + when.split(' ')[0] + '.</em>';
        const extra = String(data.message || '').replace(/^\s*You[’']re in[.!]?\s*/i, '');
        say(/confirm|check/i.test(extra) ? extra : '', 'ok');
        card.classList.add('sent');
        setTimeout(close, 7000);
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
