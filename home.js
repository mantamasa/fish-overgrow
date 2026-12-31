
// =====================================================================
// MY TANKS: swipe through your tanks, each drawn to scale, and drag the slider in the sand to see one grow.
// The panel beside or under the tank follows the one in view: the next tank it needs, its fish, who gets along, its details and settings. What there is to do today is on Home (day.js).
// Uses helpers from the main script (tankModel, tankRows), My fish (feeding) and Breeding (predictDrop).
// =====================================================================
let homeSel = null, homeList = [], homeAim = 0, homeGoing = false;   // id of the tank in view; the tanks as {T, M}; the one being scrolled to, and whether it was picked by name
let homeFirst = null, homeStay = false;   // the tank that is outgrown first; whether the page is open already, so the tanks keep their order while you change things

// Your tanks, plus one of its own for each fish that isn't in any tank yet. Before anything is added: the sample tanks.
function homeTanks() {
  syncTanks();
  const loose = ownFish().filter(f => !fishLink(f)).map(f => ({id: 'f:' + f.id, name: `${f.name}'s tank`, tank: f.tank, custom: f.custom, loose: true, fish: [{id: f.id, fishId: f.id}]}));
  let list = ownTanks().concat(loose);
  if (!list.length) { if (!TDB.tanks.length) TDB.tanks = sampleTanks(); list = TDB.tanks.slice(); }
  const all = list.map(T => { const M = tankModel(T); return {T, M, G: growOn(M, M.horizon)}; });
  return TDB.byHand || isSample(list[0]) ? all : all.sort((a, b) => homeRank(a.M) - homeRank(b.M));   // the first to outgrow in front, until you put them in an order yourself
}
const homeRank = M => !M.gs.length ? 1e7 : M.outgrown === null ? 1e6 : M.outgrown;
const homeFish = M => M.gs.map(g => g.linked).filter(Boolean);
const homeWho = ({T, M}) => isSample(T) ? M.gs.map(g => fishOf(g, T)).filter(Boolean) : homeFish(M);   // also for a sample tank, whose fish have a page of their own
const homeUntil = m => { const d = new Date(); d.setDate(d.getDate() + m * 30.44); return d; };
// Months until this tank is too small, or null for never. A fish on its own has a finer estimate, the one My fish shows.
const homeLasts = ({M}) => { const f = homeFish(M); if (f.length !== 1 || M.gs.length !== 1) return M.outgrown; const F = fishFacts(f[0]); return F.need ? F.q.p50 : null; };
const homeNames = list => { const n = list.map(x => esc(x.name)); return n.length < 3 ? n.join(' and ') : `${n[0]}, ${n[1]} and ${n.length - 2} more`; };

// ----- What needs doing in this tank, soonest first (shown on Home, which knows what the Fed, Done and Plan buttons do) -----
// pic: a drawing from HABIT_ART. p: what comes first on the same day.
function homeAgenda(x0) {
  const {T, M} = x0, today = isoDate(todayISO()), list = [], fish = homeWho(x0), add = x => list.push(x);
  const feedSay = l => l.length < 3 ? `Feed ${homeNames(l)}` : 'Feed your fish';
  const hungry = fish.filter(f => feeding(f).next === 'Today');
  if (hungry.length) add({t: today, word: 'Today', pic: 'feed', p: 1, who: hungry, title: feedSay(hungry), sub: hungry.length === 1 ? feeding(hungry[0]).rule : hungry.length < 3 || hungry.length === fish.length ? `${hungry.length} fish are hungry` : homeNames(hungry), act: 'Fed'});
  else {
    const later = fish.filter(f => !feeding(f).auto).map(f => { const d = feeding(f); return {f, d, wait: d.every ? Math.max(0, d.every - d.since) : null}; }).filter(x => x.wait !== null).sort((a, b) => a.wait - b.wait);
    if (later.length) { const next = later.filter(x => x.wait === later[0].wait); add({t: addDays(today, next[0].wait), pic: 'feed', p: 1, who: next.map(x => x.f), title: feedSay(next.map(x => x.f)), sub: next.length === 1 ? next[0].d.rule : next.length < 3 || next.length === fish.length ? `${next.length} fish` : homeNames(next.map(x => x.f))}); }
  }
  // a length every five weeks, like the bar on My fish
  const logs = fish.map(f => { const m = f.measurements.map(x => x.date).sort().pop() || f.acquired; return {f, last: m, due: addDays(isoDate(m), 35)}; }).sort((a, b) => a.due - b.due), late = logs.filter(x => x.due <= today);
  if (late.length) add({t: today, word: 'Now', pic: 'space', p: 5, title: `Measure ${homeNames(late.map(x => x.f))}`, sub: late.length === 1 ? guessed(late[0].f) ? 'her length is a guess' : `last one ${showDate(late[0].last)}` : 'to keep the dates accurate', act: 'Log', go: `homeLog('${late[0].f.id}')`});
  else if (logs.length) add({t: logs[0].due, pic: 'space', p: 5, title: `Measure ${esc(logs[0].f.name)}`, sub: guessed(logs[0].f) ? 'her length is a guess' : `last one ${showDate(logs[0].last)}`, act: 'Log', go: `homeLog('${logs[0].f.id}')`});
  const w = waterState(T);   // once a first water change has been logged
  if (w.last) add({t: w.left <= 0 ? today : w.due, word: w.left < 0 ? 'Now' : w.left === 0 ? 'Today' : '', pic: 'water', p: 3, title: 'Change the water', sub: w.since ? `last done ${daysTxt(w.since)} ago` : 'done today', ...(w.since ? {act: 'Done'} : {})});
  else if (!isSample(T) && !T.loose && M.gs.length) add({t: today, day: 'Any time', pic: 'water', p: 3, title: 'Change the water', sub: 'not logged yet', act: 'Done'});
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
    add({t: now ? today : addDays(today, lasts * 30.44), word: now ? 'Now' : '', month: lasts > 2, big: now, pic: 'tank', p: 2, title: 'Get a bigger tank', sub: now ? 'This one is too small' : `in about ${countdown(lasts)}`, act: 'Plan'});
  }
  return list.sort((a, b) => a.t - b.t || !!b.word - !!a.word || a.p - b.p);
}
function homeDay(x) {
  if (x.word || x.day) return x.day || 'Today';
  const n = Math.round((x.t - isoDate(todayISO())) / DAY);
  return x.month ? dateTxt(x.t, {month: 'short', year: 'numeric'}) : n < 1 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? dateTxt(x.t, {weekday: 'long'}) : dateTxt(x.t, {month: 'short', day: 'numeric'});
}
// the jobs along a line, under the day they are for
const homeLine = jobs => jobs.map((x, i) => { const d = homeDay(x); return `${i && homeDay(jobs[i - 1]) === d ? '' : `<h3 class="hday${d === 'Today' ? ' now' : ''}">${d}</h3>`}${x.kids ? dayGroup(x) : `<div class="hjob${x.done ? ' done' : x.big ? ' big' : x.word ? ' hot' : ''}" data-j="${x.pic}"><span class="hpic2">${x.big ? WARN_PIC : pixelPic(HABIT_ART[x.pic])}</span><div class="hbox"><span class="tx"><b>${x.title}</b><small${x.id ? ` id="${x.id}"` : ''}>${x.sub}</small></span>${x.act ? `<button type="button" class="do"${x.done ? ' disabled' : ''} onclick="${x.go}" aria-label="${x.done ? 'Done' : x.act}: ${x.title}">${x.done ? icon('check') : ''}${x.act}</button>` : ''}</div></div>`}`; }).join('');

