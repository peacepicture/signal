// Signal: "next edition in your inbox" card.
//
// build.py adds this script to every Signal edition and story page. After a
// reader has had the page open and visible for 90 seconds (counted across
// Signal pages in the same tab), a small rounded card rises over the bottom
// corner of the page, set in the page's own type: the next edition's date, an
// email field with a Subscribe button inside it, and a close button. It posts
// to the site's own /api/subscribe, the endpoint the newsletter form on
// markfaizi.dev uses, with Signal ticked. On success the button turns pastel
// green, the card says which day the next edition lands, and it bows out.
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

  // Signal comes out on Mondays and Thursdays: the next one after today.
  const next = (() => {
    const d = new Date();
    do d.setDate(d.getDate() + 1); while (d.getDay() !== 1 && d.getDay() !== 4);
    return {
      day: d.toLocaleDateString('en-GB', {weekday: 'long'}),
      full: d.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'}).replace(',', '')
    };
  })();

  const css = `
.sgs{--sp:#F6F3F0;--sf2:var(--paper,#EDEAE7);--si:var(--ink,#17110F);--ss:var(--ink-soft,#4C423E);--sf:var(--ink-faint,#6B605B);
  --sr:var(--rule,#C9C2BC);--sa:var(--accent,#8E1F2F);--sw:var(--accent-wash,#E3D5D6);
  --g:#CFE8D3;--gi:#1E4A2B;--gb:#B4DABB;
  position:fixed;z-index:30;right:max(22px,env(safe-area-inset-right));bottom:max(22px,env(safe-area-inset-bottom));
  width:min(360px,calc(100vw - 32px));overflow:hidden;color:var(--si);background:var(--sp);
  border:1px solid color-mix(in srgb,var(--sr) 70%,transparent);border-radius:18px;padding:18px 20px 16px;
  box-shadow:0 1px 2px rgba(23,17,15,.05),0 10px 28px -10px rgba(23,17,15,.20),0 28px 56px -28px rgba(23,17,15,.22);
  font:400 15px/1.45 "Newsreader",Georgia,"Times New Roman",serif;-webkit-font-smoothing:antialiased;text-align:left;
  opacity:0;transform:translateY(24px) scale(.97);transform-origin:100% 100%;
  transition:opacity .45s ease,transform .8s cubic-bezier(.16,1,.3,1)}
.sgs.in{opacity:1;transform:none}
.sgs.out{opacity:0;transform:translateY(14px) scale(.96);filter:blur(2px);
  transition:opacity .7s cubic-bezier(.4,0,.2,1),transform .8s cubic-bezier(.4,0,.2,1),filter .7s ease}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sgs{--sp:#1F1B19;--sf2:#141110;--si:var(--ink,#EDE7E3);--ss:var(--ink-soft,#BFB4AE);--sf:var(--ink-faint,#938782);--sr:var(--rule,#3A3331);--sa:var(--accent,#D96076);--sw:var(--accent-wash,#33201F);--g:#2C4A33;--gi:#CFEBD5;--gb:#3D6446;
  box-shadow:0 18px 48px -14px rgba(0,0,0,.75)}}
:root[data-theme="dark"] .sgs{--sp:#1F1B19;--sf2:#141110;--si:var(--ink,#EDE7E3);--ss:var(--ink-soft,#BFB4AE);--sf:var(--ink-faint,#938782);--sr:var(--rule,#3A3331);--sa:var(--accent,#D96076);--sw:var(--accent-wash,#33201F);--g:#2C4A33;--gi:#CFEBD5;--gb:#3D6446;
  box-shadow:0 18px 48px -14px rgba(0,0,0,.75)}
.sgs *{box-sizing:border-box}
.sgs h2{font:400 18px/1.3 "Newsreader",Georgia,serif;letter-spacing:-.003em;margin:1px 2rem 14px 2px;color:var(--si);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sgs h2 em{font-style:italic}
/* after subscribing: everything else folds away and one centred line is left */
.sgs-body{transition:opacity .35s ease}
.sgs.done .sgs-body{opacity:0;pointer-events:none}
.sgs-done{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:0 24px;text-align:center;
  font:400 18px/1.3 "Newsreader",Georgia,serif;color:var(--si);white-space:nowrap;
  opacity:0;transform:translateY(6px);transition:opacity .5s .15s ease,transform .6s .15s cubic-bezier(.16,1,.3,1);pointer-events:none}
.sgs-done em{font-style:italic}
.sgs.done .sgs-done{opacity:1;transform:none}
.sgs.done .sgs-x{opacity:0;pointer-events:none}
.sgs{transition-property:opacity,transform,height,padding}
.sgs form{position:relative;display:flex;align-items:center;margin:0;height:46px;padding:4px 4px 4px 16px;
  background:var(--sf2);border:1px solid color-mix(in srgb,var(--sr) 80%,transparent);border-radius:999px;transition:border-color .25s,box-shadow .25s}
.sgs form:focus-within{border-color:var(--si);box-shadow:0 0 0 4px color-mix(in srgb,var(--sr) 35%,transparent)}
.sgs input[type=email]{flex:1;min-width:0;height:100%;padding:0;border:0;background:transparent;outline:none;
  font:400 16px/1 "Newsreader",Georgia,serif;color:var(--si);-webkit-appearance:none;appearance:none}
.sgs input[type=email]::placeholder{color:var(--sf);font-style:italic}
.sgs-go{position:relative;flex:none;height:36px;min-width:104px;padding:0 16px;border:0;border-radius:999px;cursor:pointer;overflow:hidden;
  background:var(--si);color:var(--sp);font:500 11.5px/1 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.07em;text-transform:uppercase;
  display:inline-grid;place-items:center;-webkit-tap-highlight-color:transparent;
  box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 2px 6px -2px rgba(23,17,15,.35);
  transition:background-color .18s ease-out,color .18s ease-out,transform .18s cubic-bezier(.3,1.5,.6,1),box-shadow .25s}
.sgs-go:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 6px 14px -6px rgba(23,17,15,.45)}
.sgs-go:active{transform:scale(.94);transition-duration:.08s}
.sgs-go:focus-visible{outline:2px solid var(--sa);outline-offset:2px}
.sgs-go > span{grid-area:1/1;display:inline-flex;align-items:center;gap:6px;transition:opacity .25s,transform .35s cubic-bezier(.2,.8,.2,1)}
.sgs-go .ok{opacity:0;transform:translateY(8px)}
.sgs-go .ok svg{width:14px;height:14px}
.sgs-go .ok path{stroke-dasharray:20;stroke-dashoffset:20}
.sgs-go .ar{display:inline-block;transition:transform .25s}
.sgs-go:hover .ar{transform:translateX(2px)}
/* pressed: the button turns pastel green and stays there while it sends */
.sgs-go.press,.sgs.sent .sgs-go{background:var(--g);color:var(--gi);box-shadow:0 0 0 1px var(--gb) inset}
.sgs-go.press::after{content:"";position:absolute;left:var(--x,50%);top:var(--y,50%);width:8px;height:8px;margin:-4px;border-radius:50%;
  background:var(--gb);animation:sgs-ripple .6s ease-out forwards;pointer-events:none}
@keyframes sgs-ripple{from{transform:scale(0);opacity:.9}to{transform:scale(18);opacity:0}}
.sgs-go.busy .go{animation:sgs-wait 1s ease-in-out infinite}
@keyframes sgs-wait{50%{opacity:.55}}
.sgs.sent .sgs-go .go{opacity:0;transform:translateY(-8px)}
.sgs.sent .sgs-go .ok{opacity:1;transform:none}
.sgs.sent .sgs-go .ok path{transition:stroke-dashoffset .45s .15s cubic-bezier(.65,0,.35,1);stroke-dashoffset:0}
.sgs.sent form{border-color:var(--gb)}
.sgs-go.no{animation:sgs-no .4s cubic-bezier(.36,.07,.19,.97)}
@keyframes sgs-no{20%{transform:translateX(-3px)}40%{transform:translateX(3px)}60%{transform:translateX(-2px)}80%{transform:translateX(1px)}}
.sgs .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.sgs-small{margin:10px 2px 0;font:400 10.5px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.02em;color:var(--sf)}
.sgs-small a{color:inherit;text-decoration:none;border-bottom:1px solid var(--sr)}
.sgs-small a:hover{color:var(--sa);border-bottom-color:var(--sa)}
.sgs-status{margin:10px 2px 0;font:400 10.5px/1.5 "IBM Plex Mono",ui-monospace,Menlo,monospace;color:var(--sa)}
.sgs-status:empty{display:none}
.sgs-status:not(:empty) + .sgs-small{display:none}
.sgs-small{max-height:3em;overflow:hidden;transition:opacity .3s ease,max-height .5s cubic-bezier(.4,0,.2,1),margin .5s cubic-bezier(.4,0,.2,1)}
.sgs.sent .sgs-small{opacity:0;max-height:0;margin-top:0}
.sgs-x{position:absolute;top:10px;right:10px;width:30px;height:30px;display:grid;place-items:center;border:0;border-radius:50%;background:none;color:var(--sf);cursor:pointer;
  transition:background-color .2s,color .2s}
.sgs-x:hover{background:color-mix(in srgb,var(--sr) 45%,transparent);color:var(--si)}
.sgs-x:focus-visible{outline:2px solid var(--sa);outline-offset:1px}
.sgs-x svg{width:11px;height:11px;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
.sgs-x:hover svg{transform:rotate(90deg)}
@media (max-width:560px){
  .sgs{left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));width:auto;transform-origin:50% 100%}
}
@media (prefers-reduced-motion:reduce){
  .sgs,.sgs.in,.sgs.out{transform:none!important;filter:none!important;transition:opacity .3s ease}
  .sgs-go,.sgs-go:active,.sgs-go:hover{transform:none}
  .sgs-go.press::after{display:none}
  .sgs-go.no{animation:none}
  .sgs-x:hover svg{transform:none}
}
@media print{.sgs{display:none!important}}`;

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
<button class="sgs-x" type="button" aria-label="Close"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
<div class="sgs-body">
<h2 id="sgs-h">The next edition, <em>in your inbox.</em></h2>
<form action="/api/subscribe" method="post" novalidate>
  <label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
  <input type="hidden" name="signal" value="1">
  <label class="hp" for="sgs-email">Email address</label>
  <input id="sgs-email" name="email" type="email" required placeholder="you@email.com" autocomplete="email" maxlength="254" enterkeyhint="send">
  <button class="sgs-go" type="submit"><span class="go">Subscribe <span class="ar" aria-hidden="true">→</span></span><span class="ok" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Done</span></button>
