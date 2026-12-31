// =====================================================================
// BREEDING: female livebearers, checks, births and the next drop window
// Uses helpers from the main script: $, esc, uid, todayISO, isoDate, showDate, TDB.
// =====================================================================
const LB = /*LIVEBEARERS*/null;
const BKEY = 'fishgrow.breeding.v1';
let BDB = {females: [], sel: null};
let addingFemale = false, addingFry = false;
// An entry with fryOnly set is a batch of young with no mother logged: one birth date, and nothing about pregnancy.
let bDemo = null;   // while the breeding tour shows Bella: {mine: your own list, n: how many babies she had}. Nothing is saved then
function saveB() { if (bDemo) return; try { localStorage.setItem(BKEY, JSON.stringify({...BDB, females: toStore(BDB.females)})); } catch (e) {} }

const BELLY = ['1 - flat, no dark spot', '2 - slightly rounded', '3 - rounded, spot getting darker', '4 - big belly, dark spot', '5 - very big or boxy, looks ready'];
// With no birth logged: how much of a pregnancy is probably left at each belly score (a rough guess).
const BELLY_LEFT = {2: [0.5, 1], 3: [0.3, 0.75], 4: [0.1, 0.4], 5: [0, 0.2]};
const BEHAVIOUR = ['Hiding', 'Near the heater or surface', 'Not eating'];
const DAY_MS = 864e5;
BDB = loadSaved(BKEY, 'females');

const lbSpecies = id => LB.species.find(s => s.id === id) || LB.species[0];
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + Math.round(n)); return d; };
const daysBetween = (a, b) => Math.round((b - a) / DAY_MS);
const byDate = list => list.slice().sort((a, b) => a.date.localeCompare(b.date));
function dateRange(a, b) {
  const thisYear = new Date().getFullYear();
  const md = d => dateTxt(d, {month: 'short', day: 'numeric'}) + (d.getFullYear() !== thisYear ? ', ' + d.getFullYear() : '');
  if (+a === +b) return md(a);
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth())
    return `${dateTxt(a, {month: 'short'})} ${a.getDate()}&ndash;${b.getDate()}` + (b.getFullYear() !== thisYear ? ', ' + b.getFullYear() : '');
  return `${md(a)} &ndash; ${md(b)}`;
}

// The same range inside a sentence: "between Dec 29 and Jan 9, 2027".
function between(a, b) {
  const one = d => dateRange(d, d), sameYear = a.getFullYear() === b.getFullYear();
  return +a === +b ? `around ${one(a)}` : `between ${sameYear ? one(a).replace(/, \d+$/, '') : one(a)} and ${one(b)}`;
}

// The next drop window. Returns {why} when there is not enough to go on.
function predictDrop(f, today = isoDate(todayISO())) {
  const sp = lbSpecies(f.speciesId);
  const births = byDate(f.births), checks = byDate(f.obs), last = births[births.length - 1];
  const tempCheck = checks.filter(o => o.temp != null && daysBetween(isoDate(o.date), today) <= 90).pop();
  const temp = tempCheck ? tempCheck.temp : LB.reference_temp_c;
  const speed = 1 - LB.percent_faster_per_degree / 100 * (Math.min(30, Math.max(20, temp)) - LB.reference_temp_c);
  const lo = sp.gestation_days[0] * speed, hi = sp.gestation_days[1] * speed;
  const base = {sp, temp, tempLogged: !!tempCheck, lo, hi};
  const after = checks.filter(o => !last || o.date > last.date).pop();   // latest check since the last birth
  const ready = after && after.belly === 5 ? after : null;

  // A known mating date counts for a first brood, or after a break too long for stored sperm to explain.
  const mated = f.mated && (!last || daysBetween(isoDate(last.date), isoDate(f.mated)) > hi) ? f.mated : null;
  if (mated) {
    const start = addDays(isoDate(mated), lo), end = addDays(isoDate(mated), hi);
    if (daysBetween(end, today) <= 7) return {...base, start, end, missed: 0, ready, fromMating: mated, confidence: 'Low to fair'};
  }

  if (last) {
    const gaps = births.slice(1).map((b, i) => daysBetween(isoDate(births[i].date), isoDate(b.date)));
    // Very long gaps usually mean a brood went unnoticed; very short ones are usually a typo.
    const own = gaps.filter(g => g >= sp.gestation_days[0] * 0.6 && g <= sp.gestation_days[1] * 1.5);
    const n = own.length, w = n / (n + 2), ownMean = n ? own.reduce((a, b) => a + b, 0) / n : 0;
    const mid = (lo + hi) / 2, centre = n ? w * ownMean + (1 - w) * mid : mid;
    let half = (hi - lo) / 2 * (1 - 0.6 * w);
    if (n >= 2) half = Math.max(half, Math.sqrt(own.reduce((a, g) => a + (g - ownMean) ** 2, 0) / n));
    half = Math.max(2, half);
    let start = addDays(isoDate(last.date), centre - half), end = addDays(isoDate(last.date), centre + half), missed = 0;
    while (daysBetween(end, today) > 7 && missed < 24) { start = addDays(start, centre); end = addDays(end, centre); missed++; }
    return {...base, start, end, missed, ready, last, n, ownMean, skipped: gaps.length - n,
      confidence: n >= 3 && !missed ? 'Fair' : n >= 1 && !missed ? 'Low to fair' : 'Low'};
  }

  if (!after) return {...base, why: 'Log a check or a past birth to get a prediction.'};
  if (after.belly < 2) return {...base, why: 'She did not look pregnant at the last check. Check again in a week or so.'};
  const left = BELLY_LEFT[after.belly], seen = isoDate(after.date);
  const start = addDays(seen, left[0] * lo), end = addDays(seen, left[1] * hi);
  if (daysBetween(end, today) > 7) return {...base, why: 'The window from the last check has passed. Log a new check, or the birth if you saw one.'};
  return {...base, start, end, missed: 0, ready, fromBelly: after, confidence: 'Very low'};
}

// Two boxes: moving her comes first because it is the next thing to do, then when the fry are due.
function dropCallout(f, p) {
  const name = esc(f.name);
  if (p.why) return `<div class="callout warn"><b>No prediction yet</b>${p.why}</div>`;
  const today = isoDate(todayISO()), toStart = daysBetween(today, p.start), toEnd = daysBetween(today, p.end);
  const move = addDays(p.start, -3), toMove = daysBetween(today, move);
  const big = toEnd < 0 ? 'Overdue' : toStart <= 0 ? 'Any day now' : toStart === toEnd ? `${toStart} day${toStart === 1 ? '' : 's'}` : `${toStart}&ndash;${toEnd} days`;
  const noYear = s => s.replace(/, \d{4}/g, '');   // these dates are weeks away at most, so the year only takes up room
  // Looking ready at a check in the last two weeks beats the dates. An older one may belong to a brood that was missed.
  const early = toMove > 0 && p.ready && daysBetween(isoDate(p.ready.date), today) <= 14, soon = toMove <= 0 || early, page = soon ? today : move;
  const moveBox = toEnd < 0 ? '' : `<div class="upcard mv${toMove > 4 && !early ? ' calm' : ''}"><div><span class="ul">Move ${name}${soon ? '' : ' in'}</span> <span class="ub">${soon ? 'now' : `${toMove} day${toMove === 1 ? '' : 's'}`}</span>
    <span class="ut">${early ? `To ${p.sp.separate_to}. She looked ready on ${noYear(dateRange(isoDate(p.ready.date), isoDate(p.ready.date)))}.` : soon ? `To ${p.sp.separate_to}, if she is not in one yet.` : `Around ${noYear(dateRange(move, move))}, to ${p.sp.separate_to}.`}</span></div>
    ${statCalPic(dateTxt(page, {month: 'short'}).toUpperCase(), page.getDate(), noYear(dateRange(page, page)))}</div>`;
  const extra = [];
  if (p.ready) extra.push(`Belly score 5 logged ${showDate(p.ready.date)}: watch her closely, it could be sooner.`);
  if (p.missed) extra.push(`No birth has been logged since ${showDate(p.last.date)}, so this assumes ${p.missed === 1 ? 'one brood' : p.missed + ' broods'} went unnoticed.`);
  const from = isoDate(p.fromMating || (p.last ? p.last.date : p.fromBelly.date));
  const pct = Math.max(4, Math.min(100, Math.round(100 * (today - from) / Math.max(1, p.start - from))));
  return moveBox + `<div class="upcard${toStart > 0 ? ' calm' : ''}"><span class="ul">${toStart > 0 ? 'Fry due in' : 'Fry due'}</span><span class="ub">${big}</span>
    <span class="ut">Likely to drop ${noYear(between(p.start, p.end))}.${toEnd < 0 ? ` The window passed ${-toEnd} day${toEnd === -1 ? '' : 's'} ago. Log the birth if it happened.` : ''}</span>
    <span class="um"><i style="width:${pct}%"></i></span><span class="ue"><span>${p.fromMating ? 'mated ' : p.last ? 'last birth ' : 'checked '}${dateRange(from, from)}</span><span>${p.confidence} confidence</span></span>
    ${extra.length ? `<span class="megawarn">${extra.join('<br>')}</span>` : ''}</div>`;
}

function dropWorking(p) {
  const days = x => Math.round(x);
  const rows = [
    ['Usual pregnancy', `${p.sp.gestation_days[0]} to ${p.sp.gestation_days[1]} days at ${LB.reference_temp_c} &deg;C`],
    ['Water temperature', p.tempLogged ? `${p.temp} &deg;C, so ${days(p.lo)} to ${days(p.hi)} days` : `not logged, assuming ${LB.reference_temp_c} &deg;C`]
  ];
  if (p.fromMating) {
    rows.push(['Counting from', `the mating date, ${showDate(p.fromMating)}`]);
  } else if (p.last) {
    rows.push(['Counting from', `her birth on ${showDate(p.last.date)}`]);
    rows.push(['Her own timing', p.n ? `${p.n} gap${p.n === 1 ? '' : 's'} between births, average ${days(p.ownMean)} days` : 'needs 2 logged births']);
    if (p.skipped) rows.push(['Ignored', `${p.skipped} unusual gap${p.skipped === 1 ? '' : 's'} (a missed brood or a wrong date)`]);
  } else if (p.fromBelly) {
    rows.push(['Counting from', `belly score ${p.fromBelly.belly} on ${showDate(p.fromBelly.date)} (a rough guess, no birth logged)`]);
  }
  if (p.confidence) rows.push(['Confidence', p.confidence]);
  return `<dl class="bworking">${rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>`;
}

