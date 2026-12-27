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
const splitSexes = gs => gs.flatMap(g => g.sex !== 'mix' ? [g] : g.n < 2 ? [{...g, sex: ''}] : [{...g, sex: 'f', n: Math.ceil(g.n / 2)}, {...g, sex: 'm', n: Math.floor(g.n / 2)}]);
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
const HUNTS = {'red-tail-catfish': .5, 'endlicheri-bichir': .5, 'florida-gar': .5, 'alligator-gar': .5, 'arapaima': .5, 'tiger-shovelnose': .5, 'silver-arowana': .5, 'asian-arowana': .5, 'jardini-arowana': .5, 'motoro-stingray': .33, 'leopoldi-stingray': .33, 'clown-knifefish': .5, 'iridescent-shark': .5, 'peacock-bass': .5, 'datnoid': .5, 'giant-snakehead': .5, 'orange-spotted-snakehead': .5,
  'oscar': .33, 'black-ghost-knifefish': .33, 'bala-shark': .33, 'red-bellied-pacu': .33, 'giant-gourami': .33, 'tinfoil-barb': .33, 'angelfish': .25, 'blood-parrot': .25, 'niger-catfish': .25, 'american-paddlefish': .2};
const CROSSES = [['guppy', 'endler'], ['platy', 'swordtail'], ['motoro-stingray', 'leopoldi-stingray']], NIPS = [['clown-loach', 'guppy'], ['clown-loach', 'betta'], ['clown-loach', 'angelfish']];
const LEVELS = {bad: 'Not safe', warn: 'Watch out', note: 'Caution', ok: 'Looks fine'};
const joinNames = list => list.length < 2 ? list[0] || '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
// gs: [{sp, n, sex, name, at(months from now)}]. Returns what to know about the group, worst first.
// me: only what matters for this one, the fish being added.
function mixCheck(gs, me) {
  const cap = s => s.replace(/^the /, 'The '), out = [], add = (lvl, a, b, title, text) => out.push({lvl, a, b, title: cap(title), text: cap(text)}), kinds = [...new Set(gs.map(g => g.sp.id))];
  gs.forEach(p => {
    const share = HUNTS[p.sp.id]; if (!share) return;
    const now = [], later = [], fine = [];
    gs.forEach(q => {
      if (q.sp.id === p.sp.id || (me && p !== me && q !== me)) return;
      if (q.at(0) < p.at(0) * share) { now.push(q); return; }
      let m = 1; while (m <= 120 && !(q.at(m) < p.at(m) * share)) m++;
      if (m <= 120) later.push({q, m}); else if (q.at(0) < p.at(0) || q.at(120) < p.at(120)) fine.push(q);
    });
    const P = esc(p.name), eats = p.sp.id === 'american-paddlefish' ? 'It mostly filters plankton, but it may take small fish.' : 'It eats anything that fits in its mouth.';
    if (now.length) add('bad', p, now[0], `${P} could eat ${joinNames(now.map(q => esc(q.name)))}`, `${P} is about ${fl(p.at(0))} and ${esc(now[0].name)} about ${fl(now[0].at(0))}. ${eats}`);
    if (later.length) {
      later.sort((x, y) => x.m - y.m); const first = later[0];
      add('warn', p, first.q, `${P} could eat ${joinNames(later.map(x => esc(x.q.name)))} later`, `Maybe from around ${dateAt(first.m)}, when ${P} is about ${fl(p.at(first.m))}. ${eats}`);
    }
    if (fine.length && !now.length && !later.length) add('note', p, fine[0], `Keep an eye on ${P}`, `${eats} ${joinNames(fine.map(q => esc(q.name)))} should stay too big for that.`);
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
  const os = first('orange-spotted-snakehead'), gs2 = first('giant-snakehead');
  if (many('orange-spotted-snakehead') > 1) add('warn', os, os, 'Orange-spotted snakeheads may fight', 'They are hard on their own kind, and even a settled pair can turn on each other. Keep one, or be ready to split them up.');
  if (os && kinds.length > 1) add('warn', os, gs.find(x => x.sp.id !== os.sp.id), 'An orange-spotted snakehead is best on its own', 'It hunts, and it needs a cooler winter that most tankmates will not like.');
  if (many('giant-snakehead') > 1) add('warn', gs2, gs2, 'Giant snakeheads may fight', 'Young ones get along. Once grown, from about 50 cm, they turn aggressive. Keep one.');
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
const mixGroups = M => M.gs.map(g => ({sp: g.sp, n: g.n, sex: g.sex, name: g.linked ? g.linked.name : g.sp.name, at: g.at}));
const mixPic = (g, m) => `<canvas class="mixfish" data-sp="${lookOf(g.sp, g.at(m || 0), g.sex)}" aria-hidden="true"></canvas>`;
const mixRow = x => `<div class="mx ${x.lvl}"><span class="mxp">${mixPic(x.a)}${x.b && x.b !== x.a ? mixPic(x.b) : ''}</span><span class="mxt"><em>${LEVELS[x.lvl]}</em><b>${x.title}</b><small>${x.text}</small></span></div>`;
function paintMix(root) {
  root.querySelectorAll('canvas.mixfish').forEach(c => { const b = fishBitmap(c.dataset.sp, 50); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}
function mixCard(M) {   // on My tanks; nothing to say about one kind of fish on its own, except bettas
  const gs = mixGroups(M), r = mixCheck(gs); if (!gs.length || (r.kinds < 2 && !r.list.length)) return '';
  const fine = `<div class="mx ok"><span class="mxp">${mixPic(gs[0])}${mixPic(gs.find(g => g.sp.id !== gs[0].sp.id) || gs[0])}</span><span class="mxt"><em>${LEVELS.ok}</em><b>No known problems between these</b><small>Still watch them for a few days whenever you add someone new.</small></span></div>`;
  return `<div class="card mix" id="mixcard"><h2>Can they live together?</h2>${r.list.map(mixRow).join('') || fine}
    <p class="hint">${r.water} A rough guide from the care pages, by size and species. Every fish has its own temper.</p></div>`;
}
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
const murkLayer = T => `<i class="tmurk" style="opacity:${waterState(T).murk.toFixed(2)}" aria-hidden="true"></i>`;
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
function delWater(id) { const T = curTank(); T.water = T.water.filter(w => w.id !== id); saveT(); renderTanks(); }
function setWaterEvery(v) { curTank().waterEvery = +v; saveT(); renderTanks(); }
function homeWater(id) {   // the button on My tanks: today's change, the usual amount, and the water clears as you watch
  const T = TDB.tanks.find(t => t.id === id); if (!T) return;
  logWater(T, todayISO(), waterPct(T)); homeDetails();
  const layer = document.querySelectorAll('#homeTanks > .hslide')[homeIndex()].querySelector('.tmurk'); if (layer) layer.style.opacity = 0;
}

// ----- The Log button (in the bottom bar on phones, floating on wider screens): log something from any page. First what, then which fish or tank. -----
const PLUS_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const PLUS_JOBS = [['water', 'Water change'], ['length', 'Log a length'], ['fed', 'Mark as fed']];
const plusPic = k => `<span class="qpic" aria-hidden="true">${pixelPic(HABIT_ART[{water: 'water', length: 'space', fed: 'meal'}[k]])}</span>`;
function plusMenu() {
  if ($('plusov')) return;
  const ov = document.createElement('div'); ov.className = 'shareov plusov'; ov.id = 'plusov';
  ov.innerHTML = `<div class="plusfan" role="dialog" aria-modal="true" aria-label="Log something" tabindex="-1">${PLUS_JOBS.map(([k, t]) => `<button type="button" onclick="plusAsk('${k}')">${t}${plusPic(k)}</button>`).join('')}<button type="button" class="fab" onclick="plusShut()" aria-label="Close">${PLUS_X}</button></div>`;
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
}
// The fish you are looking at, if any: it is already ticked when the question comes up.
function plusHere() {
  const T = curTab === 'tanks' ? ownTanks().find(t => t.id === homeSel) : null, lone = curTab === 'tanks' && String(homeSel).startsWith('f:') ? homeSel.slice(2) : null;
  const f = lone ? ownFish().find(x => x.id === lone) : curTab === 'fish' ? ownFish().find(x => x.id === DB.sel) : curTab === 'breed' ? ownFish().find(x => x.id === (curFemale() || {}).fishId) : T && T.fish.length === 1 ? ownFish().find(x => x.id === T.fish[0].fishId) : null, l = !T && f && fishLink(f);
  return {f: f ? f.id : '', T: T ? T.id : l ? l.T.id : ''};
}
const lastLength = f => f.measurements.slice().sort((a, b) => a.date < b.date ? 1 : -1)[0] || {date: f.acquired, cm: f.startCm};
const guessed = f => !!(mumOf(f.id) && mumOf(f.id).guess);   // added from Breeding, no real length yet
const plusSp = id => { const f = DB.fish.find(x => x.id === id); return f && SP.find(s => s.id === f.speciesId); };
function plusAsk(job) {
  const here = plusHere(), fish = ownFish(), tanks = ownTanks();
  if (job === 'add') {
    const same = curTab === 'fish', was = adding; plusShut();
    if (!same || !was) homeAdd(here.T); if (same && !was) formStep();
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
// The Add square on My tanks: a new fish, or some of the ones you have already?
function homeAddAsk(tid, btn) {
  const T = ownTanks().find(t => t.id === tid), others = T ? ownFish().filter(f => (fishLink(f) || {}).T !== T) : []; if (!others.length) { homeAdd(tid); return; }
  if ($('plusov')) return;
  plusMenu(); plusFrom = btn;
  $('plusov').innerHTML = `<form class="sharedlg plusdlg" role="dialog" aria-modal="true" aria-labelledby="pl_h" tabindex="-1" data-job="into" data-tank="${T.id}" novalidate onsubmit="plusSave(event)"><h2 id="pl_h">Add fish to ${esc(T.name)}</h2>
    <button type="button" class="btn primary plusnew" onclick="plusShut(); homeAdd('${T.id}')">+ A new fish</button><p class="plusor">Or move one you have</p><div class="pluslist">${others.map(f => { const l = fishLink(f); return `<label class="plusrow"><input type="checkbox" name="pl_pick" value="${f.id}" onchange="plusPicked()">${smallFish(lookNow(f), 44)}<span><b>${esc(f.name)}</b><small>${l ? 'in ' + esc(l.T.name) : 'not in a tank yet'}</small></span><i aria-hidden="true"></i></label>`; }).join('')}</div><div class="hint" id="pl_msg" role="status"></div>
    <div class="plusgo"><button type="button" class="btn" onclick="plusShut()">Cancel</button><button type="submit" class="btn primary" id="pl_go">Move here</button></div></form>`;
  const dlg = $('plusov').firstElementChild; paintChipFish(dlg); plusPicked(); dlg.focus({preventScroll: true});
}
function moveSave(fid, tid) {
  const f = DB.fish.find(x => x.id === fid), here = curTab === 'tanks' && homeSel !== 'f:' + fid ? homeSel : null, was = fishLink(f), T = tid === '__new' ? newTank(`${f.name} tank`, f.tank, f.custom) : TDB.tanks.find(t => t.id === tid);
  putInTank(f, T); if (here) homeSel = here; tkMem.fk = null; save(); saveT();   // you stay on the tank you were looking at, unless this was the fish without one
  return `${f.name} ${was ? 'moved to' : 'is now in'} ${T.name}`;
}
const plusPicks = () => [...document.querySelectorAll('#plusov input:checked')].map(x => x.value);
function plusPicked() {   // the button and the box below the list follow what is ticked
  const job = $('plusov').firstElementChild.dataset.job, ids = plusPicks(); $('pl_go').disabled = !ids.length; $('pl_msg').textContent = '';
  if (job === 'fed') $('pl_go').textContent = ids.length > 1 ? `Mark ${ids.length} as fed` : 'Mark as fed';
  if (job === 'length' && ids.length) $('pl_len').textContent = `${lenWord(plusSp(ids[0]))} today (${unit})`;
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
  if (curTab === 'fish') renderFish(); else if (curTab === 'tanks') renderTanks(); else if (curTab === 'breed') renderBreeding();
}

// ----- Share cards: a picture of a fish, a tank or a brood to send to friends -----
const SHARE_ART = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.700"/><circle cx="6" cy="12" r="2.700"/><circle cx="18" cy="19" r="2.700"/><path d="m8.400 10.600 7.200-4.200M8.400 13.400l7.200 4.200"/></svg>';
const SITE = 'mantamasa.github.io/fish-overgrow';   // the public address, printed on the card
const plain = html => { const el = document.createElement('textarea'); el.innerHTML = html; return el.value; };   // the page's text carries codes such as &ndash;
// Every card shares one look: a pixel trading card on a grid of 12 px squares, dark blue inside in dark mode and light blue in light mode.
// kind picks the accent colour; num and moves[].val are the big figures; rank: 0 dot, 1 diamond, 2 star.
const CARD = {w: 1152, h: 1584, pad: 36, cell: 12};
const CARD_ACCENT = {fish: ['#ff9d73', '#ea7340', '#a8401a'], tank: ['#74bcf6', '#2b8fe0', '#0e62a3'], breed: ['#ff9fbe', '#e8709a', '#ad2f60']};   // dark mode, light mode, light mode figures
const blendHex = (a, b, t) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); }).join('');
// The type in the top right corner of a card: a fish, a tank, or a fish egg for breeding. 24 x 24 squares, on water.
const TYPE_INK = {a: '#1c2730', b: '#ff9a3d', c: '#e8701c', d: '#ffb45c', e: '#ff8a2a', f: '#d65f12', g: '#fff', h: '#8b98a3', i: '#fff3dc', j: '#c9f0ff', k: '#7dd2f7', l: '#4fb2e6', m: '#3f9f55', n: '#57bf6c', o: '#2f8fce', p: '#6f5a3e', q: '#8d7350', r: '#a88a62', s: '#5e0b10', t: '#ff3a26', u: '#ec2a1e', v: '#ffc2a8', w: '#ffd9d2', x: '#bb1a18', y: '#f2602f', z: '#4a070c', A: '#8d0f14', B: '#ff5a2e'};
const TYPE_ART = {
  fish: ['........................', '........................', '........................', '........................', '............aaa.........', '...........abcba........', '..aa......abcbbca.......', '.acba.....acdddddaa.....', '.abbca..aadddddddddaa...', '.abcbbaaeeeeeeeeeeeeea..', '.acbbcbbeeeeeefeegaeea..', '..aacbbeeeeeefeeeaaeeea.', '...abbceeeeeefeeeeeeeea.', '..aabcbceeeeefeeeeeeeca.', '.abbcbbcceeeeefeeeeeca..', '.abcbbaaccccccccccccca..', '.acbba..aacccccccccaa...', '.abba.....abcccccaa.....', '..aa......abcaaaa.......', '..........aca...........', '...........a............', '........................', '........................', '........................'],
  tank: ['........................', '........................', '........................', '..aaaaaaaaaaaaaaaaaaaa..', '.ahhhhhhhhhhhhhhhhhhhha.', '.ahhhhhhhhhhhhhhhhhhhha.', '.aiiiiiiiiiiiiiiiiiiiia.', '.ajjjjjjjjjjjjjjjjjjjja.', '.akkkkkkkkkkkkkkkkkkkka.', '.akkkkkkkkkkkkkkkkkkkka.', '.akkkkkkkekkkeeekkkkkka.', '.alllmllleeleeeeellllla.', '.allnllllleeeeeaeelllla.', '.allmlllleelcccccllllla.', '.alllnlnlelllccclllllla.', '.aooommoooooooooooooooa.', '.aoonoonooooooooooooooa.', '.aoomoomooooooooooooooa.', '.apqrpqrpqrpqrpqrpqrpqa.', '.arpqrpqrpqrpqrpqrpqrpa.', '.aqrpqrpqrpqrpqrpqrpqra.', '..aaaaaaaaaaaaaaaaaaaa..', '........................', '........................'],
  breed: ['........................', '........ssssssss........', '......ssttttttttss......', '.....sttttuuuutttts.....', '....stvvuuuuuuuuutts....', '...stvvuuuuuuuuuuutts...', '..sttvuuuuuuuuwwuuutts..', '..stuuuuxxxxxwwwwuuuts..', '.sttuyuxxxxxwwzzwwuutts.', '.sttuuyxxAAAwwzzwwuutts.', '.stuuxyxAAAAAwwwwxuuuts.', '.stuuxxyAAAAAAwwxxuuuts.', '.sBuuxxAyyAAAAAAxxuuuBs.', '.sBuuxxAyAyAAAAAxxuuuBs.', '.sBBuxxyAAAyyAAxxxuuBBs.', '.sBBuuxxxAAAAyxxxuuuBBs.', '..sBuuuxxxxxxxxxuuuuBs..', '..sBBuuuxxxxxxxuuuuBBs..', '...sBBuuuuuuuuuuuuBBs...', '....sBBuuuuuuuuuuBBs....', '.....sBBBBuuuuBBBBs.....', '......ssBBBBBBBBss......', '........ssssssss........', '........................'],
};
const TYPE_SEA = ['#8fdcfb', '#6cc6f0', '#48abe0', '#2f8fce'];
function shareCard({kind, stage, name, pre = '', num = '', unit: after = '', strip, paint, moves, stats, foot, no, rank}) {
  const cv = document.createElement('canvas'); cv.width = CARD.w; cv.height = CARD.h;
  const c = cv.getContext('2d'), font = getComputedStyle(document.body).fontFamily, light = document.documentElement.dataset.theme === 'light', G = CARD.cell, W = 90, H = 126;
  const line = '#1c2730', accent = CARD_ACCENT[kind][light ? 1 : 0], figure = CARD_ACCENT[kind][light ? 2 : 0];
  const K = light ? {page: '#eef7fd', body: '#d3ecfb', ink: '#0f2e45', soft: '#36566f', panel: '#f7fcff', tile: '#ffffff', water: ['#9be2fb', '#63c1ee', '#3a9cd6', '#2279b4'], beam: .24}
    : {page: '#0a1524', body: '#0f2138', ink: '#f1f8ff', soft: '#bcd5ec', panel: '#1c3b5c', tile: '#dcebf8', water: ['#3f97d4', '#2673ae', '#185585', '#0f3b63'], beam: .19};
  // ----- drawing helpers, in squares of the grid -----
  const sq = (x, y, col) => { c.fillStyle = col; c.fillRect(x * G, y * G, G, G); };
  const plate = (x, y, w, h, n, col) => {   // a rectangle with n steps cut from each corner; col is a colour, or a function of the square
    for (let j = 0; j < h; j++) {
      const k = Math.max(0, n - j, n - (h - 1 - j));
      if (typeof col === 'string') { c.fillStyle = col; c.fillRect((x + k) * G, (y + j) * G, (w - 2 * k) * G, G); }
      else for (let i = k; i < w - k; i++) sq(x + i, y + j, col(x + i, y + j));
    }
  };
  const fade = (cols, t) => { const q = Math.max(0, Math.min(.9999, t)) * (cols.length - 1), i = Math.floor(q); return blendHex(cols[i], cols[i + 1], q - i); };
  const BRIGHT = ['#ffffff', '#eef1f4', '#dbe1e6', '#c3ccd4'];
  const metal = (x, y) => Math.min(W - 2 - x, H - 2 - y) <= 0 ? '#a9b4bd' : Math.min(x, y) <= 1 ? '#f3f6f8' : '#cfd7dd';   // plain silver, lit from the top left
  const box = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const set = (z, o = {}) => { c.font = `${o.i ? 'italic ' : ''}${o.b || 800} ${z}px ${font}`; };
  const cut = (s, w) => { if (c.measureText(s).width <= w) return s; let t = s; while (t && c.measureText(t + '\u2026').width > w) t = t.slice(0, -1); return t.trimEnd() + '\u2026'; };
  // text that shrinks, then ends in dots, rather than running off the card
  const text = (s, x, y, size, col, o = {}) => {
    const w = o.w || 900; let z = size; set(z, o); while (c.measureText(s).width > w && z > size * .6) set(--z, o);
    s = cut(s, w); c.fillStyle = col; c.textAlign = o.a || 'left'; c.fillText(s, x, y); return c.measureText(s).width;
  };
  const lines = (s, w, size, max) => {   // the words split into lines; whatever does not fit ends in dots
    set(size, {b: 700}); const out = ['']; s.split(' ').forEach(t => { const l = out[out.length - 1]; if (l && c.measureText(l + ' ' + t).width > w) out.push(t); else out[out.length - 1] = l ? l + ' ' + t : t; });
    if (out.length > max) out.splice(max - 1, out.length, out.slice(max - 1).join(' ')); return out.map(l => cut(l, w));
  };
  const icon = (pic, x, y, k) => (HABIT_ART[pic] || HABIT_ART.water).forEach((row, j) => [...row].forEach((q, i) => { if (q !== '.') { c.fillStyle = HABIT_INK[q]; c.fillRect(x + i * k, y + j * k, k, k); } }));
  const fish = (id, x, y, w, flip) => {   // x, y: its top left corner; w: width
    const b = spriteBox(id), h = w * b.h / b.w, bmp = fishBitmap(id, Math.min(Math.round(w), b.w));
    c.save(); c.imageSmoothingEnabled = false; if (flip) { c.translate(2 * x + w, 0); c.scale(-1, 1); } c.drawImage(bmp, x, y, w, h); c.restore();
  };
  c.fillStyle = K.page; c.fillRect(0, 0, CARD.w, CARD.h); c.translate(CARD.pad, CARD.pad);
  // ----- the border, the body and the tab on its corner -----
  plate(0, 0, W, H, 5, line); plate(1, 1, W - 2, H - 2, 4, metal); plate(3, 3, W - 6, H - 10, 3, accent);
  plate(4, 4, W - 8, H - 12, 2, K.body);
  for (let j = 0; j < 6; j++) { c.fillStyle = line; c.fillRect(2 * G, (2 + j) * G, (20 - Math.max(0, j - 2)) * G, G); }
  for (let j = 0; j < 4; j++) { c.fillStyle = BRIGHT[j]; c.fillRect(3 * G, (3 + j) * G, (18 - Math.max(0, j - 1)) * G, G); }
  text(stage, 138, 70, 30, line, {a: 'center', w: 176});
  // ----- name and size -----
  let right = 894;
  if (num !== '') {
    if (after) right -= text(after, right, 164, 36, K.ink, {a: 'right', w: 120}) + 10;
    right -= text(num, right, 164, 86, K.ink, {a: 'right', w: 330}) + 10;
    if (pre) right -= text(pre, right, 164, 43, K.ink, {a: 'right', w: 160}) + 10;
  }
  text(name, 78, 162, 72, K.ink, {w: right - 78 - 24});
  plate(76, 6, 8, 8, 1, accent);
  TYPE_ART[kind].forEach((row, j) => [...row].forEach((q, i) => { c.fillStyle = TYPE_INK[q] || TYPE_SEA[Math.floor(j / 6)]; c.fillRect(77 * G + i * 3, 7 * G + j * 3, 3, 3); }));
  // ----- the tank -----
  const px = 7, py = 18, pw = 76, ph = 42, x0 = px * G, y0 = py * G, y1 = (py + ph) * G;
  plate(px - 1, py - 1, pw + 2, ph + 2, 0, line); plate(px - 2, py - 3, pw + 4, 3, 1, line); for (let i = 0; i < pw + 2; i++) sq(px - 1 + i, py - 2, '#cfd7dd');
  for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
    const e = j * .16, lit = [[6, 15], [27, 40], [52, 60]].some(([a, b]) => i >= Math.round(a + e * .4) && i < Math.round(b + e)), col = fade(K.water, Math.floor(j / 7) / 5);
    sq(px + i, py + j, lit ? blendHex(col, '#ffffff', K.beam * (1 - j / ph)) : col);
  }
  c.fillStyle = '#fff3dc'; c.fillRect((px + 7) * G, y0, (pw - 14) * G, 9);
  c.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 15; i++) { const g = i % 3 ? 6 : 9, x = x0 + Math.round((20 + sprHash(i, 1, 9) * (pw * G - 70)) / 6) * 6, y = y0 + Math.round((30 + sprHash(i, 2, 9) * (ph * G - 150)) / 6) * 6; [[1, 0], [2, 0], [0, 1], [0, 2], [3, 1], [3, 2], [1, 3], [2, 3]].forEach(([a, b]) => c.fillRect(x + a * g, y + b * g, g, g)); }
  [[4, 15, 0], [8, 9, 1.6], [pw - 8, 18, .7], [pw - 13, 10, 2.4]].forEach(([x, n, sway]) => {
    for (let j = 0; j < n; j++) { c.fillStyle = TK_C.weed[j % 2]; c.fillRect((px + x + Math.round(Math.sin(j / 3.2 + sway) * 1.4)) * G, y1 - (j + 4) * G, G * (j > n * .7 ? 1 : 2), G); }
  });
  for (let i = 0; i < pw; i++) for (let j = 0; j < 5; j++) if (j || sprHash(i, 7, 2) > .35) sq(px + i, py + ph - 5 + j, TK_C.gravel[Math.floor(sprHash(i, j, 5) * 4)]);
  // paint() works in a tank 696 high, with the gravel starting at 613
  const s = ph * G / 696; c.save(); c.beginPath(); c.rect(x0, y0, pw * G, ph * G); c.clip(); c.translate(x0, y0); c.scale(s, s);
  paint({c, box, fish, s, light, tw: pw * G / s, floor: 613}); c.restore();
  plate(px - 2, py + ph - 1, pw + 4, 6, 1, line); for (let j = 0; j < 4; j++) { c.fillStyle = BRIGHT[j]; c.fillRect((px - 1) * G, (py + ph + j) * G, (pw + 2) * G, G); }
  text(strip, W * G / 2, y1 + 35, 31, line, {a: 'center', b: 700, w: 880});
  // ----- two moves, three facts, a line of small print -----
  moves.forEach((m, i) => {
    const y = 67 + i * 14, w = lines(m.text, 770, 34, 2), top = y * G + (w.length < 2 ? 14 : 0);
    plate(6, y, 78, 12, 1, K.panel); plate(7, y + 1.5, 9, 9, 1, K.tile); icon(m.pic, 7 * G + 6, (y + 1.5) * G + 6, 6);
    const v = m.val ? text(m.val, 992, top + 53, 54, figure, {a: 'right', w: 300}) + 24 : 0; text(m.title, 212, top + 52, 51, K.ink, {w: 780 - v});
    w.forEach((l, k) => text(l, 212, top + 94 + k * 38, 34, K.soft, {b: 700, w: 780}));
  });
  stats.forEach(([k, v], i) => {
    const x = [6, 32, 58][i], w = i < 2 ? 25 : 26; plate(x, 95, w, 9, 1, K.panel);
    text(k, (x + w / 2) * G, 1175, 28, K.soft, {a: 'center', b: 700, w: 280}); text(v, (x + w / 2) * G, 1223, 41, K.ink, {a: 'center', w: 280});
  });
  text(foot, W * G / 2, 1292, 29, K.soft, {a: 'center', b: 700, i: 1, w: 900});
  // ----- the logo, taken from the one at the top of the page, then the number and the address -----
  document.querySelectorAll('.brand .logo rect').forEach(el => {
    const n = a => el.getAttribute(a) * 3; c.fillStyle = getComputedStyle(el).fill; c.fillRect(82 + n('x'), 1331 + n('y'), n('width'), n('height'));
  });
  text('TankGrowth', 156, 1369, 37, K.ink); text(no, 960, 1368, 30, K.ink, {a: 'right', b: 700, w: 400});
  c.fillStyle = figure; c.beginPath();
  if (rank === 2) for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6.3 : 16; c.lineTo(990 + Math.cos(a) * r, 1358 + Math.sin(a) * r); }
  else if (rank === 1) [[0, -14], [14, 0], [0, 14], [-14, 0]].forEach(([x, y]) => c.lineTo(990 + x, 1358 + y)); else c.arc(990, 1358, 10.5, 0, 6.3);
  c.fill();
  text(SITE, W * G / 2, 1472, 29, line, {a: 'center', b: 700});
  return cv;
}
const cardNo = id => `${String(SP.findIndex(s => s.id === id) + 1).padStart(3, '0')}/${String(SP.length).padStart(3, '0')}`;
const span = (a, b, end = '') => (a === b ? `${a}` : `${a}\u2013${b}`) + end;
const cardRank = cm => cm >= 60 ? 2 : cm >= 20 ? 1 : 0;
const lower = t => t.charAt(0).toLowerCase() + t.slice(1), titled = t => t.replace(/ (?!with )([a-z])/g, (m, q) => ' ' + q.toUpperCase());
// The habit that says most about a fish. Without one of these, the first that has no measurements in it.
const SIGNATURE = ['Venomous tail', 'Digs', 'Escape artist', 'Night feeder', 'Never just two', 'Keep one', 'Small mouth', 'Bubble nests', 'Eats snails', 'Eats small fish', 'Eats tiny fish', 'Greedy'];
function habitMove(id) {
  const all = CARE[id].habits, h = SIGNATURE.map(t => all.find(x => x[0] === t)).find(Boolean) || all.find(x => !/\d/.test(x[1])) || all[0];
  return {pic: HABIT_PIC[h[0]], title: titled(h[0]), text: noteTxt(h[1]).replace(/\.?$/, '.')};
}
function growthCard(f) {   // a fish: its size now, how much it has grown, and what it is like
  const F = fishFacts(f), {A, sp, now, last} = F, care = CARE[sp.id], many = f.count > 1, adult = Math.max(now, A.map.Linf);
  const grown = now - A.L0 > .05 && fl(now) !== fl(A.L0) && A.eNow * 365 >= 1, sure = last ? now === last.L : A.eNow * 365 < 1, look = lookOf(sp, now, f.sex === 'mix' ? '' : f.sex), b = spriteBox(look), [num, u] = fl(now).split(' ');
  const months = A.eNow * 12, time = months < 2 ? daysTxt(Math.max(1, Math.round(A.eNow * 365.25))).replace(/^(\d+) days$/, (t, d) => d >= 14 ? `${Math.round(d / 7)} weeks` : t) : monthWords(months), done = now >= adult * .85;
  const long = adult * sp.length_multiplier, tank = unit === 'cm' ? (long < 100 ? `${Math.round(long / 5) * 5} cm` : `${(long / 100).toFixed(1).replace(/\.0$/, '')} m`) : `${ft(long / 2.54)} ft`;
  return shareCard({kind: 'fish', stage: /^fry/.test(look) ? 'FRY' : done ? 'ADULT' : now < adult * .25 ? 'BABY' : 'GROWING', name: f.name.replace(/ \(sample\)$/, '') + (many ? ` \u00d7 ${f.count}` : ''),
    pre: sure ? '' : '\u2248', num, unit: u, strip: `${kindOf(sp, f.sex)}  \u00b7  ${sp.scientific_name}`,
    paint: ({fish, s, tw, floor}) => {   // whole screen pixels for each pixel of the drawing, so its squares stay even
      const w = Math.max(6, Math.floor(Math.min(tw * .84, 500 * b.w / b.h) * s / b.w / 3) * 3) * b.w / s, h = w * b.h / b.w; fish(look, (tw - w) / 2, (floor - h) / 2 + 6, w);
    },
    moves: [grown ? {pic: 'space', title: 'Growth Spurt', val: '+' + fl(now - A.L0), text: `Grew from ${fl(A.L0)} to ${fl(now)} in ${time}.`}
      : done ? {pic: 'space', title: 'All Grown Up', text: 'About as big as it is likely to get.'} : {pic: 'space', title: 'Just Getting Started', text: `Could grow another ${fl(adult - now)} from here.`}, habitMove(sp.id)],
    stats: [['water', span(...care.temp, ' \u00b0C')], ['pH', span(...care.ph)], [isDisc(sp) ? 'adult width' : 'adult', `\u2248 ${fl(adult)}`]],
    foot: adult >= 30 ? `Fully grown ${many ? 'they need' : 'it needs'} a tank about ${tank} long.` : `${many ? 'They eat' : 'It eats'} ${joinNames(care.foods.slice(0, 3).map(lower))}.`, no: cardNo(sp.id), rank: cardRank(sp.L_inf_cm)});
}
// Everyone in the tank, drawn to scale with each other in one to four rows, whichever shows them biggest.
function tankCard(T, M) {
  const all = []; M.gs.forEach(g => { for (let k = 0; k < g.n && k < 30; k++) { const id = lookOf(g.sp, g.at(0), g.sex === 'mix' ? (k % 2 ? 'm' : 'f') : g.sex), b = spriteBox(id); all.push({id, k, cm: drawnCm(id, g.at(0)), r: b.h / b.w}); } });
  const show = all.sort((a, b) => a.k - b.k || b.cm - a.cm).slice(0, 14).sort((a, b) => b.cm - a.cm), n = M.gs.reduce((a, g) => a + g.n, 0), used = Math.round(100 * M.need(0).vol / M.tank.gal), kinds = new Set(M.gs.map(g => g.sp.id)).size;
  const called = g => g.linked ? g.linked.name.replace(/ \(sample\)$/, '') : g.sp.name, names = M.gs.map(g => `${called(g)}${g.n > 1 ? `\u00a0\u00d7\u00a0${g.n}` : ''}`), big = M.gs.slice().sort((a, b) => b.at(0) - a.at(0))[0], [num, u] = volTxt(M.tank.gal).split(' '), w = waterState(T), o = M.outgrown;
  // the water that suits all of them, if there is any
  const lo = Math.max(...M.gs.map(g => CARE[g.sp.id].temp[0])), hi = Math.min(...M.gs.map(g => CARE[g.sp.id].temp[1]));
  const water = w.last ? {pic: 'water', title: 'Water Change', val: w.last.pct + '%', text: `Last done ${w.since ? daysTxt(w.since) + ' ago' : 'today'}. Repeats every ${w.every === 1 ? 'day' : daysTxt(w.every)}.`}
    : !n ? {pic: 'water', title: 'Fresh Start', text: 'Clean water and all the room in the world.'}
    : o === null ? {pic: 'space', title: 'Room to Grow', text: 'Should be big enough for years to come.'} : o <= 0 ? {pic: 'space', title: 'Tight Fit', text: 'Time for a bigger tank.'} : {pic: 'space', title: 'Room to Grow', val: monthWords(Math.max(1, o)), text: `Big enough until around ${dateAt(o)}.`};
  return shareCard({kind: 'tank', stage: 'TANK', name: T.name.replace(/ \(sample data\)$/, ''), num, unit: u, strip: `${n ? `${n} fish  \u00b7  ${kinds > 1 ? `${kinds} species` : big.sp.name}` : 'No fish yet'}  \u00b7  ${tkDims(M.tank)}`,
    moves: [n === 1 ? {pic: 'fry', title: 'Home Alone', text: `Just ${called(big)}${big.linked ? ', a fish with its own place' : ''}.`} : n ? {pic: 'fry', title: 'Residents', val: `\u00d7 ${n}`, text: joinNames(names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names) + '.'} : {pic: 'fry', title: 'Room for Rent', text: 'Waiting for its first fish.'}, water],
    stats: [['room used', !n ? '0%' : used > 100 ? 'over 100%' : used + '%'], ['water', n && lo <= hi ? span(lo, hi, ' \u00b0C') : '\u2013'], ['biggest', n ? fl(big.at(0)) : '\u2013']],
    foot: !n ? 'Which fish should move in first?' : n === 1 ? `${called(big)} has the whole tank to itself.` : M.gs.length < 2 ? (o !== null && o <= 0 ? 'They would love some more space.' : 'One happy group.') : `Biggest fish in here: ${called(big)}.`, no: 'TANK', rank: M.tank.gal >= 150 ? 2 : M.tank.gal >= 40 ? 1 : 0,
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
const showsFry = f => f.births.length > 0 && (!!f.fryOnly || layers(lbSpecies(f.speciesId)) || breedTab === 'fry');
function breedCard(f) {
  const sp = lbSpecies(f.speciesId), full = SP.find(s => s.id === sp.id), last = byDate(f.births).pop(), name = f.name.replace(/ \(sample\)$/, ''), eggs = layers(sp), day = d => plain(dateRange(d, d)).replace(/, \d{4}$/, '');
  const rnd = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); }, temp = ['water', span(...sp.temp_c, ' \u00b0C')], base = {kind: 'breed', no: cardNo(sp.id), rank: cardRank(full.L_inf_cm)};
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
    return shareCard({...base, stage: inNest ? 'EGGS' : 'FRY', name: f.fryOnly ? name : `${name}'s ${inNest ? 'eggs' : 'fry'}`, pre, num: String(num), strip: `${sp.name}  \u00b7  ${full.scientific_name}`,
      moves: [{pic: inNest ? 'eggs' : 'fry', title: inNest ? 'Eggs in the Nest' : 'New Brood', val: last.count ? `\u00d7 ${last.count}` : '', text: inNest ? `Laid ${born}. They hatch in a day or two.` : `${eggs ? 'Spawned' : 'Born'} ${born}, ${m.age ? ageWords(m.age) + ' ago' : 'today'}.`},
        inNest ? {pic: 'bubbles', title: 'Bubble Nest', text: 'The father looks after the eggs.'} : {pic: 'space', title: 'Growing Up', val: `\u2248 ${fl(m.now)}`, text: eggs ? (males ? 'Young males need their own space now.' : `Young males need their own space around ${day(addDays(m.born, sp.separate_weeks[0] * 7))}.`)
          : safe ? 'Big enough to swim with the adults.' : `Safe with the bigger fish at about ${fl(m.safe)}.`}],
      stats: [[inNest ? 'eggs' : 'fry', last.count != null ? String(last.count) : '\u2013'], temp, ['adult', `\u2248 ${fl(sp.adult_cm)}`]], foot: inNest ? 'Do not disturb.' : `Fed ${sp.fry_feeding}.`,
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
  return shareCard({...base, stage: eggs || p.why ? (now && now.belly < 2 ? 'RESTING' : eggs ? 'FEMALE' : 'MOTHER') : z < 0 ? 'OVERDUE' : a <= 0 ? 'ANY DAY' : a <= 4 ? 'DUE SOON' : 'EXPECTING', name,
    ...(from ? {pre: 'day', num: String(Math.max(0, daysBetween(isoDate(from), today)))} : chk ? {pre: 'belly', num: `${chk.belly}/5`} : {}), strip: `${kindOf(sp, 'f')}  \u00b7  ${full.scientific_name}`,
    moves: eggs ? [{pic: 'fry', title: 'First Spawn', text: 'Getting ready. No eggs yet.'}, habitMove(sp.id)]
      : [p.why ? {pic: 'fry', title: 'Fry Due', val: '?', text: 'Too early to tell.'} : z < 0 ? {pic: 'fry', title: 'Fry Overdue', text: `Expected ${when}.`} : {pic: 'fry', title: 'Fry Due', val: a <= 0 ? 'any day' : span(a, z, z === 1 ? ' day' : ' days'), text: `Likely ${when}.`},
        last ? {pic: 'peace', title: 'Last Brood', val: last.count != null ? `\u00d7 ${last.count}` : '', text: `Born ${day(isoDate(last.date))}. ${n} brood${n === 1 ? '' : 's'} logged so far.`} : {pic: 'peace', title: 'First Brood', text: 'No births logged yet.'}],
    stats: eggs ? [['spawns', '0'], temp, ['pH', span(...sp.ph)]] : [['belly', now ? `${now.belly} of 5` : '\u2013'], ['avg brood', avg === null ? '\u2013' : String(avg)], p.tempLogged ? ['water', `${p.temp} \u00b0C`] : temp],
    foot: eggs ? 'The father will build a nest of bubbles.' : p.why || z < 0 ? 'One mating can lead to several broods.' : a <= 0 ? 'The fry could arrive any time now.' : `Move her to ${sp.separate_to} a few days before.`,
    paint: k => {
      const {tw, floor} = k, m = last && !eggs && fryModel(f, last), home = m && m.age < 365 && (m.never || m.p50 > m.age), pic = herPic(f), b = spriteBox(pic);
      if (home) { boxOf(k, tw - 430, 46, 360, 190, .7); school(k, fryPic(f, m), Math.min(8, drawnCount(last)), 60, tw - 404, 66, 308, 128); }
      const w = Math.min(760, (home ? 330 : 430) * b.w / b.h), h = w * b.h / b.w; k.fish(pic, home ? Math.min((tw - w) / 2, tw - w - 230) : (tw - w) / 2, home ? floor - 26 - h : (floor - h) / 2 + 6, w);
    }});
}
// The round button in the corner of a tank. kind: fish, tank (with its id) or breed.
const shareBtn = (kind, what, id = '') => `<button type="button" class="sharebtn" onclick="shareIt(this, '${kind}', '${id}')" aria-label="${what}" title="${what}">${SHARE_ART}</button>`;
function cardFor(kind, id) {
  if (kind === 'fish') { const f = curFish(); return {cv: growthCard(f), name: f.name + ' growth'}; }
  if (kind === 'breed') { const f = curFemale(); return {cv: breedCard(f), name: f.name + (showsFry(f) ? ' fry' : ' breeding')}; }
  const x = homeList.find(h => h.T.id === id), T = TDB.tanks.find(t => t.id === id) || x.T; return {cv: tankCard(T, tankModel(T)), name: T.name.replace(/( tank)?( \(sample data\))?$/, '') + ' tank'};
}
let toastT = 0;
function toast(msg) {
  let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200);
}
// The share button makes the picture, then asks what to do with it: save it, or send it with the phone's own share menu.
let shareNow = null;   // {file, url, btn} while the popup is open
function shareModal() {
  let ov = $('shareov'); if (ov) return ov;
  ov = document.createElement('div'); ov.id = 'shareov'; ov.className = 'shareov'; ov.hidden = true;
  ov.innerHTML = `<div class="sharedlg" role="dialog" aria-modal="true" aria-labelledby="share_h" tabindex="-1">
    <div class="pickhead"><h2 id="share_h">Your card is ready</h2><button type="button" class="btn small" id="share_x">Close</button></div>
    <img id="share_img" alt="Preview of the card">
    <div class="sharego"><button type="button" class="btn" id="share_dl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>Download image</button>
      <button type="button" class="btn primary" id="share_go">${SHARE_ART}Share to friends</button></div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) closeShare(); });
  $('share_x').addEventListener('click', closeShare);
  $('share_dl').addEventListener('click', () => { saveCard(); closeShare(); });
  $('share_go').addEventListener('click', sendCard);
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
async function shareIt(btn, kind, id) {
  if (btn.disabled || shareNow) return; btn.disabled = true;
  try {
    if (document.fonts) await document.fonts.ready;
    const {cv, name} = cardFor(kind, id), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (!blob) throw new Error('no picture');
    const file = new File([blob], `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(-60).replace(/^-|-$/g, '')}.png`, {type: 'image/png'});
    const ov = shareModal(), can = !!(navigator.canShare && navigator.canShare({files: [file]}));
    shareNow = {file, url: URL.createObjectURL(blob), btn};
    $('share_img').src = shareNow.url; $('share_go').hidden = !can; $('share_dl').classList.toggle('primary', !can);
    ov.hidden = false; document.body.style.overflow = 'hidden'; popOpened(closeShare); ov.firstElementChild.focus({preventScroll: true});
  } catch (e) { toast('Could not make the picture. Please try again.'); } finally { btn.disabled = false; }
}
