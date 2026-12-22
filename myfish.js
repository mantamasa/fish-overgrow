// ---------- My fish: overview, tank plan, growth and care ----------
const CARE = /*CARE*/null;
let fishTab = 'home', heroStep = null, heroFish = null;   // which of the three views; how far the − / + buttons have moved (months from now)
const FISH_TABS = [['home', 'Overview'], ['tank', 'Tank plan'], ['care', 'Growth &amp; care']];
const setFishTab = t => { fishTab = t; renderFish(); };
const localISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monthWords = m => { const n = Math.round(m); return n < 24 ? `${n} month${n === 1 ? '' : 's'}` : `${(m / 12).toFixed(1).replace(/\.0$/, '')} years`; };
const countdown = m => { const w = Math.max(1, Math.round(m * 4.345)); return w <= 16 ? `${w} week${w === 1 ? '' : 's'}` : monthWords(m); };
const smallFish = (id, w) => `<canvas class="chipfish" data-sp="${id}" data-w="${w}" aria-hidden="true"></canvas>`;
function paintChipFish(root) {
  root.querySelectorAll('canvas.chipfish').forEach(c => { const b = fishBitmap(c.dataset.sp, +c.dataset.w); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}

// Everything the three views need, worked out from the fitted growth curve.
function fishFacts(f) {
  const A = analyse(f), sp = A.sp, inf = 1e8;
  const last = A.obs.length ? A.obs[A.obs.length - 1] : null;
  const at = m => A.mapAt(Math.max(0, A.eNow + m / 12));             // predicted length m months from now
  const fresh = last && (Date.now() - isoDate(last.date)) / DAY < 45;
  const now = fresh ? last.L : Math.max(at(0), last ? last.L : A.L0);   // a recent measurement beats the curve
  const q = A.q, need = q.p50 < inf;
  const soon = Math.max(now, at((need ? q.p50 : 0) + BUFFER_MONTHS));
  const lasts = t => outgrow({at}, t, f.count, sp, 0);                 // null = never outgrown
  const bigger = LADDER.filter(t => t.gal > A.tank.gal && adequate(t, soon, f.count, sp));
  const step = bigger[0] || null;
  let longest = step;
  bigger.forEach(t => { const a = lasts(t), b = lasts(longest); if (b !== null && (a === null || a > b)) longest = t; });
  const rate = Math.max(0, at(1) - at(0));
  return {A, sp, inf, last, at, now, q, need, step, longest, lasts, rate, age: Math.max(0, A.map.a0 + sp.t0 + A.eNow)};
}

// Feeding: a schedule in days (from the care notes unless changed) counted from the last "fed today".
function feeding(f) {
  const care = CARE[f.speciesId], every = f.feedEvery !== undefined ? f.feedEvery : care.feed_every_days;
  const since = f.lastFed ? Math.round((isoDate(todayISO()) - isoDate(f.lastFed)) / DAY) : null;
  const wait = !every ? null : since === null ? 0 : Math.max(0, every - since);
  const next = !every ? 'Not set' : since === 0 ? 'Done' : wait === 0 ? 'Today' : wait === 1 ? 'Tomorrow' : `In ${wait} days`;
  const rule = !every ? 'choose a schedule' : every === 1 ? 'feeds every day' : every === 7 ? 'feeds once a week' : `feeds every ${every} days`;
  const week = Array.from({length: 7}, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const on = every && (since === null ? i % every === 0 : (since + i) % every === 0 || (since + i > every && i === wait));
    return `<div class="${on ? 'f' : ''}${i === 0 && since === 0 ? ' done' : ''}">${d.toLocaleDateString('en-US', {weekday: 'short'})}<i></i></div>`;
  }).join('');
  return {care, every, since, next, rule, week};
}
function setFeed(v) { const f = curFish(); f.feedEvery = v ? +v : null; save(); renderFish(); }
function fedToday() { const f = curFish(); f.lastFed = todayISO(); save(); renderFish(); }
const curFish = () => DB.fish.find(x => x.id === DB.sel);

// The points the − / + buttons step through, as months from now.
function heroStops(f, F) {
  const got = -F.A.eNow * 12, stops = [{m: got, label: 'The day you got it', cm: F.A.L0}];
  [-12, -6, -3, -1].forEach(m => { if (m > got + .5) stops.push({m, label: `${monthWords(-m)} ago`, cm: F.at(m)}); });
  stops.push({m: 0, label: 'Today', cm: F.now});
  [1, 3, 6, 12, 24, 36, 60].forEach(m => stops.push({m, label: `In ${m < 12 ? monthWords(m) : m / 12 + (m === 12 ? ' year' : ' years')}`, cm: Math.max(F.now, F.at(m))}));
  stops.push({m: 1e6, label: 'Fully grown', cm: Math.max(F.now, F.A.map.Linf)});
  return stops;
}
function moveHero(d) { heroStep += d; drawHero(); }
// The fish next to an adult hand (under 30 cm) or a 170 cm person, drawn to scale.
function drawHero() {
  const box = $('hero'), f = curFish(); if (!box || !f) return;
  const F = fishFacts(f), stops = heroStops(f, F), today = stops.findIndex(s => s.m === 0);
  if (heroStep === null) heroStep = today;
  heroStep = Math.max(0, Math.min(stops.length - 1, heroStep));
  const s = stops[heroStep], hand = s.cm < 30;
  const W = box.clientWidth, base = hand ? 150 : 190, perCm = base / (hand ? 19 : 170);
  const iw0 = base * (hand ? 40 / 48 : 24 / 60), fw0 = s.cm * perCm, overlap = hand ? .3 : .42;
  const k = Math.min(1, (W - 28) / (iw0 + fw0 - iw0 * overlap));      // shrink both together if they would not fit
  const H = Math.round(base * k), iw = Math.round(iw0 * k), fw = Math.max(8, Math.round(fw0 * k));
  const left = Math.round((W - (iw + fw - iw * overlap)) / 2), floor = 66;
  $('hero_art').innerHTML = (hand ? HAND_SVG : MAN_SVG).replace('class="cmpicon"', `class="heroicon" style="left:${left}px;bottom:${floor}px;width:${iw}px;height:${H}px"`) + '<canvas class="herofish"></canvas>';
  const c = $('hero_art').querySelector('canvas'), bmp = fishBitmap(f.speciesId, fw);
  c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0);
  c.style.left = Math.round(left + iw * (1 - overlap)) + 'px';
  c.style.bottom = Math.max(floor, Math.round(floor + H * (hand ? .5 : .55) - bmp.height / 2)) + 'px';
  $('hero_len').textContent = (s.m === 0 && F.last ? '' : s.m === heroStops(f, F)[0].m ? '' : '\u2248 ') + fl(s.cm);
  $('hero_scale').textContent = hand ? 'Next to an adult hand' : 'Next to a 170 cm person';
  $('hero_when').textContent = s.label;
  $('hero_prev').disabled = heroStep === 0; $('hero_next').disabled = heroStep === stops.length - 1;
  box.setAttribute('aria-label', `${f.name}, ${s.label.toLowerCase()}, ${fl(s.cm)}, ${hand ? 'next to an adult hand' : 'next to a 170 cm person'}`);
}

