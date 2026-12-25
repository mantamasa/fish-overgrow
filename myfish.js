// ---------- My fish: the main page (overview, tank, growth, care) ----------
const CARE = /*CARE*/null;
let fishTab = 'home', heroM = 0, heroFish = null, logOpen = false;   // which view; months from now shown on the overview; is the log form open
const FISH_TABS = [['home', 'Overview'], ['tank', 'Tank'], ['growth', 'Growth'], ['care', 'Care']];
let allLogs = false, feedOpen = null;   // Growth: is every length listed; Care: are the feeding settings open (null = only while there is no schedule)
function setFishTab(t) {
  const top = tabsTop(), far = top !== null && top < TABS_AT;
  fishTab = t; logOpen = allLogs = false; feedOpen = null; renderFish();
  if (far) window.scrollTo(0, window.scrollY + tabsTop() - TABS_AT);   // scrolled down: the new tab starts at its top, right under the tabs
  tabsUp = false; tabsY = window.scrollY; placeTabs();
}
// The tabs stay at the top of the screen, but slide away while you scroll down and come back when you scroll up.
const TABS_AT = 8; let tabsUp = false, tabsY = 0;
const tabsBar = () => document.querySelector('#fishView:not(.hidden) > .subtabs');
function tabsTop() { const bar = tabsBar(); return bar ? bar.nextElementSibling.getBoundingClientRect().top - bar.offsetHeight - 14 : null; }   // where the tabs would be if they did not stick
function placeTabs() {
  const bar = tabsBar(), stuck = bar && tabsTop() < TABS_AT - 1; if (!bar) return;
  bar.classList.toggle('stuck', stuck); bar.classList.toggle('tuck', stuck && tabsUp);
}
window.addEventListener('scroll', () => {
  const y = window.scrollY; if (Math.abs(y - tabsY) > 5) { tabsUp = y > tabsY; tabsY = y; }
  placeTabs();
}, {passive: true});
// Swiping sideways goes to the next tab, and round again from the last to the first. Things that slide themselves
// (the time slider, the fish row, the row of tanks) keep their own drag, and a half-typed length is never swiped away.
function wireSwipe() {
  const v = $('fishView'), root = document.documentElement; let s = null, pane = null;
  const slides = el => { for (; el && el !== v; el = el.parentElement) if (el.matches('input, select, textarea, .timebar') || (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX))) return true; return false; };
  const drop = () => { if (pane) pane.style.transform = pane.style.opacity = ''; root.classList.remove('swiping'); s = pane = null; };
  v.addEventListener('touchstart', e => {
    drop(); const t = e.touches[0];
    if (e.touches.length > 1 || !v.querySelector('.fpane') || t.clientX < 20 || t.clientX > innerWidth - 20 || slides(e.target) || ($('lg_size') && $('lg_size').value)) return;   // the screen's edges belong to the phone's own back swipe
    s = {x: t.clientX, y: t.clientY, dx: 0, t: e.timeStamp, on: false};
  }, {passive: true});
  v.addEventListener('touchmove', e => {
    if (!s) return; if (e.touches.length > 1) return drop();
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3 || !e.cancelable) return drop();   // up or down: the page is being scrolled
      s.on = true; pane = v.querySelector('.fpane'); root.classList.add('swiping');
    }
    if (e.cancelable) e.preventDefault();
    s.dx = dx;
    if (!calmMQ.matches) { pane.style.transform = `translateX(${dx * .35}px)`; pane.style.opacity = 1 - Math.min(.5, Math.abs(dx) / 500); }
  }, {passive: false});
  v.addEventListener('touchend', e => {
    if (!s || !s.on) return drop();
    const {dx} = s, fast = Math.abs(dx) / Math.max(1, e.timeStamp - s.t) > .3, go = Math.abs(dx) > (fast ? 30 : 70) ? -Math.sign(dx) : 0;
    drop(); if (!go) return;
    const n = FISH_TABS.length, i = FISH_TABS.findIndex(x => x[0] === fishTab);
    setFishTab(FISH_TABS[(i + go + n) % n][0]);
    const p = v.querySelector('.fpane'); root.classList.add('swiping'); p.classList.add(go > 0 ? 'fromright' : 'fromleft');
    setTimeout(() => { p.classList.remove('fromright', 'fromleft'); if (!s) root.classList.remove('swiping'); }, 260);
  });
  v.addEventListener('touchcancel', drop);
}
const localISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monthWords = m => { const n = Math.round(m); return n < 24 ? `${n} month${n === 1 ? '' : 's'}` : `${(m / 12).toFixed(1).replace(/\.0$/, '')} years`; };
const countdown = m => {   // days, then weeks, months and years, whichever reads best
  const d = Math.max(1, Math.round(m * 30.44)), w = Math.round(d / 7);
  return d < 14 ? `${d} day${d === 1 ? '' : 's'}` : w <= 8 ? `${w} weeks` : monthWords(m);
};
const smallFish = (id, w) => `<canvas class="chipfish" data-sp="${id}" data-w="${w}" aria-hidden="true"></canvas>`;
function paintChipFish(root) {
  root.querySelectorAll('canvas.chipfish').forEach(c => { const b = fishBitmap(c.dataset.sp, +c.dataset.w); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}
const ICONS = {
  ruler: '<path d="M3.5 16.5 16.5 3.5l4 4-13 13z"/><path d="m7.5 12.5 2 2M10.5 9.5l2 2M13.5 6.500l2 2"/>',
  tank: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 10c3-1.6 6 1.6 9 0s6-1.6 9 0"/>',
  fish: '<path d="M3 12c3-5 9-6 13-1l5-4v10l-5-4c-4 5-10 4-13-1z"/>',
  need: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  up: '<path d="M7 17 17 7M9 7h8v8"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  bowl: '<path d="M3 11h18c0 5-4 8-9 8s-9-3-9-8z"/><path d="M9 7h.01M13 4.500h.01M16 8h.01"/>',
  room: '<path d="M4 4v16M20 4v16M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3"/>'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Everything the views need, worked out from the fitted growth curve.
function fishFacts(f) {
  const A = analyse(f), sp = A.sp, inf = 1e8;
  const last = A.obs.length ? A.obs[A.obs.length - 1] : null;
  const at = m => A.mapAt(Math.max(0, A.eNow + m / 12));             // predicted length m months from now
  const now = fishNow(A);
  // With tankmates in My tanks, the whole group decides when the tank is too small (G is that shared tank).
  const link = fishLink(f), G = link && link.T.fish.length > 1 ? tankModel(link.T) : null;
  const when = G ? (G.outgrown === null ? 1e9 : G.outgrown) : 0;
  const q = G ? {p10: when, p50: when, p90: when} : A.q, need = q.p50 < inf;
  const soon = Math.max(now, at((need ? q.p50 : 0) + BUFFER_MONTHS));
  const lasts = t => G ? G.lasts(t) : outgrow({at}, t, f.count, sp, 0);   // null = never outgrown
  const fitsSoon = t => G ? G.fitsIn(t, G.need((need ? q.p50 : 0) + BUFFER_MONTHS)) : adequate(t, soon, f.count, sp);
  const bigger = LADDER.filter(t => t.gal > A.tank.gal && fitsSoon(t));
  const step = bigger[0] || null;
  let longest = step;
  bigger.forEach(t => { const a = lasts(t), b = lasts(longest); if (b !== null && (a === null || a > b)) longest = t; });
  const rate = Math.max(0, at(1) - at(0));
  const fitsNow = G ? G.fits(0) : adequate(A.tank, now, f.count, sp);
  // the same share of the tank's volume that My tanks shows
  const space = link ? (G ? G.need(0).vol : volNeeded(now / 2.54, f.count)) : null;
  return {A, sp, inf, last, at, now, q, need, step, longest, lasts, rate, link, G, fitsNow, space, age: Math.max(0, A.map.a0 + sp.t0 + A.eNow)};
}

// Feeding: a schedule in days (from the care notes unless changed) counted from the last "fed today".
// With f.feedAuto the fish counts as fed on every feeding day, so nothing is ever overdue and Home does not ask.
function feeding(f) {
  const care = CARE[f.speciesId], every = f.feedEvery !== undefined ? f.feedEvery : care.feed_every_days;
  const gone = f.lastFed ? Math.round((isoDate(todayISO()) - isoDate(f.lastFed)) / DAY) : null, auto = !!(f.feedAuto && every);
  const since = auto ? (gone === null ? 0 : Math.max(0, gone) % every) : gone;
  const wait = !every ? null : since === null ? 0 : Math.max(0, every - since);
  const next = !every ? 'Not set' : since === 0 ? 'Done' : wait === 0 ? 'Today' : wait === 1 ? 'Tomorrow' : `In ${wait} days`;
  const rule = !every ? 'choose a schedule' : every === 1 ? 'feeds every day' : every === 7 ? 'feeds once a week' : every === 2 ? 'feeds every other day' : `feeds every ${every} days`;
  const week = Array.from({length: 7}, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const on = every && (since === null ? i % every === 0 : (since + i) % every === 0 || (since + i > every && i === wait));
    return `<div class="${on ? 'f' : ''}${i === 0 && since === 0 ? ' done' : ''}">${d.toLocaleDateString('en-US', {weekday: 'short'})}<i></i></div>`;
  }).join('');
  return {care, every, since, next, rule, week, auto};
}
// The last day an automatically logged fish was fed becomes a real "fed" date, before anything about its feeding changes.
function settleFed(f) { const d = feeding(f); if (d.auto) f.lastFed = localISO(addDays(isoDate(todayISO()), -d.since)); }
function setFeed(v) { const f = curFish(); settleFed(f); f.feedEvery = v ? +v : null; if (!v) delete f.feedAuto; save(); renderFish(); }
function setFeedAuto(on) {
  const f = curFish(); if (on === !!f.feedAuto) return; settleFed(f);
  if (on) { let d = feeding(f); if (!d.every) { f.feedEvery = 1; d = feeding(f); } if (d.next === 'Today') f.lastFed = todayISO(); f.feedAuto = true; } else delete f.feedAuto;
  save(); renderFish(); const b = $('fishView').querySelector('.fdlog .on'); if (b) b.focus({preventScroll: true});
}
const FEED_EVERY = [['', 'Not set'], [1, 'Every day'], [2, 'Every other day'], [3, 'Every 3 days'], [7, 'Once a week']];
// How much it is fed: the choice counts from today (see feedClock).
const FEED_AMTS = [['light', 'Light'], ['normal', 'Normal'], ['heavy', 'Heavy']];
const feedAmt = f => { const l = (f.feeds || []).filter(x => Object.hasOwn(FEED_PACE, x.amt)); return l.length ? l[l.length - 1].amt : 'normal'; };
function setFeedAmt(amt) {
  const f = curFish(), today = todayISO(); if (feedAmt(f) === amt) return;
  f.feeds = (f.feeds || []).filter(x => x.date < today);
  if (feedAmt(f) !== amt) f.feeds.push({date: today, amt});
  if (!f.feeds.length) delete f.feeds;
  save(); renderFish();
  const on = $('fishView').querySelector('.fdjars [aria-pressed="true"]'); if (on) on.focus({preventScroll: true});
}
// How much faster (or, below zero, slower) than the species this fish has been growing, in %, by its own lengths.
const ownPace = A => Math.round((A.map.k * A.pace(A.obs[A.obs.length - 1].e) / A.sp.k - 1) * 100);
function statJarPic(rows) {   // a jar of food with one to three rows of pellets
  return `<svg viewBox="0 0 84 47" aria-hidden="true"><rect x="24" y="10" width="36" height="35" rx="7" fill="var(--sky)"/>${[39, 30, 21].slice(0, rows).map(y => [33, 42, 51].map(x => `<circle cx="${x}" cy="${y}" r="4.4" fill="#e88a4e" stroke="var(--card)" stroke-width="1.3"/>`).join('')).join('')}<g fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round"><rect x="24" y="10" width="36" height="35" rx="7"/><path d="M22 4h40v6H22z"/></g></svg>`;
}
const feedYear = ({A, now}, years) => Math.max(now, A.map.Linf * (1 - Math.exp(-A.map.k * (A.map.a0 + A.gNow + years))));   // length after so many years at the normal pace
// The ? beside "How much you feed": what the three amounts mean, how they change the numbers, and how sure that is.
function feedInfo(btn) {
  if ($('feedov')) return;   // already open: a quick second tap
  const f = curFish(), F = fishFacts(f), {A, now} = F, name = esc(f.name), pct = k => Math.round(Math.abs(FEED_PACE[k] - 1) * 100) + '%';
  const W = 330, H = 150, x = m => 8 + m / 12 * 214, ends = FEED_AMTS.map(([k]) => feedYear(F, FEED_PACE[k])), span = Math.max(ends[2] - now, ends[2] * .02), y = cm => 124 - (cm - now) / span * 104;
  const tagY = ends.map(cm => y(cm) + 4); tagY[2] = Math.min(tagY[2], tagY[1] - 16); tagY[0] = Math.max(tagY[0], tagY[1] + 16);
  const lift = Math.max(0, 12 - tagY[2]);
  const chart = `<svg class="fdchart" viewBox="0 ${-lift} ${W} ${H + lift}" role="img" aria-label="${FEED_AMTS.map(([, n], i) => `${n} ${fl(ends[i])}`).join(', ')} in a year"><path class="lb" d="M8 128H222"/>${FEED_AMTS.map(([k, n], i) => `<path class="f${k}" d="${Array.from({length: 25}, (_, j) => (j ? 'L' : 'M') + x(j / 2).toFixed(1) + ' ' + y(feedYear(F, FEED_PACE[k] * j / 24)).toFixed(1)).join('')}"/><text class="t${k}" x="231" y="${tagY[i].toFixed(1)}">${n} ${fl(ends[i])}</text>`).join('')}<circle cx="8" cy="${y(now).toFixed(1)}" r="5"/><text class="lm" x="2" y="145">Now, ${fl(now)}</text><text class="lm" x="222" y="145" text-anchor="end">In a year</text></svg>`;
  const row = (i, text, pace) => `<div class="fdwhat">${statJarPic(i + 1)}<div><em>${pace}</em><b>${FEED_AMTS[i][1]}</b><small>${text}</small></div></div>`;
  const ov = document.createElement('div'); ov.className = 'shareov'; ov.id = 'feedov';
  ov.innerHTML = `<div class="sharedlg feeddlg" role="dialog" aria-modal="true" aria-labelledby="feed_h" tabindex="-1"><div class="pickhead"><h2 id="feed_h">How much you feed</h2><button type="button" class="btn small">Close</button></div><div class="fdscroll" tabindex="0" role="region" aria-labelledby="feed_h">
    ${row(0, 'Less than it would eat, or meals skipped now and then.', pct('light') + ' slower')}${row(1, 'What it eats in 2 to 3 minutes, on its feeding days.', 'usual pace')}${row(2, 'As much as it will take, or extra meals.', pct('heavy') + ' faster')}
    <h3>How it is worked out</h3><p>Fish grow fast when young, then slow down near adult size. The app fits that curve to the lengths you log. Feeding changes how fast ${name} moves along it:</p>${chart}
    <p>So in a year, Light gives about <b>10 months</b> of growth, and Heavy only about <b>2 weeks</b> extra. The app keeps the adult size the same.</p>
    <h3>How sure is it?</h3><p><b>The ${pct('light')} and ${pct('heavy')} are our own careful guesses</b>, not measured numbers. In a <a href="https://www.scielo.br/j/rbz/a/Gr3LBJ8GnmxGk78jhkbfzYB/?lang=en" target="_blank" rel="noopener">12-week angelfish study</a>, the least food slowed growth, but the most food did no better than the middle amount. That is why Heavy adds so little here.</p>
    <p>Your own lengths beat any of this. Log one every month or so.</p>
    <details><summary>Show the formula</summary><code>length = adult &times; (1 &minus; e<sup>&minus;k &times; age</sup>)</code><p>For ${name}: adult ${fl(A.map.Linf)}, k ${A.map.k.toFixed(2)} a year. Light multiplies k by ${FEED_PACE.light} and Heavy by ${FEED_PACE.heavy}, from the day you choose it.</p></details></div></div>`;
  const shut = () => { ov.remove(); document.body.style.overflow = ''; popDone(); const b = btn.isConnected ? btn : $('fishView').querySelector('.askq'); if (b) b.focus({preventScroll: true}); };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.pickhead .btn')) shut(); });
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); shut(); }
    else if (e.key === 'Tab') {   // keep keyboard focus inside the popup
      const all = [...ov.querySelectorAll('button, a, summary, .fdscroll')], i = all.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); all[all.length - 1].focus(); } else if (!e.shiftKey && i === all.length - 1) { e.preventDefault(); all[0].focus(); }
    }
  });
  document.body.appendChild(ov); document.body.style.overflow = 'hidden'; popOpened(shut); ov.querySelector('.feeddlg').focus({preventScroll: true});
}
function feedJars(f, F) {   // a year from now at each amount, all from today's size
  const {A, now} = F, amt = feedAmt(f), shown = v => +fl(v).split(' ')[0];
  const year = p => feedYear(F, p);
  const whole = shown(year(FEED_PACE.light)) - shown(now) >= 1 && shown(year(FEED_PACE.heavy)) >= 10;   // all three tiles are rounded alike
  const more = v => { const d = shown(v) - shown(now); return '+' + (d > 0 ? (whole ? Math.round(d) : +d.toFixed(1)) + ' ' + unit : v - now < .05 ? '0 ' + unit : fl(v - now)); };
  const own = A.obs.length > 1 && Math.abs(ownPace(A)) >= 5 ? `<b>${esc(f.name)}</b> is growing about <b>${Math.abs(ownPace(A))}% ${ownPace(A) > 0 ? 'faster' : 'slower'}</b> than the species average. ` : '';
  return `<div class="fdhrow"><h3 class="fdh">How much you feed</h3><button type="button" class="askq" onclick="feedInfo(this)" aria-label="What light, normal and heavy mean" title="What these mean"><i aria-hidden="true">?</i></button></div><div class="fdjars">${FEED_AMTS.map(([k, name], i) => `<button type="button" aria-pressed="${k === amt}" onclick="setFeedAmt('${k}')"><b>${name}</b>${statJarPic(i + 1)}<strong>${more(year(FEED_PACE[k]))}</strong><em>growth<br>in a year</em></button>`).join('')}</div>
      <p class="fdpath"><b>${fl(now)}</b> now &rarr; about <b>${fl(year(FEED_PACE[amt]))}</b> in a year</p>
      ${amt === 'heavy' ? '<p class="fdwarn">Extra food dirties the water and can make fish fat. Take out leftovers and keep up the water changes.</p>' : ''}
      <p class="hint">${own}${A.obs.length ? 'These sizes use the lengths you logged. Keep logging to see what your feeding really does.' : 'Rough estimates. Log a length now and then to fit them to your own fish.'}</p>`;
}
function fedToday() { const f = curFish(); f.lastFed = todayISO(); save(); renderFish(); }
const curFish = () => DB.fish.find(x => x.id === DB.sel);

