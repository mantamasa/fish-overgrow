// =====================================================================
// EXTRAS: male or female, who can live together, water changes, and the growth card
// Put into the main script by build.ps1, next to the My fish code.
// =====================================================================

// ----- Male or female -----
// Only for species whose females have a drawing of their own. Kept on the fish itself, so My fish, My tanks and Home all show the same.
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
// Which species eat others, nip, or crossbreed comes from the pages linked under Growth & care.
// Those pages say "anything that fits in its mouth" but give no size. The share of the hunter's length used here is this app's own rough rule.
const HUNTS = {'red-tail-catfish': .5, 'endlicheri-bichir': .5, 'florida-gar': .5, 'tiger-shovelnose': .5, 'silver-arowana': .5, 'asian-arowana': .5, 'jardini-arowana': .5, 'motoro-stingray': .33, 'leopoldi-stingray': .33, 'clown-knifefish': .5, 'iridescent-shark': .5, 'peacock-bass': .5, 'datnoid': .5,
  'oscar': .33, 'black-ghost-knifefish': .33, 'bala-shark': .33, 'red-bellied-pacu': .33, 'giant-gourami': .33, 'tinfoil-barb': .33, 'angelfish': .25, 'blood-parrot': .25};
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
    const P = esc(p.name);
    if (now.length) add('bad', p, now[0], `${P} could eat ${joinNames(now.map(q => esc(q.name)))}`, `${P} is about ${fl(p.at(0))} and ${esc(now[0].name)} about ${fl(now[0].at(0))}. It eats anything that fits in its mouth.`);
    if (later.length) {
      later.sort((x, y) => x.m - y.m); const first = later[0];
      add('warn', p, first.q, `${P} could eat ${joinNames(later.map(x => esc(x.q.name)))} later`, `Maybe from around ${dateAt(first.m)}, when ${P} is about ${fl(p.at(first.m))}. It eats anything that fits in its mouth.`);
    }
    if (fine.length && !now.length && !later.length) add('note', p, fine[0], `Keep an eye on ${P}`, `It eats anything that fits in its mouth. ${joinNames(fine.map(q => esc(q.name)))} should stay too big for that.`);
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
function mixFlag(M) {   // a short word at the top of the page, which jumps down to the reasons
  const w = mixCheck(mixGroups(M)).worst; if (w !== 'bad' && w !== 'warn') return '';
  return `<button type="button" class="mixflag ${w}" onclick="$('mixcard').scrollIntoView({block: 'center'})">${w === 'bad' ? 'Not safe together' : 'Watch these fish'} &darr;</button>`;
}
function mixCard(M) {   // on My tanks; nothing to say about one kind of fish on its own, except bettas
  const gs = mixGroups(M), r = mixCheck(gs); if (!gs.length || (r.kinds < 2 && !r.list.length)) return '';
  const fine = `<div class="mx ok"><span class="mxp">${mixPic(gs[0])}${mixPic(gs.find(g => g.sp.id !== gs[0].sp.id) || gs[0])}</span><span class="mxt"><em>${LEVELS.ok}</em><b>No known problems between these</b><small>Still watch them for a few days whenever you add someone new.</small></span></div>`;
  return `<div class="card mix" id="mixcard"><h2>Can they live together?</h2>${r.list.map(mixRow).join('') || fine}
    <p class="hint">${r.water} A rough guide from the care pages, by size and species. Every fish has its own temper.</p></div>`;
}
// While adding a fish: how it would get on with the ones already in the chosen tank.
function mixPreview(p) {   // p: 'mt' on My tanks, 'nf' on My fish
  const box = $(p + '_mix'), pick = $(p + '_species'); if (!box || !pick) return;
  const sp = SP.find(s => s.id === pick.value), wrap = $(p + '_sex_wrap'); if (!sp) return;
  if (wrap) wrap.hidden = !hasSexes(sp.id);
  if (!mixTouched && pick.value === SP[0].id) { box.innerHTML = ''; return; }   // nothing picked yet: no warnings about the species the form starts with
  const v = p === 'nf' ? $('nf_tank').value : '', T = p === 'mt' ? TDB.tanks.find(t => t.id === TDB.sel) : v.startsWith('t:') ? TDB.tanks.find(t => t.id === v.slice(2)) : null;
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
function mixBuy(sp, L0, n) {
  const mine = ownTanks().filter(T => T.fish.length); if (!mine.length) return '';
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
function waterCard(T) {
  const w = waterState(T), pct = waterPct(T), opt = (v, t, on) => `<option value="${v}" ${on ? 'selected' : ''}>${t}</option>`;
  const every = WATER_EVERY.some(x => x[0] === w.every) ? WATER_EVERY : [...WATER_EVERY, [w.every, `Every ${daysTxt(w.every)}`]];
  const pcts = WATER_PCT.includes(pct) ? WATER_PCT : [...WATER_PCT, pct].sort((a, b) => a - b);
  const say = !w.last ? ['Not tracked yet', 'Log a change to start. The water in your tank then slowly turns cloudy until the next one.']
    : [w.left > 0 ? `Next in ${daysTxt(w.left)}` : w.left === 0 ? 'Due today' : `${daysTxt(-w.left)} late`, `Last changed ${showDate(w.last.date)}, about ${w.last.pct}%. ${w.left > 0 ? `Next around ${showDate(localISO(w.due))}.` : ''}`];
  return `<div class="card water" id="watercard"><h2>Water changes</h2><div class="wtop">${waterPic(w)}<div><b class="${w.last && w.left <= 0 ? 'late' : ''}">${say[0]}</b><p class="hint">${say[1]}</p></div></div>
    <div class="grid"><div><label for="wt_date">Date</label><input type="date" id="wt_date" max="${todayISO()}" value="${todayISO()}"></div>
      <div><label for="wt_pct">How much</label><select id="wt_pct">${pcts.map(p => opt(p, `About ${p}%`, p === pct)).join('')}</select></div>
      <div class="wide-m"><label for="wt_every">Remind me</label><select id="wt_every" onchange="setWaterEvery(this.value)">${every.map(([v, t]) => opt(v, t, v === w.every)).join('')}</select></div>
      <div class="row"><button class="btn primary" onclick="addWater()">Log water change</button></div></div><div class="hint" id="wt_msg"></div>
    ${w.log.length ? `<ul class="bhistory">${w.log.slice(0, 4).map(x => `<li><span class="bdate">${showDate(x.date)}</span><span>about ${x.pct}%</span><button class="btn small danger" aria-label="Delete the water change on ${showDate(x.date)}" onclick="delWater('${x.id}')">&times;</button></li>`).join('')}</ul>` : ''}
    <p class="hint">${waterTips(T).map(t => `${esc(t.name)}: ${t.text.charAt(0).toLowerCase() + t.text.slice(1)}. `).join('')}${waterTips(T).length ? 'Otherwise about' : 'About'} 25% a week suits most tanks (<a href="${WATER_SRC}" target="_blank" rel="noopener">Practical Fishkeeping</a>). The cloudy picture is only a reminder, not a water test.</p></div>`;
}
const curTank = () => TDB.tanks.find(t => t.id === TDB.sel);
function addWater() {
  const date = $('wt_date').value; if (!date || isoDate(date) > new Date()) { $('wt_msg').textContent = 'Pick a date that is not in the future.'; return; }
  logWater(curTank(), date, +$('wt_pct').value); $('wt_date').value = ''; renderTanks();
}
function delWater(id) { const T = curTank(); T.water = T.water.filter(w => w.id !== id); saveT(); renderTanks(); }
function setWaterEvery(v) { curTank().waterEvery = +v; saveT(); renderTanks(); }
function homeWater(id) {   // the button on Home: today's change, the usual amount, and the water clears as you watch
  const T = TDB.tanks.find(t => t.id === id); if (!T) return;
  logWater(T, todayISO(), waterPct(T)); homeDetails();
  const layer = document.querySelectorAll('#homeTanks > .hero')[homeIndex()].querySelector('.tmurk'); if (layer) layer.style.opacity = 0;
}

// ----- Share cards: a picture of a fish, a tank or a brood to send to friends -----
const SHARE_ART = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.700"/><circle cx="6" cy="12" r="2.700"/><circle cx="18" cy="19" r="2.700"/><path d="m8.400 10.600 7.200-4.200M8.400 13.400l7.200 4.200"/></svg>';
const SITE = 'mantamasa.github.io/fish-overgrow';   // the public address, printed on the card
const plain = html => { const el = document.createElement('textarea'); el.innerHTML = html; return el.value; };   // the page's text carries codes such as &ndash;
// The frame every card shares: a title, a tank for paint() to fill, two lines on the cabinet, the logo and the address.
function shareCard({title, sub, big, small, paint}) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), font = getComputedStyle(document.body).fontFamily, light = document.documentElement.dataset.theme === 'light';
  const K = light ? {bg: ['#d9eefc', '#eef7fd'], water: ['#8fd8f7', '#3a9fd8', '#1b74b0'], glass: '#ffffff', lid: '#ffffff', ink: '#0f2e45', soft: '#4a6880', box: '#ffffff', line: '#1272b8'}
    : {bg: ['#0a1629', '#050b17'], water: ['#1f5a93', '#0e3359', '#06182c'], glass: '#4a83b3', lid: '#293a50', ink: '#f1f8ff', soft: '#a9c6e2', box: '#0f2036', line: '#74bcf6'};
  const fill = (cols, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((x, i) => g.addColorStop(i / (cols.length - 1), x)); return g; };
  const box = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // text that shrinks, then ends in dots, rather than running off the card
  const text = (s, x, y, size, col, o = {}) => {
    const w = o.w || 900, set = z => { c.font = `${o.b || 800} ${z}px ${font}`; }; let z = size; set(z);
    while (c.measureText(s).width > w && z > size * .55) set(--z);
    if (c.measureText(s).width > w) { let t = s; while (t && c.measureText(t + '\u2026').width > w) t = t.slice(0, -1); s = t + '\u2026'; }
    c.fillStyle = col; c.textAlign = o.a || 'left'; c.fillText(s, x, y); return c.measureText(s).width;
  };
  c.fillStyle = fill(K.bg, 0, H); c.fillRect(0, 0, W, H);
  text(title, 70, 132, 92, K.ink, {w: 940});
  text(sub, 70, 190, 40, K.soft, {b: 700, w: 940});
  // the tank
  const tx = 60, ty = 262, tw = W - 120, th = 696;
  c.fillStyle = fill(K.water, ty, ty + th); c.fillRect(tx, ty, tw, th);
  c.save(); c.globalAlpha = light ? .4 : .16; c.fillStyle = fill(['#fff6dc', 'rgba(255,246,220,0)'], ty, ty + th * .8); c.beginPath(); c.moveTo(tx + tw * .2, ty); c.lineTo(tx + tw * .8, ty); c.lineTo(tx + tw, ty + th); c.lineTo(tx, ty + th); c.fill(); c.restore();
  for (let i = 0; i < 16; i++) { c.strokeStyle = `rgba(255,255,255,${(.12 + sprHash(i, 3, 8) * .25).toFixed(2)})`; c.lineWidth = 3; c.beginPath(); c.arc(tx + 40 + sprHash(i, 1, 8) * (tw - 80), ty + 60 + sprHash(i, 2, 8) * (th - 120), 6 + sprHash(i, 4, 8) * 14, 0, 6.3); c.stroke(); }
  for (let x = 0; x < tw; x += 12) for (let y = 0; y < 4; y++) { c.fillStyle = TK_C.gravel[Math.floor(sprHash(x, y, 5) * 4)]; c.fillRect(tx + x, ty + th - 48 + y * 12, 12, 12); }
  c.strokeStyle = K.glass; c.lineWidth = 8; c.strokeRect(tx, ty, tw, th);
  c.fillStyle = K.lid; box(tx - 18, ty - 34, tw + 36, 52, 18); c.fill();
  c.fillStyle = '#fff3dc'; c.fillRect(tx + 90, ty + 18, tw - 180, 9);
  const fish = (id, x, y, w, flip) => {   // x, y: its top left corner; w: width in px
    const b = spriteBox(id), h = w * b.h / b.w, bmp = fishBitmap(id, Math.min(Math.round(w), b.w));
    c.save(); c.imageSmoothingEnabled = false; if (flip) { c.translate(2 * x + w, 0); c.scale(-1, 1); } c.drawImage(bmp, x, y, w, h); c.restore();
  };
  paint({c, font, text, box, fish, tx, ty, tw, th});
  // the cabinet
  c.fillStyle = K.box; box(60, 984, W - 120, 190, 34); c.fill(); c.strokeStyle = K.line; c.globalAlpha = .45; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
  text(big, W / 2, 1074, 68, K.ink, {a: 'center', w: 880}); text(small, W / 2, 1134, 38, K.soft, {a: 'center', b: 700, w: 880});
  // the logo, taken from the one at the top of the page
  const mark = document.querySelector('.brand .logo svg'), name = 'TankGrowth';
  c.save(); c.translate(70, 1202); c.scale(1.35, 1.35); c.translate(-4, -11);
  mark.querySelectorAll('rect, path, circle, ellipse').forEach(el => {
    c.save(); const g = el.closest('g'), m = g && g.transform.baseVal.consolidate(); if (m) c.transform(m.matrix.a, m.matrix.b, m.matrix.c, m.matrix.d, m.matrix.e, m.matrix.f);
    c.fillStyle = getComputedStyle(el).fill; const n = a => +el.getAttribute(a) || 0;
    if (el.tagName === 'path') c.fill(new Path2D(el.getAttribute('d'))); else if (el.tagName === 'rect') { box(n('x'), n('y'), n('width'), n('height'), n('rx')); c.fill(); }
    else { c.beginPath(); c.ellipse(n('cx'), n('cy'), n('r') || n('rx'), n('r') || n('ry'), 0, 0, 6.3); c.fill(); }
    c.restore();
  });
  c.restore();
  text(name, 160, 1247, 44, K.ink); text(showDate(todayISO()), W - 70, 1247, 32, K.soft, {a: 'right', b: 700});
  text(SITE, 70, 1301, 30, K.soft, {b: 700, w: 940});
  return cv;
}
function growthCard(f) {   // the fish when you got it and now
  const F = fishFacts(f), {A, sp, now, last} = F;
  // the fish then and now, to the same scale; one that hasn't grown yet is shown beside its adult size
  const sure = m => m ? '' : '\u2248 ', grown = now - A.L0 > .05 && A.eNow * 365 >= 1;
  const small = grown ? {cm: A.L0, l: `${fl(A.L0)}`, s: showDate(f.acquired)} : {cm: now, l: `${sure(!last && A.eNow * 365 < 1)}${fl(now)}`, s: 'today'};
  const big = grown ? {cm: now, l: `${sure(last && now === last.L)}${fl(now)}`, s: 'today'} : {cm: Math.max(now, A.map.Linf), l: `\u2248 ${fl(A.map.Linf)}`, s: 'fully grown'};
  [small, big].forEach(x => { x.look = lookOf(sp, x.cm, f.sex === 'mix' ? '' : f.sex); x.b = spriteBox(x.look); x.w = drawnCm(x.look, x.cm); });
  const months = A.eNow * 12, time = months < 2 ? daysTxt(Math.max(1, Math.round(A.eNow * 365.25))).replace(/^(\d+) days$/, (s, d) => d >= 14 ? `${Math.round(d / 7)} weeks` : s) : monthWords(months);
  return shareCard({title: f.name.replace(/ \(sample\)$/, '') + (f.count > 1 ? ` \u00d7 ${f.count}` : ''), sub: kindOf(sp, f.sex),
    big: grown ? `Grew ${fl(now - A.L0)}` : `Could reach ${fl(A.map.Linf)}`,
    small: grown ? `in ${time}${now / A.L0 >= 1.5 ? ` \u00b7 ${(now / A.L0).toFixed(1).replace(/\.0$/, '')} times as ${isDisc(sp) ? 'wide' : 'long'}` : ''}` : 'when fully grown',
    paint: ({c, font, text, fish, tx, ty, tw, th}) => {
      // both fish, each with its ruler and label under it (LAB), share the height between the lamp and the gravel
      const LAB = 86, room = th - 60 - 58, tall = x => x.w * x.b.h / x.b.w, k = Math.min(860 / big.w, (room - 2 * LAB - 30) / (tall(small) + tall(big)));
      const hs = Math.max(22 * small.b.h / small.b.w, tall(small) * k), hb = tall(big) * k, gap = Math.max(10, (room - 2 * LAB - hs - hb) / 3), top = ty + 46 + gap;
      const draw = (x, left, cy) => {
        const all = Math.max(22, x.w * k), h = all * x.b.h / x.b.w, w = all * x.cm / x.w; fish(x.look, left, cy - h / 2, all); left += all - w;   // a ray's ruler is under its disc, not its tail
        const y = cy + h / 2 + 26; c.fillStyle = '#ffffff'; c.fillRect(left, y, w, 5); c.fillRect(left, y - 10, 5, 25); c.fillRect(left + w - 5, y - 10, 5, 25);
        c.save(); c.shadowColor = 'rgba(0,30,60,.55)'; c.shadowBlur = 10;
        const wide = w > 330, x0 = wide ? left + w / 2 : left; c.font = `800 44px ${font}`;
        const lw = c.measureText(x.l).width; c.font = `700 30px ${font}`; const sw = c.measureText(x.s).width, start = wide ? x0 - (lw + 16 + sw) / 2 : x0;
        text(x.l, start, y + 58, 44, '#ffffff'); text(x.s, start + lw + 16, y + 58, 30, '#e6f4ff', {b: 700}); c.restore();
      };
      const bw = big.w * k; draw(small, 110, top + hs / 2); draw(big, tx + (tw - bw) / 2, top + hs + LAB + gap + hb / 2);
    }});
}
// Everyone in the tank, drawn to scale with each other in one to four rows, whichever shows them biggest.
function tankCard(T, M) {
  const all = []; M.gs.forEach(g => { for (let k = 0; k < g.n && k < 30; k++) { const id = lookOf(g.sp, g.at(0), g.sex === 'mix' ? (k % 2 ? 'm' : 'f') : g.sex), b = spriteBox(id); all.push({id, k, cm: drawnCm(id, g.at(0)), r: b.h / b.w}); } });
  const show = all.sort((a, b) => a.k - b.k || b.cm - a.cm).slice(0, 14).sort((a, b) => b.cm - a.cm), n = M.gs.reduce((a, g) => a + g.n, 0), used = Math.round(100 * M.need(0).vol / M.tank.gal);
  const names = M.gs.map(g => `${g.linked ? g.linked.name : g.sp.name}${g.n > 1 ? ` \u00d7 ${g.n}` : ''}`), kinds = new Set(M.gs.map(g => g.sp.id)).size;
  return shareCard({title: T.name.replace(/ \(sample data\)$/, ''), sub: `${tn(M.tank)} \u00b7 ${tkDims(M.tank)}`,
    big: !n ? 'Ready for fish' : n === 1 ? `${names[0]}, ${fl(M.gs[0].at(0))}` : `${n} fish${kinds > 1 ? ` \u00b7 ${kinds} species` : ''}`,
    small: !n ? 'An empty tank, for now' : n === 1 ? `using ${used > 100 ? 'more than all' : used + '%'} of the room` : joinNames(names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names),
    paint: ({fish, tx, ty, tw, th}) => {
      if (!show.length) return;
      const W = tw - 70, H = th - 120, px = (x, s) => Math.max(30, x.cm * s); let best = null;
      for (let R = 1; R <= Math.min(4, show.length); R++) {
        const rows = Array.from({length: R}, () => ({fish: [], w: 0, h: 0}));
        show.forEach(x => { const r = rows.slice().sort((a, b) => a.w - b.w)[0]; r.fish.push(x); r.w += x.cm; r.h = Math.max(r.h, x.cm * x.r); });
        const s = Math.min(W * .86 / Math.max(...rows.map(r => r.w)), H * .84 / rows.reduce((a, r) => a + r.h, 0)); if (!best || s > best.s) best = {rows, s};
      }
      const {rows, s} = best; rows.sort((a, b) => a.h - b.h);   // small ones higher up
      const free = (H - rows.reduce((a, r) => a + r.h * s, 0)) / rows.length; let y = ty + 52;
      rows.forEach((r, ri) => {
        const gap = Math.max(0, W - r.fish.reduce((a, x) => a + px(x, s), 0)) / (r.fish.length + 1), nudge = rows.length < 2 ? 0 : (ri % 2 ? -.35 : .35) * gap, mid = y + (r.h * s + free) / 2; let x = tx + 35 + gap + nudge;
        r.fish.forEach((f, i) => { const w = px(f, s); fish(f.id, x, mid - w * f.r / 2 + (r.fish.length > 1 ? (i % 2 ? 1 : -1) * free * .16 : 0), w); x += w + gap; });
        y += r.h * s + free;
      });
    }});
}
// Breeding: the brood when that is what's on screen, or else the mother and when she is due.
const showsFry = f => f.births.length > 0 && (!!f.fryOnly || layers(lbSpecies(f.speciesId)) || breedTab === 'fry');
function breedCard(f) {
  const sp = lbSpecies(f.speciesId), last = byDate(f.births).pop(), name = f.name.replace(/ \(sample\)$/, ''), eggs = layers(sp);
  const rnd = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); };
  const boxOf = ({c, box}, x, y, w, h, k) => {   // the clear breeder box, hung from the rim; k: how big its parts are drawn
    c.save(); c.fillStyle = 'rgba(255,255,255,.1)'; box(x, y, w, h, 22 * k); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5 * k; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.moveTo(x + w * .62, y + 6); c.lineTo(x + w * .78, y + 6); c.lineTo(x + w * .66, y + h - 6); c.lineTo(x + w * .5, y + h - 6); c.fill();
    c.fillStyle = 'rgba(4,18,38,.38)'; for (let i = x + 26 * k; i < x + w - 30 * k; i += 26 * k) c.fillRect(i, y + h - 34 * k, 10 * k, 20 * k);
    c.fillStyle = '#c3dcf1'; box(x - 14 * k, y - 10 * k, w + 28 * k, 22 * k, 8 * k); c.fill(); [x + 40 * k, x + w - 100 * k].forEach(a => { box(a, y - 30 * k, 60 * k, 52 * k, 10 * k); c.fill(); }); c.restore();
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
    const m = fryModel(f, last), id = fryPic(f, m), n = Math.min(14, drawnCount(last)), inNest = eggs && m.age < sp.hatch_days[0];
    return shareCard({title: f.fryOnly ? name : `${name}'s fry`, sub: sp.name,
      big: inNest ? 'Eggs in the nest' : last.count != null ? `${last.count} fry` : 'New fry',
      small: inNest ? `laid ${plain(dateRange(m.born, m.born))}` : `${ageWords(m.age)} old \u00b7 about ${fl(m.now)} long`,
      paint: k => {
        const {tx, ty, tw, th} = k, size = 84 + 74 * Math.min(1, m.now / (m.safe || sp.adult_cm));
        if (eggs) { school(k, id, n, size, tx + 70, ty + 80, tw - 140, th - 190); return; }
        boxOf(k, tx + 90, ty + 44, tw - 180, 390, 1); school(k, id, n, size, tx + 130, ty + 80, tw - 260, 290);
        const b = spriteBox(herPic(f)), w = Math.min(330, 160 * b.w / b.h); if (!f.fryOnly) k.fish(herPic(f), tx + tw - w - 90, ty + th - 132 - w * b.h / b.w / 2, w, true);
      }});
  }
  const p = eggs ? {why: true} : predictDrop(f), today = isoDate(todayISO()), a = p.why ? 0 : daysBetween(today, p.start), z = p.why ? 0 : daysBetween(today, p.end), n = f.births.length;
  const seen = `${n} ${eggs ? 'spawn' : 'birth'}${n === 1 ? '' : 's'} logged so far`;
  return shareCard({title: name, sub: kindOf(sp, 'f'),
    big: eggs ? 'Getting ready to spawn' : p.why ? 'No due date yet' : z < 0 ? 'Fry are overdue' : a <= 0 ? 'Fry any day now' : a === z ? `Fry due in ${daysTxt(a)}` : `Fry due in ${a}\u2013${z} days`,
    small: p.why ? seen : `${z < 0 ? 'expected ' : ''}${plain(between(p.start, p.end))}`,
    paint: k => {
      const {tx, ty, tw, th} = k, m = last && !eggs && fryModel(f, last), home = m && m.age < 365 && (m.never || m.p50 > m.age), b = spriteBox(herPic(f));
      if (home) { boxOf(k, tx + tw - 420, ty + 40, 350, 190, .6); school(k, fryPic(f, m), Math.min(8, drawnCount(last)), 58, tx + tw - 396, ty + 62, 302, 130); }
      const w = Math.min(700, (home ? 330 : 430) * b.w / b.h), h = w * b.h / b.w; k.fish(herPic(f), tx + (tw - w) / 2, ty + (home ? 250 + (th - 310 - h) / 2 : 46 + (th - 106 - h) / 2), w);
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
  ov.hidden = true; document.body.style.overflow = '';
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
    ov.hidden = false; document.body.style.overflow = 'hidden'; ov.firstElementChild.focus({preventScroll: true});
  } catch (e) { toast('Could not make the picture. Please try again.'); } finally { btn.disabled = false; }
}
