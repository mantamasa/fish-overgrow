
// =====================================================================
// HOME, the page the app opens on: today, for all your tanks at once. What is to do, and every tank: the one you pick is big with its lamp on, the others rest in the dark.
// My tanks is for later: how everybody grows, one tank at a time. Both pages use the same list (homeList) and the same tank in view (homeSel), see home.js.
// =====================================================================
const DAY_BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M8.500 15c-1.600-1.200-2.500-3-2.500-5a6 6 0 0 1 12 0c0 2-.900 3.800-2.500 5z"/></svg>';
const dayPic = (k, s) => `<span class="dypic" style="--s:${s}px" aria-hidden="true">${pixelPic(HABIT_ART[k])}</span>`;
const dayName = T => esc(T.name.replace(' (sample data)', ''));
const dayLasts = x => x.M.gs.length ? homeLasts(x) : null;   // months until this tank is too small, null for never or empty
const dayMonth = m => dateTxt(homeUntil(m), {month: 'short', year: 'numeric'});

// ----- What there is to do, in all tanks -----
// Everything for today, and then what comes next.
function dayJobs() {
  const all = homeList.flatMap(x => homeAgenda(x).map(a => ({...a, x}))).filter((a, i, l) => !a.anyTank || l.findIndex(b => b.go === a.go && b.title === a.title) === i)
    .filter(a => a.pic !== 'tank' || a.big).sort((a, b) => a.t - b.t || !!b.word - !!a.word || a.p - b.p);   // a bigger tank for later has its own box
  const today = isoDate(todayISO()), now = all.filter(a => a.word || a.day), days = a => (a.t - today) / DAY, later = all.filter(a => !now.includes(a) && days(a) < (a.pic === 'fry' ? 31 : 8));
  const max = Math.max(1, 4 - new Set(now.map(dayKey)).size), next = [...new Set(later.map(dayKey))].slice(0, max);   // rows, not jobs
  return [...now, ...later.filter(a => next.includes(dayKey(a)))].map(a => {
    const id = a.x.T.id, one = homeList.length === 1, sub = one || a.pic === 'fry' ? a.sub : dayName(a.x.T);
    return {...a, sub, sub0: a.sub[0].toUpperCase() + a.sub.slice(1), go: a.pic === 'feed' ? `dayFed('${id}')` : a.pic === 'water' ? `dayWater('${id}')` : a.pic === 'tank' ? `dayPlan('${id}')` : a.go};
  });
}
// A job you just did stays in its place with a tick until you leave the page. If the list moved up, the button of another tank would slide under your mouse, and a second click would turn on that lamp.
let dayDid = [], dayShown = [], dayAt = 0;
const daySame = (a, b) => a.go === b.go && homeDay(a) === homeDay(b);
function dayTick(go) { dayAt = Date.now(); const i = dayShown.findIndex(a => !a.done && a.go === go); if (i >= 0 && dayShown[i].act) dayDid.push({...dayShown[i], big: false, done: true, i}); }
function dayTicked(jobs) {
  dayDid = dayDid.filter(d => homeList.some(q => q.T.id === d.x.T.id) && !jobs.some(a => daySame(a, d))).sort((a, b) => a.i - b.i);   // Undo brings the job itself back
  dayShown = jobs.slice(); dayDid.forEach(d => dayShown.splice(d.i, 0, d)); return dayShown;
}
// Feeding on the same day is one row for all tanks, and so are water changes. The row opens to do one tank at a time.
let dayOpen = null;   // the row that is open
const dayKey = a => homeList.length > 1 && (a.pic === 'feed' || a.pic === 'water') ? `${a.pic} ${homeDay(a)}` : a;
const dayTodo = k => k.kids.filter(a => a.act && !a.done);
function dayRows(jobs) {
  const rows = []; jobs.forEach(a => { const key = dayKey(a), g = key !== a && rows.find(r => r.key === key); if (g) g.kids.push(a); else rows.push({key, kids: [a]}); });
  return rows.map(({key, kids}) => { if (kids.length < 2) return kids[0]; const acts = kids.filter(a => a.act); return {...kids[0], key, kids, act: acts.length ? acts[0].act : '', word: kids.map(a => a.word).find(Boolean) || '', done: acts.length > 0 && acts.every(a => a.done)}; });
}
const dayList = n => n.length < 4 ? n.join(', ').replace(/, ([^,]*)$/, ' and $1') : `${n.slice(0, 2).join(', ')} and ${n.length - 2} more`;
function dayGroup(g) {   // the row for a few tanks. When they are due, everything can be done at once. Otherwise you pick
  const feed = g.pic === 'feed', on = dayOpen === g.key, left = dayTodo(g).length, some = g.kids.some(a => a.done), all = feed ? 'All fed' : 'All done', title = feed ? `Feed ${fishSum(g.kids.flatMap(a => a.who))} fish` : 'Change the water', id = 'dyo_' + g.pic, due = !!g.word;
  const names = a => dayList(a.who.map(f => esc(f.name) + (f.count > 1 ? ` &times;${f.count}` : ''))), tog = `aria-expanded="${on}" aria-controls="${id}" onclick="dayPick('${g.key}')"`, go = c => `<button type="button" class="${c}" onclick="dayAll('${g.key}')" aria-label="${all}: ${title}">${all}</button>`;
  const btn = !g.act ? '' : g.done ? `<button type="button" class="do" disabled aria-label="Done: ${title}">${icon('check')}${g.act}</button>` : due ? go('do') : `<button type="button" class="do" data-k="${g.key}" ${tog} aria-label="${on ? 'Close' : 'Pick a tank'}: ${title}">${on ? 'Close' : 'Pick'}</button>`;
  const arrow = g.act && (due || g.done) ? `<button type="button" class="dyar" data-k="${g.key}" ${tog} aria-label="${title}: one tank at a time"><i aria-hidden="true"></i></button>` : '';
  const row = a => `<div class="${a.done ? 'done' : ''}"><span class="tx"><b>${dayName(a.x.T)}</b><small>${feed ? a.x.T.loose ? 'in no tank yet' : names(a) : a.done ? 'Done today' : a.sub0}</small></span>${a.act ? `<button type="button" class="do"${a.done ? ' disabled' : ''} onclick="${a.go}" aria-label="${a.done ? 'Done' : a.act}: ${dayName(a.x.T)}">${a.done ? icon('check') : ''}${a.act}</button>` : ''}</div>`;
  return `<div class="hjob grp${g.done ? ' done' : due ? ' hot' : ''}" data-j="${g.pic}"><span class="hpic2">${pixelPic(HABIT_ART[g.pic])}</span><div class="hbox"><div class="dygh"><span class="tx"><b>${title}</b><small>${some && left ? `${left} of ${g.kids.length} tanks left` : on ? `${g.kids.length} tanks` : dayList(g.kids.map(a => dayName(a.x.T)))}</small></span>${btn}${arrow}</div><div class="dygl" id="${id}"${on ? '' : ' hidden'}>${on ? g.kids.map(row).join('') + (left > 1 && !due ? go('do all') : '') : ''}</div></div></div>`;
}
function dayPick(key) {
  dayOpen = dayOpen === key ? null : key; dayRest(); const b = document.querySelector(`#dayJobs [data-k="${key}"]`); if (!b) return; b.focus({preventScroll: true});
  const box = b.closest('.dyjl'), row = b.closest('.hjob'); if (!dayOpen || box.scrollHeight <= box.clientHeight + 1) return;   // on computers the list scrolls in its own box
  const r = row.getBoundingClientRect(), v = box.getBoundingClientRect(); if (r.bottom > v.bottom) box.scrollBy({top: Math.min(r.bottom - v.bottom + 4, r.top - v.top), behavior: calmMQ.matches ? 'auto' : 'smooth'});
}
function dayAll(key) {   // every tank in that row. The lamp stays where it is when that tank is one of them
  const g = dayRows(dayShown).find(r => r.key === key); if (!g) return; const L = dayTodo(g), a = L.find(q => q.x.T.id === homeSel) || L[0]; if (!a) return;
  const rest = L.filter(q => q !== a).map(q => homeList.find(x => x.T.id === q.x.T.id)).filter(Boolean);
  dayLight(a.x.T.id, () => { L.forEach(q => dayTick(q.go)); if (g.pic === 'feed') playFeed(rest.flatMap(x => homeWho(x).filter(f => feeding(f).next === 'Today'))); else playClean(true, rest.map(x => x.T)); });
}
function dayFed(id) { dayLight(id, () => { dayTick(`dayFed('${id}')`); playFeed(); }); }   // the lamp goes on there, and they eat
function dayWater(id) { dayLight(id, () => { dayTick(`dayWater('${id}')`); playClean(true); }); }
function dayPlan(id) { if (id.startsWith('f:')) { openFish(id.slice(2)); setFishTab('tank'); showTanks(); } else openPlan(id); }
function dayFold(id) {   // the water changes of a tank, on My tanks
  if (id.startsWith('f:')) { navTank(id); return; }
  openTank(id); tankFold('water'); const e = $('fold_water'); if (sideMQ.matches) { if (e) $('fb_water').scrollIntoView({block: 'nearest', behavior: calmMQ.matches ? 'auto' : 'smooth'}); } else if (e) window.scrollTo({top: e.getBoundingClientRect().top + scrollY - 90, behavior: calmMQ.matches ? 'auto' : 'smooth'});
}
const dayDone = () => homeList.some(x => x.M.gs.length) ? 'All done for now. Enjoy your fish!' : 'Nothing to do yet. Add a fish to get started.';

