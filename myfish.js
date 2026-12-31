// ---------- My fish: the main page (overview, tank, growth, care) ----------
const CARE = /*CARE*/null;
let fishTab = 'home', heroM = 0, heroFish = null, logOpen = false;   // which view; months from now shown on the overview; is the log form open
const FISH_TABS = [['home', 'Overview', 'fish'], ['tank', 'Tank', 'tank'], ['growth', 'Growth', 'trend'], ['care', 'Care', 'feed']];
let startOpen = '';   // Growth: the fish whose starting size is being corrected
let allLogs = false, feedOpen = null;   // Growth: is every length listed; Care: are the feeding settings open (null = only while there is no schedule)
function setFishTab(t) {
  const top = tabsTop(), far = top !== null && top < TABS_AT;
  fishTab = t; logOpen = allLogs = false; startOpen = ''; feedOpen = null; renderFish();
  if (far) window.scrollTo(0, window.scrollY + tabsTop() - TABS_AT);   // scrolled down: the new tab starts at its top, right under the tabs
  tabsUp = false; tabsY = window.scrollY; placeTabs();
}
// The tabs stay at the top of the screen, but slide away while you scroll down and come back when you scroll up.
const TABS_AT = 8; let tabsUp = false, tabsY = 0;
const tabsBar = () => document.querySelector('#fishView:not(.hidden) > .subtabs');
function tabsTop() { const bar = tabsBar(); return bar ? bar.nextElementSibling.getBoundingClientRect().top - bar.offsetHeight - parseFloat(getComputedStyle(bar).marginBottom) : null; }   // where the tabs would be if they did not stick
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
// ready(view, what was touched): may a swipe start here. panes(view): what moves with the finger. step(1 or -1): go to the next or the one before.
// With more than one kind of swipe on a page, the first that is ready takes it.
function wireSwipe(id, ...kinds) {
  let {panes, step} = kinds[0]; const v = $(id), root = document.documentElement; let s = null, moved = [];
  const slides = el => { for (; el && el !== v; el = el.parentElement) if (el.matches('input, select, textarea, .tmsl') || (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX))) return true; return false; };
  const drop = () => { moved.forEach(p => { p.style.translate = p.style.opacity = ''; }); root.classList.remove('swiping'); s = null; moved = []; };
  v.addEventListener('touchstart', e => {
    drop(); const t = e.touches[0];
    if (e.touches.length > 1 || t.clientX < 20 || t.clientX > innerWidth - 20 || slides(e.target)) return;   // the screen's edges belong to the phone's own back swipe
    const kind = kinds.find(k => k.ready(v, e.target)); if (!kind) return; ({panes, step} = kind);
    s = {x: t.clientX, y: t.clientY, dx: 0, t: e.timeStamp, on: false};
  }, {passive: true});
  v.addEventListener('touchmove', e => {
    if (!s) return; if (e.touches.length > 1) return drop();
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.3 || !e.cancelable) return drop();   // up or down: the page is being scrolled
      s.on = true; moved = [...panes(v)]; root.classList.add('swiping');
    }
    if (e.cancelable) e.preventDefault();
    s.dx = dx;
    if (!calmMQ.matches) moved.forEach(p => { p.style.translate = `${dx * .35}px`; p.style.opacity = 1 - Math.min(.5, Math.abs(dx) / 500); });
  }, {passive: false});
  v.addEventListener('touchend', e => {
    if (!s || !s.on) return drop();
    const {dx} = s, fast = Math.abs(dx) / Math.max(1, e.timeStamp - s.t) > .3, go = Math.abs(dx) > (fast ? 30 : 70) ? -Math.sign(dx) : 0;
    drop(); if (!go) return;
    step(go);
    const now = [...panes(v)], cls = go > 0 ? 'fromright' : 'fromleft'; root.classList.add('swiping'); now.forEach(p => p.classList.add(cls));
    setTimeout(() => { now.forEach(p => p.classList.remove(cls)); if (!s) root.classList.remove('swiping'); }, 260);
  });
  v.addEventListener('touchcancel', drop);
}
const localISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monthWords = m => { const n = Math.round(m); return n < 24 ? `${n} month${n === 1 ? '' : 's'}` : `${(m / 12).toFixed(1).replace(/\.0$/, '')} years`; };
const countdown = m => {   // days, then weeks, months and years, whichever reads best
  const d = Math.max(1, Math.round(m * 30.44)), w = Math.round(d / 7);
  return d < 14 ? `${d} day${d === 1 ? '' : 's'}` : w <= 8 ? `${w} weeks` : monthWords(m);
};
// Names on the lid: at most 7 letters and then three dots, so a long name does not push the buttons away. The whole name is in the label, and on the page.
const lidName = name => { const c = [...name]; return c.length > 7 ? c.slice(0, 7).join('').replace(/[\s(,.&+-]+$/, '') + '...' : name; };
const smallFish = (id, w) => `<canvas class="chipfish" data-sp="${id}" data-w="${w}" aria-hidden="true"></canvas>`;
function paintChipFish(root) {
  root.querySelectorAll('canvas.chipfish').forEach(c => { const b = fishBitmap(c.dataset.sp, +c.dataset.w); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}
const ICONS = {
  swap: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>',
  ruler: '<path d="M3.5 16.5 16.5 3.5l4 4-13 13z"/><path d="m7.5 12.5 2 2M10.5 9.5l2 2M13.5 6.500l2 2"/>',
  tank: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3 10c3-1.6 6 1.6 9 0s6-1.6 9 0"/>',
  fish: '<path d="M3 12c3-5 9-6 13-1l5-4v10l-5-4c-4 5-10 4-13-1z"/>',
  need: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  up: '<path d="M7 17 17 7M9 7h8v8"/>',
  go: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', minus: '<path d="M6 12h12"/>', plus: '<path d="M12 6v12M6 12h12"/>', down: '<path d="M6 9l6 6 6-6"/>',
  trash: '<path d="M4.500 6.600h15M9.300 6.600V5c0-.8.7-1.500 1.500-1.500h2.400c.8 0 1.500.7 1.500 1.500v1.600M6.200 6.600l.8 11.900c.1 1.100 1 2 2.100 2h5.800c1.100 0 2-.9 2.100-2l.8-11.900M10.100 10.700v5.600M13.900 10.700v5.600"/>', dots: '<path stroke-width="4" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  pen: '<path d="M4.500 19.500l1-4.300L16 4.700a1.800 1.800 0 0 1 2.600 0l.7.7a1.800 1.800 0 0 1 0 2.600L8.800 18.500zM14 6.700l3.300 3.300"/>', drop: '<path d="M12 3.500c4 5 6 7.600 6 10.700a6 6 0 0 1-12 0c0-3.100 2-5.700 6-10.700z"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', glass: '<path d="M3.500 6h17v13h-17zM3.500 10h17"/>', rule: '<path d="M3 8h18v8H3zM7 8v3.500M11 8v3.500M15 8v3.500M19 8v3.500"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  bowl: '<path d="M3 11h18c0 5-4 8-9 8s-9-3-9-8z"/><path d="M9 7h.01M13 4.500h.01M16 8h.01"/>',
  heart: '<path d="M12 20.500C6.500 16.300 3.500 13 3.500 9.300A4.500 4.500 0 0 1 12 7.200a4.500 4.500 0 0 1 8.500 2.100c0 3.700-3 7-8.500 11.200z"/>', eggs: '<circle cx="8" cy="8" r="3.700"/><circle cx="16.700" cy="10" r="3.700"/><circle cx="10" cy="17" r="3.700"/>',
  fry: '<path d="M2.500 7.500c2-3.300 6-4 8.500-.7l3-2.300v6l-3-2.300c-2.500 3.300-6.500 2.600-8.500-.7zM9.500 16.500c2-3.300 6-4 8.500-.7l3-2.300v6l-3-2.300c-2.500 3.300-6.500 2.600-8.500-.7z"/>',
  room: '<path d="M4 4v16M20 4v16M8 12h8M8 12l3-3M8 12l3 3M16 12l-3-3M16 12l-3 3"/>'
};
Object.assign(ICONS, {   // on the tank
  check: '<circle cx="12" cy="12" r="8.500"/><path d="M8.200 12.300l2.700 2.600 4.900-5.500"/>',
  feed: '<path d="M4.500 3v5.200a3.200 3.200 0 0 0 6.400 0V3M7.700 3v18"/><path d="M17 3c-1.900 0-3.200 2.100-3.200 4.700S15.100 12.400 17 12.400s3.200-2.100 3.200-4.700S18.900 3 17 3zM17 12.400V21"/>',
  clean: '<path d="M12 2.800c4.200 5.100 6.500 8 6.500 11.600a6.500 6.500 0 0 1-13 0c0-3.600 2.300-6.500 6.500-11.600z"/><path d="M8.900 14.700a3.200 3.200 0 0 0 2.900 3.100"/>'
});
const ADD_FISH = '<svg class="ic" viewBox="0 0 32 24" aria-hidden="true"><path d="M30 12c-2.500-4.900-6.900-7.900-12-7.900-4.200 0-7.700 1.900-10.100 4.900L2.300 5c1 4.600 1 9.400 0 14l5.600-4c2.400 3 5.900 4.900 10.100 4.900 5.100 0 9.500-3 12-7.900z"/><path d="M18 8.300v7.400M14.300 12h7.400"/></svg>';   // a fish with a + in it
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Everything the views need, worked out from the fitted growth curve.
function fishFacts(f) {
  const A = analyse(f), sp = A.sp, inf = 1e8;
  const last = A.obs.length ? A.obs[A.obs.length - 1] : null;
  const at = m => A.mapAt(Math.max(0, A.eNow + m / 12));             // predicted length m months from now
  const now = fishNow(A);
  // With tankmates in My tanks, the whole group decides when the tank is too small (G is that shared tank).
  const link = fishLink(f), home = link ? link.T : sampleHome(f), G = home && home.fish.length > 1 ? tankModel(home) : null;
  const when = G ? (G.outgrown === null ? 1e9 : G.outgrown) : 0;
  const q = G ? {p10: when, p50: when, p90: when} : A.q, need = q.p50 < inf;
  const rate = Math.max(0, at(1) - at(0));
  const fitsNow = G ? G.fits(0) : adequate(A.tank, now, f.count, sp);
  // the same share of the tank's volume that My tanks shows
  const space = G ? G.need(0).vol : volNeeded(now / 2.54, f.count);
  return {A, sp, inf, last, at, now, q, need, rate, link, home, G, fitsNow, space, age: Math.max(0, A.map.a0 + sp.t0 + A.eNow)};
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
    return `<div class="${on ? 'f' : ''}${i === 0 && since === 0 ? ' done' : ''}">${dateTxt(d, {weekday: 'short'})}<i></i></div>`;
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
function fedToday() { const f = curFish(); f.lastFed = todayISO(); save(); renderFish(); feedHero(); playFed(); }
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

const fishWho = (f, sp) => { const k = kindOf(sp, f.sex); return k === f.name ? k : `${f.name}, ${k}`; };
function heroState(F, T) {
  const m = heroM, end = m >= T.H - .01, start = m < 0 && m <= -T.got + .05;
  const cm = end ? Math.max(F.now, F.A.map.Linf) : start ? F.A.L0 : m === 0 ? F.now : m < 0 ? F.at(m) : Math.max(F.now, F.at(m));
  const label = end ? (T.toGrown < 1 ? 'Full-grown' : `${T.toGrown < 60 ? monthWords(T.toGrown) : `${Math.round(T.toGrown / 12)} years`} (full-grown)`) : start ? 'The day you got it' : m === 0 ? 'Today' : m < 0 ? `${spanWords(-m)} ago` : `In ${spanWords(m)}`;
  const gain = Math.max(0, F.at(m + 1) - F.at(m)) / cm, share = cm / F.A.map.Linf;
  const pace = end ? 'Fully grown' : share > .93 ? 'Nearly full size' : gain > .07 ? 'Growing fast' : gain > .02 ? 'Growing steadily' : 'Growing slowly';
  return {m, cm, label, grown: end, age: Math.max(0, F.age + m / 12), pace, exact: m === 0 && F.last && cm === F.last.L || start};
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
function drawHero() {
  const f = curFish(); if (!$('hero') || !f || !$('h_sl')) return;
  const F = fishFacts(f), T = travel(F), s = heroState(F, T), {A, sp} = F, Linf = Math.max(F.now, A.map.Linf);
  const len = `${s.exact ? '' : '\u2248 '}${fl(s.cm)}`, words = {h_unit: fishTab === 'tank' ? s.label : fishWho(f, sp), h_age: fishTab === 'tank' ? fl(s.cm) : len, h_like: sizeLike(s.cm, sp), h_pace: s.pace, h_full: `${Math.round(100 * Math.min(1, s.cm / Linf))}% there${s.grown ? '' : ` at ${fmtAge(s.age).replace('about ', '')} old`}`};
  Object.keys(words).forEach(k => { if ($(k)) $(k).textContent = words[k]; });
  const fill = document.querySelector('#fishView .lenbox .boxart g'); if (fill) fill.style.transform = `translateX(${lkAcross(s.cm / Linf).toFixed(1)}px)`;
  if (fishTab === 'tank') drawScale(f, F, s, Linf);
  else drawPortrait(f, F, s, Linf);
  $('hero').querySelector('.tmurk').style.opacity = s.m === 0 ? murkOf(fishTankOf(f)) : 0; $('hero').classList.toggle('ahead', s.m !== 0);   // cloudy water, and feeding, are about today only
  // the time control
  const u = Math.round(mToU(s.m, T)), sl = $('h_sl');
  sl.value = u; sl.setAttribute('aria-valuetext', `${s.label}, ${fl(s.cm)}`);
  tmPill(sl, u, s.m === 0 ? 'Today, drag to see it grow' + TM_GO : /\(|day you/.test(s.label) ? s.label : `${s.label}<span>, ${dateAt(s.m)}</span>`); sl.parentElement.classList.toggle('rest', s.m === 0 && u > 0);
  const grown = T.toGrown >= 1 && T.toGrown <= 240; lkTime($('fstage').querySelector('.timerow'), sl, {at: x => mToU(x, T) / 1000, last: T.H - .01, end: grown ? 'Full grown' : `${T.H / 12} years`, now: T.u0 / 1000});
  $('hero').setAttribute('aria-label', `${f.name}, ${s.label.toLowerCase()}, ${fl(s.cm)} ${isDisc(SP.find(x => x.id === f.speciesId)) ? 'wide' : 'long'}${$('hero').querySelector('.crack') ? ', bigger than its tank, so the glass is cracked' : ''}`);
}
// Behind the glass, right to the scale of the fish: a hand (palm 1) or a person (palm 0), and a bit of both in between. x: the middle, px: pixels per cm, y0: the head stays below this.
function heroWho(box, body) {
  const W = box.clientWidth, H = box.clientHeight, big = W > 700, b = big ? 70 : 34, t = big ? 34 : 26, f = H - (big ? 64 : 54);
  lkWho(box.querySelector('.lkart'), body(W, H, t, f), [b, t, W - b, f]);
}
// The size, small, by the fish: only while you look at another day, like on My tanks. On today it is already on the page.
function sizeTag(box, s, x, y0, y1, floor) {
  const e = box.querySelector('.tsz'); e.hidden = s.m === 0; if (e.hidden) return; const t = fl(s.cm); if (e.textContent !== t) e.textContent = t;
  e.style.left = x.toFixed(1) + 'px'; e.style.top = (y1 + 26 < floor ? y1 + 4 : y0 > 130 ? y0 - 23 : floor - 24).toFixed(1) + 'px';
}
// The Overview: the fish beside a hand, or a person once it is big. Both are to the same scale, and the picture zooms out as the fish grows.
// A young fish is drawn small, and fills the tank only once it is full grown, so you see it grow when you drag the slider.
function drawPortrait(f, F, s, Linf) {
  const {sp} = F, look = lookOf(sp, s.cm, f.sex), own = spriteBox(look), cm = drawnCm(look, s.cm), hero = $('hero'), W = hero.clientWidth || 360, H = hero.clientHeight || 372, big = W > 700, foot = H - (big ? 64 : 54), y0 = big ? 100 : 114;
  const wide = Math.min(W - 24, big ? W * .8 : W, 900), A = Math.min(foot - y0, 380) / 48, part = px => Math.max(0, Math.min(1, (px / A - 1) / .15)), beside = Math.min(10, 3 + cm * .7);   // beside: how far the hand sticks out past the fish, in cm
  const palm = part(wide / (cm + beside)), room = beside + 12 * (1 - palm), stage = $('h_stage').clientHeight || 190;
  const most = Math.min(wide / (cm + room), 1.4 * Math.min(foot - 30, 380) / 17.5, 760 / cm, stage * own.w / own.h / cm), px = Math.max(36 / cm, Math.min(most, 60 / cm), most * (.36 + .64 * Math.min(1, s.cm / Linf))), w = Math.round(px * cm), all = px * (cm + room), left = (W - all) / 2;
  const cv = $('h_fish'), bmp = fishBitmap(look, w < own.w ? w : own.w);
  cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0); cv.style.cssText = `width:${w}px;position:relative;left:${(left + w / 2 - W / 2).toFixed(1)}px`;
  
  heroWho(hero, (W, H, t, f) => {
    const u = px * .92, end = left + all, mid = $('h_stage').offsetTop + stage / 2, [vx, vy, vw, vh] = SCALE_REF.hand.vb, h = u * 19, k = h / vh, top = h > f - y0 ? Math.max(t + 14, f - h) : Math.max(y0, Math.min(f - h - 4, mid - h * .5)), head = Math.max(f - 100 * u, y0 + 12.5 * u);
    return (palm ? `<path opacity="${palm.toFixed(2)}" transform="translate(${(end - vw * k).toFixed(1)} ${top.toFixed(1)}) scale(${k.toFixed(4)}) translate(${-vx} ${-vy})" d="${HAND_PATH}"/>` : '') + (palm < 1 ? `<path opacity="${(1 - palm).toFixed(2)}" transform="translate(${(end - 31 * u).toFixed(1)} ${(head + 157 * u).toFixed(1)}) scale(${u.toFixed(3)})" d="${PERSON_PATH}"/>` : '');
  });
  cv.dataset.look = look; const st = $('h_stage'), p = noseAt(cv, isDisc(sp)), z = new DOMMatrix(getComputedStyle(st).transform).a, sw = st.offsetWidth, sh = st.offsetHeight;   // z: on a phone on its side the stage is drawn smaller
  crackGlass(hero, st, s.cm, tankFor(f), {x: 0, y: 0, w: W, h: H}, {x: Math.min(.95, (st.offsetLeft + sw / 2 + (p.x - sw / 2) * z) / W), y: (st.offsetTop + sh / 2 + (p.y - sh / 2) * z) / H});
}
// A fish as an outline: a thin line around its pixels, without the gaps inside.
const fishLines = {};
function fishLine(id) {
  if (fishLines[id]) return fishLines[id];
  const b = spriteBox(id), g = spriteGrid(id), out = new Set(), key = (x, y) => y * 1000 + x, todo = [[-1, -1]];   // out: everything around the fish
  while (todo.length) { const [x, y] = todo.pop(); if (x < -1 || y < -1 || x > b.w || y > b.h || out.has(key(x, y)) || (g[b.y + y] || [])[b.x + x] && x >= 0 && y >= 0 && x < b.w && y < b.h) continue; out.add(key(x, y)); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const o = (x, y) => out.has(key(x, y)); let d = '';
  for (let y = 0; y <= b.h; y++) for (let x = 0; x < b.w; x++) if (o(x, y) !== o(x, y - 1)) { const a = x; while (x + 1 < b.w && o(x + 1, y) !== o(x + 1, y - 1)) x++; d += `M${a} ${y}H${x + 1}`; }
  for (let x = 0; x <= b.w; x++) for (let y = 0; y < b.h; y++) if (o(x, y) !== o(x - 1, y)) { const a = y; while (y + 1 < b.h && o(x, y + 1) !== o(x - 1, y + 1)) y++; d += `M${x} ${a}V${y + 1}`; }
  return fishLines[id] = d;
}
// The Tank tab: the fish in its own tank, to scale, inside the outline of its adult size.
// Once it needs more room the picture zooms out to the tank it needs, like on My tanks: its own tank is the white box, with the fish as it is today in it.
let SC = null, scRaf = 0;   // SC: what is on screen (cm: the fish, l w h: the tank, in: how much of the zoomed-out look, x y: where the fish is) and where it is going (to)
function drawScale(f, F, s, Linf) {
  const {A, sp, G} = F, box = $('hero'); if (!box.clientWidth) return;
  const M = G || tankModel({tank: f.tank, custom: f.custom, fish: [{id: f.id, fishId: f.id}]}), m = s.cm >= Linf && s.m > 0 ? 1200 : Math.max(0, s.m), fits = M.fits(Math.min(m, HORIZON_MONTHS)), up = m && !fits ? tankNeeded(M, m) : null, seen = up || M.tank;   // 1200 months: everybody full grown
  const fresh = !SC || SC.box !== box, to = {cm: s.cm, l: seen.l, w: seen.w, h: seen.h, in: up ? 1 : 0, palm: handAt(box.clientWidth, box.clientHeight - (box.clientWidth > 700 ? 64 : 54), seen)};
  if (fresh) SC = {box, ...to, x: null, y: null}; Object.assign(SC, {to, f, F, s, sp, Linf, T: M.tank});
  if (fresh || calmMQ.matches) { Object.assign(SC, to, {x: null}); cancelAnimationFrame(scRaf); scRaf = 0; scalePic(); }
  else if (!scRaf) { let last = performance.now(); const step = now => { if (!SC.box.isConnected || !SC.box.clientWidth) { scRaf = 0; SC = null; return; } const dt = Math.min(50, Math.max(0, now - last)); last = now; scRaf = scalePic(dt) ? requestAnimationFrame(step) : 0; }; scRaf = requestAnimationFrame(step); }
  const next = nextTankAt(F, f, {...s, m: m || s.m});
  $('fk_fit').className = 'lkpill ' + (fits ? 'b' : 'o');
  $('fk_fit').textContent = fits ? (s.m === 0 ? 'Fits today' : 'Still fits') : m ? tmNeeds(M, m) : 'Tank too small';
  const line = $('fk_up'); line.hidden = fits || !m; if (!line.hidden) line.innerHTML = `<b>${tmNeeds(M, m)} by then.</b> ${next.custom ? `No standard tank is that big. Plan a custom tank or pond, at least ${fp(next.l, next.w).replace(/ /g, '\u00a0')}.` : `A ${volTxt(next.gal)} tank, ${fp(next.l, next.w).replace(/ /g, '\u00a0')}, leaves some room to grow.`}`;
}
function scalePic(dt = 0) {   // one picture, a moment behind the slider. True while something is still moving
  const {box, to, f, F, s, sp, Linf, T} = SC, W = box.clientWidth, H = box.clientHeight, big = W > 700, floor = H - (big ? 64 : 54), top = big ? 34 : 26, words = H < 330 ? 62 : big ? 132 : 104, k = dt ? 1 - Math.exp(-dt / 80) : 1; let busy = false;
  ['cm', 'l', 'w', 'h', 'in'].forEach(q => { SC[q] += (to[q] - SC[q]) * k; if (Math.abs(to[q] - SC[q]) < Math.max(.004, to[q] * .0015)) SC[q] = to[q]; else busy = true; });
  if (SC.palm !== to.palm) { SC.palm = dt ? to.palm > SC.palm ? Math.min(1, SC.palm + dt / 180) : Math.max(0, SC.palm - dt / 180) : to.palm; busy = true; }
  const seen = {l: SC.l, w: SC.w, h: SC.h}, px = W / (seen.l * 2.54), o0 = SC.in ? ownBox(T, seen, W, floor + 4) : null, own = o0 && !o0.same ? o0 : null;
  heroWho(box, (W, H, t, f) => whoLooks(W, f, seen, SC.palm)); box.style.setProperty('--in', SC.in.toFixed(3));
  box.querySelector('.scover').innerHTML = own ? `<i class="tmown" style="left:${own.x}px;top:${own.y}px;width:${own.w}px;height:${own.h - 5}px"></i>` : '';
  const size = (id, cm, w1, h1) => { const b = spriteBox(id), w = drawnCm(id, cm) * px, h = w * b.h / b.w, q = Math.min(1, w1 * spanOf(id) / w, h1 / h); return {id, b, w: w * q, h: h * q, cut: q < 1}; };
  const put = (cls, z, x, y) => { const el = box.querySelector('.' + cls), bmp = fishBitmap(z.id, Math.max(3, Math.min(Math.round(z.w), z.b.w))); el.width = bmp.width; el.height = bmp.height; el.getContext('2d').drawImage(bmp, 0, 0); el.style.cssText = `left:${(x - z.w / 2).toFixed(1)}px;top:${(y - z.h / 2).toFixed(1)}px;width:${z.w.toFixed(1)}px`; el.hidden = false; };
  const say = (cls, text, x, y) => { const e = box.querySelector('.' + cls); e.hidden = !text; if (!text) return; if (e.textContent !== text) e.textContent = text; const w = e.offsetWidth; e.style.left = Math.max(12, Math.min(W - w - 12, x - w / 2)) + 'px'; e.style.top = y + 'px'; };
  // the fish itself: in the open water, clear of its old tank where there is room for that
  const me = size(lookOf(sp, SC.cm, f.sex), SC.cm, W * .95, (floor - top) * .97), free = own && own.y - words > me.h + 10, aside = own && own.x > me.w + 26;
  let x1 = aside ? Math.max(me.w / 2 + 8, Math.min(own.x - 12 - me.w / 2, Math.max(own.x / 2, me.w / 2 + (big ? 84 : 58)))) : W * .5;
  const cap = v => Math.max(me.h > floor - words ? top + me.h / 2 : words + me.h / 2, Math.min(floor - 4 - me.h / 2, v)), y1 = cap(free && !aside ? (words + own.y) / 2 - 4 : words + (floor - words) * .46);
  if (me.w > W * .95) x1 = W * .975 - me.w / 2;   // a ray whose tail does not fit any more: the disc stays in the picture
  if (SC.x === null) { SC.x = x1; SC.y = y1; } SC.x += (x1 - SC.x) * k; SC.y += (y1 - SC.y) * k; if (Math.hypot(x1 - SC.x, y1 - SC.y) < .6) { SC.x = x1; SC.y = y1; } else busy = true;
  put('sfish', me, SC.x, SC.y); sizeTag(box, s, SC.x, SC.y - me.h / 2, SC.y + me.h / 2, floor);
  const cv = box.querySelector('.sfish'); cv.dataset.look = me.id; if (!own) { const p = noseAt(cv, isDisc(sp)); SC.nose = {x: Math.min(.95, p.x / W), y: p.y / H}; }
  crackGlass(box, cv, SC.cm, T, own ? {x: own.x, y: own.y, w: own.w, h: own.h - 5} : {x: 0, y: 0, w: W, h: H}, SC.nose || {x: .93, y: .5});
  // its adult size around it, as long as it is not there yet
  const line = box.querySelector('.sadult'), z = size(lookOf(sp, Linf, f.sex), Linf, W * .93, floor - words - 24), grown = SC.cm / Linf >= .93 || me.w > z.w * .9; line.toggleAttribute('hidden', grown);
  if (!grown) { const x = Math.min(W * .97 - z.w / 2, Math.max(z.w / 2 + W * .03, SC.x)), y = Math.max(words + 22 + z.h / 2, Math.min(floor - 3 - z.h / 2, SC.y));
    line.setAttribute('viewBox', `0 0 ${z.b.w} ${z.b.h}`); line.style.cssText = `left:${(x - z.w / 2).toFixed(1)}px;top:${(y - z.h / 2).toFixed(1)}px;width:${z.w.toFixed(1)}px;height:${z.h.toFixed(1)}px`; if (line._id !== z.id) { line._id = z.id; line.innerHTML = `<path d="${fishLine(z.id)}"/>`; }
    say('sadult_t', `Adult, ${fl(Linf)}${wideWord(sp)}${z.cut && Linf * px > W ? `, ${isDisc(sp) ? 'wider' : 'longer'} than this tank` : ''}`, x, y - z.h / 2 - 23);
  } else say('sadult_t', '');
  // and as it is today: in its own tank once that is the smaller one
  const away = Math.abs(SC.cm / F.now - 1) > .06, now = away ? size(lookOf(sp, F.now, f.sex), F.now, own ? Math.min(W * .5, own.w - 16) : W * .5, Math.min((floor - words) * .5, own ? own.h - 14 : 1e4)) : null, tag = box.querySelector('.sown_t'); tag.hidden = !own;
  const out = own && (own.h < 74 || own.w < tag.offsetWidth + 20 || now && own.h < now.h + 50), x0 = own ? own.x + 10 : 16;   // out: no room in the box for the name of the tank, so it goes above it
  if (own) { tag.style.left = `${out ? Math.max(12, Math.min(W - tag.offsetWidth - 12, own.x + own.w / 2 - tag.offsetWidth / 2)) : own.x + 9}px`; tag.style.top = `${out ? own.y - 30 : floor - 33}px`; }
  if (now) { const y = floor - now.h / 2 - (own ? out ? 9 : 42 : 12); put('stoday', now, x0 + now.w / 2, y); const e = box.querySelector('.stoday_t'); say('stoday_t', `Today, ${fl(F.now)}${wideWord(sp)}`, 0, y - 11); e.style.left = `${x0 + now.w + 8}px`; if (own && x0 + now.w + 14 + e.offsetWidth > own.x + own.w) e.hidden = true; } else { box.querySelector('.stoday').hidden = true; say('stoday_t', ''); }
  return busy;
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
  sl.min = 0; sl.max = 1000;
  pillWire(sl, () => slideHero(+sl.value));
  sl.addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key]; if (d) { e.preventDefault(); moveHero(d); } });   // a month at a time, not a thousandth of the bar
  // with a mouse the tank itself can be dragged too; a finger on it swipes to the next fish
  hero.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button, .tmsl')) { from = {x: e.clientX, u: +sl.value}; hero.setPointerCapture(e.pointerId); } });
  hero.addEventListener('pointermove', e => { if (from && Math.abs(e.clientX - from.x) > 4) slideHero(from.u + (e.clientX - from.x) * 1000 / hero.clientWidth); });
  ['pointerup', 'pointercancel'].forEach(k => hero.addEventListener(k, () => { from = null; }));
}
// ----- An easter egg: 7 quick taps on a red tail catfish on My fish bring back its first drawing on every page, and 7 more the new one -----
let rtcTaps = 0, rtcLast = 0, rtcFrom = null, rtcAt = null;   // rtcAt: where the last tap that counted was
$('fishView').addEventListener('pointerdown', e => { rtcFrom = {x: e.clientX, y: e.clientY}; }, true);
$('fishView').addEventListener('click', e => {
  const hero = e.target.closest('#hero'), f = curFish(), {clientX: x, clientY: y} = e; if (!hero || !f || f.speciesId !== RTC || e.target.closest('button, .tmsl')) return;
  const quick = rtcTaps > 0 && e.timeStamp - rtcLast < 900, same = quick && Math.hypot(x - rtcAt.x, y - rtcAt.y) < 30;   // same: it swam off to eat between two taps, and the finger is still where it was
  const on = !(rtcFrom && Math.hypot(x - rtcFrom.x, y - rtcFrom.y) > 8) && (same || [...hero.querySelectorAll('canvas')].some(c => { const r = c.getBoundingClientRect(); return r.width && x > r.left - 12 && x < r.right + 12 && y > r.top - 12 && y < r.bottom + 12; }));   // on the fish itself, and not the end of a drag
  if (!on) { rtcTaps = 0; return; }
  rtcTaps = quick ? rtcTaps + 1 : 1; rtcLast = e.timeStamp; rtcAt = {x, y}; if (rtcTaps >= 7) { rtcTaps = 0; rtcSwap(x, y); }
});
function rtcSwap(x, y) {
  ogRtc = !ogRtc; try { if (ogRtc) localStorage.setItem('fishgrow.rtc', 'og'); else localStorage.removeItem('fishgrow.rtc'); } catch (e) {}
  [spriteCache, spriteBoxes, fishLines, mouths, bitmaps].forEach(c => Object.keys(c).forEach(k => { if (k.startsWith(RTC)) delete c[k]; }));   // everything drawn from the other one
  feedStop(); navHTML = ''; render(); renderTanks(); renderDay(); alsoUnits(); renderFish(); navSoon();
  const hero = $('hero'), r = hero.getBoundingClientRect(), p = document.createElement('div'), px = Math.max(100, Math.min(r.width - 100, x - r.left)), py = y - r.top, tops = [...hero.querySelectorAll('canvas')].map(c => c.getBoundingClientRect()).filter(b => b.width && x > b.left - 12 && x < b.right + 12 && y > b.top - 12 && y < b.bottom + 12).map(b => b.top - r.top); p.className = 'rtcpop'; p.style.cssText = `left:${px}px;top:${py}px;--up:${Math.round(Math.max(120, Math.min(py, ...tops) - 26) - py)}px`;   // --up: the words go just above the fish
  p.innerHTML = `${Array.from({length: 18}, (_, i) => { const a = i / 18 * 6.283, d = 58 + i * 37 % 46; return `<i style="--x:${Math.round(Math.cos(a) * d * 1.25)}px;--y:${Math.round(Math.sin(a) * d)}px;--s:${[6, 9, 5][i % 3]}px"></i>`; }).join('')}<b>${ogRtc ? 'og' : 'new'} rtc art!</b>`;
  p.setAttribute('role', 'status'); hero.append(p); setTimeout(() => p.remove(), 2600);
}
const noLength = () => !($('lg_size') && $('lg_size').value);
wireSwipe('fishView', {   // in the tank: the next fish, and round again at both ends. The tank stays, the fish and the words about it move
  ready: (v, at) => DB.fish.length > 1 && at.closest('#hero') && noLength(),
  panes: v => v.querySelectorAll('#hero > :not(.lkart, .scover, .lkarr, .dotsbtn, .tmsl, .sharebtn, .tkunits, .tplay, .tpnote, .tmurk, .twipe)'),
  step: go => fishStep(go)
}, {   // anywhere else: the next tab
  ready: v => v.querySelector('.fpane') && noLength(),
  panes: v => v.querySelectorAll('.fpane'),
  step: go => { const n = FISH_TABS.length, i = FISH_TABS.findIndex(x => x[0] === fishTab); setFishTab(FISH_TABS[(i + go + n) % n][0]); }
});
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
// The first row of the log: the size it started at, which can be corrected
function startRow(f, sp) {
  const day = `<td>${showDate(f.acquired)}<small>${guessed(f) ? 'a guess' : 'starting size'}</small></td>`, w = lenWord(sp).toLowerCase();
  if (startOpen !== f.id) return `<tr class="startrow">${day}<td>${fl(f.startCm)}</td><td><button type="button" class="btn small" onclick="editStart()" aria-label="Change the starting size">Edit</button></td></tr>`;
  return `<tr class="startrow on">${day}<td colspan="2"><div class="stedit"><span><input type="number" id="st_size" min="0.5" step="0.1" inputmode="decimal" value="${+(f.startCm / toCm(1)).toFixed(1)}" aria-label="Starting ${w} in ${unit}" onkeydown="if (event.key === 'Enter') saveStart(); else if (event.key === 'Escape') editStart()"> ${unit}</span><span><button type="button" class="btn small primary" onclick="saveStart()">Save</button> <button type="button" class="btn small" onclick="editStart()">Cancel</button></span></div><p class="hint" id="st_msg" role="status"></p></td></tr>`;
}
function editStart() {
  const on = startOpen !== DB.sel; startOpen = on ? DB.sel : ''; renderFish();
  if (on) { $('st_size').focus({preventScroll: true}); $('st_size').select(); } else { const b = document.querySelector('.startrow button'); if (b) b.focus({preventScroll: true}); }
}
function saveStart() {
  const f = DB.fish.find(x => x.id === DB.sel), v = parseFloat($('st_size').value);
  if (!okLen(v)) { $('st_msg').textContent = tooLong(v) ? LONG_MSG : 'Enter a size.'; return; }
  setStart(f, toCm(v)); heroM = 0; tkMem.fk = null; save(); editStart();
}
function setStart(f, cm) {
  if (realLength(f, cm, f.acquired)) return;   // it was a guess from Breeding
  const a = f.anchor;
  if (a && !f.measurements.some(m => m.date <= a.date)) {   // an age typed by hand was worked out from the old size: keep that age, and fit its pace to the new size
    const sp = SP.find(s => s.id === f.speciesId), top = f.adultCm || sp.L_inf_cm, age = f.k && a.cm < top ? sp.t0 - Math.log(1 - a.cm / top) / f.k - (isoDate(a.date) - isoDate(f.acquired)) / YR - sp.t0 : 0;
    if (age >= .02 && cm < top) f.k = -Math.log(1 - cm / top) / age; else delete f.k;
    delete f.anchor;
  }
  f.startCm = cm;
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
    <span><b>${days > 0 ? 'Next measurement' : 'Time to measure'}</b><small>${days > 0 ? `${showDate(localISO(due))} &middot; in ${days} day${days === 1 ? '' : 's'}` : guess ? 'The length so far is a guess' : `Last one ${showDate(lastDate)}`}. ${clk('Tap')} to log a ${lenWord(F.sp).toLowerCase()}.</small></span>
    <span class="plus" aria-hidden="true">${logOpen ? '&times;' : '+'}</span></button>`;
}

// Which tank the fish is in and who shares it.

// ----- The tank at the top of each of the four tabs -----
function stepFish(d) {   // the arrows on the tank: the next fish, and round again at both ends
  fishStep(d);
  const b = document.querySelector('#fstage .lkarr.' + (d < 0 ? 'l' : 'r')); if (b) b.focus({preventScroll: true});
}
const fishArrows = () => DB.fish.length < 2 ? '' : `<button type="button" class="lkarr l" onclick="stepFish(-1)" aria-label="Previous fish">${icon('back')}</button><button type="button" class="lkarr r" onclick="stepFish(1)" aria-label="Next fish">${icon('next')}</button>`;
function fishStage(f, F) {
  const murk = murkLayer(fishTankOf(f)), end = `${isSample(f) ? '' : dotsBtn(`fishDots('${f.id}', this)`, f.name)}${tankUnits()}${fishArrows()}</div>`;
  if (fishTab === 'tank') return `<div class="lk in scale" id="hero" role="group">${lkArt('look')}<div class="scover" aria-hidden="true"></div><svg class="sadult" aria-hidden="true" hidden></svg><canvas class="lkf stoday" hidden></canvas><canvas class="lkf sfish bobs"></canvas><span class="tsz bobs" aria-hidden="true" hidden></span>${murk}
      <div class="lkmon sm"><small id="h_unit"></small><b id="h_age"></b></div><div class="lkpills"><span class="lkpill" id="fk_fit"></span></div><span class="lktag sadult_t" hidden></span><span class="lktag stoday_t" hidden></span><b class="tmtag own sown_t" hidden>${F.link ? esc(F.link.T.name) : 'Its tank'}, ${volTxt(F.A.tank.gal)}</b>${tmSlider('h_sl', 'Drag to see it grow')}${end}<div class="timerow"></div>`;
  if (fishTab === 'growth') return growStage(f, F, murk + end);
  if (fishTab === 'care') { const d = feeding(f), foods = d.care.foods.slice(0, 3), id = lookOf(F.sp, F.now, f.sex), big = document.documentElement.clientWidth > 640, b = spriteBox(id), w = Math.min(big ? 380 : 215, (big ? 210 : 150) * b.w / b.h);
    return `<div class="lk in feedtank" id="hero" role="group" aria-label="${esc(f.name)} at feeding time">${lkArt('look')}${!calmMQ.matches ? '' : [...foods, ...foods, ...foods].slice(0, 7).map((x, i) => `<i class="crumb" style="--x:${[52, 64, 45, 73, 58, 39, 68][i]}%;--y:${[17, 26, 33, 38, 47, 50, 11][i]}%;animation-delay:${-i * .7}s">${pixelPic(FOOD_ART[foodPic(x)])}</i>`).join('')}
      <div class="fishmid low">${lkFish(id, w, 'bobs')}</div>${murk}<div class="lkmon sm"><small>${d.auto ? 'Fed for you' : 'Next feed'}</small><b>${d.next}</b></div><div class="lkpills"><span class="lkpill">${d.rule[0].toUpperCase() + d.rule.slice(1)}</span>${f.lastFed && !d.auto ? `<span class="lkpill b">${d.since === 0 ? 'Fed today' : `Last fed ${d.since === 1 ? 'yesterday' : daysTxt(d.since) + ' ago'}`}</span>` : ''}</div>${end}`; }
  return `<div class="lk in slid" id="hero" role="group">${lkArt('look')}<div class="fishmid" id="h_stage"><canvas id="h_fish" class="bobs" aria-hidden="true"></canvas></div>${murk}
      <div class="lkmon sm who"><small id="h_unit"></small><b id="h_age"></b></div><div class="lkpills"><span class="lkpill" id="h_like"></span><span class="lkpill b" id="h_pace"></span></div>${playHTML(fishTankOf(f), 1)}${shareBtn('fish', 'Share a growth card')}${tmSlider('h_sl', 'Drag to see it grow')}${end}<div class="timerow"></div>`;
}
// Growth: the water line stands for the longest the fish can be in its tank, so you see it come out of the water.
function growStage(f, F, end) {
  const {A, sp, at, now, need, q} = F, W = stageW(), big = W > 640, H = big ? 500 : 372, steps = big ? [0, 6, 12, 18, 24] : [0, 12, 24], len = m => m ? Math.max(now, at(m)) : now;
  const over = need && q.p50 <= 0, lim = over ? (A.Lc > 0 && A.Lc < now ? A.Lc : now * .86) : need ? Math.max(now, at(q.p50)) : A.Lc, last = len(24), hiCm = Math.max(last, Math.min(lim, last * 1.5));
  const ids = steps.map(m => lookOf(sp, len(m), f.sex)), boxes = ids.map(spriteBox), wide = steps.map((m, i) => drawnCm(ids[i], len(m)));
  const x = m => (big ? .1 : .15) * W + m / 24 * W * (sideMQ.matches ? !big ? .6 : W < 720 ? .64 : .68 : big ? .78 : .68), px = Math.min(W * (big ? .19 : .3) / Math.max(...wide), (big ? 130 : 84) / Math.max(...wide.map((w, i) => w * boxes[i].h / boxes[i].w)));
  const y0 = H - (big ? 96 : 84), y1 = big ? 132 : 116, y = cm => y0 - cm / hiCm * (y0 - y1), line = Math.max(big ? 112 : 92, y(Math.min(lim, hiCm)));
  const pts = Array.from({length: 49}, (_, i) => `${i ? 'L' : 'M'}${x(i / 2).toFixed(1)} ${y(len(i / 2)).toFixed(1)}`).join('');
  const fish = steps.map((m, i) => { const w = Math.max(12, wide[i] * px), h = w * boxes[i].h / boxes[i].w, X = Math.max(12, Math.min(W - w - 12, x(m) - w / 2)), Y = y(len(m)) - h / 2, out = len(m) > lim * 1.001; return `${lkFish(ids[i], w, 'at', `left:${X.toFixed(1)}px;top:${Y.toFixed(1)}px`)}<span class="gtag${out ? ' o' : ''}" style="left:${(X + w / 2).toFixed(1)}px;top:${(Y + h + 4).toFixed(1)}px">${fl(len(m))}</span><span class="lktag gw" style="left:${x(m).toFixed(1)}px">${m === 0 ? 'Now' : m % 12 ? m + ' months' : m === 12 ? '1 year' : '2 years'}</span>`; }).join('');
  const name = esc(f.name), vol = volTxt(A.tank.gal), say = over ? `${name} is already too big for ${vol}` : need ? `${name} outgrows ${vol} in ${dateAt(q.p50)}, at ${fl(lim)}` : `${name} should fit in ${vol} for life`;
  return `<div class="lk in grow" id="hero" role="img" aria-label="${say}. ${steps.map(m => `${m ? `In ${m} months` : 'Now'} ${fl(len(m))}`).join(', ')}" style="height:${H}px">${lkArt('look', `data-air="${Math.round(line)}"`)}<svg class="gline" width="${W}" height="${H}" aria-hidden="true"><path d="${pts}"/></svg>${fish}<div class="gsay"><b>The water line is the tank limit</b><span>${say}</span></div>${end}`;
}

const growArt = F => lkRise(Array.from({length: 13}, (_, i) => Math.max(F.now, F.at(i))), F.A.map.Linf);   // the coming year
function homeView(f, F) {
  const {A, now, q, need} = F, others = F.link ? F.link.T.fish.map(e => DB.fish.find(x => x.id === e.fishId)).filter(x => x && x.id !== f.id) : [];
  const used = F.fitsNow ? F.space / A.tank.gal : null;
  const plan = F.home ? `openPlan('${F.home.id}')` : "setFishTab('tank')", up = !need ? lkBox('Bigger tank', 'Not needed', q.p10 < 1e8 ? 'but borderline' : 'big enough for life', '', "setFishTab('tank')") : q.p50 <= 0 ? lkBox('Bigger tank', 'Now', 'already too small', 'o alert', plan) : lkBox('Bigger tank in', countdown(q.p50), `around ${dateAt(q.p50)}`, 'o ' + needCls(q.p50), plan);
  const len = lkBox(isDisc(F.sp) ? 'Adult width' : 'Adult size', fl(Math.max(now, A.map.Linf)), '<span id="h_full"></span>', 'lenbox', "setFishTab('growth')", lkSide(now / Math.max(now, A.map.Linf))), rate = lkBox('Growth rate', '+' + fl(F.rate), 'a month', '', "setFishTab('growth')", growArt(F));
  const room = used === null ? '' : lkBox('Tank room used', Math.round(used * 100) + '%', `${volTxt(roundVol(F.space))} of ${volTxt(A.tank.gal)}`, '', 'fishEdit()', lkWater(used));
  // on a computer: everything once, in one row of numbers and one of things to do. The slider is in the tank
  if (!phoneMQ.matches) return `<div class="ovpc"><div class="lkboxes"${room ? '' : ' style="--n:3"'}>${len}${rate}${room}${up}</div>
    ${sexRow(f)}
    ${logOpen ? logCard(f) : ''}
    <div class="ovtri">${isSample(f) ? sampleMates(f) : matesCard(f, F, others, true)}${feedDock(f)}${measureDock(F, f)}</div></div>`;
  return `<div class="ovtop"><div class="lkboxes">${len}${up}</div></div>
    <div class="ovduo">${isSample(f) ? '' : matesCard(f, F, others)}</div>
    ${sexRow(f)}
    ${logOpen ? logCard(f) : ''}
    <div class="ovduo">${feedDock(f)}${measureDock(F, f)}</div>
    <div class="lkboxes"${room ? '' : ' style="--n:1"'}>${room}${rate}</div>`;
}
function matesCard(f, F, others, short) {   // short: a narrow card, so a full tank is not named fish by fish
  const all = others.map(x => `${esc(x.name)}${x.count > 1 ? ` &times; ${x.count}` : ''}`), names = short && all.length > 3 ? `${all.slice(0, 2).join(', ')} and ${all.length - 2} more` : all.join(', '), vol = volTxt(F.A.tank.gal);
  return `<div class="card mates">${others.length ? `<span class="mpics" aria-hidden="true">${others.slice(0, short ? 2 : 3).map(x => smallFish(lookNow(x), 42)).join('')}</span>` : ''}<div><b>${!F.link ? 'Not in a tank yet' : others.length ? `Lives with ${names}` : 'Lives on its own'}</b><small>${F.link ? `In <button type="button" class="linkbtn" onclick="openTank('${F.link.T.id}')">${esc(F.link.T.name)}</button>, ${vol}` : `A ${vol} tank is assumed`}</small></div><button type="button" class="btn small" onclick="moveAsk('${f.id}', this)">${F.link ? 'Move' : 'Choose a tank'}</button></div>`;
}
function sampleHome(f) {   // a sample fish belongs in its sample tank, so both pages give the same dates
  const x = isSample(f) && homeTanks().find(({T}) => isSample(T) && T.fish.some(e => e.own === f.id)); return x ? x.T : null;
}
function sampleMates(f) {
  const T = sampleHome(f); if (!T) return ''; const M = tankModel(T), rest = M.gs.filter(g => g.e.own !== f.id), all = rest.map(g => esc(g.name) + (g.n > 1 ? ` &times; ${g.n}` : ''));
  return `<div class="card mates"><span class="mpics" aria-hidden="true">${rest.slice(0, 2).map(g => smallFish(iconOf(g.sp, g.at(0), g.sex), 42)).join('')}</span><div><b>Lives with ${all.length > 3 ? `${all.slice(0, 2).join(', ')} and ${all.length - 2} more` : all.join(' and ')}</b><small>In ${esc(T.name.replace(' (sample data)', ''))}, ${volTxt(M.tank.gal)}</small></div><button type="button" class="btn small" onclick="openTank('${T.id}')">See tank</button></div>`;
}

// The plan for a fish you already have: it starts in its current tank and follows the fitted growth.
function fishPlan(f, F) {
  const {A, now, q, need} = F, sp = {...F.sp, sex: f.sex, k: A.map.k * A.pNow, L_inf_cm: A.map.Linf};
  const curves = {mid: makeCurve(sp, now, SCEN.mid), fast: makeCurve(sp, now, SCEN.fast), slow: makeCurve(sp, now, SCEN.slow)};
  const fits = F.fitsNow && (!need || q.p50 > 0);
  const own = !fits ? null : {tank: A.tank, own: true, start: 0, end: need ? q.p50 : null, endFast: need ? q.p10 : null, endSlow: need && q.p90 < 1e8 ? q.p90 : null};
  const mates = F.G ? tankModel({...F.home, fish: F.home.fish.filter(e => F.link ? e.fishId !== f.id : e.speciesId !== f.speciesId)}).need : null, P = planSteps(curves, f.count, sp, own, mates);   // a tank for everyone who lives with it
  // full grown, for when no tank on the list is big enough
  const L = Math.max(now, A.map.Linf) / 2.54, mega = fullTank(F.G ? F.G.peak : {vol: volNeeded(L, f.count), l: sp.length_multiplier * L, w: sp.width_multiplier * L});
  return {sp, P: trimPlan(P, mega), mega};
}
function fishEdit() { setFishTab('tank'); const c = $('fishset'); c.scrollIntoView({block: 'start'}); window.scrollBy(0, -90); const i = c.querySelector('input, select'); if (i) i.focus({preventScroll: true}); }
function showTanks() { $('fishtanks').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }

function tankView(f, F) {
  const {A, sp, now, need, q, last} = F, plan = fishPlan(f, F), P = plan.P;
  const row = (ic, title, sub, val) => `<div class="srow"><i class="ico">${icon(ic)}</i><div><b>${title}</b><small>${sub}</small></div><em>${val}</em></div>`;
  const report = `<div class="sheet"><div class="shead"><span>${esc(f.name)} today</span><span>${showDate(todayISO())}</span></div>
      ${row('ruler', lenWord(sp), last ? 'Last logged ' + showDate(last.date) : 'Estimated from its starting size', fl(now))}
      ${row('tank', 'Tank', 'Current home', volTxt(A.tank.gal))}
      ${F.G ? row('fish', 'Tankmates', 'Counted in the dates above', F.G.gs.reduce((a, g) => a + g.n, 0) - f.count) : row('fish', 'Tank limit', isDisc(sp) ? 'Widest ray it can hold' : 'Longest fish it can hold', A.Lc > 0 ? fl(A.Lc) : 'None')}
      ${row('need', 'Needs today', `At least a ${fp(sp.length_multiplier * now / 2.54, sp.width_multiplier * now / 2.54)} base`, volTxt(F.space))}
      ${row('up', 'Adult needs', F.G ? 'Everyone, fully grown' : 'When fully grown', volTxt(plan.mega.gal))}</div>`;
  const by = q.p50 <= 0 ? 'now' : `by ${dateAt(q.p50)}`, all = F.home ? groupPlan(F.home, F.G || tankModel(F.home)) : null, next = all && all.steps[1] || P.steps.find(s => !s.own), mega = all ? all.mega : plan.mega;   // the button names the tank that comes next in the list
  const go = F.home ? `openPlan('${F.home.id}')` : 'showTanks()';   // a fish in a tank: the plan is for everyone in it, on My tanks
  const move = !need ? `<div class="lkgo calm"><span><b>No bigger tank needed</b><small>${q.p10 < F.inf ? 'Borderline for an adult, so keep an eye on it' : `${volTxt(A.tank.gal)} is big enough for life`}</small></span></div>`
    : next && !next.beyond ? lkCard(`Move up to ${volTxt(next.tank.gal).replace(' ', '&nbsp;')}`, `${fp(next.tank.l, next.tank.w)}, ${by}`, go, needCls(q.p50)) : lkCard('Plan a custom tank or pond', `At least ${megaShape(all || P, mega) ? fp(mega.l, mega.w) : volTxt(mega.gal)} for life, needed ${by}`, go, needCls(q.p50));
  const top = `<div class="tktop"><p class="scnote" id="fk_up" aria-live="polite" hidden></p>${move}<p class="hint scsay">${F.link ? esc(F.link.T.name) + ', ' : ''}${esc(tn(A.tank))}, ${esc(tkDims(A.tank))}. The fish is drawn to scale. Drag the slider to see the tank it will need.</p></div>`;

  const tanks = F.home ? '' : `<div class="bytanks" id="fishtanks"><h2>Upgrade path</h2>${fishTimelineRows(f, plan)}
      <p class="hint">Each fish is drawn at the size it will be when that tank is outgrown.${F.G ? ' The bigger tanks have room for everyone it lives with.' : ''}${f.speciesId === 'red-tail-catfish' ? ` For one adult, Seriously Fish says about ${volTxt(10368 / L_PER_GAL)}.` : ''}</p></div>`;

  const lk = F.link;
  const home = isSample(f) ? '' : `<div class="wide"><label for="st_home">Which tank</label><select id="st_home" onchange="setHome(this.value)">${lk ? '' : '<option value="" selected>Not in a tank yet</option>'}${ownTanks().map(t => `<option value="${t.id}" ${lk && lk.T === t ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}${lk && lk.T.fish.length === 1 ? '' : '<option value="__new">+ New tank</option>'}${lk ? '<option value="">Take it out of the tank</option>' : ''}</select></div>`;
  const settings = `<div class="card" id="fishset"><h2>Fish and tank settings</h2><div class="grid">
      ${isSample(f) ? '' : `<div class="wide"><label for="st_name">Name</label><input type="text" id="st_name" maxlength="60" value="${esc(f.name)}" onchange="updateFish('name', this.value.trim() || curFish().name)"></div>`}
      ${home}
      <div class="wide"><label for="st_tank">Tank size</label><select id="st_tank" onchange="settingsTank('fish', this.value)">${tankOptions(f.tank)}</select></div>
      <div class="wide-m"><label for="st_count">How many of this kind</label><input type="number" id="st_count" min="1" max="999" value="${f.count}" onchange="updateFish('count', this.value)"></div>
      ${customDimsHTML('st', f.tank === CUSTOM ? f.custom : null, "saveCustom('fish')")}
      ${lk ? `<div class="row" style="align-items:end"><button type="button" class="btn" onclick="openTank('${lk.T.id}')">Open tank</button></div>` : ''}</div>
      ${F.G && lk ? `<p class="hint">Lives with ${joinNames(lk.T.fish.map(e => DB.fish.find(x => x.id === e.fishId)).filter(x => x && x.id !== f.id).map(x => `${esc(x.name)}${x.count > 1 ? ` &times; ${x.count}` : ''}`))}. Changing the size changes ${esc(lk.T.name)} for every fish in it.</p>` : ''}</div>`;
  return top + tanks + `<div class="pc2">${report}${settings}</div>`;
}
// The cards are built by the same code as Before you buy, which reads what it needs from upCtx.
function fishTimelineRows(f, plan) {
  upCtx = {P: plan.P, sp: plan.sp, n: f.count, mid: plan.P.mid, mine: true, mega: plan.mega};
  return tankSteps(upCtx);
}

// ---------- little pictures for the habit boxes (pixel art, 16 x 16) ----------
const HABIT_INK = {c: '#ffbba9', C: '#ff7c58', e: '#ffe3da', E: '#f4511e', k: '#17262f', w: '#ffffff', g: '#8fa0a8', G: '#5b6d76', s: '#dcc48c', S: '#a98f5a', b: '#3f9fe0', B: '#a8dcf8', o: '#f28c28', y: '#f7c43d', r: '#e0492f', n: '#55bd6a', N: '#2e8049', m: '#7d4f2b', M: '#b57d49', p: '#f2778f', P: '#c94d68', h: '#ffc4d6', l: '#b4e67a', L: '#7fc744', R: '#a92b1f'};
const HABIT_ART = {
  saw: ['................', '................', '................', '..k....k....k...', '.kwk..kwk..kwk..', '.kwwk.kwwk.kwwk.', '.kwwwkkwwwkkwwwk', 'kkkkkkkkkkkkkkkk', 'kggggggggggggggk', 'kgGggGggGggGggGk', 'kGGGGGGGGGGGGGGk', '.kkkkkkkkkkkkkk.', '................', '................', '................', '................'],
  rocks: ['................', '................', '......kkkk......', '.....kgggwk.....', '....kggggggk....', '....kggggGGk....', '..kkkGGGGGkkkk..', '.kssskkkkkkgggk.', 'ksssssk..kgggwgk', 'ksssSSk..kggGGGk', '.kkkkk....kkkkk.', 'SsSssSsSsssSsSsS', 'sSsssSssSsSssSss', '................', '................', '................'],
  feed: ['................', '..g.g.g....ggg..', '..g.g.g...gwwgg.', '..g.g.g...gwggg.', '..g.g.g...ggggg.', '..ggggg...ggggg.', '...ggg.....ggg..', '....g.......g...', '....g.......g...', '....g.......g...', '....g.......g...', '....G.......G...', '....G.......G...', '....G.......G...', '....G.......G...', '................'],   // feeding. meal, with the fish, is only for fish that eat other fish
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
  tank: ['................', '................', 'kkkkkkkkkkkkkkkk', 'kggggggggggggggk', 'kwwwwwwwwwwwwwwk', 'kbbbbbbbbbbbbbbk', 'kbbbbbbbbbbbbbbk', 'kbobbooobbbbbbbk', 'kboooookobbbbbbk', 'kbobbooobbbbnbbk', 'kbbbbbbbbbbbnbbk', 'kbbbbbbbbbnbnbbk', 'kssssssssssssssk', 'kSsssSsssSsssSsk', 'kkkkkkkkkkkkkkkk', '................'],
  fish: ['................', '................', '......kkkkk.....', '.....kooook.....', 'kk...koooookk...', 'kokkkoooooooook.', 'koookoooooowkook', '.koooooooookkook', '.koooooooooooook', 'koookyyooooooyk.', 'kokkkyyyyyyyyk..', 'kk...kkyyyykk...', '......koookk....', '......kkkk......', '................', '................'],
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
const HABIT_PIC = {'Venomous tail': 'sting', 'Sharp sides': 'saw', 'Heater guard': 'heater', 'Needs papers': 'papers', 'Territorial': 'alone', 'Swallows gravel': 'rocks', 'Smooth floor': 'rocks', 'Sandy floor': 'rocks', 'Eats small fish': 'meal', 'Eats tiny fish': 'meal', 'Eats most things': 'feed', 'Greedy': 'feed', 'Eats fry': 'meal', 'Messy eater': 'filter', 'Messy': 'filter', 'Breaks heaters': 'heater', 'Escape artist': 'lid', 'Jumper': 'lid', 'Floor space first': 'space', 'Long tank': 'space', 'Grows large': 'space', 'Big space': 'space', 'Very active': 'space', 'Likes cover': 'wood', 'Plenty of cover': 'wood', 'Hides': 'wood', 'Air breather': 'bubbles', 'Bubble nests': 'bubbles', 'Night feeder': 'moon', 'Dim light': 'moon', 'Shady spots': 'moon', 'Shade': 'moon', 'Eats snails': 'snail', 'May nip fins': 'nip', 'Upsets shy fish': 'nip', 'Males chase': 'nip', 'Males compete': 'nip', 'Nippy tankmates': 'nip', 'More females': 'nip', 'Digs': 'dig', 'Clean water': 'water', 'Water changes': 'water', 'Hard water': 'water', 'Cool water': 'temp', 'Gentle flow': 'flow', 'Breeds readily': 'fry', 'Likes greens': 'plant', 'Surface cover': 'plant', 'Planted tank': 'plant', 'Keep alone': 'alone', 'Keep one': 'alone', 'Never just two': 'nip', 'Sucks on slime': 'nip', 'Small groups': 'peace', 'Small mouth': 'feed', 'Dyed fish': 'papers', 'Eats plants': 'plant', 'Tall tank': 'space', 'Not with guppies': 'alone', 'Small jars': 'jar', 'Peaceful': 'peace', 'Always swimming': 'space', 'Needs oxygen': 'bubbles', 'Keep weed out': 'plant', 'Careful with medicine': 'jar', 'Cool winter': 'temp', 'Check the law': 'papers', 'Sharp teeth': 'nip', 'Strong beak': 'snail'};
// foods, in the same 16 x 16 pixel art; the first pattern that fits a food's name picks its picture
const FOOD_ART = {
  flakes: ['................', '................', '..kkkk.....kk...', '.krrrrk...kyyk..', '.krrrrrk.kyyyyk.', '..krrrrkkyyyyk..', '...kkkkkkkyyk...', '......knnkkk....', '.....knnnnk.kkk.', '.....knnnnkkoook', '....kkknnkkooook', '..kkyykkk.kooook', '.kyyyyyk..koook.', '.kyyyyyk...kkk..', '..kyykk.........', '...kk...........'],
  worm: ['................', '................', '.............kk.', '........kk..kppk', '.......kPPk.kppk', '......kPPPPkpppk', '.....kppPPPkppk.', '.....kppkpppppk.', '....kpppkkpppk..', '..k.kppk..kpk...', '.kpkkppk...k....', 'kppppppk........', '.kppppk.........', '..kpppk.........', '...kkk..........', '................'],
  bloodworm: ['................', '........kk......', '.......krrk.....', '..k...krrrrk....', '.krk.krrkkrrk...', '.krrkkrk..krrk..', '..krrrrk...krrk.', '...krkk.....kk..', '....kkkk........', '....krrrk....kk.', '...krrkrrk..krrk', '...krk.krrkkrrk.', '..krrk..krrrrrk.', '..krk....krrrk..', '...k......kkk...', '................'],
  daphnia: ['................', '................', '....kkkkk.......', '...kpppppk......', '..kppkkkppkk....', '..kppkwkpPppk...', 'PPPppkkkpPPppk..', '...kppppppPpPpk.', 'PPPPkhppppppPPk.', 'P..khhppPPppppk.', '.PPPkhhpppppppk.', '.P..khhhhppppppk', '.P...khhhhkkkppk', '......kkkk...kPk', '..............k.', '................'],
  mussel: ['................', '................', '........kkkkk...', '......kkGGGGGk..', '.....kbbGGGGook.', '....kbbbbGGoook.', '...kbbbGGooooGk.', '..kbbbGGoyooGk..', '..kbGGGoyoGGGk..', '.kbGGooyoGGGk...', '.kGGGooGGGGk....', '.kGGGGGGGGk.....', '..kGGGGGkk......', '...kkkkk........', '................', '................'],
  fillet: ['................', '................', '................', '.....kkkkkkkkkk.', '....kwpwwwwpwwwk', '...kwpwwwwpwwwk.', '...kpwwwwpwwwwk.', '..kpwwwwpwwwwk..', '..kwwwwpwwwwpk..', '.kwwwwpwwwwpk...', '.kwwwpwwwwpwk...', 'kwwwpwwwwpwk....', 'kwwpwwwwpwwk....', '.kkkkkkkkkk.....', '................', '................'],
  bait: ['................', '................', '................', '................', '.k..............', 'kgk...kkkkkk....', 'kggkkkGGGGGGkk..', '.kggGGGGGGGGkGk.', '..kgggggggggggk.', '.kggwwwwwwwwwwk.', 'kggkkkwwwwwwkk..', 'kgk...kkkkkk....', '.k..............', '................', '................', '................'],
  peas: ['..kkkk..........', '.kLLLLk.........', 'kLllLLLk..kkkk..', 'kLllLLLk.kLLLLk.', 'kLLLLlnkkLllLLLk', 'kLLLLnnkkLllLLLk', '.kLnnnk.kLLLLlnk', '..kkkk..kLLLLnnk', '.....kkkkkLnnnk.', '....kLLLLkkkkk..', '...kLllLLLk.....', '...kLllLLLk.....', '...kLLLLlnk.....', '...kLLLLnnk.....', '....kLnnnk......', '.....kkkk.......'],
  cucumber: ['................', '.....kkkkkk.....', '....kNNNNNNk....', '...kNNnnnnNNk...', '..kNnnwwwwnnNk..', '.kNNnwwywwwnNNk.', '.kNnwwwwwywwnNk.', '.kNnwywwwwwwnNk.', '.kNnwwwwwwywnNk.', '.kNnwwywwwwwnNk.', '.kNNnwwwywwnNNk.', '..kNnnwwwwnnNk..', '...kNNnnnnNNk...', '....kNNNNNNk....', '.....kkkkkk.....', '................'],
  fruit: ['................', '..........kkk...', '.......kkkkNk...', '.....kkk..kk....', '....kk....k.....', '....k.....k.....', '..kkkkk...k.....', '.krrrrrk.kkkkk..', 'kroorrrrkrrrrrk.', 'krorrrrkroorrrrk', 'krrrrrrkrorrrrrk', 'krrrrrRkrrrrrrrk', '.krrRRkkrrrrrrRk', '..kkkk..krrrRRk.', '.........kkkkk..', '................'],
  banana: ['................', '................', '................', '................', '...k............', '..kyk...........', '.kmyyk..........', '.kmyyyk.....kkk.', '.kmyyyyk...kyymk', '..kyyyyykkkyyymk', '...kyyyyyyyyyymk', '....kyyyyyyyssmk', '.....kyyyyssssk.', '......kssssskk..', '.......kkkkk....', '................'],
  wafer: ['................', '................', '................', '.....kkkkkk.....', '...kknnnnnnkk...', '..knnnnnnNnnnk..', '.knnnNnnnnnnnnk.', '.knnnnnnnnnNnnk.', '.knnNnnNnnnnnnk.', '.kNnnnnnnnnnnNk.', '.kNNNnnnnnnNNNk.', '..kNNNNNNNNNNk..', '...kkNNNNNNkk...', '.....kkkkkk.....', '................', '................'],
  frozen: ['................', '................', '...kkkkkkkkkk...', '..kBBBBBBBBBBk..', '..kBwwBBBBBBBk..', '..kBwBBBBBBBBk..', '..kBBBBrBBBBBk..', '..kBBBrBrBBBBk..', '..kBBBBBBrBBBk..', '..kBBBBrBBBBBk..', '..kBBBrBrBBwBk..', '..kBBBBBBBwBBk..', '..kBBBBBBBBBBk..', '...kkkkkkkkkk...', '................', '................'],
  squid: ['................', '......kkkk......', '....kkpppPkk....', '...kpkpppPkPk...', '...kpppppPPPk...', '....kppppPPk....', '....kppppPPk....', '....kppppPPk....', '.....kkppkk.....', '....kppppPpk....', '...kpkpkkpkpk...', '...kpkpkkpkpk...', '....kpkppkpk....', '....kpkppkpk....', '.....kpkkpk.....', '......k..k......'],
  frog: ['................', '................', '................', '...kkkk..kkkk...', '..knnwnkknwnnk..', '..knknnkknnknk..', '..knnnnnnnnnnk..', '..knnnnnnnnnnk..', '.knnnnnnnnnnnnk.', '.knnnnnnnnnnnnk.', '.knnnkkkkkknnnk.', '..knnnnnnnnnnk..', '...kNNNNNNNNk...', '....kkkkkkkk....', '................', '................'],
  pellets: ['................', '................', '.....kkkk.......', '....kMMMmk......', '...kMMMMmmk.....', '...kMMMmmmk.....', '....kmmmmkkkk...', '.kkkkkkkkkMMMk..', 'kMMMmk..kMMMmmk.', 'kMMMmmk.kMMmmmk.', 'kMMmmmk..kmmmk..', 'kkmmmk....kkk...', '..kkk...........', '................', '................', '................'],
  prawn: ['................', '....kkkkkkk.....', '..kkeccCCCCkk...', '.keecccCCCCCCk..', '.keccccCCCCCCck.', '.kccccCCCCCCccck', '..kkkkkkkkCCccck', '..........kkccck', '...........kccck', '...........kccCk', '......kkkkkCCCCk', '.....kEEEEECCCk.', '......kkEEEECk..', '.....kkkkEEEk...', '....kEEEEEkk....', '.....kkkkk......'],
  bug: ['...k........k...', '....k......k....', '.....k....k.....', '......kkkk......', '.k...kMMmmk...k.', '..k.kkkkkkkk.k..', '...kkMMMMMMkk...', '....kkkkkkkk....', '.kkkMMMkkMMmkkk.', 'k..kMoMkkMMmk..k', '...kMoMkkMMmk...', '.kkkMMMkkMMmkkk.', 'k..kMMMkkMMmk..k', '....kMMkkMmk....', '.....kMkkmk.....', '......kkkk......'],
  leaf: ['................', '..........kkkk..', '.......kkknnnk..', '.....kknnnnNnk..', '....knnnnnNnnk..', '...knnnnnNnnnk..', '..knnnNnNnnnk...', '..knnnnNnnnnk...', '.knnNnNnnnnk....', '.knnnNnnnnk.....', '.knnNnnnkk......', '.kkNnkkk........', '.kNkk...........', 'kNk.............', '.k..............', '................'],
  feeder: ['................', '................', '................', '.....kkkkk......', 'k...kyyoook.....', 'kkkkyooooookk...', 'kokooooooowkok..', 'kookoooooookook.', 'kokooooooooook..', 'kkkkooooooookk..', 'k...kooooook....', '.....kkkkk......', '................', '................', '................', '................'],
  meat: ['................', '.........kkkk...', '.......kkMMMMkk.', '......kMMwMMMMmk', '.....kMMwMMMMMmk', '.....kMMMMMMMMmk', '.....kMMMMMMMmmk', '.....kmMMMMMmmk.', '......kmmmmmmk..', '.....kwkmmmkk...', '....kwwkkkk.....', '.kkkwwk.........', 'kwwwwk..........', 'kwwwk...........', '.kwwk...........', '..kk............'],
};
const FOOD_PIC = [[/beef|chicken/, 'meat'], [/feeder/, 'feeder'], [/frog/, 'frog'], [/big pieces|large, hard/, 'pellets'], [/brine|daphnia/, 'daphnia'], [/bloodworm|live food/, 'bloodworm'], [/earthworm|mealworm/, 'worm'], [/prawn|shrimp|krill/, 'prawn'],
  [/mussel|snail|crab/, 'mussel'], [/squid/, 'squid'], [/fish strips|white fish/, 'fillet'], [/lancefish|whitebait|sprats|whole fish/, 'bait'], [/insect|cricket/, 'bug'], [/frozen/, 'frozen'], [/algae|spirulina/, 'wafer'], [/^peas/, 'peas'], [/cucumber|courgette/, 'cucumber'],
  [/banana/, 'banana'], [/fruit/, 'fruit'], [/spinach|lettuce|vegetable/, 'leaf'], [/flake|most foods|dried food|dry food|freeze-dried/, 'flakes'], [/./, 'pellets']];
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
  const due = addDays(isoDate(last ? last.date : f.acquired), 35), wait = Math.round((due - isoDate(todayISO())) / DAY);
  return `<div class="lkboxes">${lkBox('This month', '+' + fl(months[0]), `slowing to +${fl(months[11])}${phoneMQ.matches ? '' : ' in a year'}`, '', '', growArt(F))}${lkBox('Next measurement', wait > 0 && !guessed(f) ? dateTxt(due, {month: 'short', day: 'numeric'}) : 'Now', wait > 0 && !guessed(f) ? `in ${daysTxt(wait)}, ${clk('tap')} to log` : clk('tap to log it'), wait > 0 && !guessed(f) ? '' : 'o', 'toggleLog()', wait > 0 && !guessed(f) ? lkMarks(1 - wait / 35) : '')}</div>
    ${logOpen ? logCard(f) : ''}
    <div class="card"><h2>Measurements</h2><table class="logtbl"><thead><tr><th>Date</th><th>${lenWord(sp)}</th><th></th></tr></thead><tbody>
      ${logs.slice(0, few ? 3 : logs.length).map(m => `<tr><td>${showDate(m.date)}</td><td>${fl(m.cm)}</td><td><button class="btn small danger" onclick="delMeasurement('${m.id}')">Delete</button></td></tr>`).join('')}
      ${few ? '' : startRow(f, sp)}</tbody></table>
      ${logs.length > 4 ? `<button type="button" class="linkbtn more" onclick="allLogs = !allLogs; renderFish()">${few ? `Show all ${logs.length}` : 'Show fewer'}</button>` : ''}
      ${logOpen ? '' : `<button type="button" class="btn primary logbtn" onclick="toggleLog()">Log a ${lenWord(sp).toLowerCase()}</button>`}</div>
    ${vs === null ? '' : `<div class="card mates vscurve">${statCurvePic(fl(latestL) === fl(expected) ? '0%' : (vs >= 0 ? '+' : '') + Math.round(vs) + '%')}<div><b>${fl(latestL) === fl(expected) ? 'Right on' : `${Math.abs(Math.round(vs))}% ${vs > 0 ? 'above' : 'below'}`} the species average</b><small>${fl(latestL)} at the last log.${fl(latestL) === fl(expected) ? '' : ` The average is ${fl(expected)}.`}</small></div></div>`}
    <div class="card"><h2>Logged vs predicted</h2>${fishChart(A)}
      <div class="legend"><span><i style="background:var(--pt);border-radius:50%;width:10px"></i>Your measurements</span><span><i style="background:var(--accent)"></i>Fitted to your fish</span><span><i style="background:var(--band)"></i>Likely range</span><span><i style="border-top:2px dashed var(--muted);height:0"></i>Species average</span><span><i style="border-top:2px dashed var(--bad-ink);height:0"></i>Tank limit</span></div>
      ${notes.map(n => `<p class="hint insight">${n}</p>`).join('')}</div>
    <p class="hint">${esc(sp.name)} growth values are ${sp.confidence}-confidence starting guesses; your measurements override them as you log more.</p>`;
}

function careView(f, F) {
  const feed = feeding(f), care = feed.care;
  return `<div class="card"><h2>Feeding</h2>
      <div class="week">${feed.week}</div>
      ${feedJars(f, F)}
      <h3 class="fdh">What to feed</h3>${[['Main food', care.foods, ''], ['Sometimes', care.sometimes, 'some'], ['Avoid', care.avoid, 'no']].filter(x => x[1].length).map(([t, l, c]) => `<div class="fdrow"><b>${t}</b><div class="food">${l.map(x => foodChip(x, c)).join('')}</div></div>`).join('')}
      <p class="hint">${noteTxt(care.feed_note)}</p>
      <details class="fdset" ${feedOpen === null ? (feed.every ? '' : 'open') : feedOpen ? 'open' : ''} ontoggle="feedOpen = this.open"><summary><span><b>${feed.every ? 'Change the schedule' : 'No schedule yet'}</b><small>${!feed.every ? 'Choose how often to feed' : feed.auto ? 'Each feeding is logged for you' : 'You get a reminder on feeding days'}</small></span></summary>
      <div class="feedpick"><label for="st_feed">Schedule</label><select id="st_feed" onchange="setFeed(this.value)">${FEED_EVERY.map(([v, t]) => `<option value="${v}" ${String(feed.every || '') === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <h3 class="fdh">Logging</h3><div class="subtabs two fdlog"><button type="button" class="${feed.auto ? '' : 'on'}" aria-pressed="${!feed.auto}" onclick="setFeedAuto(false)">Remind me</button><button type="button" class="${feed.auto ? 'on' : ''}" aria-pressed="${feed.auto}" onclick="setFeedAuto(true)">Log it for me</button></div>
      <p class="hint">${feed.auto ? 'Counts as fed on every feeding day, so Home stops asking. Switch back if you start missing days.' : (feed.every ? 'Home and Overview show when feeding is due, and you ' + clk('tap') + ' once it is done.' : 'Pick a schedule and Home and Overview will show when feeding is due.') + ' Never miss a day, or use an auto feeder? Let the app log it.'}</p></details></div>
    <h2 class="sect">Habits and setup</h2><div class="habits">${care.habits.map(h => habitBox(HABIT_PIC[h[0]], h[0], noteTxt(h[1]))).join('')}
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

const fishHome = new Map();   // fish: the id of its tank
// The fish in the order the page shows them. On computers that is tank by tank, like the menu on the left.
function fishRow() {
  if (!sideMQ.matches) return DB.fish; fishHome.clear();
  navList().forEach(x => x.M.gs.forEach(g => { const f = fishOf(g, x.T); if (f && DB.fish.includes(f) && !fishHome.has(f)) fishHome.set(f, x.T.loose ? '' : x.T.id); }));
  return [...fishHome.keys(), ...DB.fish.filter(f => !fishHome.has(f))];
}
function fishStep(go) { const l = fishRow(), n = l.length; selectFish(l[(l.findIndex(x => x.id === DB.sel) + go + n) % n].id); }
function fishBar(sel) {   // computers: all your fish at the top of My fish, with a line between two tanks
  const list = fishRow(), home = f => fishHome.get(f) || '';
  return `<div class="dyff fshb" role="group" aria-label="Your fish">${list.map((f, i) => `${i && home(f) !== home(list[i - 1]) ? '<i class="cut" aria-hidden="true"></i>' : ''}<button type="button" data-f="${f.id}" aria-pressed="${f.id === sel}" title="${esc(f.name)}" onclick="selectFish('${f.id}')"><span class="hsq">${smallFish(lookNow(f), 58)}</span><b>${esc(f.name)}${f.count > 1 ? ` &times;${f.count}` : ''}</b></button>`).join('')}<button type="button" class="ad" onclick="toggleAdd()" aria-label="Add a fish"><span class="hsq" aria-hidden="true">+</span><b>Add</b></button></div>`;
}
function fishBarSee(row, left) {   // stays where you left it, and moves only as far as needed to show the fish you picked
  const on = row.querySelector('[aria-pressed="true"]'); row.scrollLeft = left; if (!on) return;
  const a = on.offsetLeft - row.offsetLeft - 50, b = a + on.offsetWidth + 100; row.scrollLeft = a < left ? a : b > left + row.clientWidth ? b - row.clientWidth : left; rowMore(row);
}
function renderFish() {
  const v = $('fishView'), bar = v.querySelector('.fshb'), barAt = bar ? bar.scrollLeft : 0, barKey = !!bar && bar.contains(document.activeElement); settle(v);
  // keep half-typed form values across re-renders
  const keep = {}; v.querySelectorAll('input,select').forEach(el => { if (el.id) keep[el.id] = el.value; });
  syncTanks();
  if (!DB.fish.length) DB.fish = sampleFish();
  const f = DB.fish.find(x => x.id === DB.sel) || DB.fish[0], only = !hasOwn(DB.fish);
  DB.sel = f.id;
  const showForm = adding;
  if (heroFish !== f.id) { heroFish = f.id; heroM = 0; allLogs = false; startOpen = ''; feedOpen = null; }
  const F = showForm ? null : fishFacts(f);
  const head = (ask, sub, pic) => `<div class="vhead"><div><h1>My fish</h1>${ask ? `<p class="ask-h">${ask}</p>` : ''}<p class="sub">${sub}</p></div>${pic ? `<div class="ava">${smallFish(pic, 50)}</div>` : ''}</div>`;
  const chips = () => `<div class="chips">${DB.fish.map(x => { const on = x.id === f.id;
    return `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${esc(x.name)}" title="${esc(x.name)}" onclick="selectFish('${x.id}')">${smallFish(lookNow(x), 34)}${on ? `<span>${esc(lidName(x.name))}</span>` : ''}${on && isSample(x) ? SAMPLE_TAG : ''}</button>`; }).join('')}</div>`;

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
    v.innerHTML = h; v.classList.add('plainpage'); restore(v, keep); paintChipFish(v); return;
  }

  const kind = `${kindOf(F.sp, f.sex) === f.name ? '' : esc(kindOf(F.sp, f.sex)) + ' &middot; '}about ${fmtAge(F.age).replace('about ', '')} old${mumOf(f.id) ? ` &middot; <button type="button" class="linkbtn" onclick="homeBreed('${mumOf(f.id).id}')">Breeding</button>` : ''}`;
  let h = `<h1 class="vh">My fish: ${esc(f.name)}</h1>` + lkLid(sideMQ.matches ? fishBar(f.id) : chips(), '', `${sideMQ.matches ? '' : '<button type="button" class="chip add" onclick="toggleAdd()" aria-label="Add a fish">+</button>' + (isSample(f) ? '' : `<button type="button" class="lkic bin" onclick="delPick(DB.sel, this)" aria-label="Delete fish" title="Delete">${icon('trash')}</button>`)}<button type="button" class="lkic${isSample(f) ? '' : ' pconly'}" onclick="fishEdit()" aria-label="Edit ${esc(f.name)}" title="Edit">${icon('pen')}</button>`) + `<div class="fstage bleed" id="fstage">${fishStage(f, F)}${fishTab === 'tank' || fishTab === 'home' ? '' : '<i class="lkledge"></i>'}</div>`;
  h += `<div class="subtabs" role="group" aria-label="View">${FISH_TABS.map(([k, t, pic]) => `<button type="button" class="${k === fishTab ? 'on' : ''}" aria-pressed="${k === fishTab}" onclick="setFishTab('${k}')">${icon(pic)}${t}</button>`).join('')}</div>`;
  let notes = fishTab === 'home' ? mumOf(f.id) ? `<p class="fsub"><button type="button" class="linkbtn" onclick="homeBreed('${mumOf(f.id).id}')">See her page on Breeding</button></p>` : '' : `<p class="fsub"><b>${esc(f.name)}</b> &middot; ${kind}</p>`;
  if (only) notes += `<p class="samplenote">This is a sample fish so you can look around. Changes to it aren't saved.</p>`;
  if (guessed(f)) notes += `<p class="samplenote">Added from Breeding, so ${esc(f.name)}'s ${f.anchor ? 'length is a guess' : 'length and age are guesses'}. <button type="button" class="linkbtn" onclick="homeLog('${f.id}')">Log a real length</button></p>`;
  h += `<div class="fpane">${notes}${fishTab === 'tank' ? tankView(f, F) : fishTab === 'growth' ? growthView(f, F) : fishTab === 'care' ? careView(f, F) : homeView(f, F)}</div>`;
  if (isSample(f) && !only) h += `<div class="samplebar"><span>This is sample data.</span><button class="btn small" onclick="delFish(true)">Remove sample</button></div>`;
  v.innerHTML = h; v.classList.remove('plainpage');
  if (sideMQ.matches) {
    const q = s => [...v.querySelectorAll(s)], pane = v.querySelector('.fpane'), g = sideOpen(v, q('.lklight, #fstage'), [pane, ...q('.samplebar, .fishfoot')]); g.classList.add('low'); if (fishTab === 'home') g.classList.add('tall');
    if (fishTab === 'tank') $('fishtanks') ? sideUnder(g, [], q('#fishtanks')) : sideUnder(g, q('.pc2 > *'), []);
    if (fishTab === 'growth') { const c = pane.querySelector('.legend').closest('.card'), w = [c, ...(c.nextElementSibling ? [c.nextElementSibling] : [])]; sideUnder(g, [], w); }
    if (fishTab === 'care') sideUnder(g, [], q('.fpane > .sect, .habits, .caresrc'));
  }
  restore(v, keep);
  paintChipFish(v);
  showChip(v); placeTabs(); navSoon();
  const row = v.querySelector('.fshb'); if (row) { fishBarSee(row, barAt); if (barKey) row.querySelector('[aria-pressed="true"]').focus({preventScroll: true}); }
  lkPaint(v);
  if (fishTab === 'home' || fishTab === 'tank') { wireHero(); drawHero(); }
  if (fishTab === 'care') feedHero(true);
}
