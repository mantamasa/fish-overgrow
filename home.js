
// =====================================================================
// HOME: swipe through your tanks; the panel under the tank follows the one in view: what to do and when, its fish, your tanks
// Uses helpers from the main script, My fish (feeding, upgradeDoor, drawWeeds) and Breeding (predictDrop).
// =====================================================================
let homeSel = null, homeList = [], homeAim = 0, homeGoing = false;   // id of the tank in view; the tanks as {T, M}, the first to outgrow first; the one being scrolled to, and whether it was picked by name

// Your tanks, plus one of its own for each fish that isn't in any tank yet. Before anything is added: the sample tank.
function homeTanks() {
  syncTanks();
  const loose = ownFish().filter(f => !fishLink(f)).map(f => ({id: 'f:' + f.id, name: `${f.name}'s tank`, tank: f.tank, custom: f.custom, loose: true, fish: [{id: f.id, fishId: f.id}]}));
  let list = ownTanks().concat(loose);
  if (!list.length) { if (!TDB.tanks.length) TDB.tanks = [sampleTank()]; list = TDB.tanks.slice(); }
  const rank = M => !M.gs.length ? 1e7 : M.outgrown === null ? 1e6 : M.outgrown;
  return list.map(T => ({T, M: tankModel(T)})).sort((a, b) => rank(a.M) - rank(b.M));
}
const homeFish = M => M.gs.map(g => g.linked).filter(Boolean);
const homeUntil = m => { const d = new Date(); d.setDate(d.getDate() + m * 30.44); return d; };
// Months until this tank is too small, or null for never. A fish on its own has a finer estimate, the one My fish shows.
const homeLasts = ({M}) => { const f = homeFish(M); if (f.length !== 1 || M.gs.length !== 1) return M.outgrown; const F = fishFacts(f[0]); return F.need ? F.q.p50 : null; };
const homeNames = list => { const n = list.map(x => esc(x.name)); return n.length < 3 ? n.join(' and ') : `${n[0]}, ${n[1]} and ${n.length - 2} more`; };