const layers = sp => sp.kind === 'eggs';   // bettas lay eggs in a nest; the others give birth
const bTankName = id => (TDB.tanks.find(t => t.id === id) || {}).name || 'No tank chosen';
const bTankLink = id => TDB.tanks.some(t => t.id === id) ? `<button type="button" class="linkbtn" onclick="openTank('${id}')">${esc(bTankName(id))}</button>` : bTankName(id);
const bTankOptions = cur => `<option value="">No tank chosen</option>` + ownTanks().map(t => `<option value="${t.id}" ${t.id === cur ? 'selected' : ''}>${esc(t.name)}</option>`).join('');

// ----- Fry: growth from birth, and when they are too big to be eaten -----
// The largest fish the fry would meet: the one typed in, or else the biggest of her own kind (adult) and her tank's fish today.
function biggestMate(f) {
  const sp = lbSpecies(f.speciesId);
  if (f.bigCm > 0) return {cm: f.bigCm, what: 'the size you entered', own: true};
  let out = {cm: sp.adult_cm, what: `an adult ${sp.name.toLowerCase()}`};
  const T = TDB.tanks.find(t => t.id === f.tankId);
  if (T) tankModel(T).gs.forEach(g => { if (g.at(0) > out.cm) out = {cm: g.at(0), id: g.sp.id, what: `the ${g.sp.name.toLowerCase()} in ${T.name}`}; });
  return out;
}
// Fit the growth rate to a brood's logged lengths (the species value acts as a soft starting guess), then find when it passes the safe size.
function fryModel(f, b) {
  const sp = lbSpecies(f.speciesId), L0 = sp.birth_cm, born = isoDate(b.date), mate = biggestMate(f), safe = mate.cm * sp.safe_fraction;
  const obs = byDate(b.lengths || []).map(m => ({t: Math.max(0, (isoDate(m.date) - born) / YR), L: m.cm}));
  const Linf = Math.max(sp.adult_cm, ...obs.map(o => o.L * 1.1));
  const at = (k, t) => Linf - (Linf - L0) * Math.exp(-k * t);
  const cells = [];
  for (let i = 0; i <= 60; i++) {
    const k = sp.fry_k * Math.exp(-1.2 + 2.4 * i / 60);
    let cost = (Math.log(k / sp.fry_k) / 0.35) ** 2;
    obs.forEach(o => cost += ((o.L - at(k, o.t)) / Math.max(0.15, 0.1 * o.L)) ** 2);
    const days = safe <= L0 ? 0 : safe >= Linf * 0.97 ? 1e9 : -Math.log((Linf - safe) / (Linf - L0)) / k * 365.25;
    cells.push({k, cost, days});
  }
  const min = Math.min(...cells.map(c => c.cost));
  const ws = cells.map(c => Math.exp(-(c.cost - min) / 2)), ds = cells.map(c => c.days);
  const best = cells.reduce((a, c) => c.cost < a.cost ? c : a);
  const age = Math.max(0, daysBetween(born, isoDate(todayISO())));
  const out = {sp, mate, safe, age, alone: !!f.fryOnly, now: at(best.k, age / 365.25), never: wquant(ds, ws, .5) >= 1e8,
    p10: wquant(ds, ws, .1), p50: wquant(ds, ws, .5), p90: wquant(ds, ws, .9), born};
  const last = obs[obs.length - 1];
  if (last && age / 365.25 - last.t < 14 / 365.25) {   // a recent measurement beats the curve
    out.now = Math.max(out.now, last.L);
    if (last.L >= safe) { out.never = false; out.p10 = out.p50 = out.p90 = Math.min(out.p50, age); }
  }
  return out;
}
// Fry of every species look alike, so they share two drawings: a newborn with its yolk, then a clear little fry. They get their own
// species' picture once they are safe with the adults. If that never comes (a big fish in the tank), a third of their own adult size counts.
// Bettas have no such size here: theirs changes when the young males need their own homes.
const fryGrown = m => layers(m.sp) ? m.age >= m.sp.separate_weeks[0] * 7 : m.never ? m.now >= m.sp.adult_cm * m.sp.safe_fraction : m.p50 <= m.age;
const fryPic = (f, m) => fryGrown(m) ? f.speciesId : m.age < (layers(m.sp) ? m.sp.free_swim_days[0] : 3) ? 'fry-new' : 'fry';
// The mother has her own drawing: females of these fish look different from the males shown everywhere else.
const herPic = f => FISH_SPRITES[f.speciesId + '-f'] ? f.speciesId + '-f' : f.speciesId;
const ageWords = d => d < 14 ? `${d} day${d === 1 ? '' : 's'}` : d < 120 ? `${Math.round(d / 7)} weeks` : `${Math.round(d / 30.44)} months`;

function fryCard(m) {
  if (m.never) return `<div class="upcard"><span class="ul">${m.alone ? 'Safe with bigger fish' : 'Fry safe to move back'}</span><span class="ub">Not in this tank</span>
    <span class="ut">They would need to be about ${fl(m.safe)}, more than a ${esc(m.sp.name.toLowerCase())} fry is likely to reach. Keep them away from ${esc(m.mate.what)}.</span></div>`;
  const left = m.p50 - m.age, day = d => addDays(m.born, d);
  const big = left <= 0 ? 'Now' : left < 14 ? `${Math.ceil(left)} days` : `${Math.round(left / 7)} weeks`;
  const title = m.alone ? (left <= 0 ? 'Safe with bigger fish' : 'Safe with bigger fish in') : left <= 0 ? 'Fry safe to move back' : 'Fry safe to move back in';
  return `<div class="upcard${left <= 0 ? ' calm' : ''}"><span class="ul">${title}</span><span class="ub">${big}</span>
    <span class="ut">${left <= 0 ? `At about ${fl(m.now)} they should be too big for ${esc(m.mate.what)} to swallow. Look before you move them.`
      : `Around ${dateRange(day(m.p50), day(m.p50))}, likely ${between(day(m.p10), day(m.p90))}.`}</span>
    <span class="um"><i style="width:${Math.min(100, Math.round(100 * m.now / m.safe))}%"></i></span><span class="ue"><span>about ${fl(m.now)} now</span><span>safe at ${fl(m.safe)}</span></span></div>`;
}

// ----- Fry groups -----
// Every brood is a group of fry with its own place in the top bar of Fry. A mother's older broods leave it once they are grown, unless they have a name.
const plainName = x => x.name.replace(' (sample)', '');
const groupName = (f, b) => f.fryOnly || !b ? plainName(f) : b.name || `${plainName(f)}'s fry`;
const tracked = x => LB.species.some(s => s.id === x.speciesId);   // species can be dropped when its data is too thin
const curBrood = f => { const l = byDate(f.births); return l.find(b => b.id === BDB.grp) || l[l.length - 1] || null; };
const fryGroups = () => BDB.females.filter(tracked).flatMap(f => byDate(f.births).reverse().filter((b, i) => f.fryOnly || !i || b.name || b.id === BDB.grp || !fryGrown(fryModel(f, b))).map(b => ({f, b})));
const mothers = () => BDB.females.filter(x => !x.fryOnly);
function selectGroup(fid, bid) { BDB.sel = fid; BDB.grp = bid; breedTab = 'fry'; saveB(); renderBreeding(false); }