// ----- Travelling through time: from the day you got the fish to fully grown -----
// The slider runs 0 to 1000. The left part is the past; the rest is the future, with more room for the near months.
function travel(F) {
  const {A} = F, got = Math.max(0, A.eNow * 12);
  const toGrown = (-Math.log(.03) / A.map.k - (A.map.a0 + A.gNow)) * 12 / A.pNow;
  // it ends when the fish is about full size (20 years at most), or two years on for one that already is
  return {got, toGrown, H: toGrown < 1 ? 24 : Math.min(240, Math.round(toGrown)), u0: got < .5 ? 0 : 180};
}
const uToM = (u, T) => u < T.u0 ? -T.got * (1 - u / T.u0) : T.H * Math.pow((u - T.u0) / (1000 - T.u0), 2);
const mToU = (m, T) => m < 0 ? T.u0 * (1 + m / T.got) : T.u0 + (1000 - T.u0) * Math.sqrt(m / T.H);
const spanWords = m => m < 1 ? `${Math.max(1, Math.round(m * 4.345))} week${Math.round(m * 4.345) > 1 ? 's' : ''}` : monthWords(m);
// Everyday things to picture a length by (upper limit in cm, then the thing).
const LIKE = [[2, 'a fingernail'], [3.5, 'a coin'], [6, 'a paperclip'], [9, 'a lipstick'], [12, 'a crayon'], [16, 'a pen'], [23, 'a banana'],
  [34, 'a school ruler'], [50, 'a forearm'], [72, 'a tennis racket'], [95, 'a baseball bat'], [140, 'a golf club']];
const LIKE_DISC = [[10, 'a coaster'], [16, 'a CD'], [23, 'a side plate'], [29, 'a dinner plate'], [34, 'a vinyl record'], [40, 'a steering wheel'], [47, 'an extra-large pizza'], [57, 'a trash can lid'], [75, 'a bike wheel']];   // across a ray's disc
const sizeLike = (cm, sp) => 'Size of ' + ((isDisc(sp) ? LIKE_DISC : LIKE).find(x => cm < x[0]) || [0, isDisc(sp) ? 'a round table' : 'a grown-up'])[1];