</form>
<p class="sgs-status" role="status" aria-live="polite"></p>
<p class="sgs-small">Free. Unsubscribe any time. <a href="/privacy/">Privacy</a></p>
</div>
<p class="sgs-done" aria-hidden="true"><span>It’ll be in your inbox on <em>${next.day}.</em></span></p>`;
    document.body.append(card);

    const form = card.querySelector('form');
    const email = form.querySelector('#sgs-email');
    const go = form.querySelector('.sgs-go');
    const status = card.querySelector('.sgs-status');
    const say = (t) => { status.textContent = t; };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.classList.add('in');
    }));

    let closing = false;
    const close = (remember = true) => {
      if (closing) return;
      closing = true;
      if (remember && !preview && !card.classList.contains('sent')) store.set(KEY, {state: 'closed', at: Date.now()});
      card.classList.add('out');
      setTimeout(() => card.remove(), reduced ? 300 : 850);
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    card.querySelector('.sgs-x').addEventListener('click', () => close());

    // The green ripple starts where the finger or pointer pressed.
    go.addEventListener('pointerdown', (e) => {
      const r = go.getBoundingClientRect();
      go.style.setProperty('--x', `${e.clientX - r.left}px`);
      go.style.setProperty('--y', `${e.clientY - r.top}px`);
    });

    const refuse = (text) => {
      go.classList.remove('press', 'busy');
      say(text);
      go.classList.remove('no'); void go.offsetWidth; go.classList.add('no');
      email.focus();
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (card.classList.contains('sent')) return;
      if (!email.value.trim() || !email.checkValidity()) { refuse('Please check your email address.'); return; }
      say('');
      go.classList.remove('press'); void go.offsetWidth;
      go.classList.add('press', 'busy');
      go.disabled = true;
      try {
        const res = await fetch(form.action, {
          method: 'POST', body: new FormData(form),
          headers: {accept: 'application/json'}, credentials: 'same-origin'
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.message || 'failed');
        if (!preview) store.set(KEY, {state: 'subscribed', at: Date.now()});
        go.classList.remove('busy');
        card.classList.add('sent');
        email.readOnly = true;
        // A beat of green, then the card folds down to one centred line.
        setTimeout(() => {
          const from = card.offsetHeight;
          card.style.height = from + 'px';
          card.classList.add('done');
          say('');
          const msg = card.querySelector('.sgs-done');
          msg.removeAttribute('aria-hidden');
          status.textContent = msg.textContent;
          requestAnimationFrame(() => {
            card.style.transition = reduced ? 'none'
              : 'height .6s cubic-bezier(.65,0,.35,1), opacity .45s ease, transform .8s cubic-bezier(.16,1,.3,1)';
            card.style.height = '64px';
          });
        }, reduced ? 300 : 900);
        setTimeout(() => { card.style.transition = ''; close(false); }, 4300);
      } catch (err) {
        go.disabled = false;
        refuse(err.message && err.message !== 'failed' ? err.message : 'That didn’t go through. Please try again in a minute.');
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