function fryView(f, b) {
  const sp = lbSpecies(f.speciesId), mate = biggestMate(f), eggs = layers(sp);
  let h = '', stage = '', boxes;
  if (!b) { stage = breedStage({unit: 'Fry', big: '0', pills: ['No fry yet'], label: 'No fry yet', share: false, body: `<div class="bbox" style="width:${breedBig() ? 560 : document.documentElement.clientWidth - 44}px;height:${breedBig() ? 300 : 262}px">${BOX_PARTS}</div>`}); h += `<div class="card empty">No fry yet. When ${esc(plainName(f))} ${eggs ? 'spawns' : 'gives birth'}, ${clk('tap')} the + at the top to add them.</div>`; }
  else {
    const m = fryModel(f, b); [stage, boxes] = broodHero(f, b);
    h += boxes + (eggs ? spawnCard(sp, b, f.fryOnly) + spawnSteps(sp, b, f.fryOnly) : fryCard(m)) + broodCard(b, m, 'Log their length');
  }
  if (!eggs) h += `<div class="card"><h2>Who they would meet</h2><div class="grid"><div><label for="fr_big">Largest fish in the main tank (${unit})</label>
      <input type="number" id="fr_big" min="0" step="0.5" value="${f.bigCm > 0 ? +(unit === 'cm' ? f.bigCm : f.bigCm / 2.54).toFixed(1) : ''}" placeholder="${+(unit === 'cm' ? mate.cm : mate.cm / 2.54).toFixed(1)}" onchange="setBig(this.value)"></div></div>
    <p class="hint">Using ${fl(mate.cm)}: ${esc(mate.what)}. Fry count as safe once they are about a third of that length. That third is this app's rough rule, not a measured one.</p></div>`;
  const from = eggs ? eggSource(sp) : `<p class="bsrc"><b>${esc(sp.name)}.</b> ${sp.fry_basis} ${sp.fry_source ? `<a href="${sp.fry_source.url}" target="_blank" rel="noopener">${esc(sp.fry_source.title)}</a>` : ''}
      <a href="${sp.sources[sp.sources.length - 1].url}" target="_blank" rel="noopener">${esc(sp.sources[sp.sources.length - 1].title)}</a></p>
      <p class="bsrc">${sp.growth_basis}</p>${feedSource(sp)}`;
  h += breedFolds([b && ['set', 'pen', 'This fry group', `${esc(groupName(f, b))}, ${b.count == null ? 'not counted yet' : `${b.count} fry`}`, groupSettings(f, b)], ['src', 'trend', 'Where these numbers come from', 'With sources', from]]);
  return [stage, h];
}
function groupSettings(f, b) {
  return `<div id="bset"><div class="grid">
    <div class="wide-m"><label for="bs_name">Name</label><input type="text" id="bs_name" maxlength="60" value="${esc(f.fryOnly ? f.name : b.name || '')}" placeholder="${esc(groupName(f, b))}" onchange="updateGroup('name', this.value)"></div>
    <div class="wide-m"><label for="bs_count">How many</label><input type="number" id="bs_count" min="1" step="1" value="${b.count == null ? '' : b.count}" placeholder="optional" onchange="updateGroup('count', this.value)"></div>
    <div class="wide-m"><label for="bs_born">${!layers(lbSpecies(f.speciesId)) ? 'Born on' : f.fryOnly ? 'Hatched on' : 'Date of the eggs'}</label><input type="date" id="bs_born" max="${todayISO()}" value="${b.date}" onchange="updateGroup('date', this.value)"></div>
    ${f.fryOnly ? `<div class="wide"><label for="bs_tank">Tank</label><select id="bs_tank" onchange="updateFemale('tankId', this.value)">${bTankOptions(f.tankId)}</select></div>` : ''}
    </div>
    ${f.fryOnly ? '' : `<p class="hint">Their mother is ${esc(plainName(f))}, so they are in her tank.</p>`}</div>`;
}
function updateGroup(key, value) {
  const f = curFemale(), b = curBrood(f), n = parseInt(value, 10); if (key === 'name' && f.fryOnly) { updateFemale('name', value); return; }
  if (key === 'date') {
    const no = !value || value > todayISO() ? 'Pick a date that is not in the future' : f.births.some(x => x !== b && x.date === value) ? 'Another group already has that date' : (b.lengths || []).some(x => x.date < value) ? 'They were already measured before that date' : '';
    if (no) toast(no); else b.date = value;
  } else if (key === 'count') b.count = n > 0 ? Math.min(n, 9999) : null; else if (value.trim()) b.name = value.trim(); else delete b.name;
  saveB(); renderBreeding(false);
}
function delGroup() {
  const f = curFemale(), b = curBrood(f); if (f.fryOnly) { delFemale(); return; }
  askSure(`Delete ${esc(groupName(f, b))}?`, `The ${layers(lbSpecies(f.speciesId)) ? 'spawn' : 'birth'} on ${showDate(b.date)} also goes from ${esc(plainName(f))}'s page.`, () => { f.births = f.births.filter(x => x.id !== b.id); BDB.grp = null; saveB(); renderBreeding(false); window.scrollTo(0, 0); }, {pic: smallFish(fryPic(f, fryModel(f, b)), 60)});
}
const feedSource = sp => `<p class="bsrc"><b>Feeding.</b> The growth estimate assumes ${sp.fry_feeding}; fed less, fry grow more slowly. ${sp.fry_feeding_basis} <a href="${sp.fry_feeding_source.url}" target="_blank" rel="noopener">${esc(sp.fry_feeding_source.title)}</a></p>`;
function broodCard(b, m, title, past, extra = '') {   // past: an earlier spawn, with its numbers in a line. For the group on show they are at the top
  return `<div class="card"><h2>${title}</h2>${past ? `<p class="brood">${b.count != null ? `About ${b.count} fry &middot; ` : ''}${ageWords(m.age)} old &middot; about <b>${fl(m.now)}</b></p>` : ''}
    <div class="grid"><div><label for="fr_date_${b.id}">Date measured</label><input type="date" id="fr_date_${b.id}" min="${b.date}" max="${todayISO()}" value="${todayISO()}"></div>
    <div><label for="fr_size_${b.id}">Fry length (${unit})</label><input type="number" id="fr_size_${b.id}" min="0.1" step="0.1" placeholder="optional"></div>
    <div class="row"><button class="btn" onclick="addFryLength('${b.id}')">Add length</button></div></div><div class="hint" id="fr_msg_${b.id}"></div>
    ${(b.lengths || []).length ? `<ul class="bhistory">${byDate(b.lengths).reverse().map(x => `<li><span class="bdate">${showDate(x.date)}</span><span>${fl(x.cm)}</span><button class="btn small danger" aria-label="Delete length from ${showDate(x.date)}" onclick="delFryLength('${b.id}','${x.id}')">&times;</button></li>`).join('')}</ul>` : ''}${extra}</div>`;
}

