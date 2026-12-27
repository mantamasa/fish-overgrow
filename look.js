// =====================================================================
// THE LOOK: edge-to-edge tanks, drawn to fit whatever room they get
// A box with class "lkart" is filled with a tank picture (data-k says which); lkPaint draws it, and again when its size changes.
// Colours come from the styles, so switching between light and dark needs no new drawing.
// =====================================================================
const lkR = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); };
const lkSq = (x, y, k) => `M${+x.toFixed(1)} ${+y.toFixed(1)}h${k}v${k}h-${k}z`;
let lkUid = 0;

// a water plant n blocks high, standing on y = b
function lkWeed(x, b, n, c, dir, k) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const o = [0, 1, 1, 0, -1, -1][(i >> 1) % 6] * dir, w = i > n - 4 ? 1 : 2;
    d += `M${(x + o * k).toFixed(1)} ${(b - (i + 1) * k).toFixed(1)}h${w * k}v${k + .3}h-${w * k}z`;
    if (i % 5 === 2 && i < n - 3) d += lkSq(x + (o + (i % 2 ? 2 : -1)) * k, b - (i + 1) * k, k);
  }
  return `<path class="${c}" d="${d}"/>`;
}
function lkPlants(w, b, k, o = 1) {   // clumps at both ends; a wide tank gets more of them, a low one shorter ones
  const f = Math.min(1, b / (k * 34)), n = v => Math.max(4, Math.round(v * f)), big = w > 700;
  const at = big ? [[70, 15, 2, 1], [24, 24, 1, 1], [118, 11, 1, -1], [178, 9, 2, 1], [w * .69, 8, 2, 1], [w - 190, 10, 2, -1], [w - 132, 13, 1, 1], [w - 80, 18, 2, -1], [w - 36, 22, 1, -1]]
    : [[w * .12, 15, 2, 1], [w * .86, 18, 2, -1], [w * .055, 20, 1, 1], [w * .93, 13, 1, -1]];
  return `<g shape-rendering="crispEdges" opacity="${o}">${at.map(([x, h, c, d]) => lkWeed(x, b, n(h), c === 1 ? 'wd1' : 'wd2', d, k)).join('')}</g>`;
}
const lkSandTop = (x, h, k = 5) => k * (Math.floor(h / k) - (lkR(x + 7) > .62 ? 1 : 0) + (Math.sin(x / 46) > .5 ? 1 : 0));   // how high the sand is at the column that starts at x
function lkGravel(x0, w, b, h, k = 5) {   // sand with an uneven top edge, standing on y = b
  const d = ['', '', '', ''];
  for (let x = 0; x < w; x += k) {
    const n = lkSandTop(x, h, k) / k;
    for (let j = 0; j < n; j++) d[Math.floor(lkR(x * 3 + j * 17) * 4)] += lkSq(x0 + x, b - (j + 1) * k, k + .3);
  }
  return `<g shape-rendering="crispEdges">${d.map((p, i) => `<path class="gv${i}" d="${p}"/>`).join('')}</g>`;
}
function lkBed(W, y, h, k = 5) {   // and flat sand under it, h deep
  const d = ['', '', '', '']; for (let j = 0; j < h / k; j++) for (let x = 0; x < W; x += k) d[Math.floor(lkR(x * 7 + j * 31) * 4)] += lkSq(x, y + j * k, k + .3);
  return `<g shape-rendering="crispEdges">${d.map((p, i) => `<path class="gv${i}" d="${p}"/>`).join('')}</g>`;
}
const LK_ROCK = ['..kkkk...', '.kaaabk..', 'kaabbbbk.', 'kabbbbbbk', 'kbbbbbbbk'];
function lkRock(x, b, k = 5) {
  const d = {k: '', a: '', b: ''}; LK_ROCK.forEach((q, j) => [...q].forEach((p, i) => { if (p !== '.') d[p] += lkSq(x + i * k, b - (5 - j) * k, k + .3); }));
  return `<g shape-rendering="crispEdges">${Object.keys(d).map(p => `<path class="rk${p}" d="${d[p]}"/>`).join('')}</g>`;
}
function lkBeams(x, y, w, h, o = 1) {   // light falling through the water
  const id = 'lkb' + ++lkUid, big = w > 700, P = (a, b, c, d) => `<path d="M${x + w * a} ${y}H${x + w * b}L${x + w * c} ${y + h}H${x + w * d}Z" fill="url(#${id})" opacity=".5"/>`;
  return `<g opacity="${o}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${P(.12, .88, 1, 0)}${big ? P(.15, .2, .1, .02) + P(.3, .36, .29, .2) + P(.47, .5, .49, .43) + P(.6, .67, .76, .64) + P(.8, .84, .97, .88) : P(.28, .4, .26, .04) + P(.62, .72, .95, .72)}</g>`;
}
const lkShine = (w, h) => { const u = Math.min(w, 560) / 390; return `<path d="M${96 * u} 0H${140 * u}L9 ${h * .8}V${h * .53}ZM${154 * u} 0H${166 * u}L9 ${h * .95}V${h * .88}Z" fill="#fff" opacity=".07"/><path d="M${w - 9} ${h * .35}V${h * .62}L${w - 90 * u} ${h}H${w - 140 * u}Z" fill="#fff" opacity=".05"/>`; };
const lkBubbles = a => a.map(([x, y, r]) => `<circle class="lkbub" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" style="animation-delay:${-(lkR(x + y) * 6).toFixed(1)}s"/>`).join('');
function lkWave(w, y) {   // the wavy line where the water meets the air
  const n = Math.max(4, Math.round(w / 95)), s = w / n; let d = `M0 ${y}Q${s / 2} ${y - 4} ${s} ${y}`; for (let i = 2; i <= n; i++) d += `T${(i * s).toFixed(1)} ${y}`;
  return `<path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".95"/>`;
}
function lkSurface(w, y, deep = 13) {   // the water's top, seen from a little above
  const id = 'lks' + ++lkUid, m = Math.min(34, w * .042), u = w / 380;
  return `<defs><linearGradient id="${id}"><stop offset="0" stop-color="#8fd0ff"/><stop offset=".5" stop-color="#eaf8ff"/><stop offset="1" stop-color="#8fd0ff"/></linearGradient></defs>
    <path d="M${m} ${y - deep}H${w - m}L${w} ${y}H0Z" fill="url(#${id})" opacity=".75"/>${lkWave(w, y)}<path d="M${120 * u} ${y - 8}h70M${222 * u} ${y - 5}h48M${60 * u} ${y - 4}h34" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
}

const LK = {
  // open glass tank under the hanging lamp. data-deep: how much more sand there is below the floor, for the slider on My tanks
  lamp(W, H, {deep = 0}) {
    H -= +deep; return `<rect class="lkw" y="25" width="${W}" height="${H - 25}"/>${lkPlants(W, H - 9, 5)}${lkGravel(0, W, H, 20)}${+deep ? lkBed(W, H, +deep) : ''}${lkRock(W > 700 ? W * .165 : 78, H - 12)}${W > 700 ? lkRock(W * .74, H - 10) + lkRock(W * .765, H - 5, 6) : ''}${lkBeams(0, 25, W, H - 25)}${lkSurface(W, 27)}
      ${lkBubbles(W > 700 ? [[W * .19, H * .45, 7], [W * .2, H * .38, 4], [W * .75, H * .25, 8], [W * .87, H * .55, 6]] : [[48, H * .37, 5], [56, H * .32, 3], [W - 30, H * .25, 7], [W - 44, H * .19, 4]])}${lkShine(W, H)}`;
  },
  // looking in: the back wall, both side walls and the sand running towards you. data-air: where the water line is, on Growth
  look(W, H, {air}) {
    const big = W > 700, b = big ? 70 : 34, t = big ? 34 : 26, fl = big ? 64 : 54, f = H - fl, id = 'lkl' + ++lkUid, k = 5, d = Array.from({length: Math.ceil(fl / k)}, () => ['', '', '', '']);
    for (let j = 0; j < fl / k; j++) { const q = j * k / fl, x0 = b * (1 - q), x1 = W - x0; for (let x = Math.floor(x0 / k) * k; x < x1; x += k) d[j][Math.floor(lkR(x * 3 + j * 29) * 4)] += lkSq(x, f + j * k, k + .3); }
    const y0 = air ? +air : 0;
    return `<defs><linearGradient id="${id}a"><stop offset="0" class="lkwa"/><stop offset="1" class="lkwb"/></linearGradient><linearGradient id="${id}b" x1="1" x2="0"><stop offset="0" class="lkwa"/><stop offset="1" class="lkwb"/></linearGradient><linearGradient id="${id}c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff2cf" stop-opacity=".55"/><stop offset="1" stop-color="#bfe6ff" stop-opacity=".5"/></linearGradient>
      <radialGradient id="${id}d" cx=".5" cy=".2" r=".9"><stop offset="0" class="lkwc"/><stop offset=".45" class="lkwd"/><stop offset="1" class="lkwe"/></radialGradient></defs>
      <rect x="${b}" y="${t}" width="${W - 2 * b}" height="${f - t}" fill="url(#${id}d)"/><path d="M0 0L${b} ${t}V${f}L0 ${H}Z" fill="url(#${id}a)"/><path d="M${W} 0L${W - b} ${t}V${f}L${W} ${H}Z" fill="url(#${id}b)"/>
      ${air ? '' : `<path d="M0 0H${W}L${W - b} ${t}H${b}Z" fill="url(#${id}c)"/><path d="M${W * .15} 11h70M${W * .44} 7h90M${W * .74} 15h44M${W * .26} 19h60" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`}
      <path d="M${b} ${t}V${f}H${W - b}V${t}Z" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/>
      ${lkBeams(b, Math.max(t, y0), W - 2 * b, f - Math.max(t, y0), .9)}<g transform="translate(${b} 0)">${lkPlants(W - 2 * b, f, 4, .7)}</g>
      <g shape-rendering="crispEdges">${d.map((row, j) => `<g opacity="${(.55 + .45 * j * k / fl).toFixed(2)}">${row.map((p, i) => `<path class="gv${i}" d="${p}"/>`).join('')}</g>`).join('')}</g>
      ${lkRock(big ? W * .19 : W * .36, f + 26)}${big ? lkRock(W * .655, f + 22) + lkRock(W * .69, f + 32, 6) : ''}${lkPlants(W, H - 14, 6)}
      ${air ? `<rect class="lkair" width="${W}" height="${y0}"/>${lkSurface(W, y0)}` : ''}
      ${lkBubbles(big ? [[W * .265, H * .5, 4], [W * .28, H * .57, 6], [W * .72, H * .3, 9], [W * .735, H * .23, 5]] : [[34, H * .55, 6], [26, H * .5, 4], [W - 34, H * .39, 6]])}${lkShine(W, H)}`;
  },
  // a tank on its stand beside a 170 cm person, all to one scale. data-o: {l, h (cm), fish: [{id, cm}], ghost (tank to move up to)}
  room(W, H, {o}) {
    const {l, h, fish = [], up, line} = JSON.parse(o), st = Math.max(l, up ? up.l : 0) > 260 ? 46 : 70, tall = Math.max(172, st + Math.max(h, up ? up.h : 0) + 12), floor = line ? 34 : 14, wide = Math.max(l, up ? up.l : 0), side = 74;
    const s = Math.min((H - floor - 10) / tall, (W - 24) / (wide + side + 8)), fy = H - floor, all = (wide + side) * s, x0 = (W - all) / 2, w = l * s, hh = h * s, tx = x0 + (wide - l) * s / 2, ty = fy - st * s - hh, u = s, px = x0 + (wide + 48) * s, k = Math.max(1.5, Math.min(4, hh / 26));
    const pics = fish.map((f, i) => { const bx = spriteBox(f.id), fw = Math.min(w * .94, f.cm * s), fh = fw * bx.h / bx.w, n = fish.length, x = tx + (w - fw) * (n === 1 ? .55 : (i + .5) / n), y = ty + Math.max(4, Math.min((hh - fh) * (n === 1 ? .45 : [.3, .62, .4][i % 3]), hh - fh - 5)); return lkPic(f.id, x, y, fw); }).join('');
    return `<rect class="lkfloor" y="${fy}" width="${W}" height="${floor}"/><rect class="lkstand" x="${tx - 3}" y="${fy - st * s}" width="${w + 6}" height="${st * s}" rx="3"/><path class="lkstandl" d="M${tx + w / 3} ${fy - st * s}V${fy}M${tx + w * 2 / 3} ${fy - st * s}V${fy}"/>
      <g class="lkman" transform="translate(${px} ${fy}) scale(${u})"><circle cy="-157" r="13"/><rect x="-24" y="-140" width="48" height="70" rx="13"/><rect x="-24" y="-140" width="11" height="78" rx="5.500"/><rect x="13" y="-140" width="11" height="78" rx="5.500"/><rect x="-14.500" y="-92" width="13.500" height="92" rx="5"/><rect x="1" y="-92" width="13.500" height="92" rx="5"/></g>
      <svg x="${tx}" y="${ty}" width="${w}" height="${hh}"><rect class="lkw" width="${w}" height="${hh}"/>${lkPlants(Math.min(w, 690), hh - k, k)}${lkGravel(0, w, hh, k * 2, k)}${lkBeams(0, 0, w, hh)}<rect y="${Math.min(5, hh * .1)}" width="${w}" height="1.5" fill="#e4f5ff"/><rect class="lkglass" x="1" y="1" width="${w - 2}" height="${hh - 2}"/></svg>
      <rect class="lklid" x="${tx - 3}" y="${ty - 8}" width="${w + 6}" height="9" rx="3"/><rect x="${tx + w * .08}" y="${ty + 1}" width="${w * .84}" height="3" rx="1.5" fill="#fff6df"/>${pics}
      ${up ? `<rect class="lkup" x="${x0 + (wide - up.l) * s / 2}" y="${fy - st * s - up.h * s}" width="${up.l * s}" height="${up.h * s}" rx="5"/>` : ''}
      ${line ? `<path class="lkdim" d="M${tx} ${fy + 9}v8M${tx + w} ${fy + 9}v8M${tx} ${fy + 13}H${tx + w}"/><rect class="lkfloor" x="${tx + w / 2 - line.length * 4.4 - 6}" y="${fy + 4}" width="${line.length * 8.8 + 12}" height="20"/><text class="lkdimt" x="${tx + w / 2}" y="${fy + 18}">${line}</text>` : ''}`;
  }
};
const lkPics = {};
function lkPic(id, x, y, w) {   // a fish as part of a drawing, w wide
  const b = spriteBox(id), n = Math.max(6, Math.min(b.w, Math.round(w * 2))), key = id + n, src = lkPics[key] || (lkPics[key] = fishBitmap(id, n).toDataURL());
  return `<image href="${src}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(w * b.h / b.w).toFixed(1)}" preserveAspectRatio="none" class="lkpx"/>`;
}
const lkArt = (k, data = '') => `<div class="lkart" data-k="${k}" ${data} aria-hidden="true"></div>`;
const lkRoom = (o, cls = '', label = '') => `<div class="lkroom ${cls}"${label ? ` role="img" aria-label="${label}"` : ''}>${lkArt('room', `data-o="${esc(JSON.stringify(o))}"`)}</div>`;
function lkDraw(a, W = a.clientWidth, H = a.clientHeight) {
  if (!W || !H) return;
  const key = [W, H, a.dataset.k, a.dataset.air, a.dataset.o, a.dataset.deep].join(); if (a._key === key) return; a._key = key;
  a.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${LK[a.dataset.k](W, H, a.dataset)}</svg>`;
}
const lkSeen = new ResizeObserver(list => list.forEach(e => { if (e.target.isConnected) lkDraw(e.target); else lkSeen.unobserve(e.target); }));
function lkPaint(root) { [...root.querySelectorAll('.lkart')].map(a => [a, a.clientWidth, a.clientHeight]).forEach(([a, W, H]) => { lkDraw(a, W, H); if (!a._on) { a._on = 1; lkSeen.observe(a); } }); lkFishes(root); }