// ----- What needs doing in this tank, soonest first -----
// pic: a drawing from HABIT_ART. p: what comes first on the same day.
function homeAgenda(x0) {
  const {T, M} = x0, today = isoDate(todayISO()), list = [], fish = homeFish(M), add = x => list.push(x);
  const feedSay = l => l.length < 3 ? `Feed ${homeNames(l)}` : 'Feed your fish';
  const hungry = fish.filter(f => feeding(f).next === 'Today');
  if (hungry.length) add({t: today, word: 'Today', pic: 'meal', p: 1, title: feedSay(hungry), sub: hungry.length === 1 ? feeding(hungry[0]).rule : hungry.length < 3 || hungry.length === fish.length ? `${hungry.length} fish are hungry` : homeNames(hungry), act: 'Fed', go: `homeFed('${hungry.map(f => f.id).join(',')}')`});
  else {
    const later = fish.filter(f => !feeding(f).auto).map(f => { const d = feeding(f); return {f, d, wait: d.every ? Math.max(0, d.every - d.since) : null}; }).filter(x => x.wait !== null).sort((a, b) => a.wait - b.wait);
    if (later.length) { const next = later.filter(x => x.wait === later[0].wait); add({t: addDays(today, next[0].wait), pic: 'meal', p: 1, title: feedSay(next.map(x => x.f)), sub: next.length === 1 ? next[0].d.rule : next.length < 3 || next.length === fish.length ? `${next.length} fish` : homeNames(next.map(x => x.f))}); }
  }
  // a length every five weeks, like the bar on My fish
  const logs = fish.map(f => { const m = f.measurements.map(x => x.date).sort().pop() || f.acquired; return {f, last: m, due: addDays(isoDate(m), 35)}; }).sort((a, b) => a.due - b.due), late = logs.filter(x => x.due <= today);
  if (late.length) add({t: today, word: 'Now', pic: 'space', p: 5, title: `Measure ${homeNames(late.map(x => x.f))}`, sub: late.length === 1 ? guessed(late[0].f) ? 'her length is a guess' : `last one ${showDate(late[0].last)}` : 'to keep the dates accurate', act: 'Log', go: `homeLog('${late[0].f.id}')`});
  else if (logs.length) add({t: logs[0].due, pic: 'space', p: 5, title: `Measure ${esc(logs[0].f.name)}`, sub: guessed(logs[0].f) ? 'her length is a guess' : `last one ${showDate(logs[0].last)}`, act: 'Log', go: `homeLog('${logs[0].f.id}')`});
  const w = waterState(T);   // once a first water change has been logged
  if (w.last) add({t: w.left <= 0 ? today : w.due, word: w.left < 0 ? 'Now' : w.left === 0 ? 'Today' : '', pic: 'water', p: 3, title: 'Change the water', sub: w.since ? `last done ${daysTxt(w.since)} ago` : 'done today', ...(w.since ? {act: 'Done', go: `homeWater('${T.id}')`} : {})});
  else if (!isSample(T) && !T.loose && M.gs.length) add({t: today, day: 'Any time', pic: 'water', p: 3, title: 'Change the water', sub: 'not logged yet', act: 'Done', go: `homeWater('${T.id}')`});
  // breeding fish in this tank, or with no tank chosen (those show under every tank so they aren't missed)
  BDB.females.filter(x => !isSample(x) && LB.species.some(s => s.id === x.speciesId)).forEach(x => {
    const placed = TDB.tanks.some(t => t.id === x.tankId), alone = !placed && x.fishId; if (placed ? x.tankId !== T.id : alone && T.id !== 'f:' + x.fishId) return;   // on My fish but in no tank: only under her own slide
    const sp = lbSpecies(x.speciesId), where = placed ? '' : ' &middot; no tank chosen', view = {pic: 'fry', p: 4, anyTank: !placed && !alone, act: 'View', go: `homeBreed('${x.id}')`}, last = byDate(x.births).pop();
    const due = (from, to, title) => { if (to >= today) add({t: from > today ? from : today, word: from > today ? '' : 'Now', title, sub: `${esc(x.name)} &middot; ${dateRange(from, to)}${where}`, ...view}); };
    if (layers(sp)) {
      if (!last) return;
      const day = n => addDays(isoDate(last.date), n), [s0, s1] = sp.free_swim_days, [w0, w1] = sp.separate_weeks;
      if (!x.fryOnly && today <= day(s1)) due(day(s0), day(s1), 'Take the father out');
      else due(day(w0 * 7), day(w1 * 7), 'Separate young males');
    } else if (!x.fryOnly) {
      const p = predictDrop(x); if (p.why) return;
      const over = p.end < today;
      add({t: p.start > today ? p.start : today, word: p.start > today ? '' : 'Now', title: `${esc(x.name)}'s fry are ${over ? 'overdue' : 'due'}`, sub: dateRange(p.start, p.end) + where, ...view});
    }
  });
  const lasts = M.gs.length ? homeLasts(x0) : null;
  if (lasts !== null) {
    const now = lasts <= 0;
    add({t: now ? today : addDays(today, lasts * 30.44), word: now ? 'Now' : '', month: lasts > 2, big: now, pic: 'tank', p: 2, title: 'Get a bigger tank', sub: now ? 'This one is too small' : `in about ${countdown(lasts)}`, act: 'Plan', go: homeUpgradeGo(T, M)});
  }
  return list.sort((a, b) => a.t - b.t || !!b.word - !!a.word || a.p - b.p);
}
function homeDay(x) {
  if (x.word || x.day) return x.day || 'Today';
  const n = Math.round((x.t - isoDate(todayISO())) / DAY);
  return x.month ? dateTxt(x.t, {month: 'short', year: 'numeric'}) : n < 1 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? dateTxt(x.t, {weekday: 'long'}) : dateTxt(x.t, {month: 'short', day: 'numeric'});
}
// the jobs along a line, under the day they are for
const homeLine = jobs => jobs.map((x, i) => { const d = homeDay(x); return `${i && homeDay(jobs[i - 1]) === d ? '' : `<h3 class="hday${d === 'Today' ? ' now' : ''}">${d}</h3>`}<div class="hjob${x.big ? ' big' : x.word ? ' hot' : ''}"><span class="hpic2">${pixelPic(HABIT_ART[x.pic])}</span><div class="hbox"><span class="tx"><b>${x.title}</b><small>${x.sub}</small></span>${x.act ? `<button type="button" class="do" onclick="${x.go}" aria-label="${x.act}: ${x.title}">${x.act}</button>` : ''}</div></div>`; }).join('');

