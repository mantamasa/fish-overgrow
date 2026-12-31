// =====================================================================
// EXTRAS: male or female, who can live together, water changes, and the growth card
// Put into the main script by build.ps1, next to the My fish code.
// =====================================================================

// ----- Male or female -----
// Only for species whose females have a drawing of their own. Kept on the fish itself, so My fish and My tanks show the same.
const SEXES = {m: 'Male', f: 'Female', mix: 'Both'};
// The species name of one particular fish, with its sign: "Guppy \u2640". \u00a0 keeps the sign on the same line, \ufe0e stops phones turning it into an emoji.
const SEX_SIGN = {m: '\u2642\ufe0e', f: '\u2640\ufe0e', mix: '\u2642\ufe0e\u2640\ufe0e'};
const kindOf = (sp, sex) => SEX_SIGN[sex] ? sp.name.replace(/ \(|$/, end => '\u00a0' + SEX_SIGN[sex] + end) : sp.name;   // before any brackets: Molly \u2640 (short-finned)
const hasSexes = id => !!FISH_SPRITES[id + '-f'];
const sexField = id => `<div id="${id}_wrap" hidden><label for="${id}">Male or female</label><select id="${id}">${sexOptions('')}</select></div>`;
const sexOptions = now => [['', 'Not sure'], ['m', 'Male'], ['f', 'Female'], ['mix', 'Some of each']].map(([v, t]) => `<option value="${v}" ${v === (now || '') ? 'selected' : ''}>${t}</option>`).join('');
const readSex = (id, speciesId) => { const el = $(id), v = el && hasSexes(speciesId) ? el.value : ''; return SEXES[v] ? {sex: v} : {}; };
// "Some of each" is drawn as half females and half males.
function setSex(v) {   // the buttons under the time slider; tapping the chosen one again clears it
  const f = curFish(); if (f.sex === v) delete f.sex; else f.sex = v;
  save(); renderFish();
  const b = document.querySelector(`.sexrow [data-sex="${v}"]`); if (b) b.focus({preventScroll: true});
}
const SEX_ART = {m: '<circle cx="9.500" cy="14.500" r="5.500"/><path d="m13.500 10.500 6-6M14.500 4.500h5v5"/>', f: '<circle cx="12" cy="8.500" r="5.500"/><path d="M12 14v7.500M8.500 18h7"/>', mix: '<circle cx="8" cy="9.500" r="4.500"/><path d="M8 14v6.500M5.500 17.500h5"/><circle cx="16" cy="14" r="4"/><path d="m18.500 11 3-3.500M18 7h4v4"/>'};
const sexRow = f => !hasSexes(f.speciesId) ? '' : `<div class="sexrow" role="group" aria-label="Male or female">${Object.entries(SEXES).filter(([k]) => k !== 'mix' || f.count > 1).map(([k, t]) => `<button type="button" data-sex="${k}" class="${f.sex === k ? 'on' : ''}" aria-pressed="${f.sex === k}" onclick="setSex('${k}')"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${SEX_ART[k]}</svg>${t}</button>`).join('')}</div>`;

// ----- Can they live together? -----
// Which species eat others, nip, or crossbreed comes from the pages linked under Care.
// Those pages say "anything that fits in its mouth" but give no size. The share of the hunter's length used here is this app's own rough rule.
const HUNTS = {'red-tail-catfish': .5, 'endlicheri-bichir': .5, 'florida-gar': .5, 'alligator-gar': .5, 'arapaima': .5, 'tiger-shovelnose': .5, 'silver-arowana': .5, 'asian-arowana': .5, 'jardini-arowana': .5, 'motoro-stingray': .33, 'leopoldi-stingray': .33, 'clown-knifefish': .5, 'iridescent-shark': .5, 'peacock-bass': .5, 'datnoid': .5, 'giant-snakehead': .5, 'orange-spotted-snakehead': .5, 'goliath-tigerfish': .5, 'payara': .5, 'golden-dorado': .5, 'spotted-gar': .5, 'atlantic-tarpon': .33, 'paroon-shark': .5,
  'fire-eel': .25, 'flowerhorn': .33, 'fahaka-puffer': .33, 'oscar': .33, 'black-ghost-knifefish': .33, 'bala-shark': .33, 'red-bellied-pacu': .33, 'giant-gourami': .33, 'tinfoil-barb': .33, 'angelfish': .25, 'blood-parrot': .25, 'niger-catfish': .25, 'american-paddlefish': .2};
const CROSSES = [['guppy', 'endler'], ['platy', 'swordtail'], ['motoro-stingray', 'leopoldi-stingray']], NIPS = [['clown-loach', 'guppy'], ['clown-loach', 'betta'], ['clown-loach', 'angelfish']];
// Fish that should live alone: how bad, what to say about two of a kind, and about other tankmates
const SOLO = [['fahaka-puffer', 'bad', 'Only one fahaka puffer to a tank', 'They bite and fight each other, however big the tank is.', 'A fahaka puffer should live alone', 'Its beak takes chunks out of other fish, big ones too.'],
  ['flowerhorn', 'warn', 'Keep only one flowerhorn', 'They are very territorial, and the weaker one can get badly hurt.', 'A flowerhorn is best on its own', 'It bosses or attacks most tankmates, even big ones.'],
  ['goliath-tigerfish', 'warn', 'Keep only one goliath tigerfish', 'Young ones shoal, but adults should be kept alone.', 'A goliath tigerfish is best on its own', 'It can tear smaller fish to pieces without warning.'],
  ['payara', 'warn', 'Payara may fight', 'They are aggressive with their own kind and with fish that look like them. Keep one.'],
  ['fire-eel', 'warn', 'Fire eels may fight', 'They can be hard on their own kind. Keep one, or a group of five or more in a very large tank.']];
const LEVELS = {bad: 'Not safe', warn: 'Watch out', note: 'Caution', ok: 'Looks fine'};
const joinNames = list => list.length < 2 ? list[0] || '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
// gs: [{sp, n, sex, name, at(months from now)}]. Returns what to know about the group, worst first.
// me: only what matters for this one, the fish being added.
const plainSp = s => s.replace(/^the (new )?/i, '').toLowerCase();
function mixCheck(gs, me) {
  const cap = s => s.replace(/^the /, 'The '), out = [], add = (lvl, a, b, title, text) => out.push({lvl, a, b, title: cap(title), text: cap(text)}), kinds = [...new Set(gs.map(g => g.sp.id))];
  gs.forEach(p => {
    const share = HUNTS[p.sp.id]; if (!share) return;
    const now = [], later = [], fine = [];
    gs.forEach(q => {
      if (q === p || (me && p !== me && q !== me)) return;
      if (q.sp.id === p.sp.id) { if (q.at(0) < p.at(0) * share) now.push(q); return; }   // its own kind: only if it is that much smaller today, as it catches up later
      if (q.at(0) < p.at(0) * share) { now.push(q); return; }
      let m = 1; while (m <= 120 && !(q.at(m) < p.at(m) * share)) m++;
      if (m <= 120) later.push({q, m}); else if (q.at(0) < p.at(0) || q.at(120) < p.at(120)) fine.push(q);
    });
    const P = esc(p.name), eats = p.sp.id === 'american-paddlefish' ? 'It mostly filters plankton, but it may take small fish.' : 'It eats anything that fits in its mouth.';
    if (now.length) {
      const q = now[0], twin = plainSp(q.name) === plainSp(p.name);   // two fish without a name of their own
      add('bad', p, q, twin ? 'The bigger one could eat the smaller one' : `${P} could eat ${joinNames(now.map(q => esc(q.name)))}`, `${twin ? `One ${P} is about ${fl(p.at(0))} and the other` : `${P} is about ${fl(p.at(0))} and ${esc(q.name)}`} about ${fl(q.at(0))}. ${eats}${now.some(q => q.sp.id === p.sp.id) ? ' That goes for its own kind too.' : ''}`);
    }
    if (later.length) {
      later.sort((x, y) => x.m - y.m); const first = later[0];
      add('warn', p, first.q, `${P} could eat ${joinNames(later.map(x => esc(x.q.name)))} later`, `Maybe from around ${dateAt(first.m)}, when ${P} is about ${fl(p.at(first.m))}. ${eats}`);
    }
    if (fine.length && !now.length && !later.length) add('note', p, fine[0], `Keep an eye on ${P}`, `${eats} ${cap(joinNames(fine.map(q => esc(q.name))))} should stay too big for that.`);
  });
  const of = id => gs.filter(g => g.sp.id === id), first = id => me && me.sp.id === id ? me : of(id)[0];
  CROSSES.forEach(([a, b]) => {
    if (!first(a) || !first(b)) return;
    const s = [...of(a), ...of(b)].map(g => g.sex); if (s.every(x => x === 'm') || s.every(x => x === 'f')) return;   // all one sex: nothing to breed
    add('warn', first(a), first(b), `${esc(first(a).sp.name)} and ${esc(first(b).sp.name)} crossbreed`, 'Their young will be a mix of both. Use separate tanks, or keep only males or only females.');
  });
  NIPS.forEach(([a, b]) => { if (first(a) && first(b)) add('warn', first(a), first(b), `${esc(first(a).name)} may nip ${esc(first(b).name)}`, 'Clown loaches can go for long, trailing fins.'); });
  // Asian and Jardini arowanas fight other arowanas, silver ones included
  const aros = ['jardini-arowana', 'asian-arowana', 'silver-arowana'].filter(first), aro = aros[0] && aros[0] !== 'silver-arowana' && first(aros[0]);
  if (aro && aros.reduce((t, id) => t + of(id).reduce((a, x) => a + x.n, 0), 0) > 1) add('warn', aro, aros[1] ? first(aros[1]) : aro, 'Arowanas may fight', `${esc(aro.sp.name)}s are territorial. Keep only one arowana, unless the tank is very large and they are all of similar size.`);
  // fish that fall out with their own kind, or with look-alikes on the same patch of floor
  const many = id => of(id).reduce((t, x) => t + x.n, 0), rs = first('rainbow-shark'), dn = first('datnoid'), kg = first('kissing-gourami');
  if (many('rainbow-shark') > 1) add('warn', rs, rs, 'Keep only one rainbow shark', 'They fight each other, and it gets worse with age. More than one only works in a very large tank with lots of cover.');
  if (rs) [['chinese-algae-eater', 'warn', 'It attacks fish that look and live like it. Better keep only one of these two.'], ['common-pleco', 'note', 'It may pick on other fish that live on the floor. Give both their own hiding places.']].forEach(([id, lvl, why]) => {
    if (first(id)) add(lvl, rs, first(id), `${esc(rs.name)} may bully ${esc(first(id).name)}`, why);
  });
  if (many('datnoid') > 1 && many('datnoid') < 5) add('warn', dn, dn, 'Datnoids may fight', 'Adults turn on their own kind. Keep one, or a group of five or more in a very large tank.');
  const ff = first('fei-feng');
  if (many('fei-feng') > 1 && many('fei-feng') < 6) add('warn', ff, ff, 'Fei feng may fight', 'They are hard on their own kind. Keep one, or a group of six or more in a very large tank.');
  if (ff) ['motoro-stingray', 'leopoldi-stingray', 'endlicheri-bichir'].filter(first).forEach(id => add('note', ff, first(id), `${esc(ff.name)} may suck on ${esc(first(id).name)}`, 'Some go for the slime coat of slow or flat fish. Give it plenty of greens, and keep an eye on them.'));
  const os = first('orange-spotted-snakehead'), gs2 = first('giant-snakehead');
  if (many('orange-spotted-snakehead') > 1) add('warn', os, os, 'Orange-spotted snakeheads may fight', 'They are hard on their own kind, and even a settled pair can turn on each other. Keep one, or be ready to split them up.');
  if (os && kinds.length > 1) add('warn', os, gs.find(x => x.sp.id !== os.sp.id), 'An orange-spotted snakehead is best on its own', 'It hunts, and it needs a cooler winter that most tankmates will not like.');
  if (many('giant-snakehead') > 1) add('warn', gs2, gs2, 'Giant snakeheads may fight', 'Young ones get along. Once grown, from about 50 cm, they turn aggressive. Keep one.');
  SOLO.forEach(([id, lvl, title, text, others, why]) => {
    const f = first(id); if (!f) return; if (many(id) > 1 && !(id === 'fire-eel' && many(id) > 4)) add(lvl, f, f, title, text);
    if (others && kinds.length > 1) add(lvl, f, gs.find(x => x.sp.id !== id), others, why);
  });
  const bp = first('blood-parrot'); if (many('blood-parrot') === 2) add('note', bp, bp, 'Two blood parrots can be tricky', 'One often bosses the other around. One, or three and more, tends to go better.');
  if (many('kissing-gourami') === 2) add('warn', kg, kg, 'Never keep just two kissing gouramis', 'The stronger one keeps bullying the weaker one. Keep one, or raise a group together from young in a big tank.');
  gs.filter((g, i) => g.sp.keep_alone && gs.findIndex(x => x.sp.id === g.sp.id) === i).forEach(g => {
    const n = of(g.sp.id).reduce((t, x) => t + x.n, 0), other = gs.find(x => x.sp.id !== g.sp.id);
    if (n > 1) add('bad', g, g, 'Only one betta to a tank', 'They are aggressive with each other. Keep males and females apart too, unless you are breeding them.');
    if (other) add('warn', g, other, 'A betta is best kept alone', 'Most do not put up with tankmates, above all ones with long fins.');
  });
  // water: the range every species can share
  const care = kinds.map(id => ({sp: first(id).sp, ...CARE[id]})), shared = k => [Math.max(...care.map(c => c[k][0])), Math.min(...care.map(c => c[k][1]))], T = shared('temp'), H = shared('ph');
  const clash = (k, unitTxt, what) => {
    const lo = care.reduce((a, c) => c[k][0] > a[k][0] ? c : a), hi = care.reduce((a, c) => c[k][1] < a[k][1] ? c : a), show = c => `${esc(c.sp.name)} ${c[k][0]}&ndash;${c[k][1]}${unitTxt}`;
    add('warn', first(lo.sp.id), first(hi.sp.id), `They need different ${what}`, `${show(lo)}, ${show(hi)}. There is no range that suits both.`);
  };
  if (kinds.length > 1) { if (T[0] > T[1]) clash('temp', ' &deg;C', 'temperatures'); if (H[0] > H[1]) clash('ph', ' pH', 'water'); }
  const order = Object.keys(LEVELS); out.sort((x, y) => order.indexOf(x.lvl) - order.indexOf(y.lvl));
  const water = kinds.length > 1 && T[0] <= T[1] && H[0] <= H[1] ? `Water that suits them all: ${T[0] === T[1] ? T[0] : `${T[0]}&ndash;${T[1]}`} &deg;C, pH ${H[0] === H[1] ? H[0].toFixed(1) : `${H[0].toFixed(1)}&ndash;${H[1].toFixed(1)}`}.` : '';
  return {list: out, water, worst: out.length ? out[0].lvl : 'ok', kinds: kinds.length};
}
const mixAbout = (x, me) => x.a === me || x.b === me || x.title.toLowerCase().includes(esc(me.name).toLowerCase()) || (me.sp.keep_alone && x.a.sp.id === me.sp.id);   // is this warning about the fish being added?
const mixGroups = M => M.gs.map(g => ({sp: g.sp, n: g.n, sex: g.sex, name: g.name, at: g.at}));
const mixPic = (g, m) => `<canvas class="mixfish" data-sp="${iconOf(g.sp, g.at(m || 0), g.sex)}" aria-hidden="true"></canvas>`;
const mixRow = x => `<div class="mx ${x.lvl}"><span class="mxp">${mixPic(x.a)}${x.b && x.b !== x.a ? mixPic(x.b) : ''}</span><span class="mxt"><em>${LEVELS[x.lvl]}</em><b>${x.title}</b><small>${x.text}</small></span></div>`;
function paintMix(root) {
  root.querySelectorAll('canvas.mixfish').forEach(c => { const b = fishBitmap(c.dataset.sp, 50); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}
function mixCard(M) {   // on My tanks: who gets along, and who wants more of its own kind. Nothing to say about one kind of fish that is fine as it is
  const gs = mixGroups(M), r = mixCheck(gs), count = id => gs.reduce((a, g) => a + (g.sp.id === id ? g.n : 0), 0), few = gs.filter((g, i) => gs.findIndex(x => x.sp.id === g.sp.id) === i && count(g.sp.id) < g.sp.min_group_size); if (!gs.length || (r.kinds < 2 && !r.list.length && !few.length)) return '';
  const fine = r.kinds < 2 ? '' : `<div class="mx ok"><span class="mxp">${mixPic(gs[0])}${mixPic(gs.find(g => g.sp.id !== gs[0].sp.id) || gs[0])}</span><span class="mxt"><em>${LEVELS.ok}</em><b>No known problems between these</b><small>Still watch them for a few days whenever you add someone new.</small></span></div>`;
  const alone = few.map(g => `<div class="mx note"><span class="mxp">${mixPic(g)}</span><span class="mxt"><em>Good to know</em><b>${esc(g.sp.name)} does best in a group</b><small>Keep ${g.sp.min_group_size} or more. You have ${count(g.sp.id)}.</small></span></div>`).join('');
  return `<div class="card mix" id="mixcard"><h2>${r.kinds < 2 && !r.list.length ? 'Good company' : 'Can they live together?'}</h2>${r.list.map(mixRow).join('') || fine}${alone}
    <p class="hint">${r.water} A rough guide from the care pages, by size and species. Every fish has its own temper.</p></div>`;
}
// Computers: one row beside the tank that sums that card up and goes to it, as it is further down the page.
function mixLine(M) {
  if (!mixCard(M)) return ''; const l = mixCheck(mixGroups(M)).list, w = l.length ? l[0].lvl : 'ok', more = l.length > 1 ? `, and ${l.length - 1} more` : '';
  const say = w === 'ok' ? 'No known problems' : w === 'note' ? `${l.length} ${l.length === 1 ? 'thing' : 'things'} to keep an eye on` : `${LEVELS[w]}: ${l[0].title}${more}`;
  return `<h2 class="foldh"><button type="button" class="foldrow mixline ${w}" onclick="mixJump()"><span class="qpic" aria-hidden="true">${w === 'bad' ? WARN_PIC : pixelPic(HABIT_ART.fish)}</span><span>Can they live together?<small>${say}</small></span><i aria-hidden="true"></i></button></h2>`;
}
const mixJump = () => window.scrollTo({top: $('homeMix').getBoundingClientRect().top + scrollY - 24, behavior: calmMQ.matches ? 'auto' : 'smooth'});
// While adding a fish: how it would get on with the ones already in the chosen tank.
function mixPreview(p) {   // p: 'nf' on My fish
  const box = $(p + '_mix'), pick = $(p + '_species'); if (!box || !pick) return;
  const sp = SP.find(s => s.id === pick.value), wrap = $(p + '_sex_wrap'); if (!sp) return;
  if (wrap) wrap.hidden = !hasSexes(sp.id);
  if (!mixTouched && pick.value === SP[0].id) { box.innerHTML = ''; return; }   // nothing picked yet: no warnings about the species the form starts with
  const v = p === 'nf' ? $('nf_tank').value : '', T = v.startsWith('t:') ? TDB.tanks.find(t => t.id === v.slice(2)) : null;
  const size = parseFloat($(p + '_size').value), cm = okLen(size) ? toCm(size) : sp.sold_size_cm, curve = makeCurve(sp, cm, SCEN.mid), n = fishCount($(p + '_count').value);
  const sex = readSex(p + '_sex', sp.id), me = {sp, n, name: `the new ${kindOf(sp, sex.sex)}`, at: m => curve.at(m), ...sex};
  const mates = T && !isSample(T) ? mixGroups(tankModel(T)) : [], r = mixCheck([...mates, me], me);
  const list = r.list.filter(x => mixAbout(x, me));
  box.innerHTML = list.length ? `<div class="mix">${list.map(mixRow).join('')}</div>` : '';
  paintMix(box);
}
let mixTouched = false;
function wireMix(p) {
  mixTouched = false;
  ['species', 'size', 'count', 'tank', 'sex'].forEach(k => { const el = $(`${p}_${k}`); if (el) ['input', 'change'].forEach(ev => el.addEventListener(ev, () => { mixTouched = true; mixPreview(p); })); });
  mixPreview(p);
}
// On Before you buy: the fish being looked at, against each tank you already have.
function mixBuy(sp, L0, n, into) {   // into: only that tank
  const mine = (into ? [into] : ownTanks()).filter(T => T.fish.length); if (!mine.length) return '';
  const curve = makeCurve(sp, L0, SCEN.mid), me = {sp, n, name: `the ${sp.name}`, at: m => curve.at(m)};
  return `<div class="card mix"><h2>With the fish you have</h2>${mine.map(T => {
    const old = mixGroups(tankModel(T)), x = mixCheck([...old, me], me).list.find(y => mixAbout(y, me));
    const row = x || {lvl: 'ok', a: me, b: old[0], title: 'No known problems', text: 'Check there is room for them too, on My tanks.'};
    return `<h3 class="mxh">${esc(T.name)}</h3>${mixRow(row)}`; }).join('')}
    <p class="hint">Shows the biggest worry for each tank. A rough guide from the care pages, by size and species.</p></div>`;
}

// ----- Water changes -----
// Kept on the tank: water = [{id, date, pct}], waterEvery = days between changes. Nothing is shown as due until the first one is logged.
const WATER_EVERY = [[3, 'Every 3 days'], [7, 'Every week'], [14, 'Every 2 weeks'], [21, 'Every 3 weeks'], [30, 'Every month']], WATER_PCT = [10, 20, 25, 30, 40, 50, 75, 100];
const WATER_SRC = 'https://www.practicalfishkeeping.co.uk/features/how-often-should-i-change-my-water/';
function waterState(T) {
  const log = (T && T.water || []).slice().sort((a, b) => a.date < b.date ? 1 : -1), last = log[0] || null, every = T && T.waterEvery || 7;
  if (!last) return {log, last, every, murk: 0};
  const since = Math.max(0, Math.round((isoDate(todayISO()) - isoDate(last.date)) / DAY)), due = isoDate(last.date); due.setDate(due.getDate() + every);
  return {log, last, every, since, due, left: every - since, murk: Math.max(0, Math.min(1, (since / every - .3) / 1.5))};   // clear at first, noticeably cloudy when due, thick at about twice that
}
const murkOf = T => Math.min(.95, (T && playOf(T).wiped === todayISO() ? 0 : waterState(T).murk) + (T ? playDirt(T) : 0));   // how dirty it looks: days without a water change (unless wiped clean today with the button on the tank), and playing with the food
const murkLayer = T => `<i class="tmurk" style="opacity:${murkOf(T).toFixed(2)}" aria-hidden="true"></i>`;
const daysTxt = n => `${n} day${n === 1 ? '' : 's'}`;
const waterTips = T => T.fish.map(e => { const f = e.fishId && DB.fish.find(x => x.id === e.fishId); return f ? f.speciesId : e.speciesId; }).filter((id, i, all) => id && all.indexOf(id) === i)
  .map(id => { const h = CARE[id] && CARE[id].habits.find(x => x[0] === 'Water changes'); return h ? {name: SP.find(s => s.id === id).name, text: h[1], pct: parseInt(h[1].replace(/^\D+/, ''))} : null; }).filter(Boolean);
const waterPct = T => { const w = waterState(T); return w.last ? w.last.pct : Math.max(25, ...waterTips(T).map(t => t.pct)); };
function logWater(T, date, pct) {
  T.water = (T.water || []).filter(w => w.date !== date).concat({id: uid(), date, pct}).sort((a, b) => a.date < b.date ? -1 : 1).slice(-60);
  T.waterEvery = T.waterEvery || 7; saveT();
}
function waterPic(w) {   // the tank with the days since the last change written in water that gets cloudier
  const big = !w.last ? '&ndash;' : w.since === 0 ? 'Fresh' : w.since > 999 ? '999+' : w.since;
  return statSvg('spwater', 100, 68, w.last ? `${daysTxt(w.since)} since the last water change` : 'No water change logged yet',
    `<rect class="empty" x="2" y="5" width="96" height="60" rx="5"/><path class="used" d="M3 18q11.75-4 23.5 0t23.5 0t23.5 0t23.5 0v42a4 4 0 0 1-4 4h-86a4 4 0 0 1-4-4Z"/><path class="murk" style="opacity:${(w.murk * .75).toFixed(2)}" d="M3 18q11.75-4 23.5 0t23.5 0t23.5 0t23.5 0v42a4 4 0 0 1-4 4h-86a4 4 0 0 1-4-4Z"/>` +
    `<rect class="rim" x="2" y="5" width="96" height="60" rx="5"/><text class="num" x="50" y="${w.last && w.since ? 43 : 48}">${big}</text>${w.last && w.since ? `<text class="unit" x="50" y="57">${w.since === 1 ? 'day' : 'days'}</text>` : ''}`);
}
const waterSay = w => !w.last ? 'Not tracked yet' : w.left > 0 ? `Next in ${daysTxt(w.left)}` : w.left === 0 ? 'Due today' : `${daysTxt(-w.left)} late`;
function waterLine(T) { const w = waterState(T); return `<span class="${w.last && w.left <= 0 ? 'late' : ''}">${waterSay(w)}</span>${w.last ? ` &middot; last on ${showDate(w.last.date)}` : ''}`; }   // under the closed row
function waterBody(T) {
  const w = waterState(T), pct = waterPct(T), opt = (v, t, on) => `<option value="${v}" ${on ? 'selected' : ''}>${t}</option>`;
  const every = WATER_EVERY.some(x => x[0] === w.every) ? WATER_EVERY : [...WATER_EVERY, [w.every, `Every ${daysTxt(w.every)}`]];
  const pcts = WATER_PCT.includes(pct) ? WATER_PCT : [...WATER_PCT, pct].sort((a, b) => a - b);
  const say = !w.last ? [waterSay(w), 'Log a change to start. The water in your tank then slowly turns cloudy until the next one.']
    : [waterSay(w), `Last changed ${showDate(w.last.date)}, about ${w.last.pct}%. ${w.left > 0 ? `Next around ${showDate(localISO(w.due))}.` : ''}`];
  return `<div class="wtop">${waterPic(w)}<div><b class="${w.last && w.left <= 0 ? 'late' : ''}">${say[0]}</b><p class="hint">${say[1]}</p></div></div>
    <div class="grid"><div><label for="wt_date">Date</label><input type="date" id="wt_date" max="${todayISO()}" value="${todayISO()}"></div>
      <div><label for="wt_pct">How much</label><select id="wt_pct">${pcts.map(p => opt(p, `About ${p}%`, p === pct)).join('')}</select></div>
      <div class="wide-m"><label for="wt_every">Remind me</label><select id="wt_every" onchange="setWaterEvery(this.value)">${every.map(([v, t]) => opt(v, t, v === w.every)).join('')}</select></div>
      <div class="row"><button class="btn primary" onclick="addWater()">Log water change</button></div></div><div class="hint" id="wt_msg"></div>
    ${w.log.length ? `<ul class="bhistory">${w.log.slice(0, 4).map(x => `<li><span class="bdate">${showDate(x.date)}</span><span>about ${x.pct}%</span><button class="btn small danger" aria-label="Delete the water change on ${showDate(x.date)}" onclick="delWater('${x.id}')">&times;</button></li>`).join('')}</ul>` : ''}
    <p class="hint">${waterTips(T).map(t => `${esc(t.name)}: ${t.text.charAt(0).toLowerCase() + t.text.slice(1)}. `).join('')}${waterTips(T).length ? 'Otherwise about' : 'About'} 25% a week suits most tanks (<a href="${WATER_SRC}" target="_blank" rel="noopener">Practical Fishkeeping</a>). The cloudy picture is only a reminder, not a water test.</p>`;
}
const curTank = () => TDB.tanks.find(t => t.id === TDB.sel);
function addWater() {
  const date = $('wt_date').value; if (!date || isoDate(date) > new Date()) { $('wt_msg').textContent = 'Pick a date that is not in the future.'; return; }
  logWater(curTank(), date, +$('wt_pct').value); $('wt_date').value = ''; renderTanks();
}
function delWater(id) { const T = curTank(); askSure('Delete this water change?', '', () => { T.water = T.water.filter(w => w.id !== id); saveT(); renderTanks(); }); }
function setWaterEvery(v) { curTank().waterEvery = +v; saveT(); renderTanks(); }

// ----- The Log button (in the bottom bar on phones, floating on wider screens): log something from any page, or add a fish or a tank. First what, then which fish or tank. -----
const PLUS_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const PLUS_JOBS = [['tank', 'Add new tank'], ['add', 'Add new fish'], ['water', 'Water change'], ['length', 'Log a length'], ['fed', 'Mark as fed']];
HABIT_ART.newfish = ['............nn..', '............nn..', '..........nnnnnn', '..........nnnnnn', '.....kkk....nn..', '....koook...nn..', 'kk..koooookk....', 'kokkooooooook...', 'kooooooooowkok..', '.kooooooooooyk..', 'kooooooooooook..', 'kokkooooooook...', 'kk..kkoookkk....', '......kkk.......', '................', '................'];
HABIT_ART.newtank = ['............nn..', '............nn..', '..........nnnnnn', '..........nnnnnn', '............nn..', '............nn..', 'kkkkkkkkkkkkkk..', 'kggggggggggggk..', 'kBBBBBBBBBBBBk..', 'kbbobboooobbbk..', 'kbboooooowobbk..', 'knbobboooobbbk..', 'knbbbbbbbbbbbk..', 'ksssSsssSssssk..', 'kkkkkkkkkkkkkk..', '................'];
const plusPic = k => `<span class="qpic" aria-hidden="true">${pixelPic(HABIT_ART[{tank: 'newtank', add: 'newfish', water: 'water', length: 'space', fed: 'feed'}[k]])}</span>`;
function plusMenu() {
  if ($('plusov')) return;
  const ov = document.createElement('div'); ov.className = 'shareov plusov'; ov.id = 'plusov';
  ov.innerHTML = `<div class="plusfan" role="dialog" aria-modal="true" aria-label="Log or add something" tabindex="-1">${PLUS_JOBS.map(([k, t]) => `<button type="button" onclick="plusAsk('${k}')">${t}${plusPic(k)}</button>`).join('')}<button type="button" class="fab" onclick="plusShut()" aria-label="Close">${PLUS_X}</button></div>`;
  ov.addEventListener('click', e => { if (e.target === ov) plusShut(); });
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); plusShut(); }
    else if (e.key === 'Tab') {   // keep keyboard focus inside
      const all = [...ov.querySelectorAll('button, input, select')].filter(x => !x.disabled), i = all.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); all[all.length - 1].focus(); } else if (!e.shiftKey && i === all.length - 1) { e.preventDefault(); all[0].focus(); }
    }
  });
  document.body.appendChild(ov); document.body.style.overflow = 'hidden'; popOpened(plusShut); ov.firstElementChild.focus({preventScroll: true});
}
let plusFrom = null;   // what gets the keyboard back when the pop-up closes, if not the Log button
function plusShut() {
  const ov = $('plusov'); if (!ov) return;
  ov.remove(); document.body.style.overflow = ''; popDone(); (plusFrom && plusFrom.isConnected ? plusFrom : $(phoneMQ.matches ? 'logBtn' : 'plusBtn')).focus({preventScroll: true}); plusFrom = null;
  if (importSay) { const done = importSay; importSay = null; done(null); }   // the question about an imported file was closed
}
// The fish you are looking at, if any: it is already ticked when the question comes up.
function plusHere() {
  const all = curTab === 'tanks' || curTab === 'day', T = all ? ownTanks().find(t => t.id === homeSel) : null, lone = all && String(homeSel).startsWith('f:') ? homeSel.slice(2) : null;
  const f = lone ? ownFish().find(x => x.id === lone) : curTab === 'fish' ? ownFish().find(x => x.id === DB.sel) : curTab === 'breed' ? ownFish().find(x => x.id === (curFemale() || {}).fishId) : T && T.fish.length === 1 ? ownFish().find(x => x.id === T.fish[0].fishId) : null, l = !T && f && fishLink(f);
  return {f: f ? f.id : '', T: T ? T.id : l ? l.T.id : ''};
}
const lastLength = f => f.measurements.slice().sort((a, b) => a.date < b.date ? 1 : -1)[0] || {date: f.acquired, cm: f.startCm};
const guessed = f => !!(mumOf(f.id) && mumOf(f.id).guess);   // added from Breeding, no real length yet
const plusSp = id => { const f = DB.fish.find(x => x.id === id); return f && SP.find(s => s.id === f.speciesId); };
function plusAsk(job, fid) {   // fid: the fish it is about, when that is known
  const here = {...plusHere(), ...(fid && {f: fid})}, fish = ownFish(), tanks = ownTanks();
  if (job === 'add') {
    const same = curTab === 'fish', was = adding; plusShut();
    if (!same || !was) homeAdd(here.T); if (same && !was) formStep();
    window.scrollTo(0, 0); return;
  }
  if (job === 'tank') {
    const same = curTab === 'tanks', from = curTab, was = addingTank; plusShut(); addingTank = true;
    if (!same) showTab('tanks'); else if (!was) { formStep(); renderTanks(); } dayBack = from === 'day';   // then you come back to Home
    window.scrollTo(0, 0); return;
  }
  let title, rows, extra = '', go;
  if (job === 'fed') {
    title = 'Which fish did you feed?'; go = 'Mark as fed';
    rows = fish.map(f => {
      const d = feeding(f), done = !d.auto && d.since === 0, ago = f.lastFed && d.since ? `last fed ${d.since === 1 ? 'yesterday' : daysTxt(d.since) + ' ago'}` : '';
      return {id: f.id, name: f.name, pic: lookNow(f), off: d.auto || done, on: !d.auto && !done && (curTab === 'fish' || curTab === 'breed' && here.f ? f.id === here.f : d.next === 'Today'),
        sub: d.auto ? 'Logged for you' : done ? 'Already fed today' : d.next === 'Today' ? 'Due today' + (ago && `, ${ago}`) : [d.every ? `Next feed ${d.next.toLowerCase()}` : 'No schedule', ago].filter(Boolean).join(', ')};
    });
  } else if (job === 'length') {
    title = 'Which fish did you measure?'; go = 'Save';
    rows = fish.map(f => { const l = lastLength(f); return {id: f.id, name: f.name, pic: lookNow(f), on: f.id === here.f, sub: guessed(f) ? `${fl(l.cm)}, a guess` : `${fl(l.cm)} on ${showDate(l.date)}`}; });
    extra = `<div class="plusmore"><label for="pl_size" id="pl_len">Length today (${unit})</label><input type="number" id="pl_size" min="0.5" step="0.1" inputmode="decimal"></div>`;
  } else {
    title = 'Which tank got new water?'; go = 'Save';
    rows = tanks.map(T => ({id: T.id, name: T.name, on: T.id === here.T, sub: waterLine(T)}));
    extra = `<div class="plusmore"><label for="pl_pct">How much, today</label><select id="pl_pct">${WATER_PCT.map(p => `<option value="${p}">About ${p}%</option>`).join('')}</select></div>`;
  }
  const can = rows.filter(r => !r.off); if (can.length === 1) can[0].on = true;
  const none = rows.length ? '' : fish.length ? 'None of your fish is in a tank yet. Choose one on My tanks first.' : 'Add your first fish, then you can log things for it here.';
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" data-job="${job}" novalidate onsubmit="plusSave(event)"><h2 id="pl_h">${rows.length ? title : 'Nothing to log yet'}</h2>${none ? `<p class="hint">${none}</p>` :
    `<div class="pluslist">${rows.map(r => `<label class="plusrow${r.off ? ' off' : ''}"><input type="${job === 'fed' ? 'checkbox' : 'radio'}" name="pl_pick" value="${r.id}"${r.on ? ' checked' : ''}${r.off ? ' disabled' : ''}>${r.pic ? smallFish(r.pic, 44) : plusPic('water')}<span><b>${esc(r.name)}</b><small>${r.sub}</small></span><i aria-hidden="true"></i></label>`).join('')}</div>${extra}<div class="hint" id="pl_msg" role="status"></div>`}
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">${none ? 'Close' : 'Cancel'}</button>${none ? `<button type="button" class="btn primary" onclick="${fish.length ? "plusShut(); showTab('tanks'); window.scrollTo(0, 0)" : "plusAsk('add')"}">${fish.length ? 'Go to My tanks' : 'Add a fish'}</button>` : `<button type="submit" class="btn primary" id="pl_go">${go}</button>`}</div></form>`;
  const dlg = $('plusov').firstElementChild; paintChipFish(dlg); dlg.focus({preventScroll: true}); if (none) return;
  dlg.querySelectorAll('[name="pl_pick"]').forEach(x => x.addEventListener('change', () => { plusPicked(); if (job === 'length' && phoneMQ.matches) $('pl_size').focus(); }));
  plusPicked(); const on = dlg.querySelector('input:checked'); if (on) on.closest('.plusrow').scrollIntoView({block: 'nearest'});
}
// The Move button on My tanks and My fish: which of your other tanks should this fish go to?
function moveAsk(fid, btn) {
  const f = DB.fish.find(x => x.id === fid), from = fishLink(f); if (!f || $('plusov')) return;
  const name = esc(f.name) + (f.count > 1 ? ` &times; ${f.count}` : ''), pic = `<span class="qpic" aria-hidden="true">${pixIcon(TAB_ICONS.tanks)}</span>`;
  const rows = ownTanks().filter(t => !from || t !== from.T).map(t => {
    const n = tankModel(t).gs.reduce((a, g) => a + g.n, 0), ok = tankModel({...t, fish: t.fish.concat({id: 'try', fishId: f.id})}).fits(0);
    return {id: t.id, name: esc(t.name), sub: `${esc(tn(tankFor(t)))} &middot; ${n ? n + ' fish' : 'empty'}${ok ? '' : ' &middot; <span class="late">too small</span>'}`};
  }).concat({id: '__new', name: 'A new tank', sub: 'Same size, you can change it'});
  plusMenu(); plusFrom = btn;
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" data-job="move" data-fish="${f.id}" novalidate onsubmit="plusSave(event)"><h2 id="pl_h">${from ? `Move ${name} to` : `Which tank is ${name} in?`}</h2><div class="pluslist">${rows.map(r => `<label class="plusrow"><input type="radio" name="pl_pick" value="${r.id}" onchange="plusPicked()">${pic}<span><b>${r.name}</b><small>${r.sub}</small></span><i aria-hidden="true"></i></label>`).join('')}</div><div class="hint" id="pl_msg" role="status"></div>
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="submit" class="btn primary" id="pl_go">${from ? 'Move' : 'Save'}</button></div></form>`;
  plusPicked(); $('plusov').firstElementChild.focus({preventScroll: true});
}
// The Add square on Home and My tanks: a new fish, or some of the ones you have already?
function homeAddAsk(tid, btn) {
  const T = ownTanks().find(t => t.id === tid), others = T ? ownFish().filter(f => (fishLink(f) || {}).T !== T) : []; if (!others.length) { homeAdd(tid); return; }
  if ($('plusov')) return;
  plusMenu(); plusFrom = btn;
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" data-job="into" data-tank="${T.id}" novalidate onsubmit="plusSave(event)"><h2 id="pl_h">Add fish to ${esc(T.name)}</h2>
    <button type="button" class="btn primary plusnew" onclick="plusShut(); homeAdd('${T.id}')">+ A new fish</button><p class="plusor">Or move one you have</p><div class="pluslist">${others.map(f => { const l = fishLink(f); return `<label class="plusrow"><input type="checkbox" name="pl_pick" value="${f.id}" onchange="plusPicked()">${smallFish(lookNow(f), 44)}<span><b>${esc(f.name)}</b><small>${l ? 'in ' + esc(l.T.name) : 'not in a tank yet'}</small></span><i aria-hidden="true"></i></label>`; }).join('')}</div><div class="hint" id="pl_msg" role="status"></div>
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="submit" class="btn primary" id="pl_go">Move here</button></div></form>`;
  const dlg = $('plusov').firstElementChild; paintChipFish(dlg); plusPicked(); dlg.focus({preventScroll: true});
}
// ----- On the tank itself: a button to add a fish, and three dots with the other things you can do -----
const dotsBtn = (go, name) => `<button type="button" class="sharebtn dotsbtn" onclick="${go}" aria-haspopup="menu" aria-label="More for ${esc(name)}" title="More">${icon('dots')}</button>`;
const tankExtras = T => `${isSample(T) ? '' : dotsBtn(`tankDots('${T.id}', this)`, T.name)}<button type="button" class="onfish" onclick="homeAddAsk('${T.id}', this)" aria-label="Add a fish to ${esc(T.name)}" title="Add a fish">${ADD_FISH}</button>`;
function dotsMenu(btn, items) {   // items: [icon, words, what it does]
  if ($('plusov')) return; const r = btn.getBoundingClientRect(); plusMenu(); plusFrom = btn;
  $('plusov').innerHTML = `<div class="dotpop" role="menu" tabindex="-1">${items.map(([pic, t], i) => `<button type="button" role="menuitem" data-i="${i}">${icon(pic)}${t}</button>`).join('')}</div>`; $('plusov').classList.add('clear');
  const e = $('plusov').firstElementChild, w = e.offsetWidth, h = e.offsetHeight; e.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.right - w))}px`; e.style.top = `${r.bottom + 8 + h < innerHeight - 10 ? r.bottom + 8 : Math.max(10, r.top - h - 8)}px`;
  e.onclick = ev => { const b = ev.target.closest('[data-i]'); if (b) { plusShut(); items[b.dataset.i][2](); } }; e.focus({preventScroll: true});
}
function fishDots(id, btn) {
  const f = DB.fish.find(x => x.id === id); if (!f) return;
  dotsMenu(btn, [['pen', 'Rename', () => nameAsk(f)], ['ruler', 'Log a length', () => homeLog(id)], ['fish', 'How many, and tank size', fishEdit], ['swap', fishLink(f) ? 'Move to another tank' : 'Choose a tank', () => moveAsk(id, document.querySelector('.dotsbtn'))]]);
}
function tankDots(id, btn) {
  if (id.startsWith('f:')) { const f = DB.fish.find(x => x.id === id.slice(2)); if (f) dotsMenu(btn, [['pen', 'Rename the fish', () => nameAsk(f)], ['swap', 'Choose a tank', () => moveAsk(f.id, document.querySelector('.dotsbtn'))]]); return; }
  const T = TDB.tanks.find(t => t.id === id), row = k => () => { if (curTab !== 'tanks' || homeSel !== id) openTank(id); if (k === 'set' && $('homeSet')) { $('ts_tank').scrollIntoView({block: 'nearest'}); $('ts_tank').focus({preventScroll: true}); return; } if (foldOpen !== k) tankFold(k); $('fold_' + k).scrollIntoView({block: 'start'}); window.scrollBy(0, -84); $('fold_' + k).focus({preventScroll: true}); }; if (!T) return;
  dotsMenu(btn, [['pen', 'Rename', () => nameAsk(T)], ['glass', 'Change the size', row('set')], ['drop', 'Water changes', row('water')]]);
}
// ----- Holding a fish under "In this tank", or a right click on it, shows what you can do with it -----
const HOLD = '#homeMore .hfish [data-f], #homeIn [data-f]'; let holdT = 0, holdAt = null, holdDone = false;   // holdDone: the finger that is still down has already done its job, so letting go must not open the fish
const holdOff = () => { clearTimeout(holdT); holdT = 0; };
function holdOpen(b) {
  holdOff(); if ($('plusov') || !b.isConnected) return; const id = b.dataset.f, f = DB.fish.find(x => x.id === id); if (!f) return; holdDone = true; if (navigator.vibrate && holdAt) navigator.vibrate(12);
  if (b.closest('#homeIn')) { b.nextElementSibling.click(); const e = document.querySelector('.dotpop'); if (e) e.style.left = `${Math.max(10, Math.min(innerWidth - e.offsetWidth - 10, b.getBoundingClientRect().left))}px`; return; }
  dotsMenu(b, [['pen', 'Rename', () => nameAsk(f)], ['ruler', 'Log a length', () => { plusMenu(); plusAsk('length', id); }], ['trash', 'Delete', () => delFish(false, id, b)], ...(ownFish().length > 1 ? [['check', 'Select more', () => delPick(id, b)]] : [])]);
  const e = document.querySelector('.dotpop'), r = b.getBoundingClientRect(); if (e) e.style.left = `${Math.max(10, Math.min(innerWidth - e.offsetWidth - 10, r.left))}px`;
}
document.addEventListener('pointerdown', e => { holdDone = false; holdOff(); const b = e.button === 0 && e.isPrimary && e.target.closest(HOLD); holdAt = b ? {x: e.clientX, y: e.clientY} : null; if (b) holdT = setTimeout(holdOpen, 480, b); });
document.addEventListener('pointermove', e => { if (holdT && Math.hypot(e.clientX - holdAt.x, e.clientY - holdAt.y) > 10) holdOff(); });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, holdOff)); document.addEventListener('scroll', holdOff, true);
document.addEventListener('contextmenu', e => { const b = e.target.closest(HOLD); if (b) { e.preventDefault(); holdOpen(b); } });
document.addEventListener('click', e => { if (holdDone && e.detail) { e.preventDefault(); e.stopPropagation(); } holdDone = false; }, true);   // it lands on whatever is under the finger by now
function nameAsk(o) {   // o: a fish or a tank
  if ($('plusov')) return; plusMenu(); plusFrom = document.querySelector('.dotsbtn');
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" novalidate><h2 id="pl_h">Rename ${esc(o.name)}</h2><input type="text" id="pl_name" maxlength="60" value="${esc(o.name)}" aria-label="New name">
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>`;
  $('plusov').firstElementChild.onsubmit = e => { e.preventDefault(); const v = $('pl_name').value; plusShut(); editName(o, v); }; $('pl_name').focus({preventScroll: true}); $('pl_name').select();
}
// ----- Deleting always asks first -----
function askSure(title, text, go, {btn = null, pic = '', more = ''} = {}) {   // more: something to choose, above the buttons
  if ($('plusov')) return; const from = btn || document.activeElement; plusMenu(); plusFrom = from;
  $('plusov').innerHTML = `<div class="sharedlg plusdlg suredlg" role="alertdialog" aria-modal="true" aria-labelledby="pl_h" aria-describedby="pl_msg" tabindex="-1"><span class="surepic" aria-hidden="true">${pic || icon('trash')}</span><h2 id="pl_h">${title}</h2><p id="pl_msg">Are you sure?${text ? ' ' + text : ''}</p>${more}
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="button" class="btn primary wipe" id="pl_go">Delete</button></div></div>`;
  const dlg = $('plusov').firstElementChild; paintChipFish(dlg); $('pl_go').onclick = () => { plusShut(); go(); }; dlg.focus({preventScroll: true});
}
function goneDraw(top) {   // after something was deleted, or put back
  syncTanks(); tkMem.fk = null; save(); saveT(); if (!infoOpen && !formOpen(curTab)) { drawTab(); if (top) window.scrollTo(0, 0); } navHTML = ''; navDraw();
}
const fishSum = fs => fs.reduce((n, f) => n + (f.count || 1), 0);
function dropFish(fs) {   // gone at once, with an Undo that puts everybody back where they were
  const was = fs.map(f => { const link = fishLink(f); return {f, i: DB.fish.indexOf(f), link, at: link ? link.T.fish.indexOf(link.e) : -1}; }).filter(x => x.i >= 0).sort((a, b) => a.i - b.i), sel = DB.sel, gone = was.some(x => x.f.id === sel), n = fishSum(fs), one = fs.length === 1 && fs[0].name; if (!was.length) return;
  const next = DB.fish.slice(DB.fish.findIndex(f => f.id === sel) + 1).concat(DB.fish.slice().reverse()).find(f => !fs.includes(f));   // the one after it, or else the last one left
  was.forEach(({f}) => { takeOut(f.id); if (homeSel === 'f:' + f.id) homeSel = null; }); DB.fish = DB.fish.filter(f => !fs.includes(f)); if (gone) DB.sel = next ? next.id : null; goneDraw(curTab === 'fish' && gone); if (isSample(fs[0])) return;
  toast(one ? `${one} is deleted` : `${n} fish are deleted`, 'Undo', () => {
    if (!hasOwn(DB.fish)) DB.fish = []; was.forEach(x => DB.fish.splice(x.i, 0, x.f)); if (gone) DB.sel = sel;
    was.filter(x => x.link).sort((a, b) => a.at - b.at).forEach(({link, at}) => { const T = TDB.tanks.find(t => t.id === link.T.id); if (T) T.fish.splice(at, 0, link.e); }); goneDraw(); toast(one ? `${one} is back` : `${n} fish are back`);
  });
}
function delFish(skip, id = DB.sel, btn) {   // skip: a sample goes without a question
  const f = DB.fish.find(x => x.id === id); if (!f) return;
  if (skip && isSample(f)) { dropFish([f]); return; }
  askSure(`Delete ${esc(f.name)}${f.count > 1 ? ` &times; ${f.count}` : ''}?`, `All ${f.count > 1 ? 'their' : 'its'} measurements go too.${mumOf(id) ? ' Her page on Breeding stays.' : ''}`, () => dropFish([f]), {btn, pic: smallFish(lookNow(f), 84)});
}
function delMany(ids, btn) {
  const fs = ownFish().filter(f => ids.includes(f.id)), names = fs.map(f => esc(f.name)); if (fs.length < 2) { if (fs.length) delFish(false, fs[0].id, btn); return; }
  const who = names.length > 6 ? `${names.slice(0, 5).join(', ')} and ${names.length - 5} more` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`, show = fs.length > 8 ? 7 : 8;
  askSure(`Delete these ${fishSum(fs)} fish?`, `This deletes ${who}, with all their measurements.${fs.some(f => mumOf(f.id)) ? ' Pages on Breeding stay.' : ''}`, () => dropFish(fs), {btn, pic: `<span class="surerow">${fs.slice(0, show).map(f => `<span class="hsq">${smallFish(lookNow(f), 54)}${f.count > 1 ? `<i>&times;${f.count}</i>` : ''}</span>`).join('')}${fs.length > show ? `<span class="hsq more">+${fs.length - show}</span>` : ''}</span>`});
}
// The trash can on My fish, and "Select more" when you hold a fish: a list of all your fish, by tank, to tick the ones to delete.
function delPick(id, btn) {   // id: the fish it was opened from, already ticked, with its tank at the top
  const all = ownFish(); if ($('plusov')) return; if (all.length < 2) { delFish(false, id, btn); return; }
  const mine = fishLink(all.find(f => f.id === id) || {}), sets = TDB.tanks.filter(T => !isSample(T)).sort((a, b) => (mine && b === mine.T) - (mine && a === mine.T)).map(T => ({name: esc(T.name), fs: T.fish.map(e => all.find(f => f.id === e.fishId)).filter(Boolean)}));
  const loose = {name: 'No tank yet', fs: all.filter(f => !fishLink(f))}; if (mine) sets.push(loose); else sets.unshift(loose);
  const row = (f, k) => `<label class="plusrow"><input type="checkbox" name="dl_pick" data-g="${k}" value="${f.id}"${f.id === id ? ' checked' : ''}>${smallFish(lookNow(f), 44)}<span><b>${esc(f.name)}${f.count > 1 ? ` &times;${f.count}` : ''}</b><small>${esc(plusSp(f.id).name)}, ${fl(fishNow(analyse(f)))}</small></span><i aria-hidden="true"></i></label>`;
  plusMenu(); plusFrom = btn;
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" novalidate><h2 id="pl_h">Which fish do you want to delete?</h2><div class="pluslist delist">${sets.filter(s => s.fs.length).map((s, k) => `<div class="dlset" role="group" aria-label="${s.name}">${s.fs.length > 1 ? `<label class="dlgroup"><b>${s.name}</b><small>All</small><input type="checkbox" data-all="${k}" aria-label="All fish in ${s.name}"><i aria-hidden="true"></i></label>` : `<p class="dlgroup"><b>${s.name}</b></p>`}${s.fs.map(f => row(f, k)).join('')}</div>`).join('')}</div>
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="submit" class="btn primary wipe" id="pl_go"></button></div></form>`;
  const dlg = $('plusov').firstElementChild, picks = () => [...dlg.querySelectorAll('[name="dl_pick"]:checked')].map(x => x.value), show = () => {
    const fs = all.filter(f => picks().includes(f.id)), n = fishSum(fs), go = $('pl_go'); go.disabled = !n; go.textContent = !n ? 'Delete' : fs.length === 1 && fs[0].name.length < 13 ? `Delete ${fs[0].name}` : `Delete ${n} fish`;
    dlg.querySelectorAll('[data-all]').forEach(a => { const x = [...dlg.querySelectorAll(`[data-g="${a.dataset.all}"]`)], on = x.filter(y => y.checked).length; a.checked = on === x.length; a.indeterminate = on > 0 && on < x.length; });
  };
  dlg.onchange = e => { const k = e.target.dataset.all; if (k) dlg.querySelectorAll(`[data-g="${k}"]`).forEach(x => { x.checked = e.target.checked; }); show(); };
  dlg.onsubmit = e => { e.preventDefault(); const ids = picks(); if (!ids.length) return; plusShut(); delMany(ids, btn); };
  show(); paintChipFish(dlg); dlg.focus({preventScroll: true});
}
function delTank(id = TDB.sel, btn) {   // its fish stay, unless you tick that they go too. One Undo brings everything back
  const T = TDB.tanks.find(t => t.id === id); if (!T || isSample(T)) return;
  const fs = T.fish.map(e => DB.fish.find(f => f.id === e.fishId)).filter(Boolean), n = fishSum(fs), show = fs.length > 8 ? 7 : 8, one = n === 1, stay = one ? 'The fish stays on My fish, without a tank.' : 'The fish stay on My fish, without a tank.';
  let too = false;
  askSure(`Delete ${esc(T.name)}?`, '', () => {
    const i = TDB.tanks.indexOf(T), fish = T.fish.slice(), sel = homeSel, spot = homeList.findIndex(x => x.T === T), was = homeList[spot]; if (i < 0) return;
    const gone = too ? fs.map(f => ({f, i: DB.fish.indexOf(f)})).filter(x => x.i >= 0).sort((a, b) => a.i - b.i) : [], fsel = DB.sel, lost = gone.some(x => x.f.id === fsel);
    TDB.tanks = TDB.tanks.filter(x => x !== T); if (TDB.sel === id) TDB.sel = TDB.tanks.length ? TDB.tanks[0].id : null; if (homeSel === id) homeSel = null; foldOpen = null;
    if (gone.length) { const next = DB.fish.slice(DB.fish.findIndex(f => f.id === fsel) + 1).concat(DB.fish.slice().reverse()).find(f => !gone.some(x => x.f === f)); DB.fish = DB.fish.filter(f => !gone.some(x => x.f === f)); if (lost) DB.sel = next ? next.id : null; }
    goneDraw(curTab === 'tanks' && sel === id || curTab === 'fish' && lost); const who = `${T.name}${gone.length ? ` and ${n} fish` : ''}`, many = gone.length ? 'are' : 'is';
    toast(`${who} ${many} deleted`, 'Undo', () => {
      if (gone.length) { if (!hasOwn(DB.fish)) DB.fish = []; gone.forEach(x => DB.fish.splice(x.i, 0, x.f)); if (lost) DB.sel = fsel; }
      if (!hasOwn(TDB.tanks)) TDB.tanks = []; T.fish = fish.filter(e => !e.fishId || DB.fish.some(f => f.id === e.fishId) && !fishLink({id: e.fishId})); TDB.tanks.splice(i, 0, T); if (was) homeList.splice(spot, 0, was); if (sel === id) homeSel = TDB.sel = id; goneDraw(); toast(`${who} ${many} back`);
    });
  }, {btn, pic: pixIcon(TAB_ICONS.tanks), more: !fs.length ? '' : `<label class="alsofish"><input type="checkbox" id="dt_too"><i aria-hidden="true"></i><span><b>Also delete the ${one ? '' : n + ' '}fish in it</b><small id="dt_say">${stay}</small></span><span class="surerow">${fs.slice(0, show).map(f => `<span class="hsq">${smallFish(lookNow(f), 40)}${f.count > 1 ? `<em>&times;${f.count}</em>` : ''}</span>`).join('')}${fs.length > show ? `<span class="hsq more">+${fs.length - show}</span>` : ''}</span></label>`});
  const box = $('dt_too'), go = $('pl_go'); if (!go) return; go.textContent = 'Delete tank';
  if (box) box.onchange = () => { too = box.checked; $('dt_say').textContent = too ? `All ${one ? 'its' : 'their'} measurements go too.${fs.some(f => mumOf(f.id)) ? ' Pages on Breeding stay.' : ''}` : stay; go.textContent = too ? `Delete tank and ${n} fish` : 'Delete tank'; };
}
function delHere(btn) { const T = homeList[homeIndex()].T; if (T.loose) delFish(false, T.id.slice(2), btn); else delTank(T.id, btn); }   // the trash can on My tanks
function moveSave(fid, tid) {
  const f = DB.fish.find(x => x.id === fid), here = (curTab === 'tanks' || curTab === 'day') && homeSel !== 'f:' + fid ? homeSel : null, was = fishLink(f), T = tid === '__new' ? newTank(`${f.name} tank`, f.tank, f.custom) : TDB.tanks.find(t => t.id === tid);
  putInTank(f, T); if (here) homeSel = here; tkMem.fk = null; save(); saveT();   // you stay on the tank you were looking at, unless this was the fish without one
  return `${f.name} ${was ? 'moved to' : 'is now in'} ${T.name}`;
}
const plusPicks = () => [...document.querySelectorAll('#plusov input:checked')].map(x => x.value);
function plusPicked() {   // the button and the box below the list follow what is ticked
  const job = $('plusov').firstElementChild.dataset.job, ids = plusPicks(); $('pl_go').disabled = !ids.length; $('pl_msg').textContent = '';
  if (job === 'fed') $('pl_go').textContent = ids.length > 1 ? `Mark ${ids.length} as fed` : 'Mark as fed';
  if (job === 'length' && ids.length) {
    $('pl_len').textContent = `${lenWord(plusSp(ids[0]))} today (${unit})`; const x = $('pl_size');
    if (tour && (!x.value || x.value === x.dataset.ex)) x.value = x.dataset.ex = tourLen(fishFacts(DB.fish.find(f => f.id === ids[0])).now);   // in the tour: about what it is now
  }
  if (job === 'water' && ids.length) {
    const p = waterPct(TDB.tanks.find(t => t.id === ids[0])), s = $('pl_pct');
    if (![...s.options].some(o => +o.value === p)) s.add(new Option(`About ${p}%`, p)); s.value = p;
  }
}
function plusSave(e) {
  e.preventDefault(); const job = $('plusov').firstElementChild.dataset.job, ids = plusPicks(), fid = $('plusov').firstElementChild.dataset.fish; if (!ids.length) return; let said;
  if (![fid, ...ids].every(id => !id || id === '__new' || DB.fish.concat(TDB.tanks).some(x => x.id === id))) { plusShut(); return; }   // deleted in the meantime
  if (job === 'move') said = moveSave(fid, ids[0]);
  else if (job === 'into') {
    const T = TDB.tanks.find(t => t.id === $('plusov').firstElementChild.dataset.tank), go = DB.fish.filter(f => ids.includes(f.id)); if (!T) { plusShut(); return; }
    go.forEach(f => putInTank(f, T)); tkMem.fk = null; save(); saveT(); said = go.length > 1 ? `${go.length} fish are now in ${T.name}` : `${go[0].name} is now in ${T.name}`;
  }
  else if (job === 'fed') {
    const fed = DB.fish.filter(f => ids.includes(f.id)); fed.forEach(f => { f.lastFed = todayISO(); }); save();
    said = fed.length > 1 ? `${fed.length} fish marked as fed` : `${fed[0].name} marked as fed`;
  } else if (job === 'length') {
    const f = DB.fish.find(x => x.id === ids[0]), size = parseFloat($('pl_size').value);
    if (!okLen(size)) { $('pl_msg').textContent = tooLong(size) ? LONG_MSG : 'Enter a length.'; $('pl_size').focus(); return; }
    setFishLength(f, toCm(size)); tkMem.fk = null; heroM = 0; save(); said = `Saved: ${f.name} is ${fl(toCm(size))}`;
  } else {
    const T = TDB.tanks.find(t => t.id === ids[0]); logWater(T, todayISO(), +$('pl_pct').value); said = `Water change saved for ${T.name}`;
  }
  plusShut(); toast(said);
  if (curTab !== 'buy') drawTab();
  if (job === 'fed') { if (curTab === 'day' || curTab === 'tanks' && !tmM && !addingTank) { if (homeFish(homeList[homeIndex()].M).some(f => ids.includes(f.id))) { feedTank(); playFed(); } } else if (curTab === 'fish' && ids.includes(DB.sel) && !adding) { feedHero(); playFed(); } }   // and they eat it
}

