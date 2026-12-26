// ----- The welcome and the guided tour: shown once to somebody new, and again from Settings -----
// The page is dimmed except for what a step is about. A card says what it is for, and stays in one place so Next can be tapped again and again.
const TOUR_KEY = 'fishgrow.tour';
const TOUR = [
  {tab: 'tanks', spot: '.lktitle', title: 'My tanks', text: () => `This is your tank! The words up top tell you how long your fish will still fit.${ownTanks().length || ownFish().length ? '' : ' These fish are just an example until you add yours.'}`},
  {tab: 'tanks', demo: 'tm_sl', spot: '.tmsl', title: 'Watch them grow', text: () => 'Drag this to jump ahead in time! When your tank gets too small, you\'ll see how big the next one should be.'},
  {tab: 'tanks', deep: true, spot: '#homeMain .hjob', title: 'What to do next', text: () => 'Feeding time, water changes, a bigger tank: it\'s all here, the most urgent on top. All done? Just tap the button.'},
  {tab: 'buy', spot: '#pickName', title: 'Before you buy', text: () => `Spotted a cute fish at the shop? ${matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap'} here to pick it.`},
  {tab: 'buy', demo: 'br_sl', spot: '.tmsl', title: 'See it all grown up', text: () => 'Drag this and watch it grow! You\'ll see how big it really gets, and the tank it will need.'},
  {tab: 'buy', spot: '#buySize', title: 'Got a tank already?', text: () => `${matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap'} here and pick it, or type its size. We'll tell you how long your new fish will fit in it.`},
  {tab: 'fish', spot: '.chip.add', title: 'My fish', text: () => 'Tap + to add your fish. We\'ll tell you how big it is now, and when it needs a bigger tank.'},
  {tab: 'fish', sub: 'growth', demo: 'grow', spot: '.subtabs .on', title: 'Growth', text: () => 'Watch your fish get bigger over time. If it pops out of the water, it\'s too big for its tank!'},
  {tab: 'breed', demo: 'days', spot: '.lkmon', title: 'Breeding', text: () => 'Got a pregnant fish? See when her babies are coming, and when they\'re big enough to join the big tank. Tap the babies to see them up close.'},
  {tab: 'tanks', at: () => phoneMQ.matches ? $('logBtn') : $('plusBtn'), title: 'Log', text: () => 'Fed your fish? Changed the water? Save it here. Measure your fish now and then too, so our guesses get better.'},
  {tab: 'tanks', at: () => [...document.querySelectorAll('.setbtn, [onclick*="setOpen"]')].find(tourVis), title: 'Settings', text: () => 'Dark or light, cm or inches, litres or gallons: you pick! You can watch this tour again here too.'}];
const tourVis = e => e && e.getClientRects().length > 0;
let tour = null;   // while it is open: {el, n, from, y, pend, now, raf, last}