// ----- The tank itself, one slide each -----
// One fish of yours: its own Tank tab. Several, or the sample: the page of that tank.
const homeUpgradeGo = (T, M) => { const f = homeFish(M); return f.length === 1 && M.gs.length === 1 ? `homePlan('${f[0].id}')` : `openTank('${T.id}', true)`; };
function homeSlide({T, M}, i) {
  const n = M.gs.reduce((a, g) => a + g.n, 0), o = M.outgrown, many = homeList.length > 1, lasts = homeLasts({T, M});
  const [a, b] = !n ? ['An empty tank', 'ready for fish'] : lasts === null ? ['Everyone fits', 'for life'] : lasts <= 0 ? ['Too small already', 'time for a bigger tank'] : [n === 1 ? 'Your fish fits' : 'Everyone fits', `until ${dateTxt(homeUntil(lasts), {month: 'long', year: 'numeric'})}`];
  return `<div class="hslide" role="group" aria-label="${esc(T.name)}, tank ${i + 1} of ${homeList.length}"><div class="lktitle"><b>${a}</b> <b class="w2">${b}</b></div>
    <div class="ltank">${lkArt('lamp')}<div class="hwhen"><b>${esc(T.name.replace(' (sample data)', ''))}${isSample(T) ? SAMPLE_TAG : ''}</b><small>${volTxt(M.tank.gal)}${i === 0 && many && o > 0 ? ', first to outgrow' : ''}</small></div><div class="hstage"></div>${murkLayer(T)}${shareBtn('tank', 'Share this tank', T.id)}</div></div>`;
}
// The fish in rows, drawn to scale with each other and never overlapping.
function homeSwim(stage, M) {
  const all = []; M.gs.forEach(g => { for (let k = 0; k < g.n; k++) { const id = lookOf(g.sp, g.at(0), g.sex === 'mix' ? (k % 2 ? 'm' : 'f') : g.sex); all.push({id, cm: drawnCm(id, g.at(0)), k}); } });
  all.sort((a, b) => a.k - b.k || b.cm - a.cm);   // one of each kind before seconds, in case there are too many to show
  const fish = all.slice(0, 9).sort((a, b) => b.cm - a.cm).map(x => { const b = spriteBox(x.id); return {...x, box: b, tall: x.cm * b.h / b.w}; }); if (!fish.length) return;
  const big = stage.clientWidth > 700, W = stage.clientWidth - 8, H = stage.clientHeight, rows = Array.from({length: fish.length < 2 ? 1 : fish.length < 5 ? 2 : 3}, () => ({fish: [], w: 0, h: 0}));
  fish.forEach(x => { const r = rows.slice().sort((a, b) => a.w - b.w)[0]; r.fish.push(x); r.w += x.cm; r.h = Math.max(r.h, x.tall); });
  const wide = Math.max(...rows.map(r => r.w)), tall = rows.reduce((a, r) => a + r.h, 0);
  const s = Math.min(W * .8 / wide, H * .8 / tall, (big ? fish.length === 1 ? 360 : 310 : fish.length === 1 ? 200 : 176) / fish[0].cm, (big ? 230 : 130) / Math.max(...fish.map(f => f.tall)));   // screen pixels per cm
  rows.sort((a, b) => a.h - b.h);   // small ones higher up, clear of the big one
  const free = (H - tall * s) / rows.length; let y = 0;
  rows.forEach((r, ri) => {
    const spare = W - r.w * s; let gap = spare / (r.fish.length + 1); const nudge = r.fish.length === 1 && rows.length > 1 ? (ri % 2 ? -.5 : .75) * gap : (ri % 2 ? -.3 : .3) * gap;
    let x = 4 + gap + nudge; const mid = y + (r.h * s + free) / 2, right = x + r.w * s + gap * (r.fish.length - 1);
    if (ri === rows.length - 1 && right > W - 52) {   // the lowest row leaves the corner to the share button, closing up when it is full
      x = Math.max(4, x - (right - (W - 52)));
      if (r.fish.length > 1) gap = Math.max(4, Math.min(gap, (W - 52 - x - r.w * s) / (r.fish.length - 1)));
    }
    r.fish.forEach((f, i) => {
      const w = Math.max(12, Math.round(f.cm * s)), b = fishBitmap(f.id, Math.min(w, f.box.w)), c = document.createElement('canvas');
      c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0);
      c.style.cssText = `width:${w}px;left:${Math.round(x)}px;top:${Math.round(mid - f.tall * s / 2)}px;animation-delay:${-((ri * 3 + i) % 5) * .5}s`;
      stage.appendChild(c); x += f.cm * s + gap;
    });
    y += r.h * s + free;
  });
}