// ----- The tank at the top of Pregnancy, Fry and Spawns -----
const breedBig = () => !phoneMQ.matches;
function stepBreed(d) {   // the arrows: the next group in Fry, the next mother in Pregnancy
  const next = (L, i) => L[((i < 0 && d > 0 ? -1 : Math.max(0, i)) + d + L.length) % L.length], G = fryGroups(), M = mothers(), f = curFemale();
  if (breedTab === 'fry') { const b = curBrood(f), g = next(G, G.findIndex(x => x.b === b)); selectGroup(g.f.id, g.b.id); } else selectFemale(next(M, M.findIndex(x => x.id === BDB.sel)).id);
  const b = document.querySelector('#breedView .lkarr.' + (d < 0 ? 'l' : 'r')); if (b) b.focus({preventScroll: true});
}
function breedStage({unit, big, note = '', pills = [], body, share, label, cls = ''}) {
  const list = breedTab === 'fry' ? fryGroups().map(g => g.b) : mothers(), arrows = list.length < 2 && (breedTab !== 'fry' || list.includes(curBrood(curFemale())) || !list.length) ? '' : `<button type="button" class="lkarr l" onclick="stepBreed(-1)" aria-label="Previous">${icon('back')}</button><button type="button" class="lkarr r" onclick="stepBreed(1)" aria-label="Next">${icon('next')}</button>`;
  return `<div class="fstage bleed"><div class="lk in ${cls}" role="group" aria-label="${esc(label)}">${lkArt('look')}${body}<div class="lkmon"><small>${unit}</small><b>${big}</b>${note ? `<em>${note}</em>` : ''}</div>
    <div class="lkpills">${pills.filter(Boolean).map((p, i) => `<span class="lkpill${i ? ' b' : ''}">${p}</span>`).join('')}</div>${share === false ? '' : shareBtn('breed', share || 'Share a breeding card')}${tankUnits()}${arrows}</div><i class="lkledge"></i></div>`;
}
// a fish w wide, or less when it is a tall one. i: which one it is in the tank (the big one is 0), so that each bobs at its own moment and pace
const breedFish = (id, w, tall, i = 0) => { const b = spriteBox(id), t = 3.7 + i * .37 % 1.1; return lkFish(id, Math.min(w, tall * b.w / b.h), 'bobs', `animation-duration:${t.toFixed(2)}s;animation-delay:${(-t * (i * .618 % 1)).toFixed(2)}s`); };
// what goes behind a number: how warm the water is on a scale of 10 to 35 degrees, and how far the fry are to full grown
const warmArt = c => lkWater((c - 10) / 25), fryArt = m => lkSide(m.now / m.sp.adult_cm), START = lkWater(.12);   // START: a date something began
// A tap on a box goes to where its number is filled in. The date of a brood is kept on the Fry page.
const bellyFrom = f => { const c = byDate(f.obs).pop(), last = byDate(f.births).pop(); return c && (!last || c.after || c.date > last.date) ? c.belly : last ? 1 : 2; };   // the last stage that was logged since her last birth
function boxEdit(id) {
  if (!$(id) && breedTab === 'preg') breedHop('fry');
  if ($('bl_check') && /^b[ob]_/.test(id)) breedLog(id[1] === 'o' ? 'check' : 'birth');
  const e = $(id), f = curFemale(); if (!e) return;
  if (id === 'bb_count' && f.births.length) { $('bb_date').value = byDate(f.births).pop().date; birthPick(); }   // the last birth, so its number can be changed
  if (id === 'bo_belly' || id === 'bo_temp') {   // start from what was last logged
    const t = byDate(f.obs).filter(o => o.temp != null).pop(); $('bo_belly').value = bellyFrom(f); if (t && $('bo_temp').value === '') $('bo_temp').value = t.temp;
  }
  e.scrollIntoView({block: 'center'}); e.focus({preventScroll: true});
  const at = e.parentElement; at.classList.remove('here'); void at.offsetWidth; at.classList.add('here');
}
const breedBoxes = list => `<div class="lkboxes" style="--n:3">${list.map(([k, v, art, id]) => lkBox(k, v, '', 'c', id ? `boxEdit('${id}')` : '', art)).join('')}</div>`;
// The female: days since her last birth, where she is in the cycle, and what was seen at the last check. Returns the tank and the boxes below it.
function motherHero(f, p) {
  const today = isoDate(todayISO()), births = byDate(f.births), last = births[births.length - 1], checks = byDate(f.obs);
  const chk = checks[checks.length - 1], now = checks.filter(o => !last || o.date > last.date || o.after && o.date === last.date).pop();   // latest check since that birth
  const since = last ? daysBetween(isoDate(last.date), today) : null;
  const toStart = p.why ? null : daysBetween(today, p.start), toEnd = p.why ? null : daysBetween(today, p.end);
  const status = p.why ? (now && now.belly < 2 ? 'Not showing yet' : 'No prediction yet') : toEnd < 0 ? 'Overdue' : toStart <= 0 ? 'Any day now'
    : toStart <= 4 ? 'Due soon' : since !== null && since <= 3 ? 'Just gave birth' : 'Expecting';
  const counted = births.filter(b => b.count != null), avg = counted.length ? Math.round(counted.reduce((a, b) => a + b.count, 0) / counted.length) : null;
  const when = p.fromMating ? {unit: 'Day', big: daysBetween(isoDate(p.fromMating), today), note: 'since mating'} : last ? {unit: 'Day', big: since, note: 'since last birth'} : chk ? {unit: 'Belly', big: chk.belly + '/5', note: 'at the last check'} : {unit: 'Day', big: '&ndash;', note: 'nothing logged'};
  const big = breedBig();
  return [breedStage({...when, label: `${f.name}: ${status}`, cls: 'mumtank', body: `${backBox(f, last)}<div class="fishmid">${breedFish(herPic(f), big ? Math.min(308, stageW() * .3) : 183, big ? 161 : 112)}</div><span class="lkpill b mstat">${status}</span>`}),
    breedBoxes([['Belly', now ? now.belly + ' of 5' : '&ndash;', now ? lkBelly(now.belly) : '', 'bo_belly'], ['Average brood', avg === null ? '&ndash;' : avg + ' fry', avg === null ? '' : lkFry(avg / 100), 'bb_count'], ['Water', p.tempLogged ? p.temp + ' &deg;C' : '&ndash;', p.tempLogged ? warmArt(p.temp) : '', 'bo_temp']])];
}
// Livebearer fry sit in a clear breeder box hung in the tank. Behind it swims the fish they are being kept from.
const BOX_PARTS = '<i class="bcup l"></i><i class="bcup r"></i><i class="brim"></i><i class="bslots"></i>';
const drawnCount = b => b.count != null ? b.count : 6;   // no count logged: a few, so the box is not empty
const fryGrow = m => Math.round((breedBig() ? 34 : 25) * (1 + .85 * Math.min(1, m.now / m.safe)));   // width in px: they grow towards the safe size
// Fry spread over a space of W by H. Each one takes the emptiest of many spots, clear of the corners in "keep" ([x, y, w, h]).
function frySpread(n, pics, size, W, H, keep) {
  const spots = []; let seed = 1; const hit = (x, y) => keep.some(([a, b, w, h]) => x + size > a && x < a + w && y + size * .5 > b && y < b + h);
  for (let i = 0; i < n; i++) {   // the same spots every time the page is drawn
    let best = null, far = -1;
    for (let k = 0; k < 90; k++) { const x = lkR(seed++) * (W - size), y = lkR(seed++) * (H - size * .5); if (hit(x, y)) continue; const d = Math.min(1e9, ...spots.map(p => Math.hypot((p.x - x) / 1.7, p.y - y))); if (d > far) { far = d; best = {x, y}; } }
    if (best) spots.push(best);
  }
  return spots.map((p, i) => `<i class="fry" style="left:${p.x.toFixed(0)}px;top:${p.y.toFixed(0)}px;transform:rotate(${Math.round((lkR(i + 90) - .5) * 16)}deg)${lkR(i + 70) > .6 ? ' scaleX(-1)' : ''}">${breedFish(pics[i % pics.length], size * (.86 + lkR(i + 30) * .28), size * 1.1, i + 1)}</i>`).join('');
}
function breederBox(f, b, m, {unit, big, status}) {
  const wide = breedBig(), V = stageW(), W = wide ? Math.min(600, V * .44) : V - 44, H = wide ? 300 : 262, size = fryGrow(m), n = Math.min(wide ? 20 : 14, drawnCount(b));
  const keep = wide ? [] : [[0, 0, 104, 104], [W - 158, 0, 158, 92]], fry = frySpread(n, [fryPic(f, m)], size, W - 40, H - 52, keep.map(([x, y, w, h]) => [x - 20, y - 24, w, h]));
  const who = m.mate.id && m.mate.id !== f.speciesId ? m.mate.id : herPic(f);
  return breedStage({unit, big, note: 'old', label: `${groupName(f, b)}: ${status}`, share: 'Share a fry card', cls: 'frytank', pills: [b.count != null ? `${b.count} fry` : `Born ${dateRange(m.born, m.born).replace(/, \d{4}$/, '')}`, status],
    body: `${f.fryOnly ? '<div class="behind" aria-hidden="true">' : `<button type="button" class="behind bhop" onclick="breedHop('preg')" aria-label="Back to ${esc(f.name)}" title="Back to ${esc(f.name)}">`}${breedFish(who, wide ? 200 : 104, wide ? 90 : 56)}${f.fryOnly ? '</div>' : '</button>'}<div class="bbox" style="width:${W}px;height:${H}px">${BOX_PARTS}<span aria-hidden="true">${fry}</span></div>`});
}
// The same box, small, at the back of the mother's tank. Her last brood is in it until they are safe to move.
const BACK_SPOTS = [[20, 58], [58, 26], [54, 78], [7, 76], [34, 40], [68, 52], [8, 34], [44, 62], [30, 84]];   // percent across and down; the first few already spread out
function backBox(f, b) {
  const m = b && fryModel(f, b), home = m && m.age < 365 && (m.never || m.p50 > m.age);
  const fry = !home ? '' : BACK_SPOTS.slice(0, drawnCount(b)).map(([x, y], i) => `<i class="fry" style="left:${x}%;top:${y}%;transform:rotate(${i * 5 % 14 - 6}deg)${i % 3 === 1 ? ' scaleX(-1)' : ''}">${breedFish(fryPic(f, m), fryGrow(m) * (.72 + i * 7 % 5 * .07), 40, i + 1)}</i>`).join('');
  return `<button type="button" class="bbox small bhop" onclick="breedHop('fry')" aria-label="See the fry of ${esc(f.name)}" title="See the fry">${BOX_PARTS}<span>${fry}</span></button>`;
}
let breedW = 0;
window.addEventListener('resize', () => { const v = $('breedView'); if (v.offsetParent && v.clientWidth !== breedW) { breedW = v.clientWidth; if (!addingFemale && !addingFry) renderBreeding(true); } });
// a raft of bubbles at the surface with the eggs in it
function nestPic(eggs) {
  const big = breedBig(), k = big ? 9 : 7, c = [], e = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 13 - r * 3; i++) c.push(`<circle cx="${(i + r * 1.5 + .5 + (r % 2) * .3) * k * 1.7 + 4}" cy="${k + r * k * 1.35}" r="${(k * (.82 + lkR(i + r * 20) * .3)).toFixed(1)}"/>`);
  if (eggs) for (let i = 0; i < 9; i++) e.push(`<rect x="${(3 + i) * k * 1.7 + lkR(i + 3) * 6}" y="${k * (3.6 + lkR(i + 9) * 2.2)}" width="${k * .9}" height="${k * .9}" rx="1.5"/>`);
  return `<svg class="nest" width="${Math.round(k * 24)}" height="${k * 7}" aria-hidden="true"><g fill="#ffffffb0" stroke="#fff" stroke-width="1.5">${c.join('')}</g><g fill="#ffd27a" stroke="#c9862a" stroke-width="1">${e.join('')}</g></svg>`;
}
// The newest brood or spawn: how old it is, how big the fry are likely to be, and what comes next.
function broodHero(f, b) {
  const m = fryModel(f, b), sp = m.sp, age = m.age, wide = breedBig(), day = n => addDays(m.born, n), short = d => dateRange(d, d).replace(/, \d{4}$/, ''), water = ['Water', `${sp.temp_c[0]}&ndash;${sp.temp_c[1]} &deg;C`, warmArt((sp.temp_c[0] + sp.temp_c[1]) / 2)];
  const when = age < 14 ? {unit: 'Day', big: age} : age < 112 ? {unit: 'Week', big: Math.round(age / 7)} : {unit: 'Month', big: Math.round(age / 30.44)};
  if (!layers(sp)) {
    const status = m.never ? 'Keep separate' : m.p50 <= age ? 'Safe to move back' : 'Safe in ' + ageWords(Math.ceil(m.p50 - age));
    return [breederBox(f, b, m, {...when, status}), breedBoxes([['Length', '&asymp; ' + fl(m.now), fryArt(m), 'fr_size_' + b.id], ['Safe at', m.never ? '&ndash;' : fl(m.safe), m.never ? '' : lkSide(m.now / m.safe), 'fr_big'], ['Born', short(m.born), START, 'bs_born']]) + feedRow(sp)];
  }
  const [s0, s1] = sp.free_swim_days, status = age >= sp.separate_weeks[0] * 7 ? 'Separate the males' : f.fryOnly || age > s1 ? 'Growing up' : age < s0 ? 'Father on guard' : 'Remove the father';
  const count = b.count != null ? `${b.count} fry` : '', nest = !f.fryOnly && age <= s1, V = stageW(), W = V - (wide ? 200 : 68), H = wide ? 270 : 218;
  if (nest) {
    const fry = age >= sp.hatch_days[1] ? `<span class="fryspace" aria-hidden="true">${frySpread(wide ? 12 : 8, ['fry-new'], wide ? 30 : 22, W, wide ? 120 : 84, wide ? [[0, 0, 150, 200], [W - 330, 0, 330, 60]] : [[0, 0, 60, 200], [W - 170, 0, 170, 76]])}</span>` : '';
    return [breedStage({...when, label: `${f.name}'s nest: ${status}`, cls: 'nesttank', pills: [age < sp.hatch_days[1] ? 'In the nest' : count || 'Hatching', status], body: `${nestPic(age < sp.hatch_days[1])}${fry}<div class="fishmid low">${breedFish(f.speciesId, wide ? 250 : 158, wide ? 190 : 120)}</div>`}),
      breedBoxes([['Spawned', short(m.born), START, 'bs_born'], ['Hatch by', short(day(sp.hatch_days[1])), lkEggs(age / sp.hatch_days[1]), 'bs_born'], water])];
  }
  const grown = fryGrown(m), pics = grown ? [f.speciesId, herPic(f), f.speciesId] : [fryPic(f, m)], n = Math.min(b.count != null ? b.count : 12, wide ? 22 : 13), size = grown ? wide ? 74 : 50 : (wide ? 36 : 28) * (1 + Math.min(1, m.now / sp.adult_cm));
  return [breedStage({...when, note: 'old', label: `${groupName(f, b)}: ${status}`, share: 'Share a fry card', pills: [count || (f.fryOnly ? 'Hatched ' : 'Spawned ') + short(m.born), status], body: `<span class="fryspace" aria-hidden="true">${frySpread(n, pics, size, W, H, wide ? [[0, 0, 130, 130], [W - 330, 0, 330, 50]] : [[0, 0, 96, 104], [W - 170, 0, 170, 84], [W - 60, H - 40, 60, 60]])}</span>`}),
    breedBoxes([['Length', '&asymp; ' + fl(m.now), fryArt(m), 'fr_size_' + b.id], [f.fryOnly ? 'Hatched' : 'Spawned', short(m.born), START, 'bs_born'], water]) + feedRow(sp)];
}
const feedRow = sp => { const [a, ...rest] = sp.fry_feeding.split(','); return `<div class="lkgo calm feedrow"><i aria-hidden="true">${icon('bowl')}</i><span><b>${a[0].toUpperCase() + a.slice(1)}</b><small>${rest.length ? rest.join(',').trim().replace(/^./, c => c.toUpperCase()) : 'For the fry'}</small></span></div>`; };
// The four steps of a spawn, with the ones already behind you filled in
function spawnSteps(sp, b, alone) {
  const born = isoDate(b.date), age = daysBetween(born, isoDate(todayISO())), day = n => addDays(born, n), span = (a, z) => dateRange(day(a), day(z)).replace(/, \d{4}$/, '');
  const list = [['Eggs', span(0, 0), 0], ['Hatch', span(...sp.hatch_days), sp.hatch_days[0]], ['Dad out', span(...sp.free_swim_days), sp.free_swim_days[0]], ['Split males', 'from ' + span(sp.separate_weeks[0] * 7, sp.separate_weeks[0] * 7), sp.separate_weeks[0] * 7]].slice(alone ? 3 : 0), at = list.filter(x => age >= x[2]).length - 1;
  return alone ? '' : `<ol class="card bsteps">${list.map(([t, d], i) => `<li class="${i <= at ? 'on' : ''}"><i>${i + 1}</i><b>${t}</b><small>${d}</small></li>`).join('')}</ol>`;
}