function tourFirst() {   // only for somebody who has not seen it and has nothing saved yet
  let seen = true; try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}   // a browser that saves nothing would show it every time, so there it stays away
  if (seen) return;
  if (ownFish().length || ownTanks().length || BDB.females.some(f => !isSample(f))) { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }   // already uses the app, so not later either
  else if (!infoOpen) tourOpen();
}
function tourOpen() {
  if (tour) return;
  const el = document.createElement('div'); el.className = 'tour'; el.id = 'tour';
  el.innerHTML = `<svg class="tourdim" aria-hidden="true"><mask id="tourmask"><rect width="100%" height="100%" fill="#fff"/><rect class="h"/><rect class="h"/><rect class="h"/></mask><rect class="d" width="100%" height="100%" mask="url(#tourmask)"/></svg><i class="tourring" aria-hidden="true"></i>${tourHand()}<div class="tourbox" role="dialog" aria-modal="true" aria-labelledby="tourH" aria-describedby="tourP"></div>`;
  tour = {el, n: -1, from: curTab, y: scrollY, pend: false, now: null, raf: 0, last: document.activeElement, sub: fishTab, grab: null}; tmReset();
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; popOpened(() => tourShut());
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (b) { tourGo(b.dataset.go); return; }
    if (tour.n < 0 || !tour.hot || e.target.closest('.tourbox') || tourSlider()) return;
    if (tour.hot.some(r => r && e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h)) tourGo('next');   // tapping the thing itself also goes on
  });
  el.addEventListener('pointerdown', e => { tour.grab = null; const sl = tourSlider(); if (!sl || e.target.closest('.tourbox')) return;   // a step with a slider: it can really be used
    const r = sl.closest('.tmsl').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    tourRest(); tour.grab = sl; const b = [...sl.closest('.tmsl').querySelectorAll('button')].find(b => { const q = b.getBoundingClientRect(); return e.clientX >= q.left && e.clientX <= q.right; }); if (b) b.click(); else { el.setPointerCapture(e.pointerId); tourDrag(e, true); } });
  el.addEventListener('pointermove', e => tourDrag(e));
  ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => { if (tour) tour.drag = false; }));
  let x0 = null, y0 = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, {passive: true});
  el.addEventListener('touchend', e => { if (x0 === null || tour.grab) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, b = e.target.closest('[data-go]'); x0 = null;
    if (b && Math.hypot(dx, dy) < 12) { e.preventDefault(); tourGo(b.dataset.go); return; }   // right after a drag the browser can swallow the click
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy) && tour.n < TOUR.length) tourGo(dx < 0 ? 'next' : 'back'); });
  document.addEventListener('keydown', tourKey, true); addEventListener('resize', tourSoon); document.fonts.ready.then(tourSoon);
  tourStep(-1);
}
function tourDrag(e, start) {
  if (start) tour.drag = true; if (!tour || !tour.drag || !tour.grab) return;
  const sl = tour.grab, r = sl.getBoundingClientRect(), k = tourKnob(sl); tourSet(sl, (e.clientX - r.left - k) / (r.width - 2 * k));
}
// ----- The little shows: a hand drags the slider, the growth line draws itself, the days count up -----
const tourSlider = () => { const s = tour && TOUR[tour.n]; return s && /_sl$/.test(s.demo || '') && !tour.pend ? $(s.demo) : null; };
const tourKnob = () => 23;   // half as wide as the knob
function tourSet(sl, p) { const v = String(Math.round(Math.max(0, Math.min(1, p)) * sl.max)); if (sl.value !== v) { sl.value = v; sl.dispatchEvent(new Event('input')); } }
const TOUR_HAND = ['....kk......', '...kwwk.....', '...kwwk.....', '...kwwk.....', '...kwwkkk...', '...kwwkwwkk.', '.kkkwwkwwkwk', 'kwwkwwwwwwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwwk', '..kwwwwwwwwk', '..kwwwwwwwk.', '...kwwwwwwk.', '...kkkkkkkk.'];
const tourHand = () => { const d = {k: '', w: ''}; TOUR_HAND.forEach((q, y) => [...q].forEach((c, x) => { if (c !== '.') d[c] += `M${x} ${y}h1.04v1.04h-1.04z`; })); return `<svg class="tourhand" viewBox="0 0 12.1 14.1" shape-rendering="crispEdges" aria-hidden="true"><path fill="#0a2440" d="${d.k}"/><path fill="#fff" d="${d.w}"/></svg>`; };
function tourRest() {   // the show stops: the step is left, or somebody takes the slider
  const t = tour; if (!t) return; cancelAnimationFrame(t.show); t.show = 0; (t.anims || []).forEach(a => a.cancel()); t.anims = []; if (t.undo) t.undo(); t.undo = null;
  const h = t.el.querySelector('.tourhand'); if (h) h.style.opacity = 0;
}
function tourShow(n) {
  const t = tour, s = TOUR[n]; tourRest(); if (!s || !s.demo) return;
  const on = () => tour === t && t.n === n, calm = calmMQ.matches;
  if (s.demo === 'grow') {   // the line draws itself, and the fish turn up along it one by one
    const g = document.querySelector('#fishView .grow'); if (!g || calm) return; const ms = 5200, late = 500, W = g.clientWidth, fish = [...g.querySelectorAll('.at')], tags = [...g.querySelectorAll('.gtag')], line = g.querySelector('.gline');
    const X = fish.map(f => (f.offsetLeft + f.offsetWidth / 2) / W), x0 = X[0], when = x => (late + (x - x0) / Math.max(.01, X[X.length - 1] - x0) * 2300) / ms, go = (e, k) => t.anims.push(e.animate(k, {duration: ms, iterations: 2, fill: 'backwards'}));
    const cut = x => `inset(0 ${(100 - x * 100).toFixed(1)}% 0 0)`, a = when(x0), z = when(X[X.length - 1]);
    go(line, [{clipPath: cut(x0)}, {clipPath: cut(x0), offset: a}, {clipPath: cut(X[X.length - 1]), offset: z}, {clipPath: cut(1), offset: z + .01}, {clipPath: cut(1)}]);
    fish.forEach((f, i) => { if (!i) return; const p = when(X[i]); [f, tags[i]].forEach(e => { if (!e) return; const base = e === f ? '' : 'translateX(-50%) '; go(e, [{opacity: 0, transform: `${base}scale(.3)`}, {opacity: 0, transform: `${base}scale(.3)`, offset: p - .05}, {opacity: 1, transform: `${base}scale(1.12)`, offset: p + .02}, {opacity: 1, transform: `${base}scale(1)`, offset: p + .06}, {opacity: 1, transform: `${base}scale(1)`}]); }); });
    return;
  }
  if (s.demo === 'days') {   // counts up to the day she is on
    const b = [...document.querySelectorAll('#breedView .lkmon b')].find(tourVis), full = b && b.textContent, to = parseInt(full, 10); if (!b || calm || String(to) !== full.trim() || to < 2) return;
    const t0 = performance.now() + 500; t.undo = () => { b.textContent = full; }; b.textContent = '1';
    const step = () => { if (!on() || !b.isConnected) return; const p = Math.min(1, Math.max(0, performance.now() - t0) / Math.min(1800, 200 + to * 90)); b.textContent = Math.max(1, Math.round(to * (1 - (1 - p) ** 2))); t.show = p < 1 ? requestAnimationFrame(step) : 0; }; t.show = requestAnimationFrame(step); return;
  }
  const first = $(s.demo); if (!first || first.closest('.tmsl[hidden]')) return;
  if (s.demo === 'br_sl') { tmStop(); const v = first.value; t.back = () => { const sl = $('br_sl'); if (sl && curTab === 'buy') { sl.value = v; tmRefresh(true); } }; }   // your own spot on the slider comes back afterwards
  if (calm) { tourSet(first, 1); return; }
  // the hand: comes in, presses, drags to the end, lets you look, and drags back. Twice, and it stays at the end
  const hand = t.el.querySelector('.tourhand'), T = [700, 300, 200, 4200, 1300, 900, 500], sum = T.reduce((a, b) => a + b, 0), t0 = performance.now(), ease = p => p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; tourSet(first, 0); let y0 = null; tourFit(true);
  const step = () => {
    const sl = $(s.demo); if (!on() || !sl) return; const all = performance.now() - t0, lap = Math.floor(all / sum); let q = all % sum, k = 0; while (k < 6 && q >= T[k]) q -= T[k++]; const p = q / T[k], end = lap > 0 && k > 3;
    const at = k < 3 ? 0 : k === 3 ? ease(p) : k === 4 || end ? 1 : k === 5 ? 1 - ease(p) : 0; tourSet(sl, at);
    const r = sl.getBoundingClientRect(), d = tourKnob(sl); if (y0 !== null && Math.abs(r.top - y0) > 1) tourFit(); y0 = sl.getBoundingClientRect().top;   // the words above it take another line
    const down = k === 2 ? p : k === 3 || k === 5 ? 1 : k === 4 ? .4 : k === 6 ? 1 - p : 0, seen = k === 0 ? +(lap > 0) : k === 1 ? lap > 0 ? 1 : p : end ? Math.max(0, 1 - q / 400) : 1;
    hand.style.cssText = `opacity:${seen.toFixed(2)};left:${(r.left + d + at * (r.width - 2 * d)).toFixed(1)}px;top:${(r.top + r.height / 2).toFixed(1)}px;transform:translate(${k === 1 && !lap ? (1 - p) * 26 : 0}px,${(k === 1 && !lap ? (1 - p) * 30 : 0) + (1 - down) * 5}px) scale(${(1.12 - .12 * down).toFixed(3)})`;
    if (end && q > 400) { t.show = 0; return; } t.show = requestAnimationFrame(step);
  };
  t.show = requestAnimationFrame(step);
}
function tourKey(e) {
  const f = [...tour.el.querySelectorAll('button')], i = f.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); tourGo('skip'); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter' && i < 0) { e.preventDefault(); if (tour.n < TOUR.length) tourGo('next'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); tourGo('back'); }
  else if (e.key === 'Tab' && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  e.stopPropagation();
}
function tourGo(k) {
  if (k === 'next') tourStep(tour.n + 1); else if (k === 'back') { if (tour.n >= 0) tourStep(tour.n - 1); }
  else { tourShut(); popDone(); if (k === 'buy' || k === 'fish') { showTab(k); window.scrollTo(0, 0); if (k === 'fish' && !adding) toggleAdd(); } }
}
function tourBack() { const t = tour; if (t.back) t.back(); t.back = null; }
function tourShut() {
  const t = tour; if (!t) return; tourRest(); tourBack();
  const drawn = curTab === 'fish' && fishTab !== t.sub; fishTab = t.sub; tmReset();
  tour = null; cancelAnimationFrame(t.raf); t.el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', tourKey, true); removeEventListener('resize', tourSoon);
  try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
  if (curTab !== t.from || t.pend || drawn) showTab(t.from, true);
  window.scrollTo(0, t.y); if (t.last && t.last.isConnected && t.last !== document.body) t.last.focus({preventScroll: true});
}
// The first and last card have a tank with a fish that grows from shop size to full size, which is what the app is about.
function tourTank() {
  const sp = SP.find(s => s.id === 'red-tail-catfish'), n = cm => unit === 'cm' ? `${Math.round(cm)} cm` : `${Math.round(cm / 2.54)} in`;
  return `<div class="tourtank" aria-hidden="true">${lkArt('look')}<div class="tourfish">${lkFish(sp.id, 210)}</div><span class="a">${n(7)} in the shop</span><span class="b">${n(sp.L_inf_cm)} grown up</span></div>`;
}
function tourStep(n) {
  const t = tour, s = TOUR[n], box = t.el.querySelector('.tourbox'), own = ownFish().length || ownTanks().length; tourRest(); tourBack(); t.n = n; tmReset();
  const draw = () => {
    t.el.classList.toggle('mid', !s); box.scrollTop = 0;
    box.innerHTML = s ? `<div class="tourtop"><h2 id="tourH" tabindex="-1">${s.title}</h2><button type="button" class="tourskip" data-go="skip">Skip tour</button></div><p id="tourP">${s.text()}</p>
        <div class="tourgo"><button type="button" class="btn" data-go="back">Back</button><span class="tourdots" role="img" aria-label="Step ${n + 1} of ${TOUR.length}">${TOUR.map((x, i) => `<i${i === n ? ' class="on"' : ''}></i>`).join('')}</span><button type="button" class="btn primary" data-go="next">Next</button></div>`
      : n < 0 ? `${tourTank()}<h2 id="tourH" tabindex="-1">Welcome to TankGrowth</h2><p id="tourP">That tiny fish at the shop can get huge! We'll show you how big, how fast, and when it needs a bigger tank.</p>
        <div class="tourend"><button type="button" class="btn primary" data-go="next">Show me around</button><button type="button" class="btn" data-go="skip">Skip</button></div>`
      : own ? `<h2 id="tourH" tabindex="-1">That's it, you're all set!</h2><p id="tourP">Want to see this again? It's in Settings.</p><div class="tourend"><button type="button" class="btn primary" data-go="skip">Done</button></div>`
      : `<h2 id="tourH" tabindex="-1">You're all set! What's first?</h2><p id="tourP">Want to see this again? It's in Settings.</p>
        <div class="tourend"><button type="button" class="btn primary" data-go="fish">Add a fish I have</button><button type="button" class="btn" data-go="buy">Look up a fish first</button><button type="button" class="btn" data-go="skip">Just look around</button></div>`;
    if (!s) lkPaint(box); box.querySelector('h2').focus({preventScroll: true});
  };
  draw();
  const to = s ? s.tab : t.from, sub = to === 'fish' ? s && s.sub || (s ? 'home' : t.sub) : null;
  const show = () => { if (tour !== t || t.n !== n) return; t.pend = false; if (sub) fishTab = sub; showTab(to, true); window.scrollTo(0, 0); tourFit(true); tourShow(n); };
  if (to !== curTab || t.pend || sub && fishTab !== sub) { t.pend = true; if (to === curTab) show(); else tankLeave(to, show); } else { tourFit(true); tourShow(n); }
}
// Where the clear parts go: the tank of the page, its button in the menu, and the thing the step is about.
function tourFit(glide) {
  const t = tour; if (!t) return;
  const s = TOUR[t.n], box = t.el.querySelector('.tourbox'), W = innerWidth, H = innerHeight, phone = phoneMQ.matches; box.style.cssText = ''; box.dataset.arr = '';
  if (!s) { t.hot = null; tourMove([null, null, null], glide); return; }
  window.scrollTo(0, 0);
  // the page may be zooming in or out right now: measure it as it will be when it stands still
  const v = $(curTab + 'View'), zoom = ['tz-in', 'tz-out', 'tz-lid', 'tz-lamp'].filter(c => v.classList.contains(c)); v.classList.remove(...zoom);
  const at = (e, p = 0) => { if (!tourVis(e)) return null; let r = e.getBoundingClientRect(); if (e.matches('.lktitle, .lkmon')) { const range = document.createRange(), walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), all = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) { range.selectNodeContents(walk.currentNode); all.push(range.getBoundingClientRect()); }
      const x = Math.min(...all.map(b => b.left)), y = Math.min(...all.map(b => b.top)); r = {x, y, width: Math.max(...all.map(b => b.right)) - x, height: Math.max(...all.map(b => b.bottom)) - y}; p += 5; }   /* just the words, not the room around them */
    return {x: r.x - p, y: r.y - p, w: r.width + 2 * p, h: r.height + 2 * p}; };
  const navE = document.querySelector(`${phone ? '#iconbar' : '#tabs'} [data-t="${s.tab}"]`), bar = at(phone ? $('iconbar') : document.querySelector('.menubar'));
  let nav = s.at ? null : at(navE, 3);
  const deep = s.deep && v.querySelector(s.spot), low = deep && s.demo && H < 521 && !phone, side = deep && !phone && !low && deep.getBoundingClientRect().left > box.offsetWidth + 50;   // low: a phone on its side, the card goes above it. side: room for the card on its left
  const over = deep ? deep.getBoundingClientRect().bottom + (low ? 14 : side ? 40 : box.offsetHeight + 40) - (phone ? bar.y : H) : 0;
  if (over > 0) { window.scrollTo(0, over); nav = at(navE, 3); }   // further down the page: bring it just above the card
  const base = window.scrollY, tank = s.at ? null : at([...v.querySelectorAll('.ltank, .lk')].find(tourVis)), about = s.at ? s.at() : v.querySelector(s.spot);
  if (about && s.spot === '.chip.add') about.scrollIntoView({block: 'nearest', inline: 'end'});   // on a small screen the + can be out of sight at the end of its row
  const spot = at(about, 5);
  v.classList.add(...zoom);
  let page = null;
  if (tank) { const top = phone ? 0 : bar.y + bar.h; page = {x: 0, y: top, w: W, h: Math.max(tank.y + tank.h, spot ? spot.y + spot.h + 5 : 0) - top}; }
  const raise = up => { const was = window.scrollY; window.scrollTo(0, was + up); up = window.scrollY - was; spot.y -= up; if (nav) nav = at(navE, 3); if (page) { const end = page.y + page.h - up; page.y = Math.max(0, phone ? 0 : at(document.querySelector('.menubar')).y + bar.h, 0); page.h = end - page.y; } };   // the menu may move along or stay
  if (spot && spot.y + spot.h > H - 8 && spot.y + spot.h - H < 200) raise(Math.ceil(spot.y + spot.h - H + 10));   // a low screen
  // the card: just above the menu on a phone, at the bottom on a computer, and next to the button when that is in the top corner
  const target = s.at ? spot : nav, corner = s.at && !phone, bh = box.offsetHeight, bw = box.offsetWidth;
  let y = phone ? bar.y - bh - 16 : corner && spot ? spot.y + spot.h + 16 : H - bh - 24, x = corner && spot ? Math.min(W - bw - 16, spot.x + spot.w / 2 - bw / 2) : H < 521 && !phone ? W - bw - 16 : (W - bw) / 2;
  if (side) x = spot.x - bw - 24;
  if (spot && !corner && y < spot.y + spot.h + 6 && y + bh > spot.y - 6 && x < spot.x + spot.w && x + bw > spot.x) {   // never on top of what it is about: move the page up a little, or else the card
    const up = Math.ceil(spot.y + spot.h + 12 - y);
    if (!low && up <= (s.sub || s.tab === 'tanks' ? 240 : 140) && window.scrollY === base) raise(up); else y = spot.y - bh - 14;
  }
  y = Math.max(8, y); box.style.left = x + 'px'; box.style.top = y + 'px';
  const down = phone && target && target.y > y + bh - 4 && target.y - y - bh < 40; if (target && (down || corner)) { box.dataset.arr = down ? 'down' : 'up'; box.style.setProperty('--ax', Math.max(24, Math.min(bw - 24, target.x + target.w / 2 - x)) + 'px'); }
  t.hot = [nav, spot]; tourMove([page, nav, spot], glide);
}
function tourSoon() { tourFit(); setTimeout(tourFit, 60); setTimeout(tourFit, 300); }   // the page may still be redrawing itself for its new size
function tourMove(to, glide) {   // the clear parts slide to their next place
  const t = tour, h = [...t.el.querySelectorAll('.tourdim .h')], ring = t.el.querySelector('.tourring'), rx = [0, 24, 20];
  const mid = r => ({x: r.x + r.w / 2, y: r.y + r.h / 2, w: 0, h: 0}), was = t.now || [null, null, null];
  const a = to.map((r, i) => was[i] || r && (i ? mid(r) : {...r, h: 0})), b = to.map((r, i) => r || a[i] && (i ? mid(a[i]) : {...a[i], h: 0})), t0 = performance.now(), ms = glide === true && !calmMQ.matches ? 260 : 0;
  cancelAnimationFrame(t.raf);
  const put = p => {
    const e = 1 - (1 - p) ** 3, now = a.map((r, i) => r && Object.fromEntries(['x', 'y', 'w', 'h'].map(k => [k, r[k] + (b[i][k] - r[k]) * e])));
    now.forEach((r, i) => { const o = r || {x: 0, y: 0, w: 0, h: 0}; Object.entries({x: o.x, y: o.y, width: Math.max(0, o.w), height: Math.max(0, o.h), rx: rx[i]}).forEach(([k, v]) => h[i].setAttribute(k, v)); });
    const r = now[2]; ring.style.cssText = r && to[2] ? `opacity:1;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px` : '';
    t.now = p < 1 ? now : to;
  };
  if (!ms) { put(1); return; }
  const step = () => { if (tour !== t) return; const p = Math.min(1, Math.max(0, performance.now() - t0) / ms); put(p); if (p < 1) t.raf = requestAnimationFrame(step); };
  step();
}
tourFirst();