// ----- The tanks -----
const daySay = x => { const l = dayLasts(x), v = volTxt(x.M.tank.gal); return !x.M.gs.length ? `${v}, empty` : l === null ? `${v}, fits for life` : l <= 0 ? `${v}, too small` : `${v}, fits until ${dayMonth(l)}`; };
function dayTank(x, k, small) {   // small: a low tank, with only its size under the name
  const {T, M} = x, on = T.id === homeSel, n = toDoN(x), name = dayName(T), say = daySay(x);
  return `<section class="dytank ${on ? 'on' : 'off'}${small ? ' small' : ''}" data-id="${T.id}" style="view-transition-name:dyt${k}"${on ? ' tabindex="-1"' : ''} role="group" aria-label="${name}, ${on ? 'the lamp is on' : 'the lamp is off'}">
    <div class="dyin">${lkArt('look', `data-z="${small ? .62 : 1}"${on ? '' : ' data-off="1"'}`)}<div class="dyfs"><div class="tmover" aria-hidden="true"></div></div>${murkLayer(T)}</div><i class="dylamp" aria-hidden="true"></i>
    <div class="dylab"><b>${name}${isSample(T) && !small ? SAMPLE_TAG : ''}</b><small>${small ? volTxt(M.tank.gal) : say}</small></div>${on ? shareBtn('tank', 'Share this tank', T.id) + tankExtras(T) + playHTML(T, homeCount(M)) + (stillGrows(x) ? `<button type="button" class="seeg" onclick="seeGrow()" aria-label="See ${homeCount(M) === 1 ? 'it' : 'them'} grow, on My tanks"><span>See ${homeCount(M) === 1 ? 'it' : 'them'} grow</span><span class="nar">Grow</span><i>›››</i></button>` : '') : `<button type="button" class="dyon" onclick="lampOn('${T.id}')" aria-label="Turn on the lamp of ${name}${n ? `, ${toDoSay(n)}` : ''}"><i>${DAY_BULB}</i></button>${small ? toDoDot(n) : ''}`}</section>`;
}
// The fish of a tank, in its picture. True to the tank, but never so small that you can't see who it is.
function dayFish(el, x) {
  const box = el.querySelector('.dyfs'), W = box.clientWidth, H = box.clientHeight, M = x.M; if (!W || !M.gs.length) return;
  const cms = M.gs.map(g => drawnCm(lookOf(g.sp, g.at(0), g.sex), g.at(0))), px = W / (M.tank.l * 2.54), low = Math.min(...cms) * px, top = Math.max(...cms) * px, k = Math.max(1, Math.min((W > 700 ? 62 : W > 300 ? 38 : 26) / low, W * (W > 700 ? .2 : .3) / top)), lab = el.querySelector('.dylab'), btn = el.querySelector(':scope > .sharebtn'), small = el.classList.contains('small');   // a small one has its fish under the words
  tankToScale(box, {...M.tank, l: M.tank.l / k}, M.gs.map(g => ({sp: g.sp, Lcm: g.at(0), n: g.n, sex: g.sex})), null, {name: small ? [10, 2] : [lab.offsetLeft + lab.offsetWidth + 10, lab.offsetTop + lab.offsetHeight + 2, ...(btn ? [btn.offsetLeft - 8, btn.offsetTop + btn.offsetHeight + 4] : [])], head: false}, null);
  if (el.classList.contains('on')) tmCrack(box, M, 0, null);
}
const dayLit = () => document.querySelector('#dayView .dytank.on');
const dayMotion = () => typeof document.startViewTransition === 'function' && !calmMQ.matches && !tour && document.visibilityState === 'visible';
function dayLight(id, then) {   // turns on the lamp of another tank. The tanks slide to their new places where the browser can do that
  const put = () => { if (homeSel !== id) { homeSel = id; if (!id.startsWith('f:') && TDB.sel !== id) { TDB.sel = id; saveT(); } const here = $('dayView').contains(document.activeElement); renderDay(); const e = dayLit(); if (e && here) e.focus({preventScroll: true}); } if (then) then(); };
  if (homeSel === id || curTab !== 'day' || !homeList.some(x => x.T.id === id)) { put(); return; }
  feedStop(); if (!dayMotion()) { put(); return; }
  document.documentElement.classList.add('dymove'); const v = document.startViewTransition(put), end = () => document.documentElement.classList.remove('dymove'); v.finished.then(end, end); v.ready.catch(() => {});
}
function dayStep(d) { const i = homeIndex() + d; if (homeList[i]) dayLight(homeList[i].T.id); }
function daySwipe(el) {   // on a phone: a swipe over the big tank goes to the next one
  let x0 = null, y0 = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, {passive: true});
  el.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy)) dayStep(dx < 0 ? 1 : -1); }, {passive: true});
}