function logCard(f) {
  return `<div class="card"><h2>Log a length</h2>
    <div class="grid"><div><label for="lg_date">Date</label><input type="date" id="lg_date" max="${todayISO()}" value="${todayISO()}"></div>
    <div><label for="lg_size">Length (${unit})</label><input type="number" id="lg_size" min="0.5" step="0.1"></div>
    <div class="row"><button class="btn primary" onclick="addMeasurement()">Add length</button></div></div><div class="hint" id="lg_msg"></div>
    <p class="hint">Measure every 4 to 6 weeks. Each one tunes the prediction to your fish.</p></div>`;
}

function upgradeCard(f, F) {
  const {A, q, inf, now, step} = F, pct = A.Lc > 0 ? Math.min(100, Math.round(100 * now / A.Lc)) : 100;
  let title, big, text;
  if (!F.need) {
    title = 'Tank upgrade'; big = 'Not needed';
    text = `The ${tn(A.tank)} ${q.p10 < inf ? 'is probably big enough for this fish as an adult, but it is borderline' : 'should be big enough for this fish as an adult'}.`;
  } else if (q.p50 <= 0) {
    title = 'Upgrade the tank'; big = 'Now';
    text = `The ${tn(A.tank)} is already too small.${step ? ` Next: ${volTxt(step.gal)} or more.` : ' It needs a custom tank or indoor pond.'}`;
  } else {
    title = 'Upgrade the tank in'; big = countdown(q.p50);
    text = `${tn(A.tank)} is fine until about ${dateAt(q.p50)}.${step ? ` Next: ${volTxt(step.gal)} or more.` : ' After that it needs a custom tank or indoor pond.'}`;
  }
  return `<button type="button" class="upcard${F.need ? '' : ' calm'}" onclick="setFishTab('tank')"><span class="ul">${title}</span><span class="ub">${big}</span><span class="ut">${text}</span>
    <span class="um"><i style="width:${pct}%"></i></span><span class="ue"><span>${fl(now)} now</span><span>${A.Lc > 0 ? 'tank limit ' + fl(A.Lc) : 'no room in this tank'}</span></span></button>`;
}

