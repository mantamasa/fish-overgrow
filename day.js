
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
// Everything for today, and then what comes next, so that the row on a computer is full.
function dayJobs(wide) {
  const all = homeList.flatMap(x => homeAgenda(x).map(a => ({...a, x}))).filter((a, i, l) => !a.anyTank || l.findIndex(b => b.go === a.go && b.title === a.title) === i)
    .filter(a => a.pic !== 'tank' || a.big).sort((a, b) => a.t - b.t || !!b.word - !!a.word || a.p - b.p);   // a bigger tank for later has its own box
  const today = isoDate(todayISO()), now = all.filter(a => a.word || a.day), days = a => (a.t - today) / DAY, later = all.filter(a => !now.includes(a) && days(a) < (a.pic === 'fry' ? 31 : 8));
  return [...now, ...later.slice(0, wide ? (4 - now.length % 4) % 4 || (now.length ? 0 : 4) : Math.max(1, 4 - now.length))].map(a => {
    const id = a.x.T.id, one = homeList.length === 1, sub = one || a.pic === 'fry' ? a.sub : dayName(a.x.T);
    return {...a, sub, go: a.pic === 'feed' ? `dayFed('${id}')` : a.pic === 'water' ? `dayWater('${id}')` : a.pic === 'tank' ? `dayPlan('${id}')` : a.go};
  });
}
function dayFed(id) { dayLight(id, playFeed); }   // the lamp goes on there, and they eat
function dayWater(id) { dayLight(id, () => playClean(true)); }
function dayPlan(id) { if (id.startsWith('f:')) { openFish(id.slice(2)); setFishTab('tank'); showTanks(); } else openPlan(id); }
function dayFold(id) {   // the water changes of a tank, on My tanks
  if (id.startsWith('f:')) { navTank(id); return; }
  openTank(id); tankFold('water'); const e = $('fold_water'); if (e) window.scrollTo({top: e.getBoundingClientRect().top + scrollY - 90, behavior: calmMQ.matches ? 'auto' : 'smooth'});
}
const dayCard = a => `<div class="dyjob${a.big ? ' big' : a.word ? ' hot' : ''}" data-j="${a.pic}">${a.big ? WARN_PIC : dayPic(a.pic, 32)}<span class="tx"><b>${a.title}</b><small>${homeDay(a)}, ${a.pic === 'fry' || homeList.length > 1 ? a.sub : a.sub.charAt(0).toLowerCase() + a.sub.slice(1)}</small></span>${a.act ? `<button type="button" class="do" onclick="${a.go}" aria-label="${a.act}: ${a.title}">${a.act}</button>` : ''}</div>`;
const dayDone = () => homeList.some(x => x.M.gs.length) ? 'All done for now. Enjoy your fish!' : 'Nothing to do yet. Add a fish to get started.';