// ----- Everything under the tank, for the one in view -----
const homeOpen = ({T, M}) => T.loose ? `homePlan('${homeFish(M)[0].id}', true)` : `openTank('${T.id}')`;
let homeAll = false;   // every tank in the list, not only the first three
function homeTankRow(x) {
  const n = x.M.gs.reduce((a, g) => a + g.n, 0), m = homeLasts(x), late = n && m !== null && m <= 0;
  const say = !n ? 'Empty' : m === null ? 'Fits for life' : late ? 'Too small' : `Fits until ${dateTxt(homeUntil(m), m < 12 ? {month: 'short', year: 'numeric'} : {year: 'numeric'})}`;
  return `<button type="button" class="htrow" onclick="${homeOpen(x)}"><span class="hpic2">${pixelPic(HABIT_ART.tank)}</span><span class="tx"><b>${esc(x.T.name)}</b><small>${volTxt(x.M.tank.gal)}, ${n ? `${n} fish` : 'no fish'}</small></span><span class="hfit${late ? ' late' : ''}">${say}</span></button>`;
}
// The names of your tanks, thin enough for a few side by side. A dot: something to do there today.
function homeTabs() {
  const box = $('homeTabs'), at = [...box.children].indexOf(document.activeElement), i = homeIndex();
  box.innerHTML = homeList.length < 2 ? '' : homeList.map((x, k) => `<button type="button" class="${k === i ? 'on' : ''}" aria-pressed="${k === i}" onclick="homeGo(${k})"><span>${esc(x.T.name)}</span>${homeAgenda(x).some(a => a.word && !a.anyTank) ? '<i role="img" aria-label="Something to do today"></i>' : ''}</button>`).join('');
  if (at >= 0 && box.children[at]) box.children[at].focus({preventScroll: true});   // these are rebuilt, so keep keyboard focus in place
}
function homeTabOn(i, still) {   // light up one name, and bring it into view
  const box = $('homeTabs'), b = box.children[i]; if (!b) return;
  [...box.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-pressed', k === i); });
  box.scrollTo({left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: still || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
let homeShown = null;   // the tank the panel was last drawn for
function homeDetails() {
  const i = homeIndex(), {T, M} = homeList[i], jobs = homeAgenda(homeList[i]), mine = homeFish(M), row = document.querySelector('#homeMore .hfish'), left = row && homeShown === T.id ? row.scrollLeft : 0, many = homeList.length > 3;
  const cards = M.gs.map(g => {
    const f = g.linked, now = g.at(0), name = esc(f ? f.name : g.sp.name), inner = `<span class="hsq">${smallFish(lookOf(g.sp, now, g.sex), 62)}${g.n > 1 ? `<i>&times;${g.n}</i>` : ''}</span><b>${name}</b><small>${fl(now)}</small>`;
    return f ? `<button type="button" onclick="openFish('${f.id}')">${inner}</button>` : `<div>${inner}</div>`;
  }).join('');
  homeTabs(); homeTabOn(i, homeShown !== T.id && !row);
  $('homeMain').innerHTML = homeLine(jobs) || `<p class="hnone">${M.gs.length ? 'Nothing coming up in this tank.' : 'Nothing to do here yet. Add a fish to get started.'}</p>`;
  $('homeMore').innerHTML = `<div class="sechead"><h2>In this tank</h2>${mine.length ? '<span>Tap a fish to open it</span>' : ''}</div><div class="hfish">${cards}<button type="button" class="addt" onclick="homeAdd('${T.id}')" aria-label="Add a fish to ${esc(T.name)}"><span class="hsq" aria-hidden="true">+</span><b>Add</b><small>&nbsp;</small></button></div>${T.loose ? `<p class="hint">Not in a tank in My tanks yet. <button type="button" class="linkbtn" onclick="homePlan('${mine[0].id}', true)">Choose one</button></p>` : ''}${
    homeList.length > 1 ? `<div class="sechead"><h2>Your tanks</h2>${many ? `<button type="button" id="homeAllBtn" aria-expanded="${homeAll}" onclick="homeAll = !homeAll; homeDetails(); $('homeAllBtn').focus({preventScroll: true})">${homeAll ? 'Show less' : `See all ${homeList.length}`}</button>` : `<button type="button" onclick="openTank('${T.loose ? TDB.sel || '' : T.id}')">My tanks</button>`}</div><div class="htlist">${homeList.slice(0, homeAll ? 999 : 3).map(homeTankRow).join('')}</div>` : ''}`;
  document.querySelector('#homeMore .hfish').scrollLeft = left; homeShown = T.id;
  document.querySelectorAll('#homeTanks > .hslide').forEach((el, k) => { el.inert = k !== i; });
  paintChipFish($('homeView'));
}

function renderHome() {
  const v = $('homeView'); if (!v || v.classList.contains('hidden')) return;
  homeList = homeTanks();
  if (!homeList.some(x => x.T.id === homeSel)) homeSel = homeList[0].T.id;
  const sample = isSample(homeList[0].T);
  v.innerHTML = `<h1 class="vh">Home</h1>${lkLamp()}<div class="htanks bleed" id="homeTanks" role="region" aria-label="Your tanks">${homeList.map(homeSlide).join('')}</div>
    <div class="hpanel bleed"><div class="htabs" id="homeTabs" role="group" aria-label="Choose a tank"></div>
    ${sample ? `<p class="samplenote">This is a sample tank so you can look around. ${addHint('fish', 'homeAddFirst')}</p>` : ''}
    <div class="hgrid"><div id="homeMain" aria-live="polite"></div><div id="homeMore"></div></div>
    ${sample ? `<p class="samplenote moved">Used this app on another phone or at its old address? Tap Export data there, then Import data here.</p><div class="row fishfoot">${dataButtons()}</div>` : ''}</div>`;
  lkPaint(v);
  document.querySelectorAll('#homeTanks > .hslide').forEach((el, i) => homeSwim(el.querySelector('.hstage'), homeList[i].M));
  homeShown = null; homeDetails();
  homeWire();
}
const homeIndex = () => Math.max(0, homeList.findIndex(x => x.T.id === homeSel));
const homeStep = () => { const t = $('homeTanks') ? $('homeTanks').children : []; return !t.length ? 0 : t.length > 1 ? t[1].offsetLeft - t[0].offsetLeft : t[0].offsetWidth; };
const homeSeen = () => !homeStep() ? homeIndex() : Math.max(0, Math.min(homeList.length - 1, Math.round($('homeTanks').scrollLeft / homeStep())));   // the slide nearest the middle right now
function homeWire() {
  const box = $('homeTanks'); let drag = null, wait = 0;
  homeAim = homeIndex(); box.scrollLeft = homeAim * homeStep();
  box.addEventListener('scroll', () => {   // the tank nearest the middle is the one in view
    if (!box.offsetParent) return;   // left Home mid-swipe: nothing to measure
    const i = homeSeen(), on = $('homeTabs').children[i]; if (!homeGoing && on && !on.classList.contains('on')) homeTabOn(i);
    // the rest waits until the tank has come to rest: rebuilding the page mid-swipe makes the browser snap back
    clearTimeout(wait); wait = setTimeout(() => { if (drag || !box.offsetParent) return; homeGoing = false; homeAim = i; if (homeList[i].T.id !== homeSel) { homeSel = homeList[i].T.id; homeDetails(); } }, 110);
  }, {passive: true});
  ['touchstart', 'pointerdown', 'wheel'].forEach(k => box.addEventListener(k, () => { homeGoing = false; }, {passive: true}));
  // touch swipes scroll by themselves; this lets a mouse drag too
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button')) { drag = {x: e.clientX, left: box.scrollLeft, i: homeIndex()}; box.classList.add('drag'); box.setPointerCapture(e.pointerId); } });
  box.addEventListener('pointermove', e => { if (drag) box.scrollLeft = drag.left - (e.clientX - drag.x); });
  ['pointerup', 'pointercancel'].forEach(k => box.addEventListener(k, e => {
    if (!drag) return;
    const d = e.clientX - drag.x, i = drag.i + (d < -40 ? 1 : d > 40 ? -1 : 0); drag = null; box.classList.remove('drag'); homeGo(i);
  }));
}
function homeGo(i) {
  homeAim = i = Math.max(0, Math.min(homeList.length - 1, i));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, box = $('homeTanks');
  homeGoing = Math.abs(box.scrollLeft - i * homeStep()) > 2;
  if (homeList[i].T.id !== homeSel) { homeSel = homeList[i].T.id; homeDetails(); }   // the panel changes at once, so a quick tap never lands on the last tank's jobs
  box.scrollTo({left: i * homeStep(), behavior: still ? 'auto' : 'smooth'});
}
let homeW = 0;
window.addEventListener('resize', () => { const v = $('homeView'); if (v.offsetParent && v.clientWidth !== homeW) { homeW = v.clientWidth; renderHome(); } });   // not for a phone's address bar sliding away

// ----- Buttons -----
const homeAddFirst = () => homeAdd(homeList[0].T.id);
function homeFed(ids) { ids.split(',').forEach(id => { DB.fish.find(f => f.id === id).lastFed = todayISO(); }); save(); homeDetails(); }
function homePlan(id, pick) { openFish(id); setFishTab('tank'); if (pick && $('st_home')) { $('st_home').scrollIntoView({block: 'center'}); $('st_home').focus({preventScroll: true}); } }
function homeLog(id) { openFish(id); toggleLog(); }
function homeBreed(id) { addingFemale = addingFry = false; BDB.sel = id; saveB(); showTab('breed'); window.scrollTo(0, 0); }
function homeAdd(tid) {   // My fish's form, with this tank already chosen
  adding = true; showTab('fish');
  const pick = $('nf_tank'); if (pick && [...pick.options].some(o => o.value === 't:' + tid)) { pick.value = 't:' + tid; tankPick('nf'); mixPreview('nf'); }
  window.scrollTo(0, 0);
}
renderHome();