// ----- Share cards: a picture of a fish, a tank or a brood to send to friends -----
const SHARE_ART = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.700"/><circle cx="6" cy="12" r="2.700"/><circle cx="18" cy="19" r="2.700"/><path d="m8.400 10.600 7.200-4.200M8.400 13.400l7.200 4.200"/></svg>';
const SITE = 'mantamasa.github.io/fish-overgrow';   // the public address, printed on the card
const plain = html => { const el = document.createElement('textarea'); el.innerHTML = html; return el.value; };   // the page's text carries codes such as &ndash;
// Every card shares one look: the page's own tank inside a thick border with the address in it, like a real trading card. Dark or light, like the page.
// Measured in units: a card is 400 wide, and one unit is CARD.u dots of the picture, so the tank's 5-unit squares land on whole dots.
// kind picks the accent colour; num and moves[].val are the big figures; rank: 0 dot, 1 diamond, 2 star.
const CARD = {w: 1152, h: 1592, pad: 16, u: 2.8, rim: 15, base: 20};   // rim: the border; base: its bottom edge, a little taller so the address fits in it
const CARD_ACCENT = {fish: ['#ffb066', '#b9560f'], tank: ['#7cc4fa', '#0e62a3'], breed: ['#ff9fbe', '#ad2f60']};   // dark mode, light mode
const blendHex = (a, b, t) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); }).join('');
// The type in the top right corner of a card: a fish, a tank, or a fish egg for breeding. 24 x 24 squares, on water.
const TYPE_INK = {a: '#1c2730', b: '#ff9a3d', c: '#e8701c', d: '#ffb45c', e: '#ff8a2a', f: '#d65f12', g: '#fff', h: '#8b98a3', i: '#fff3dc', j: '#c9f0ff', k: '#7dd2f7', l: '#4fb2e6', m: '#3f9f55', n: '#57bf6c', o: '#2f8fce', p: '#6f5a3e', q: '#8d7350', r: '#a88a62', s: '#5e0b10', t: '#ff3a26', u: '#ec2a1e', v: '#ffc2a8', w: '#ffd9d2', x: '#bb1a18', y: '#f2602f', z: '#4a070c', A: '#8d0f14', B: '#ff5a2e'};
const TYPE_ART = {
  fish: ['........................', '........................', '........................', '........................', '............aaa.........', '...........abcba........', '..aa......abcbbca.......', '.acba.....acdddddaa.....', '.abbca..aadddddddddaa...', '.abcbbaaeeeeeeeeeeeeea..', '.acbbcbbeeeeeefeegaeea..', '..aacbbeeeeeefeeeaaeeea.', '...abbceeeeeefeeeeeeeea.', '..aabcbceeeeefeeeeeeeca.', '.abbcbbcceeeeefeeeeeca..', '.abcbbaaccccccccccccca..', '.acbba..aacccccccccaa...', '.abba.....abcccccaa.....', '..aa......abcaaaa.......', '..........aca...........', '...........a............', '........................', '........................', '........................'],
  tank: ['........................', '........................', '........................', '..aaaaaaaaaaaaaaaaaaaa..', '.ahhhhhhhhhhhhhhhhhhhha.', '.ahhhhhhhhhhhhhhhhhhhha.', '.aiiiiiiiiiiiiiiiiiiiia.', '.ajjjjjjjjjjjjjjjjjjjja.', '.akkkkkkkkkkkkkkkkkkkka.', '.akkkkkkkkkkkkkkkkkkkka.', '.akkkkkkkekkkeeekkkkkka.', '.alllmllleeleeeeellllla.', '.allnllllleeeeeaeelllla.', '.allmlllleelcccccllllla.', '.alllnlnlelllccclllllla.', '.aooommoooooooooooooooa.', '.aoonoonooooooooooooooa.', '.aoomoomooooooooooooooa.', '.apqrpqrpqrpqrpqrpqrpqa.', '.arpqrpqrpqrpqrpqrpqrpa.', '.aqrpqrpqrpqrpqrpqrpqra.', '..aaaaaaaaaaaaaaaaaaaa..', '........................', '........................'],
  breed: ['........................', '........ssssssss........', '......ssttttttttss......', '.....sttttuuuutttts.....', '....stvvuuuuuuuuutts....', '...stvvuuuuuuuuuuutts...', '..sttvuuuuuuuuwwuuutts..', '..stuuuuxxxxxwwwwuuuts..', '.sttuyuxxxxxwwzzwwuutts.', '.sttuuyxxAAAwwzzwwuutts.', '.stuuxyxAAAAAwwwwxuuuts.', '.stuuxxyAAAAAAwwxxuuuts.', '.sBuuxxAyyAAAAAAxxuuuBs.', '.sBuuxxAyAyAAAAAxxuuuBs.', '.sBBuxxyAAAyyAAxxxuuBBs.', '.sBBuuxxxAAAAyxxxuuuBBs.', '..sBuuuxxxxxxxxxuuuuBs..', '..sBBuuuxxxxxxxuuuuBBs..', '...sBBuuuuuuuuuuuuBBs...', '....sBBuuuuuuuuuuBBs....', '.....sBBBBuuuuBBBBs.....', '......ssBBBBBBBBss......', '........ssssssss........', '........................'],
};
const TYPE_SEA = ['#8fdcfb', '#6cc6f0', '#48abe0', '#2f8fce'];
// Draws one of the page's tank pictures (see LK in look.js) on a card at x, y. The page works out the colours, so a card always matches it.
function cardArt(c, k, x, y, W, H, o = {}) {
  const el = document.createElement('div'); el.className = 'lkart'; el.style.cssText = `position:fixed;left:-3000px;top:0;width:${W}px;height:${H}px`; el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${LK[k](W, H, o)}</svg>`; document.body.appendChild(el);
  const rgba = s => { const g = getComputedStyle(s), n = g.stopColor.match(/[\d.]+/g); return `rgba(${n.slice(0, 3)},${(n[3] === undefined ? 1 : +n[3]) * g.stopOpacity})`; };
  const put = (c, e) => {
    if (e.tagName === 'defs' || (k === 'lamp' && e.tagName === 'circle')) return;   // no bubbles behind the words on the card that is true to size
    const g = getComputedStyle(e), n = (a, or = 0) => e.hasAttribute(a) ? parseFloat(e.getAttribute(a)) : or, faint = +g.opacity;
    if (e.tagName === 'g' || e.tagName === 'svg') {   // a group that is see-through as a whole is drawn on its own first
      const at = (e.getAttribute('transform') || '').match(/translate\(([-\d.]+)[ ,]*([-\d.]+)?/), draw = q => { q.save(); if (at) q.translate(+at[1], +at[2] || 0); [...e.children].forEach(x => put(q, x)); q.restore(); };
      if (faint === 1) { draw(c); return; }
      const own = document.createElement('canvas'); own.width = c.canvas.width; own.height = c.canvas.height; const q = own.getContext('2d'); q.setTransform(c.getTransform()); draw(q);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha *= faint; c.drawImage(own, 0, 0); c.restore(); return;
    }
    const p = new Path2D(e.tagName === 'path' ? e.getAttribute('d') : undefined);
    if (e.tagName === 'rect') p.rect(n('x'), n('y'), n('width'), n('height')); if (e.tagName === 'circle') p.arc(n('cx'), n('cy'), n('r'), 0, 7);
    c.save(); c.globalAlpha *= faint;
    const id = (g.fill.match(/#([\w]+)["']?\)/) || [])[1];
    if (id) {
      const d = el.querySelector('#' + id), v = (a, or) => d.hasAttribute(a) ? +d.getAttribute(a) : or, b = e.getBBox(), f = d.tagName === 'radialGradient' ? c.createRadialGradient(v('cx', .5), v('cy', .5), 0, v('cx', .5), v('cy', .5), v('r', .5)) : c.createLinearGradient(v('x1', 0), v('y1', 0), v('x2', 1), v('y2', 0));
      [...d.children].forEach(s => f.addColorStop(+s.getAttribute('offset'), rgba(s))); c.save(); c.clip(p); c.translate(b.x, b.y); c.scale(b.width, b.height); c.fillStyle = f; c.fillRect(0, 0, 1, 1); c.restore();
    } else if (g.fill !== 'none') { c.globalAlpha *= g.fillOpacity; c.fillStyle = g.fill; c.fill(p); c.globalAlpha /= +g.fillOpacity || 1; }
    if (g.stroke !== 'none') { c.globalAlpha *= g.strokeOpacity; c.strokeStyle = g.stroke; c.lineWidth = parseFloat(g.strokeWidth); c.lineCap = g.strokeLinecap; c.stroke(p); }
    c.restore();
  };
  c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); put(c, el.firstElementChild); c.restore(); el.remove();
}
// big draws the "expanded art" card, true to size over a ruler. {id, cm, full, adult}: a fish in front of the shadow of its full-grown self. {scene}: a tank, drawn by scene and without a ruler, as its fish are not to scale.
// pill: the words on the orange label. school: that many of them instead of one. eggs: that many eggs above it
function shareCard({kind, stage, name, pre = '', num = '', unit: after = '', strip, sci = '', paint, moves, stats, no, rank, big}) {
  const cv = document.createElement('canvas'); cv.width = CARD.w; cv.height = CARD.h;
  const c = cv.getContext('2d'), root = getComputedStyle(document.documentElement), css = v => root.getPropertyValue('--' + v).trim(), font = getComputedStyle(document.body).fontFamily, light = document.documentElement.dataset.theme === 'light';
  const U = CARD.u, W = 400, H = (CARD.h - 2 * CARD.pad) / U, B = CARD.rim, L = B, R = W - B, T = B, Z = H - CARD.base, ink = css('ink'), soft = css('soft'), figure = CARD_ACCENT[kind][light ? 1 : 0];
  // ----- drawing helpers -----
  const box = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const shade = (v, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1), a = [...css(v).matchAll(/(#\w+)(?: (\d+)%)?/g)]; a.forEach((m, i) => g.addColorStop(m[2] ? m[2] / 100 : i / (a.length - 1), m[1])); return g; };
  const slab = (v, x, y, w, h) => { c.fillStyle = shade(v, x, y, x, y + h); c.fillRect(x, y, w, h); };
  const set = (z, o = {}) => { c.font = `${o.i ? 'italic ' : ''}${o.b || 800} ${z}px ${font}`; };
  const cut = (s, w) => { if (c.measureText(s).width <= w) return s; let t = s; while (t && c.measureText(t + '\u2026').width > w) t = t.slice(0, -1); return t.trimEnd() + '\u2026'; };
  // text that shrinks, then ends in dots, rather than running off the card
  const text = (s, x, y, size, col, o = {}) => {
    const w = o.w || 340; let z = size; set(z, o); while (c.measureText(s).width > w && z > size * .6) set(z -= .5, o);
    s = cut(s, w); c.fillStyle = col; c.textAlign = o.a || 'left'; c.fillText(s, x, y); return c.measureText(s).width;
  };
  const lines = (s, w, size, max) => {   // the words split into lines; whatever does not fit ends in dots
    set(size, {b: 600}); const out = ['']; s.split(' ').forEach(t => { const l = out[out.length - 1]; if (l && c.measureText(l + ' ' + t).width > w) out.push(t); else out[out.length - 1] = l ? l + ' ' + t : t; });
    if (out.length > max) out.splice(max - 1, out.length, out.slice(max - 1).join(' ')); return out.map(l => cut(l, w));
  };
  const squares = (art, x, y, k, col) => art.forEach((row, j) => [...row].forEach((q, i) => { const f = col(q, j); if (f) { c.fillStyle = f; c.fillRect(x + i * k, y + j * k, k, k); } }));
  const dot = v => Math.round(v * U) / U, icon = (pic, x, y) => squares(HABIT_ART[pic] || HABIT_ART.water, dot(x), dot(y), 5 / U, q => q !== '.' && HABIT_INK[q]);
  const TS = 96 / U, type = (x, y) => { c.save(); box(dot(x), dot(y), TS, TS, 9.5); c.clip(); squares(TYPE_ART[kind], dot(x), dot(y), 4 / U, (q, j) => TYPE_INK[q] || TYPE_SEA[Math.floor(j / 6)]); c.restore(); };
  const fish = (id, x, y, w, flip) => {   // x, y: its top left corner; w: width
    const b = spriteBox(id), h = w * b.h / b.w, bmp = fishBitmap(id, Math.min(Math.round(w * c.getTransform().a), b.w));
    c.save(); c.imageSmoothingEnabled = false; if (flip) { c.translate(2 * x + w, 0); c.scale(-1, 1); } c.drawImage(bmp, x, y, w, h); c.restore();
  };
  const move = (m, y) => {   // an icon, a title with its figure, and a line or two of words
    c.fillStyle = light ? '#1272bd17' : '#ffffff14'; box(L + 14, y, 40, 40, 12); c.fill(); icon(m.pic, L + 14 + (40 - 80 / U) / 2, y + (40 - 80 / U) / 2);
    const x = L + 65, end = R - 15, v = m.val ? text(m.val, end, y + 26.5, 18, figure, {a: 'right', w: 110}) + 10 : 0, w = lines(m.text, end - x - v, 11.5, 2), top = w.length < 2 ? y + 17.5 : y + 10.5;
    text(m.title, x, top, 15.5, ink, {w: end - x - v}); w.forEach((l, i) => text(l, x, top + 15 + i * 13.5, 11.5, soft, {b: 600, w: end - x - v}));
  };
  const foot = y => {   // small, along the bottom: the logo from the top of the page, and the card's number
    document.querySelectorAll('.brand .logo rect').forEach(el => { const n = a => el.getAttribute(a) * 2 / U; c.fillStyle = getComputedStyle(el).fill; c.fillRect(dot(L + 14) + n('x'), dot(y) + n('y'), n('width'), n('height')); });
    text('TankGrowth', L + 34, y + 10.5, 11, ink);
    const x = R - 20, m = y + 6.8; c.fillStyle = figure; c.beginPath();
    if (rank === 2) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.3 : 5.6; c.lineTo(x + Math.cos(a) * r, m + Math.sin(a) * r); }
    else if (rank === 1) [[0, -5], [5, 0], [0, 5], [-5, 0]].forEach(([a, b]) => c.lineTo(x + a, m + b)); else c.arc(x, m, 3.6, 0, 7);
    c.fill(); text(no, x - 10, y + 10.5, 11, ink, {a: 'right', b: 700});
  };
  // ----- the border, with the address along the bottom -----
  c.fillStyle = light ? '#d9e7f2' : '#060d18'; c.fillRect(0, 0, CARD.w, CARD.h); c.translate(CARD.pad, CARD.pad); c.scale(U, U);
  box(0, 0, W, H, 22); c.fillStyle = light ? '#dce7f0' : '#8fa9c2'; c.fill(); box(.75, .75, W - 1.5, H - 1.5, 21.5); c.strokeStyle = light ? '#a3bdd2' : '#c3d6e8'; c.lineWidth = 1.5; c.stroke();
  text(SITE, W / 2, (Z + H) / 2 + 3.6, 10.5, light ? '#3d5970' : '#0f2740', {a: 'center', b: 700});
  c.save(); box(L, T, R - L, Z - T, 9); c.clip(); c.fillStyle = css('bg'); c.fillRect(L, T, W, H);
  if (big) {   // ----- expanded art: the tank fills the card, down to the ruler when it is true to size (big.scene is not) -----
    const w = R - L, top = T, end = T + (big.scene ? 382 : 350), g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    [...css('water').matchAll(/(#\w+) (\d+)/g)].forEach(m => g.addColorStop(m[2] / 100, m[1])); c.save(); c.beginPath(); c.rect(L, top, w, end - top); c.clip(); c.translate(L + w * .58, top + (end - top) * .38); c.scale(w * 1.2, (end - top) * .95); c.fillStyle = g; c.fillRect(-2, -2, 4, 4); c.restore();
    cardArt(c, 'lamp', L, top, w, end - top, {rays: {y: -24, x0: w * .1, x1: w * .9, to: end - top}});   // the lamp hangs just above the card
    { const g = c.createLinearGradient(0, top, 0, top + 46); g.addColorStop(0, '#fff3d6'); g.addColorStop(.16, '#fff3d699'); g.addColorStop(.5, '#e8f4ff33'); g.addColorStop(1, '#e8f4ff00'); c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(L, top, w, 46); c.restore(); }
    let k, label = big.pill;
    if (big.scene) { c.save(); c.beginPath(); c.rect(L, top, w, end - top); c.clip(); c.translate(L, top); big.scene({c, fish, w, h: end - top, text, set}); c.restore(); }
    else {
      const done = big.cm >= big.full * .85, me = spriteBox(big.id), him = spriteBox(big.adult), cm = drawnCm(big.id, big.cm), full = drawnCm(big.adult, big.full), mid = T + 206;
      k = done && !big.school ? Math.min(328 / cm, 195 * me.w / me.h / cm) : Math.min(346 / full, 205 * him.w / him.h / full); label = label || (done ? 'Full grown' : `Full grown, ${fl(big.full)}`);   // k: units for each cm
      if (!done && !big.eggs) {
        const bw = full * k, bh = bw * him.h / him.w, bmp = fishBitmap(big.adult, Math.min(Math.round(bw * U), him.w)), s = document.createElement('canvas'); s.width = bmp.width; s.height = bmp.height;
        const q = s.getContext('2d'); q.drawImage(bmp, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, s.width, s.height);
        c.save(); c.globalAlpha = .3; c.imageSmoothingEnabled = false; c.drawImage(s, (W - bw) / 2, mid - bh / 2, bw, bh); c.restore();
      }
      const fw = Math.max(9, cm * k), fh = fw * me.h / me.w;
      if (big.school) scatter(big.school, fw, fh, w - 28, 158).forEach((p, i) => fish(big.id, L + 14 + p.x, T + 124 + p.y, fw * (.9 + lkR(i + 30) * .1), lkR(i + 70) > .6));
      else fish(big.id, (W - fw) / 2, mid - fh / 2 + (big.eggs ? 34 : 0), fw);
      if (big.eggs) {   // about a millimetre each, in a raft of bubbles
        const ball = (px, y, r, rim, fill) => { c.fillStyle = rim; c.beginPath(); c.arc(px, y, r, 0, 7); c.fill(); c.fillStyle = fill; c.beginPath(); c.arc(px, y, r * .72, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(px - r * .25, y - r * .25, r * .24, 0, 7); c.fill(); }, e = Math.max(3, .06 * k);
        for (let i = 0; i < 74; i++) ball(W / 2 + (lkR(i) - .5) * 196 * (1 - (i % 4) * .17), T + 124 + (i % 4) * 6 + lkR(i + 200) * 4, 4 + lkR(i + 90) * 2.6, '#4c9fd2', '#d8f1fd');
        for (let i = 0; i < Math.min(26, big.eggs); i++) ball(W / 2 + (lkR(i + 400) - .5) * 130, T + 131 + lkR(i + 300) * 17, e, '#c98a2b', '#ffd36b');
      }
    }
    const pill = (s, right, y, h, size, bg, col) => { set(size); const pw = c.measureText(s).width + size * 1.4; box(right - pw, y, pw, h, h / 2); c.fillStyle = bg; c.fill(); text(s, right - pw / 2, y + h / 2 + size * .36, size, col, {a: 'center'}); return pw; };
    const top3 = [pre, num, after].filter(Boolean).join(' '), pw = top3 ? pill(top3, R - 12, T + 38, 30, 17.5, '#ffffffeb', '#0f2740') : 0; type(R - 12 - TS, T + (top3 ? 75 : 40));
    c.save(); c.shadowColor = '#06305acc'; c.shadowBlur = 8 * U; c.shadowOffsetY = 2 * U; text(stage, L + 14, T + 48, 14, '#fff', {b: 700}); text(name, L + 14, T + 80, 33, '#fff', {w: w - 40 - Math.max(pw, TS)}); text(strip, L + 14, T + 100, 14, '#fff', {b: 700, w: w - 90}); c.restore();
    pill(label, R - 12, end - 35, 23, 13, css('or'), '#331500');
    if (!big.scene) {   // the ruler: how much of the tank is one step
    slab('frameh', L, end, w, 32); const per = unit === 'cm' ? 1 : 2.54, len = w / k / per, [st, maj] = (unit === 'cm' ? [[4, .5, 1], [13, 1, 2], [26, 1, 5], [50, 2, 10], [95, 5, 20], [240, 5, 50], [1e9, 10, 100]] : [[4, .25, 1], [13, .5, 2], [26, 1, 5], [60, 2, 10], [1e9, 5, 20]]).find(q => len <= q[0]).slice(1);
    for (let i = 0; i * st <= len; i++) { const v = i * st, m = Math.abs(v / maj - Math.round(v / maj)) < .01, x = L + v * per * k; c.globalAlpha = m ? .9 : .5; c.fillStyle = ink; c.fillRect(x, end, m ? 2 : 1.5, m ? 14 : 7); c.globalAlpha = 1; if (m && x < R - 84) text(String(Math.round(v)), i ? x + 1 : L + 5, end + 27, 13, ink, {a: i ? 'center' : 'left'}); }
    text(`${len < 10 ? len.toFixed(1).replace('.0', '') : Math.round(len)} ${unit}`, R - 7, end + 27, 13, ink, {a: 'right'});
    }
    move(moves[0], T + 393); move(moves[1], T + 440);
  } else {   // ----- looking in: the lid, the tank under its light, and the facts -----
    const t = T + 56, h = 245, e = t + h; slab('hood', L, T, R - L, 56); type(R - 13 - TS, T + (56 - TS) / 2);
    let right = R - 22 - TS; if (num !== '') { if (after) right -= text(after, right, T + 36.7, 14.5, ink, {a: 'right', b: 700, w: 60}) + 5; right -= text(num, right, T + 36.7, 26, ink, {a: 'right', w: 130}) + 5; if (pre) right -= text(pre, right, T + 36.7, 14.5, ink, {a: 'right', b: 700, w: 60}) + 5; }
    text(stage, L + 14, T + 21.4, 12.5, soft, {b: 700}); text(name, L + 14, T + 43, 23, ink, {w: right - L - 26});
    cardArt(c, 'look', L, t, R - L, h, {rays: {y: 5, x0: 42, x1: R - L - 42}});   // straight from the lamp drawn below
    c.save(); c.beginPath(); c.rect(L, t, R - L, h); c.clip(); c.shadowColor = '#ffeec1cc'; c.shadowBlur = 16 * U; c.shadowOffsetY = 3 * U; box(L + 40, t - 6, R - L - 80, 12, 6); c.fillStyle = '#fff6df'; c.fill(); c.restore();
    // paint() works in a tank 696 high, with the sand starting at 613
    const s = (h - 14) / 696; c.save(); c.beginPath(); c.rect(L, t, R - L, h); c.clip(); c.translate(L, t + 10); c.scale(s, s); paint({c, box, fish, s: s * U, light, tw: (R - L) / s, floor: 613}); c.restore();
    [L, R - 6].forEach(x => { c.fillStyle = shade('frame', x, 0, x + 6, 0); c.fillRect(x, t, 6, h); });
    slab('frameh', L, e, R - L, 25); set(13, {b: 700}); let z = 13; const both = () => { set(z, {b: 700}); const a = c.measureText(strip + (sci ? ' \u00b7 ' : '')).width; set(z, {b: 600, i: 1}); return [a, sci ? c.measureText(sci).width : 0]; }; let [a, b] = both(); while (a + b > R - L - 24 && z > 9) { z -= .25; [a, b] = both(); }
    text(strip + (sci ? ' \u00b7 ' : ''), (W - a - b) / 2, e + 17, z, ink, {b: 700}); if (sci) text(sci, (W - a - b) / 2 + a, e + 17, z, ink, {b: 600, i: 1});
    move(moves[0], e + 35); move(moves[1], e + 82);
    stats.forEach(([k, v], i) => { const w = (R - L - 26 - 14) / 3, x = L + 13 + i * (w + 7), y = e + 131; box(x, y, w, 40, 12); c.fillStyle = css('door'); c.fill(); c.strokeStyle = css('cabl'); c.lineWidth = 1.5; c.stroke(); text(k, x + w / 2, y + 15, 11, soft, {a: 'center', b: 700, w: w - 8}); text(v, x + w / 2, y + 32, 15, ink, {a: 'center', w: w - 10}); });
  }
  foot(Z - 24); c.restore();
  box(L, T, R - L, Z - T, 9); c.strokeStyle = light ? '#8fb0c9' : '#0006'; c.lineWidth = 1.5; c.stroke();
  return cv;
}
// n spots for things of w1 by h1 in a space of w by h. Each one takes the emptiest of many, so none hide each other; always the same ones.
function scatter(n, w1, h1, w, h) {
  const spots = []; let seed = 1;
  for (let i = 0; i < n; i++) { let best = null, far = -1; for (let j = 0; j < 80; j++) { const q = {x: lkR(seed++) * Math.max(0, w - w1), y: lkR(seed++) * Math.max(0, h - h1)}, d = Math.min(1e9, ...spots.map(p => Math.hypot((p.x - q.x) / 1.8, p.y - q.y))); if (d > far) { far = d; best = q; } } spots.push(best); }
  return spots;
}
const cardNo = id => `${String(SP.findIndex(s => s.id === id) + 1).padStart(3, '0')}/${String(SP.length).padStart(3, '0')}`;
const span = (a, b, end = '') => (a === b ? `${a}` : `${a}\u2013${b}`) + end;
const cardRank = cm => cm >= 60 ? 2 : cm >= 20 ? 1 : 0;
const lower = t => t.charAt(0).toLowerCase() + t.slice(1);
// The habit that says most about a fish. Without one of these, the first that has no measurements in it.
const SIGNATURE = ['Venomous tail', 'Digs', 'Escape artist', 'Night feeder', 'Never just two', 'Keep one', 'Small mouth', 'Bubble nests', 'Eats snails', 'Eats small fish', 'Eats tiny fish', 'Greedy'];
function habitMove(id) {
  const all = CARE[id].habits, h = SIGNATURE.map(t => all.find(x => x[0] === t)).find(Boolean) || all.find(x => !/\d/.test(x[1])) || all[0];
  return {pic: HABIT_PIC[h[0]], title: h[0], text: noteTxt(h[1]).replace(/\.?$/, '.')};
}
function growthCard(f, size) {   // a fish: its size now, how much it has grown, and what it is like. size: the "true to size" card
  const F = fishFacts(f), {A, sp, now, last} = F, care = CARE[sp.id], many = f.count > 1, adult = Math.max(now, A.map.Linf);
  const grown = now - A.L0 > .05 && fl(now) !== fl(A.L0) && A.eNow * 365 >= 1, sure = last ? now === last.L : A.eNow * 365 < 1, look = iconOf(sp, now, f.sex === 'mix' ? '' : f.sex), b = spriteBox(look), [num, u] = fl(now).split(' ');
  const months = A.eNow * 12, time = months < 2 ? daysTxt(Math.max(1, Math.round(A.eNow * 365.25))).replace(/^(\d+) days$/, (t, d) => d >= 14 ? `${Math.round(d / 7)} weeks` : t) : monthWords(months), done = now >= adult * .85;
  return shareCard({kind: 'fish', big: size && {id: look, cm: now, full: adult, adult: iconOf(sp, adult, f.sex === 'mix' ? '' : f.sex)}, stage: /^fry/.test(look) ? 'Fry' : done ? 'Adult' : now < adult * .25 ? 'Baby' : 'Growing', name: f.name.replace(/ \(sample\)$/, '') + (many ? ` \u00d7 ${f.count}` : ''),
    pre: sure ? '' : '\u2248', num, unit: u, strip: kindOf(sp, f.sex), sci: sp.scientific_name,
    paint: ({fish, s, tw, floor}) => {   // whole screen pixels for each pixel of the drawing, so its squares stay even
      const w = Math.max(1, Math.floor(Math.min(tw * .8, 470 * b.w / b.h) * s / b.w)) * b.w / s, h = w * b.h / b.w; fish(look, (tw - w) / 2, (floor - h) / 2 + 6, w);
    },
    moves: [grown && !(done && now - A.L0 < adult * .05) ? {pic: 'space', title: 'Growth spurt', val: '+' + fl(now - A.L0), text: `From ${fl(A.L0).split(' ')[0]} to ${fl(now)} in ${time}.`}
      : done ? {pic: 'space', title: 'All grown up', text: 'About as big as it is likely to get.'} : {pic: 'space', title: 'Just getting started', val: '+' + fl(adult - now), text: 'Can still grow this much.'}, habitMove(sp.id)],
    stats: [['Water', span(...care.temp, ' \u00b0C')], ['pH', span(...care.ph)], [isDisc(sp) ? 'Adult width' : 'Adult', `\u2248 ${fl(adult)}`]],
    no: cardNo(sp.id), rank: cardRank(sp.L_inf_cm)});
}
// Everyone in the tank, drawn to scale with each other in one to four rows, whichever shows them biggest.
// size: the "expanded art" card. Not to scale, or a small fish in a big tank could hardly be seen: a big fish is still drawn bigger, and its name and length are next to it.
function tankScene(M) {
  return ({c, fish, w, h, text, set}) => {
    const foot = h - 36, top = 106, total = M.gs.reduce((a, g) => a + g.n, 0), most = Math.max(...M.gs.map(g => g.at(0))), list = [], tag = 29;   // tag: the height of the two lines of words
    for (let k = 0; list.length < 12 && M.gs.some(g => g.n > k); k++) M.gs.forEach((g, i) => { const n = total > 12 ? Math.max(1, Math.floor(g.n * 12 / total)) : g.n; if (k < n && list.length < 12) list.push({g, k}); });
    list.forEach((f, i) => {
      const g = f.g, cm = g.at(0); f.id = iconOf(g.sp, cm, g.sex === 'mix' ? (f.k % 2 ? 'm' : 'f') : g.sex); f.b = spriteBox(f.id); f.i = i; f.disc = isDisc(g.sp); f.len = fl(cm) + wideWord(g.sp); f.name = g.name.replace(/ \(sample\)$/, ''); f.part = Math.sqrt(cm / most);
      set(13); const a = c.measureText(f.name).width + 4; set(11.5, {b: 700}); f.words = Math.max(Math.min(a, 100), c.measureText(f.len).width + 4);   // a longer name gets as much room as its fish
    });
    const clear = () => list.every((a, i) => a.x >= 6 && a.x + a.w <= w - 6 && a.y >= top && a.y + a.h <= foot + 4 && list.every((b, j) => j <= i || a.x + a.w + 3 < b.x || b.x + b.w + 3 < a.x || a.y + a.h < b.y || b.y + b.h < a.y));
    for (let z = 1; z > .1; z -= .03) {   // as big as they can be without touching
      list.forEach(f => { const r = f.b.h / f.b.w, long = (list.length < 2 ? 300 : 190) * z * f.part; f.fw = long / Math.sqrt(Math.max(1, r * 2)); f.w = Math.max(f.fw, f.words); f.h = f.fw * r + tag; });
      tankSpots(list, w, foot + 34, top, null, {}); if (clear()) break;
    }
    list.forEach(f => {   // the words go under a fish, and above a ray, which lies on the sand
      const x = f.x + f.w / 2, y = f.disc ? f.y + 11 : f.y + f.h - tag + 13; fish(f.id, x - f.fw / 2, f.disc ? f.y + tag : f.y, f.fw);
      c.save(); c.shadowColor = '#04203cdd'; c.shadowBlur = 12; c.shadowOffsetY = 2; text(f.name, x, y, 13, '#fff', {a: 'center', w: f.w}); text(f.len, x, y + 12.5, 11.5, '#d5ebfc', {a: 'center', b: 700}); c.restore();
    });
  };
}
function tankCard(T, M, size) {
  const all = []; M.gs.forEach(g => { for (let k = 0; k < g.n && k < 30; k++) { const id = iconOf(g.sp, g.at(0), g.sex === 'mix' ? (k % 2 ? 'm' : 'f') : g.sex), b = spriteBox(id); all.push({id, k, cm: drawnCm(id, g.at(0)), r: b.h / b.w}); } });
  const show = all.sort((a, b) => a.k - b.k || b.cm - a.cm).slice(0, 14).sort((a, b) => b.cm - a.cm), n = M.gs.reduce((a, g) => a + g.n, 0), used = Math.round(100 * M.need(0).vol / M.tank.gal), kinds = new Set(M.gs.map(g => g.sp.id)).size;
  const called = g => g.name.replace(/ \(sample\)$/, ''), names = M.gs.map(g => `${called(g)}${g.n > 1 ? `\u00a0\u00d7\u00a0${g.n}` : ''}`), big = M.gs.slice().sort((a, b) => b.at(0) - a.at(0))[0], [num, u] = volTxt(M.tank.gal).split(' '), w = waterState(T), o = M.outgrown;
  // the water that suits all of them, if there is any
  const lo = Math.max(...M.gs.map(g => CARE[g.sp.id].temp[0])), hi = Math.min(...M.gs.map(g => CARE[g.sp.id].temp[1]));
  const water = w.last ? {pic: 'water', title: 'Water change', val: w.last.pct + '%', text: `Last done ${w.since ? daysTxt(w.since) + ' ago' : 'today'}. Repeats every ${w.every === 1 ? 'day' : daysTxt(w.every)}.`}
    : !n ? {pic: 'water', title: 'Fresh start', text: 'Clean water and all the room in the world.'}
    : o === null ? {pic: 'space', title: 'Room to grow', text: 'Should be big enough for years to come.'} : o <= 0 ? {pic: 'space', title: 'Tight fit', text: 'Time for a bigger tank.'} : {pic: 'space', title: 'Room to grow', val: monthWords(Math.max(1, o)), text: `Big enough until around ${dateAt(o)}.`};
  return shareCard({kind: 'tank', big: size && {scene: tankScene(M), pill: !n ? 'Ready for fish' : o === null ? 'Room for life' : o <= 0 ? 'Too small already' : w.last ? `Big enough until ${dateAt(o)}` : `${used}% of the room used`}, stage: 'Tank', name: T.name.replace(/ \(sample data\)$/, ''), num, unit: u, strip: `${n ? `${n} fish  \u00b7  ${kinds > 1 ? `${kinds} species` : big.sp.name}` : 'No fish yet'}  \u00b7  ${tkDims(M.tank)}`,
    moves: [n === 1 ? {pic: 'fry', title: 'Home alone', text: `Just ${called(big)}${big.linked ? ', a fish with its own place' : ''}.`} : n ? {pic: 'fry', title: 'Residents', val: `\u00d7 ${n}`, text: joinNames(names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names) + '.'} : {pic: 'fry', title: 'Room for rent', text: 'Waiting for its first fish.'}, water],
    stats: [['Room used', !n ? '0%' : used > 100 ? 'over 100%' : used + '%'], ['Water', n && lo <= hi ? span(lo, hi, ' \u00b0C') : '\u2013'], ['Biggest', n ? fl(big.at(0)) : '\u2013']],
    no: 'My tank', rank: M.tank.gal >= 150 ? 2 : M.tank.gal >= 40 ? 1 : 0,
    paint: ({fish, tw, floor}) => {
      if (!show.length) return;
      const W = tw - 70, H = floor - 50, px = (x, s) => Math.max(30, x.cm * s); let best = null;
      for (let R = 1; R <= Math.min(4, show.length); R++) {
        const rows = Array.from({length: R}, () => ({fish: [], w: 0, h: 0}));
        show.forEach(x => { const r = rows.slice().sort((a, b) => a.w - b.w)[0]; r.fish.push(x); r.w += x.cm; r.h = Math.max(r.h, x.cm * x.r); });
        const s = Math.min(W * .86 / Math.max(...rows.map(r => r.w)), H * .84 / rows.reduce((a, r) => a + r.h, 0)); if (!best || s > best.s) best = {rows, s};
      }
      const {rows, s} = best; rows.sort((a, b) => a.h - b.h);   // small ones higher up
      const free = (H - rows.reduce((a, r) => a + r.h * s, 0)) / rows.length; let y = 34;
      rows.forEach((r, ri) => {
        const gap = Math.max(0, W - r.fish.reduce((a, x) => a + px(x, s), 0)) / (r.fish.length + 1), nudge = rows.length < 2 ? 0 : (ri % 2 ? -.35 : .35) * gap, mid = y + (r.h * s + free) / 2; let x = 35 + gap + nudge;
        r.fish.forEach((f, i) => { const w = px(f, s); fish(f.id, x, mid - w * f.r / 2 + (r.fish.length > 1 ? (i % 2 ? 1 : -1) * free * .16 : 0), w); x += w + gap; });
        y += r.h * s + free;
      });
    }});
}
HABIT_ART.eggs = ['................', '................', '...kkk....kkk...', '..kwyyk..kwyyk..', '..kyyok..kyyok..', '..kyook..kyook..', '...kkk....kkk...', '......kkk.......', '.....kwyyk......', '.....kyyok......', '.....kyook......', '......kkk.......', '................', '.b..b...b...b..b', 'bBbbBb.bBb.bBbbB', '................'];
// Breeding: the brood when that is what's on screen, or else the mother and when she is due.
const showsFry = f => f.births.length > 0 && (!!f.fryOnly || layers(lbSpecies(f.speciesId)) || breedTab === 'fry'), cardBrood = f => breedTab === 'fry' ? curBrood(f) : byDate(f.births).pop();
function breedCard(f, size) {   // size: the "expanded art" card
  const sp = lbSpecies(f.speciesId), full = SP.find(s => s.id === sp.id), last = cardBrood(f), name = f.name.replace(/ \(sample\)$/, ''), eggs = layers(sp), day = d => plain(dateRange(d, d)).replace(/, \d{4}$/, '');
  const rnd = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); }, temp = ['Water', span(...sp.temp_c, ' \u00b0C')], base = {kind: 'breed', no: cardNo(sp.id), rank: cardRank(full.L_inf_cm)};
  const boxOf = ({c, box, light}, x, y, w, h, k) => {   // the clear breeder box, hung from the rim; k: how big its parts are drawn
    c.save(); c.fillStyle = light ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.1)'; box(x, y, w, h, 22 * k); c.fill(); c.strokeStyle = light ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.55)'; c.lineWidth = (light ? 7 : 5) * k; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(x + w * .62, y + 6); c.lineTo(x + w * .78, y + 6); c.lineTo(x + w * .66, y + h - 6); c.lineTo(x + w * .5, y + h - 6); c.fill();
    c.fillStyle = 'rgba(4,18,38,.38)'; for (let i = x + 26 * k; i < x + w - 30 * k; i += 26 * k) c.fillRect(i, y + h - 34 * k, 10 * k, 20 * k);
    c.fillStyle = light ? '#ffffff' : '#c3dcf1'; box(x - 14 * k, y - 10 * k, w + 28 * k, 22 * k, 8 * k); c.fill(); [x + 40 * k, x + w - 100 * k].forEach(a => { box(a, y - 30 * k, 60 * k, 52 * k, 10 * k); c.fill(); }); c.restore();
  };
  // each one takes the emptiest of many spots, so none hide each other
  const school = ({fish}, id, n, size, x, y, w, h) => {
    const b = spriteBox(id), spots = []; let seed = 1;
    for (let i = 0; i < n; i++) { let best = null, far = -1;
      for (let j = 0; j < 80; j++) { const q = {x: rnd(seed++) * (w - size), y: rnd(seed++) * (h - size * b.h / b.w)}, d = Math.min(1e9, ...spots.map(p => Math.hypot((p.x - q.x) / 1.8, p.y - q.y))); if (d > far) { far = d; best = q; } }
      spots.push(best); }
    spots.forEach((p, i) => fish(id, x + p.x, y + p.y, size * (.86 + rnd(i + 30) * .14), rnd(i + 70) > .6));
  };
  if (showsFry(f)) {
    const m = fryModel(f, last), id = fryPic(f, m), n = Math.min(14, drawnCount(last)), inNest = eggs && m.age < sp.hatch_days[0], born = day(m.born), safe = !m.never && m.p50 <= m.age, males = eggs && m.age >= sp.separate_weeks[0] * 7;
    const [num, pre] = m.age < 14 ? [m.age, 'day'] : m.age < 112 ? [Math.round(m.age / 7), 'week'] : [Math.round(m.age / 30.44), 'month'];
    return shareCard({...base, big: size && (inNest ? {id: sp.id, cm: sp.adult_cm, full: sp.adult_cm, adult: sp.id, eggs: Math.max(8, drawnCount(last)), pill: 'Eggs in the nest'} : {id, cm: m.now, full: sp.adult_cm, adult: sp.id, school: n}), stage: inNest ? 'Eggs' : 'Fry', name: f.fryOnly ? name : last.name || `${name}'s ${inNest ? 'eggs' : 'fry'}`, pre, num: String(num), strip: sp.name, sci: full.scientific_name,
      moves: [{pic: inNest ? 'eggs' : 'fry', title: inNest ? 'Eggs in the nest' : 'New brood', val: last.count ? `\u00d7 ${last.count}` : '', text: inNest ? `Laid ${born}. They hatch in a day or two.` : `${eggs ? 'Spawned' : 'Born'} ${born}, ${m.age ? ageWords(m.age) + ' ago' : 'today'}.`},
        inNest ? {pic: 'bubbles', title: 'Bubble nest', text: 'The father looks after the eggs.'} : {pic: 'space', title: 'Growing up', val: `\u2248 ${fl(m.now)}`, text: eggs ? (males ? 'Young males need their own space now.' : `Young males need their own space around ${day(addDays(m.born, sp.separate_weeks[0] * 7))}.`)
          : safe ? 'Big enough to swim with the adults.' : `Safe with the bigger fish at about ${fl(m.safe)}.`}],
      stats: [[inNest ? 'Eggs' : 'Fry', last.count != null ? String(last.count) : '\u2013'], temp, ['Adult', `\u2248 ${fl(sp.adult_cm)}`]],
      paint: k => {
        const {tw, floor} = k, size = 84 + 74 * Math.min(1, m.now / (m.safe || sp.adult_cm));
        if (inNest) {   // eggs in a raft of bubbles at the surface, and the father under it
          const {c, fish, s} = k, g = 6 / s, x0 = Math.round(tw / 2 / g) * g;
          const ball = (x, y, r, rim, fill, shine) => {   // a round pixel bubble (or egg) with a dark rim and a highlight
            for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d > r * r + r * .6) continue; c.fillStyle = d > (r - 1) * r ? rim : i < 0 && j < 0 && d <= 2 ? shine : fill; c.fillRect(x0 + (x + i) * g, (y + j) * g, g + .3, g + .3); }
          };
          [[-36, 36, 5, 7], [-29, 29, 9, 6], [-20, 20, 13, 6]].forEach(([from, to, y, gap], row) => { for (let x = from, i = 0; x <= to; x += gap, i++) ball(x + Math.round(rnd(i + row * 20) * 2), y + Math.round(rnd(i + row * 31 + 7) * 2) - 1, rnd(i * 3 + row) > .45 ? 4 : 3, '#4c9fd2', '#d8f1fd', '#ffffff'); });
          for (let i = 0, n = Math.min(11, Math.max(5, drawnCount(last))); i < n; i++) ball(Math.round((i - (n - 1) / 2) * 4.6 + rnd(i + 21) * 2), (i % 2 ? 11 : 17) - Math.round(Math.abs(i - (n - 1) / 2) * .7) + Math.round(rnd(i + 3) * 3), 2, '#c98a2b', '#ffd36b', '#fff3cf');
          const b = spriteBox(sp.id), w = Math.min(600, 365 * b.w / b.h); fish(sp.id, (tw - w) / 2, 192, w); return;
        }
        if (eggs) { school(k, id, n, size, 110, 60, tw - 220, floor - 90); return; }
        boxOf(k, 110, 50, tw - 220, 330, 1); school(k, id, n, size, 150, 80, tw - 300, 240);
        const pic = herPic(f), b = spriteBox(pic), w = Math.min(330, 170 * b.w / b.h); if (!f.fryOnly) k.fish(pic, tw - w - 230, floor - 14 - w * b.h / b.w, w, true);
      }});
  }
  const p = eggs ? {why: true} : predictDrop(f), today = isoDate(todayISO()), a = p.why ? 0 : daysBetween(today, p.start), z = p.why ? 0 : daysBetween(today, p.end), n = f.births.length, checks = byDate(f.obs), chk = checks[checks.length - 1], now = checks.filter(o => !last || o.date > last.date).pop();
  const counted = f.births.filter(b => b.count != null), avg = counted.length ? Math.round(counted.reduce((t, b) => t + b.count, 0) / counted.length) : null, from = p.fromMating || (last && last.date), when = p.why ? '' : plain(between(p.start, p.end)).replace(/, \d{4}/g, '');
  const mine = f.fishId && DB.fish.find(y => y.id === f.fishId), her = mine ? fishNow(analyse(mine)) : sp.adult_cm * MUM_SIZE;
  return shareCard({...base, big: size && {id: herPic(f), cm: her, full: Math.max(her, sp.adult_cm), adult: herPic(f), pill: `${her < sp.adult_cm * .85 ? 'Adult' : 'She is'} ${fl(her < sp.adult_cm * .85 ? sp.adult_cm : her)}`}, stage: eggs || p.why ? (now && now.belly < 2 ? 'Resting' : eggs ? 'Female' : 'Mother') : z < 0 ? 'Overdue' : a <= 0 ? 'Any day' : a <= 4 ? 'Due soon' : 'Expecting', name,
    ...(from ? {pre: 'day', num: String(Math.max(0, daysBetween(isoDate(from), today)))} : chk ? {pre: 'belly', num: `${chk.belly}/5`} : {}), strip: kindOf(sp, 'f'), sci: full.scientific_name,
    moves: eggs ? [{pic: 'fry', title: 'First spawn', text: 'Getting ready. No eggs yet.'}, habitMove(sp.id)]
      : [p.why ? {pic: 'fry', title: 'Fry due', val: '?', text: 'Too early to tell.'} : z < 0 ? {pic: 'fry', title: 'Fry overdue', text: `Expected ${when}.`} : {pic: 'fry', title: 'Fry due', val: a <= 0 ? 'any day' : span(a, z, z === 1 ? ' day' : ' days'), text: `Likely ${when}.`},
        last ? {pic: 'peace', title: 'Last brood', val: last.count != null ? `\u00d7 ${last.count}` : '', text: `Born ${day(isoDate(last.date))}. ${n} brood${n === 1 ? '' : 's'} logged so far.`} : {pic: 'peace', title: 'First brood', text: 'No births logged yet.'}],
    stats: eggs ? [['Spawns', '0'], temp, ['pH', span(...sp.ph)]] : [['Belly', now ? `${now.belly} of 5` : '\u2013'], ['Avg brood', avg === null ? '\u2013' : String(avg)], p.tempLogged ? ['Water', `${p.temp} \u00b0C`] : temp],
    paint: k => {
      const {tw, floor} = k, m = last && !eggs && fryModel(f, last), home = m && m.age < 365 && (m.never || m.p50 > m.age), pic = herPic(f), b = spriteBox(pic);
      if (home) { boxOf(k, tw - 430, 46, 360, 190, .7); school(k, fryPic(f, m), Math.min(8, drawnCount(last)), 60, tw - 404, 66, 308, 128); }
      const w = Math.min(760, (home ? 330 : 430) * b.w / b.h), h = w * b.h / b.w; k.fish(pic, home ? Math.min((tw - w) / 2, tw - w - 230) : (tw - w) / 2, home ? floor - 26 - h : (floor - h) / 2 + 6, w);
    }});
}
// The round button in the corner of a tank. kind: fish, tank (with its id) or breed.
// Computers: two round buttons in the corner of every tank, to switch cm / in and L / gal right there. Elsewhere the switches are in Settings.
const tankUnits = () => { const b = (k, now, say) => `<button type="button" class="tkunit" data-k="${k}" onclick="flipUnit('${k}')" aria-label="${say}" title="${say}">${now}</button>`;
  return `<div class="tkunits">${b('u', unit, unit === 'cm' ? 'Centimeters. Click for inches' : 'Inches. Click for centimeters')}${b('v', vunit, vunit === 'L' ? 'Liters. Click for gallons' : 'Gallons. Click for liters')}</div>`; };