// ----- The boxes -----
const dayMates = ({T, M}) => M.gs.map(g => ({g, f: fishOf(g, T), name: esc(g.name), pic: iconOf(g.sp, g.at(0), g.sex)}));
function dayFishRow(x) {   // computers, above the tanks: who lives in the tank with the lamp on: how far they have grown, and when they eat
  const list = dayMates(x);
  const row = ({g, f, name, pic}) => {
    const now = g.at(0), d = f && feeding(f), eats = !d ? '' : d.next === 'Not set' ? `<button type="button" class="linkbtn" onclick="openFish('${f.id}'); setFishTab('care')">Set feeding days</button>` : `<small class="e">${d.next === 'Done' ? 'Fed today' : d.next === 'Today' ? 'Eats today' : d.next === 'Tomorrow' ? 'Eats tomorrow' : `Eats ${d.next.toLowerCase()}`}</small>`;
    return `<div class="dyfi"><span class="hsq">${smallFish(pic, 72)}</span><div class="tx"><button type="button" class="nm"${f ? ` onclick="openFish('${f.id}')"` : ''}>${name}${g.n > 1 ? ` &times;${g.n}` : ''}</button><small>${fl(now)} of ${fl(Math.max(now, g.cur.Linf))}${wideWord(g.sp)}</small><u aria-hidden="true"><i style="width:${Math.round(Math.min(1, now / g.cur.Linf) * 100)}%"></i></u>${eats}</div></div>`; };
  const add = `<button type="button" class="dyfadd" onclick="homeAddAsk('${x.T.id}', this)" aria-label="Add a fish to ${dayName(x.T)}"><i aria-hidden="true">+</i>${list.length ? 'Add' : 'Add a fish'}</button>`;
  return list.length ? `<div class="dyfl" role="group" aria-label="Fish in ${dayName(x.T)}">${list.map(row).join('')}${add}</div>` : `<div class="dyfl none"><p>Nobody lives in ${dayName(x.T)} yet.</p>${add}</div>`;
}
// Water changes: the three weeks around today. The past shows what you logged, the rest when the next ones are due.
// The row of fish fades out where there are more of them.
function rowMore(row) { const end = row.scrollWidth - row.clientWidth; row.classList.toggle('fr', row.scrollLeft < end - 2); row.classList.toggle('fl', row.scrollLeft > 2); }
function dayMore() { const row = $('dayWho') && $('dayWho').firstElementChild; if (row) rowMore(row); }
addEventListener('resize', () => { dayMore(); const row = $('fishView').querySelector('.fshb'); if (row) rowMore(row); });
// On a computer that row goes sideways: with the mouse wheel, or by dragging it. So does the row of fish on My fish.
for (const [id, rows] of [['dayView', '.dyfl'], ['fishView', '.fshb']]) {
  const v = $(id); let drag = null, held = false;
  v.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('#dayWho > *, .fshb')) rowMore(e.target); }, true);
  v.addEventListener('wheel', e => {
    const row = e.target.closest(rows); if (!row || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const was = row.scrollLeft, end = row.scrollWidth - row.clientWidth; if (e.deltaY > 0 ? was >= end - 1 : was < 1) return;   // at its end the page scrolls on
    e.preventDefault(); row.scrollLeft = was + e.deltaY * (e.deltaMode ? 34 : 1);
  }, {passive: false});
  v.addEventListener('pointerdown', e => { held = false; const row = e.target.closest(rows); drag = row && e.pointerType === 'mouse' && !e.button && row.scrollWidth > row.clientWidth + 1 ? {row, x: e.clientX, left: row.scrollLeft} : null; });
  addEventListener('pointermove', e => {
    if (!drag) return; if (!(e.buttons & 1)) { drag.row.classList.remove('held'); drag = null; return; } const dx = e.clientX - drag.x; if (!held && Math.abs(dx) < 6) return;
    if (!held) { held = true; drag.row.classList.add('held'); } drag.row.scrollLeft = drag.left - dx;
  });
  addEventListener('pointerup', () => { if (drag) drag.row.classList.remove('held'); drag = null; if (held) setTimeout(() => { held = false; }); });
  v.addEventListener('click', e => { if (held) { e.preventDefault(); e.stopPropagation(); held = false; } }, true);   // letting go is not a click
  v.addEventListener('dragstart', e => { if (e.target.closest(rows)) e.preventDefault(); });
}
const dayWet = () => homeList.filter(x => !x.T.loose).map(x => ({x, w: waterState(x.T)})).filter(q => q.w.last);
const dayNames = n => (n.length > 2 ? [n[0], `+${n.length - 1} more`] : n.length > 1 || n[0].length < 8 ? n : [n[0].split(' ')[0], n[0].split(' ').slice(1).join(' ')]).filter(Boolean).map(w => `<s>${w}</s>`).join('');   // the tanks on one day, in two short lines
function dayWaterBox() {
  const today = isoDate(todayISO()), from = addDays(today, -7 - today.getDay()), wet = dayWet(), one = homeList.length === 1;
  const on = n => { const d = addDays(from, n), k = Math.round((d - today) / DAY); return wet.filter(({w}) => k < 0 ? w.log.some(l => l.date === localISO(d)) : k === 0 ? w.since === 0 || w.left <= 0 : w.left <= 0 ? k % w.every === 0 : k >= w.left && (k - w.left) % w.every === 0); };
  const cells = Array.from({length: 21}, (_, n) => {
    const d = addDays(from, n), k = Math.round((d - today) / DAY), who = on(n), names = who.map(q => dayName(q.x.T)), say = `${dateTxt(d, {weekday: 'long', month: 'long', day: 'numeric'})}: ${k < 0 || k === 0 && who.every(q => q.w.since === 0) ? 'water changed' : 'water change'}, ${names.join(', ')}`;
    return `<div class="dyd${k ? k < 0 ? ' past' : '' : ' now'}${who.length ? ' hit' : ''}"><b>${n === 0 || d.getDate() === 1 ? dateTxt(d, {month: 'short'}) + ' ' : ''}${d.getDate()}</b>${who.length ? `<button type="button" onclick="dayFold('${who[0].x.T.id}')" title="${say}" aria-label="${say}">${icon('clean')}${one ? '' : dayNames(names)}</button>` : ''}</div>`; }).join('');
  return `<section class="dybox dywat"><h2><span>Water changes</span>${wet.length ? '' : `<button type="button" onclick="dayLog('water')">Log one</button>`}</h2><div class="dyw" aria-hidden="true">${[...'SMTWTFS'].map(q => `<i>${q}</i>`).join('')}</div><div class="dyg">${cells}</div>${wet.length ? '' : '<p class="hint">Log your first water change, and the next ones show up here.</p>'}</section>`;
}
const dayLog = job => { plusMenu(); plusAsk(job); };
// Bigger tanks: the twelve months from now, with the tank that is outgrown in each.
function dayUpBox() {
  const now = new Date(), list = homeList.filter(x => x.M.gs.length).map(x => ({x, m: dayLasts(x)})), at = q => { const d = q.m <= 0 ? now : homeUntil(q.m); return (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth(); };
  const cells = Array.from({length: 12}, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1), who = list.filter(q => q.m !== null && at(q) === i), names = who.map(q => dayName(q.x.T)), tag = who.length ? 'button' : 'div', say = `${dateTxt(d, {month: 'long', year: 'numeric'})}: bigger tank for ${names.join(', ')}`;
    return `<${tag} class="dym${i ? '' : ' now'}${who.length ? ' hit' : ''}${who.some(q => q.m <= 0) ? ' late' : ''}"${who.length ? ` type="button" onclick="dayPlan('${who[0].x.T.id}')" title="${say}" aria-label="${say}"` : ''}><b>${dateTxt(d, {month: 'short'})}${i === 0 || d.getMonth() === 0 ? `<small>${d.getFullYear()}</small>` : ''}</b>${who.length ? `${icon('tank')}<span>${dayNames(names)}</span>` : i ? '' : '<em>Now</em>'}</${tag}>`; }).join('');
  const later = list.filter(q => q.m !== null && at(q) > 11).sort((a, b) => a.m - b.m), life = list.filter(q => q.m === null), one = homeList.length === 1;
  const foot = [...later.slice(0, 2).map(q => `${one ? 'Not this year: around' : dayName(q.x.T) + ':'} ${dayMonth(q.m)}`), later.length > 2 ? `${later.length - 2} more later` : '', list.length && life.length === list.length ? one ? 'This tank is big enough for life.' : 'All your tanks are big enough for life.' : life.length && life.length < 3 ? `${life.map(q => dayName(q.x.T)).join(' and ')}: big enough for life` : ''].filter(Boolean);
  return `<section class="dybox dyup"><h2><span>Bigger tanks</span><button type="button" onclick="showTab('tanks'); window.scrollTo(0, 0)">Open My tanks</button></h2><div class="dyy">${cells}</div>${foot.length ? `<p class="hint">${foot.join(' &middot; ')}</p>` : ''}</section>`;
}
function dayTiles() {   // on a phone: the two calendars as two small boxes
  const wet = dayWet().sort((a, b) => a.w.left - b.w.left)[0], up = homeList.filter(x => x.M.gs.length).map(x => ({x, m: dayLasts(x)})), next = up.filter(q => q.m !== null).sort((a, b) => a.m - b.m)[0], one = homeList.length === 1;
  const tile = (title, pic, big, sub, go) => `<button type="button" class="dybox" onclick="${go}"><h2>${title}</h2><span class="dynx">${dayPic(pic, 40)}<span><b>${big}</b><small>${sub}</small></span></span></button>`;
  const day = w => homeDay({t: w.due, word: w.left <= 0 ? 'Now' : ''}), T = homeList[homeIndex()].T;
  return `<div class="dytiles">${next ? tile('Bigger tank', 'tank', next.m <= 0 ? 'Now' : dayMonth(next.m), one ? next.m <= 0 ? 'too small already' : `in about ${countdown(next.m)}` : dayName(next.x.T), `dayPlan('${next.x.T.id}')`) : tile('Bigger tank', 'tank', up.length ? 'Not needed' : 'No fish yet', up.length ? 'big enough for life' : 'add one first', "showTab('tanks'); window.scrollTo(0, 0)")}${
    wet ? tile('Next water', 'water', day(wet.w), one ? `every ${daysTxt(wet.w.every)}` : dayName(wet.x.T), `dayFold('${wet.x.T.id}')`) : tile('Next water', 'water', 'Not logged', 'log the first one', T.loose ? "dayLog('water')" : `dayFold('${T.id}')`)}</div>`;
}

