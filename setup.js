// ----- The setup guide: shown once to somebody new. It asks what they came for and helps them set that up, one question at a time. The tour is in Settings -----
// Nothing is saved until the last question is answered, so going back never leaves anything behind.
const SU_STEPS = {tank: ['size', 'name', 'who'], get: ['which', 'have'], breed: ['spec', 'kind', 'mum']};   // for the dots: the questions of each path
let su = null;   // while it is open: {el, step, hist, path, tank: {tank, custom}, name, fish: [{sp, cm, n, name}], edit: the fish being typed in, at: its place in the list, breed: {sp, kind, name, preg: is she pregnant now, belly: 2 to 5, birth, mated, age, ageu, n}}

function setupFirst() {   // only for somebody who has nothing saved yet and has not seen it, or the tour it replaced
  let seen = true; try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}   // a browser that saves nothing would show it every time, so there it stays away
  if (seen) return;
  if (ownFish().length || ownTanks().length || BDB.females.some(f => !isSample(f))) suSeen(); else if (!infoOpen) setupOpen();
}
const suSeen = () => { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} };
const suStay = () => {};   // closed again without going anywhere
function setupOpen(again) {   // again: opened from Settings, so it can be closed and Back leaves it
  if (su) return; const el = document.createElement('div'); el.id = 'setup';
  el.innerHTML = `<form class="su-dlg" role="dialog" aria-modal="true" aria-labelledby="suH" novalidate><div class="su-top"><div class="su-hello">${tourTank()}</div>
    <section class="dytank on su-tank" aria-hidden="true"><div class="dyin">${lkArt('look')}<div class="dyfs" data-u="su"><div class="tmover"></div><div class="su-bf"></div></div></div><i class="dylamp"></i><div class="dylab"><b></b><small></small></div></section>
    <div class="su-units" id="suUnits"></div></div><div class="su-body" id="suBody"></div><div class="su-go" id="suGo"></div></form>`;
  document.body.appendChild(el); su = {el, step: 'hi', hist: [], path: '', tank: null, name: '', fish: [], edit: null, at: -1, breed: null, again: !!again}; if (again) popOpened(suPrev);
  const form = el.firstElementChild; form.addEventListener('submit', e => { e.preventDefault(); const b = $('suNext'); if (b && !b.disabled) suNext(); });
  form.addEventListener('click', e => { const b = e.target.closest('[data-su]'); if (b) suDo(b.dataset.su, b.dataset.v, b); }); form.addEventListener('input', suTyped);
  el.addEventListener('keydown', suKey); if (window.visualViewport) visualViewport.addEventListener('resize', suFit);
  su.see = new ResizeObserver(() => { if (su) suTank(); }); su.see.observe(el.querySelector('.su-top')); suFit(); suDraw();
}
function suFit() {   // on a phone: keep all of it above the keyboard, so Next stays in sight while you type
  const vv = window.visualViewport; if (!su || !vv) return; const up = phoneMQ.matches && document.documentElement.clientHeight - vv.height > 120 && vv.scale <= (document.documentElement.classList.contains('small') ? .82 : 1.01);
  su.el.style.bottom = up ? 'auto' : ''; su.el.style.height = up ? vv.height + 'px' : ''; su.el.classList.toggle('typing', up);
  const a = document.activeElement; if (up && $('suBody').contains(a)) a.scrollIntoView({block: 'center'});
}
function suKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); if (su.hist.length) suBack(); else if (su.again) suEnd(suStay); }
  else if (e.key === 'Tab') {   // keep keyboard focus inside
    const f = [...su.el.querySelectorAll('button, input:not([type=hidden])')].filter(x => tourVis(x) && !x.disabled), i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  }
}
// ----- From one question to the next. Each is a step in the browser's history, so the phone's Back button goes to the one before -----
function suTo(step) { if (skipPop) { setTimeout(suTo, 30, step); return; } if (!su) return; su.hist.push(su.step); popOpened(suPrev); su.step = step; suDraw(); }
function suPrev() { if (!su) return; if (!su.hist.length) { if (su.again) suEnd(suStay); return; } if (su.step === 'done') { suEnd(); return; } su.step = su.hist.pop(); su.edit = null; suDraw(); }
function suBack() { if (skipPop) { setTimeout(suBack, 30); return; } if (!su || !su.hist.length) return; suPrev(); popDone(); }
function suEnd(then) {
  if (skipPop) { setTimeout(suEnd, 30, then); return; } if (!su) return; then = then || su.then;
  const n = popClose === suPrev ? popUnder.length + 1 : popUnder.length; popClose = null; popUnder.length = 0;   // all its steps out of the history in one go
  su.see.disconnect(); if (window.visualViewport) visualViewport.removeEventListener('resize', suFit); su.el.remove(); su = null; suSeen(); if (n && history.state && history.state.pop) { skipPop = setTimeout(endSkip, 600); history.go(-n); }
  if (then) then(); else { showTab('day', true); window.scrollTo(0, 0); }
}
// ----- What the buttons do -----
function suDo(what, v, b) {
  if (what === 'path') {
    if (v === 'look') { suEnd(su.again ? suStay : null); return; } if (su.path !== v) { su.tank = su.breed = null; su.fish = []; } su.path = v;
    if (v === 'tank') suTo('size'); else if (v === 'breed') suTo('spec'); else { suTo('which'); suPick(b); }
  } else if (what === 'import') $('importFile').click();
  else if (what === 'back') suBack(); else if (what === 'skip') suEnd(su.again ? suStay : null);
  else if (what === 'size') { su.tank = v === CUSTOM ? {tank: CUSTOM, custom: null} : {tank: v}; suSize(v === CUSTOM); }
  else if (what === 'spec') { if (!su.breed || su.breed.sp.id !== v) su.breed = {sp: lbSpecies(v), name: '', preg: true, belly: 0, birth: '', mated: '', age: 2, ageu: 7, n: null}; b.parentElement.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); $('suNext').disabled = false; suTank(); }
  else if (what === 'kind') { if (su.breed.kind !== v) su.breed.name = ''; su.breed.kind = v; suTo(v); }
  else if (what === 'preg') { su.breed.preg = v === '1'; suDraw(true); const q = $('suBody').querySelector('.su-preg .on'); if (q) q.focus({preventScroll: true}); }
  else if (what === 'belly') { const on = su.breed.belly !== +v; su.breed.belly = on ? +v : 0; b.parentElement.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', on && q === b)); suBaby(); }
  else if (what === 'ageu') { su.breed.ageu = +v; b.parentElement.querySelectorAll('button').forEach(q => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); suBaby(); }
  else if (what === 'none') { su.tank = null; suLook(); }
  else if (what === 'nick') { $('su_name').value = v; su.name = v; suTank(); suNick(); }
  else if (what === 'pick') suPick(b);
  else if (what === 'edit') { su.at = +v; su.edit = {...su.fish[su.at]}; suTo('fish'); }
  else if (what === 'drop') { su.fish.splice(+v, 1); suDraw(); }
  else if (what === 'unit') { document.querySelector(v === 'u' ? `#units [data-u="${unit === 'cm' ? 'in' : 'cm'}"]` : `#vunits [data-v="${vunit === 'L' ? 'gal' : 'L'}"]`).click(); suDraw(true); const q = su.el.querySelector(`[data-su=unit][data-v=${v}]`); if (q) q.focus({preventScroll: true}); }
}
function suNext() {
  if (su.step === 'size') suTo('name'); else if (su.step === 'name') suTo('who');
  else if (su.step === 'fish') { if (su.at < 0) su.fish.push(su.edit); else su.fish[su.at] = su.edit; suBack(); }
  else if (su.step === 'who') suSave(); else if (su.step === 'have') suLook(); else if (su.step === 'done') suEnd();
  else if (su.step === 'spec') suTo('kind'); else if (su.step === 'mum' || su.step === 'fry') suSaveBreed();
}
function suPick(from) {   // the same pictures as everywhere else
  const box = $('suCombo'), h = document.createElement('input'), q = document.createElement('input'); if (!box) { setTimeout(suPick, 30, from); return; } h.type = q.type = 'hidden'; box.replaceChildren(h, q); h.value = su.path === 'tank' ? '' : (su.fish[0] || {sp: {id: ''}}).sp.id;
  const chose = () => {
    const sp = SP.find(s => s.id === h.value); if (!su || !sp) return;
    if (su.path === 'tank') { su.edit = {sp, cm: sp.sold_size_cm, n: 1, name: ''}; su.at = -1; suTo('fish'); return; }
    su.fish = [{sp, cm: sp.sold_size_cm, n: sp.min_group_size || 1, name: ''}]; if (su.path === 'get') suTo('have'); else suLook();
  };
  h.addEventListener('change', chose); openPicker(h, q, tourVis(from) ? from : su.el.querySelector('[data-su=pick]') || su.el.querySelector('h2'));
  $('pick_grid').addEventListener('click', e => { const b = e.target.closest('.pickcard'); if (b && b.dataset.id === h.value && b.getAttribute('aria-pressed') === 'true') setTimeout(chose); }, {once: true});   // the one that was picked before, once more
}
function suTyped(e) {
  const id = e.target.id, msg = $('suMsg');
  if (id === 'su_name') { su.name = e.target.value; suNick(); }
  else if (/^su_c(l|w|h|vol)$/.test(id)) { const c = readCustom('su'); su.tank = {tank: CUSTOM, custom: c}; $('suNext').disabled = !c; }
  else if (id === 'su_size') {
    const v = parseFloat(e.target.value), ok = okLen(v); $('suNext').disabled = !ok; msg.textContent = ok ? sizeLike(toCm(v), su.edit.sp) : tooLong(v) ? LONG_MSG : 'Type a length. A good guess is fine.'; if (ok) su.edit.cm = toCm(v); }
  else if (id === 'su_count') su.edit.n = fishCount(e.target.value); else if (id === 'su_fname') su.edit.name = e.target.value;
  else if (/^su_b/.test(id)) { const v = e.target.value; if (id === 'su_bname') su.breed.name = v; else if (id === 'su_bn') su.breed.n = v === '' ? null : Math.min(9999, Math.max(1, parseInt(v) || 1)); else if (id === 'su_bage') su.breed.age = parseFloat(v); else su.breed[id === 'su_bbirth' ? 'birth' : 'mated'] = v; suBaby(); return; }
  suTank();
}
function suStep(id, d, lo, hi) { const e = $(id), v = parseInt(e.value); e.value = Math.max(lo, Math.min(hi, isNaN(v) ? lo : v + d)); e.dispatchEvent(new Event('input', {bubbles: true})); }
// ----- Breeding: what is known about her, or about the fry, in the shape that Breeding keeps it -----
const suBreedName = sp => sp.name.replace(/ \(.*/, '').replace("'s livebearer", '');
const suDateOk = d => !d || d >= '2000' && d <= todayISO();
const suBorn = () => localISO(addDays(isoDate(todayISO()), -Math.min(3650, Math.round(su.breed.age * su.breed.ageu))));
const suMum = () => {   // pregnant now: her belly, and since when. Not: the last birth and the mating date
  const {sp, preg, belly, birth, mated} = su.breed, eggs = layers(sp), last = eggs || !preg ? birth : '';
  return {speciesId: sp.id, tankId: '', births: last ? [{id: uid(), date: last, count: null}] : [], obs: !eggs && preg && belly ? [{id: uid(), date: todayISO(), belly, temp: null, behaviour: [], note: ''}] : [], ...(mated && !eggs ? {mated} : {})};
};
const suFry = () => { const {sp, n} = su.breed; return {speciesId: sp.id, tankId: '', fryOnly: true, births: [{id: uid(), date: suBorn(), count: n}], obs: []}; };
const suBelly = k => `<svg viewBox="0 0 60 38" aria-hidden="true"><path class="f" d="M17 16 4 7v18z"/><ellipse class="f" cx="34" cy="16" rx="21" ry="8.5"/><ellipse class="f" cx="${32 - k * .4}" cy="${15 + k * .8}" rx="${8 + k * 1.3}" ry="${5 + k * 2.3}"/><circle class="d" cx="${23 - k * .3}" cy="${17 + k * 1.1}" r="${.8 + k * .75}"/><circle class="d" cx="48" cy="14" r="1.7"/></svg>`;   // her belly and the dark spot, from 2 to 5
function suBreedSay() {   // what the app can tell from it already
  const {sp, kind, preg, belly, birth, mated, age} = su.breed, eggs = layers(sp);
  if (kind === 'mum') {
    if (!preg && !suDateOk(birth) || eggs && !suDateOk(birth) || !eggs && !suDateOk(mated)) return ['Pick a date that is not in the future.', false]; if (eggs || !mated && !(preg ? belly : birth)) return ['', true];
    const p = predictDrop(suMum()); if (mated && !p.fromMating && (preg || !birth)) return ['That is longer ago than a pregnancy lasts. Is the date right?', true]; if (p.why) return ['', true]; const today = isoDate(todayISO()); return [daysBetween(today, p.start) <= 0 ? 'Her babies could come any day now.' : `${p.fromBelly ? 'A rough guess: babies due' : 'Babies due'} ${between(p.start, p.end)}.`, true];
  }
  if (!(age >= 0 && age * su.breed.ageu <= 3650)) return ['Type how old they are. A guess is fine.', false]; if (eggs) return ['', true];
  const f = suFry(), m = fryModel(f, f.births[0]), d = addDays(m.born, m.p50); return [fryGrown(m) ? 'They\'re big enough to join the big tank.' : m.never ? '' : `Big enough for the big tank around ${dateTxt(d, {month: 'short', year: 'numeric'})}.`, true];
}
function suBaby() { const [say, ok] = suBreedSay(); $('suMsg').innerHTML = say; $('suNext').disabled = !ok; suTank(); }
function suSaveBreed() {
  const {sp, kind, name} = su.breed, f = {id: uid(), name: '', ...(kind === 'mum' ? suMum() : suFry())}, base = suBreedName(sp); if (!hasOwn(BDB.females)) BDB.females = [];
  f.name = name.trim() || mumName(kind === 'mum' ? base : base + ' fry'); if (kind === 'mum') { linkMum(f, null, 0); homeSel = 'f:' + f.fishId; DB.sel = f.fishId; }
  BDB.females.push(f); BDB.sel = f.id; BDB.grp = kind === 'fry' ? f.births[0].id : null; breedTab = kind === 'mum' ? 'preg' : 'fry'; tkMem.fk = null; save(); saveT(); saveB(); suSeen();
  su.then = () => { showTab('breed'); window.scrollTo(0, 0); tourBreedFirst(); }; suTo('done');
}
function suCount(d) { const e = $('su_count'); e.value = Math.max(1, Math.min(999, fishCount(e.value) + d)); e.dispatchEvent(new Event('input', {bubbles: true})); }
const suNick = () => su.el.querySelectorAll('[data-su=nick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === su.name));
// ----- The end: save the tank with its fish, or open Before you buy -----
const suName = () => su.name.trim() || 'My tank';
function suSave() {
  const T = newTank(suName(), su.tank.tank, su.tank.custom); if (su.fish.length && !hasOwn(DB.fish)) DB.fish = [];
  const made = su.fish.map(({sp, cm, n, name}) => { const f = {id: uid(), name: freeName(name.trim() || sp.name), speciesId: sp.id, acquired: todayISO(), startCm: cm, tank: T.tank, ...(T.custom ? {custom: {...T.custom}} : {}), count: n, measurements: []}; DB.fish.push(f); putInTank(f, T); return f; });
  TDB.sel = homeSel = T.id; if (made.length) DB.sel = made[0].id; foldOpen = null; tkMem.fk = null; save(); saveT(); su.T = T; suSeen(); suTo('done');
}
function suLook() {   // Before you buy, with this fish, and the tank they have
  const sp = su.fish[0].sp, q = su.tank && tankFor(su.tank), c = q && (su.tank.custom || {l: q.l, w: q.w, h: q.h, gal: q.gal, est: true});
  suEnd(() => { $('species').value = sp.id; $('species_q').value = sp.name; BT = c ? {c} : null; buyGrown = ''; tkMem.tk = null; showTab('buy'); resetInputs(); window.scrollTo(0, 0); });
}
// ----- The questions -----
const suRow = (v, pic, t, sub) => `<button type="button" class="su-row" data-su="path" data-v="${v}"><span class="qpic" aria-hidden="true">${pic}</span><span><b>${t}</b><small>${sub}</small></span>${icon('next')}</button>`;
const suTile = t => { const k = Math.pow(t.l / 168, .55) * 78 / t.l, on = su.tank && su.tank.tank === t.label; return `<button type="button" class="su-tile" data-su="size" data-v="${t.label}" aria-pressed="${!!on}"><span aria-hidden="true"><i style="width:${(t.l * k).toFixed(1)}px;height:${(t.h * k).toFixed(1)}px"></i></span><b>${volTxt(t.gal)}</b><small>${fromIn(t.l)} ${unit} long</small></button>`; };
const suSizes = () => { const c = su.tank && su.tank.tank === CUSTOM; return `<div class="su-tiles">${LADDER.map(suTile).join('')}</div><button type="button" class="su-tile su-own" data-su="size" data-v="${CUSTOM}" aria-pressed="${!!c}" aria-expanded="${!!c}">${icon('ruler')}<b>My own size</b></button><div id="suCust"${c ? '' : ' hidden'}>${customDimsHTML('su', c && su.tank.custom || null)}</div>`; };
const SU = {
  hi: () => ({h: 'What brings you here?', p: su.again ? 'Pick one, and we\'ll help you set it up. What you saved stays as it is.' : 'Welcome to TankGrowth! Tell us, and we\'ll get you started.', body: `<div class="su-rows">${suRow('tank', pixIcon(TAB_ICONS.tanks), 'I have a tank', 'Keep track of my fish, and when they need more room')}${suRow('get', pixIcon(TAB_ICONS.buy), 'I want to get a fish', 'Check if it will fit before I buy it')}${suRow('read', pixIcon(TAB_ICONS.fish), 'I want to learn about a fish', 'How fast it grows, how big it gets, and the tank it needs')}${suRow('breed', pixIcon(TAB_ICONS.breed), 'I\'m breeding fish', 'See when babies are due, and when they\'re big enough')}${su.again ? suRow('look', pixIcon(TAB_ICONS.day), 'Nothing for now', 'Close this') : suRow('look', pixIcon(TAB_ICONS.day), 'Just looking around', 'Show me some example tanks')}</div>${su.again ? '' : '<p class="su-imp">Used this app before? <button type="button" class="linkbtn" data-su="import">Import your data</button></p>'}`}),
  which: () => ({h: su.path === 'get' ? 'Which fish do you want?' : 'Which fish do you want to learn about?', p: 'Pick it from the pictures, or search by name.', body: `<button type="button" class="btn primary su-big" data-su="pick">Pick a fish</button>`, skip: true}),
  have: () => ({h: 'Do you have a tank for it?', p: `Pick its size, and we'll tell you how long the fish will fit in it.`, body: `<button type="button" class="btn su-big su-no" data-su="none">Not yet, show me what I need</button>${suSizes()}`, next: 'See if it fits', wait: !suTankOk(), skip: true}),
  size: () => ({h: 'How big is your tank?', p: 'Pick the closest one, or type your own size.', body: suSizes(), next: 'Next', wait: !suTankOk(), skip: true}),
  name: () => ({h: 'What do you call it?', p: 'Handy if you get another tank later.', body: `<label class="vh" for="su_name">Tank name</label><input type="text" id="su_name" maxlength="60" placeholder="My tank" autocomplete="off" value="${esc(su.name)}"><div class="su-nicks">${['Living room', 'Bedroom', 'Office', 'Kitchen'].map(n => `<button type="button" class="chip" data-su="nick" data-v="${n}" aria-pressed="${su.name === n}">${n}</button>`).join('')}</div>`, next: 'Next'}),
  who: () => ({h: 'Who lives in it?', p: su.fish.length ? 'Anyone else?' : 'Add your fish one by one. No fish yet? That\'s fine too.', body: `<div class="su-fish">${su.fish.map((f, i) => `<div class="su-f"><button type="button" class="su-e" data-su="edit" data-v="${i}" aria-label="Change ${esc(f.name.trim() || f.sp.name)}"><span class="hsq" aria-hidden="true">${smallFish(iconOf(f.sp, f.cm), 48)}</span><span><b>${esc(f.name.trim() || f.sp.name)}${f.n > 1 ? ` &times;${f.n}` : ''}</b><small>${f.name.trim() ? esc(f.sp.name) + ', ' : ''}${fl(f.cm)}${wideWord(f.sp)}</small></span></button><button type="button" class="su-x" data-su="drop" data-v="${i}" aria-label="Remove ${esc(f.name.trim() || f.sp.name)}">&times;</button></div>`).join('')}</div><button type="button" class="su-add" data-su="pick">+ Add ${su.fish.length ? 'another' : 'a'} fish</button>`, next: su.fish.length ? 'That\'s everyone' : 'It\'s empty'}),
  fish: () => { const {sp, cm, n, name} = su.edit, len = +(unit === 'cm' ? cm : cm / 2.54).toFixed(1);
    return {h: esc(sp.name), p: 'How big is it today? A good guess is fine.', body: `<div class="su-two"><div class="pmbox"><label for="su_size">${isDisc(sp) ? 'Width' : 'Length'} now</label><div class="pmrow"><button type="button" onclick="buyStep('su_size', -1)" aria-label="Smaller">&minus;</button><label class="pmnum"><input type="number" id="su_size" min="0.5" step="any" inputmode="decimal" value="${len}"><i class="u">${unit}</i></label><button type="button" onclick="buyStep('su_size', 1)" aria-label="Bigger">+</button></div></div>
      <div class="pmbox"><label for="su_count">How many</label><div class="pmrow"><button type="button" onclick="suCount(-1)" aria-label="Fewer">&minus;</button><label class="pmnum"><input type="number" id="su_count" min="1" max="999" step="1" inputmode="numeric" value="${n}"></label><button type="button" onclick="suCount(1)" aria-label="More">+</button></div></div></div><p class="su-msg" id="suMsg" role="status">${sizeLike(cm, sp)}</p>
      <label class="su-lab" for="su_fname">Name, if you like</label><input type="text" id="su_fname" maxlength="60" placeholder="${esc(sp.name)}" autocomplete="off" value="${esc(name)}">`, next: su.at < 0 ? 'Add to the tank' : 'Save'}; },
  spec: () => ({h: 'Which fish are you breeding?', p: 'These are the ones we can track for now.', body: `<div class="su-tiles su-specs">${LB.species.map(s => `<button type="button" class="su-tile" data-su="spec" data-v="${s.id}" aria-pressed="${!!su.breed && su.breed.sp.id === s.id}"><span aria-hidden="true">${smallFish(s.id, 56)}</span><b>${suBreedName(s)}</b></button>`).join('')}</div>`, next: 'Next', wait: !su.breed, skip: true}),
  kind: () => { const eggs = layers(su.breed.sp), row = (v, pic, t, sub) => `<button type="button" class="su-row" data-su="kind" data-v="${v}"><span class="qpic" aria-hidden="true">${smallFish(pic, 40)}</span><span><b>${t}</b><small>${sub}</small></span>${icon('next')}</button>`;
    return {h: 'What do you have?', p: 'You can add the other one later.', body: `<div class="su-rows">${row('mum', herPic({speciesId: su.breed.sp.id}), eggs ? 'A female' : 'A mother fish', eggs ? 'Keep track of when she spawns' : 'See when her babies are due')}${row('fry', 'fry', 'Baby fish', eggs ? 'See how they grow, and what they need next' : 'See when they can join the big tank')}</div>`, skip: true}; },
  mum: () => { const {sp, name, preg, belly, birth, mated} = su.breed, eggs = layers(sp), day = (id, t, v) => `<div><label class="su-lab" for="${id}">${t}</label><input type="date" id="${id}" max="${todayISO()}" value="${v}"></div>`;
    const nick = `<div><label class="su-lab" for="su_bname">Her name, if you like</label><input type="text" id="su_bname" maxlength="60" placeholder="${suBreedName(sp)}" autocomplete="off" value="${esc(name)}"></div>`, msg = `<p class="su-msg" id="suMsg" role="status">${suBreedSay()[0]}</p>`;
    if (eggs) return {h: 'Tell us about her', p: 'Know when she last spawned? If not, leave it empty.', body: `<div class="su-two">${day('su_bbirth', 'Last spawned', birth)}${nick}</div>${msg}`, next: 'Done', wait: !suBreedSay()[1]};
    const ask = `<div class="seg su-ages su-preg" role="group" aria-label="Is she pregnant now?">${[[1, 'Yes'], [0, 'No, or not sure']].map(([k, t]) => `<button type="button" data-su="preg" data-v="${k}" class="${!!k === preg ? 'on' : ''}" aria-pressed="${!!k === preg}">${t}</button>`).join('')}</div>`;
    const bellies = `<span class="su-lab">How big is her belly? A guess is fine</span><div class="su-tiles su-bellies">${[[2, 'A bit round'], [3, 'Round'], [4, 'Big'], [5, 'Huge']].map(([k, t]) => `<button type="button" class="su-tile" data-su="belly" data-v="${k}" aria-pressed="${k === belly}">${suBelly(k)}<b>${t}</b></button>`).join('')}</div>`;
    return {h: 'Is she pregnant now?', p: '', body: ask + (preg ? bellies + msg + `<div class="su-two">${day('su_bmated', 'Pregnant since, if you know', mated)}${nick}</div>` : `<div class="su-two">${day('su_bbirth', 'Last gave birth, if she has', birth)}${day('su_bmated', 'Mated on, if you know', mated)}</div>${msg}${nick}`), next: 'Done', wait: !suBreedSay()[1]}; },
  fry: () => { const {sp, name, age, ageu, n} = su.breed, box = (id, t, v, lo, hi, ph) => `<div class="pmbox"><label for="${id}">${t}</label><div class="pmrow"><button type="button" onclick="suStep('${id}', -1, ${lo}, ${hi})" aria-label="Fewer">&minus;</button><label class="pmnum"><input type="number" id="${id}" min="${lo}" max="${hi}" step="any" inputmode="numeric" value="${v}" placeholder="${ph}"></label><button type="button" onclick="suStep('${id}', 1, ${lo}, ${hi})" aria-label="More">+</button></div></div>`;
    return {h: 'How old are they?', p: 'A guess is fine for both.', body: `<div class="su-two">${box('su_bage', 'Age now', isNaN(age) ? '' : age, 0, 999, '')}${box('su_bn', 'How many', n || '', 1, 9999, '?')}</div><div class="seg su-ages" role="group" aria-label="Unit of age">${[[1, 'days'], [7, 'weeks'], [30.44, 'months']].map(([k, t]) => `<button type="button" data-su="ageu" data-v="${k}" class="${k === ageu ? 'on' : ''}" aria-pressed="${k === ageu}">${t}</button>`).join('')}</div><p class="su-msg" id="suMsg" role="status">${suBreedSay()[0]}</p>
      <label class="su-lab" for="su_bname">Name for the group, if you like</label><input type="text" id="su_bname" maxlength="60" placeholder="${suBreedName(sp)} fry" autocomplete="off" value="${esc(name)}">`, next: 'Done', wait: !suBreedSay()[1]}; },
  done: () => { if (su.path === 'breed') { const {kind, sp} = su.breed, say = suBreedSay()[0]; return {h: 'You\'re all set!', p: (say ? `<b>${say}</b> ` : '') + (kind === 'fry' ? 'Breeding shows how they grow.' : layers(sp) ? 'Log it when she spawns, and Breeding tells you what comes next.' : say ? 'Breeding tells you when to move her.' : 'Check her belly now and then on Breeding, and we\'ll work out when the babies are due.'), body: `<p class="su-tip">Want to see what every page does? There's a tour in Settings.</p>`, next: 'Go to Breeding', last: true}; }
    const x = {T: su.T, M: tankModel(su.T)}, n = homeCount(x.M), l = dayLasts(x);
    return {h: 'You\'re all set!', p: !n ? 'Your tank is ready. Got a fish? Add it on Home.' : l === null ? `Good news: ${n > 1 ? 'they fit' : 'it fits'} in this tank for life.` : l <= 0 ? `Heads up: this tank is already too small for ${n > 1 ? 'them' : 'it'}. My tanks shows you what size to get.` : `${n > 1 ? 'They fit' : 'It fits'} until around <b>${dayMonth(l)}</b>. Home will tell you when it's time for a bigger tank.`,
      body: `<p class="su-tip">Want to see what every page does? There's a tour in Settings.</p>`, next: 'Go to Home', last: true}; }
};
const suTankOk = () => !!su.tank && (su.tank.tank !== CUSTOM || !!su.tank.custom);
function suDraw(keep) {   // keep: only the units changed
  const s = SU[su.step](), body = $('suBody'), y = body.scrollTop, dots = SU_STEPS[su.path], i = dots ? dots.indexOf(su.step === 'fish' ? 'who' : su.step === 'fry' ? 'mum' : su.step) : -1;
  su.el.dataset.step = su.step;
  body.innerHTML = `<h2 id="suH" tabindex="-1">${s.h}</h2><p class="su-p">${s.p}</p>${s.body}<div id="suCombo"></div>`;
  $('suGo').hidden = !su.hist.length; $('suGo').className = 'su-go' + (s.last ? ' last' : '');
  $('suGo').innerHTML = `${s.last ? '' : '<button type="button" class="btn" data-su="back">Back</button>'}${i >= 0 ? `<span class="tourdots" role="img" aria-label="Question ${i + 1} of ${dots.length}">${dots.map((x, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</span>` : '<span></span>'}${s.next ? `<button type="submit" class="btn primary" id="suNext"${s.wait ? ' disabled' : ''}>${s.next}</button>` : '<span class="su-gap"></span>'}`;
  $('suUnits').innerHTML = ['size', 'have', 'fish'].includes(su.step) ? `${su.step === 'fish' ? '' : `<button type="button" data-su="unit" data-v="v" aria-label="${vunit === 'L' ? 'Liters. Change to gallons' : 'Gallons. Change to liters'}">${vunit}</button>`}<button type="button" data-su="unit" data-v="u" aria-label="${unit === 'cm' ? 'Centimeters. Change to inches' : 'Inches. Change to centimeters'}">${unit}</button>` : '';
  if (s.skip) $('suH').insertAdjacentHTML('afterend', '<button type="button" class="tourskip" data-su="skip">Skip</button>');
  paintChipFish(body); lkPaint(su.el); body.scrollTop = keep ? y : 0; suTank(); if (su.step === 'who') body.scrollTop = 1e5;   // a long list: the last fish, and the button to add another
  if (!keep) { const nm = $('su_name'); if (nm && matchMedia('(pointer: fine)').matches) nm.focus(); else $('suH').focus({preventScroll: true}); }
}
function suSize(own) {   // a size was picked: show it without losing your place in the list
  const box = $('suCust'), was = !box.hidden; su.el.querySelectorAll('.su-tile').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === su.tank.tank)); box.hidden = !own; $('su_cust').hidden = !own; box.previousElementSibling.setAttribute('aria-expanded', own);
  if (own) { su.tank.custom = readCustom('su'); if (!was) { box.scrollIntoView({block: 'nearest'}); $('su_cl').focus({preventScroll: true}); } }
  $('suNext').disabled = !suTankOk(); suTank();
}
// ----- The tank above the questions: it takes the size that was picked, and the fish swim in -----
function suTank() {
  if (!su) return; const el = su.el.querySelector('.su-tank'), hello = su.step === 'hi' || su.step === 'which'; el.hidden = hello; su.el.querySelector('.su-hello').hidden = !hello; if (hello) return;
  lkPaint(el); const box = el.querySelector('.dyfs'), pond = el.querySelector('.su-bf'); pond.hidden = su.path !== 'breed'; if (su.path === 'breed') { suPond(pond, box); return; }
  const ok = suTankOk(), tank = ok && tankFor(su.tank), draft = su.edit && su.step === 'fish', list = !draft ? su.fish : su.at < 0 ? [...su.fish, su.edit] : su.fish.map((f, i) => i === su.at ? su.edit : f), lab = el.querySelector('.dylab');
  const T = su.T || ok && {id: 'su', name: suName(), ...su.tank, fish: list.map((f, i) => ({id: 'su' + i, speciesId: f.sp.id, added: todayISO(), startCm: f.cm, count: f.n}))}, x = T && {T, M: tankModel(T)};
  lab.children[0].textContent = su.path === 'get' ? list[0].sp.name : su.step === 'size' ? 'Your tank' : suName(); lab.children[1].textContent = !ok ? 'Pick a size below' : su.path !== 'get' && list.length ? daySay(x) : `${volTxt(tank.gal)}, ${tkDims(tank)}`;
  const W = box.clientWidth, over = box.querySelector('.tmover'); if (!W) return; over.replaceChildren(); const f = lkFloor(box), hand = tank && handAt(W, f, tank); lkWho(el.querySelector('.lkart'), '', [0, 0, 0, 0]); if (tank) tankLookIn(box, tank, null, '', hand);
  const see = tank || LADDER[4], px = W / (see.l * 2.54), low = Math.min(...list.map(f => f.cm)) * px, k = list.length ? Math.max(1, 32 / low) : 1;   // true to the tank, but never too small to see
  tankToScale(box, {...see, l: see.l / k}, list.map(f => ({sp: f.sp, Lcm: f.cm, n: f.n})), null, {name: [lab.offsetLeft + lab.offsetWidth + 10, lab.offsetTop + lab.offsetHeight + 2], head: tank && !hand && personAt(W, f + 20, tank)}, null);
}
function suPond(el, box) {   // breeding: the pair, then her, or the fry
  const B = su.breed, W = box.clientWidth, H = box.clientHeight, lab = su.el.querySelector('.su-tank .dylab'), fry = B && B.kind === 'fry' && (su.step === 'fry' || su.step === 'done'), her = B && B.kind === 'mum' && (su.step === 'mum' || su.step === 'done'); if (!W) return;
  box.querySelectorAll('.tsf').forEach(c => { c.hidden = true; }); box.querySelector('.tmover').replaceChildren(); lkWho(su.el.querySelector('.su-tank .lkart'), '', [0, 0, 0, 0]);
  lab.children[0].textContent = !B ? 'Breeding' : fry || her ? B.name.trim() || suBreedName(B.sp) + (fry ? ' fry' : '') : suBreedName(B.sp); lab.children[1].textContent = !B ? 'Pick your fish below' : fry ? (B.age >= 0 ? `${ageWords(Math.round(B.age * B.ageu))} old` : '') : `Grows to about ${plain(fl(B.sp.adult_cm))}`;
  const top = 64, room = H - top - 34, big = Math.min(W * .5, 240); if (!B) { el.replaceChildren(); return; }
  if (fry) { const f = suFry(), m = B.age >= 0 ? fryModel(f, f.births[0]) : null; el.innerHTML = m ? `<div style="left:14px;top:${top}px">${frySpread(Math.min(14, drawnCount(f.births[0])), [fryPic(f, m)], (fryGrow(m) || 34) * 1.15, W - 28, room, [])}</div>` : ''; }
  else { const at = (id, x, y, w, i) => `<div style="left:${x}%;top:${(top + room * y).toFixed(0)}px;transform:translate(-50%,-50%)">${breedFish(id, w, room * .8, i)}</div>`, mum = herPic({speciesId: B.sp.id}); el.innerHTML = her ? at(mum, 50, .5, big, 0) : at(mum, 34, .62, big * .72, 0) + at(B.sp.id, 68, .34, big * .72, 2); }
  lkFishes(el);
}
setupFirst();