function flipUnit(k) {
  const id = {tanks: 'tm_sl', fish: 'h_sl', buy: 'br_sl'}[curTab], was = $(id) && $(id).value, y = scrollY;
  document.querySelector(k === 'u' ? `#units [data-u="${unit === 'cm' ? 'in' : 'cm'}"]` : `#vunits [data-v="${vunit === 'L' ? 'gal' : 'L'}"]`).click();
  const sl = $(id); if (sl && was && sl.value !== was) { sl.value = was; sl.dispatchEvent(new Event('input', {bubbles: true})); }   // the slider stays where it was
  window.scrollTo(0, y); const b = [...document.querySelectorAll(`.tkunit[data-k="${k}"]`)].find(x => x.getClientRects().length && !x.closest('[inert]')); if (b) b.focus({preventScroll: true});
}
const shareBtn = (kind, what, id = '') => `<button type="button" class="sharebtn" onclick="shareIt(this, '${kind}', '${id}')" aria-label="${what}" title="${what}">${SHARE_ART}</button>`;
let cardSize = localStorage.getItem('fishgrow.card') === 'size';   // every card comes in two kinds: the normal one, and the expanded art one, true to size except for a tank
function cardFor(kind, id) {
  if (kind === 'fish') { const f = curFish(); return {cv: growthCard(f, cardSize), name: f.name + ' growth'}; }
  if (kind === 'breed') { const f = curFemale(); return {cv: breedCard(f, cardSize), name: showsFry(f) ? groupName(f, cardBrood(f)) : f.name + ' breeding'}; }
  const x = homeList.find(h => h.T.id === id), T = TDB.tanks.find(t => t.id === id) || x.T; return {cv: tankCard(T, tankModel(T), cardSize), name: T.name.replace(/( tank)?( \(sample data\))?$/, '') + ' tank'};
}
let toastT = 0;
function toast(msg, word, act) {   // word, act: a button in it, such as Undo
  let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const shut = () => { el.classList.remove('on'); el.inert = true; };
  el.textContent = msg; el.inert = false; el.classList.toggle('act', !!act); el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(shut, act ? 7000 : 3200);
  if (act) { const b = Object.assign(document.createElement('button'), {type: 'button', textContent: word}); b.onclick = () => { shut(); act(); }; el.append(b); }
}
// The share button makes the picture, then asks what to do with it: save it, or send it with the phone's own share menu.
let shareNow = null;   // {file, url, btn} while the popup is open
function shareModal() {
  let ov = $('shareov'); if (ov) return ov;
  ov = document.createElement('div'); ov.id = 'shareov'; ov.className = 'shareov'; ov.hidden = true;
  ov.innerHTML = `<div class="sharedlg" role="dialog" aria-modal="true" aria-labelledby="share_h" tabindex="-1">
    <div class="pickhead"><h2 id="share_h">Your card is ready</h2><button type="button" class="btn small" id="share_x">Close</button></div>
    <div class="seg cardseg" id="share_kind" role="group" aria-label="Kind of card"><button type="button" data-k="">Normal</button><button type="button" data-k="size">Expanded art</button></div>
    <img id="share_img" alt="Preview of the card">
    <div class="sharego"><button type="button" class="btn" id="share_dl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>Download image</button>
      <button type="button" class="btn primary" id="share_go">${SHARE_ART}Share to friends</button></div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) closeShare(); });
  $('share_x').addEventListener('click', closeShare);
  $('share_dl').addEventListener('click', () => { saveCard(); closeShare(); });
  $('share_go').addEventListener('click', sendCard);
  $('share_kind').addEventListener('click', async e => {
    const b = e.target.closest('button'), now = shareNow; if (!b || !now || (b.dataset.k === 'size') === cardSize) return;
    cardSize = !cardSize; try { localStorage.setItem('fishgrow.card', b.dataset.k); } catch (x) {}
    try { const {file, url} = await cardFile(now.kind, now.id); if (shareNow !== now) { URL.revokeObjectURL(url); return; } const old = now.url; now.file = file; now.url = url; cardShow(); setTimeout(() => URL.revokeObjectURL(old), 30000); } catch (x) { toast('Could not make the picture. Please try again.'); }
  });
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeShare(); }
    else if (e.key === 'Tab') {   // keep keyboard focus inside the popup
      const f = [...ov.querySelectorAll('button')].filter(x => x.offsetParent), i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  return ov;
}
function closeShare() {
  const ov = $('shareov'); if (!ov || ov.hidden) return;
  ov.hidden = true; document.body.style.overflow = ''; popDone();
  const {url, btn} = shareNow; shareNow = null; setTimeout(() => URL.revokeObjectURL(url), 30000);   // a download may still be reading it
  if (btn.isConnected) btn.focus({preventScroll: true});
}
function saveCard() {
  const a = document.createElement('a'); a.href = shareNow.url; a.download = shareNow.file.name; document.body.appendChild(a); a.click(); a.remove();
  toast('Picture saved to your downloads');
}
async function sendCard() {
  const now = shareNow;
  try { await navigator.share({files: [now.file]}); if (shareNow === now) closeShare(); }
  catch (e) { if (e.name !== 'AbortError') toast('Sharing did not open. Try Download image instead.'); }   // AbortError: closed the menu, so stay here
}
async function cardFile(kind, id) {
  if (document.fonts) await document.fonts.ready;
  const {cv, name} = cardFor(kind, id), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) throw new Error('no picture');
  return {file: new File([blob], `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(-60).replace(/^-|-$/g, '')}.png`, {type: 'image/png'}), url: URL.createObjectURL(blob)};
}
function cardShow() {
  $('share_img').src = shareNow.url;
  $('share_kind').querySelectorAll('button').forEach(b => { const on = (b.dataset.k === 'size') === cardSize; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
async function shareIt(btn, kind, id) {
  if (btn.disabled || shareNow) return; btn.disabled = true;
  try {
    const {file, url} = await cardFile(kind, id), ov = shareModal(), can = !!(navigator.canShare && navigator.canShare({files: [file]}));
    shareNow = {file, url, btn, kind, id}; cardShow(); $('share_go').hidden = !can; $('share_dl').classList.toggle('primary', !can);
    ov.hidden = false; document.body.style.overflow = 'hidden'; popOpened(closeShare); ov.firstElementChild.focus({preventScroll: true});
  } catch (e) { toast('Could not make the picture. Please try again.'); } finally { btn.disabled = false; }
}
