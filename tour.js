// ----- The welcome and the guided tour: shown once to somebody new, and again from Settings -----
// The page is dimmed except for what a step is about. A card says what it is for: it sits next to that thing and points at it.
// live: what can really be used during a step (true: the ringed thing itself). The rest of the page is covered.
const TOUR_KEY = 'fishgrow.tour';
const TOUR = [
  {tab: 'day', spot: '.dyplus', live: true, pre: () => { const r = document.querySelector('#dayView .dyrow'); if (r) r.scrollLeft = 1e4; }, title: 'Let\'s set up your tank!', text: () => `This is My home: all your tanks, and what to do today. ${ownTanks().length || ownFish().length ? '' : 'The tank here is just an example. '}${clk('Tap')} here to add yours. A name and a size is all it needs.${homeList.length > 1 ? ' ' + clk('Tap') + ' a dark tank to turn on its lamp.' : ''}`},
  {tab: 'day', spot: '.dyff .ad', menu: '#navAddFish', live: '.dyff .ad', title: 'Now let\'s add fish!', text: () => (sideMQ.matches ? 'Click here to add your fish. All your tanks and fish stay in this menu, so you can jump to any of them.' + (matchMedia('(hover: hover)').matches ? ' Drag a fish to move it to another tank.' : '') : clk('Tap') + ' + to add your fish.') + ' We\'ll tell you how big it is now, and when it needs a bigger tank.'},
  {tab: 'day', deep: true, get spot() { return tourMurky() ? '#dayJobs [data-j="water"]' : '#dayJobs :is(.hjob, .dyjob, .hnone, .dyfree)'; }, live: true, keep: '.dytank.on .tpfeed', title: 'What to do today', murky: true, text: () => tourMurky() ? 'Uh oh, the water is getting dirty! Change it for real, then ' + clk('tap') + ' the button and watch it clear up. Feeding time shows up here too.' : 'Feeding time, water changes, measuring: it\'s all here, for all your tanks, the most urgent on top. All done? Just ' + clk('tap') + ' the button. The little food button on the tank feeds them too.'},
  {tab: 'tanks', spot: '.lktitle', title: 'My tanks', text: () => 'This page looks ahead, one tank at a time. These words tell you how long your fish will still fit.'},
  {tab: 'tanks', demo: 'tm_sl', spot: '.tmsl', live: true, title: 'Watch them grow', text: () => 'Drag this to jump ahead in time. Go on, try it! When your tank gets too small, you\'ll see how big the next one should be. The person (or hand) behind the glass shows the real size, next to your fish.'},
  {tab: 'buy', spot: '#pickName', live: true, keep: '.lktitle', tip: .9, title: 'Before you buy', text: () => `Spotted a cute fish at the shop? ${matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap'} here to pick it.`},
  {tab: 'buy', demo: 'br_sl', spot: '.tmsl', live: true, title: 'See it all grown up', text: () => 'Your turn: drag this and watch it grow! You\'ll see how big it really gets, and the tank it will need.'},
  {tab: 'buy', spot: '#buySize', live: true, title: 'Got a tank already?', text: () => `${matchMedia('(pointer: fine)').matches ? 'Click' : 'Tap'} here and pick it, or type its size. We'll tell you how long your new fish will fit in it.`},
  {tab: 'fish', spot: '.subtabs', live: () => DB.fish.length > 1 ? '.subtabs, #hero' : '.subtabs', title: 'My fish', text: () => 'Every fish has its own page. See how big it is now, when it needs a bigger tank, how it will grow, and how to feed it.' + (phoneMQ.matches ? ' Got more than one? Swipe the tank to see the next.' : '')},
  {tab: 'breed', demo: 'days', spot: '.lkmon', live: '.bhop, .lkarr', title: 'Breeding', text: () => 'Got a pregnant fish? See when her babies are coming, and when they\'re big enough to join the big tank. ' + clk('Tap') + ' the babies to see them up close. You can give each group a name.'},
  {tab: 'day', at: () => phoneMQ.matches ? $('logBtn') : $('plusBtn'), live: true, title: 'Log', text: () => 'Fed your fish? Changed the water? Open this to save it. Measure your fish now and then too, so our guesses get better. Got a new fish or tank? Add it here.'},
  {tab: 'day', at: () => [...document.querySelectorAll('.setbtn, [onclick*="setOpen"]')].find(tourVis), live: true, title: 'Settings', text: () => 'Dark or light, cm or inches, liters or gallons: open it and pick! You can watch this tour again here too.'}];