function heroState(F, T) {
  const m = heroM, end = m >= T.H - .01, start = m < 0 && m <= -T.got + .05;
  const cm = end ? Math.max(F.now, F.A.map.Linf) : start ? F.A.L0 : m === 0 ? F.now : m < 0 ? F.at(m) : Math.max(F.now, F.at(m));
  const label = end ? (T.toGrown < 1 ? 'Full-grown' : `${T.toGrown < 60 ? monthWords(T.toGrown) : `${Math.round(T.toGrown / 12)} years`} (full-grown)`) : start ? 'The day you got it' : m === 0 ? 'Today' : m < 0 ? `${spanWords(-m)} ago` : `In ${spanWords(m)}`;
  const months = Math.max(0, (F.age + m / 12) * 12);
  const [unitWord, ageNum] = end ? ['Age', 'Adult'] : months < 1 ? ['Week', Math.max(1, Math.round(months * 4.345))] : months < 36 ? ['Month', Math.round(months)] : ['Year', (months / 12).toFixed(1).replace(/\.0$/, '')];
  const gain = Math.max(0, F.at(m + 1) - F.at(m)) / cm, share = cm / F.A.map.Linf;
  const pace = end ? 'Fully grown' : share > .93 ? 'Nearly full size' : gain > .07 ? 'Growing fast' : gain > .02 ? 'Growing steadily' : 'Growing slowly';
  return {m, cm, label, unitWord, ageNum, pace, exact: m === 0 && F.last && cm === F.last.L || start};
}
function moveHero(d) {
  const f = curFish(), T = travel(fishFacts(f)), far = d > 0 ? heroM : heroM - .5;
  const step = far < 12 ? 1 : far < 36 ? 3 : 12;
  let m = Math.round(heroM) + d * step;
  if ((heroM > 0 && m < 0) || (heroM < 0 && m > 0)) m = 0;
  heroM = Math.max(-T.got, Math.min(T.H, m)); drawHero();
}
function slideHero(u) {
  const T = travel(fishFacts(curFish()));
  heroM = Math.abs(u - T.u0) < 12 ? 0 : uToM(Math.max(0, Math.min(1000, u)), T); drawHero();
}
// A little sea grass in the bottom corners of the tank, in the same size blocks as the fish.
function drawWeeds(cv, width) {
  const S = 4, room = Math.max(60, width - 26), w = Math.floor(room / S), h = 24;
  cv.width = w; cv.height = h; cv.style.width = room + 'px'; cv.style.height = h * S + 'px';
  const c = cv.getContext('2d');
  [[2, 21, 2.4, TK_C.weedFar], [10, 8, .4, TK_C.weedFar], [w - 4, 16, 1.2, TK_C.weedFar], [6, 14, 1.6, TK_C.weed], [w - 9, 10, .6, TK_C.weed]].forEach(([x, tall, sway, cols]) => {
    for (let y = 0; y < tall; y++) {   // two blocks wide, one at the tip, leaning more the higher it gets
      const at = x + Math.round(Math.sin(y / 5.5 + sway) * y / tall * 2.4), thick = y > tall * .72 ? 1 : 2;
      c.fillStyle = cols[Math.floor(y / 2) % 2]; c.fillRect(at, h - 1 - y, thick, 1);
      if (cols[2] && thick === 2) { c.fillStyle = cols[2]; c.fillRect(at + 1, h - 1 - y, 1, 1); }
    }
  });
}
function drawHero() {
  const f = curFish(); if (!$('hero') || !f) return;
  const F = fishFacts(f), T = travel(F), s = heroState(F, T), {A, sp} = F, Linf = Math.max(F.now, A.map.Linf);
  $('h_unit').textContent = s.unitWord; $('h_age').textContent = s.ageNum;
  $('h_like').textContent = sizeLike(s.cm, sp); $('h_pace').textContent = s.pace;
  $('h_len').textContent = `${s.exact ? '' : '\u2248 '}${fl(s.cm)}`; $('h_full').textContent = `of ${fl(Linf)} adult size`;
  // the fish grows with time: full width of the stage at adult size
  const box = spriteBox(lookOf(sp, 1e6, f.sex)), stage = $('h_stage'), maxW = Math.min((stage.clientWidth || 320) - 8, 160 * box.w / box.h);
  const w = Math.round(maxW * (.36 + .64 * Math.sqrt(Math.min(1, s.cm / Linf))));
  const look = lookOf(sp, s.cm, f.sex), own = spriteBox(look);   // fry until it has grown out of looking like one, so it changes as you drag
  const cv = $('h_fish'), bmp = fishBitmap(look, w < own.w ? w : own.w);
  cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0); cv.style.width = w + 'px';
  drawWeeds($('h_weeds'), $('hero').clientWidth);
  $('hero').querySelector('.tmurk').style.opacity = s.m === 0 && F.link ? waterState(F.link.T).murk : 0;   // cloudy water is about today only
  // the time control
  const u = Math.round(mToU(s.m, T)), sl = $('h_sl');
  sl.value = u; sl.style.setProperty('--pct', u / 1000); sl.setAttribute('aria-valuetext', `${s.label}, ${fl(s.cm)}`);
  $('h_when').textContent = s.m === 0 ? 'Today \u00b7 drag through time' : s.label;
  $('h_prev').disabled = s.m <= -T.got + .05; $('h_next').disabled = s.m >= T.H - .01;
  $('hero').setAttribute('aria-label', `${f.name}, ${s.label.toLowerCase()}, ${fl(s.cm)} long`);
  // the same moment in the tank, with a hand or a person beside it
  const G = F.G, ahead = Math.max(0, s.m);
  const fits = G ? G.fits(ahead) : adequate(A.tank, s.cm, f.count, sp), pill = $('fk_fit'), up = fits ? null : nextTankAt(F, f, s);
  const swim = G ? G.gs.map(g => g.linked && g.linked.id === f.id ? {sp, Lcm: s.cm, n: f.count, sex: f.sex} : {sp: g.sp, Lcm: g.at(ahead), n: g.n, sex: g.sex}) : [{sp, Lcm: s.cm, n: f.count, sex: f.sex}];
  paintTank($('fk_cv'), A.tank, swim, false, up, true);
  pill.className = 'pill ' + (fits ? 'ok' : 'bad');
  pill.textContent = fits ? (s.m === 0 ? 'Fits today' : 'Still fits') : (s.m === 0 ? 'Too small today' : 'Too small by then');
  const line = $('fk_up');
  line.className = 'upline' + (up ? ' on' : '');
  line.innerHTML = !up ? '<b>No upgrade needed at this size</b>'
    : `<b>${up.custom ? `Upgrade to a custom tank or pond, about ${volTxt(up.gal)}` : `Upgrade to ${volTxt(up.gal)} tank`}</b><small>${fp(up.l, up.w)} base &middot; shown as the dashed outline</small>`;
  const ref = Math.max(A.tank.l, up ? up.l : 0) < 32 ? `an adult hand (${unit === 'cm' ? '19 cm' : '7 in'})` : `a ${unit === 'cm' ? '170 cm' : '67 in'} person`;
  $('fk_cap').innerHTML = `${esc(tn(A.tank))} &middot; ${esc(tkDims(A.tank))}<small>${drawnH(A.tank) > A.tank.h ? 'Length and fish' : 'Drawn'} to scale beside ${ref}</small>`;
  $('fk_cv').setAttribute('aria-label', `${f.name} at ${fl(s.cm)} in the ${tn(A.tank)}, next to ${ref}${up ? `. Upgrade to ${volTxt(up.gal)}` : ''}`);
}
// The tank to move up to at this moment: the smallest bigger one that still fits a few months on, else a custom one for the adult.
function nextTankAt(F, f, s) {
  const {A, sp} = F, soon = Math.max(s.cm, F.at(s.m + BUFFER_MONTHS));
  if (F.G) {   // room for everyone in the tank
    const m = Math.max(0, s.m), later = F.G.need(m + BUFFER_MONTHS);
    const room = nd => LADDER.find(t => t.gal > A.tank.gal && F.G.fitsIn(t, nd));
    return room(later) || room(F.G.need(m)) || {custom: true, gal: later.vol, l: later.l, w: later.w, h: Math.max(18, Math.min(48, later.vol * 231 / (later.l * later.w)))};
  }
  const fit = L => LADDER.find(t => t.gal > A.tank.gal && adequate(t, L, f.count, sp));
  const t = fit(soon) || fit(s.cm);
  if (t) return t;
  const Lin = Math.max(s.cm, A.map.Linf) / 2.54, l = sp.length_multiplier * Lin, w = sp.width_multiplier * Lin, gal = volNeeded(Lin, f.count);
  return {custom: true, gal, l, w, h: Math.max(18, Math.min(48, gal * 231 / (l * w)))};
}
// Dragging sideways on the big fish also travels through time.
function wireHero() {
  const hero = $('hero'), sl = $('h_sl'); let from = null;
  sl.addEventListener('input', () => slideHero(+sl.value));
  // with a mouse the tank itself can be dragged too; a finger on it swipes to the next tab
  hero.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.target.closest('button')) { from = {x: e.clientX, u: +sl.value}; hero.setPointerCapture(e.pointerId); } });
  hero.addEventListener('pointermove', e => { if (from && Math.abs(e.clientX - from.x) > 4) slideHero(from.u + (e.clientX - from.x) * 1000 / hero.clientWidth); });
  ['pointerup', 'pointercancel'].forEach(k => hero.addEventListener(k, () => { from = null; }));
}
wireSwipe();
window.addEventListener('resize', () => { if ($('hero') && $('fishView').offsetParent) drawHero(); });

function logCard(f) {
  const sp = SP.find(s => s.id === f.speciesId), disc = isDisc(sp);
  return `<div class="card" id="logcard"><h2>Log a ${lenWord(sp).toLowerCase()}</h2>
    <div class="grid"><div><label for="lg_date">Date</label><input type="date" id="lg_date" max="${todayISO()}" value="${todayISO()}"></div>
    <div><label for="lg_size">${lenWord(sp)} (${unit})</label><input type="number" id="lg_size" min="0.5" step="0.1"></div>
    <div class="row"><button class="btn primary" onclick="addMeasurement()">Add ${disc ? 'width' : 'length'}</button><button type="button" class="btn" onclick="toggleLog()">Cancel</button></div></div><div class="hint" id="lg_msg"></div>
    <p class="hint">${disc ? 'Measure across the widest part of the disc, without the tail. ' : ''}Measure every 4 to 6 weeks. Each one tunes the prediction to your fish.</p></div>`;
}
function toggleLog() {
  logOpen = !logOpen; renderFish();
  if (logOpen) { $('logcard').scrollIntoView({block: 'center'}); $('lg_size').focus({preventScroll: true}); }
}
// The feeding bar on the overview: what is due, with one tap to log it. The left part opens the Care tab.
function feedDock(f) {
  const d = feeding(f), on = d.next.toLowerCase(), rule = d.rule[0].toUpperCase() + d.rule.slice(1);
  const title = !d.every ? 'No feeding schedule yet' : d.auto ? 'Feeding is logged for you' : d.since === 0 ? 'Fed today' : d.next === 'Today' ? `Feed ${esc(f.name)} today` : `Next feed ${on}`;
  const note = !d.every ? 'Choose one in Care.' : `${rule}.` + (!d.auto && d.since !== 0 && f.lastFed ? ` Last fed ${d.since === 1 ? 'yesterday' : daysTxt(d.since) + ' ago'}.` : '');
  return `<div class="dock feeddock"><button type="button" class="dkgo" onclick="setFishTab('care')"><span class="n" aria-hidden="true">${pixelPic(FOOD_ART[foodPic(d.care.foods[0])])}</span><span><b>${title}</b><small>${note}</small></span></button>
    ${!d.every || d.auto ? '' : `<button type="button" class="plus fed" onclick="fedToday()" aria-label="${d.since === 0 ? 'Fed today' : 'Mark as fed'}" ${d.since === 0 ? 'disabled' : ''}>${d.since === 0 ? '&#10003;' : 'Fed'}</button>`}</div>`;
}
function measureDock(F, f) {
  const lastDate = F.last ? F.last.date : f.acquired, due = isoDate(lastDate); due.setDate(due.getDate() + 35);
  const guess = guessed(f), days = guess ? 0 : Math.round((due - isoDate(todayISO())) / DAY);
  return `<button type="button" class="dock" onclick="toggleLog()" aria-expanded="${logOpen}"><span class="n">${days > 0 ? days : '!'}</span>
    <span><b>${days > 0 ? 'Next measurement' : 'Time to measure'}</b><small>${days > 0 ? `${showDate(localISO(due))} &middot; in ${days} day${days === 1 ? '' : 's'}` : guess ? 'The length so far is a guess' : `Last one ${showDate(lastDate)}`}. Tap to log a ${lenWord(F.sp).toLowerCase()}.</small></span>
    <span class="plus" aria-hidden="true">${logOpen ? '&times;' : '+'}</span></button>`;
}

