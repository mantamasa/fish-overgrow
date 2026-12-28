// ----- The setup guide: shown once to somebody new. It asks what they came for and helps them set that up, one question at a time. The tour is in Settings -----
// Nothing is saved until the last question is answered, so going back never leaves anything behind.
const SU_STEPS = {tank: ['size', 'name', 'who'], get: ['which', 'have']};   // for the dots: the questions of each path
let su = null;   // while it is open: {el, step, hist, path, tank: {tank, custom}, name, fish: [{sp, cm, n, name}], edit: the fish being typed in, at: its place in the list}

function setupFirst() {   // only for somebody who has nothing saved yet and has not seen it, or the tour it replaced
  let seen = true; try { seen = !!localStorage.getItem(TOUR_KEY); } catch (e) {}   // a browser that saves nothing would show it every time, so there it stays away
  if (seen) return;
  if (ownFish().length || ownTanks().length || BDB.females.some(f => !isSample(f))) suSeen(); else if (!infoOpen) setupOpen();
}
const suSeen = () => { try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {} };
function setupOpen() {
  if (su) return; const el = document.createElement('div'); el.id = 'setup';
  el.innerHTML = `<form class="su-dlg" role="dialog" aria-modal="true" aria-labelledby="suH" novalidate><div class="su-top"><div class="su-hello">${tourTank()}</div>
    <section class="dytank on su-tank" aria-hidden="true"><div class="dyin">${lkArt('look')}<div class="dyfs" data-u="su"><div class="tmover"></div></div></div><i class="dylamp"></i><div class="dylab"><b></b><small></small></div></section>
    <div class="su-units" id="suUnits"></div></div><div class="su-body" id="suBody"></div><div class="su-go" id="suGo"></div></form>`;
  document.body.appendChild(el); su = {el, step: 'hi', hist: [], path: '', tank: null, name: '', fish: [], edit: null, at: -1};
  const form = el.firstElementChild; form.addEventListener('submit', e => { e.preventDefault(); const b = $('suNext'); if (b && !b.disabled) suNext(); });
  form.addEventListener('click', e => { const b = e.target.closest('[data-su]'); if (b) suDo(b.dataset.su, b.dataset.v, b); }); form.addEventListener('input', suTyped);
  el.addEventListener('keydown', suKey); addEventListener('resize', suTank);
  suDraw();
}
function suKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); if (su.hist.length) suBack(); }
  else if (e.key === 'Tab') {   // keep keyboard focus inside
    const f = [...su.el.querySelectorAll('button, input:not([type=hidden])')].filter(x => tourVis(x) && !x.disabled), i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  }
}
// ----- From one question to the next. Each is a step in the browser's history, so the phone's Back button goes to the one before -----
function suTo(step) { if (skipPop) { setTimeout(suTo, 30, step); return; } if (!su) return; su.hist.push(su.step); popOpened(suPrev); su.step = step; suDraw(); }
function suPrev() { if (!su || !su.hist.length) return; if (su.step === 'done') { suEnd(); return; } su.step = su.hist.pop(); su.edit = null; suDraw(); }
function suBack() { if (skipPop) { setTimeout(suBack, 30); return; } if (!su || !su.hist.length) return; suPrev(); popDone(); }
function suEnd(then) {
  if (skipPop) { setTimeout(suEnd, 30, then); return; } if (!su) return;
  const n = popClose === suPrev ? popUnder.length + 1 : popUnder.length; popClose = null; popUnder.length = 0;   // all its steps out of the history in one go
  su.el.remove(); removeEventListener('resize', suTank); su = null; suSeen(); if (n && history.state && history.state.pop) { skipPop = setTimeout(endSkip, 600); history.go(-n); }
  if (then) then(); else { showTab('day', true); window.scrollTo(0, 0); }
}
// ----- What the buttons do -----
function suDo(what, v, b) {
  if (what === 'path') {
    if (v === 'look') { suEnd(); return; } if (su.path !== v) { su.tank = null; su.fish = []; } su.path = v;
    if (v === 'tank') suTo('size'); else { suTo('which'); suPick(b); }
  } else if (what === 'import') $('importFile').click();
  else if (what === 'back') suBack(); else if (what === 'skip') suEnd();
  else if (what === 'size') { su.tank = v === CUSTOM ? {tank: CUSTOM, custom: null} : {tank: v}; suSize(v === CUSTOM); }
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
  suTank();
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
  hi: () => ({h: 'What brings you here?', p: 'Welcome to TankGrowth! Tell us, and we\'ll get you started.', body: `<div class="su-rows">${suRow('tank', pixIcon(TAB_ICONS.tanks), 'I have a tank', 'Keep track of my fish, and when they need more room')}${suRow('get', pixIcon(TAB_ICONS.buy), 'I want to get a fish', 'Check if it will fit before I buy it')}${suRow('read', pixIcon(TAB_ICONS.fish), 'I want to learn about a fish', 'How fast it grows, how big it gets, and the tank it needs')}${suRow('look', pixIcon(TAB_ICONS.day), 'Just looking around', 'Show me an example tank')}</div><p class="su-imp">Used this app before? <button type="button" class="linkbtn" data-su="import">Import your data</button></p>`}),
  which: () => ({h: su.path === 'get' ? 'Which fish do you want?' : 'Which fish do you want to learn about?', p: 'Pick it from the pictures, or search by name.', body: `<button type="button" class="btn primary su-big" data-su="pick">Pick a fish</button>`, skip: true}),
  have: () => ({h: 'Do you have a tank for it?', p: `Pick its size, and we'll tell you how long your ${esc(su.fish[0].sp.name.toLowerCase())} will fit.`, body: `<button type="button" class="btn su-big su-no" data-su="none">Not yet, show me what I need</button>${suSizes()}`, next: 'See if it fits', wait: !suTankOk(), skip: true}),
  size: () => ({h: 'How big is your tank?', p: 'Pick the closest one, or type your own size.', body: suSizes(), next: 'Next', wait: !suTankOk(), skip: true}),
  name: () => ({h: 'What do you call it?', p: 'Handy if you get another tank later.', body: `<label class="vh" for="su_name">Tank name</label><input type="text" id="su_name" maxlength="60" placeholder="My tank" autocomplete="off" value="${esc(su.name)}"><div class="su-nicks">${['Living room', 'Bedroom', 'Office', 'Kitchen'].map(n => `<button type="button" class="chip" data-su="nick" data-v="${n}" aria-pressed="${su.name === n}">${n}</button>`).join('')}</div>`, next: 'Next'}),
  who: () => ({h: 'Who lives in it?', p: su.fish.length ? 'Anyone else?' : 'Add your fish one by one. No fish yet? That\'s fine too.', body: `<div class="su-fish">${su.fish.map((f, i) => `<div class="su-f"><button type="button" class="su-e" data-su="edit" data-v="${i}" aria-label="Change ${esc(f.name.trim() || f.sp.name)}"><span class="hsq" aria-hidden="true">${smallFish(iconOf(f.sp, f.cm), 48)}</span><span><b>${esc(f.name.trim() || f.sp.name)}${f.n > 1 ? ` &times;${f.n}` : ''}</b><small>${f.name.trim() ? esc(f.sp.name) + ', ' : ''}${fl(f.cm)}${wideWord(f.sp)}</small></span></button><button type="button" class="su-x" data-su="drop" data-v="${i}" aria-label="Remove ${esc(f.name.trim() || f.sp.name)}">&times;</button></div>`).join('')}</div><button type="button" class="su-add" data-su="pick">+ Add ${su.fish.length ? 'another' : 'a'} fish</button>`, next: su.fish.length ? 'That\'s everyone' : 'It\'s empty'}),
  fish: () => { const {sp, cm, n, name} = su.edit, len = +(unit === 'cm' ? cm : cm / 2.54).toFixed(1);
    return {h: esc(sp.name), p: 'How big is it today? A good guess is fine.', body: `<div class="su-two"><div class="pmbox"><label for="su_size">${isDisc(sp) ? 'Width' : 'Length'} now</label><div class="pmrow"><button type="button" onclick="buyStep('su_size', -1)" aria-label="Smaller">&minus;</button><label class="pmnum"><input type="number" id="su_size" min="0.5" step="any" inputmode="decimal" value="${len}"><i class="u">${unit}</i></label><button type="button" onclick="buyStep('su_size', 1)" aria-label="Bigger">+</button></div></div>
      <div class="pmbox"><label for="su_count">How many</label><div class="pmrow"><button type="button" onclick="suCount(-1)" aria-label="Fewer">&minus;</button><label class="pmnum"><input type="number" id="su_count" min="1" max="999" step="1" inputmode="numeric" value="${n}"></label><button type="button" onclick="suCount(1)" aria-label="More">+</button></div></div></div><p class="su-msg" id="suMsg" role="status">${sizeLike(cm, sp)}</p>
      <label class="su-lab" for="su_fname">Name, if you like</label><input type="text" id="su_fname" maxlength="60" placeholder="${esc(sp.name)}" autocomplete="off" value="${esc(name)}">`, next: su.at < 0 ? 'Add to the tank' : 'Save'}; },
  done: () => { const x = {T: su.T, M: tankModel(su.T)}, n = homeCount(x.M), l = dayLasts(x);
    return {h: 'You\'re all set!', p: !n ? 'Your tank is ready. Got a fish? Add it on My home.' : l === null ? `Good news: ${n > 1 ? 'they fit' : 'it fits'} in this tank for life.` : l <= 0 ? `Heads up: this tank is already too small for ${n > 1 ? 'them' : 'it'}. My tanks shows you what size to get.` : `${n > 1 ? 'They fit' : 'It fits'} until around <b>${dayMonth(l)}</b>. My home will tell you when it's time for a bigger tank.`,
      body: `<p class="su-tip">Want to see what every page does? There's a tour in Settings.</p>`, next: 'Go to My home', last: true}; }
};
const suTankOk = () => !!su.tank && (su.tank.tank !== CUSTOM || !!su.tank.custom);
function suDraw(keep) {   // keep: only the units changed
  const s = SU[su.step](), body = $('suBody'), y = body.scrollTop, dots = SU_STEPS[su.path], i = dots ? dots.indexOf(su.step === 'fish' ? 'who' : su.step) : -1;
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
  lkPaint(el); const box = el.querySelector('.dyfs'), ok = suTankOk(), tank = ok && tankFor(su.tank), draft = su.edit && su.step === 'fish', list = !draft ? su.fish : su.at < 0 ? [...su.fish, su.edit] : su.fish.map((f, i) => i === su.at ? su.edit : f), lab = el.querySelector('.dylab');
  const T = su.T || ok && {id: 'su', name: suName(), ...su.tank, fish: list.map((f, i) => ({id: 'su' + i, speciesId: f.sp.id, added: todayISO(), startCm: f.cm, count: f.n}))}, x = T && {T, M: tankModel(T)};
  lab.children[0].textContent = su.path === 'get' ? list[0].sp.name : su.step === 'size' ? 'Your tank' : suName(); lab.children[1].textContent = !ok ? 'Pick a size below' : su.path !== 'get' && list.length ? daySay(x) : `${volTxt(tank.gal)}, ${tkDims(tank)}`;
  const W = box.clientWidth, over = box.querySelector('.tmover'); if (!W) return; over.replaceChildren(); if (tank) tankLookIn(box, tank, null, '', tank.l < 32 ? 1 : 0);
  const see = tank || LADDER[4], px = W / (see.l * 2.54), low = Math.min(...list.map(f => f.cm)) * px, k = list.length ? Math.max(1, 32 / low) : 1;   // true to the tank, but never too small to see
  tankToScale(box, {...see, l: see.l / k}, list.map(f => ({sp: f.sp, Lcm: f.cm, n: f.n})), null, {name: [lab.offsetLeft + lab.offsetWidth + 10, lab.offsetTop + lab.offsetHeight + 2], head: false}, null);
}
setupFirst();