// a fish on the page, w wide: <canvas class="lkf">, filled in by lkFishes
const lkFish = (id, w, cls = '', style = '') => `<canvas class="lkf ${cls}" data-sp="${id}" data-w="${Math.round(w)}" style="width:${Math.round(w)}px;${style}" aria-hidden="true"></canvas>`;
function lkFishes(root) {
  root.querySelectorAll('canvas.lkf[data-sp]').forEach(c => { const key = c.dataset.sp + c.dataset.w; if (c._key === key) return; c._key = key; const b = fishBitmap(c.dataset.sp, Math.max(6, Math.min(+c.dataset.w, spriteBox(c.dataset.sp).w))); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}

// the ruler along the front of a tank: a mark every 5 cm (or 2 in), a number every 50 cm (20 in)
// soft: the ruler changes length while you look at it, so marks that are about to go fade out first
function lkRuler(cm, soft) {
  const per = unit === 'cm' ? 1 : 2.54, len = cm / per, st = len > 240 ? 10 : unit === 'cm' ? 5 : len > 40 ? 2 : 1, big = unit === 'cm' ? (len > 240 ? 100 : len > 90 ? 50 : len > 45 ? 20 : 10) : len > 60 ? 20 : len > 24 ? 10 : 5; let h = '';
  const [end, st2, big2] = unit === 'cm' ? (len > 240 ? [] : len > 90 ? [240, 10, 100] : len > 45 ? [90, 5, 50] : [45, 5, 20]) : len > 240 ? [] : len > 60 ? [240, 10, 20] : len > 40 ? [60, 2, 20] : len > 24 ? [40, 2, 10] : [24, 1, 10], go = soft && end ? Math.max(0, Math.min(1, (end - len) / (end * .06))) : 1, dim = keep => keep || go === 1 ? '' : `;opacity:${go.toFixed(2)}`;
  for (let v = 0; v <= len + .01; v += st) { const mj = v % big === 0; h += `<i class="${mj ? 'mj' : v % (big / 2) === 0 ? 'hf' : ''}" style="left:${v / len * 100}%${dim(v % st2 === 0)}"></i>`; if (mj && v < len * .88) h += `<em style="left:${v / len * 100}%${dim(v % big2 === 0)}"${v ? v > len * .76 ? ' class="nr"' : '' : ' class="z"'}>${v}</em>`; }
  return `<div class="lkrule" aria-hidden="true">${h}<em class="end">${Math.round(len)} ${unit}</em></div>`;
}

// − [slider] +
const lkSlider = (id, label, prev, next, cls = '') => `<div class="lksl timebar ${cls}"><button type="button" id="${prev}" aria-label="Back in time">${icon('minus')}</button><div class="lkslm"><b id="${id}_t">${label}</b><input type="range" id="${id}" aria-label="Drag through time"></div><button type="button" id="${next}" aria-label="Forward in time">${icon('plus')}</button></div>`;
// the long pill that lies in the sand of a tank
const TM_GO = '<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6"/></svg>'.repeat(3);
const tmSlider = (id, words) => `<div class="tmsl"><b id="${id}_t">${words}${TM_GO}</b><input type="range" id="${id}" aria-label="${words}"></div>`;
const lkFill = sl => sl.style.setProperty('--p', `${((sl.value - sl.min) / ((sl.max - sl.min) || 1) * 100).toFixed(2)}%`);
const lkBox = (label, val, sub = '', cls = '', go = '') => { const t = go ? 'button' : 'div'; return `<${t} class="lkbox ${cls}"${go ? ` type="button" onclick="${go}"` : ''}><small>${label}</small><b>${val}</b>${sub ? `<small class="lks">${sub}</small>` : ''}</${t}>`; };
const lkCard = (title, sub, go, cls = '') => `<button type="button" class="lkgo ${cls}" onclick="${go}"><span><b>${title}</b><small>${sub}</small></span><i aria-hidden="true">${icon('go')}</i></button>`;
const lkLid = (chips, mid = '', right = '') => `<div class="lklidrow bleed"><div class="lkchips">${chips}</div>${mid}<div class="lkright">${right}</div></div><i class="lklight bleed" aria-hidden="true"></i>`;
const lkLamp = () => `<div class="lklamp bleed" aria-hidden="true"><i class="cone"></i><i class="bar"></i><i class="glow"></i></div>`;

// ---------- settings: light or dark, the units and the language ----------
// Flags are emoji. Windows has no flag emoji (it shows two letters), so there they are small drawings.
const FLAG_ART = (() => {
  const star = (x, y, r) => `<path d="M${Array.from({length: 10}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; return `${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`; }).join('L')}Z" fill="#ffde00"/>`, all = c => `<path fill="${c}" d="M0 0h30v20H0z"/>`;
  return {
    GB: all('#012169') + '<path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6.600"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="4"/>',
    ID: all('#fff') + '<path fill="#ce1126" d="M0 0h30v10H0z"/>',
    TH: all('#a51931') + '<path fill="#f4f5f8" d="M0 3.330h30v13.340H0z"/><path fill="#2d2a4a" d="M0 6.670h30v6.660H0z"/>',
    CN: all('#ee1c25') + star(5, 5.200, 3.200) + star(10.200, 2, 1.200) + star(12.300, 4.200, 1.200) + star(12.300, 7.200, 1.200) + star(10.200, 9.300, 1.200),
    HK: all('#de2910') + [0, 72, 144, 216, 288].map(a => `<ellipse cx="15" cy="6.300" rx="1.900" ry="3.300" fill="#fff" transform="rotate(${a} 15 10)"/>`).join('')
  };
})();
const flagEmoji = cc => String.fromCodePoint(...[...cc].map(c => 0x1F1A5 + c.charCodeAt(0)));
let flagsOk = null;
function flag(cc) {
  if (flagsOk === null) {   // a real flag has colours, two letters do not
    const c = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); c.canvas.width = c.canvas.height = 24; c.font = '18px sans-serif'; c.textBaseline = 'top'; c.fillText(flagEmoji('ID'), 0, 2);
    const d = c.getImageData(0, 0, 24, 24).data; flagsOk = false; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 99 && d[i] - d[i + 2] > 60) { flagsOk = true; break; }
  }
  return flagsOk ? `<i class="flag" aria-hidden="true">${flagEmoji(cc)}</i>` : `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${FLAG_ART[cc]}</svg>`;
}
const LANGS = [['GB', 'ENG', 'English'], ['ID', 'IDN', 'Indonesian'], ['TH', 'THA', 'Thai'], ['CN', 'CHN', 'Mandarin'], ['HK', 'HKG', 'Cantonese']];   // only English is ready; the rest are shown greyed out
function setOpen(from) {
  if ($('setPop')) return;
  const box = document.createElement('div'), dark = () => document.documentElement.dataset.theme !== 'light'; box.className = 'shareov'; box.id = 'setPop';
  box.innerHTML = `<div class="sharedlg setdlg" role="dialog" aria-modal="true" aria-labelledby="setH" tabindex="-1"><div class="pickhead"><h2 id="setH">Settings</h2><button type="button" class="btn" id="setX">Done</button></div>
    <div class="setrow"><span>Light or dark</span><div class="seg" id="setTheme"><button type="button" data-m="dark">Dark</button><button type="button" data-m="light">Light</button></div></div>
    <div class="setrow"><span>Length and volume</span><div id="setUnits"></div></div>
    <div class="setrow"><span>Language</span><button type="button" class="btn small langbtn" id="setLang" aria-expanded="false" aria-controls="langList" aria-label="Language: ${LANGS[0][2]}">${flag(LANGS[0][0])}${LANGS[0][1]}${icon('down')}</button>
      <div class="langs" id="langList" hidden>${LANGS.map(([cc, code, name], i) => `<button type="button" class="${i ? '' : 'on'}" ${i ? 'disabled' : 'aria-pressed="true"'} aria-label="${name}${i ? ', coming soon' : ''}" title="${name}">${flag(cc)}${code}</button>`).join('')}<small>More languages are coming soon</small></div></div>
    <div class="setrow data"><span>Your data<small>Saved only in this browser</small></span><div class="row">${dataButtons()}</div></div>
    <div class="setrow"><span>New here?<small>See what each page is for</small></span><button type="button" class="btn small" id="setTour">Show the tour</button></div></div>`;
  document.body.appendChild(box);
  const row = $('unitRow'), wasHidden = row.classList.contains('hidden'), mark = () => box.querySelectorAll('#setTheme button').forEach(b => { const on = (b.dataset.m === 'dark') === dark(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  $('setUnits').appendChild(row); row.classList.remove('hidden'); mark();
  const shut = () => { document.querySelector('.top').appendChild(row); row.classList.toggle('hidden', wasHidden); box.remove(); placeUnits(curTab); document.removeEventListener('keydown', key); if (from && from.isConnected) from.focus({preventScroll: true}); };
  const close = () => { shut(); popDone(); }, key = e => {
    if (e.key === 'Escape') { close(); return; } if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  };
  $('setX').addEventListener('click', close); box.addEventListener('click', e => { if (e.target === box) close(); });
  const langs = show => { $('langList').hidden = !show; $('setLang').setAttribute('aria-expanded', show); };
  $('setLang').addEventListener('click', () => { langs($('langList').hidden); if (!$('langList').hidden) $('langList').scrollIntoView({block: 'nearest'}); });
  $('langList').addEventListener('click', e => { if (e.target.closest('button:not(:disabled)')) { langs(false); $('setLang').focus({preventScroll: true}); } });
  $('setTour').addEventListener('click', () => { from = null; close(); tourOpen(); });
  $('setTheme').addEventListener('click', e => { const m = e.target.dataset.m; if (m && (m === 'dark') !== dark()) { toggleTheme(); mark(); } });
  document.addEventListener('keydown', key); popOpened(shut); box.firstChild.focus({preventScroll: true});
}

// ---------- going from one kind of tank to another: a fifth of a second of zoom, and the lamp turns into the lid or back ----------
const TANK_KIND = {buy: 'lamp', tanks: 'lamp', fish: 'look', breed: 'look'};
let moveEnd = 0;
function tankMove(from, to) {
  const a = TANK_KIND[from], b = TANK_KIND[to], all = ['tz-in', 'tz-out', 'tz-lid', 'tz-lamp']; if (!a || a === b || calmMQ.matches) return;
  const v = $(to + 'View'), closer = a === 'lamp';
  document.querySelectorAll('.tz-in, .tz-out').forEach(e => e.classList.remove(...all));
  v.classList.add(closer ? 'tz-in' : 'tz-out'); if (a === 'lamp') v.classList.add('tz-lid'); if (b === 'lamp') v.classList.add('tz-lamp');
  clearTimeout(moveEnd); moveEnd = setTimeout(() => v.classList.remove(...all), 260);
}
// Drawing the next page takes a moment, so the tank you are leaving starts moving in the very next frame, and the page is drawn while it does.
let leaveNo = 0;
function tankLeave(to, go) {
  const a = TANK_KIND[curTab], b = TANK_KIND[to]; if (infoOpen || a === b || calmMQ.matches) return go();
  const n = ++leaveNo, closer = a === 'lamp', tank = [...$(curTab + 'View').querySelectorAll('.ltank, .lk')].find(e => { const r = e.getBoundingClientRect(); return r.right > 1 && r.left < innerWidth - 1 && r.bottom > 0; });
  document.querySelectorAll('#tabs button, #iconbar button').forEach(e => e.classList.toggle('on', e.dataset.t === to));
  const move = tank && tank.animate([{transform: 'none'}, {transform: `scale(${closer ? 1.1 : .92})`}], {duration: 150, easing: 'ease-in', fill: 'forwards'});
  let done = false; const next = () => { if (done) return; done = true; if (n === leaveNo) go(); if (move) move.cancel(); };
  requestAnimationFrame(() => setTimeout(next)); setTimeout(next, 80);   // the second one is for when the browser is slow to give a frame
}
// Breeding is worked out once in the background after the first page is up, so the first visit is as quick as the next.
addEventListener('load', () => {
  const idle = window.requestIdleCallback || (f => setTimeout(f, 50));
  const jobs = [['breed', () => renderBreeding()], ['', () => ['look', 'lamp'].forEach(k => LK[k](360, 380, {}))]];
  const next = () => { const j = jobs.shift(); if (!j) return; if (!j[0] || j[0] !== curTab && !$(j[0] + 'View').firstElementChild) j[1](); idle(next); };
  setTimeout(() => idle(next), 600);
});