// Which tank the fish is in and who shares it.
function tankmates(f, F) {
  if (isSample(f)) return '';
  const move = t => `<button type="button" class="btn small" onclick="moveAsk('${f.id}', this)">${t}</button>`;
  if (!F.link) return `<div class="matesrow"><p class="tankmates">Not in a tank yet</p>${move('Choose a tank')}</div>`;
  const others = F.link.T.fish.map(e => DB.fish.find(x => x.id === e.fishId)).filter(x => x && x.id !== f.id);
  const list = others.map(x => `${esc(x.name)}${x.count > 1 ? ` &times; ${x.count}` : ''}`).join(', ');
  return `<div class="matesrow"><p class="tankmates"><b>${esc(F.link.T.name)}</b> &middot; ${others.length ? 'with ' + list : 'on its own'} &middot; <button type="button" class="linkbtn" onclick="openTank('${F.link.T.id}')">Open tank</button></p>${move('Move')}</div>`;
}
const tile = (label, pic, note, go) => `<${go ? `button type="button" onclick="${go}"` : 'div'} class="mini tile"><small>${label}</small><span class="tv">${pic}</span><em>${note}</em></${go ? 'button' : 'div'}>`;

// The right-hand door of the cabinet: how long the tank still lasts.
function upgradeDoor({need, q}, go = "setFishTab('tank')") {
  const [label, big, note, cls] = !need ? ['Tank upgrade', 'Not needed', q.p10 < 1e8 ? 'but borderline' : 'big enough for life', ' calm'] : q.p50 <= 0 ? ['Upgrade tank', 'Now', 'already too small', ' now']
    : ['Upgrade tank in', countdown(q.p50), `around ${dateAt(q.p50)}`, ''];
  return `<button type="button" class="door up${cls}" onclick="${go}"><small>${label}</small><b>${big}</b><em>${note}</em>${icon('up')}</button>`;
}

function homeView(f, F) {
  const {A, now} = F;
  const used = F.link ? (F.fitsNow ? Math.round(100 * F.space / A.tank.gal) : null) : A.Lc > 0 ? Math.round(100 * now / A.Lc) : null;
  return `<div class="hero intank" id="hero" role="group">
      <i class="twater"></i><i class="tbeam"></i><canvas class="weeds" id="h_weeds" aria-hidden="true"></canvas>${bubbles()}<i class="tlid"></i><i class="tlamp"></i><i class="tfeet"></i>
      <div class="hwhen"><small id="h_unit"></small><b id="h_age"></b></div>
      <div class="hpills"><span class="pill white" id="h_like"></span><span class="pill deep" id="h_pace"></span></div>
      <div class="hstage" id="h_stage"><canvas id="h_fish" aria-hidden="true"></canvas></div>${murkLayer(F.link && F.link.T)}${shareBtn('fish', 'Share a growth card')}
      <div class="cab"><button type="button" class="door" onclick="setFishTab('growth')"><small>${lenWord(F.sp)}</small><b id="h_len"></b><em id="h_full"></em>${icon('up')}</button>${upgradeDoor(F)}</div></div>
    <div class="timebar"><button type="button" id="h_prev" aria-label="Earlier" onclick="moveHero(-1)">&minus;</button>
      <div><span id="h_when" aria-live="polite"></span><input type="range" id="h_sl" min="0" max="1000" aria-label="Travel through time"></div>
      <button type="button" id="h_next" aria-label="Later" onclick="moveHero(1)">+</button></div>
    ${sexRow(f)}
    <div class="card tankcard"><div class="tchead"><h2>In its tank</h2><span class="pill" id="fk_fit"></span></div>
      ${tankmates(f, F)}
      <div class="tankpic"><canvas id="fk_cv" role="img"></canvas></div><div class="upline" id="fk_up" aria-live="polite"></div><div class="tankcap" id="fk_cap"></div></div>
    ${feedDock(f)}
    ${measureDock(F, f)}
    ${logOpen ? logCard(f) : ''}
    <div class="duo">${tile('Tank room used', `${statPiePic(used === null ? 2 : used / 100)}<b>${used === null ? 'None' : used > 100 ? 'Over' : used + '%'}</b>`, used === null ? 'too small for it' : F.link ? `${volTxt(roundVol(F.space))} of ${volTxt(A.tank.gal)}` : 'fits up to ' + fl(A.Lc))}
      ${tile('Growth rate', statGrowPic('+' + fl(F.rate)), 'a month, estimated', "setFishTab('growth')")}</div>`;
}

// The plan for a fish you already have: it starts in its current tank and follows the fitted growth.
function fishPlan(f, F) {
  const {A, now, q, need} = F, sp = {...F.sp, sex: f.sex, k: A.map.k * A.pNow, L_inf_cm: A.map.Linf};
  const curves = {mid: makeCurve(sp, now, SCEN.mid), fast: makeCurve(sp, now, SCEN.fast), slow: makeCurve(sp, now, SCEN.slow)};
  const fits = F.fitsNow && (!need || q.p50 > 0);
  const own = !fits ? null : {tank: A.tank, own: true, start: 0, end: need ? q.p50 : null, endFast: need ? q.p10 : null, endSlow: need && q.p90 < 1e8 ? q.p90 : null};
  return {sp, P: planSteps(curves, f.count, sp, own)};
}
function showOptions() { $('tankopts').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }

function tankView(f, F) {
  const {A, sp, now, step, longest, need, q, last} = F;
  const Lin = A.map.Linf / 2.54;
  const row = (ic, title, sub, val) => `<div class="srow"><i class="ico">${icon(ic)}</i><div><b>${title}</b><small>${sub}</small></div><em>${val}</em></div>`;
  let due;
  if (!need) due = `<small>Next upgrade</small><h3>Not needed</h3><small class="red">${q.p10 < F.inf ? 'Borderline for an adult' : 'Big enough for life'}</small>`;
  else if (q.p50 <= 0) due = `<small>Bigger tank needed</small><h3>Now</h3><small class="red">${step ? volTxt(step.gal) + ' or more' : 'Custom tank or pond'}</small>`;
  else due = `<small>Bigger tank needed by</small><h3>${dateAt(q.p50)}</h3><small class="red">${q.p50 <= 4 ? Math.round(q.p50 * 30.44) + ' days' : monthWords(q.p50)} to go</small>`;
  const report = `<div class="sheet"><div class="shead"><span>${esc(f.name)} today</span><span>${showDate(todayISO())}</span></div>
      <div class="due"><div class="shead"><span>Next upgrade</span><span>${volTxt(A.tank.gal)} now</span></div>
        <div class="duebody"><div>${due}</div><canvas id="due_cv" aria-hidden="true"></canvas></div></div>
      ${need && step ? `<button type="button" class="ask" onclick="showOptions()"><i class="ico">${icon('tank')}</i>See tank options<span class="plus" aria-hidden="true">&raquo;</span></button>` : ''}
      ${row('ruler', lenWord(sp), last ? 'Last logged ' + showDate(last.date) : 'Estimated from its starting size', fl(now))}
      ${row('tank', 'Tank', 'Current home', volTxt(A.tank.gal))}
      ${F.G ? row('fish', 'Tankmates', 'Counted in the dates above', F.G.gs.reduce((a, g) => a + g.n, 0) - f.count) : row('fish', 'Tank limit', 'Longest fish it can hold', A.Lc > 0 ? fl(A.Lc) : 'None')}
      ${row('need', 'Needs today', `At least a ${fp(sp.length_multiplier * now / 2.54, sp.width_multiplier * now / 2.54)} base`, volTxt(F.G ? F.space : volNeeded(now / 2.54, f.count)))}
      ${row('up', 'Adult needs', F.G ? 'Everyone, fully grown' : 'When fully grown', volTxt(F.G ? F.G.peak.vol : volNeeded(Lin, f.count)))}</div>`;

  const option = (t, id, flag) => { const l = F.lasts(t); return `<div class="card opt${flag ? ' best' : ''}">${flag ? `<span class="flag">${flag}</span>` : ''}<canvas id="${id}" aria-hidden="true"></canvas>
    <div><b>${tn(t)}</b><span>${fp(t.l, t.w)}<br>${l === null ? 'big enough for life' : 'lasts to about ' + dateAt(l)}<br>rough price ${usd(t.cost)}</span></div></div>`; };
  let next = '';
  if (need && step) next = `<h2 class="sect" id="tankopts">Your next tank</h2>` + (longest === step ? option(step, 'op_long', 'RIGHT SIZE') : option(longest, 'op_long', 'LASTS LONGEST') + option(step, 'op_step', ''));
  else if (need) next = `<h2 class="sect" id="tankopts">Your next tank</h2><div class="card">Nothing on the list is big enough. Plan a custom tank or an indoor pond.</div>`;
  let road = '';
  if (need && step) {
    const a = Math.max(0, q.p50), b = F.lasts(longest);
    const share = [Math.max(2, a), b === null ? 14 : Math.max(4, b - a), 6];
    const tot = share[0] + share[1] + (b === null ? 0 : share[2]);
    road = `<h2 class="sect">Roadmap</h2><div class="road"><div style="flex:${Math.max(share[0] / tot, .2)}">${volTxt(A.tank.gal)}</div><div style="flex:${Math.max(share[1] / tot, .3)}">${volTxt(longest.gal)}</div>${b === null ? '' : `<div style="flex:.28">Bigger</div>`}</div>
      <div class="when"><span>today</span><span>${a > 0 ? dateAt(a) : 'now'}</span><span>${b === null ? 'for life' : dateAt(b)}</span></div>`;
  }
  const forever = `<div class="card forever"><h2>Forever home</h2><p>Fully grown, about ${fl(A.map.Linf)}: at least <b>${volTxt(volNeeded(Lin, f.count))}</b> with a ${fp(sp.length_multiplier * Lin, sp.width_multiplier * Lin)} base, by this app's sizing rule.${f.speciesId === 'red-tail-catfish' ? ' Seriously Fish says about ' + volTxt(10368 / L_PER_GAL) + '.' : ''}</p></div>`;

  // the growth graph and the tank cards
  const plan = fishPlan(f, F), P = plan.P, m90 = Math.max(0, (-Math.log(.1) / P.mid.k - P.mid.a0) * 12);
  let T = Math.min(120, Math.max(24, Math.ceil(m90 * 1.15 / 6) * 6));
  const ends = P.steps.map(s => s.end).filter(e => e != null);
  if (ends.length) T = Math.min(120, Math.max(T, Math.ceil(Math.max(...ends) * 1.2 / 6) * 6));
  const graph = `<div class="card"><h2>Growth and tank timeline</h2>${chart(P, plan.sp, T, 'Now')}
      <div class="legend"><span><i style="background:var(--accent)"></i>Predicted ${lenWord(F.sp).toLowerCase()}</span><span><i style="background:var(--band)"></i>Slower to faster growth</span><span><i style="background:var(--shade);border:1px solid var(--line)"></i>Tank adequate</span></div></div>`;
  const tanks = `<div class="card"><h2>Your tanks, in order</h2><div class="tlwrap"><div class="tline" tabindex="0" aria-label="Tank steps from now to adult, left to right">${fishTimelineRows(f, plan)}</div></div>
      ${P.steps.length > 1 ? '<p class="hint tlswipe">Swipe sideways to follow the steps &rarr;</p>' : ''}
      <p class="hint">Each fish is drawn at the size it will be when that tank is outgrown.${F.G ? ` The graph and the later steps are sized for ${esc(f.name)} alone.` : ''}</p></div>`;

  const lk = F.link;
  const home = isSample(f) ? '' : `<div class="wide"><label for="st_home">Which tank</label><select id="st_home" onchange="setHome(this.value)">${lk ? '' : '<option value="" selected>Not in a tank yet</option>'}${ownTanks().map(t => `<option value="${t.id}" ${lk && lk.T === t ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}${lk && lk.T.fish.length === 1 ? '' : '<option value="__new">+ New tank</option>'}${lk ? '<option value="">Take it out of the tank</option>' : ''}</select></div>`;
  const settings = `<div class="card"><h2>Tank settings</h2><div class="grid">
      ${home}
      <div class="wide"><label for="st_tank">Tank size</label><select id="st_tank" onchange="settingsTank('fish', this.value)">${tankOptions(f.tank)}</select></div>
      <div class="wide-m"><label for="st_count">How many of this kind</label><input type="number" id="st_count" min="1" max="999" value="${f.count}" onchange="updateFish('count', this.value)"></div>
      ${customDimsHTML('st', f.tank === CUSTOM ? f.custom : null, "saveCustom('fish')")}
      ${lk ? `<div class="row" style="align-items:end"><button type="button" class="btn" onclick="openTank('${lk.T.id}')">Open tank</button></div>` : ''}</div>
      ${F.G ? `<p class="hint">Changing the size changes ${esc(lk.T.name)} for every fish in it.</p>` : ''}</div>`;
  const lives = tankmates(f, F);
  return (lives && `<div class="card livesin"><h2>Lives in</h2>${lives}</div>`) + report + settings + next + road + forever + tanks + graph;
}
// The cards are built by the same code as Before you buy, which reads what it needs from upCtx.
function fishTimelineRows(f, plan) {
  const {sp, P} = plan, adultIn = P.mid.Linf / 2.54, gal = Math.max(10, Math.round(volNeeded(adultIn, f.count) / 5) * 5);
  const l = sp.length_multiplier * adultIn, w = sp.width_multiplier * adultIn;
  upCtx = {P, sp, n: f.count, mid: P.mid, mine: true, mega: {gal, l, w, h: Math.max(18, Math.min(48, gal * 231 / (l * w))), label: 'custom'}};
  return P.steps.map((s, i) => row(s, i)).join('');
}

// ---------- little pictures for the habit boxes (pixel art, 16 x 16) ----------
const HABIT_INK = {k: '#17262f', w: '#ffffff', g: '#8fa0a8', G: '#5b6d76', s: '#dcc48c', S: '#a98f5a', b: '#3f9fe0', B: '#a8dcf8', o: '#f28c28', y: '#f7c43d', r: '#e0492f', n: '#55bd6a', N: '#2e8049', m: '#7d4f2b', M: '#b57d49', p: '#f2778f', P: '#c94d68'};
const HABIT_ART = {
  saw: ['................', '................', '................', '..k....k....k...', '.kwk..kwk..kwk..', '.kwwk.kwwk.kwwk.', '.kwwwkkwwwkkwwwk', 'kkkkkkkkkkkkkkkk', 'kggggggggggggggk', 'kgGggGggGggGggGk', 'kGGGGGGGGGGGGGGk', '.kkkkkkkkkkkkkk.', '................', '................', '................', '................'],
  rocks: ['................', '................', '......kkkk......', '.....kgggwk.....', '....kggggggk....', '....kggggGGk....', '..kkkGGGGGkkkk..', '.kssskkkkkkgggk.', 'ksssssk..kgggwgk', 'ksssSSk..kggGGGk', '.kkkkk....kkkkk.', 'SsSssSsSsssSsSsS', 'sSsssSssSsSssSss', '................', '................', '................'],
  meal: ['................', 'g.g.g.......ggg.', 'g.g.g......gwwgg', 'g.g.g......gwggg', 'ggggg......ggggg', '.ggg........ggg.', '..g...oo.....g..', '..g.o.oooo...g..', '..g.ooooowk..g..', '..g.ooooooo..g..', '..g.o.yyyy...g..', '..g...yy.....g..', '..g..........g..', '..g..........g..', '................', '................'],
  filter: ['................', '.....kkkkkk.....', '.....kGGGGk.....', '..kkkkkkkkkkkk..', '..kggggggggggk..', '..kgkkkkkkkkgk..', '..kggggggggwgk..', '..kgkkkkkkkkgk..', '..kggggggggggk..', '..kkkkkkkkkkkk..', '....kBk....bb...', '....kBk..b......', '....kBk.....bb..', '....kBk...b.....', '....kkk.........', '................'],
  heater: ['................', '.....kkkkkk.....', '.....kGGGGk.....', '.....kkkkkk.....', '.....kBwBBk..y..', '..y..kBrrBk.y...', '...y.krrBBk.....', '.....kBrrBk.....', '.....kBkrrk.yy..', '..yy.krrkBk.....', '.....kBrrBk.....', '....ykBBrrk.....', '...y.kBrrBky....', '.....kBBBBk.....', '......kkkk......', '................'],
  lid: ['................', '.........ooo....', '.......ooowko...', '....o.ooooooo...', '....ooooyyy.....', '....o...........', '..b...b.........', 'kkkkkkkkkkkkkkkk', 'kGGGGGGGGGGGGGGk', 'kkkkkkkkkkkkkkkk', 'kBBBBBBBBBBBBBBk', 'kbbbbbbbbbbbbbbk', 'kbbbbbbbbbbbbbbk', 'kssssssssssssssk', 'kkkkkkkkkkkkkkkk', '................'],
  space: ['................', '................', '....o......o....', '...oo......oo...', '..oooooooooooo..', '.oooooooooooooo.', '..oooooooooooo..', '...oo......oo...', '....o......o....', '................', 'g..g..g..g..g..g', 'g..g..g..g..g..g', 'gggggggggggggggg', '................', '................', '................'],
  wood: ['................', '................', '..n..........kk.', '.nnn.kk.....kMk.', '.nNn.kMk...kMmk.', '..N...kMk.kMmk..', '..N....kMkMmk...', '..NkkkkMMMmmkkk.', '.kMMMMMmmMMMMMMk', 'kMmmmMMMMMmmmmMk', '.kkkkmmkkkmmkkk.', '.....kk...kk....', 'sSsssSssSsSsssSs', '................', '................', '................'],
  bubbles: ['................', '.........bbbb...', '........bwwBBb..', '........bwBBBb..', '........bBBBBb..', '.........bbbb...', '...bbb..........', '..bwBBb.........', '..bBBBb....bb...', '...bbb....bwBb..', '..........bBBb..', '.....bb....bb...', '....bwBb........', '.....bb.........', '................', '................'],
  moon: ['................', '.....yyyy.......', '...yyyy......w..', '..yyyy......www.', '.yyyy........w..', '.yyyy...........', 'yyyyy...........', 'yyyyy.......w...', 'yyyyyy..........', '.yyyyyy.....yy..', '.yyyyyyyyyyyyy..', '..yyyyyyyyyyy...', '...yyyyyyyyy....', '.....yyyyy......', '................', '................'],
  snail: ['................', '.....kkkkk......', '...kkMMMMMkk....', '..kMMmmmmMMMk...', '.kMMmMMMMmMMMk..', '.kMmMMmmMMmMMk.k', '.kMmMmMMmMmMMkk.', '.kMmMMmmMMmMk.kk', '.kMMmMMMMmMMkssk', '..kMMmmmmMMksssk', '..kkMMMMMkkssksk', '.kssskkkkkssssk.', 'kssssssssssssk..', '.kkkkkkkkkkkk...', '................', '................'],
  nip: ['................', '................', '................', '..............rr', '..............rr', '....kkkk......rr', 'kk.kooook.....rr', 'kokooooook......', 'koooooowkok...rr', 'koooooooooww..rr', 'kokoyyyyywk.....', 'kk.kyyyyk.......', '....kkkk........', '................', '................', '................'],
  dig: ['................', '..........kk....', '.........kMMk...', '..........kMk...', '.........kMk....', '........kMk.....', '.......kMk......', '...kkkkMk.......', '..kgggkk........', '.kgwggk....s....', '.kgggk..s.......', '..kkk.....s..s..', '......sssss.....', '...sssSSsssSs...', '.sSsssssSSssssS.', '................'],
  water: ['................', '.......kk.......', '......kbbk......', '......kbbk......', '.....kbbbbk.....', '....kbbbbbbk....', '...kbwbbbbbbk...', '..kbwwbbbbbbbk..', '..kbwbbbbbbbbk..', '..kbbbbbbbbbbk..', '..kbbbbbbbbBbk..', '...kbbbbbbBbk...', '....kbbbbbbk....', '.....kkkkkk.....', '................', '................'],
  temp: ['................', '.......kk.......', '......kwwk......', '......kwwk.g....', '......kwwk......', '......krrk.g....', '......krrk......', '......krrk.g....', '......krrk......', '.....krrrrk.....', '....krwrrrrk....', '....krrrrrrk....', '....krrrrrrk....', '.....krrrrk.....', '......kkkk......', '................'],
  ph: ['................', '.....kkkkkk.....', '......kwwk......', '......kwwk......', '......kwwk......', '.....kwwwwk.....', '....kwwwwwwk....', '...kwwwwwwwwk...', '...knnnnwnnnk...', '..knnwnnnnnnnk..', '.knnnnnnnnNnnnk.', '.knnnnnnnnnnnNk.', '.kNNNNNNNNNNNNk.', '..kkkkkkkkkkkk..', '................', '................'],
  flow: ['................', '................', '................', '..kk......kk....', '.kbbk....kbbk...', 'kb..bk..kb..bk..', '.....bkkb....bkk', '......bb......bb', '..kk......kk....', '.kBBk....kBBk...', 'kB..Bk..kB..Bk..', '.....BkkB....Bkk', '......BB......BB', '................', '................', '................'],
  fry: ['................', '................', '.........o.ooo..', '.........ooookoo', '.........o.yyy..', '................', '.o.ooo..........', '.ooookoo........', '.o.yyy..........', '................', '........o.ooo...', '........ooookoo.', '........o.yyy...', '................', '................', '................'],
  plant: ['................', '.......n........', '..nn...nN..nn...', '..nNn..nN.nNn...', '...nNn.nNnNn....', '....nNnnNNn.....', '.nn..nNnNn..nn..', '.nNnn.nNN.nnNn..', '..nNNn.N.nNNn...', '....nNNNNNn.....', '.......N........', '.......N........', '..kkkkkNkkkkk...', 'sSsssSsNsSssSsSs', '................', '................'],
  alone: ['.....gg..gg.....', '...g........g...', '..g..........g..', '.g............g.', '.....rrr........', 'g.bb.rrrrr.....g', 'g.bbrbbbbbb....g', '..bbbbbbbwkb....', 'g.bbrbbbbbbb...g', 'g.bb.rrrr......g', '.......rr.......', '.g............g.', '..g..........g..', '...g........g...', '.....gg..gg.....', '................'],
  jar: ['................', '....kkkkkkkk....', '....kGGGGGGk....', '.....kkkkkk.....', '...kkBBBBBBkk...', '..kBwBBBBBBBBk..', '..kBrrBBBBrrBk..', '..kBBrrBBrrBBk..', '..kbbbrrrrbbbk..', '..kbbbbrrbbbbk..', '..kbbbrrrrbbbk..', '..kbbrrbbrrbbk..', '..kbrrbbbbrrbk..', '..kbbbbbbbbbbk..', '...kkkkkkkkkk...', '................'],
  papers: ['................', '...kkkkkkkkk....', '...kwwwwwwwkk...', '...kwggggwwwwk..', '...kwwwwwwwwwk..', '...kwggggggwwk..', '...kwwwwwwwwwk..', '...kwgggggwwwk..', '...kwwwwwwwwwk..', '...kwgggwrrrwk..', '...kwwwwrryrrk..', '...kwwwwrrrrrk..', '...kwwwwwrrrwk..', '...kkkkkkrkrkk..', '.........r.r....', '................'],
  sting: ['................', '............kk..', '...........kwk..', '..........kwwk..', '.........kwwk...', '........kwwk....', '.......kwwk.....', '..kkk.kwwk......', '.kggGkwwk..r....', 'kggGGGkk..rrr...', 'kgGGGk...rrrrr..', 'kGGGk....rrwrr..', '.kkk......rrr...', '................', '................', '................'],
  peace: ['................', '..kkkk....kkkk..', '.kpppp.k.kppppk.', 'kpwwpppkppppppk.', 'kpwppppppppppppk', 'kppppppppppppppk', 'kpppppppppppppPk', '.kppppppppppPPk.', '..kpppppppppPk..', '...kpppppppPk...', '....kpppppPk....', '.....kpppPk.....', '......kpPk......', '.......kk.......', '................', '................'],
};
// which picture goes with each habit in care.json
const HABIT_PIC = {'Venomous tail': 'sting', 'Sharp sides': 'saw', 'Heater guard': 'heater', 'Needs papers': 'papers', 'Territorial': 'alone', 'Swallows gravel': 'rocks', 'Smooth floor': 'rocks', 'Sandy floor': 'rocks', 'Eats small fish': 'meal', 'Eats tiny fish': 'meal', 'Eats most things': 'meal', 'Greedy': 'meal', 'Eats fry': 'meal', 'Messy eater': 'filter', 'Messy': 'filter', 'Breaks heaters': 'heater', 'Escape artist': 'lid', 'Jumper': 'lid', 'Floor space first': 'space', 'Long tank': 'space', 'Grows large': 'space', 'Big space': 'space', 'Very active': 'space', 'Likes cover': 'wood', 'Plenty of cover': 'wood', 'Hides': 'wood', 'Air breather': 'bubbles', 'Bubble nests': 'bubbles', 'Night feeder': 'moon', 'Dim light': 'moon', 'Shady spots': 'moon', 'Shade': 'moon', 'Eats snails': 'snail', 'May nip fins': 'nip', 'Upsets shy fish': 'nip', 'Males chase': 'nip', 'Males compete': 'nip', 'Nippy tankmates': 'nip', 'More females': 'nip', 'Digs': 'dig', 'Clean water': 'water', 'Water changes': 'water', 'Hard water': 'water', 'Cool water': 'temp', 'Gentle flow': 'flow', 'Breeds readily': 'fry', 'Likes greens': 'plant', 'Surface cover': 'plant', 'Planted tank': 'plant', 'Keep alone': 'alone', 'Keep one': 'alone', 'Never just two': 'nip', 'Small groups': 'peace', 'Small mouth': 'meal', 'Dyed fish': 'papers', 'Eats plants': 'plant', 'Tall tank': 'space', 'Not with guppies': 'alone', 'Small jars': 'jar', 'Peaceful': 'peace'};
// foods, in the same 16 x 16 pixel art; the first pattern that fits a food's name picks its picture
const FOOD_ART = {
  flakes: ['................', '................', '..kkkk.....kk...', '.krrrrk...kyyk..', '.krrrrrk.kyyyyk.', '..krrrrkkyyyyk..', '...kkkkkkkyyk...', '......knnkkk....', '.....knnnnk.kkk.', '.....knnnnkkoook', '....kkknnkkooook', '..kkyykkk.kooook', '.kyyyyyk..koook.', '.kyyyyyk...kkk..', '..kyykk.........', '...kk...........'],
  worm: ['................', '................', '.............kk.', '........kk..kppk', '.......kPPk.kppk', '......kPPPPkpppk', '.....kppPPPkppk.', '.....kppkpppppk.', '....kpppkkpppk..', '..k.kppk..kpk...', '.kpkkppk...k....', 'kppppppk........', '.kppppk.........', '..kpppk.........', '...kkk..........', '................'],
  bloodworm: ['................', '........kk......', '.......krrk.....', '..k...krrrrk....', '.krk.krrkkrrk...', '.krrkkrk..krrk..', '..krrrrk...krrk.', '...krkk.....kk..', '....kkkk........', '....krrrk....kk.', '...krrkrrk..krrk', '...krk.krrkkrrk.', '..krrk..krrrrrk.', '..krk....krrrk..', '...k......kkk...', '................'],
  daphnia: ['................', '.........k......', '...kkkk.k.k.....', '..kssssk.k......', '..ksssksk.......', '..ksssssk.......', '..ksoossk.......', '..kkssssk......k', '.k..kkkk.kkkk.k.', '........kssssk.k', '........ksssksk.', '........ksssssk.', '........ksoossk.', '........kkssssk.', '.......k..kkkk..', '................'],
  mussel: ['................', '................', '........kkkkk...', '......kkGGGGGk..', '.....kbbGGGGook.', '....kbbbbGGoook.', '...kbbbGGooooGk.', '..kbbbGGoyooGk..', '..kbGGGoyoGGGk..', '.kbGGooyoGGGk...', '.kGGGooGGGGk....', '.kGGGGGGGGk.....', '..kGGGGGkk......', '...kkkkk........', '................', '................'],
  fillet: ['................', '................', '................', '.....kkkkkkkkkk.', '....kwpwwwwpwwwk', '...kwpwwwwpwwwk.', '...kpwwwwpwwwwk.', '..kpwwwwpwwwwk..', '..kwwwwpwwwwpk..', '.kwwwwpwwwwpk...', '.kwwwpwwwwpwk...', 'kwwwpwwwwpwk....', 'kwwpwwwwpwwk....', '.kkkkkkkkkk.....', '................', '................'],
  bait: ['................', '................', '................', '................', '.k..............', 'kgk...kkkkkk....', 'kggkkkGGGGGGkk..', '.kggGGGGGGGGkGk.', '..kgggggggggggk.', '.kggwwwwwwwwwwk.', 'kggkkkwwwwwwkk..', 'kgk...kkkkkk....', '.k..............', '................', '................', '................'],
  peas: ['................', '................', '................', '.........kkkkk..', '.......kkNNNNNk.', '.....kkNNNwnNNk.', '....kNNNNNnnnNk.', '...kNNNwnNnnNk..', '..kNNNnnnnNNNk..', '..kNnnNnnNNNk...', '.kNnwnNNNNNk....', '.kNnnnNNNkk.....', '.kNNNNNkk.......', '..kkkkk.........', '................', '................'],
  cucumber: ['................', '.....kkkkkk.....', '....kNNNNNNk....', '...kNNnnnnNNk...', '..kNnnwwwwnnNk..', '.kNNnwwywwwnNNk.', '.kNnwwwwwywwnNk.', '.kNnwywwwwwwnNk.', '.kNnwwwwwwywnNk.', '.kNnwwywwwwwnNk.', '.kNNnwwwywwnNNk.', '..kNnnwwwwnnNk..', '...kNNnnnnNNk...', '....kNNNNNNk....', '.....kkkkkk.....', '................'],
  fruit: ['................', '................', '................', '................', '...k............', '..kyk...........', '.kmyyk..........', '.kmyyyk.....kkk.', '.kmyyyyk...kyymk', '..kyyyyykkkyyymk', '...kyyyyyyyyyymk', '....kyyyyyyyssmk', '.....kyyyyssssk.', '......kssssskk..', '.......kkkkk....', '................'],
  wafer: ['................', '................', '................', '.....kkkkkk.....', '...kknnnnnnkk...', '..knnnnnnNnnnk..', '.knnnNnnnnnnnnk.', '.knnnnnnnnnNnnk.', '.knnNnnNnnnnnnk.', '.kNnnnnnnnnnnNk.', '.kNNNnnnnnnNNNk.', '..kNNNNNNNNNNk..', '...kkNNNNNNkk...', '.....kkkkkk.....', '................', '................'],
  frozen: ['................', '................', '...kkkkkkkkkk...', '..kBBBBBBBBBBk..', '..kBwwBBBBBBBk..', '..kBwBBBBBBBBk..', '..kBBBBrBBBBBk..', '..kBBBrBrBBBBk..', '..kBBBBBBrBBBk..', '..kBBBBrBBBBBk..', '..kBBBrBrBBwBk..', '..kBBBBBBBwBBk..', '..kBBBBBBBBBBk..', '...kkkkkkkkkk...', '................', '................'],
  squid: ['................', '......kkkk......', '....kkpppPkk....', '...kpkpppPkPk...', '...kpppppPPPk...', '....kppppPPk....', '....kppppPPk....', '....kppppPPk....', '.....kkppkk.....', '....kppppPpk....', '...kpkpkkpkpk...', '...kpkpkkpkpk...', '....kpkppkpk....', '....kpkppkpk....', '.....kpkkpk.....', '......k..k......'],
  frog: ['................', '................', '................', '...kkkk..kkkk...', '..knnwnkknwnnk..', '..knknnkknnknk..', '..knnnnnnnnnnk..', '..knnnnnnnnnnk..', '.knnnnnnnnnnnnk.', '.knnnnnnnnnnnnk.', '.knnnkkkkkknnnk.', '..knnnnnnnnnnk..', '...kNNNNNNNNk...', '....kkkkkkkk....', '................', '................'],
  pellets: ['................', '................', '.....kkkk.......', '....kMMMmk......', '...kMMMMmmk.....', '...kMMMmmmk.....', '....kmmmmkkkk...', '.kkkkkkkkkMMMk..', 'kMMMmk..kMMMmmk.', 'kMMMmmk.kMMmmmk.', 'kMMmmmk..kmmmk..', 'kkmmmk....kkk...', '..kkk...........', '................', '................', '................'],
  prawn: ['................', '.k..........k...', '..kk......kk....', '....kkkkkk......', '...kppwppPkkk...', '..kpwpppPpppPk..', '.kpwppPkkkppPpk.', '.kpppPk..kkPppk.', 'kppwPk....k.kkk.', 'kpppPk..........', 'kppPk...........', '.kpppkk.........', '.kkpppPk.kk.....', '...kkppPkPPk....', '.....kkkPPPk....', '........kkk.....'],
  bug: ['...k........k...', '....k......k....', '.....k....k.....', '......kkkk......', '.k...kMMmmk...k.', '..k.kkkkkkkk.k..', '...kkMMMMMMkk...', '....kkkkkkkk....', '.kkkMMMkkMMmkkk.', 'k..kMoMkkMMmk..k', '...kMoMkkMMmk...', '.kkkMMMkkMMmkkk.', 'k..kMMMkkMMmk..k', '....kMMkkMmk....', '.....kMkkmk.....', '......kkkk......'],
  leaf: ['................', '..........kkkk..', '.......kkknnnk..', '.....kknnnnNnk..', '....knnnnnNnnk..', '...knnnnnNnnnk..', '..knnnNnNnnnk...', '..knnnnNnnnnk...', '.knnNnNnnnnk....', '.knnnNnnnnk.....', '.knnNnnnkk......', '.kkNnkkk........', '.kNkk...........', 'kNk.............', '.k..............', '................'],
  feeder: ['................', '................', '................', '.....kkkkk......', 'k...kyyoook.....', 'kkkkyooooookk...', 'kokooooooowkok..', 'kookoooooookook.', 'kokooooooooook..', 'kkkkooooooookk..', 'k...kooooook....', '.....kkkkk......', '................', '................', '................', '................'],
  meat: ['................', '.........kkkk...', '.......kkMMMMkk.', '......kMMwMMMMmk', '.....kMMwMMMMMmk', '.....kMMMMMMMMmk', '.....kMMMMMMMmmk', '.....kmMMMMMmmk.', '......kmmmmmmk..', '.....kwkmmmkk...', '....kwwkkkk.....', '.kkkwwk.........', 'kwwwwk..........', 'kwwwk...........', '.kwwk...........', '..kk............'],
};
const FOOD_PIC = [[/beef|chicken/, 'meat'], [/feeder/, 'feeder'], [/frog/, 'frog'], [/big pieces|large, hard/, 'pellets'], [/brine|daphnia/, 'daphnia'], [/bloodworm|live food/, 'bloodworm'], [/earthworm|mealworm/, 'worm'], [/prawn|shrimp/, 'prawn'],
  [/mussel/, 'mussel'], [/squid/, 'squid'], [/fish strips|white fish/, 'fillet'], [/lancefish|whitebait/, 'bait'], [/insect|cricket/, 'bug'], [/frozen/, 'frozen'], [/algae|spirulina/, 'wafer'], [/^peas/, 'peas'], [/cucumber|courgette/, 'cucumber'],
  [/banana|fruit/, 'fruit'], [/spinach|lettuce|vegetable/, 'leaf'], [/flake|most foods|dried food|dry food|freeze-dried/, 'flakes'], [/./, 'pellets']];
const foodPic = name => FOOD_PIC.find(([re]) => re.test(name.toLowerCase()))[1];
const foodChip = (name, cls) => `<span class="${cls}">${pixelPic(FOOD_ART[foodPic(name)])}${name}</span>`;
function pixelPic(rows) {   // one rectangle per run of same-coloured pixels
  let px = '';
  rows.forEach((row, y) => row.replace(/([^.])\1*/g, (run, c, x) => { px += `<rect x="${x}" y="${y}" width="${run.length}" height="1" fill="${HABIT_INK[c]}"/>`; }));
  return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${px}</svg>`;
}
function habitBox(pic, title, text) {
  return `<div class="mini habit"><b>${title}</b><span class="hpic" aria-hidden="true">${pixelPic(HABIT_ART[pic] || HABIT_ART.water)}</span><em>${text}</em></div>`;
}

