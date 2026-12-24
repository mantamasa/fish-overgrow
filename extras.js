// =====================================================================
// EXTRAS: male or female, who can live together, water changes, and the growth card
// Put into the main script by build.ps1, next to the My fish code.
// =====================================================================

// ----- Male or female -----
// Only for species whose females have a drawing of their own. Kept on the fish itself, so My fish, My tanks and Home all show the same.
const SEXES = {m: 'Male', f: 'Female', mix: 'Both'};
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
const HUNTS = {'red-tail-catfish': .5, 'endlicheri-bichir': .5, 'florida-gar': .5, 'tiger-shovelnose': .5, 'silver-arowana': .5, 'clown-knifefish': .5, 'iridescent-shark': .5,
  'oscar': .33, 'black-ghost-knifefish': .33, 'bala-shark': .33, 'red-bellied-pacu': .33, 'giant-gourami': .33, 'tinfoil-barb': .33};
const CROSSES = [['guppy', 'endler'], ['platy', 'swordtail']], NIPS = [['clown-loach', 'guppy'], ['clown-loach', 'betta']];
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
  const me = {sp, n, name: `the new ${sp.name}`, at: m => curve.at(m), ...readSex(p + '_sex', sp.id)};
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

// ----- Growth card: a picture to send to friends -----
const SHARE_ART = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.700"/><circle cx="6" cy="12" r="2.700"/><circle cx="18" cy="19" r="2.700"/><path d="m8.400 10.600 7.200-4.200M8.400 13.400l7.200 4.200"/></svg>';
function growthCard(f) {
  const F = fishFacts(f), {A, sp, now, last} = F, W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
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
  text(f.name.replace(/ \(sample\)$/, '') + (f.count > 1 ? ` \u00d7 ${f.count}` : ''), 70, 132, 92, K.ink, {w: 940});
  text(sp.name + (SEXES[f.sex] && f.sex !== 'mix' ? ` \u00b7 ${SEXES[f.sex].toLowerCase()}` : ''), 70, 190, 40, K.soft, {b: 700, w: 940});
  // the tank
  const tx = 60, ty = 262, tw = W - 120, th = 720;
  c.fillStyle = fill(K.water, ty, ty + th); c.fillRect(tx, ty, tw, th);
  c.save(); c.globalAlpha = light ? .4 : .16; c.fillStyle = fill(['#fff6dc', 'rgba(255,246,220,0)'], ty, ty + th * .8); c.beginPath(); c.moveTo(tx + tw * .2, ty); c.lineTo(tx + tw * .8, ty); c.lineTo(tx + tw, ty + th); c.lineTo(tx, ty + th); c.fill(); c.restore();
  for (let i = 0; i < 16; i++) { c.strokeStyle = `rgba(255,255,255,${(.12 + sprHash(i, 3, 8) * .25).toFixed(2)})`; c.lineWidth = 3; c.beginPath(); c.arc(tx + 40 + sprHash(i, 1, 8) * (tw - 80), ty + 60 + sprHash(i, 2, 8) * (th - 120), 6 + sprHash(i, 4, 8) * 14, 0, 6.3); c.stroke(); }
  for (let x = 0; x < tw; x += 12) for (let y = 0; y < 4; y++) { c.fillStyle = TK_C.gravel[Math.floor(sprHash(x, y, 5) * 4)]; c.fillRect(tx + x, ty + th - 48 + y * 12, 12, 12); }
  c.strokeStyle = K.glass; c.lineWidth = 8; c.strokeRect(tx, ty, tw, th);
  c.fillStyle = K.lid; box(tx - 18, ty - 34, tw + 36, 52, 18); c.fill();
  c.fillStyle = '#fff3dc'; c.fillRect(tx + 90, ty + 18, tw - 180, 9);
  // the fish then and now, to the same scale; one that hasn't grown yet is shown beside its adult size
  const sure = m => m ? '' : '\u2248 ', grown = now - A.L0 > .05 && A.eNow * 365 >= 1;
  const small = grown ? {cm: A.L0, l: `${fl(A.L0)}`, s: showDate(f.acquired)} : {cm: now, l: `${sure(!last && A.eNow * 365 < 1)}${fl(now)}`, s: 'today'};
  const big = grown ? {cm: now, l: `${sure(last && now === last.L)}${fl(now)}`, s: 'today'} : {cm: Math.max(now, A.map.Linf), l: `\u2248 ${fl(A.map.Linf)}`, s: 'fully grown'};
  [small, big].forEach(x => { x.look = lookOf(sp, x.cm, f.sex === 'mix' ? '' : f.sex); x.b = spriteBox(x.look); });
  // both fish, each with its ruler and label under it (LAB), share the height between the lamp and the gravel
  const LAB = 86, room = th - 60 - 58, tall = x => x.cm * x.b.h / x.b.w, k = Math.min(860 / big.cm, (room - 2 * LAB - 30) / (tall(small) + tall(big)));
  const hs = Math.max(22 * small.b.h / small.b.w, tall(small) * k), hb = tall(big) * k, gap = Math.max(10, (room - 2 * LAB - hs - hb) / 3), top = ty + 46 + gap;
  const draw = (x, left, cy) => {
    const w = Math.max(22, x.cm * k), h = w * x.b.h / x.b.w, bmp = fishBitmap(x.look, Math.min(Math.round(w), x.b.w));
    c.imageSmoothingEnabled = false; c.drawImage(bmp, left, cy - h / 2, w, h);
    const y = cy + h / 2 + 26; c.fillStyle = '#ffffff'; c.fillRect(left, y, w, 5); c.fillRect(left, y - 10, 5, 25); c.fillRect(left + w - 5, y - 10, 5, 25);
    c.save(); c.shadowColor = 'rgba(0,30,60,.55)'; c.shadowBlur = 10;
    const wide = w > 330, x0 = wide ? left + w / 2 : left; c.font = `800 44px ${font}`;
    const lw = c.measureText(x.l).width; c.font = `700 30px ${font}`; const sw = c.measureText(x.s).width, start = wide ? x0 - (lw + 16 + sw) / 2 : x0;
    text(x.l, start, y + 58, 44, '#ffffff'); text(x.s, start + lw + 16, y + 58, 30, '#e6f4ff', {b: 700}); c.restore();
  };
  const bw = big.cm * k; draw(small, 110, top + hs / 2); draw(big, tx + (tw - bw) / 2, top + hs + LAB + gap + hb / 2);
  // the cabinet
  c.fillStyle = K.box; box(60, 1010, W - 120, 190, 34); c.fill(); c.strokeStyle = K.line; c.globalAlpha = .45; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1;
  const months = A.eNow * 12, time = months < 2 ? daysTxt(Math.max(1, Math.round(A.eNow * 365.25))).replace(/^(\d+) days$/, (s, d) => d >= 14 ? `${Math.round(d / 7)} weeks` : s) : monthWords(months);
  text(grown ? `Grew ${fl(now - A.L0)}` : `Could reach ${fl(A.map.Linf)}`, W / 2, 1100, 68, K.ink, {a: 'center', w: 880});
  text(grown ? `in ${time}${now / A.L0 >= 1.5 ? ` \u00b7 ${(now / A.L0).toFixed(1).replace(/\.0$/, '')} times as long` : ''}` : 'when fully grown', W / 2, 1160, 38, K.soft, {a: 'center', b: 700, w: 880});
  // the logo, taken from the one at the top of the page
  const mark = document.querySelector('.brand .logo svg'), name = 'TankGrowth';
  c.save(); c.translate(70, 1232); c.scale(1.35, 1.35); c.translate(-4, -11);
  mark.querySelectorAll('rect, path, circle, ellipse').forEach(el => {
    c.save(); const g = el.closest('g'), m = g && g.transform.baseVal.consolidate(); if (m) c.transform(m.matrix.a, m.matrix.b, m.matrix.c, m.matrix.d, m.matrix.e, m.matrix.f);
    c.fillStyle = getComputedStyle(el).fill; const n = a => +el.getAttribute(a) || 0;
    if (el.tagName === 'path') c.fill(new Path2D(el.getAttribute('d'))); else if (el.tagName === 'rect') { box(n('x'), n('y'), n('width'), n('height'), n('rx')); c.fill(); }
    else { c.beginPath(); c.ellipse(n('cx'), n('cy'), n('r') || n('rx'), n('r') || n('ry'), 0, 0, 6.3); c.fill(); }
    c.restore();
  });
  c.restore();
  text(name, 160, 1277, 44, K.ink); text(showDate(todayISO()), W - 70, 1277, 32, K.soft, {a: 'right', b: 700});
  return cv;
}
let toastT = 0;
function toast(msg) {
  let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200);
}
// Phones open their own share menu. Where that isn't possible, and on computers, the picture is downloaded instead.
async function shareGrowth(btn) {
  const f = curFish(); if (!f || btn.disabled) return; btn.disabled = true;
  try {
    if (document.fonts) await document.fonts.ready;
    const blob = await new Promise(r => growthCard(f).toBlob(r, 'image/png')); if (!blob) throw new Error('no picture');
    const file = new File([blob], `${f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'my-fish'}-growth.png`, {type: 'image/png'});
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({files: [file]})) {
      try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === 'AbortError') return; }   // closed the menu: nothing more to do
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    toast('Growth card saved to your downloads');
  } catch (e) { toast('Could not make the picture. Please try again.'); } finally { btn.disabled = false; }
}