// ----- The tanks -----
const daySay = x => { const l = dayLasts(x), v = volTxt(x.M.tank.gal); return !x.M.gs.length ? `${v}, empty` : l === null ? `${v}, fits for life` : l <= 0 ? `${v}, too small` : `${v}, fits until ${dayMonth(l)}`; };
function dayTank(x, k, small) {   // small: a low tank, with only its size under the name
  const {T, M} = x, on = T.id === homeSel, n = toDoN(x), name = dayName(T), say = daySay(x);
  return `<section class="dytank ${on ? 'on' : 'off'}${small ? ' small' : ''}" data-id="${T.id}" style="view-transition-name:dyt${k}"${on ? ' tabindex="-1"' : ''} role="group" aria-label="${name}, ${on ? 'the lamp is on' : 'the lamp is off'}">
    <div class="dyin">${lkArt('look', `data-z="${small ? .62 : 1}"${on ? '' : ' data-off="1"'}`)}<div class="dyfs"><div class="tmover" aria-hidden="true"></div></div>${murkLayer(T)}</div><i class="dylamp" aria-hidden="true"></i>
    <div class="dylab"><b>${name}${isSample(T) && !small ? SAMPLE_TAG : ''}</b><small>${small ? volTxt(M.tank.gal) : say}</small></div>${on ? shareBtn('tank', 'Share this tank', T.id) + tankExtras(T) + playHTML(T, homeCount(M)) : `<button type="button" class="dyon" onclick="lampOn('${T.id}')" aria-label="Turn on the lamp of ${name}${n ? `, ${toDoSay(n)}` : ''}"><i>${DAY_BULB}</i></button>${small ? toDoDot(n) : ''}`}</section>`;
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
const dayMates = ({T, M}) => M.gs.map(g => ({g, f: fishOf(g, T), name: esc(g.linked ? g.linked.name : g.sp.name), pic: iconOf(g.sp, g.at(0), g.sex)}));
function dayFishBox(x) {   // who lives in the tank with the lamp on: how far they have grown, and when they eat
  const list = dayMates(x), many = list.length > 3;
  const row = ({g, f, name, pic}) => {
    const now = g.at(0), d = f && feeding(f), eats = !d ? '' : d.next === 'Not set' ? `<button type="button" class="linkbtn" onclick="openFish('${f.id}'); setFishTab('care')">Set feeding days</button>` : `<small class="e">${d.next === 'Done' ? 'Fed today' : d.next === 'Today' ? 'Eats today' : d.next === 'Tomorrow' ? 'Eats tomorrow' : `Eats ${d.next.toLowerCase()}`}</small>`;
    return `<div class="dyfi"><span class="hsq">${smallFish(pic, many ? 44 : 56)}</span><div class="tx"><button type="button" class="nm"${f ? ` onclick="openFish('${f.id}')"` : ''}>${name}${g.n > 1 ? ` &times;${g.n}` : ''}</button><small>${fl(now)} of ${fl(Math.max(now, g.cur.Linf))}${wideWord(g.sp)}</small><u aria-hidden="true"><i style="width:${Math.round(Math.min(1, now / g.cur.Linf) * 100)}%"></i></u>${eats}</div></div>`; };
  return `<section class="dybox dyfish${many ? ' many' : ''}"><h2><span>Fish in ${dayName(x.T)}</span>${list.length ? `<button type="button" onclick="dayAll()">See all</button>` : ''}</h2>${list.length ? `<div class="dyl">${list.map(row).join('')}</div>` : `<div class="dynone"><p>Nobody lives here yet.</p><button type="button" class="btn primary" onclick="homeAddAsk('${x.T.id}', this)">Add a fish</button></div>`}</section>`;
}
const dayAll = () => { const f = dayMates(homeList[homeIndex()]).find(m => m.f); if (f) openFish(f.f.id); else showTab('fish'); };
// Water changes: the three weeks around today. The past shows what you logged, the rest when the next ones are due.
const dayWet = () => homeList.filter(x => !x.T.loose).map(x => ({x, w: waterState(x.T)})).filter(q => q.w.last);
const dayNames = n => (n.length > 2 ? [n[0], `+${n.length - 1} more`] : n.length > 1 || n[0].length < 8 ? n : [n[0].split(' ')[0], n[0].split(' ').slice(1).join(' ')]).filter(Boolean).map(w => `<s>${w}</s>`).join('');   // the tanks on one day, in two short lines
function dayWaterBox() {
  const today = isoDate(todayISO()), from = addDays(today, -7 - today.getDay()), wet = dayWet(), one = homeList.length === 1;
  const on = n => { const d = addDays(from, n), k = Math.round((d - today) / DAY); return wet.filter(({w}) => k < 0 ? w.log.some(l => l.date === localISO(d)) : k === 0 ? w.since === 0 || w.left <= 0 : w.left <= 0 ? k % w.every === 0 : k >= w.left && (k - w.left) % w.every === 0); };
  const cells = Array.from({length: 21}, (_, n) => {
    const d = addDays(from, n), k = Math.round((d - today) / DAY), who = on(n), names = who.map(q => dayName(q.x.T)), say = `${dateTxt(d, {weekday: 'long', month: 'long', day: 'numeric'})}: ${k < 0 || k === 0 && who.every(q => q.w.since === 0) ? 'water changed' : 'water change'}, ${names.join(', ')}`;
    return `<div class="dyd${k ? k < 0 ? ' past' : '' : ' now'}"><b>${n === 0 || d.getDate() === 1 ? dateTxt(d, {month: 'short'}) + ' ' : ''}${d.getDate()}</b>${who.length ? `<button type="button" onclick="dayFold('${who[0].x.T.id}')" title="${say}" aria-label="${say}">${dayPic('water', one ? 26 : 21)}${one ? '' : `${dayNames(names)}`}</button>` : ''}</div>`; }).join('');
  return `<section class="dybox dywat"><h2><span>Water changes</span>${wet.length ? '' : `<button type="button" onclick="dayLog('water')">Log one</button>`}</h2><div class="dyw" aria-hidden="true">${[...'SMTWTFS'].map(q => `<i>${q}</i>`).join('')}</div><div class="dyg">${cells}</div>${wet.length ? '' : '<p class="hint">Log your first water change, and the next ones show up here.</p>'}</section>`;
}
const dayLog = job => { plusMenu(); plusAsk(job); };
// Bigger tanks: the twelve months from now, with the tank that is outgrown in each.
function dayUpBox() {
  const now = new Date(), list = homeList.filter(x => x.M.gs.length).map(x => ({x, m: dayLasts(x)})), at = q => { const d = q.m <= 0 ? now : homeUntil(q.m); return (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth(); };
  const cells = Array.from({length: 12}, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1), who = list.filter(q => q.m !== null && at(q) === i), names = who.map(q => dayName(q.x.T)), tag = who.length ? 'button' : 'div', say = `${dateTxt(d, {month: 'long', year: 'numeric'})}: bigger tank for ${names.join(', ')}`;
    return `<${tag} class="dym${i ? '' : ' now'}${who.length ? ' hit' : ''}${who.some(q => q.m <= 0) ? ' late' : ''}"${who.length ? ` type="button" onclick="dayPlan('${who[0].x.T.id}')" title="${say}" aria-label="${say}"` : ''}><b>${dateTxt(d, {month: 'short'})}${i === 0 || d.getMonth() === 0 ? `<small>${d.getFullYear()}</small>` : ''}</b>${who.length ? `${dayPic('tank', 26)}${dayNames(names)}` : i ? '' : '<em>Now</em>'}</${tag}>`; }).join('');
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
  const head = `<header class="dyhead"><div><h1>Home</h1><p>${dateTxt(new Date(), {weekday: 'long', month: 'long', day: 'numeric'})}</p></div>${pc ? '<div class="htabrow"><div class="htabs" id="dayTabs" role="group" aria-label="Choose a tank"></div><button type="button" class="tadd dyplus" onclick="dayAddTank()" aria-label="Add a tank">+</button></div>' : ''}</header>`;
  const note = sample ? `<p class="samplenote">These are sample tanks so you can look around.</p>` : '', moved = sample ? `<div class="dymoved"><p class="samplenote moved">Used this app on another phone or at its old address? Tap Export data there, then Import data here.</p><div class="row fishfoot">${dataButtons()}</div></div>` : '';
  const plus = `<button type="button" class="dynew dyplus" onclick="dayAddTank()"><i aria-hidden="true">+</i><span>Add a tank</span></button>`;
  const tanks = !pc ? `${dayTank(x, i)}${rest.length ? `<div class="dyrow${rest.length === 1 ? ' two' : ''}" role="group" aria-label="Your other tanks">${rest.map(([q, k]) => dayTank(q, k, true)).join('')}${plus}</div>` : `<div class="dyone">${plus}</div>`}`
    : n === 1 ? `<div class="dypair one">${dayTank(x, i)}</div>` : n === 2 ? `<div class="dypair l${i + 1}">${homeList.map((q, k) => dayTank(q, k)).join('')}</div>` : `<div class="dypair l1">${dayTank(x, i)}<div class="dystack${n > 3 ? ' far' : ''}" role="group" aria-label="Your other tanks">${rest.map(([q, k]) => dayTank(q, k, true)).join('')}</div></div>`;
  v.innerHTML = `<div class="dypage${pc ? ' pc' : ''}">${head}${note}${pc ? '<div id="dayJobs" aria-live="polite"></div>' : '<div id="dayWho"></div>'}<div class="dytanks">${tanks}</div>${pc ? '' : '<div id="dayJobs" aria-live="polite"></div>'}<div id="dayBoxes"></div>${moved}</div>`;
  dayRest(); lkPaint(v); v.querySelectorAll('.dytank').forEach(el => dayFish(el, homeList.find(q => q.T.id === el.dataset.id)));
  if (!pc && n > 1) daySwipe(dayLit());
  const r2 = v.querySelector('.dyrow'), s2 = v.querySelector('.dystack'); if (r2) r2.scrollLeft = left; if (s2) s2.scrollTop = down;
  if (window.scrollY !== y) window.scrollTo(0, y);
}
function dayRest() {   // everything around the tanks; they stay as they are, so the fish can go on eating
  const x = homeList[homeIndex()], pc = sideMQ.matches, wide = pc || homeWide.matches, jobs = dayJobs(pc), box = $('dayTabs'), v = $('dayView'), who = $('dayWho'), left = who && who.firstElementChild ? who.firstElementChild.scrollLeft : 0;
  if (box) { const at = [...box.children].indexOf(document.activeElement); box.innerHTML = homeList.map((q, k) => { const n = toDoN(q), on = q === x; return `<button type="button" class="${on ? 'on' : ''}" aria-pressed="${on}" onclick="dayLight('${q.T.id}')"><span>${dayName(q.T)}</span>${n ? `<b class="vh">, ${toDoSay(n)}</b>` : ''}${toDoDot(n)}</button>`; }).join(''); if (at >= 0 && box.children[at]) box.children[at].focus({preventScroll: true}); }
  v.querySelectorAll('.dytank.small').forEach(el => { const n = toDoN(homeList.find(q => q.T.id === el.dataset.id)), c = el.querySelector('.cnt'); if (c) c.remove(); if (n) el.insertAdjacentHTML('beforeend', toDoDot(n)); });
  $('dayJobs').className = 'dybox' + (pc ? ' dyjobs' : ' dylist'); $('dayJobs').innerHTML = pc ? jobs.length ? `<div style="--n:${Math.min(4, jobs.length)}">${jobs.map(dayCard).join('')}</div>` : `<p class="dyfree">${dayDone()}</p>` : `<h2>To do${homeList.length > 1 ? ', all tanks' : ''}</h2>${homeLine(jobs.map(a => ({...a, id: ''}))) || `<p class="hnone">${dayDone()}</p>`}`;
  if (who) { who.className = 'dybox'; who.innerHTML = `<div class="dyff">${dayMates(x).map(({g, f, name, pic}) => `<button type="button"${f ? ` onclick="openFish('${f.id}')"` : ''}><span class="hsq">${smallFish(pic, 48)}</span><b>${name}${g.n > 1 ? ` &times;${g.n}` : ''}</b></button>`).join('')}<button type="button" class="ad" onclick="homeAddAsk('${x.T.id}', this)" aria-label="Add a fish to ${dayName(x.T)}"><span class="hsq" aria-hidden="true">+</span><b>Add</b></button></div>`; who.firstElementChild.scrollLeft = left; }
  $('dayBoxes').className = wide ? 'dy3' : ''; $('dayBoxes').innerHTML = pc ? dayFishBox(x) + dayUpBox() + dayWaterBox() : wide ? dayUpBox() + dayWaterBox() : dayTiles();
  paintChipFish(v); navSoon();
}
// Adding a tank from here brings you back here, with its lamp on.
let dayBack = false;
const dayAddTank = () => plusAsk('tank');
function dayReturn() { dayBack = false; history.replaceState({tab: 'day'}, ''); showTab('day', true); window.scrollTo(0, 0); }
function leaveDay() { feedStop(); homeStay = false; }
function goHomePage() { document.querySelector('#tabs [data-t="day"]').click(); window.scrollTo(0, 0); }   // the logo and the app's name