// The coming year as a line, with the fish itself drawn at now, 6 and 12 months, all to one scale (fry are drawn larger, or they would be specks). A species that has a
// fry picture shows it for as long as the fish is that small.
function lengthLine(f, F) {
  const {A, sp, at, now} = F, W = 340, base = 212, x = m => 20 + m / 12 * 300, pic = [0, 6, 12];
  // from today's logged or fitted length to the year's end without a step at the start
  const a0 = at(0), end = Math.max(now, at(12)), L = m => at(12) - a0 > .001 ? now + (at(m) - a0) * (end - now) / (at(12) - a0) : now + (end - now) * m / 12;
  const span = Math.max(end - now, end * .12), low = now - span * .17, y = cm => base - (cm - low) / (span * 1.17) * 118, steps = Array.from({length: 25}, (_, i) => i / 2);
  const fish = pic.map(m => { const id = lookOf(sp, L(m), f.sex), b = spriteBox(id); return {m, id, cm: drawnCm(id, L(m)), r: b.h / b.w}; });
  const scale = Math.min(104 / Math.max(...fish.map(p => p.cm)), 64 / Math.max(...fish.map(p => p.cm * p.r)), 300 / fish.reduce((t, p) => t + p.cm, 0));
  fish.forEach(p => { p.w = Math.max(/^fry/.test(p.id) ? 38 : 18, p.cm * scale); p.h = p.w * p.r; });
  const [first, mid, last] = fish;
  first.x = 6; last.x = W - 6 - last.w; mid.x = Math.max(first.x + first.w + 6, Math.min(last.x - 6 - mid.w, x(6) - mid.w * .75));
  // each one floats just above the line, and above its own length
  fish.forEach(p => { p.y = Math.min(...steps.map(m => x(m) > p.x - 4 && x(m) < p.x + p.w + 4 ? y(L(m)) - 9 : base), p.m ? y(L(p.m)) - 25 : base) - p.h; });
  const top = Math.min(...fish.map(p => p.y)) - 4, tag = (m, tx, ty, a) => `<text class="lv" x="${tx}" y="${ty.toFixed(1)}" text-anchor="${a}">${fl(L(m))}${/^fry/.test(fish[m / 6].id) ? ' fry' : ''}</text>`;
  const img = p => { const w = Math.round(p.w * 2); return `<image href="${fishBitmap(p.id, w).toDataURL()}" x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${p.w.toFixed(1)}" height="${p.h.toFixed(1)}" preserveAspectRatio="none"/>`; };
  return `<svg class="lenline" viewBox="0 ${top.toFixed(1)} ${W} ${(base + 24 - top).toFixed(1)}" role="img" aria-label="${pic.map(m => `${m ? `In ${m} months` : 'Now'} ${fl(L(m))}`).join('. ')}">
    ${[0, 3, 6, 9, 12].map(m => `<path class="lg" d="M${x(m)} ${y(L(m)).toFixed(1)}V${base}"/>`).join('')}<path class="lb" d="M8 ${base}H${W - 8}"/>
    <path class="ll" d="${steps.map((m, i) => (i ? 'L' : 'M') + x(m).toFixed(1) + ' ' + y(L(m)).toFixed(1)).join('')}"/>
    ${[0, 3, 6, 9, 12].map(m => `<circle class="${m ? '' : 'now'}" cx="${x(m)}" cy="${y(L(m)).toFixed(1)}" r="${m % 12 ? 4 : 5.5}"/><text class="lm" x="${x(m)}" y="${base + 19}" text-anchor="middle">${m ? m + ' mo' : 'Now'}</text>`).join('')}
    ${fish.map(img).join('')}${tag(0, x(0) + 11, y(L(0)) + 13, 'start')}${tag(6, x(6), y(L(6)) - 10, 'middle')}${tag(12, x(12) + 4, y(L(12)) - 11, 'end')}</svg>`;
}