// ----- Egg layers (betta): what to do next after a spawn -----
function spawnCard(sp, b, alone) {
  const born = isoDate(b.date), age = Math.max(0, daysBetween(born, isoDate(todayISO()))), day = n => addDays(born, n);
  const [s0, s1] = sp.free_swim_days, [w0, w1] = sp.separate_weeks, j0 = w0 * 7, j1 = w1 * 7;
  const span = (a, z) => a === z ? `${a}` : `${a}&ndash;${z}`;
  let title, big, text, calm = false;
  if (alone && age < j0) {
    const w = Math.ceil((j0 - age) / 7); calm = w > 1;
    title = 'Separate young males in'; big = `${w} week${w === 1 ? '' : 's'}`;
    text = `B${between(day(j0), day(j1)).slice(1)}, sooner if they flare or nip.`;
  } else if (age < s0) {
    title = 'Fry swimming in'; big = `${span(s0 - age, s1 - age)} days`;
    text = `${age <= sp.hatch_days[1] ? `Eggs hatch around ${dateRange(day(sp.hatch_days[0]), day(sp.hatch_days[1]))}. ` : 'They should have hatched. '}Leave the father to look after the nest.`;
  } else if (age <= s1) {
    title = 'Remove the father'; big = 'Now'; text = 'Once the fry are swimming freely, move him out.';
  } else if (age < j0) {
    const w = Math.ceil((j0 - age) / 7); calm = w > 1;
    title = 'Separate young males in'; big = `${w} week${w === 1 ? '' : 's'}`;
    text = `B${between(day(j0), day(j1)).slice(1)}, sooner if they flare or nip. The father should be out by now.`;
  } else {
    title = 'Separate young males'; big = age <= j1 ? 'Now' : 'Overdue'; calm = false;
    text = 'Give each male his own space. Check the others for flaring and nipping.';
  }
  return `<div class="upcard${calm ? ' calm' : ''}"><span class="ul">${title}</span><span class="ub">${big}</span><span class="ut">${text}</span>
    <span class="um"><i style="width:${Math.max(3, Math.min(100, Math.round(100 * age / j0)))}%"></i></span><span class="ue"><span>${alone ? 'hatched' : 'spawned'} ${dateRange(born, born)}</span><span>${ageWords(age)} old</span></span></div>`;
}

function spawnView(f) {
  const sp = lbSpecies(f.speciesId), spawns = byDate(f.births).reverse();
  const [stage, boxes] = spawns.length ? broodHero(f, spawns[0]) : [breedStage({unit: 'Day', big: '&ndash;', note: 'nothing logged', pills: ['No spawn yet'], label: f.name, body: `<div class="fishmid">${breedFish(herPic(f), breedBig() ? 250 : 158, 190)}</div>`}),
    breedBoxes([['Spawns', 0, '', 'bb_date'], ['Water', `${sp.temp_c[0]}&ndash;${sp.temp_c[1]} &deg;C`, warmArt((sp.temp_c[0] + sp.temp_c[1]) / 2)], ['pH', `${sp.ph[0].toFixed(1)}&ndash;${sp.ph[1].toFixed(1)}`, lkWater((sp.ph[0] + sp.ph[1]) / 2 / 14)]])];
  let h = boxes + (spawns.length ? spawnCard(sp, spawns[0], f.fryOnly) + spawnSteps(sp, spawns[0], f.fryOnly) : `<div class="card empty">No spawns yet. Log one when you see eggs in the bubble nest.</div>`);
  if (!f.fryOnly) h += `<div class="card"><h2>Log a spawn</h2><div class="grid">
    <div><label for="bb_date">Date of the eggs</label><input type="date" id="bb_date" max="${todayISO()}" value="${todayISO()}" onchange="birthPick()"></div>
    <div><label for="bb_count">About how many fry (optional)</label><input type="number" id="bb_count" min="0" step="1"></div>
    <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addBirth()">Save spawn</button></div></div><div class="hint" id="bb_msg"></div></div>`;
  spawns.slice(0, 4).forEach(b => h += broodCard(b, fryModel(f, b), `${f.fryOnly ? 'Hatched' : 'Spawn on'} ${showDate(b.date)}`, true, f.fryOnly ? '' : `<div class="row fishfoot"><button class="btn small danger" onclick="delEntry('births','${b.id}')">Delete this spawn</button></div>`));
  h += breedFolds([...askRow(f), setRow(f), ['src', 'trend', 'Where these numbers come from', 'With sources', eggSource(sp)]]);
  return [stage, h];
}
const eggSource = sp => `<p class="bsrc"><b>${esc(sp.name)}.</b> ${sp.timing_basis} ${sp.separate_basis}</p>
    <p class="bsrc">${sp.fry_basis} ${sp.growth_basis} Water: ${sp.temp_c[0]} to ${sp.temp_c[1]} &deg;C, pH ${sp.ph[0].toFixed(1)} to ${sp.ph[1].toFixed(1)}.</p>
    ${feedSource(sp)}
    <p class="bsrc">${sp.sources.map(x => `<a href="${x.url}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' &middot; ')}</p>`;

// ----- A mother is one of your fish -----
// fishId on her page is her entry in My fish. Not set yet: decide now. null: you keep her on Breeding only.
const MUM_SIZE = .8;   // with no length given: this share of the adult size, marked as a guess until a length is logged
const isMum = x => !x.fryOnly && !isSample(x) && LB.species.some(s => s.id === x.speciesId);
const mumFish = id => ownFish().filter(f => (!id || f.speciesId === id) && LB.species.some(s => s.id === f.speciesId) && f.sex !== 'm' && !mumOf(f.id));   // fish of yours that could be her
const mumOptions = list => list.map(f => `<option value="${f.id}">${f.count > 1 ? `She is one of ${esc(f.name)} &times; ${f.count}` : `She is ${esc(f.name)}`} (${esc(lbSpecies(f.speciesId).name.replace(/ \(.*/, '').toLowerCase())})</option>`).join('');
function mumName(base) { let n = base, i = 2; while (DB.fish.concat(BDB.females).some(x => x.name === n)) n = `${base} ${i++}`; return n; }
function realLength(f, cm, date) {   // the first real length takes the place of a guessed one; false when there was no guess
  const her = mumOf(f.id); if (!her || !her.guess) return false;
  delete her.guess; delete f.anchor; f.startCm = cm; f.acquired = date; saveB(); return true;
}
function linkMum(x, from, cm) {   // from: the fish she already is, or the group she is taken out of; without it she becomes a new fish
  const T = ownTanks().find(t => t.id === x.tankId), sp = lbSpecies(x.speciesId), sex = hasSexes(x.speciesId) ? {sex: 'f'} : {}; let f = from;
  if (from && from.count > 1) {
    const home = fishLink(from); f = {...JSON.parse(JSON.stringify(from)), id: uid(), name: x.name, ...sex, count: 1, measurements: from.measurements.map(m => ({...m, id: uid()}))};
    from.count--; if (from.count === 1 && from.sex === 'mix') delete from.sex;
    DB.fish.push(f); if (home && !T) home.T.fish.push({id: uid(), fishId: f.id});
  } else if (from) { Object.assign(f, sex); x.name = f.name; }
  else {
    if (!hasOwn(DB.fish)) DB.fish = [];   // your first fish takes the sample's place
    const own = SP.find(s => s.id === x.speciesId), fits = LADDER.find(t => adequate(t, sp.adult_cm, 1, own)) || LADDER[LADDER.length - 1], id = 'm' + x.id;   // the same id on every device, so importing can't double her
    f = {id: id.length > 40 || DB.fish.some(y => y.id === id) ? uid() : id, name: x.name, speciesId: x.speciesId, ...sex, acquired: todayISO(), startCm: cm || Math.round(sp.adult_cm * MUM_SIZE * 2) / 2, tank: T ? T.tank : fits.label, ...(T && T.custom ? {custom: {...T.custom}} : {}), count: 1, measurements: []};
    DB.fish.push(f); if (!cm) x.guess = f.startCm;
  }
  x.fishId = f.id; delete x.ask; if (T && !fishLink(f)) T.fish.push({id: uid(), fishId: f.id});
}
function syncMothers() {   // called with syncTanks: her tank is wherever her fish is
  const before = JSON.stringify([BDB.females, DB.fish, TDB.tanks]);
  BDB.females.filter(isMum).forEach(x => {
    if (x.fishId === undefined && !x.ask) { if (mumFish(x.speciesId).length) x.ask = true; else linkMum(x); }   // when you have fish she could be, her page asks first
    if (!x.fishId) return;
    const f = DB.fish.find(y => y.id === x.fishId); if (!f) { x.fishId = null; x.tankId = ''; return; }   // deleted on My fish
    const l = fishLink(f); x.name = f.name; x.tankId = l ? l.T.id : ''; if (f.measurements.length || f.startCm !== x.guess) delete x.guess;
  });
  if (JSON.stringify([BDB.females, DB.fish, TDB.tanks]) !== before) { save(); saveT(); saveB(); }
}
function mumAsk(f) {   // on her page, while it is not clear whether she is already on My fish
  return `<div class="mumask"><div class="grid"><div class="wide"><label for="bm_fish">Which one is she</label><select id="bm_fish">${mumOptions(mumFish(f.speciesId))}<option value="">None of these, add her</option><option value="none">Keep her on Breeding only</option></select></div>
    <div class="row" style="align-items:end"><button type="button" class="btn primary" onclick="mumAnswer()">Save</button></div></div></div>`;
}
function mumAnswer() {
  const x = curFemale(), v = $('bm_fish').value; if (v === 'none') { x.fishId = null; delete x.ask; } else linkMum(x, DB.fish.find(f => f.id === v));
  save(); saveT(); saveB(); renderBreeding(false); if (x.fishId) toast(`${x.name} is on My fish too now`);
}
function mumAgain() { delete curFemale().fishId; brOpen = 'ask'; renderBreeding(false); }   // "Add her" after all
function mumLine(x) {
  if (!isMum(x)) return ''; const f = DB.fish.find(y => y.id === x.fishId);
  return `<p class="hint mumline">${f ? `She is the same fish as on <button type="button" class="linkbtn" onclick="openFish('${f.id}')">My fish</button>, ${fl(lastLength(f).cm)} long${x.guess ? `. That length is a guess: <button type="button" class="linkbtn" onclick="homeLog('${f.id}')">log her real one</button>` : '.'}`
    : x.fishId === null ? 'She is not on My fish or My tanks. <button type="button" class="linkbtn" onclick="mumAgain()">Add her</button>' : ''}</p>`;
}
function syncMumForm() {   // Add a female: picked from My fish, she already has a species, a length and a tank
  const el = $('bn_fish'); if (!el) return; const f = DB.fish.find(x => x.id === el.value), kind = !f ? 'new' : f.count > 1 ? 'group' : 'one';
  $('breedView').querySelectorAll('[data-mum]').forEach(x => { x.hidden = !x.dataset.mum.split(' ').includes(kind); });
  if (f && $('bn_species').value !== f.speciesId) { $('bn_species').value = f.speciesId; $('bn_species').dispatchEvent(new Event('change')); }
}