function homeView(f, F) {
  const feed = feeding(f);
  return `<div class="hero" id="hero" role="img"><i class="bubble b1"></i><i class="bubble b2"></i><span class="htag l" id="hero_len"></span><span class="htag r" id="hero_scale"></span>
      <div id="hero_art"></div>
      <div class="hstep"><button type="button" id="hero_prev" aria-label="Earlier" onclick="moveHero(-1)">&minus;</button><span id="hero_when" aria-live="polite"></span><button type="button" id="hero_next" aria-label="Later" onclick="moveHero(1)">+</button></div></div>
    ${upgradeCard(f, F)}
    <div class="duo"><div class="mini"><small>Growth rate</small><b>+${fl(F.rate)}</b><em>a month, estimated</em></div>
      <button type="button" class="mini" onclick="setFishTab('care')"><small>Feeding</small><b>${feed.next}</b><em>${feed.rule}</em></button></div>
    ${logCard(f)}`;
}

function tankView(f, F) {
  const {A, sp, now, step, longest, need} = F;
  const nl = Math.ceil(sp.length_multiplier * now / 2.54), nw = Math.ceil(sp.width_multiplier * now / 2.54);
  const fitsNow = adequate(A.tank, now, f.count, sp);
  const option = (t, id, flag) => { const l = F.lasts(t); return `<div class="card opt${flag ? ' best' : ''}">${flag ? `<span class="flag">${flag}</span>` : ''}<canvas id="${id}" aria-hidden="true"></canvas>
    <div><b>${tn(t)}</b><span>${fp(t.l, t.w)}<br>${l === null ? 'big enough for life' : 'lasts to about ' + dateAt(l)}<br>rough price ${usd(t.cost)}</span></div></div>`; };
  let next = '';
  if (need && step) next = `<h2 class="sect">Your next tank</h2>` + (longest === step ? option(step, 'op_long', 'RIGHT SIZE') : option(longest, 'op_long', 'LASTS LONGEST') + option(step, 'op_step', ''));
  else if (need) next = `<h2 class="sect">Your next tank</h2><div class="card">Nothing on the list is big enough. Plan a custom tank or an indoor pond.</div>`;
  let road = '';
  if (need && step) {
    const a = Math.max(0, F.q.p50), b = F.lasts(longest);
    const share = [Math.max(2, a), b === null ? 14 : Math.max(4, b - a), 6];
    const tot = share[0] + share[1] + (b === null ? 0 : share[2]);
    road = `<h2 class="sect">Roadmap</h2><div class="road"><div style="flex:${Math.max(share[0] / tot, .2)}">${volTxt(A.tank.gal)}</div><div style="flex:${Math.max(share[1] / tot, .3)}">${volTxt(longest.gal)}</div>${b === null ? '' : `<div style="flex:.28">Bigger</div>`}</div>
      <div class="when"><span>today</span><span>${a > 0 ? dateAt(a) : 'now'}</span><span>${b === null ? 'for life' : dateAt(b)}</span></div>`;
  }
  const Lin = A.map.Linf / 2.54;
  const lk = fishLink(f);
  return `<h2 class="sect">Right now</h2>
    <div class="card nowcard"><span class="pill ${fitsNow ? 'ok' : 'bad'}">${!fitsNow ? 'Too small now' : !need ? 'Big enough' : 'OK for ' + countdown(F.q.p50) + ' more'}</span>
      <p><b>${esc(f.name)}</b> needs at least <b>${volTxt(volNeeded(now / 2.54, f.count))}</b> and a ${fp(nl, nw)} base today. You have ${tn(A.tank)}.</p></div>
    ${tankWidgetHTML('fk', false, `Drag to see how big your fish gets and roughly how old it will be. Ages come from the growth curve fitted to your fish.`)}
    ${next}${road}
    <div class="card forever"><h2>Forever home</h2><p>Fully grown, about ${fl(A.map.Linf)}: at least <b>${volTxt(volNeeded(Lin, f.count))}</b> with a ${fp(sp.length_multiplier * Lin, sp.width_multiplier * Lin)} base, by this app's sizing rule.${f.speciesId === 'red-tail-catfish' ? ' Seriously Fish says about ' + volTxt(10368 / L_PER_GAL) + '.' : ''}</p></div>
    <div class="samplebar linkbar">` + (lk
      ? `<span>In My tanks: <b>${esc(lk.T.name)}</b>. New measurements here update that tank.</span><span class="row"><button class="btn small" onclick="openTank('${lk.T.id}')">Open tank</button><button class="btn small danger" onclick="unlinkFish('${f.id}')">Remove from tank</button></span>`
      : `<span>Not in a tank in My tanks yet.</span><span class="row"><select id="lk_tank" aria-label="Tank">${TDB.tanks.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}<option value="__new">+ New tank (${esc(tn(A.tank))})</option></select><button class="btn small primary" onclick="addFishToTank('${f.id}')">Add to tank</button></span>`) + `</div>
    <div class="card"><h2>Tank settings</h2><div class="grid">
      <div><label for="st_tank">Current tank</label><select id="st_tank" onchange="settingsTank('fish', this.value)">${tankOptions(f.tank)}</select></div>
      <div><label for="st_count">Fish of this kind in tank</label><input type="number" id="st_count" min="1" value="${f.count}" onchange="updateFish('count', this.value)"></div>
      ${customDimsHTML('st', f.tank === CUSTOM ? f.custom : null, "saveCustom('fish')")}</div></div>`;
}