function growthView(f, F) {
  const {A, sp, at, now, last, q, inf} = F, logs = f.measurements.slice().sort((a, b) => a.date < b.date ? 1 : -1), few = !allLogs && logs.length > 4;
  const months = Array.from({length: 12}, (_, i) => Math.max(0, at(i + 1) - at(i)));
  const latestL = last ? last.L : A.L0, latestE = last ? last.e : 0, expected = A.priorAt(latestE);
  const vs = latestE > 0 ? (latestL / expected - 1) * 100 : null;
  const notes = [];
  if (A.mode === 'prior') notes.push('No measurements yet, so this is the species average. Log a length to start tuning it.');
  if (A.mode === 'rate') notes.push(`Based on ${A.obs.length} measurement${A.obs.length > 1 ? 's' : ''}: your fish's growth rate is being fitted and adult size is still the species value. The range narrows as you log more.`);
  if (A.mode === 'full') notes.push(`Based on ${A.obs.length} measurements: both growth rate and adult size are being fitted, anchored on the species values.`);
  if (A.obs.length >= 2 && Math.abs(ownPace(A)) >= 12) notes.push(`Your fish is growing about ${Math.abs(ownPace(A))}% ${ownPace(A) > 0 ? 'faster' : 'slower'} than the species average.`);
  if (A.obs.length >= 3 && latestE >= 0.4 && latestL < 0.75 * expected) notes.push(`&#9888; Latest length is ${Math.round(-vs)}% below the species curve. Natural variation is common, but check water quality, feeding, temperature and whether the tank is cramped.`);
  const since = (Date.now() - (last ? isoDate(last.date) : A.acq)) / DAY;
  if (A.obs.length >= 1 && since > 56) notes.push(`It has been ${Math.round(since / 7)} weeks since the last log. Time to measure again.`);
  if (F.G) notes.push('The tank limit line on the graph is for this fish alone. Upgrade dates count its tankmates.');
  if (F.need && q.p50 > 0 && !F.G) notes.push(`Upgrade date range: ${dateAt(q.p10)} to ${q.p90 >= inf ? 'later than ' + dateAt(240) : dateAt(q.p90)}.`);
  return `<div class="card"><h2>Estimated length, next 12 months</h2><div class="bignum">${fl(now)} &rarr; ${fl(Math.max(now, at(12)))}</div>
      ${lengthLine(f, F)}
      <p class="hint">+${fl(months[0])} this month, slowing to +${fl(months[11])} by month 12.</p></div>
    ${logOpen ? logCard(f) : ''}
    <div class="card"><h2>Measurements</h2><table class="logtbl"><thead><tr><th>Date</th><th>${lenWord(sp)}</th><th></th></tr></thead><tbody>
      ${logs.slice(0, few ? 3 : logs.length).map(m => `<tr><td>${showDate(m.date)}</td><td>${fl(m.cm)}</td><td><button class="btn small danger" onclick="delMeasurement('${m.id}')">Delete</button></td></tr>`).join('')}
      ${few ? '' : `<tr><td>${showDate(f.acquired)}</td><td>${fl(f.startCm)}</td><td class="foot">${guessed(f) ? 'a guess' : 'starting size'}</td></tr>`}</tbody></table>
      ${logs.length > 4 ? `<button type="button" class="linkbtn more" onclick="allLogs = !allLogs; renderFish()">${few ? `Show all ${logs.length}` : 'Show fewer'}</button>` : ''}
      ${logOpen ? '' : `<button type="button" class="btn primary logbtn" onclick="toggleLog()">Log a ${lenWord(sp).toLowerCase()}</button>`}</div>
    <div class="duo">${tile('Est. age', statSpanPic(fmtAge(F.age), 'Estimated age'), 'from the growth curve')}
      ${tile('Vs species curve', statCurvePic(vs === null ? '&ndash;' : (vs >= 0 ? '+' : '') + Math.round(vs) + '%'), vs === null ? 'needs a measurement' : 'species predicts ' + fl(expected))}</div>
    <div class="card"><h2>Logged vs predicted</h2>${fishChart(A)}
      <div class="legend"><span><i style="background:var(--pt);border-radius:50%;width:10px"></i>Your measurements</span><span><i style="background:var(--accent)"></i>Fitted to your fish</span><span><i style="background:var(--band)"></i>Likely range</span><span><i style="border-top:2px dashed var(--muted);height:0"></i>Species average</span><span><i style="border-top:2px dashed var(--bad-ink);height:0"></i>Tank limit</span></div>
      ${notes.map(n => `<p class="hint insight">${n}</p>`).join('')}</div>
    <p class="hint">${esc(sp.name)} growth values are ${sp.confidence}-confidence starting guesses; your measurements override them as you log more.</p>`;
}