function femaleSettings(f) {
  return `<div id="bset"><div class="grid">
    <div class="wide-m"><label for="bs_name">Nickname</label><input type="text" id="bs_name" maxlength="60" value="${esc(f.name)}" onchange="updateFemale('name', this.value)"></div>
    <div class="wide"><label for="bs_tank">Tank</label><select id="bs_tank" onchange="updateFemale('tankId', this.value)">${bTankOptions(f.tankId)}</select></div>
    </div>
    ${mumLine(f)}</div>`;
}

function addFryLength(bid) {
  const f = curFemale(), b = f.births.find(x => x.id === bid), date = $('fr_date_' + bid).value, v = parseFloat($('fr_size_' + bid).value), msg = $('fr_msg_' + bid);
  if (!(v > 0)) { msg.textContent = 'Enter a length.'; return; }
  if (!date || date > todayISO() || date < b.date) { msg.textContent = 'Pick a date between the birth and today.'; return; }
  const cm = toCm(v);
  if (cm > lbSpecies(f.speciesId).adult_cm * 1.3) { msg.textContent = 'That is longer than an adult. Check the number.'; return; }
  (b.lengths = b.lengths || []).push({id: uid(), date, cm});
  saveB(); renderBreeding(false);
}
function delFryLength(bid, id) {
  const b = curFemale().births.find(x => x.id === bid); askSure('Delete this length?', '', () => { b.lengths = b.lengths.filter(x => x.id !== id); saveB(); renderBreeding(false); });
}
function setBig(v) { const f = curFemale(), n = parseFloat(v); if (okLen(n)) f.bigCm = toCm(n); else delete f.bigCm; saveB(); renderBreeding(false); }