// ----- The tank itself, one slide each -----
function homeTitle({T, M}, m = 0) {   // the words above the tank; m: months ahead on the slider
  const n = homeCount(M), lasts = homeLasts({T, M});
  if (m && lasts !== null && lasts <= 0 || m && !M.fits(m)) return [lasts !== null && lasts <= 0 ? 'Too small already,' : 'Too small,', 'time for a bigger tank'];
  if (m) return [n === 1 ? 'Your fish still fits' : 'Everyone still fits', m >= M.horizon ? 'when full grown' : tmSay(M, m).replace('I', 'i')];
  return !n ? ['An empty tank', 'ready for fish'] : lasts === null ? ['Everyone fits', 'for life'] : lasts <= 0 ? ['Too small already,', 'time for a bigger tank'] : [n === 1 ? 'Your fish fits' : 'Everyone fits', `until ${dateTxt(homeUntil(lasts), {month: 'long', year: 'numeric'})}`];
}
const homeCount = M => M.gs.reduce((a, g) => a + g.n, 0);
function homeSlide(x, i) {
  const {T, M} = x, [a, b] = homeTitle(x);
  return `<div class="hslide" role="group" tabindex="-1" aria-label="${esc(T.name)}, tank ${i + 1} of ${homeList.length}"><div class="lktitle"><b>${a}</b> <b class="w2">${b}</b></div>
    <div class="ltank">${lkArt('lamp', 'data-deep="54"')}<div class="tmbox" data-u="${i}" role="img"><i></i><div class="tmover" aria-hidden="true"></div><div class="hwhen"${isSample(T) || !sideMQ.matches ? '' : ' title="Double-click to change"'}><b>${esc(T.name.replace(' (sample data)', ''))}${isSample(T) ? SAMPLE_TAG : ''}</b><small>${volTxt(M.tank.gal)}${T.id === homeFirst && homeList.length > 1 && M.outgrown > 0 ? ', first to outgrow' : ''}</small></div></div>${murkLayer(T)}${shareBtn('tank', 'Share this tank', T.id)}${tankExtras(T)}${playHTML(T, homeCount(M))}${tankUnits()}<div class="tmrule"></div></div></div>`;
}
// ----- Everything under the tank, for the one in view -----
// The names of your tanks, thin enough for a few side by side, and a + for another one.
// The orange circle on the corner of a name, on Home and in the menu: how many things there are to do there today.
const toDoN = x => homeAgenda(x).filter(a => a.word && !a.anyTank).length, toDoSay = n => `${n} thing${n === 1 ? '' : 's'} to do`;
const toDoDot = (n, go) => n ? `<i class="cnt" aria-hidden="true" data-tip="${toDoSay(n)}"${go ? ` onclick="${go}"` : ''}>${n > 9 ? '9+' : n}</i>` : '';
function homeRow() {   // the other tanks, small and with their lamp off, under the one in view
  const box = $('homeRow'), left = box.scrollLeft, here = box.contains(document.activeElement), i = homeIndex(), rest = homeList.map((x, k) => [x, k]).filter(([, k]) => k !== i);
  box.classList.toggle('two', rest.length < 3); box.innerHTML = rest.map(([x, k]) => dayTank(x, 't' + k, true)).join(''); lkPaint(box);
  box.querySelectorAll('.dytank').forEach(el => dayFish(el, homeList.find(x => x.T.id === el.dataset.id))); box.scrollLeft = left;
  if (here) $('homeTanks').children[i].focus({preventScroll: true});
}
function lampOn(id) { if (curTab !== 'tanks') { if (Date.now() - dayAt > 900) dayLight(id); return; } const i = homeList.findIndex(x => x.T.id === id); if (i >= 0) homeGo(i); }   // the light bulb on a dark tank. Not right after a job: the page glides up to show them eat, and a double tap would land on a tank
const homeWide = window.matchMedia('(min-width: 900px)');   // two columns
let homeShown = null;   // the tank the panel was last drawn for
// The orange box: which tank comes next, and when.
function nextTank(x, P) {
  const {T, M} = x, box = (cls, a, b, c, go) => { const t = go ? 'button' : 'div'; return `<${t} class="nxt ${cls}"${go ? ` type="button" onclick="${go}"` : ''}>${cls === 'alert' ? WARN_PIC : pixelPic(HABIT_ART.tank)}<span><small>${a}</small><b>${b}</b><small>${c}</small></span></${t}>`; };
  if (!M.gs.length) return '<p class="hnone">Add a fish, and here you see how long this tank lasts.</p>'; const lasts = homeLasts(x);
  if (lasts === null) return box('ok', 'Next tank', 'Not needed', `Big enough for ${homeCount(M) === 1 ? 'your fish' : 'everyone'}, for life`);
  const s = P && P.steps[1], t = s && s.beyond ? P.mega : s && s.tank;
  return box(needCls(lasts), lasts <= 0 ? 'Too small already. Next tank' : `Next tank, around ${dateAt(lasts)}`, !s ? 'A bigger one' : s.beyond ? `${megaShape(P, P.mega) || volTxt(P.mega.gal)} megatank or pond` : volTxt(t.gal), !s ? 'See how they grow' : `${fp(t.l, t.w)}${s.beyond ? ', custom built' : `, about ${usd(t.cost)}`}`, 'tmPlan()');
}
// One fish in the list beside the tank: click to open it, three dots (or a right click) for the rest. Its numbers open under it.
let inOpen = null;   // the fish whose numbers are open
function inRow(g, T) {
  const f = fishOf(g, T), now = g.at(0), name = esc(g.name), mine = !isSample(T), id = g.e ? g.e.id : '', on = mine && !T.loose && inOpen === id;
  const inner = `<span class="hsq">${smallFish(iconOf(g.sp, now, g.sex), 48)}</span><b>${name}</b>${g.n > 1 ? `<i>&times;${g.n}</i>` : ''}<small class="insz">${fl(now)}</small>`;
  return `<div class="inrow">${f ? `<button type="button" class="inmain"${mine ? ` data-f="${f.id}"` : ''} onclick="openFish('${f.id}')" title="Open on My fish">${inner}</button>` : `<div class="inmain">${inner}</div>`}${mine ? `<button type="button" class="indots" onclick="inMenu('${f ? f.id : ''}', '${id}', this)" aria-haspopup="menu" aria-label="More for ${name}" title="More">${icon('dots')}</button>` : ''}</div>${on ? `<div class="innum"><p>${tankWho(g)}<button type="button" class="linkbtn" onclick="inShow('${id}')">Close</button></p>${tankNums(g)}<p class="hint">Click any number to change it.${g.linked ? ' My fish changes too.' : ''}</p></div>` : ''}`;
}
function inShow(id) { inOpen = inOpen === id ? null : id; homeDetails(); const e = document.querySelector('.innum'); if (e) e.scrollIntoView({block: 'nearest'}); }
function inMenu(fid, id, btn, right) {   // right: from a right click, so the menu opens at the left
  const f = DB.fish.find(x => x.id === fid), T = homeList[homeIndex()].T; if (!f && !id) return;
  dotsMenu(btn, [...(f ? [['pen', 'Rename', () => nameAsk(f)], ['ruler', 'Log a length', () => { plusMenu(); plusAsk('length', fid); }]] : []), ...(T.loose ? [] : [['fish', inOpen === id ? 'Hide size, age and how many' : 'Size, age and how many', () => inShow(id)]]),
    ...(f ? [['swap', T.loose ? 'Choose a tank' : 'Move to another tank', () => moveAsk(fid, btn)]] : []), ...(T.loose ? [] : [['up', f ? 'Take out of this tank' : 'Remove', () => delTankFish(id)]]), ...(f ? [['trash', 'Delete', () => delFish(false, fid, btn)], ...(ownFish().length > 1 ? [['check', 'Select more', () => delPick(fid, btn)]] : [])] : [])]);
  const e = document.querySelector('.dotpop'), r = btn.getBoundingClientRect(); if (e && right) e.style.left = `${Math.max(10, Math.min(innerWidth - e.offsetWidth - 10, r.left))}px`;
}
function homeDetails() {
  const i = homeIndex(), x = homeList[i], {T, M} = x, mine = homeFish(M), row = document.querySelector('#homeMore .hfish, #homeIn .card'), left = row && homeShown === T.id ? row.scrollLeft : 0;
  if (homeShown !== T.id) {   // another tank: back to today
    feedStop(); tmReset(); TMW = x.G; const sl = $('tm_sl'); sl.min = 0; sl.max = M.horizon; sl.step = 1; sl.value = 0; tmWords(); sl.parentElement.hidden = !M.gs.length;
    if (!T.loose && TDB.sel !== T.id) { TDB.sel = T.id; saveT(); }
    if (row) foldOpen = inOpen = null;
  }
  const P = M.gs.length && M.outgrown !== null ? groupPlan(T, M) : null, cards = M.gs.map(g => {
    const f = fishOf(g, T), now = g.at(0), name = esc(g.name), inner = `<span class="hsq">${smallFish(iconOf(g.sp, now, g.sex), 62)}${g.n > 1 ? `<i>&times;${g.n}</i>` : ''}</span><b>${name}</b><small>${fl(now)}</small>`;
    return f ? `<button type="button"${isSample(f) ? '' : ` data-f="${f.id}"`} onclick="openFish('${f.id}')">${inner}</button>` : `<div>${inner}</div>`;
  }).join('');
  homeRow(); navSoon();
  $('homeMain').innerHTML = nextTank(x, P) + (M.gs.length && M.outgrown === null ? `<p class="hint hsays">${fitNote(M)}</p>` : '');
  $('homeSteps').innerHTML = T.loose ? '' : planCards(T, M, P);
  const more = T.loose ? `<p class="hint hsays">${esc(mine[0].name)} is not in one of your tanks yet. <button type="button" class="linkbtn" onclick="moveAsk('${mine[0].id}', this)">Choose one</button></p>` : tankBreed(T);
  if ($('homeIn')) $('homeIn').innerHTML = `<div class="card incard"><h2>In this tank</h2>${M.gs.map(g => inRow(g, T)).join('')}<button type="button" class="inadd" onclick="homeAddAsk('${T.id}', this)" aria-label="Add a fish to ${esc(T.name)}">+ Add a fish</button>${more}</div>`;
  else $('homeMore').innerHTML = `<div class="sechead"><h2>In this tank</h2>${M.gs.length ? `<span>${isSample(T) ? clk('Tap a fish to open it') : matchMedia('(pointer: fine)').matches ? 'Click to open, right-click for more' : 'Tap to open, hold for more'}</span>` : ''}</div><div class="hfish">${cards}<button type="button" class="addt" onclick="homeAddAsk('${T.id}', this)" aria-label="Add a fish to ${esc(T.name)}"><span class="hsq" aria-hidden="true">+</span><b>Add</b><small>&nbsp;</small></button></div>${more}`;
  $('homeMix').innerHTML = mixCard(M); const none = !$('homeMix').childElementCount, grid = document.querySelector('.hgrid'); if (grid) grid.classList.toggle('nomix', none);
  if ($('homeSet')) $('homeSet').innerHTML = '';
  $('homeRows').innerHTML = T.loose ? '' : tankRows(T, M); lkFishes($('homeSteps'));
  if ($('homeMore')) document.querySelector('#homeMore .hfish').scrollLeft = left; homeShown = T.id;
  document.querySelectorAll('#homeTanks > .hslide').forEach((el, k) => { el.inert = k !== i; });
  const v = $('tanksView'); paintChipFish(v); paintMix(v);
  v.querySelectorAll('canvas.rowfish').forEach(c => { const b = fishBitmap(c.dataset.sp, 60); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
  if (tmM) tmWords();
}

// The list of tanks, for Home and My tanks, and which one is in view.
function homeFill() {
  const was = homeList.map(x => x.T.id), at = x => (was.indexOf(x.T.id) + 1) || 999;
  homeList = homeTanks(); homeFirst = homeList.reduce((a, b) => homeRank(b.M) < homeRank(a.M) ? b : a).T.id;
  if (homeStay && !TDB.byHand) homeList.sort((a, b) => at(a) - at(b));
  const lone = String(homeSel).startsWith('f:') && DB.fish.find(f => f.id === homeSel.slice(2)), link = lone && fishLink(lone); if (link) homeSel = link.T.id;   // it has a tank now
  if (!homeList.some(x => x.T.id === homeSel)) homeSel = homeList[0].T.id;
}
function renderTanks() {
  const v = $('tanksView'); if (!v || v.classList.contains('hidden')) return;
  settle(v); const y = window.scrollY;
  if (v.contains($('unitRow'))) document.querySelector('.top').appendChild($('unitRow'));   // lift the switches out before the page is rebuilt, so they aren't thrown away
  v.classList.toggle('plainpage', addingTank);
  if (addingTank) {
    const typed = [...v.querySelectorAll('[id^="nt_"]')].filter(e => e.value).map(e => [e.id, e.value]); tmReset();
    v.innerHTML = addTankPage(); placeUnits('tanks'); typed.forEach(([id, x]) => { if ($(id)) $(id).value = x; }); tankPick('nt'); return;
  }
  const sel = homeSel, m = tmM; tmReset(); homeSel = sel; homeFill();
  const sample = isSample(homeList[0].T), at = '<div id="homeMain" aria-live="polite"></div>', steps = '<div id="homeSteps" class="spw"></div>', two = '<div class="spt"><div id="homeMore"></div><div id="homeRows"></div></div>';
  const head = `<header class="dyhead tkhead bleed"><h1>My tanks</h1><div class="tkbtns"><button type="button" class="lkic tkadd" onclick="toggleAddTank()" aria-label="Add a tank" title="Add a tank">+</button>${sample ? '' : `<button type="button" class="lkic tkbin" onclick="delHere(this)" aria-label="Delete this tank" title="Delete this tank">${icon('trash')}</button>`}</div></header>`,
    tank = `${head}<div class="tmwrap bleed"><div class="htanks" id="homeTanks" role="region" aria-label="Your tanks">${homeList.map(homeSlide).join('')}</div>${tmSlider('tm_sl', TM_REST)}</div>`, row = '<div class="dyrow" id="homeRow" role="group" aria-label="Your other tanks"></div>',
    note = sample ? `<p class="samplenote">These are sample tanks so you can look around.</p>` : '';
  if (sideMQ.matches) {
    v.innerHTML = `<div class="sp bleed"><div class="spl">${tank}${row}${steps}<div id="homeMix" class="spw"></div></div><div class="spr">${note}${at}<div id="homeIn"></div><div id="homeSet"></div><div id="homeRows"></div></div></div>`;
    sideStick(v.querySelector('.sp'));
  } else v.innerHTML = `${tank}<div class="hpanel bleed">${row}${note}${homeWide.matches ? `<div class="hgrid"><div>${at}</div><div id="homeMix"></div></div>${steps}${two}` : `${at}${steps}<div id="homeMore"></div><div id="homeMix"></div><div id="homeRows"></div>`}</div>`;
  lkPaint(v); homeList.forEach(({G}, i) => tmFirst($('homeTanks').children[i], G));
  homeShown = null; homeDetails();
  homeWire(); tmWire(); homeStay = true;
  if (m && sel === homeSel && TMW.gs.length) { $('tm_sl').value = Math.min(m, TMW.horizon); tmRefresh(true); }   // something was changed while looking ahead: stay there
  if (window.scrollY !== y) window.scrollTo(0, y);
}
function leaveTanks() { feedStop(); tmReset(); homeStay = false; }   // the next visit starts at today, with the first to outgrow in front

// ----- Looking ahead: the slider in the sand -----
// Before you buy has the same tank and slider for the fish in the shop: tmBar and tmSlide are the ones of the page that is open.
// Every tank is drawn to scale, from today on. Moving the slider makes the fish grow, and once they need more room the picture zooms out to the tank they need.
const TM_REST = 'Drag to see them grow';
// The slider ends with everyone full grown. Growing gets very slow by then, so the last tenth of the slider goes through those years faster and faster. to(m): the real month for a place on the slider.
function growOn(M, T) {
  const k = T * .9, far = Math.max(T, ...M.gs.map(g => (-Math.log(.005) / g.cur.k - g.cur.a0) * 12 - g.m0)), to = m => m <= k ? m : m >= T ? 1200 : k + (far - k) * ((m - k) / (T - k)) ** 2;
  return {...M, horizon: T, to, gs: M.gs.map(g => ({...g, at: m => g.at(to(m))})), need: m => M.need(to(m)), fits: m => M.fits(Math.min(HORIZON_MONTHS, to(m)))};
}
const tmBar = () => $(curTab === 'buy' ? 'br_sl' : 'tm_sl');
let TMW = null, tmM = 0;   // the tank in view as tankModel gives it; months ahead on the slider, 0 is today
let tmAt = 0, tmTo = 0, tmIn = 0, tmRaf = 0, tmPalm = 0, tmAuto = 0;   // tmAt: the month on screen, a moment behind the slider. tmIn: 0 shows their own tank, 1 the one they need. tmPalm: 1 shows the hand, 0 the person
const palmFor = (M, m, slide = tmSlide()) => { const T = m && tankNeeded(M, m) || M.tank, b = slide && slide.querySelector('.tmbox'); return b && b.clientWidth ? handAt(b.clientWidth, lkFloor(b), T) : T.l < 32 ? 1 : 0; };
const tmSlide = () => { if (curTab === 'buy') return $('buySlide'); const i = homeList.findIndex(x => x.G === TMW), t = $('homeTanks'); return i < 0 || !t ? null : t.children[i]; };   // the slide of the tank the slider is for
// The pill is as wide as the tank, so a thumb often lands on it just to scroll the page. Only a tap or a move sideways counts; a browser's own slider would jump there at once.
const tmWire = () => pillWire(tmBar(), tmRefresh, tmStop);
function pillWire(sl, moved, touched = () => {}) {   // the long pill in the sand: moved after every change, touched when somebody takes hold of it
  const pill = sl.parentElement; let hold = null;
  sl.addEventListener('input', () => { touched(); moved(); });
  const put = x => { const r = pill.getBoundingClientRect(), v = String(Math.round(Math.max(0, Math.min(1, (x - hold.off - r.left - 26) / (r.width - 52))) * sl.max)); if (sl.value !== v) { sl.value = v; moved(); } };
  pill.addEventListener('pointerdown', e => {
    if (e.button || hold && hold.id !== e.pointerId) return;
    const r = pill.getBoundingClientRect(), off = e.clientX - r.left - 26 - sl.value / (sl.max || 1) * (r.width - 52), on = Math.abs(off) < 32;   // on: the handle itself, which then keeps its place under the finger
    hold = {id: e.pointerId, x: e.clientX, off: on ? off : 0, drag: e.pointerType === 'mouse'}; touched(); sl.focus({preventScroll: true, focusVisible: false});
    if (hold.drag) { e.preventDefault(); pill.setPointerCapture(e.pointerId); pill.classList.add('held'); put(e.clientX); }
  });
  pill.addEventListener('pointermove', e => {
    if (!hold || hold.id !== e.pointerId) return;
    if (!hold.drag && Math.abs(e.clientX - hold.x) > 3) { hold.drag = true; pill.setPointerCapture(e.pointerId); pill.classList.add('held'); }
    if (hold.drag) put(e.clientX);
  });
  pill.addEventListener('pointerup', e => { if (hold && hold.id === e.pointerId) { if (!hold.drag) put(e.clientX); hold = null; pill.classList.remove('held'); } });
  pill.addEventListener('pointercancel', () => { hold = null; pill.classList.remove('held'); });   // the page is being scrolled
}
let tmShow = false; document.addEventListener('pointerdown', () => { if (tmAuto && tmShow) tmStop(); }, true);   // a touch anywhere stops the show from Home
function tmStop() { if (tmAuto) tmTo = tmM; cancelAnimationFrame(tmAuto); tmAuto = 0; }
function tmPlay(ms, wait = 0, back = false) {   // the slider moves by itself, from today to when they are grown. back: it rests there for a moment and returns to today
  tmStop(); const sl = tmBar(); if (!sl || !TMW.gs.length) return;
  if (calmMQ.matches) { sl.value = sl.max; tmRefresh(); return; }
  sl.value = 0; tmRefresh(); tmShow = back; const t0 = performance.now() + wait, rest = 1100, home = 800;
  const step = () => { if (!sl.isConnected) return; const t = Math.max(0, performance.now() - t0), q = Math.min(1, Math.max(0, t - ms - rest) / home), p = back && t > ms ? 1 - q * q * (3 - 2 * q) : Math.min(1, t / ms), v = String(Math.round(p * sl.max)); if (sl.value !== v) { sl.value = v; tmRefresh(); } tmTo = p * sl.max; if (!tmRaf && tmTo !== tmAt) tmGlide(); tmAuto = (back ? q < 1 : p < 1) ? requestAnimationFrame(step) : 0; };
  tmAuto = requestAnimationFrame(step);
}
const showPlan = () => { const e = $('homePlan'); if (e) window.scrollTo({top: e.getBoundingClientRect().top + window.scrollY - (sideMQ.matches ? 24 : 70), behavior: calmMQ.matches ? 'auto' : 'smooth'}); };
function tmPlan() { if ($('homePlan')) { showPlan(); return; } const T = homeList[homeIndex()].T; if (T.loose) { openFish(T.id.slice(2)); setFishTab('tank'); showTanks(); return; } const far = window.scrollY > 60; toTop(); tmPlay(3200, far ? 450 : 0); }   // the Plan button: show the tank they will need
const seeGrow = () => tankLeave('tanks', () => { showTab('tanks'); window.scrollTo(0, 0); tmPlay(3200, 500, true); });   // the button on Home: the same tank on My tanks, and what the slider there does
const stillGrows = x => x.G.gs.some(g => g.at(x.G.horizon) > g.at(0) * 1.1);   // with less than a tenth to go there is nothing to see
function tmRefresh(still) {
  const sl = tmBar(); if (!TMW || !sl) return;
  tmM = tmTo = parseFloat(sl.value); (curTab === 'buy' ? buyWords : tmWords)();
  if (still === true || calmMQ.matches) { cancelAnimationFrame(tmRaf); tmRaf = 0; tmAt = tmM; tmIn = tmM ? 1 : 0; tmPalm = palmFor(TMW, tmM); tmDraw(tmSlide(), TMW, tmM, tmIn, tmPalm); return; }
  if (!tmRaf) tmGlide();
}
const tmWhen = m => m === 12 ? 'In a year' : `In ${monthWords(m)}`, tmSay = (M, m) => m >= M.horizon ? 'Full grown' : tmWhen(Math.round(M.to(m)));
const tmNeeds = (M, m) => { const need = M.need(m).vol, own = M.tank, up = tankNeeded(M, m), one = homeCount(M) === 1; return `${one ? 'It needs' : 'They need'} ${need > own.gal ? volTxt(roundVol(need)) : ownBox(own, up, 1000, 1000).same ? 'a wider tank' : 'a longer tank'}`; };   // on the orange label
function tmWords() {   // everything on the page that says how it will be by then
  const x = {T: homeList.find(x => x.G === TMW).T, M: TMW}, M = TMW, sl = $('tm_sl'), slide = tmSlide(), m = tmM, up = m ? tankNeeded(M, m) : null, [a, b] = homeTitle(x, m);
  const t = slide.querySelectorAll('.lktitle > b'); t[0].textContent = a; t[1].textContent = b;
  slide.classList.toggle('timed', m > 0); if (m) feedStop(); slide.querySelector('.tmurk').style.opacity = m ? 0 : murkOf(x.T).toFixed(2);   // feeding and cloudy water are about today only
  tmPill(sl, m, !m ? TM_REST + TM_GO : m >= M.horizon ? 'Full grown' : `${tmSay(M, m)}<span>, ${dateAt(M.to(m))}</span>`);
  sl.setAttribute('aria-valuetext', `${m ? tmSay(M, m) : 'Today'}: ${a} ${b}${up ? `. ${tmNeeds(M, m)}` : ''}`);
  document.querySelectorAll('#homeMore .hfish > :not(.addt) small, #homeIn .insz').forEach((e, i) => { if (M.gs[i]) e.textContent = fl(M.gs[i].at(m)); });
}
function tmPill(sl, m, words) {   // the words are in the longer part of the bar; the date goes when even that is too short.
  const pill = sl.parentElement, p = m / (sl.max || 1), say = $(sl.id + '_t'); pill.style.setProperty('--p', p.toFixed(4)); pill.classList.toggle('go', m > 0); pill.classList.toggle('far', p > .5);
  if (say._is !== words) say.innerHTML = say._is = words; pill.classList.toggle('tight', false); if (m) pill.classList.toggle('tight', say.offsetWidth > Math.max(p, 1 - p) * (pill.clientWidth - 52) - 18);
}
function tmCorner(slide) {   // where the tank's name is, so the fish keep off it
  const when = slide.querySelector('.hwhen'), w = Math.max(...[...when.children].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; }));
  slide._at = new Map(); slide._name = [when.offsetLeft + Math.min(w, when.clientWidth) + 12, when.offsetTop + when.offsetHeight + 2];
}
function tmFirst(slide, M) {   // a tank as it is today
  tmCorner(slide); tmDraw(slide, M, 0, 0, palmFor(M, 0, slide));
}
function tmReset() {   // back to today
  if (curTab === 'buy') { tmStop(); if (TMW) tmRefresh(true); return; }   // there it only comes to rest
  tmStop(); cancelAnimationFrame(tmRaf); tmRaf = 0; const was = tmM || tmAt || tmIn, sl = $('tm_sl'), slide = TMW && tmSlide(); tmM = tmTo = tmAt = tmIn = 0;
  if (!was || !sl || !slide) return;
  sl.value = 0; tmWords(); if (slide.clientWidth) tmDraw(slide, TMW, 0, 0, tmPalm = palmFor(TMW, 0, slide));
}
// The picture follows the slider a moment behind it. Fish, tank and person all come from the one month on screen, so they always change size together.
function tmGlide() {
  let last = performance.now();
  const step = now => {
    const slide = tmSlide(); if (!slide || !slide.clientWidth) { tmRaf = 0; return; }
    const dt = Math.min(50, Math.max(0, now - last)), to = palmFor(TMW, tmAt), end = tmTo ? 1 : 0; tmAt += (tmTo - tmAt) * (1 - Math.exp(-dt / 70)); last = now;
    tmPalm = to > tmPalm ? Math.min(to, tmPalm + dt / 180) : Math.max(to, tmPalm - dt / 180); tmIn = end ? Math.min(1, tmIn + dt / 300) : Math.max(0, tmIn - dt / 300);
    if (Math.abs(tmTo - tmAt) < .02) tmAt = tmTo;
    const rest = tmAt === tmTo && tmIn === end && tmPalm === palmFor(TMW, tmAt), busy = tmDraw(slide, TMW, tmAt, tmIn, tmPalm, true, dt); if (rest && !busy) tmDraw(slide, TMW, tmAt, tmIn, tmPalm); tmRaf = rest && !busy ? 0 : requestAnimationFrame(step);
  };
  tmRaf = requestAnimationFrame(step);
}
function tmDraw(slide, M, m, into, palm, moving, dt = 0) {   // true while a fish is still swimming to another place
  const box = slide.querySelector('.tmbox'), W = box.clientWidth, H = box.clientHeight, T = M.tank, e = into * into * (3 - 2 * into), at = slide._at, fade = Math.exp(-dt / 170); let up = e ? tankNeeded(M, m) : null, busy = false;
  if (up && e < 1) up = {l: T.l + (up.l - T.l) * e, w: T.w + (up.w - T.w) * e, h: T.h + (up.h - T.h) * e};   // too small today already: the first move of the slider zooms out to the tank they need
  const seen = up || T, own = up && ownBox(T, up, W, H);
  tankToScale(box, seen, M.gs.map(g => ({sp: g.sp, Lcm: g.at(m), n: g.n, sex: g.sex})), own && !own.same ? own : null, {name: up ? null : slide._name, head: palm < .5 && personAt(W, H, seen), say: into > 0 && (g => fl(g.Lcm))}, (k, x, y, w) => {
    const p = at.get(k) || {x, y, dx: 0, dy: 0}, far = Math.hypot(x - p.x, y - p.y) > 7;   // a new place, for example up into the extra room: it swims there
    p.dx = moving ? p.dx * fade + (far ? p.x - x : 0) : 0; p.dy = moving ? p.dy * fade + (far ? p.y - y : 0) : 0; if (Math.hypot(p.dx, p.dy) < .6) p.dx = p.dy = 0; else busy = true;
    p.x = x; p.y = y; at.set(k, p); return [x + p.dx, y + p.dy, w];
  });
  tankLookIn(box, T, up, up && (M.buy ? buyNeeds : tmNeeds)(M, m), palm, M.buy && M.buy.tag); if (M.gs.length) lkTime(slide.querySelector('.tmrule'), tmBar(), {at: x => x / M.horizon, last: M.horizon * .9, end: 'Full grown'}); slide.classList.toggle('need', !!up); box.style.setProperty('--in', e.toFixed(3));
  if (M.buy) buyShop(slide, M, m, seen, own && !own.same ? own : null, moving); else tmCrack(box, M, m, own && !own.same ? own : null); return busy;
}
function tmCrack(box, M, m, own) {   // on the tank they are in now, also while that is the small one in the picture
  const long = M.gs.reduce((a, g, i) => g.at(m) > a.cm ? {cm: g.at(m), i} : a, {cm: 0, i: 0}), cv = box.querySelector(`canvas.tsf[data-k="${long.i}-0"]`), W = box.clientWidth, H = box.clientHeight; if (!cv) return;
  if (!own) { const p = noseAt(cv, isDisc(M.gs[long.i].sp)); box._nose = {x: Math.min(.95, p.x / W), y: Math.min(.7, p.y / H)}; }
  crackGlass(box, box.querySelector('.tmover'), long.cm, M.tank, own ? {x: own.x, y: own.y, w: own.w, h: own.h - 5} : {x: 0, y: 0, w: W, h: H}, box._nose || {x: .93, y: .5});
}
function noseAt(cv, disc) {   // where the front of a fish is, without its bobbing and swimming
  const w = parseFloat(cv.style.width), b = spriteBox(cv.dataset.look), o = mouthOf(cv.dataset.look, disc); return {x: cv.offsetLeft + w * (disc ? .97 : o.x), y: cv.offsetTop + w * b.h / b.w * o.y};
}
const homeIndex = () => Math.max(0, homeList.findIndex(x => x.T.id === homeSel));
const homeStep = () => { const t = $('homeTanks') ? $('homeTanks').children : []; return !t.length ? 0 : t.length > 1 ? t[1].offsetLeft - t[0].offsetLeft : t[0].offsetWidth; };
const homeSeen = () => !homeStep() ? homeIndex() : Math.max(0, Math.min(homeList.length - 1, Math.round($('homeTanks').scrollLeft / homeStep())));   // the slide nearest the middle right now
function homeWire() {
  const box = $('homeTanks'); let drag = null, wait = 0;
  homeAim = homeIndex(); box.scrollLeft = homeAim * homeStep();
  box.addEventListener('scroll', () => {   // the tank nearest the middle is the one in view
    if (!box.offsetParent) return;   // left the page mid-swipe: nothing to measure
    const i = homeSeen();
    // the rest waits until the tank has come to rest: rebuilding the page mid-swipe makes the browser snap back
    clearTimeout(wait); wait = setTimeout(() => { if (drag || !box.offsetParent) return; homeGoing = false; homeAim = i; if (homeList[i].T.id !== homeSel) { homeSel = homeList[i].T.id; homeDetails(); } }, 110);
  }, {passive: true});
  ['touchstart', 'pointerdown', 'wheel'].forEach(k => box.addEventListener(k, () => { homeGoing = false; }, {passive: true}));
  // touch swipes scroll by themselves; this lets a mouse drag too
  box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button, .hwhen')) { drag = {x: e.clientX, left: box.scrollLeft, i: homeIndex()}; box.classList.add('drag'); box.setPointerCapture(e.pointerId); } });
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
let homeW = '';
window.addEventListener('resize', () => { if (winSize() === homeW) return; homeW = winSize(); if ($('homeTanks') && $('homeTanks').offsetParent) renderTanks(); if (curTab === 'day' && !infoOpen) renderDay(); });   // not for a phone's address bar sliding away

// ----- Feeding time: food sinks from the surface, and the fish swim to it and eat it -----
let feedRun = null;   // {box, layer, eaters, raf} while there is food in the water
function feedStop() {
  if (!feedRun) return; const r = feedRun; feedRun = null; cancelAnimationFrame(r.raf); r.layer.remove(); r.eaters.forEach(e => { e.el.style.translate = e.el.style.scale = ''; });
}
const mouths = {};
function mouthOf(id, disc) {   // where the mouth is, as shares of the picture's width and height. Every picture looks to the right, only the shared fry one looks to the left
  if (mouths[id]) return mouths[id]; const b = spriteBox(id), g = spriteGrid(id), at = artOf(id).nose, left = id === 'fry' || id === 'fry-new', n = Math.max(1, Math.round(b.w * .06)), ys = [];
  for (let i = 0; i < n; i++) for (let y = 0; y < b.h; y++) if (g[b.y + y][left ? b.x + i : b.x + b.w - 1 - i]) ys.push(y);
  return mouths[id] = at ? {x: (at[0] - b.x) / b.w, y: (at[1] - b.y) / b.h, base: 1} : disc ? {x: .74, y: .6, base: 1} : {x: .97, y: (ys.reduce((a, y) => a + y, 0) / ys.length + .5) / b.h, base: left ? -1 : 1};
}
// eaters: [{el, id, foods, disc}]. top, floor: where the water starts and the sand is. loop: food keeps coming. still(): false once something else moves the fish. wait: ms before the first piece. few: this many pieces for the whole tank, 0 for a proper meal
function feedTime(box, eaters, {top, floor, loop, still = () => true, wait = 0, few = 0}) {
  if (feedRun && feedRun.box === box && !loop && !feedRun.loop) { feedRun.more(few); return; }   // still eating: more of it, without starting over
  feedStop(); if (calmMQ.matches || !eaters.length || !box.clientWidth) return;
  const W = box.clientWidth, R = box.getBoundingClientRect(), z = R.width / W, layer = document.createElement('div'), food = [], sink = (floor - top) / 5.4, most = W * (W > 700 ? .34 : .5), piece = W > 700 ? 30 : 21;
  layer.className = 'feedfall'; layer.setAttribute('aria-hidden', 'true'); box.appendChild(layer);
  eaters = eaters.map(e => {
    const r = e.el.getBoundingClientRect(), w = r.width / z, h = r.height / z, x = (r.left - R.left) / z, y = (r.top - R.top) / z, m = mouthOf(e.id, e.disc), lo = 4, hi = W - 4 - w, stuck = hi < lo + 8;
    return {...e, w, h, x, y, m, lo: stuck ? x : lo, hi: stuck ? x : hi, yLo: Math.min(y, top + 2), from: e.disc ? top + 6 : top + Math.max(6, Math.min((y + h * m.y - top) * .62, (floor - top) * .45)), yHi: e.disc ? y : Math.max(y, floor - 5 - h * m.y), dx: 0, dy: 0, vx: 0, vy: 0, dir: 1, turn: 1, since: 9, gulp: 0, goal: null, bite: Math.max(9, Math.min(piece, Math.max(w * .3, h * .75))) };
  });
  // from: they let it sink to about their own depth before they go for it
  const front = (e, dir) => e.w * (dir > 0 ? e.m.x : 1 - e.m.x), reach = (e, dir, x) => x >= e.lo + front(e, dir) - 3 && x <= e.hi + front(e, dir) + 3;   // can its mouth get there, looking that way?
  const drop = (e, at) => {   // a piece it can get to, well away from the others
    let best = null, far = -1;
    for (let i = 0; i < 9; i++) { const dir = Math.random() < .5 ? 1 : -1, x = e.lo + front(e, dir) + Math.random() * (e.hi - e.lo), d = Math.min(...food.filter(q => !q.gone).map(q => Math.abs(q.x - x)), 260) - Math.abs(x - e.x - e.w / 2) * .12; if (d > far) { far = d; best = x; } }
    const el = document.createElement('i'), kind = nextFood(e.foods); el.style.width = `${e.bite}px`; el.innerHTML = pixelPic(FOOD_ART[foodPic(kind)]); el.hidden = true; layer.appendChild(el);
    food.push({el, x: best, y: top - e.bite, at, size: e.bite, diet: e.foods, vy: sink * (.85 + Math.random() * .3), sway: Math.random() * 6, by: null, gone: false});
  };
  const each = eaters.length === 1 ? 4 : eaters.length < 4 ? 3 : 2; let t = 0, last = 0, more = loop ? 2 : 0;
  const bits = (k, at) => { const who = mixed(eaters); for (let i = 0; i < k; i++) if (food.length < 34) drop(who[i % who.length], at + i * .3); };   // for whoever is lucky
  if (loop) eaters.forEach(e => { drop(e, .1); drop(e, .9); }); else if (few) bits(few, wait / 1000); else for (let k = 0; k < each; k++) eaters.forEach((e, i) => drop(e, wait / 1000 + k * .45 + i * .13));
  const run = feedRun = {box, layer, eaters, loop, raf: 0, more: few => {
    const left = food.filter(q => !q.gone); food.splice(0, food.length, ...left); if (few) bits(few, t + .04); else for (let k = 0; k < Math.min(each, 3) && food.length < 34; k++) eaters.forEach((e, i) => { if (food.length < 34) drop(e, t + .04 + k * .3 + i * .1); });
  }};
  const eat = (q, e) => { q.gone = true; q.el.classList.add('eaten'); setTimeout(() => q.el.remove(), 160); if (e) e.gulp = 1; };
  const step = now => {
    if (feedRun !== run) return; if (!box.isConnected || !still() || !loop && !box.offsetParent) { feedStop(); return; }
    run.raf = requestAnimationFrame(step); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (!box.offsetParent) return; t += dt;
    if (loop && t > more) { more = t + 1.5; if (food.filter(q => !q.gone).length < 4) drop(eaters[0], t); if (food.length > 40) food.splice(0, 20, ...food.slice(0, 20).filter(q => !q.gone)); }
    food.forEach(q => {
      if (q.gone || t < q.at) return; q.el.hidden = false; q.y = Math.min(floor - q.size * .35, q.y + q.vy * dt); const X = q.x + (q.y < floor - q.size * .36 ? Math.sin(t * 1.7 + q.sway) * 5 : 0); q.X = X;
      q.el.style.transform = `translate(${(X - q.size / 2).toFixed(1)}px,${(q.y - q.size / 2).toFixed(1)}px)`; if (!loop && t - q.at > 13) eat(q);   // nobody could get to it
    });
    let busy = false;
    eaters.forEach(e => {
      if (!e.goal || e.goal.gone) { e.goal = null; let near = 1e9; food.forEach(q => { if (q.gone || q.by && q.by !== e || t < q.at || q.y < e.from || q.diet !== e.foods) return; const d = Math.hypot(q.X - e.x - e.dx - e.w / 2, q.y - e.y - e.dy - e.h / 2); if (d < near && (reach(e, 1, q.X) || reach(e, -1, q.X))) { near = d; e.goal = q; } }); if (e.goal) e.goal.by = e; }
      const q = e.goal, mid = e.x + e.dx + e.w / 2, home = Math.hypot(e.dx, e.dy); let want = e.dir; e.since += dt;
      if (q) { const a = reach(e, 1, q.X), b = reach(e, -1, q.X); want = a && b ? Math.abs(q.X - mid) < e.w * .15 ? e.dir : q.X > mid ? 1 : -1 : a ? 1 : -1; }
      else want = home < Math.max(14, e.w * .2) ? 1 : Math.abs(e.dx) < 8 ? e.dir : e.dx > 0 ? -1 : 1;   // back to its own place
      if (want !== e.dir && e.since > .4) { e.dir = want; e.since = 0; }
      const mx = e.x + e.dx + front(e, e.dir), my = e.y + e.dy + e.h * e.m.y, ax = q ? q.X - mx : -e.dx, ay = q ? e.disc ? 0 : q.y + (q.y < floor - q.size * .4 ? q.vy * .16 : 0) - my : -e.dy, d = Math.hypot(ax, ay), v = Math.min(q ? most : most * .55, d * (q ? 5.5 : 2.6)), k = 1 - Math.exp(-dt / .15);
      e.vx += ((d ? ax / d * v : 0) - e.vx) * k; e.vy += ((d ? ay / d * v : 0) - e.vy) * k;
      e.dx = Math.max(e.lo - e.x, Math.min(e.hi - e.x, e.dx + e.vx * dt)); e.dy = Math.max(e.yLo - e.y, Math.min(e.yHi - e.y, e.dy + e.vy * dt));
      if (!q && home < .8 && Math.hypot(e.vx, e.vy) < 6) e.dx = e.dy = e.vx = e.vy = 0;
      const hx = e.x + e.dx + front(e, e.dir), hy = e.y + e.dy + e.h * e.m.y; food.forEach(p => { if (!p.gone && t > p.at && p.diet === e.foods && Math.abs(p.X - hx) < p.size * .5 + 3 && Math.abs(p.y - hy) < (e.disc ? e.h * .6 : p.size * .5 + 3)) eat(p, e); });
      e.turn += Math.max(-dt * 9, Math.min(dt * 9, e.dir - e.turn)); e.gulp = Math.max(0, e.gulp - dt * 4); const s = Math.abs(e.turn) < .2 ? e.turn < 0 ? -.2 : .2 : e.turn, g = Math.sin(e.gulp * Math.PI) * .045;
      e.el.style.translate = `${e.dx.toFixed(1)}px ${e.dy.toFixed(1)}px`; e.el.style.scale = `${(s * (1 + g)).toFixed(3)} ${(1 + g).toFixed(3)}`; if (q || e.dx || e.dy || e.turn !== 1 || e.gulp) busy = true;
    });
    if (!loop && !busy && food.every(q => q.gone)) feedStop();
  };
  run.raf = requestAnimationFrame(step);
}
const feedMenu = {}, feedFoods = id => feedMenu[id] || (feedMenu[id] = CARE[id].foods.filter(n => !/when young/.test(n)));   // the same list for every fish of a kind, so they share their food
const mixed = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const feedBag = new Map(), nextFood = foods => { let b = feedBag.get(foods); if (!b || !b.length) feedBag.set(foods, b = mixed(foods)); return b.pop(); };   // at random, but everything on its list once before anything comes again
const feedFew = () => { const n = playOf(playNow().T).n; return n < 2 ? 0 : n < 4 ? 2 : 1; };   // two proper meals, then 2 pieces, and from the fifth tap 1, so the tank doesn't fill up
const inTanks = () => curTab === 'day' || curTab === 'tanks';
function feedTank() {   // on Home and My tanks: food for everyone in the tank with its lamp on
  const slide = curTab === 'tanks' ? tmSlide() : dayLit(), x = homeList[homeIndex()]; if (calmMQ.matches || !slide) return; const box = slide.querySelector('.dyfs, .tmbox'), W = box.clientWidth, H = box.clientHeight, r = box.getBoundingClientRect(), eaters = [];
  box.querySelectorAll('canvas.tsf').forEach(el => { const g = !el.hidden && x.M.gs[+el.dataset.k.split('-')[0]]; if (g) eaters.push({el, id: el.dataset.look, foods: feedFoods(g.sp.id), disc: isDisc(g.sp)}); });
  const up = r.top < -r.height * .3; if (up) toTop(); feedTime(box, eaters, {top: W > 700 ? 34 : 26, floor: H - (W > 700 ? 30 : 24), wait: up ? 350 : 60, few: feedFew()});
}
function feedHero(loop) {   // on My fish: the fish in the big tank. loop: on Care the food keeps coming
  const f = curFish(), box = $('hero'), el = box && box.querySelector('.fishmid canvas'); if (!el || !f) return; const W = box.clientWidth, H = box.clientHeight, a = analyse(f), sp = SP.find(s => s.id === f.speciesId), big = W > 700, m0 = heroM;
  feedTime(box, [{el, id: lookOf(sp, fishNow(a), f.sex), foods: feedFoods(sp.id), disc: isDisc(sp)}], {top: big ? 34 : 26, floor: H - (big ? 60 : 48), loop: loop === true, still: () => heroM === m0, wait: 60, few: loop === true ? 0 : feedFew()});
}
// ----- The feed and clean buttons on the tank -----
// Feed as often as you like. It only fills in the log when a fish is due today. Clean is just for looks and never logs a water change: that is what the to-do list and Log are for. Play is forgotten when the page is closed.
const PLAY = {}, playOf = T => PLAY[T.id] || (PLAY[T.id] = {n: 0, t: 0});   // n: feeds since the water was last cleaned. wiped: the day the clean button was used
const playDirt = T => { const n = playOf(T).n; return n < 3 ? 0 : Math.min(.9, .22 + .13 * (n - 3)); };   // two feeds do no harm, then the water gets a bit dirtier with each one
const waterDue = T => { const w = (inTanks() || !isSample(T)) && !T.loose && waterState(T); return !!(w && w.last && w.left <= 0); };
const playHTML = (T, n) => { const who = n === 1 ? 'your fish' : 'them'; return `<div class="tplay"><button type="button" class="tpclean" onclick="playClean()" aria-label="Clean the tank, just for looks" title="Clean the tank (just for looks)">${icon('clean')}</button>${n ? `<button type="button" class="tpfeed" onclick="playFeed()" aria-label="Feed ${who}" title="Feed ${who}">${icon('feed')}</button>` : ''}</div><p class="tpnote" role="status"></p>`; };
const fishTankOf = f => { const x = fishLink(f); return x ? x.T : {id: 'f:' + f.id, loose: true}; };
function playNow() {   // the tank you are looking at, on Home, My tanks or My fish. el: its picture, fish: who eats, draw: the page around it again
  if (curTab === 'fish') { const f = curFish(); return {T: fishTankOf(f), el: $('hero'), fish: [f], draw: renderFish, feed: feedHero}; }
  const x = homeList[homeIndex()], big = curTab === 'tanks'; return {T: x.T, el: big ? tmSlide() && tmSlide().querySelector('.ltank') : dayLit(), fish: homeWho(x), draw: big ? homeDetails : dayRest, feed: feedTank};
}
function playShow(from) {   // the water as it should look now. from: how dirty it looked a moment ago, for a picture that was just drawn again
  const {T, el} = playNow(), m = el && el.querySelector('.tmurk'); if (!m) return;
  if (from !== undefined) { m.style.transition = 'none'; m.style.opacity = from; m.offsetWidth; m.style.transition = ''; }
  m.style.opacity = murkOf(T).toFixed(2);
}
function playSay(text, ms = 6000) {
  const {T, el: box} = playNow(), p = playOf(T), el = box.querySelector('.tpnote'); clearTimeout(p.t); if (el._is !== text) el.textContent = el._is = text; el.classList.add('on'); p.t = setTimeout(() => el.classList.remove('on'), ms);
}
function playFed() { playOf(playNow().T).n++; playShow(); }
const undoable = (words, back) => toast(words, 'Undo', () => { back(); save(); saveT(); drawTab(); });
function playFeed(more = []) {   // more: fish in other tanks that were fed too
  const x = playNow(), due = [...x.fish.filter(f => (inTanks() || !isSample(f)) && feeding(f).next === 'Today'), ...more], was = due.map(f => [f, f.lastFed]);
  if (due.length) {
    due.forEach(f => { f.lastFed = todayISO(); }); save(); x.draw();
    undoable(`${due.length > 2 ? `${fishSum(due)} fish` : due.map(f => f.name).join(' and ')} logged as fed today`, () => was.forEach(([f, d]) => { if (d) f.lastFed = d; else delete f.lastFed; }));
  }
  x.feed(); playFed();
  if (!due.length) playSay(playDirt(x.T) ? 'Water\'s getting dirty!' : 'Careful, don\'t overfeed!');
}
function playWipe() {   // a streak of light over the glass
  const {el} = playNow(), m = el && el.querySelector('.tmurk'); if (!m || calmMQ.matches) return; el.querySelectorAll('.twipe').forEach(q => q.remove());
  const w = document.createElement('i'); w.className = 'twipe'; w.setAttribute('aria-hidden', 'true'); w.addEventListener('animationend', () => w.remove()); m.after(w);
}
function playClean(yes, more = []) {   // yes: a real water change from the to-do list, so log it. Without it the tank only looks clean. more: other tanks that got new water too
  const x = playNow(), {T} = x, log = yes === true, all = [T, ...more], was = all.map(t => t.water), seen = x.el.querySelector('.tmurk').style.opacity, due = !log && waterDue(T); all.forEach(t => { playOf(t).n = 0; });
  if (log) { all.forEach(t => logWater(t, todayISO(), waterPct(t))); x.draw(); undoable(more.length ? `Water changes logged for ${all.length} tanks` : 'Water change logged', () => all.forEach((t, i) => { t.water = was[i]; })); } else playOf(T).wiped = todayISO();
  more.forEach(t => { const m = document.querySelector(`#dayView .dytank[data-id="${t.id}"] .tmurk`); if (m) m.style.opacity = murkOf(t).toFixed(2); });
  playShow(log ? seen : undefined); playWipe(); if (due) playSay('Looks clean! The real water change is still due.', 4500); else playSay('All clean!', 2600);
}
// ----- Buttons -----
function homeLog(id) { openFish(id); toggleLog(); }
function homeBreed(id) { const x = BDB.females.find(y => y.id === id); addingFemale = addingFry = false; BDB.sel = id; BDB.grp = null; brOpen = x && x.ask ? 'ask' : null; logTab = 'check'; breedTab = x && x.fryOnly ? 'fry' : 'preg'; saveB(); showTab('breed'); window.scrollTo(0, 0); }
function homeAdd(tid) {   // My fish's form, with this tank already chosen
  adding = true; showTab('fish');
  const pick = $('nf_tank'); if (pick && [...pick.options].some(o => o.value === 't:' + tid)) { pick.value = 't:' + tid; tankPick('nf'); mixPreview('nf'); }
  window.scrollTo(0, 0);
}
renderFish(); renderDay();