// ----- The page -----
function renderDay() {
  const v = $('dayView'); if (!v || v.classList.contains('hidden')) return;
  settle(v); feedStop(); const y = window.scrollY, row = v.querySelector('.dyrow'), left = row ? row.scrollLeft : 0, stack = v.querySelector('.dystack'), down = stack ? stack.scrollTop : 0;
  homeFill(); homeStay = true; const i = homeIndex(), x = homeList[i], pc = sideMQ.matches, sample = isSample(homeList[0].T), n = homeList.length, rest = homeList.map((q, k) => [q, k]).filter(([q]) => q !== x);
  const note = sample ? `<p class="samplenote">These are sample tanks so you can look around.</p>` : '', moved = sample ? `<div class="dymoved"><p class="samplenote moved">Used this app on another phone or at its old address? Tap Export data there, then Import data here.</p><div class="row fishfoot">${dataButtons()}</div></div>` : '';
  const plus = `<button type="button" class="dynew dyplus" onclick="dayAddTank()"><i aria-hidden="true">+</i><span>Add a tank</span></button>`;
  const tanks = !pc ? `${dayTank(x, i)}${rest.length ? `<div class="dyrow${rest.length === 1 ? ' two' : ''}" role="group" aria-label="Your other tanks">${rest.map(([q, k]) => dayTank(q, k, true)).join('')}${plus}</div>` : `<div class="dyone">${plus}</div>`}`
    : n === 1 ? `<div class="dypair one">${dayTank(x, i)}</div>` : n === 2 ? `<div class="dypair l${i + 1}">${homeList.map((q, k) => dayTank(q, k)).join('')}</div>` : `<div class="dypair l1">${dayTank(x, i)}<div class="dystack${n > 3 ? ' far' : ''}" role="group" aria-label="Your other tanks">${rest.map(([q, k]) => dayTank(q, k, true)).join('')}</div></div>`;
  v.innerHTML = `<div class="dypage${pc ? ' pc' : ''}"><h1 class="vh">Home</h1>${pc ? note : ''}<div id="dayWho"></div><div class="dytanks">${tanks}</div>${pc ? '' : note + '<div id="dayJobs" aria-live="polite"></div>'}<div id="dayBoxes"></div>${moved}</div>`;
  dayRest(); lkPaint(v); v.querySelectorAll('.dytank').forEach(el => dayFish(el, homeList.find(q => q.T.id === el.dataset.id)));
  if (!pc && n > 1) daySwipe(dayLit());
  const r2 = v.querySelector('.dyrow'), s2 = v.querySelector('.dystack'); if (r2) r2.scrollLeft = left; if (s2) s2.scrollTop = down;
  if (window.scrollY !== y) window.scrollTo(0, y);
}
function dayRest() {   // everything around the tanks; they stay as they are, so the fish can go on eating
  const x = homeList[homeIndex()], pc = sideMQ.matches, wide = pc || homeWide.matches, jobs = dayRows(dayTicked(dayJobs())), v = $('dayView'), who = $('dayWho'), old = who.firstElementChild, left = old ? old.scrollLeft : 0, seen = pc && $('dayJobs') ? $('dayJobs').lastElementChild.scrollTop : 0;
  v.querySelectorAll('.dytank.small').forEach(el => { const n = toDoN(homeList.find(q => q.T.id === el.dataset.id)), c = el.querySelector('.cnt'); if (c) c.remove(); if (n) el.insertAdjacentHTML('beforeend', toDoDot(n)); });
  const todo = `<h2>To do${homeList.length > 1 ? ', all tanks' : ''}</h2><div class="dyjl">${homeLine(jobs.map(a => ({...a, id: ''})))}${jobs.some(a => !a.done) ? '' : `<p class="hnone">${dayDone()}</p>`}</div>`;
  if (!pc) { $('dayJobs').className = 'dybox dylist'; $('dayJobs').innerHTML = todo; }
  who.className = pc ? 'dybox' : ''; who.innerHTML = pc ? dayFishRow(x) : `<div class="dyff">${dayMates(x).map(({g, f, name, pic}) => `<button type="button"${f ? ` onclick="openFish('${f.id}')"` : ''}><span class="hsq">${smallFish(pic, 62)}</span><b>${name}${g.n > 1 ? ` &times;${g.n}` : ''}</b></button>`).join('')}<button type="button" class="ad" onclick="homeAddAsk('${x.T.id}', this)" aria-label="Add a fish to ${dayName(x.T)}"><span class="hsq" aria-hidden="true">+</span><b>Add</b></button></div>`; who.firstElementChild.scrollLeft = left; dayMore();
  $('dayBoxes').className = wide ? 'dy3' : ''; $('dayBoxes').innerHTML = pc ? `<section id="dayJobs" class="dybox dylist" aria-live="polite">${todo}</section>` + dayUpBox() + dayWaterBox() : wide ? dayUpBox() + dayWaterBox() : dayTiles();
  if (pc) $('dayJobs').lastElementChild.scrollTop = seen;
  paintChipFish(v); navSoon();
}
// Adding a tank from here brings you back here, with its lamp on.
let dayBack = false;
const dayAddTank = () => plusAsk('tank');
function dayReturn() { dayBack = false; history.replaceState({tab: 'day'}, ''); showTab('day', true); window.scrollTo(0, 0); }
function leaveDay() { feedStop(); homeStay = false; dayDid = []; dayOpen = null; }
function goHomePage() { document.querySelector('#tabs [data-t="day"]').click(); window.scrollTo(0, 0); }   // the logo and the app's name