function careView(f, F) {
  const feed = feeding(f), care = feed.care;
  return `<div class="card"><h2>Feeding</h2><div class="feedhead"><div><div class="bignum">${feed.next}</div><p class="hint">${feed.rule}${feed.auto ? ', logged for you' : ''}</p></div></div>
      <div class="week">${feed.week}</div>
      ${feedJars(f, F)}
      <h3 class="fdh">What to feed</h3>${[['Main food', care.foods, ''], ['Sometimes', care.sometimes, 'some'], ['Avoid', care.avoid, 'no']].filter(x => x[1].length).map(([t, l, c]) => `<div class="fdrow"><b>${t}</b><div class="food">${l.map(x => foodChip(x, c)).join('')}</div></div>`).join('')}
      <p class="hint">${care.feed_note}</p>
      <details class="fdset" ${feedOpen === null ? (feed.every ? '' : 'open') : feedOpen ? 'open' : ''} ontoggle="feedOpen = this.open"><summary><span><b>${feed.every ? `${FEED_EVERY.find(x => x[0] === feed.every)?.[1] || `Every ${feed.every} days`}, ${feed.auto ? 'logged for you' : 'remind me'}` : 'No schedule yet'}</b><small>${feed.every ? 'Change the schedule or how it is logged' : 'Choose how often to feed'}</small></span></summary>
      <div class="feedpick"><label for="st_feed">Schedule</label><select id="st_feed" onchange="setFeed(this.value)">${FEED_EVERY.map(([v, t]) => `<option value="${v}" ${String(feed.every || '') === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <h3 class="fdh">Logging</h3><div class="subtabs two fdlog"><button type="button" class="${feed.auto ? '' : 'on'}" aria-pressed="${!feed.auto}" onclick="setFeedAuto(false)">Remind me</button><button type="button" class="${feed.auto ? 'on' : ''}" aria-pressed="${feed.auto}" onclick="setFeedAuto(true)">Log it for me</button></div>
      <p class="hint">${feed.auto ? 'Counts as fed on every feeding day, so Home stops asking. Switch back if you start missing days.' : (feed.every ? 'Home and Overview show when feeding is due, and you tap once it is done.' : 'Pick a schedule and Home and Overview will show when feeding is due.') + ' Never miss a day, or use an auto feeder? Let the app log it.'}</p></details></div>
    <h2 class="sect">Habits and setup</h2><div class="habits">${care.habits.map(h => habitBox(HABIT_PIC[h[0]], h[0], h[1])).join('')}
      ${habitBox('temp', `${care.temp[0]}&ndash;${care.temp[1]} &deg;C`, 'Water temperature')}${habitBox('ph', `pH ${care.ph[0].toFixed(1)}&ndash;${care.ph[1].toFixed(1)}`, 'Water acidity')}</div>
    <p class="caresrc">Care notes: ${care.sources.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join(' &middot; ')}. Check them against your own fish.</p>`;
}

// On the add form: one of your tanks, or a new one by size.
function homeOptions() {
  const mine = ownTanks();
  if (!mine.length) return tankOptions('');
  return `<optgroup label="Your tanks">${mine.map(t => `<option value="t:${t.id}" ${t.id === TDB.sel ? 'selected' : ''}>${esc(t.name)} (${esc(tn(tankFor(t)))})</option>`).join('')}</optgroup><optgroup label="A new tank of this size">${tankOptions('')}</optgroup>`;
}

// The bubbles in a fish window; where each one sits is set in theme.css.
function bubbles() { return Array.from({length: 13}, (_, i) => `<i class="bubble b${i + 1}"></i>`).join(''); }

function renderFish() {
  const v = $('fishView'); settle(v);
  // keep half-typed form values across re-renders
  const keep = {}; v.querySelectorAll('input,select').forEach(el => { if (el.id) keep[el.id] = el.value; });
  syncTanks();
  if (!DB.fish.length) DB.fish = [sampleFish()];
  const f = DB.fish.find(x => x.id === DB.sel) || DB.fish[0], only = !hasOwn(DB.fish);
  DB.sel = f.id;
  const showForm = adding;
  if (heroFish !== f.id) { heroFish = f.id; heroM = 0; allLogs = false; feedOpen = null; }
  const F = showForm ? null : fishFacts(f);
  const head = (ask, sub, pic) => `<div class="vhead"><div><h1>My fish</h1>${ask ? `<p class="ask-h">${ask}</p>` : ''}<p class="sub">${sub}</p></div>${pic ? `<div class="ava">${smallFish(pic, 50)}</div>` : ''}</div>`;
  const chips = () => `<div class="chips">${DB.fish.map(x => { const on = x.id === f.id;
    return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${esc(x.name)}" onclick="selectFish('${x.id}')">${smallFish(lookNow(x), 34)}${on ? `<span>${esc(x.name)}</span>` : ''}${isSample(x) ? SAMPLE_TAG : ''}</button>`; }).join('')}<button type="button" class="chip add" onclick="toggleAdd()" aria-label="Add a fish">+</button>${only ? addHint('fish', 'toggleAdd') : ''}</div>`;

  if (showForm) {
    let h = head('', 'Each fish gets its own growth curve, tank plan and care notes.');
    h += `<div class="card"><h2>Add ${only ? 'your' : 'a'} fish</h2><div class="addhead"><div><label for="nf_name">Name</label><input type="text" id="nf_name" maxlength="60" placeholder="e.g. Rex"></div>
      ${fishPicHTML('nf_species')}</div>
    <div class="grid">
      <div style="grid-column: 1 / -1"><label for="nf_species_q">Species</label>${comboHTML('nf_species', SP[0].id)}</div>
      ${sexField('nf_sex')}
      <div><label for="nf_date">Date you got it</label><input type="date" id="nf_date" max="${todayISO()}" value="${todayISO()}"></div>
      <div><label for="nf_size">Length then (${unit})</label><input type="number" id="nf_size" min="0.5" step="0.1"></div>
      <div class="wide"><label for="nf_tank">Tank</label><select id="nf_tank" onchange="tankPick('nf')">${homeOptions()}</select></div>
      <div class="wide-m"><label for="nf_count">How many of this kind</label><input type="number" id="nf_count" min="1" max="999" value="1"></div>
      ${customDimsHTML('nf', null, '')}
      <div class="mixslot" id="nf_mix"></div>
      <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addFish()">Save fish</button><button class="btn" onclick="toggleAdd()">Cancel</button></div></div><div class="hint" id="nf_msg"></div></div>`;
    v.innerHTML = h; restore(v, keep); paintChipFish(v); return;
  }

  let h = head(`How's <span>${esc(f.name)}</span> doing?`, `${esc(kindOf(F.sp, f.sex))} &middot; about ${fmtAge(F.age).replace('about ', '')} old${mumOf(f.id) ? ` &middot; <button type="button" class="linkbtn" onclick="homeBreed('${mumOf(f.id).id}')">Breeding</button>` : ''}`, lookOf(F.sp, F.now, f.sex)) + chips();
  if (only) h += `<p class="samplenote">This is a sample fish so you can look around. Changes to it aren't saved.</p>`;
  if (guessed(f)) h += `<p class="samplenote">Added from Breeding, so ${esc(f.name)}'s ${f.anchor ? 'length is a guess' : 'length and age are guesses'}. <button type="button" class="linkbtn" onclick="homeLog('${f.id}')">Log a real length</button></p>`;
  h += `<div class="subtabs" role="group" aria-label="View">${FISH_TABS.map(([k, t]) => `<button type="button" class="${k === fishTab ? 'on' : ''}" aria-pressed="${k === fishTab}" onclick="setFishTab('${k}')">${t}</button>`).join('')}</div>`;
  h += `<div class="fpane">${fishTab === 'tank' ? tankView(f, F) : fishTab === 'growth' ? growthView(f, F) : fishTab === 'care' ? careView(f, F) : homeView(f, F)}</div>`;
  if (isSample(f) && !only) h += `<div class="samplebar"><span>This is sample data.</span><button class="btn small" onclick="delFish(true)">Remove sample</button></div>`;
  h += `<div class="row fishfoot">${dataButtons()}${only ? '' : `<button class="btn danger" onclick="delFish()">Delete this fish</button>`}</div>`;
  v.innerHTML = h;
  restore(v, keep);
  paintChipFish(v);
  showChip(v); placeTabs();
  if (fishTab === 'home') { wireHero(); drawHero(); }
  if (fishTab === 'tank') {
    const {A, sp, now, step, longest} = F;
    paintTank($('due_cv'), A.tank, [{sp, Lcm: now, n: f.count, sex: f.sex}], 'thumb');
    [['op_long', longest], ['op_step', step]].forEach(([id, t]) => { if ($(id) && t) paintTank($(id), t, [{sp, Lcm: now, n: f.count, sex: f.sex}], 'thumb'); });
    paintUpgradePics(v);
  }
}