function careView(f, F) {
  const {A, sp, at, now, last, q, inf} = F, feed = feeding(f), care = feed.care;
  const months = Array.from({length: 12}, (_, i) => Math.max(0, at(i + 1) - at(i))), top = Math.max(...months, .01);
  const latestL = last ? last.L : A.L0, latestE = last ? last.e : 0, expected = A.priorAt(latestE);
  const vs = latestE > 0 ? (latestL / expected - 1) * 100 : null;
  const notes = [];
  if (A.mode === 'prior') notes.push('No measurements yet, so this is the species average. Log a length to start tuning it.');
  if (A.mode === 'rate') notes.push(`Based on ${A.obs.length} measurement${A.obs.length > 1 ? 's' : ''}: your fish's growth rate is being fitted and adult size is still the species value. The range narrows as you log more.`);
  if (A.mode === 'full') notes.push(`Based on ${A.obs.length} measurements: both growth rate and adult size are being fitted, anchored on the species values.`);
  if (A.obs.length >= 2 && Math.abs(A.map.k / A.k0 - 1) >= 0.12) notes.push(`Your fish is growing about ${Math.round(Math.abs(A.map.k / A.k0 - 1) * 100)}% ${A.map.k > A.k0 ? 'faster' : 'slower'} than the species average.`);
  if (A.obs.length >= 3 && latestE >= 0.4 && latestL < 0.75 * expected) notes.push(`&#9888; Latest length is ${Math.round(-vs)}% below the species curve. Natural variation is common, but check water quality, feeding, temperature and whether the tank is cramped.`);
  const since = (Date.now() - (last ? isoDate(last.date) : A.acq)) / DAY;
  if (A.obs.length >= 1 && since > 56) notes.push(`It has been ${Math.round(since / 7)} weeks since the last log. Time to measure again.`);
  if (F.need && q.p50 > 0) notes.push(`Upgrade date range: ${dateAt(q.p10)} to ${q.p90 >= inf ? 'later than ' + dateAt(240) : dateAt(q.p90)}.`);
  return `<div class="card"><h2>Estimated growth, next 12 months</h2><div class="bignum">${fl(now)} &rarr; ${fl(Math.max(now, at(12)))}</div>
      <div class="bars" aria-hidden="true">${months.map(m => `<i style="height:${Math.round(100 * m / top)}%"></i>`).join('')}</div>
      <p class="hint">+${fl(months[0])} this month, slowing to +${fl(months[11])} by month 12.</p></div>
    <div class="duo"><div class="mini"><small>Est. age</small><b>${fmtAge(F.age)}</b><em>from the growth curve</em></div>
      <div class="mini"><small>Vs species curve</small><b>${vs === null ? '&ndash;' : (vs >= 0 ? '+' : '') + Math.round(vs) + '%'}</b><em>${vs === null ? 'needs a measurement' : 'species predicts ' + fl(expected)}</em></div></div>
    <div class="card"><h2>Feeding</h2><div class="feedhead"><div><div class="bignum">${feed.next}</div><p class="hint">${feed.rule}</p></div>
      <button class="btn primary" onclick="fedToday()" ${feed.since === 0 ? 'disabled' : ''}>${feed.since === 0 ? 'Fed today &#10003;' : 'Mark as fed'}</button></div>
      <div class="week">${feed.week}</div>
      <div class="food">${care.foods.map(x => `<span>${x}</span>`).join('')}${care.avoid.map(x => `<span class="no">Avoid: ${x.toLowerCase()}</span>`).join('')}</div>
      <p class="hint">${care.feed_note}</p>
      <div class="feedpick"><label for="st_feed">Schedule</label><select id="st_feed" onchange="setFeed(this.value)">${[['', 'Not set'], [1, 'Every day'], [2, 'Every other day'], [3, 'Every 3 days'], [7, 'Once a week']].map(([v, t]) => `<option value="${v}" ${String(feed.every || '') === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
    <h2 class="sect">Habits and setup</h2><div class="habits">${care.habits.map(h => `<div class="mini"><b>${h[0]}</b><em>${h[1]}</em></div>`).join('')}
      <div class="mini"><b>${care.temp[0]}&ndash;${care.temp[1]} &deg;C</b><em>Water temperature</em></div><div class="mini"><b>pH ${care.ph[0].toFixed(1)}&ndash;${care.ph[1].toFixed(1)}</b><em>Water acidity</em></div></div>
    <p class="caresrc">Care notes: ${care.sources.map(s => `<a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a>`).join(' &middot; ')}. Check them against your own fish.</p>
    <div class="card"><h2>Logged vs predicted</h2>${fishChart(A)}
      <div class="legend"><span><i style="background:var(--pt);border-radius:50%;width:10px"></i>Your measurements</span><span><i style="background:var(--accent)"></i>Fitted to your fish</span><span><i style="background:var(--band)"></i>Likely range</span><span><i style="border-top:2px dashed var(--muted);height:0"></i>Species average</span><span><i style="border-top:2px dashed var(--bad-ink);height:0"></i>Tank limit</span></div>
      ${notes.map(n => `<p class="hint insight">${n}</p>`).join('')}</div>
    ${logCard(f)}
    <div class="card"><h2>Measurements</h2><table class="logtbl"><thead><tr><th>Date</th><th>Length</th><th></th></tr></thead><tbody>
      ${f.measurements.slice().sort((a, b) => a.date < b.date ? 1 : -1).map(m => `<tr><td>${showDate(m.date)}</td><td>${fl(m.cm)}</td><td><button class="btn small danger" onclick="delMeasurement('${m.id}')">Delete</button></td></tr>`).join('')}
      <tr><td>${showDate(f.acquired)}</td><td>${fl(f.startCm)}</td><td class="foot">starting size</td></tr></tbody></table></div>
    <p class="hint">${esc(sp.name)} growth values are ${sp.confidence}-confidence starting guesses; your measurements override them as you log more.</p>`;
}

function renderFish() {
  const v = $('fishView');
  // keep half-typed form values across re-renders
  const keep = {}; v.querySelectorAll('input,select').forEach(el => { if (el.id) keep[el.id] = el.value; });
  const f = DB.fish.find(x => x.id === DB.sel) || DB.fish[0];
  if (f) DB.sel = f.id;
  const showForm = adding || !f;
  if (f && heroFish !== f.id) { heroFish = f.id; heroStep = null; }
  const F = f && !showForm ? fishFacts(f) : null;
  let h = `<div class="vhead"><div><h1>${F ? `How's <span>${esc(f.name)}?</span>` : 'My fish'}</h1><p class="sub">${F ? `${esc(F.sp.name)} &middot; about ${fmtAge(F.age)} old` : 'Log a length every few weeks and each prediction tunes itself to your fish.'}</p></div>
    ${F ? '<button class="round" type="button" onclick="toggleAdd()" aria-label="Add a fish">+</button>' : ''}</div>`;
  if (F) h += `<div class="chips">${DB.fish.map(x => `<button type="button" class="chip${x.id === f.id ? ' on' : ''}" aria-pressed="${x.id === f.id}" aria-label="${esc(x.name)}" onclick="selectFish('${x.id}')">${smallFish(x.speciesId, 34)}${x.id === f.id ? `<span>${esc(x.name)}</span>` : ''}</button>`).join('')}</div>`;

  if (showForm) {
    h += `<div class="card"><h2>Add a fish</h2><div class="addhead"><div><label for="nf_name">Name</label><input type="text" id="nf_name" placeholder="e.g. Rex"></div>
      <div class="fishpic" id="nf_pic" aria-hidden="true"><canvas></canvas><div class="cap"></div></div></div>
    <div class="grid">
      <div style="grid-column: 1 / -1"><label for="nf_species_q">Species</label>${comboHTML('nf_species', SP[0].id)}</div>
      <div><label for="nf_date">Date you got it</label><input type="date" id="nf_date" max="${todayISO()}" value="${todayISO()}"></div>
      <div><label for="nf_size">Length then (${unit})</label><input type="number" id="nf_size" min="0.5" step="0.1"></div>
      <div><label for="nf_tank">Tank</label><select id="nf_tank" onchange="tankPick('nf')">${tankOptions('')}</select></div>
      <div><label for="nf_count">Fish of this kind in tank</label><input type="number" id="nf_count" min="1" value="1"></div>
      ${customDimsHTML('nf', null, '')}
      <div class="row" style="grid-column: 1 / -1"><button class="btn primary" onclick="addFish()">Save fish</button>${f ? `<button class="btn" onclick="toggleAdd()">Cancel</button>` : ''}</div></div><div class="hint" id="nf_msg"></div></div>`;
    if (!f) h += `<div class="card empty">No fish yet. Add one above, or see how it works with a sample red tail catfish.<div style="margin-top:14px"><button class="btn" onclick="loadExample()">Load example fish</button></div></div>`;
    v.innerHTML = h; restore(v, keep); return;
  }

  h += `<div class="subtabs" role="group" aria-label="View">${FISH_TABS.map(([k, t]) => `<button type="button" class="${k === fishTab ? 'on' : ''}" aria-pressed="${k === fishTab}" onclick="setFishTab('${k}')">${t}</button>`).join('')}</div>`;
  if (isSample(f)) h += `<div class="samplebar"><span>This is sample data.</span><button class="btn small" onclick="delFish(true)">Remove sample</button></div>`;
  h += fishTab === 'tank' ? tankView(f, F) : fishTab === 'care' ? careView(f, F) : homeView(f, F);
  h += `<div class="row fishfoot"><button class="btn" onclick="exportData()">Export data</button><button class="btn danger" onclick="delFish()">Delete this fish</button></div>`;
  v.innerHTML = h;
  restore(v, keep);
  paintChipFish(v);
  showChip(v);
  if (fishTab === 'home') drawHero();
  if (fishTab === 'tank') {
    const {A, sp, now, step, longest} = F;
    [['op_long', longest], ['op_step', step]].forEach(([id, t]) => { if ($(id) && t) paintTank($(id), t, [{sp, Lcm: now, n: f.count}], true); });
    tkWire('fk');
    tkSetup('fk', {tank: A.tank, sp, n: f.count, Linf: A.map.Linf, k: A.map.k, nowT: A.map.a0 + A.eNow, lo: Math.min(f.startCm, now),
      hi: Math.max(.97 * A.map.Linf, now * 1.03), def: now, line1: `${f.count} ${sp.name} in a ${tn(A.tank)}`, dims: tkDims(A.tank)});
  }
}