let brOpen = null, logTab = 'check';   // the row that is open, and what is being logged: 'check', 'birth' or 'mating'
const breedFolds = rows => foldCard(rows, brOpen, 'b', 'breedFold');
const askRow = f => isMum(f) && f.fishId === undefined ? [['ask', 'fish', 'Is she one of your fish?', 'Link her, so she is counted once', mumAsk(f)]] : [];
const setRow = f => ['set', 'pen', 'Name and tank', `${esc(plainName(f))}, ${TDB.tanks.some(t => t.id === f.tankId) ? esc(bTankName(f.tankId)) : 'no tank chosen'}`, femaleSettings(f)];
function breedFold(k) { brOpen = foldTap($('breedView'), 'b', k, brOpen); }
function breedLog(k) {
  logTab = k; $('breedView').querySelectorAll('.logtabs button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); $('bl_' + b.dataset.k).hidden = !on; });
}
function pregnancyView(f) {
  const p = predictDrop(f), sp = p.sp;
  const [stage, boxes] = motherHero(f, p); let h = boxes + dropCallout(f, p);
  const pc = sideMQ.matches, pane = (k, body) => `<div id="bl_${k}"${k === logTab ? '' : ' hidden'}>${body}</div>`;
  h += `<div class="card blog">${pc ? '<h2>Log</h2>' : ''}<div class="subtabs logtabs" role="group" aria-label="What to log">${[['check', 'Check'], ['birth', 'Birth'], ['mating', 'Mating']].map(([k, t]) => `<button type="button" class="${k === logTab ? 'on' : ''}" aria-pressed="${k === logTab}" data-k="${k}" onclick="breedLog('${k}')">${t}</button>`).join('')}</div>`
    + pane('check', `<div class="grid">
    <div><label for="bo_date">Date</label><input type="date" id="bo_date" max="${todayISO()}" value="${todayISO()}"></div>
    <div><label for="bo_temp">Water in &deg;C (optional)</label><input type="number" id="bo_temp" min="10" max="35" step="0.5"></div>
    <div class="bpick"><label for="bo_belly">Belly and gravid spot</label><select id="bo_belly">${BELLY.map((t, i) => `<option value="${i + 1}" ${i + 1 === bellyFrom(f) ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="bchecks" style="grid-column: 1 / -1">${BEHAVIOUR.map((b, i) => `<label><input type="checkbox" id="bo_b${i}"> ${b}</label>`).join('')}</div>
    <div style="grid-column: 1 / -1"><label for="bo_note">Note (optional)</label><input type="text" id="bo_note" maxlength="200"></div>
    <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addCheck()">Save check</button></div></div><div class="hint" id="bo_msg"></div>`)
    + pane('birth', `<div class="grid">
    <div><label for="bb_date">Date she gave birth</label><input type="date" id="bb_date" max="${todayISO()}" value="${todayISO()}" onchange="birthPick()"></div>
    <div><label for="bb_count">How many fry (optional)</label><input type="number" id="bb_count" min="0" step="1"></div>
    <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addBirth()">Save birth</button></div></div><div class="hint" id="bb_msg"></div>`)
    + pane('mating', `<div class="grid"><div><label for="bs_mated">When did she mate? (optional)</label>
    <input type="date" id="bs_mated" max="${todayISO()}" value="${f.mated || ''}" onchange="setMated(this.value)"></div></div>
    <p class="hint">${!f.mated ? 'Fill this in if you saw it, or know when she started. It helps most before her first brood.'
      : p.fromMating ? 'Saved. The dates above are counted from this.'
      : f.births.length ? 'Saved, but not used for these dates: females store sperm, so they are counted from her last birth.'
      : 'Saved, but not used now: the due window from this date has passed.'}</p>`) + '</div>';

  const history = [
    ...f.births.map(b => ({...b, kind: 'births', what: `<b>Birth</b>${b.count != null ? ` &middot; about ${b.count} fry` : ''}`})),
    ...f.obs.map(o => ({...o, kind: 'obs', what: `Belly ${o.belly}${o.temp != null ? ` &middot; ${o.temp} &deg;C` : ''}${o.behaviour.length ? ' &middot; ' + o.behaviour.join(', ').toLowerCase() : ''}${o.note ? ' &middot; ' + esc(o.note) : ''}`}))
  ].sort((a, b) => b.date.localeCompare(a.date));
  const past = history.length ? `<ul class="bhistory">${history.map(e => `<li><span class="bdate">${showDate(e.date)}</span><span>${e.what}</span>
    <button class="btn small danger" aria-label="Delete entry from ${showDate(e.date)}" onclick="delEntry('${e.kind}','${e.id}')">&times;</button></li>`).join('')}</ul>` : '<p class="hint">Nothing logged yet.</p>';
  const from = `<p class="bsrc"><b>${esc(sp.name)}.</b> ${sp.gestation_basis} Water: ${sp.temp_c[0]} to ${sp.temp_c[1]} &deg;C, pH ${sp.ph[0].toFixed(1)} to ${sp.ph[1].toFixed(1)}.
    ${sp.sources.map(s => `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(' &middot; ')}</p>
    <p class="bsrc">Warmer water: about ${LB.percent_faster_per_degree}% shorter per &deg;C. This comes from mosquitofish, a related livebearer, not from these species.
    <a href="${LB.temp_rule_source.url}" target="_blank" rel="noopener">${esc(LB.temp_rule_source.title)}</a></p>
    <p class="bsrc">Treating the time between births as about one pregnancy (females can store sperm), and assuming the listed pregnancy lengths apply at ${LB.reference_temp_c} &deg;C, are this app's own simplifications.</p>`;
  // Computers have room to read it all under the tank. On a phone everything but the form is a row you open.
  if (pc) h += `<div class="card"><h2>How this was worked out</h2>${dropWorking(p)}</div><div class="card"><h2>History</h2>${past}</div>` + breedFolds([...askRow(f), setRow(f), ['src', 'trend', 'Where these numbers come from', 'With sources', from]]);
  else h += breedFolds([...askRow(f), ['past', 'clock', 'History', history.length ? `${history.length} ${history.length === 1 ? 'entry' : 'entries'}, last on ${dateTxt(isoDate(history[0].date), {month: 'short', day: 'numeric'})}` : 'Nothing logged yet', past], setRow(f), ['src', 'trend', 'How this was worked out', p.confidence ? `${p.confidence} confidence, with sources` : 'With sources', dropWorking(p) + from]]);
  return [stage, h];
}

let breedTab = BDB.females.some(x => x.id === BDB.sel && x.fryOnly) ? 'fry' : 'preg', lastMum = null, wantMum = false;   // Pregnancy lists the mothers, Fry the groups. wantMum: Pregnancy was asked for while there is no mother
function breedEdit() { const c = $('bset'); if (!c) return; if ($('bf_set') && brOpen !== 'set') breedFold('set'); ($('bf_set') || c).scrollIntoView({block: 'start'}); window.scrollBy(0, -90); $('bs_name').focus({preventScroll: true}); }
function setBreedTab(t) { breedTab = t; brOpen = null; logTab = 'check'; wantMum = t === 'preg'; renderBreeding(false); }
function breedHop(t) { if (t === 'fry') BDB.grp = null; setBreedTab(t); const b = document.querySelector('#breedView .bhop'); if (b) b.focus({preventScroll: true}); }   // a tap on the fry or on their mother, in the tank
// On a phone, a swipe left or right goes between Pregnancy and Fry. Not while something typed would be lost.
wireSwipe('breedView', {
  ready: v => v.querySelector('.subtabs.two') && ![...v.querySelectorAll('input:not([type=range]), textarea')].some(e => e.type === 'checkbox' ? e.checked !== e.defaultChecked : e.value !== e.defaultValue),
  panes: v => v.querySelectorAll('.subtabs.two ~ *'),
  step: () => { setBreedTab(breedTab === 'fry' ? 'preg' : 'fry'); const top = $('breedView').querySelector('.subtabs').getBoundingClientRect().top; if (top < 0) window.scrollBy(0, top - 8); }
});
function renderBreeding(keepTyped = true) {
  const v = $('breedView'); if (!v) return;
  settle(v);
  const keep = {};
  if (keepTyped) v.querySelectorAll('input,select,textarea').forEach(el => { if (el.id) keep[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
  syncTanks();
  if (!BDB.females.length) BDB.females = [sampleFemale()];
  const G = fryGroups(), only = !hasOwn(BDB.females); let f = BDB.females.find(x => x.id === BDB.sel) || (breedTab === 'fry' && G[0] ? G[0].f : BDB.females[0]), noMum = false;
  if (breedTab === 'preg' && f.fryOnly) { const L = mothers(), mum = L.find(x => x.id === lastMum) || L[0]; if (mum) f = mum; else if (wantMum) noMum = true; else breedTab = 'fry'; }
  if (!f.fryOnly) lastMum = f.id;
  BDB.sel = f.id; const fry = breedTab === 'fry', brood = curBrood(f);
  const showForm = addingFemale || addingFry;
  const sp = lbSpecies(f.speciesId);
  const known = tracked(f);
  v.classList.toggle('plainpage', showForm);
  let h = showForm ? `<h1>Breeding</h1><p class="sub">Track breeding fish: when fry are due or hatching, and what to do next.</p>` : `<h1 class="vh">Breeding: ${esc(noMum ? 'no mother yet' : fry ? groupName(f, brood) : f.name)}</h1>`;
  const about = fry && known ? `${esc(sp.name)} fry &middot; ${f.fryOnly ? 'no mother logged' : `mother: <button type="button" class="linkbtn" onclick="setBreedTab('preg')">${esc(plainName(f))}</button>`} &middot; ${bTankLink(f.tankId)}` : `${known ? esc(kindOf(sp, 'f')) + ' &middot; ' : ''}${bTankLink(f.tankId)} &middot; ${f.births.length} ${known && layers(sp) ? 'spawn' : 'birth'}${f.births.length === 1 ? '' : 's'} logged`;

  if (addingFry) {
    h += addFryForm(f, known);
  } else if (showForm) {
    h += `<div class="card"><h2>Add a female or pair</h2><div class="grid">
      ${mumFish().length ? `<div style="grid-column: 1 / -1"><label for="bn_fish">Is she already on My fish?</label><select id="bn_fish" onchange="syncMumForm()"><option value="">No, she is new</option>${mumOptions(mumFish())}</select></div>` : ''}
      <div class="addhead" data-mum="new group"><div><label for="bn_name">Nickname</label><input type="text" id="bn_name" maxlength="60" placeholder="e.g. Bella"></div>${fishPicHTML('bn_species')}</div>
      <div style="grid-column: 1 / -1" data-mum="new"><label for="bn_species_q">Species</label>${comboHTML('bn_species', LB.species[0].id)}</div>
      <div style="grid-column: 1 / -1" data-mum="new"><label for="bn_tank">Tank</label><select id="bn_tank">${bTankOptions('')}</select></div>
      <div style="grid-column: 1 / -1" data-mum="new"><label for="bn_size">Length now in ${unit} (optional)</label><input type="number" id="bn_size" min="0.5" step="0.1"></div>
      <div><label for="bn_birth">Last birth or spawn (if you know it)</label><input type="date" id="bn_birth" max="${todayISO()}"></div>
      <div><label for="bn_mated">Mating date, livebearers (if you know it)</label><input type="date" id="bn_mated" max="${todayISO()}"></div>
      <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addFemale()">Save</button><button class="btn" onclick="toggleAddFemale()">Cancel</button></div></div>
      <div class="hint" id="bn_msg" role="status"></div><p class="hint">She also shows on My fish and My tanks. Tanks come from the My tanks tab.</p></div>`;
  } else {
    const chip = (on, name, tip, pic, go, smp) => `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${esc(tip)}" title="${esc(tip)}" onclick="${go}">${smallFish(pic, 32)}${on || sideMQ.matches ? `<span>${esc(lidName(name))}</span>` : ''}${smp && on ? SAMPLE_TAG : ''}</button>`;
    const chips = `<div class="chips">${fry ? G.map(({f: x, b}) => { const name = groupName(x, b); return chip(b === brood, name, name + (x.fryOnly || b.name ? '' : `, ${showDate(b.date)}`), fryPic(x, fryModel(x, b)), `selectGroup('${x.id}','${b.id}')`, isSample(x)); }).join('')
      : mothers().map(x => chip(x === f && !noMum, plainName(x), plainName(x), herPic(x), `selectFemale('${x.id}')`, isSample(x))).join('')}</div>`;
    const add = fry ? ['toggleAddFry()', 'Add fry'] : ['toggleAddFemale()', 'Add a female'], pen = !noMum && (!fry || brood || !known);
    h += lkLid(chips, '', `<button type="button" class="chip add" onclick="${add[0]}" aria-label="${add[1]}" title="${add[1]}">+</button>${pen && !only ? `<button type="button" class="lkic bin" onclick="${fry ? 'delGroup' : 'delFemale'}()" aria-label="Delete ${esc(fry ? groupName(f, brood) : plainName(f))}" title="Delete">${icon('trash')}</button>` : ''}${pen ? `<button type="button" class="lkic" onclick="breedEdit()" aria-label="Edit ${esc(fry ? groupName(f, brood) : f.name)}" title="Edit">${icon('pen')}</button>` : ''}`);
    const [stage, rest] = noMum ? [breedStage({unit: 'Day', big: '&ndash;', note: 'nothing logged', pills: ['No mother yet'], label: 'No mother yet', share: false, body: ''}), '<div class="card empty">No mother yet. Add a female to see when her fry are due.<div class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn primary" onclick="toggleAddFemale()">+ Add a female</button></div></div>']
      : !known ? ['', `<div class="card">Breeding data for this species was too thin, so it is no longer tracked here. You can still follow the fish under My fish.</div><div class="card"><h2>Settings</h2>${femaleSettings(f)}</div>`] : fry ? fryView(f, brood) : layers(sp) ? spawnView(f) : pregnancyView(f);
    h += stage;
    h += `<div class="subtabs two" role="group" aria-label="View">${[known && !f.fryOnly && layers(sp) ? ['preg', 'Spawns', 'eggs'] : ['preg', 'Pregnancy', 'heart'], ['fry', 'Fry', 'fry']].map(([k, t, pic]) => `<button type="button" class="${k === breedTab ? 'on' : ''}" aria-pressed="${k === breedTab}" onclick="setBreedTab('${k}')">${icon(pic)}${t}</button>`).join('')}</div>`;
    if (!noMum) h += `<div class="fsubrow"><p class="fsub"><b>${esc(fry ? groupName(f, brood) : f.name)}</b> &middot; ${about}</p></div>`;
    if (only) h += `<p class="samplenote">This is a sample guppy so you can look around. Changes to her aren't saved.</p>`;
    h += rest;
  }
  v.innerHTML = h;
  if (!showForm && sideMQ.matches) breedSide(v);
  paintChipFish(v); sideNames(v); navSoon();
  lkPaint(v);
  showChip(v);
  Object.entries(keep).forEach(([id, val]) => { const el = $(id); if (el && id !== 'bs_name' && id !== 'bs_count' && id !== 'bs_tank' && id !== 'bs_mated' && id !== 'bs_born' && id !== 'fr_big') { if (el.type === 'checkbox') el.checked = val; else el.value = val; } });
  ['nb_species', 'bn_species'].forEach(id => { const el = $(id); if (el) mountCombo(el, breedChoices()); });   // after the kept values are back
  if ($('nb_species')) $('nb_species').addEventListener('change', syncFryForm);
  syncFryForm(); syncMumForm();
}

function breedSide(v) {   // everything you fill in goes beside the tank, everything you read under it
  const stage = v.querySelector('.fstage'), rest = [...v.children].filter(e => !e.matches('.vh, .lklidrow, .lklight, .fstage, .subtabs')), form = e => e.matches('.samplenote') || e.querySelector('input, select');
  const right = rest.filter(form), left = rest.filter(e => !form(e)); if (!stage || !right.length) return;
  const g = sideOpen(v, [v.querySelector('.lklight'), stage], right); g.classList.add('low'); sideUnder(g, left.filter(e => !e.matches('.fsubrow, .lkboxes')), left.filter(e => e.matches('.fsubrow, .lkboxes')));
}

// The species Breeding tracks, as cards for the picture popup: the females, with the same adult size as on the other tabs.
const breedChoices = () => LB.species.map(s => {
  const sp = SP.find(x => x.id === s.id);
  return {...sp, id: s.id, name: s.name, scientific_name: s.scientific_name, pic: herPic({speciesId: s.id}), L_inf_cm: sp ? sp.L_inf_cm : s.adult_cm};
}).sort((a, b) => a.name.localeCompare(b.name));
const curFemale = () => BDB.females.find(x => x.id === BDB.sel);
function selectFemale(id) { BDB.sel = id; brOpen = null; logTab = 'check'; saveB(); renderBreeding(false); }
function toggleAddFemale() { addingFemale = !addingFemale; addingFry = false; formStep(); renderBreeding(false); }
function toggleAddFry() { addingFry = !addingFry; addingFemale = false; formStep(); renderBreeding(false); window.scrollTo(0, 0); }
// One form for all fry. With a listed mother it saves the same record as "Log a birth" on her page, so nothing is stored twice.
const fryMothers = () => BDB.females.filter(x => !x.fryOnly && !isSample(x) && LB.species.some(s => s.id === x.speciesId));
function addFryForm(f, known) {
  const mums = fryMothers(), cur = mums.some(x => x.id === f.id) ? f.id : '', opt = (v, t) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`;
  return `<div class="card"><h2>Add fry</h2><div class="grid">
      <div class="wide"><label for="nb_mother">Mother</label><select id="nb_mother" onchange="syncFryForm()">${mums.map(x => opt(x.id, `${esc(x.name)} (${esc(kindOf(lbSpecies(x.speciesId), 'f').toLowerCase())})`)).join('')}${opt('', 'No mother, or not sure')}${opt('new', 'A mother not listed yet')}</select></div>
      <div class="addhead"><div><label for="nb_name">Name for this fry group (optional)</label><input type="text" id="nb_name" maxlength="60" placeholder="e.g. Balcony tub"></div>${fishPicHTML('nb_species')}</div>
      <div style="grid-column: 1 / -1" data-for="new"><label for="nb_mname">Her name</label><input type="text" id="nb_mname" maxlength="60" placeholder="e.g. Bella"></div>
      <div style="grid-column: 1 / -1" data-for="none new"><label for="nb_species_q">Species</label>${comboHTML('nb_species', known ? f.speciesId : LB.species[0].id)}</div>
      <div class="newrow"><label for="nb_age">Rough age now</label><div class="agein"><input type="number" id="nb_age" min="0" step="1" value="0" oninput="setFryAge()"><select id="nb_ageu" aria-label="Unit of age" onchange="setFryAge()"><option value="1">days</option><option value="7">weeks</option><option value="30.44">months</option></select></div></div>
      <div><label for="nb_date" id="nb_datel"></label><input type="date" id="nb_date" max="${todayISO()}" value="${todayISO()}" onchange="setFryDate()"></div>
      <div><label for="nb_count">How many (optional)</label><input type="number" id="nb_count" min="1" step="1"></div>
      <div><label for="nb_size">Length now in ${unit} (optional)</label><input type="number" id="nb_size" min="0.1" step="0.1"></div>
      <div class="wide" data-for="none new"><label for="nb_tank">Tank</label><select id="nb_tank">${bTankOptions('')}</select></div>
      <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addFry()">Save fry</button><button class="btn" onclick="toggleAddFry()">Cancel</button></div></div>
      <div class="hint" id="nb_msg" role="status"></div><p class="hint" id="nb_note"></p></div>`;
}
// Show only the questions that fit the choice of mother.
function syncFryForm() {
  const pick = $('nb_mother'); if (!pick) return;
  const mum = fryMothers().find(x => x.id === pick.value), kind = mum ? 'own' : pick.value === 'new' ? 'new' : 'none';
  $('breedView').querySelectorAll('[data-for]').forEach(el => { el.hidden = !el.dataset.for.split(' ').includes(kind); });
  $('breedView').querySelector('.fishpic').disabled = !!mum;   // her fry are what she is
  if (mum && $('nb_species').value !== mum.speciesId) { $('nb_species').value = mum.speciesId; $('nb_species').dispatchEvent(new Event('change', {bubbles: true})); return; }
  const eggs = layers(lbSpecies(mum ? mum.speciesId : $('nb_species').value));
  $('nb_datel').textContent = !eggs ? 'or date born' : kind === 'none' ? 'or date hatched' : 'or date they spawned';
  $('nb_note').textContent = (mum ? `Species and tank come from ${mum.name}. This is saved as one of her ${eggs ? 'spawns' : 'births'}, so you don't need to log it again.`
    : kind === 'new' ? `She gets her own page, with ${eggs ? 'her spawns' : 'due dates'} and her fry together.` : 'They get their own place in Fry, with growth but no due dates.')
    + (mum ? '' : ' Breeding only tracks the species listed here. Young of other fish can be followed under My fish.');
}
// Age and date are two ways to say the same thing: filling in one updates the other.
function setFryAge() {
  const n = parseFloat($('nb_age').value); if (!(n >= 0)) return;
  const d = addDays(isoDate(todayISO()), -Math.min(3650, Math.round(n * +$('nb_ageu').value)));
  $('nb_date').value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function setFryDate() {
  const v = $('nb_date').value; if (!v || v > todayISO()) return;
  const days = daysBetween(isoDate(v), isoDate(todayISO())), u = days < 14 ? '1' : days < 112 ? '7' : '30.44';
  $('nb_ageu').value = u; $('nb_age').value = Math.round(days / +u);
}
function addFry() {
  const pick = $('nb_mother').value, mum = fryMothers().find(x => x.id === pick), sp = lbSpecies(mum ? mum.speciesId : $('nb_species').value);
  const date = $('nb_date').value, n = parseInt($('nb_count').value, 10), size = parseFloat($('nb_size').value), msg = $('nb_msg');
  if (!date || date > todayISO()) { msg.textContent = 'Pick a date that is not in the future.'; return; }
  if (mum && mum.births.some(b => b.date === date)) { msg.textContent = `${mum.name} already has fry logged on that date.`; return; }
  if (size > 0 && toCm(size) > sp.adult_cm * 1.3) { msg.textContent = 'That is longer than an adult. Check the number.'; return; }
  const name = $('nb_name').value.trim(), birth = {id: uid(), date, ...(name && pick !== '' ? {name} : {}), count: n > 0 ? Math.min(n, 9999) : null, ...(size > 0 ? {lengths: [{id: uid(), date: todayISO(), cm: toCm(size)}]} : {})};
  let f = mum;
  if (mum) mum.births.push(birth);
  else {
    if (!hasOwn(BDB.females)) BDB.females = [];   // your first entry takes the sample's place
    const same = BDB.females.filter(x => !x.fryOnly === (pick === 'new') && x.speciesId === sp.id).length, nr = same ? ' ' + (same + 1) : '';
    f = {id: uid(), name: (pick === 'new' ? $('nb_mname').value.trim() : name) || sp.name + (pick === 'new' ? '' : ' fry') + nr, speciesId: sp.id, tankId: $('nb_tank').value, ...(pick === 'new' ? {} : {fryOnly: true}), births: [birth], obs: []};
    BDB.females.push(f);
  }
  BDB.sel = f.id; BDB.grp = birth.id; addingFry = false; formStep(); breedTab = 'fry'; saveB(); renderBreeding(false); window.scrollTo(0, 0);
}
function addFemale() {
  const pick = $('bn_fish') && DB.fish.find(x => x.id === $('bn_fish').value), speciesId = pick ? pick.speciesId : $('bn_species').value, birth = $('bn_birth').value, size = pick ? NaN : parseFloat($('bn_size').value);
  if (!isNaN(size) && !(okLen(size) && toCm(size) <= lbSpecies(speciesId).adult_cm * 1.5)) { $('bn_msg').textContent = 'That is not a likely length for this species. Check the number.'; return; }
  const name = pick && pick.count === 1 ? pick.name : $('bn_name').value.trim() || mumName(lbSpecies(speciesId).name);
  const f = {id: uid(), name, speciesId, tankId: pick ? '' : $('bn_tank').value, births: birth && birth <= todayISO() ? [{id: uid(), date: birth, count: null}] : [], obs: []};
  const mated = $('bn_mated').value; if (mated && mated <= todayISO() && !layers(lbSpecies(speciesId))) f.mated = mated;
  if (!hasOwn(BDB.females)) BDB.females = [];   // your first female takes the sample's place
  linkMum(f, pick, isNaN(size) ? 0 : toCm(size)); BDB.females.push(f); BDB.sel = f.id; breedTab = 'preg'; homeSel = f.tankId || 'f:' + f.fishId; addingFemale = false; formStep(); save(); saveT(); saveB(); renderBreeding(false); window.scrollTo(0, 0);
  toast(`${f.name} is on My fish${f.tankId ? ' and in ' + bTankName(f.tankId) : ''} too`);
}
function addCheck() {
  const f = curFemale(), date = $('bo_date').value, raw = $('bo_temp').value, temp = raw === '' ? null : parseFloat(raw);
  if (!date || date > todayISO()) { $('bo_msg').textContent = 'Pick a date that is not in the future.'; return; }
  if (temp !== null && !(temp >= 10 && temp <= 35)) { $('bo_msg').textContent = 'Enter the temperature in \u00b0C, between 10 and 35.'; return; }
  f.obs.push({id: uid(), date, ...(f.births.some(b => b.date === date) ? {after: true} : {}), belly: +$('bo_belly').value, temp, behaviour: BEHAVIOUR.filter((b, i) => $('bo_b' + i).checked), note: $('bo_note').value.trim()});   // after: she had already given birth that day
  saveB(); renderBreeding(false);
}
function birthPick() {   // a date that is already logged: show its number, so saving changes it
  const f = curFemale(), date = $('bb_date').value, was = f.births.find(b => b.date === date), word = layers(lbSpecies(f.speciesId)) ? 'spawn' : 'birth';
  if (was) { $('bb_count').value = was.count == null ? '' : was.count; $('bb_msg').textContent = `This is the ${word} you logged on ${plain(showDate(date))}. Change the number and save. For a new ${word}, pick another date.`; }
  else { if ($('bb_msg').textContent) $('bb_count').value = ''; $('bb_msg').textContent = ''; }
}
function addBirth() {
  const f = curFemale(), date = $('bb_date').value, n = parseInt($('bb_count').value, 10);
  if (!date || date > todayISO()) { $('bb_msg').textContent = 'Pick a date that is not in the future.'; return; }
  const was = f.births.find(b => b.date === date); if (was) { was.count = n >= 0 ? Math.min(n, 9999) : null; saveB(); renderBreeding(false); toast(was.count === null ? 'Saved without a number' : `Changed to ${was.count} fry`); return; }
  const b = {id: uid(), date, count: n >= 0 ? Math.min(n, 9999) : null}; f.births.push(b);
  saveB(); renderBreeding(false); if (!bDemo && fryGroups().some(g => g.b === b)) toast('Added to Fry too', 'See them', () => { BDB.sel = f.id; BDB.grp = b.id; if (curTab !== 'breed') showTab('breed'); setBreedTab('fry'); window.scrollTo(0, 0); });
}
function delEntry(kind, id) {
  const f = curFemale(); askSure('Delete this entry?', '', () => { f[kind] = f[kind].filter(e => e.id !== id); saveB(); renderBreeding(false); });
}
function setMated(v) { const f = curFemale(); if (v && v <= todayISO()) f.mated = v; else delete f.mated; saveB(); renderBreeding(false); }
function updateFemale(key, value) {
  const f = curFemale(), fish = DB.fish.find(x => x.id === f.fishId); f[key] = key === 'name' ? (value.trim() || f.name) : value;
  if (fish && key === 'name') fish.name = f.name;
  if (fish && key === 'tankId') { const T = TDB.tanks.find(t => t.id === value); if (T) putInTank(fish, T); else takeOut(fish.id); tkMem.fk = null; }
  if (fish) { save(); saveT(); }
  saveB(); renderBreeding(false);
}
function delFemale() {
  const f = curFemale(); askSure(`Delete ${esc(f.name || plainName(f))}?`, `Everything logged for ${f.fryOnly ? 'them' : 'her'} on Breeding goes too.${f.fishId ? ' She stays on My fish.' : ''}`, () => { BDB.females = BDB.females.filter(x => x.id !== f.id); BDB.sel = null; saveB(); renderBreeding(false); window.scrollTo(0, 0); }, {pic: f.fryOnly ? '' : smallFish(herPic(f), 70)});
}
function sampleFemale() {
  const ago = n => { const d = addDays(isoDate(todayISO()), -n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  return {id: 'sample-female', name: 'Bella', sample: true, speciesId: 'guppy', tankId: '',
    births: [[85, 30], [53, 24], [22, 36]].map(([n, count]) => ({id: uid(), date: ago(n), count})),
    obs: [{id: uid(), date: ago(2), belly: 3, temp: 26, behaviour: [], note: ''}]};
}