const tourVis = e => e && e.getClientRects().length > 0;
let tour = null, tourLeft = -1;   // tour, while it is open: {el, n, from, y, pend, now, raf, last}. tourLeft: the step to go back to, after somebody went off to use something

function tourFirst() {   // only for somebody who has not seen it and has nothing saved yet
  let seen = true; try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}   // a browser that saves nothing would show it every time, so there it stays away
  if (seen) return;
  if (ownFish().length || ownTanks().length || BDB.females.some(f => !isSample(f))) { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} }   // already uses the app, so not later either
  else if (!infoOpen) tourOpen();
}
function tourOpen(at = -1) {
  if (tour) { if (tour.away) tourResume(); return; }
  tourPill(-1); if (formOpen(curTab)) { adding = addingTank = addingFemale = addingFry = false; formStep(); showTab(curTab, true); }
  const el = document.createElement('div'); el.className = 'tour'; el.id = 'tour';
  el.innerHTML = `<svg class="tourdim" aria-hidden="true"><mask id="tourmask"><rect width="100%" height="100%" fill="#fff"/><rect class="h"/><rect class="h"/><rect class="h"/></mask><rect class="d" width="100%" height="100%" mask="url(#tourmask)"/></svg><div class="tourblock"></div><i class="tourring" aria-hidden="true"></i>${tourHand()}<div class="tourbox" role="dialog" aria-labelledby="tourH" aria-describedby="tourP"></div><svg class="tourtail" aria-hidden="true"><path/><polyline/></svg>`;
  tour = {el, n: -1, from: curTab, y: scrollY, pend: false, now: null, raf: 0, last: document.activeElement, sub: fishTab, breed: breedTab, away: false}; tmReset();
  document.body.appendChild(el); document.body.style.overflow = 'hidden'; tour.close = () => tourShut(); popOpened(tour.close);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (b) { tourGo(b.dataset.go); return; }
  });
  let x0 = null, y0 = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, {passive: true});
  el.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, b = e.target.closest('[data-go]'); x0 = null;
    if (b && Math.hypot(dx, dy) < 12) { e.preventDefault(); tourGo(b.dataset.go); return; }   // right after a drag the browser can swallow the click
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy) && tour.n < TOUR.length) tourGo(dx < 0 ? 'next' : 'back'); });
  document.addEventListener('keydown', tourKey, true); addEventListener('resize', tourSoon); document.fonts.ready.then(tourSoon);
  document.addEventListener('pointerdown', tourUse, true); document.addEventListener('click', tourLeave, true); document.addEventListener('click', tourUsed); document.addEventListener('input', tourInput);
  tourStep(at);
}
// ----- Using the real thing during the tour -----
const tourOut = e => tour && !tour.away && !tour.pend && tour.n >= 0 && !tour.el.contains(e.target);   // on the page itself, not on the card
function tourUse(e) { if (tourOut(e)) tourRest(); }   // somebody takes over: the show stops
function tourLeave(e) {
  if (!tourOut(e)) return; const T = homeList[homeIndex()].T, ask = ownFish().some(f => (fishLink(f) || {}).T !== T) && !T.loose && !isSample(T);   // ask: there it first asks which fish, in a pop-up
  if (e.target.closest('.chip.add, .dyplus') || e.target.closest('.dyff .ad') && !ask) tourPark();
}   // the form is about to open: step aside first, so the phone's Back button stays right
let tourInputY = null;
function tourInput(e) {   // the words above a slider can take another line, so the ring follows it
  if (!tourOut(e) || tour.show) return; const y = e.target.getBoundingClientRect().top; if (y !== tourInputY) { tourFit(); tourInputY = e.target.getBoundingClientRect().top; }
}
function tourUsed(e) { if (tour && !tour.away && tour.n >= 0 && !tour.el.contains(e.target)) tourCheck(); }
function tourCheck() {   // after something was used: did it open a pop-up, or go to another page or a form?
  const t = tour, s = TOUR[t.n]; if (!s || t.pend) return;
  if (popClose !== t.close) { t.away = true; tourRest(); t.el.hidden = true; return; }   // it comes back when that closes
  if (curTab !== s.tab || formOpen(curTab) || infoOpen) { tourPark(); return; }
  document.body.style.overflow = 'hidden'; tourSoon();
}
function tourResume() {   // the pop-up has closed
  const t = tour; if (!t || !t.away || popClose !== t.close) return;
  t.away = false; t.el.hidden = false; const h = t.el.querySelector('h2'); tourCheck(); if (tour === t && h) h.focus({preventScroll: true});
}
function tourPark() {   // off to a form or another page: the tour waits in a small button
  const t = tour, n = t.n; if (curTab !== 'breed') breedTab = t.breed; if (curTab !== 'fish') fishTab = t.sub; tourEnd(t); if (popClose === t.close) popDone(); tourPill(n); setTimeout(tourFormWatch);
}
// ----- A form opened from the tour is filled in with an example, so that only Save is left. Cancelled, the tour comes back by itself. Saved, you can look around first: a button goes on to the next step -----
let tourForm = null, tourFree = false, tourEx = [];   // tourForm: {was} while such a form is open. tourFree: something was saved, so look around as long as you like. tourEx: ids of what was saved from an example as it was
const tourAll = () => ({fish: ownFish().map(f => f.id), tanks: ownTanks().map(x => x.id), fry: BDB.females.filter(x => !isSample(x)).flatMap(x => [x.id, ...x.births.map(b => b.id)])});
const tourFormOn = () => adding || addingTank || addingFemale || addingFry;
const tourPut = (id, v) => { const e = $(id); if (!e || v === undefined || v === null) return; e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); };
const tourLen = cm => unit === 'cm' ? Math.round(cm * 2) / 2 : Math.round(cm / 2.54 * 10) / 10;
function tourFill() {
  if (tourForm || !formOpen(curTab)) return; const ago = n => localISO(addDays(isoDate(todayISO()), -n)); let go;
  if (curTab === 'fish') {
    const size = () => { const sp = SP.find(s => s.id === $('nf_species').value); if (!sp) return; $('nf_size').value = tourLen(sp.sold_size_cm); if (!$('nf_tank').value.startsWith('t:')) tourPut('nf_tank', (buildPlan(sp, sp.sold_size_cm, 1).steps.find(x => !x.beyond) || {tank: LADDER[4]}).tank.label); };
    tourPut('nf_name', 'Bubbles'); size(); $('nf_species').addEventListener('change', () => { if ($('nf_size')) size(); }); go = 'addFish()';   // another species: its own shop size
  } else if (curTab === 'tanks') { tourPut('nt_name', 'Living room'); tourPut('nt_tank', LADDER[4].label); go = 'addTank()'; }
  else if (addingFry) { tourPut('nb_name', 'Balcony tub'); tourPut('nb_age', 1); tourPut('nb_ageu', '7'); tourPut('nb_count', 20); go = 'addFry()'; }
  else { tourPut('bn_name', 'Bella'); tourPut('bn_size', tourLen(lbSpecies($('bn_species').value).adult_cm * MUM_SIZE)); tourPut('bn_birth', ago(10)); go = 'addFemale()'; }
  tourForm = {was: tourAll()}; const b = $(curTab + 'View').querySelector(`[onclick="${go}"]`), h = b && b.closest('.card').querySelector('h2'); if (!b) return;
  b.classList.add('tourtap'); h.insertAdjacentHTML('afterend', `<p class="tourhint">We filled this in as an example. Just ${clk('tap')} <b>${b.textContent}</b>, or change it to your own.</p>`);
}
function tourFormWatch() {   // after every tap while the tour waits
  if (tourLeft < 0 || tour || tourFree) return;
  if (!tourForm) { tourFill(); return; } if (tourFormOn()) return;
  const now = tourAll(), was = tourForm.was, fresh = Object.fromEntries(Object.keys(now).map(k => [k, now[k].filter(id => !was[k].includes(id))])), saved = Object.values(fresh).some(l => l.length), n = tourLeft; tourForm = null;
  if (saved) { tourEx.push(fresh); tourPill(n + 1, true); return; }
  setTimeout(() => { if (tour || tourLeft !== n || popClose || tourFormOn() || infoOpen) return; tourOpen(n); }, 250);
}
document.addEventListener('click', () => { if (tourLeft >= 0) setTimeout(tourFormWatch); });
const tourMade = () => tourEx.flatMap(x => [...ownFish().filter(f => x.fish.includes(f.id) && f.name === 'Bubbles' || x.fry.length && f.name === 'Bella' && x.fish.includes(f.id)), ...ownTanks().filter(q => x.tanks.includes(q.id) && q.name === 'Living room'), ...BDB.females.filter(f => x.fry.includes(f.id) && ['Balcony tub', 'Bella'].includes(f.name))]);   // still called what the example was called
function tourTidy() {   // the examples out again, with the tank that was made for them
  const ids = tourMade().map(x => x.id), extra = tourEx.flatMap(x => x.tanks); ids.forEach(takeOut);
  DB.fish = DB.fish.filter(f => !ids.includes(f.id)); BDB.females = BDB.females.filter(f => !ids.includes(f.id)); TDB.tanks = TDB.tanks.filter(q => !(ids.includes(q.id) || extra.includes(q.id) && !q.fish.length));
  DB.sel = DB.fish.length ? DB.fish[0].id : null; TDB.sel = TDB.tanks.length ? TDB.tanks[0].id : null; BDB.sel = BDB.females.length ? BDB.females[0].id : null; BDB.grp = homeSel = null; tkMem.fk = null; tourEx = [];
  save(); saveT(); saveB(); renderFish(); renderTanks(); renderBreeding(false); showTab(curTab, true);
}
function tourPill(n, next) {   // next: the step before it is done
  const old = $('tourpill'); if (old) old.remove(); tourLeft = n; tourForm = null; tourFree = !!next; if (n < 0) return;
  const p = document.createElement('div'); p.id = 'tourpill'; p.className = next ? 'next' : ''; p.innerHTML = (next ? '<span>Saved!<i> Look around</i></span>' : '') + `<button type="button" onclick="tourOpen(tourLeft)">${next ? 'Next step ' + icon('next') : 'Back to the tour'}</button>`+'<button type="button" class="x" aria-label="End the tour" onclick="tourPill(-1)">&times;</button>'; document.body.appendChild(p);
}
// The part that catches every tap: all of the screen, without the things that are live.
function tourCover(rects) {
  const b = tour.el.querySelector('.tourblock'), W = innerWidth, H = innerHeight; if (!rects.length) { b.style.clipPath = ''; return; }
  const cut = (k, w, max) => [...new Set([0, max, ...rects.flatMap(r => [r[k], r[k] + r[w]]).map(v => Math.max(0, Math.min(max, v)))])].sort((a, c) => a - c), X = cut('x', 'w', W), Y = cut('y', 'h', H); let d = '';
  for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const x = (X[i] + X[i - 1]) / 2, y = (Y[j] + Y[j - 1]) / 2; if (!rects.some(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h)) d += `M${X[i - 1]} ${Y[j - 1]}H${X[i]}V${Y[j]}H${X[i - 1]}Z`; }
  b.style.clipPath = `path("${d || 'M0 0'}")`;
}
const tourLive = () => { const s = tour && TOUR[tour.n]; if (!s || !s.live || tour.pend) return []; const q = typeof s.live === 'function' ? s.live() : s.live, v = $(s.tab + 'View');
  return (q === true ? [s.at ? s.at() : v.querySelector(s.spot)] : [...v.querySelectorAll(q), ...(s.menu ? [document.querySelector(s.menu)] : [])]).filter(tourVis); };
