
// =====================================================================
// HOME: swipe through your tanks; everything under the tank follows the one in view
// Uses helpers from the main script, My fish (feeding, upgradeDoor, drawWeeds) and Breeding (predictDrop).
// =====================================================================
let homeSel = null, homeList = [], homeAim = 0;   // id of the tank in view; the tanks as {T, M}, the first to outgrow first; the one being scrolled to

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
const homeNames = list => { const n = list.map(x => esc(x.name)); return n.length < 3 ? n.join(' and ') : `${n[0]}, ${n[1]} and ${n.length - 2} more`; };

// ----- What needs doing in this tank, soonest first -----
function homeAgenda({T, M}) {
  const today = isoDate(todayISO()), list = [], fish = homeFish(M), add = x => list.push(x);
  const hungry = fish.filter(f => feeding(f).next === 'Today');
  if (hungry.length) add({t: today, word: 'Today', title: `Feed ${homeNames(hungry)}`, sub: hungry.length === 1 ? feeding(hungry[0]).rule : `${hungry.length} fish are due`, act: 'Fed', go: `homeFed('${hungry.map(f => f.id).join(',')}')`});
  else {
    const later = fish.filter(f => !feeding(f).auto).map(f => { const d = feeding(f); return {f, d, wait: d.every ? Math.max(0, d.every - d.since) : null}; }).filter(x => x.wait !== null).sort((a, b) => a.wait - b.wait);
    if (later.length) { const next = later.filter(x => x.wait === later[0].wait); add({t: addDays(today, next[0].wait), title: `Feed ${homeNames(next.map(x => x.f))}`, sub: next.length === 1 ? next[0].d.rule : `${next.length} fish are due`}); }
  }
  // a length every five weeks, like the bar on My fish
  const logs = fish.map(f => { const m = f.measurements.map(x => x.date).sort().pop() || f.acquired; return {f, last: m, due: addDays(isoDate(m), 35)}; }).sort((a, b) => a.due - b.due), late = logs.filter(x => x.due <= today);
  if (late.length) add({t: today, word: 'Now', title: `Measure ${homeNames(late.map(x => x.f))}`, sub: late.length === 1 ? guessed(late[0].f) ? 'her length is a guess' : `last one ${showDate(late[0].last)}` : 'to keep the dates accurate', act: 'Log', go: `homeLog('${late[0].f.id}')`});
  else if (logs.length) add({t: logs[0].due, title: `Measure ${esc(logs[0].f.name)}`, sub: guessed(logs[0].f) ? 'her length is a guess' : `last one ${showDate(logs[0].last)}`, act: 'Log', go: `homeLog('${logs[0].f.id}')`});
  const w = waterState(T);   // once a first water change has been logged
  if (w.last) add({t: w.left <= 0 ? today : w.due, word: w.left < 0 ? 'Now' : w.left === 0 ? 'Today' : '', title: `Change about ${w.last.pct}% of the water`, sub: w.since ? `last changed ${daysTxt(w.since)} ago` : 'changed today', ...(w.since ? {act: 'Done', go: `homeWater('${T.id}')`} : {})});
  // breeding fish in this tank, or with no tank chosen (those show under every tank so they aren't missed)
  BDB.females.filter(x => !isSample(x) && LB.species.some(s => s.id === x.speciesId)).forEach(x => {
    const placed = TDB.tanks.some(t => t.id === x.tankId), alone = !placed && x.fishId; if (placed ? x.tankId !== T.id : alone && T.id !== 'f:' + x.fishId) return;   // on My fish but in no tank: only under her own slide
    const sp = lbSpecies(x.speciesId), where = placed ? '' : ' &middot; no tank chosen', view = {anyTank: !placed && !alone, act: 'View', go: `homeBreed('${x.id}')`}, last = byDate(x.births).pop();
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
  if (M.outgrown !== null) {
    const now = M.outgrown <= 0;
    add({t: now ? today : addDays(today, M.outgrown * 30.44), word: now ? 'Now' : '', month: M.outgrown > 2, title: `Upgrade ${esc(T.name)}`, sub: now ? 'already too small' : `in about ${countdown(M.outgrown)}`, act: 'Plan', go: homeUpgradeGo(T, M)});
  }
  return list.sort((a, b) => a.t - b.t || !!b.word - !!a.word);
}
function homeRow(x) {
  const mon = x.t.toLocaleDateString('en-US', {month: 'short'});
  const date = x.word ? `<b>${x.word}</b>` : x.month ? `<small>${x.t.getFullYear()}</small><b>${mon}</b>` : `<small>${mon}</small><b>${x.t.getDate()}</b>`;
  return `<div class="ag${x.word ? ' hot' : ''}"><span class="dt">${date}</span><span class="tx"><b>${x.title}</b><small>${x.sub}</small></span>${x.act ? `<button type="button" class="do" onclick="${x.go}" aria-label="${x.act}: ${x.title}">${x.act}</button>` : ''}</div>`;
}

// ----- The tank itself, one slide each -----
// One fish of yours: its own Tank tab. Several, or the sample: the page of that tank.
const homeUpgradeGo = (T, M) => { const f = homeFish(M); return f.length === 1 && M.gs.length === 1 ? `homePlan('${f[0].id}')` : `openTank('${T.id}', true)`; };
const figBox = (cls, pic, val, label, go, more = '') => `<button type="button" class="lkfig ${cls}" onclick="${go}"${more}>${icon(pic)}<b>${val}</b><small>${label}</small></button>`;
function homeSlide({T, M}, i) {
  const n = M.gs.reduce((a, g) => a + g.n, 0), used = Math.round(100 * M.need(0).vol / M.tank.gal), o = M.outgrown, w = waterState(T), many = homeList.length > 1;
  const mine = homeFish(M), one = mine[0], solo = mine.length === 1 && M.gs.length === 1, lasts = solo ? (F => F.need ? F.q.p50 : null)(fishFacts(one)) : o;   // a fish on its own has a finer estimate, the one My fish shows
  const year = m => { const d = new Date(); d.setDate(d.getDate() + m * 30.44); return d.toLocaleDateString('en-US', {month: 'long', year: 'numeric'}); };
  const [a, b] = !n ? ['An empty tank', 'ready for fish'] : lasts === null ? ['Everyone fits', 'for life'] : lasts <= 0 ? ['Too small already', 'time for a bigger tank'] : [n === 1 ? 'Your fish fits' : 'Everyone fits', `until ${year(lasts)}`];
  const open = T.loose ? `homePlan('${one.id}', true)` : `openTank('${T.id}')`;
  return `<div class="hslide" role="group" aria-label="${esc(T.name)}, tank ${i + 1} of ${homeList.length}"><div class="lktitle"><b>${a}</b> <b class="w2">${b}</b></div>
    <div class="ltank">${lkArt('lamp')}<div class="hwhen"><b>${esc(T.name.replace(' (sample data)', ''))}${isSample(T) ? SAMPLE_TAG : ''}</b><small>${volTxt(M.tank.gal)}${i === 0 && many && o > 0 ? ', first to outgrow' : ''}</small></div><div class="hstage"></div>${murkLayer(T)}${shareBtn('tank', 'Share this tank', T.id)}</div><i class="lkbar"></i>
    <div class="lkcab"><div class="hcab"><div class="lkfigs">${n ? figBox(used > 100 ? 'or' : '', 'glass', used > 100 ? 'Over full' : used + '%', 'Room used', open) : figBox('', 'plus', 'Add a fish', 'to get started', `homeAdd('${T.id}')`)}${
      figBox('or', 'drop', !w.last ? 'Not set' : w.left < 0 ? 'Overdue' : w.left === 0 ? 'Today' : daysTxt(w.left), 'Water change', T.loose ? open : `homeWaterRow('${T.id}')`)}${
      figBox('gr', 'clock', !n ? '&ndash;' : lasts === null ? 'For life' : lasts <= 0 ? 'Now' : countdown(lasts), lasts !== null && lasts <= 0 ? 'Bigger tank' : 'Tank lasts', n ? homeUpgradeGo(T, M) : open)}</div>${homeWeek({T, M})}</div></div></div>`;
}
// This week at a glance: a drop on the day the water is due, a dot for anything else.
function homeWeek(x) {
  const today = isoDate(todayISO()), w = waterState(x.T), jobs = homeAgenda(x), from = addDays(today, -((today.getDay() + 6) % 7)), same = (a, b) => a.toDateString() === b.toDateString();
  const drop = w.last ? (w.left <= 0 ? today : w.due) : null, first = drop && drop > addDays(from, 6) && drop <= addDays(today, 5) ? addDays(today, -1) : from;   // slid along when the water change is just past Sunday
  const day = d => d.toLocaleDateString('en-US', {weekday: 'long'}), say = !w.last ? 'This week' : w.left < 0 ? 'Water change overdue' : w.left === 0 ? 'Water change today' : w.left === 1 ? 'Water change tomorrow' : w.left < 7 ? `Water change on ${day(drop)}` : `Water change on ${drop.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}`;
  return `<div class="hweek"><p><b>${say}</b><span>${w.last && w.left > 1 ? `in ${daysTxt(w.left)}` : ''}</span></p><div class="wk7">${Array.from({length: 7}, (_, i) => { const d = addDays(first, i), now = same(d, today), wet = drop && same(d, drop), job = !wet && d >= today && jobs.some(j => same(j.t, d));
    return `<span class="${now ? 'now' : ''}${d < today ? ' past' : ''}"><em>${d.toLocaleDateString('en-US', {weekday: 'short'})}</em><i class="${wet ? 'wet' : job ? 'job' : ''}">${wet ? icon('drop') : ''}</i><b>${d.getDate()}</b></span>`; }).join('')}</div></div>`;
}
const homeWaterRow = id => { openTank(id); if (foldNow(curTank()) !== 'water') tankFold('water'); const r = $('fold_water'); if (r) window.scrollBy(0, r.getBoundingClientRect().top - 90); };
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
function homeTankPic(M) {
  const [num, word] = !M.gs.length ? ['&ndash;', ''] : M.outgrown === null ? ['OK', ''] : M.outgrown <= 0 ? ['Now', ''] : countdown(M.outgrown).split(' ');
  return statSvg('spbuy', 100, 72, 'Time left in this tank', `<rect class="empty" x="3" y="5" width="94" height="62" rx="6"/><path class="used" d="M4.5 18q11.5-4 23 0t23 0t23 0t22 0v43.500a4 4 0 0 1-4 4h-83a4 4 0 0 1-4-4Z"/><rect class="rim" x="3" y="5" width="94" height="62" rx="6"/><text class="num" x="50" y="${word ? 44 : 50}">${num}</text>${word ? `<text class="unit" x="50" y="59">${word}</text>` : ''}`);
}
function homeDetails() {
  const i = homeIndex(), {T, M} = homeList[i], jobs = homeAgenda(homeList[i]), mine = homeFish(M), sample = isSample(T);
  const cards = M.gs.map(g => {
    const f = g.linked, now = g.at(0), rate = f ? fishFacts(f).rate : Math.max(0, g.at(1) - now), inner = `<span class="fp">${smallFish(lookOf(g.sp, now, g.sex), 46)}</span><span class="ft"><b>${esc(f ? f.name : g.sp.name)}${g.n > 1 ? ` &times; ${g.n}` : ''}</b><small>${fl(now)}</small><small>+${fl(rate)}/mo</small></span>`;
    return f ? `<button type="button" class="mini" onclick="openFish('${f.id}')">${inner}</button>` : `<div class="mini">${inner}</div>`;
  }).join('');
  const tiles = homeList.map((x, k) => { const o = x.M.outgrown, busy = k !== i && homeAgenda(x).some(a => a.word && !a.anyTank);
    return `<button type="button" class="mini${k === i ? ' on' : ''}" aria-pressed="${k === i}" onclick="homeGo(${k}, true)"><b>${esc(x.T.name)}</b><span class="tp">${homeTankPic(x.M)}${busy ? '<i class="todo" role="img" aria-label="Something to do"></i>' : ''}</span><small>${!x.M.gs.length ? 'empty' : o === null ? 'no upgrade needed' : o <= 0 ? 'upgrade needed' : `until upgrade<br>${dateAt(o)}`}</small></button>`; }).join('');
  $('homeMain').innerHTML = `<div class="sechead"><h2>Coming up</h2><span>${esc(T.name)}</span></div><div class="card agenda">${jobs.map(homeRow).join('') || `<p class="none">Nothing coming up in this tank.</p>`}</div>`;
  $('homeMore').innerHTML = `<div>${cards ? `<div class="sechead"><h2>In this tank</h2>${mine.length ? '<span>Tap a fish to open it</span>' : ''}</div><div class="fl">${cards}</div>${T.loose ? `<p class="hint">Not in a tank in My tanks yet. <button type="button" class="linkbtn" onclick="homePlan('${mine[0].id}', true)">Choose one</button></p>` : ''}` : ''}</div>
    <div>${homeList.length > 1 ? `<div class="sechead"><h2>Your tanks</h2><button type="button" onclick="openTank('${T.loose ? TDB.sel || '' : T.id}')">My tanks</button></div><div class="tk3">${tiles}</div>` : ''}</div>`;
  $('homeQuick').innerHTML = `${mine.length ? `<button type="button" class="btn primary" onclick="homeLog('${mine[0].id}')">Log a length</button>` : ''}<button type="button" class="btn${mine.length ? '' : ' primary'}" onclick="homeAdd('${T.id}')">+ Add ${sample ? 'your first' : 'a'} fish</button>${!sample && !T.loose && M.gs.length && !waterState(T).last ? `<button type="button" class="btn" onclick="homeWater('${T.id}')">Changed water</button>` : ''}`;
  document.querySelectorAll('#homeTanks > .hslide').forEach((el, k) => { el.inert = k !== i; });
  const at = [...$('homeDots').children].indexOf(document.activeElement);   // these are rebuilt, so keep keyboard focus in place
  const n = homeList.length, arrow = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  $('homeDots').innerHTML = n < 2 ? '' : `<button type="button" class="arr" onclick="homeGo(homeAim - 1)" ${i ? '' : 'disabled'} aria-label="Previous tank">${arrow('m14 6-6 6 6 6')}</button>${n > 8 ? `<b>${i + 1} of ${n}</b>` : homeList.map((x, k) => `<button type="button" class="dot${k === i ? ' on' : ''}" onclick="homeGo(${k})" aria-label="${esc(x.T.name)}"${k === i ? ' aria-current="true"' : ''}></button>`).join('')}<button type="button" class="arr" onclick="homeGo(homeAim + 1)" ${i < n - 1 ? '' : 'disabled'} aria-label="Next tank">${arrow('m10 6 6 6-6 6')}</button>`;
  if (at >= 0 && $('homeDots').children[at]) $('homeDots').children[$('homeDots').children[at].disabled ? i + 1 : at].focus({preventScroll: true});
  paintChipFish($('homeView'));
}

function renderHome() {
  const v = $('homeView'); if (!v || v.classList.contains('hidden')) return;
  homeList = homeTanks();
  if (!homeList.some(x => x.T.id === homeSel)) homeSel = homeList[0].T.id;
  const sample = isSample(homeList[0].T);
  v.innerHTML = `<h1 class="vh">Home</h1>${lkLamp()}<div class="htanks bleed" id="homeTanks" role="region" aria-label="Your tanks">${homeList.map(homeSlide).join('')}</div><div class="hdots" id="homeDots"></div>
    ${sample ? `<p class="samplenote">This is a sample tank so you can look around. ${addHint('fish', 'homeAddFirst')}</p>` : ''}
    <div class="dgrid"><div id="homeMain" aria-live="polite"></div><div id="homeMore"></div></div><div class="quick" id="homeQuick"></div>
    <div class="row fishfoot">${dataButtons()}</div>
    ${sample ? '<p class="samplenote moved">Used this app on another phone or at its old address? Tap Export data there, then Import data here.</p>' : ''}`;
  lkPaint(v);
  document.querySelectorAll('#homeTanks > .hslide').forEach((el, i) => homeSwim(el.querySelector('.hstage'), homeList[i].M));
  homeDetails();
  homeWire();
}
const homeIndex = () => Math.max(0, homeList.findIndex(x => x.T.id === homeSel));
const homeStep = () => { const t = $('homeTanks').children; return t.length > 1 ? t[1].offsetLeft - t[0].offsetLeft : t[0].offsetWidth; };
const homeSeen = () => Math.max(0, Math.min(homeList.length - 1, Math.round($('homeTanks').scrollLeft / homeStep())));   // the slide nearest the middle right now
function homeWire() {
  const box = $('homeTanks'); let drag = null, wait = 0;
  homeAim = homeIndex(); box.scrollLeft = homeAim * homeStep();
  box.addEventListener('scroll', () => {   // the tank nearest the middle is the one in view
    if (!box.offsetParent) return;   // left Home mid-swipe: nothing to measure
    const i = homeSeen();
    $('homeDots').querySelectorAll('.dot').forEach((d, k) => d.classList.toggle('on', k === i));
    // the rest waits until the tank has come to rest: rebuilding the page mid-swipe makes the browser snap back
    clearTimeout(wait); wait = setTimeout(() => { if (drag || !box.offsetParent) return; homeAim = i; if (homeList[i].T.id !== homeSel) { homeSel = homeList[i].T.id; homeDetails(); } }, 110);
  }, {passive: true});
  // touch swipes scroll by themselves; this lets a mouse drag too
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button')) { drag = {x: e.clientX, left: box.scrollLeft, i: homeIndex()}; box.classList.add('drag'); box.setPointerCapture(e.pointerId); } });
  box.addEventListener('pointermove', e => { if (drag) box.scrollLeft = drag.left - (e.clientX - drag.x); });
  ['pointerup', 'pointercancel'].forEach(k => box.addEventListener(k, e => {
    if (!drag) return;
    const d = e.clientX - drag.x, i = drag.i + (d < -40 ? 1 : d > 40 ? -1 : 0); drag = null; box.classList.remove('drag'); homeGo(i);
  }));
}
function homeGo(i, top) {
  homeAim = i = Math.max(0, Math.min(homeList.length - 1, i));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('homeTanks').scrollTo({left: i * homeStep(), behavior: still ? 'auto' : 'smooth'});
  if (top) window.scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'});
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