// ----- The little shows: a hand drags the slider, the growth line draws itself, the days count up -----
const tourKnob = () => 23;   // half as wide as the knob
function tourSet(sl, p) { const v = String(Math.round(Math.max(0, Math.min(1, p)) * sl.max)); if (sl.value !== v) { sl.value = v; sl.dispatchEvent(new Event('input')); } }
const TOUR_HAND = ['....kk......', '...kwwk.....', '...kwwk.....', '...kwwk.....', '...kwwkkk...', '...kwwkwwkk.', '.kkkwwkwwkwk', 'kwwkwwwwwwwk', 'kwwwwwwwwwwk', '.kwwwwwwwwwk', '..kwwwwwwwwk', '..kwwwwwwwk.', '...kwwwwwwk.', '...kkkkkkkk.'];
const tourHand = () => { const d = {k: '', w: ''}; TOUR_HAND.forEach((q, y) => [...q].forEach((c, x) => { if (c !== '.') d[c] += `M${x} ${y}h1.04v1.04h-1.04z`; })); return `<svg class="tourhand" viewBox="0 0 12.1 14.1" shape-rendering="crispEdges" aria-hidden="true"><path fill="#0a2440" d="${d.k}"/><path fill="#fff" d="${d.w}"/></svg>`; };
function tourRest() {   // the show stops: the step is left, or somebody takes the slider
  const t = tour; if (!t) return; cancelAnimationFrame(t.show); t.show = 0; if (t.undo) t.undo(); t.undo = null;
  const h = t.el.querySelector('.tourhand'); if (h) h.style.opacity = 0;
}
function tourShow(n) {
  const t = tour, s = TOUR[n]; tourRest(); if (!s || !s.demo) return;
  const on = () => tour === t && t.n === n, calm = calmMQ.matches;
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
  if (tour.away) return;
  const me = document.activeElement, box = [...tour.el.querySelectorAll('button')], use = tourLive().flatMap(x => x.matches('button, input') ? [x] : [...x.querySelectorAll('button, input')]).filter(x => tourVis(x) && !x.disabled), f = [...box, ...use], i = f.indexOf(me);
  if (use.includes(me) && !['Escape', 'Tab'].includes(e.key)) { tourRest(); return; }   // the keys work the thing itself
  if (e.key === 'Escape') { e.preventDefault(); tourGo('skip'); }
  else if (e.key === 'ArrowRight' || e.key === 'Enter' && i < 0) { e.preventDefault(); if (tour.n < TOUR.length) tourGo('next'); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); tourGo('back'); }
  else if (e.key === 'Tab' && f.length) { e.preventDefault(); f[(i + (e.shiftKey ? (i < 0 ? 0 : -1) : 1) + f.length) % f.length].focus({preventScroll: true}); }
  e.stopPropagation();
}
function tourGo(k) {
  if (k === 'skip' && tour.n < TOUR.length && tourMade().length) k = 'ask';   // an example is still there: ask about it first
  if (k === 'ask') tourStep(TOUR.length); else if (k === 'tidy') { tourTidy(); tourStep(TOUR.length); } else if (k === 'keep') { tourEx = []; tourStep(TOUR.length); }
  else if (k === 'next') tourStep(tour.n + 1); else if (k === 'back') { if (tour.n >= 0) tourStep(tour.n - 1); }
  else { tourShut(); popDone(); if (k === 'buy' || k === 'fish') { showTab(k); window.scrollTo(0, 0); if (k === 'fish' && !adding) toggleAdd(); } }
}
// ----- The step about jobs starts with dirty water, so that it clears when the water is changed -----
const tourHome = () => homeList[homeIndex()], tourLayer = () => { const s = dayLit(); return s && s.querySelector('.tmurk'); };
const tourMurky = () => { const x = tourHome(), j = x && !isSample(x.T) && homeAgenda(x)[0]; return !!x && (isSample(x.T) || !!j && j.pic === 'water' && !!j.act); };   // on your own tank: only when changing its water is the first job
function tourDirty() {
  const t = tour, x = tourHome(), s = TOUR[t.n], el = tourLayer(); if (!s || !s.murky || !el || !tourMurky()) return;
  t.dirty = {T: x.T, was: x.T.water};
  if (isSample(x.T)) { x.T.water = [{id: 'sample-water', date: localISO(addDays(isoDate(todayISO()), -10)), pct: 30}]; dayRest(); }   // the sample is ten days late. Your own tank keeps its dates, it only looks cloudy
  el.style.opacity = Math.max(.75, waterState(x.T).murk).toFixed(2);
}
function tourClean(t) {   // leaving the step: the water as it was, or clear when it was changed
  const d = t.dirty; if (!d) return; t.dirty = null; const w = d.T.water || [], done = w.length && w[w.length - 1].date === todayISO(), x = tourHome();
  if (isSample(d.T) && !done) d.T.water = d.was; if (!x || x.T !== d.T || curTab !== 'day') return;
  if (isSample(d.T) && !done) dayRest(); const el = tourLayer(); if (el) el.style.opacity = waterState(d.T).murk.toFixed(2);
}
function tourBack() { const t = tour; if (t.back) t.back(); t.back = null; }
function tourEnd(t) {
  tourRest(); tourClean(t); t.back = null; tour = null; cancelAnimationFrame(t.raf); t.el.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', tourKey, true); removeEventListener('resize', tourSoon);
  document.removeEventListener('pointerdown', tourUse, true); document.removeEventListener('click', tourLeave, true); document.removeEventListener('click', tourUsed); document.removeEventListener('input', tourInput);
  try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
}
function tourShut() {
  const t = tour; if (!t) return; tourRest(); tourBack();
  const drawn = curTab === 'fish' && fishTab !== t.sub || curTab === 'breed' && breedTab !== t.breed; fishTab = t.sub; breedTab = t.breed; tmReset(); tourEnd(t);
  if (curTab !== t.from || t.pend || drawn) showTab(t.from, true);
  window.scrollTo(0, t.y); if (t.last && t.last.isConnected && t.last !== document.body) t.last.focus({preventScroll: true});
}
// The first and last card have a tank with a fish that grows from shop size to full size, which is what the app is about.
function tourTank() {
  const sp = SP.find(s => s.id === 'red-tail-catfish'), n = cm => unit === 'cm' ? `${Math.round(cm)} cm` : `${Math.round(cm / 2.54)} in`;
  return `<div class="tourtank" aria-hidden="true">${lkArt('look')}<div class="tourfish">${lkFish(sp.id, 210)}</div><span class="a">${n(7)} in the shop</span><span class="b">${n(sp.L_inf_cm)} grown up</span></div>`;
}
function tourStep(n) {
  const t = tour, s = TOUR[n], box = t.el.querySelector('.tourbox'), own = ownFish().length || ownTanks().length; tourRest(); tourBack(); tourClean(t); t.n = n; tmReset(); tourCover([]);
  const draw = () => {
    t.el.classList.toggle('mid', !s); box.scrollTop = 0;
    box.innerHTML = s ? `<div class="tourtop"><h2 id="tourH" tabindex="-1">${s.title}</h2><button type="button" class="tourskip" data-go="skip">Skip tour</button></div><p id="tourP">${s.text()}</p>
        <div class="tourgo"><button type="button" class="btn" data-go="back">Back</button><span class="tourdots" role="img" aria-label="Step ${n + 1} of ${TOUR.length}">${TOUR.map((x, i) => `<i${i === n ? ' class="on"' : ''}></i>`).join('')}</span><button type="button" class="btn primary" data-go="next">Next</button></div>`
      : n < 0 ? `${tourTank()}<h2 id="tourH" tabindex="-1">Welcome to TankGrowth</h2><p id="tourP">That tiny fish at the shop can get huge! We'll show you how big, how fast, and when it needs a bigger tank.</p>
        <div class="tourend"><button type="button" class="btn primary" data-go="next">Show me around</button><button type="button" class="btn" data-go="skip">Skip</button></div>`
      : tourMade().length ? `<h2 id="tourH" tabindex="-1">That's it, you're all set!</h2><p id="tourP">Keep ${homeNames(tourMade().filter((x, i, l) => l.findIndex(y => y.name === x.name) === i))}, or was that just for practice?</p>
        <div class="tourend"><button type="button" class="btn primary" data-go="tidy">Just practice, remove it</button><button type="button" class="btn" data-go="keep">Keep it</button></div>`
      : own ? `<h2 id="tourH" tabindex="-1">That's it, you're all set!</h2><p id="tourP">Want to see this again? It's in Settings.</p><div class="tourend"><button type="button" class="btn primary" data-go="skip">Done</button></div>`
      : `<h2 id="tourH" tabindex="-1">You're all set! What's first?</h2><p id="tourP">Want to see this again? It's in Settings.</p>
        <div class="tourend"><button type="button" class="btn primary" data-go="fish">Add a fish I have</button><button type="button" class="btn" data-go="buy">Look up a fish first</button><button type="button" class="btn" data-go="skip">Just look around</button></div>`;
    if (!s) lkPaint(box); box.querySelector('h2').focus({preventScroll: true});
  };
  draw();
  const to = s ? s.tab : t.from, sub = to === 'fish' ? s ? 'home' : t.sub : null;
  const show = () => { if (tour !== t || t.n !== n) return; t.pend = false; if (sub) fishTab = sub; showTab(to, true); window.scrollTo(0, 0); navDraw(); tourDirty(); tourFit(true); tourShow(n); };
  if (to !== curTab || t.pend || sub && fishTab !== sub) { t.pend = true; if (to === curTab) show(); else tankLeave(to, show); } else { tourDirty(); tourFit(true); tourShow(n); }
}
// Where the clear parts go: the tank of the page, its button in the menu, and the thing the step is about.
function tourFit(glide) {
  const t = tour; if (!t || t.away) return;
  const s = TOUR[t.n], box = t.el.querySelector('.tourbox'), W = innerWidth, H = innerHeight, phone = phoneMQ.matches; box.style.cssText = ''; box.dataset.arr = ''; box.classList.remove('slim');
  if (!s) { t.el.querySelector('.tourtail').style.display = 'none'; tourCover([]); tourMove([null, null, null], glide); return; }
  window.scrollTo(0, 0); if (s.pre) s.pre();
  // the page may be zooming in or out right now: measure it as it will be when it stands still
  const v = $(curTab + 'View'), zoom = ['tz-in', 'tz-out', 'tz-lid', 'tz-lamp'].filter(c => v.classList.contains(c)); v.classList.remove(...zoom);
  const at = (e, p = 0) => { if (!tourVis(e)) return null; let r = e.getBoundingClientRect(); if (e.matches('.lktitle, .lkmon')) { const range = document.createRange(), walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), all = []; while (walk.nextNode()) if (walk.currentNode.data.trim()) { range.selectNodeContents(walk.currentNode); all.push(range.getBoundingClientRect()); }
      const x = Math.min(...all.map(b => b.left)), y = Math.min(...all.map(b => b.top)); r = {x, y, width: Math.max(...all.map(b => b.right)) - x, height: Math.max(...all.map(b => b.bottom)) - y}; p += 5; }   /* just the words, not the room around them */
    return {x: r.x - p, y: r.y - p, w: r.width + 2 * p, h: r.height + 2 * p}; };
  const navE = document.querySelector(`${phone ? '#iconbar' : '#tabs'} [data-t="${s.tab}"]`), bar = at(phone ? $('iconbar') : document.querySelector('.menubar')), left = !phone && sideMQ.matches, x0 = left ? bar.w : 0;   // left: the menu is a strip on the left
  let nav = s.at ? null : at(navE, 3);
  const deep = s.deep && v.querySelector(s.spot), low = deep && s.demo && H < 521 && !phone, side = deep && !phone && !low && deep.getBoundingClientRect().left > box.offsetWidth + 50;   // low: a phone on its side, the card goes above it. side: room for the card on its left
  const over = deep ? deep.getBoundingClientRect().bottom + (low ? 14 : side ? 40 : box.offsetHeight + 40) - (phone ? bar.y : H) : 0;
  if (over > 0) { window.scrollTo(0, over); nav = at(navE, 3); }   // further down the page: bring it just above the card
  const base = window.scrollY, tank = s.at ? null : at([...v.querySelectorAll('.ltank, .lk, .dytank.on')].find(tourVis)), inMenu = left && !!(s.menu || s.at), about = s.at ? s.at() : inMenu ? document.querySelector(s.menu) : v.querySelector(s.spot);
  if (inMenu && s.menu) { const m = $('navTanks'), b = about.getBoundingClientRect(), a = m.getBoundingClientRect(); if (b.bottom > a.bottom - 20) m.scrollTop += b.bottom - a.bottom + 40; else if (b.top < a.top + 10) m.scrollTop -= a.top - b.top + 40; }   // a long menu: scroll to it
  const spot = at(about, 5);
  v.classList.add(...zoom);
  let page = null;
  if (tank) { const top = phone || left ? 0 : bar.y + bar.h; page = {x: x0, y: top, w: W - x0, h: Math.max(tank.y + tank.h, spot && !inMenu ? spot.y + spot.h + 5 : 0) - top}; }
  const raise = up => { const was = window.scrollY; window.scrollTo(0, was + up); up = window.scrollY - was; spot.y -= up; if (nav) nav = at(navE, 3); if (page) { const end = page.y + page.h - up; page.y = Math.max(0, phone || left ? 0 : at(document.querySelector('.menubar')).y + bar.h, 0); page.h = end - page.y; } };   // the menu may move along or stay
  if (spot && !inMenu && spot.y + spot.h > H - 8 && spot.y + spot.h - H < 200) raise(Math.ceil(spot.y + spot.h - H + 10));   // a low screen
  // the card: next to what it is about, on the side where it covers least of what you should see, and pointing at it
  const tail = t.el.querySelector('.tourtail'); tail.style.display = 'none';
  if (spot) {
    const fixed = !!(s.at || inMenu), end = phone ? (s.at && spot.y > H / 2 ? spot.y : bar.y) - 10 : H - 8, see = v.querySelectorAll([s.keep, s.demo && '.hslide:not([inert]) .tmrule'].filter(Boolean).join() || 'nothing');
    const keep = [...see, ...tourLive().filter(e => e.id !== 'hero' && !e.contains(about) && !about.contains(e))].map(e => at(e)).filter(Boolean), room = () => document.documentElement.scrollHeight - H - scrollY;
    const place = (side, bw, bh) => {
      const flat = side === 'left' || side === 'right', cx = spot.x + spot.w / 2, cy = spot.y + spot.h / 2, fit = (q, a, b) => Math.max(a, Math.min(b, q)), gap = 20; let bad = 0, x, y;
      const hits = (r, g = 0) => x < r.x + r.w + g && x + bw > r.x - g && y < r.y + r.h + g && y + bh > r.y - g, cover = r => Math.max(0, Math.min(x + bw, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + bh, r.y + r.h) - Math.max(y, r.y));
      if (flat) { y = fit(cy - bh / 2, 8, Math.max(8, end - bh)); x = side === 'right' ? spot.x + spot.w + gap : spot.x - gap - bw; }
      else { x = fit(cx - bw / 2, x0 + 10, W - bw - 10); y = side === 'up' ? spot.y - gap - bh : spot.y + spot.h + gap; for (let k = 0; k < 2; k++) keep.forEach(r => { if (hits(r, 4)) y = side === 'up' ? r.y - 6 - bh : r.y + r.h + 6; }); }   // a bit further off when something you need is in between
      const far = side === 'up' ? spot.y - y - bh : side === 'down' ? y - spot.y - spot.h : gap, lift = side === 'down' ? Math.max(0, y + bh - end) : 0, tip = flat ? fit(cy, y + 30, y + bh - 30) : fit(spot.x + spot.w * (s.tip || .5), x + 30, x + bw - 30);
      if (far > 95) bad += 2; if (lift && (fixed || lift > Math.min(room(), s.tab === 'tanks' || s.tab === 'day' ? 240 : 140))) bad += 2; if (y < 6 || x < 6 || x + bw > W - 6 || y + bh - lift > end + 2) bad += 3; if (flat ? tip < spot.y || tip > spot.y + spot.h : tip < spot.x || tip > spot.x + spot.w) bad += 2;
      if (hits(spot)) bad += 3; keep.forEach(r => { if (hits(r)) bad += 1; });
      return {side, x, y, bw, bh, far, lift, tip, flat, cost: bad * 1000 + (tank && !s.at ? cover(tank) / (bw * bh) * (s.demo ? 300 : 100) : 0) + lift * .1 + (bw < 400 ? 8 : 0) + {down: 0, right: 3, left: 3, up: 5}[side]};
    };
    const sizes = [box.offsetWidth, ...(phone ? [] : [350])].map(w => { box.style.width = w + 'px'; box.classList.toggle('slim', !phone && w <= 360); return [w, box.offsetHeight]; }); let p = sizes.flatMap(([w, h]) => ['down', 'right', 'left', 'up'].map(q => place(q, w, h))).reduce((a, q) => q.cost < a.cost ? q : a);
    if (p.lift && !fixed) { raise(Math.ceil(p.lift)); keep.forEach((r, i) => { r.y -= p.lift; }); p = place(p.side, p.bw, p.bh); }
    const x = Math.max(6, Math.min(W - p.bw - 6, p.x)), y = Math.max(8, Math.min(H - p.bh - 8, p.y)); box.classList.toggle('slim', !phone && p.bw <= 360); box.style.width = p.bw + 'px'; box.style.left = x + 'px'; box.style.top = y + 'px'; box.dataset.arr = p.side;
    // the pointer: from the edge of the card to just before the ring
    const len = {up: spot.y - y - p.bh, down: y - spot.y - spot.h, left: spot.x - x - p.bw, right: x - spot.x - spot.w}[p.side] - 3, b = 13 + Math.min(5, len / 14), L = len + 3;   // 3 of it lie over the card's own edge
    if (len > 5) {
      const q = {up: [[0, 0], [b, L], [2 * b, 0]], down: [[0, L], [b, 0], [2 * b, L]], left: [[0, 0], [L, b], [0, 2 * b]], right: [[L, 0], [0, b], [L, 2 * b]]}[p.side].map(c => c.join(' ')), tl = {up: [p.tip - b, y + p.bh - 3], down: [p.tip - b, y - len], left: [x + p.bw - 3, p.tip - b], right: [x - len, p.tip - b]}[p.side];
      tail.style.cssText = `left:${tl[0].toFixed(1)}px;top:${tl[1].toFixed(1)}px;width:${(p.flat ? L : 2 * b).toFixed(1)}px;height:${(p.flat ? 2 * b : L).toFixed(1)}px;--tc:${{up: '0 -30px -30px', down: '-30px -30px 0', left: '-30px -30px -30px 0', right: '-30px 0 -30px -30px'}[p.side]}`; tail.children[0].setAttribute('d', `M${q.join('L')}Z`); tail.children[1].setAttribute('points', q.join());
    }
  } else { box.style.left = x0 + (W - x0 - box.offsetWidth) / 2 + 'px'; box.style.top = Math.max(8, (phone ? bar.y : H) - box.offsetHeight - 16) + 'px'; }
  tourMove([page, nav, spot], glide);
  tourCover(tourLive().map(e => { const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; }));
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
