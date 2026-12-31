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
// On a share card the light starts at the lamp itself: from x0 to x1 at height y (above the picture if the lamp is), through the water's top and down to "to".
function lkRays({y, x0, x1, to}) {
  const id = 'lkr' + ++lkUid, w = x1 - x0, P = (a, b, c, d, o) => `<path d="M${x0 + w * a} ${y}H${x0 + w * b}L${x0 + w * c} ${to}H${x0 + w * d}Z" fill="url(#${id})" opacity="${o}"/>`;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0" stop-opacity=".62"/><stop offset=".35" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${P(0, 1, 1.14, -.14, .5)}${P(.13, .27, .1, -.13, .5)}${P(.37, .42, .36, .28, .42)}${P(.55, .59, .64, .56, .42)}${P(.72, .87, 1.13, .88, .5)}`;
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
  lamp(W, H, {deep = 0, rays}) {
    H -= +deep; return `<rect class="lkw" y="25" width="${W}" height="${H - 25}"/><g class="tmwho"></g>${lkPlants(W, H - 9, 5)}${lkGravel(0, W, H, 20)}${+deep ? lkBed(W, H, +deep) : ''}${lkRock(W > 700 ? W * .165 : 78, H - 12)}${W > 700 ? lkRock(W * .74, H - 10) + lkRock(W * .765, H - 5, 6) : ''}${rays ? lkSurface(W, 27) + lkRays(rays) : lkBeams(0, 25, W, H - 25) + lkSurface(W, 27)}
      ${lkBubbles(W > 700 ? [[W * .19, H * .45, 7], [W * .2, H * .38, 4], [W * .75, H * .25, 8], [W * .87, H * .55, 6]] : [[48, H * .37, 5], [56, H * .32, 3], [W - 30, H * .25, 7], [W - 44, H * .19, 4]])}${rays ? '' : lkShine(W, H)}`;
  },
  // looking in: the back wall, both side walls and the sand running towards you. data-air: where the water line is, on Growth
  look(W, H, {air, rays, off}) {   // off: the lamp is out, so no rays, shine or bubbles
    const big = W > 700, b = big ? 70 : 34, t = big ? 34 : 26, fl = big ? 64 : 54, f = H - fl, id = 'lkl' + ++lkUid, k = 5, d = Array.from({length: Math.ceil(fl / k)}, () => ['', '', '', '']);
    for (let j = 0; j < fl / k; j++) { const q = j * k / fl, x0 = b * (1 - q), x1 = W - x0; for (let x = Math.floor(x0 / k) * k; x < x1; x += k) d[j][Math.floor(lkR(x * 3 + j * 29) * 4)] += lkSq(x, f + j * k, k + .3); }
    const y0 = air ? +air : 0;
    return `<defs><linearGradient id="${id}a"><stop offset="0" class="lkwa"/><stop offset="1" class="lkwb"/></linearGradient><linearGradient id="${id}b" x1="1" x2="0"><stop offset="0" class="lkwa"/><stop offset="1" class="lkwb"/></linearGradient><linearGradient id="${id}c" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff2cf" stop-opacity=".55"/><stop offset="1" stop-color="#bfe6ff" stop-opacity=".5"/></linearGradient>
      <radialGradient id="${id}d" cx=".5" cy=".2" r=".9"><stop offset="0" class="lkwc"/><stop offset=".45" class="lkwd"/><stop offset="1" class="lkwe"/></radialGradient></defs>
      <rect x="${b}" y="${t}" width="${W - 2 * b}" height="${f - t}" fill="url(#${id}d)"/><path d="M0 0L${b} ${t}V${f}L0 ${H}Z" fill="url(#${id}a)"/><path d="M${W} 0L${W - b} ${t}V${f}L${W} ${H}Z" fill="url(#${id}b)"/>
      ${off ? `<path d="M0 0H${W}L${W - b} ${t}H${b}Z" fill="#6d7f92" opacity=".5"/>` : air ? '' : `<path d="M0 0H${W}L${W - b} ${t}H${b}Z" fill="url(#${id}c)"/><path d="M${W * .15} 11h70M${W * .44} 7h90M${W * .74} 15h44M${W * .26} 19h60" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`}
      <path d="M${b} ${t}V${f}H${W - b}V${t}Z" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.5"/><g class="tmwho"></g>
      ${off ? '' : rays ? lkRays({...rays, to: f + 8}) : lkBeams(b, Math.max(t, y0), W - 2 * b, f - Math.max(t, y0), .9)}<g transform="translate(${b} 0)">${lkPlants(W - 2 * b, f, 4, .7)}</g>
      <g shape-rendering="crispEdges">${d.map((row, j) => `<g opacity="${(.55 + .45 * j * k / fl).toFixed(2)}">${row.map((p, i) => `<path class="gv${i}" d="${p}"/>`).join('')}</g>`).join('')}</g>
      ${lkRock(big ? W * .19 : W * .36, f + 26)}${big ? lkRock(W * .655, f + 22) + lkRock(W * .69, f + 32, 6) : ''}${lkPlants(W, H - 14, 6)}
      ${air ? `<rect class="lkair" width="${W}" height="${y0}"/>${lkSurface(W, y0)}` : ''}
      ${off ? '' : lkBubbles(big ? [[W * .265, H * .5, 4], [W * .28, H * .57, 6], [W * .72, H * .3, 9], [W * .735, H * .23, 5]] : [[34, H * .55, 6], [26, H * .5, 4], [W - 34, H * .39, 6]])}${rays || off ? '' : lkShine(W, H)}`;
  }
};
const lkArt = (k, data = '') => `<div class="lkart" data-k="${k}" ${data} aria-hidden="true"></div>`;
function lkDraw(a, W = a.clientWidth, H = a.clientHeight) {
  if (!W || !H) return;
  const key = [W, H, a.dataset.k, a.dataset.air, a.dataset.deep, a.dataset.off].join(); if (a._key === key) return; a._key = key;
  const z = +a.dataset.z || 1, w = W / z, h = H / z;   // data-z: smaller plants and stones, for a small picture
  a.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${LK[a.dataset.k](w, h, a.dataset)}</svg>`; if (a._who) a.querySelector('.tmwho').innerHTML = a._who;
}
// Who looks in from behind (the person or the hand) is part of the picture: in front of the back wall, and behind the light, the plants, the stones and the sand. [x0, y0, x1, y1]: what you can see through
function lkWho(a, who, [x0, y0, x1, y1], box = a) {
  if (!a) return; const id = a._whoId || (a._whoId = 'lkh' + ++lkUid), g = a.querySelector('.tmwho');
  a._who = who && `<clipPath id="${id}"><path d="M${x0} ${y0}H${x1}V${y1}H${x0}Z"/></clipPath><g transform="translate(${box.offsetLeft - a.offsetLeft} ${box.offsetTop - a.offsetTop})"><g clip-path="url(#${id})">${who}</g></g>`; if (g) g.innerHTML = a._who;
}
function lkFloor(box) {   // where the back of the sand starts, measured in the box
  const a = box.parentElement.querySelector('.lkart'), look = a && a.dataset.k === 'look'; return (a ? a.offsetTop + a.clientHeight - (+a.dataset.deep || 0) - box.offsetTop : box.clientHeight) - (look ? a.clientWidth > 700 ? 64 : 54 : 20);
}
const lkSeen = new ResizeObserver(list => list.forEach(e => { if (e.target.isConnected) lkDraw(e.target); else lkSeen.unobserve(e.target); }));
function lkPaint(root) { [...root.querySelectorAll('.lkart')].map(a => [a, a.clientWidth, a.clientHeight]).forEach(([a, W, H]) => { lkDraw(a, W, H); if (!a._on) { a._on = 1; lkSeen.observe(a); } }); lkFishes(root); }

// a fish on the page, w wide: <canvas class="lkf">, filled in by lkFishes
const lkFish = (id, w, cls = '', style = '') => `<canvas class="lkf ${cls}" data-sp="${id}" data-w="${Math.round(w)}" style="width:${Math.round(w)}px;${style}" aria-hidden="true"></canvas>`;
function lkFishes(root) {
  root.querySelectorAll('canvas.lkf[data-sp]').forEach(c => { const key = c.dataset.sp + c.dataset.w; if (c._key === key) return; c._key = key; const b = fishBitmap(c.dataset.sp, Math.max(6, Math.min(+c.dataset.w, spriteBox(c.dataset.sp).w))); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); });
}

// The ruler under a slider: months and years, each mark right under the handle at that time.
// at(m): where a month is on the slider, 0 to 1. last: the last month that gets a mark. end: the word at the far end. now: where today is on the slider
function lkTime(host, sl, {at, last, end, now = 0}) {
  const pill = sl.parentElement, wrap = pill.parentElement, W = host.clientWidth, r = pill.getBoundingClientRect(); if (!W || !r.width) return;
  const key = [W, r.width, last, end, now].join(); if (host._key === key) return; host._key = key;
  const a = r.left - wrap.getBoundingClientRect().left + 26 - (host.getBoundingClientRect().left - (host.closest('.hslide') || wrap).getBoundingClientRect().left), w = r.width - 52, X = m => a + w * at(m), wide = W >= 600, near = 7.6;   // near: about how wide a letter is
  const gap = st => { let g = 1e9; for (let m = st; m <= last + .01; m += st) g = Math.min(g, X(m) - X(m - st)); return g; }, say = m => m % 12 && m < 24 ? `${m} ${wide ? m === 1 ? 'month' : 'months' : 'mo'}` : `${m / 12} ${wide ? m === 12 ? 'year' : 'years' : 'yr'}`;
  const big = [1, 2, 3, 6, 12, 24, 36, 60, 120].find(st => gap(st) >= (wide ? 88 : 58)) || 120, small = [1, 2, 3, 6, 12, 24].find(st => big % st === 0 && gap(st) >= 7) || big, x0 = a + w * now, x1 = a + w, from = Math.max(6, x0 - 5 * near / 2), to = Math.min(W - 6, x1 + end.length * near / 2);
  let h = `<i class="mj" style="left:${x0.toFixed(1)}px"></i><i class="mj" style="left:${x1.toFixed(1)}px"></i><em class="e0" style="left:${from.toFixed(1)}px">Today</em><em class="e1" style="right:${(W - to).toFixed(1)}px">${end}</em>`;
  if (x0 > a + 8) h += `<i class="hf" style="left:${a.toFixed(1)}px"></i>`;   // the day you got it
  for (let m = small; m <= last + .01; m += small) {
    const x = X(m), mj = m % big === 0, t = say(m), half = t.length * near / 2; if (x > x1 - 5) break;
    h += `<i class="${mj ? 'mj' : m % 12 === 0 ? 'hf' : ''}" style="left:${x.toFixed(1)}px"></i>`; if (mj && x - half > from + 5 * near + 8 && x + half < to - end.length * near - 8) h += `<em style="left:${x.toFixed(1)}px">${t}</em>`;
  }
  host.innerHTML = `<div class="lkrule" aria-hidden="true">${h}</div>`;
}

// − [slider] +
// the long pill that lies in the sand of a tank
const TM_GO = '<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6"/></svg>'.repeat(3);
const tmSlider = (id, words) => `<div class="tmsl"><b id="${id}_t">${words}${TM_GO}</b><input type="range" id="${id}" aria-label="${words}"></div>`;
// art: what is drawn behind the words, from lkWater or lkRise
const lkBox = (label, val, sub = '', cls = '', go = '', art = '') => { const t = go ? 'button' : 'div'; return `<${t} class="lkbox ${cls}"${go ? ` type="button" onclick="${go}"` : ''}>${art}<small>${label}</small><b>${val}</b>${sub ? `<small class="lks">${sub}</small>` : ''}</${t}>`; };
// The box fills with water: share 0 to 1. A little always shows, and the waves stay inside when it is full.
const lkLevel = share => 100 - 100 * Math.max(.07, Math.min(.95, share || 0));
const lkWater = share => `<svg class="boxart" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><g style="transform:translateY(${lkLevel(share).toFixed(1)}px)"><path d="M0 0q25 -7 50 0t50 0t50 0t50 0V100H0Z"/><path class="w2" d="M0 3q25 7 50 0t50 0t50 0t50 0V100H0Z"/></g></svg>`;
// The same from left to right, for a length. Full grown fills the whole box.
const lkAcross = share => share > .994 ? 106 : 100 * Math.max(.06, Math.min(.96, share || 0));
const lkSide = share => `<svg class="boxart" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g style="transform:translateX(${lkAcross(share).toFixed(1)}px)"><g class="sw"><path d="M0 0q2.6 12.5 0 25t0 25t0 25t0 25H-250V0Z"/><path class="w2" d="M1.5 0q-2.6 12.5 0 25t0 25t0 25t0 25H-250V0Z"/></g></g></svg>`;
// A heap of eggs instead of water. The eggs keep their size, so they stay round in every box.
const EGGS = [[6, 14, 6], [16, 9, 6.5], [27, 12, 6], [37, 7, 6.5], [47, 12, 6], [57, 15, 5.5], [66, 11, 6], [0, 24, 6], [11, 23, 6], [22, 22, 6], [32, 19, 6], [42, 22, 6], [52, 24, 6], [62, 22, 6], [72, 24, 6]];
const lkEggs = share => `<svg class="boxart eggs" aria-hidden="true"><defs><pattern id="eggf" width="72" height="60" patternUnits="userSpaceOnUse">${EGGS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</pattern><pattern id="eggl" width="72" height="60" patternUnits="userSpaceOnUse">${EGGS.map(([x, y, r]) => `<circle class="el" cx="${x}" cy="${y}" r="${r - .6}"/><circle cx="${x - 1.8}" cy="${y - 2}" r="1.3"/>`).join('')}</pattern></defs>
  <svg y="${lkLevel(Math.max(.34, share)).toFixed(1)}%" overflow="visible"><g class="ef"><rect width="100%" height="25" fill="url(#eggf)"/><rect y="24.5" width="100%" height="200"/></g><rect class="eo" width="100%" height="30" fill="url(#eggl)"/></svg></svg>`;
// A round belly that swells with the score, 0 to 5.
const lkBelly = b => `<svg class="boxart" aria-hidden="true"><ellipse cx="50%" cy="104%" rx="${16 + 6 * b}%" ry="${16 + 15 * b}%"/><ellipse class="w2" cx="50%" cy="104%" rx="${20 + 6 * b}%" ry="${24 + 15 * b}%"/></svg>`;
// Fry swimming in the water: the more there are, the higher it stands. They keep to the sides, away from the number.
const FRYAT = [[9, 90, 1], [86, 88, -1], [24, 82, -1], [72, 84, 1], [93, 73, -1], [6, 70, 1], [18, 62, 1], [80, 62, 1], [90, 50, -1], [9, 46, -1]];
const lkFry = share => { const s = Math.max(.34, Math.min(.86, share)); return lkWater(s) + `<svg class="boxart fryart" aria-hidden="true">${FRYAT.filter(p => p[1] > lkLevel(s) + 8).map(([x, y, d]) => `<svg x="${x}%" y="${y}%" overflow="visible"><path transform="scale(${d} 1)" d="M6 0C4 -3 0 -3 -3 -.6L-7 -3V3L-3 .6C0 3 4 3 6 0Z"/></svg>`).join('')}</svg>`; };
// Ruler marks along the bottom, filled from left to right as measuring day comes closer.
const lkMarks = share => lkSide(share) + `<svg class="boxart ruler" aria-hidden="true"><defs><pattern id="rulm" width="40" height="14" patternUnits="userSpaceOnUse"><path d="M4 9V0M12 9V5M20 9V5M28 9V5M36 9V5"/></pattern></defs><svg y="100%" overflow="visible"><rect transform="translate(0 -9)" width="100%" height="10" fill="url(#rulm)"/></svg></svg>`;
// A line that climbs as the fish grows. lens: its length month by month, full: full grown. The less there is to grow, the flatter it gets.
const lkRise = (lens, full) => {
  const lo = lens[0], span = Math.max(lens[lens.length - 1] - lo, full * .35, .01), p = lens.map((c, i) => `${(200 * i / (lens.length - 1)).toFixed(1)} ${(92 - 44 * (c - lo) / span).toFixed(1)}`).join('L');
  return `<svg class="boxart rise" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${p}V100H0Z"/><path class="ln" d="M${p}"/></svg>`;
};
// A bigger tank is needed: red with a warning sign once the tank is too small, a glowing orange in the year before. Later than that it stays plain orange.
const WARN_PIC = '<svg class="warnpic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 22.5 21h-21z"/><path class="m" d="M12 9.6v5.4"/><circle cx="12" cy="18.4" r="1.6"/></svg>';
const needCls = months => months === null ? '' : months <= 0 ? 'alert' : months <= 12 ? 'soon' : '';
const lkCard = (title, sub, go, cls = '') => `<button type="button" class="lkgo ${cls}" onclick="${go}">${cls === 'alert' ? WARN_PIC : ''}<span><b>${title}</b><small>${sub}</small></span><i aria-hidden="true">${icon('go')}</i></button>`;
const lkLid = (chips, mid = '', right = '') => `<div class="lklidrow bleed"><div class="lkchips">${chips}</div>${mid}<div class="lkright">${right}</div></div><i class="lklight bleed" aria-hidden="true"></i>`;
const lkLamp = () => `<div class="lklamp bleed" aria-hidden="true"><i class="cone"></i><i class="bar"></i><i class="glow"></i></div>`;

// ---------- settings: light or dark, the units and the language ----------
// Flags are emoji. Windows has no flag emoji (it shows two letters), so there they are small drawings.
const FLAG_ART = (() => {
  const star = (x, y, r) => `<path d="M${Array.from({length: 10}, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; return `${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`; }).join('L')}Z" fill="#ffde00"/>`, all = c => `<path fill="${c}" d="M0 0h30v20H0z"/>`;
  return {
    US: all('#fff') + `<path stroke="#b22234" stroke-width="1.540" d="${[0, 1, 2, 3, 4, 5, 6].map(i => `M0 ${(.77 + i * 3.077).toFixed(2)}h30`).join('')}"/><path fill="#3c3b6e" d="M0 0h13v10.770H0z"/><g fill="#fff">${[2.2, 5.4, 8.600].map(y => [2.2, 5.100, 8, 10.900].map(x => `<circle cx="${x}" cy="${y}" r=".8"/>`).join('')).join('')}</g>`,
    ID: all('#fff') + '<path fill="#ce1126" d="M0 0h30v10H0z"/>',
    TH: all('#a51931') + '<path fill="#f4f5f8" d="M0 3.330h30v13.340H0z"/><path fill="#2d2a4a" d="M0 6.670h30v6.660H0z"/>',
    CN: all('#ee1c25') + star(5, 5.200, 3.200) + star(10.200, 2, 1.200) + star(12.300, 4.200, 1.200) + star(12.300, 7.200, 1.200) + star(10.200, 9.300, 1.200),
    HK: all('#de2910') + [0, 72, 144, 216, 288].map(a => `<ellipse cx="15" cy="6.300" rx="1.900" ry="3.300" fill="#fff" transform="rotate(${a} 15 10)"/>`).join(''),
    JP: all('#fff') + '<circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    PH: '<path fill="#0038a8" d="M0 0h30v10H0z"/><path fill="#ce1126" d="M0 10h30v10H0z"/><path fill="#fff" d="M0 0l17.300 10L0 20z"/><g fill="#fcd116"><circle cx="5.800" cy="10" r="2"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M5.300 7.600l.5-1.700.5 1.700z" transform="rotate(${a} 5.800 10)"/>`).join('') + [[1.6, 2.9], [1.6, 17.1], [14.4, 10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('') + '</g>'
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
const LANGS = [['US', 'ENG', 'English'], ['ID', 'IDN', 'Indonesian'], ['TH', 'THA', 'Thai'], ['CN', 'CHN', 'Mandarin'], ['HK', 'HKG', 'Cantonese'], ['JP', 'JPN', 'Japanese'], ['PH', 'PHL', 'Filipino']];   // only English is ready; the rest are shown greyed out
function setOpen(from) {
  if ($('setPop')) return;
  const box = document.createElement('div'), dark = () => document.documentElement.dataset.theme !== 'light'; box.className = 'shareov'; box.id = 'setPop';
  box.innerHTML = `<div class="sharedlg setdlg" role="dialog" aria-modal="true" aria-labelledby="setH" tabindex="-1"><div class="pickhead"><h2 id="setH">Settings</h2><button type="button" class="btn" id="setX">Done</button></div>
    <div class="setrow"><span>Light or dark</span><div class="seg" id="setTheme"><button type="button" data-m="dark">Dark</button><button type="button" data-m="light">Light</button></div></div>
    <div class="setrow"><span>Length and volume</span><div id="setUnits"></div></div>
    <div class="setrow"><span>Language</span><button type="button" class="btn small langbtn" id="setLang" aria-expanded="false" aria-controls="langList" aria-label="Language: ${LANGS[0][2]}">${flag(LANGS[0][0])}${LANGS[0][1]}${icon('down')}</button>
      <div class="langs" id="langList" hidden>${LANGS.map(([cc, code, name], i) => `<button type="button" class="${i ? '' : 'on'}" ${i ? 'disabled' : 'aria-pressed="true"'} aria-label="${name}${i ? ', coming soon' : ''}" title="${name}">${flag(cc)}${code}</button>`).join('')}<small>More languages are coming soon</small></div></div>
    <div class="setrow data"><span>Your data<small>Saved only in this browser</small></span><div class="row">${dataButtons()}</div></div>
    <div class="setrow"><span>New here?<small>See what each page is for</small></span><button type="button" class="btn small" id="setTour">Show the tour</button></div>
    <div class="setrow"><span>Breeding fish?<small>Follow a mom and her babies</small></span><button type="button" class="btn small" id="setBTour">Breeding tour</button></div>
    <div class="setrow"><span>Setup guide<small>Add a tank, fish or breeding group</small></span><button type="button" class="btn small" id="setSetup">Open it</button></div></div>`;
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
  $('setBTour').addEventListener('click', () => { from = null; close(); tourOpen(-1, TOUR_BREED); });
  $('setSetup').addEventListener('click', () => { from = null; close(); setupOpen(true); });
  $('setTheme').addEventListener('click', e => { const m = e.target.dataset.m; if (m && (m === 'dark') !== dark()) { toggleTheme(); mark(); } });
  document.addEventListener('keydown', key); popOpened(shut); box.firstChild.focus({preventScroll: true});
}

// ---------- going from one kind of tank to another: a fifth of a second of zoom, and the lamp turns into the lid or back ----------
const TANK_KIND = {day: 'look', buy: 'lamp', tanks: 'look', fish: 'look', breed: 'look'};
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
  const n = ++leaveNo, closer = a === 'lamp', tank = [...$(curTab + 'View').querySelectorAll('.ltank, .lk, .dytank.on')].find(e => { const r = e.getBoundingClientRect(); return r.right > 1 && r.left < innerWidth - 1 && r.bottom > 0; });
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

// ----- Computers: the tank on the left, and beside it a panel with what you can do -----
// Only from 1100 px wide. Below that everything stays in one column. The width of the panel is also in look.css (--sw).
const sideMQ = window.matchMedia('(min-width: 1100px) and (min-height: 521px)');
const navMQ = window.matchMedia('(min-width: 1600px) and (min-height: 521px)'), navW = () => !sideMQ.matches ? 0 : navMQ.matches ? 248 : 84;   // the menu on the left (--mw in look.css): with names, or a slim strip
const sideW = () => sideMQ.matches ? Math.max(372, Math.min(470, (innerWidth - navW()) * .285)) : 0, stageW = () => Math.round(document.documentElement.clientWidth - navW() - sideW());   // stageW: the room a tank gets
function sideOpen(v, left, right) {   // puts what is already on the page into the two columns
  const g = document.createElement('div'); g.className = 'sp bleed'; g.innerHTML = '<div class="spl"></div><div class="spr"></div>'; v.append(g);
  g.children[0].append(...left); g.children[1].append(...right); sideStick(g); return g;
}
function sideUnder(g, list, wide = []) {   // what comes under the tank: the wide things first, then the rest in two columns, each under the one that is shorter
  g.children[0].append(...wide.map(e => { e.classList.add('spw'); return e; })); if (!list.length) return;
  const b = document.createElement('div'); b.className = 'spb' + (list.length < 2 ? ' one' : ''); b.innerHTML = '<div></div><div></div>'; g.children[0].append(b);
  const [x, y] = b.children; list.forEach(e => (y.offsetHeight < x.offsetHeight ? y : x).append(e));
}
// While you scroll, the shorter column waits for the longer one instead of leaving a gap.
const sideTop = c => { c.style.top = Math.min(0, innerHeight - c.offsetHeight) + 'px'; }, sideSee = new ResizeObserver(l => l.forEach(e => sideTop(e.target)));
function sideStick(g) { sideSee.disconnect(); [...g.children].forEach(c => { sideTop(c); sideSee.observe(c); }); }
window.addEventListener('resize', () => document.querySelectorAll('.sp > *').forEach(sideTop));
sideMQ.addEventListener('change', () => { navSoon(); if (!infoOpen) drawTab(); });
function sideNames(v) {   // every name beside its picture. No room next to the tabs in the middle: the tabs move over to the panel. Still too many: pictures only
  const row = v.querySelector('.lklidrow .chips'); v.classList.remove('lidr'); if (!row || !sideMQ.matches) return; const full = () => row.scrollWidth > row.clientWidth + 1;
  row.classList.add('names'); if (full()) v.classList.add('lidr'); if (full()) { row.classList.remove('names'); v.classList.remove('lidr'); }
}

// ----- Computers: the menu on the left -----
// The pages, and under them your tanks with the fish that live in them. On a big screen it is always open. On a laptop it is a slim strip that gets wider,
// over the page, when you point at it; everything in it stays at the same height, so nothing moves away from the mouse.
let navUp = false, navHTML = '', navLit = null, navRaf = 0, navTimer = 0, navDel = false; const navPick = new Set(), navFolds = {};   // navPick: the fish ticked to be deleted. navFolds: the tanks you folded or unfolded yourself
const navList = () => {   // your tanks in the order My tanks has them; the fish without a tank in the order you gave them
  const at = id => { const i = homeList.findIndex(x => x.T.id === id); return i < 0 ? 999 : i; }, list = TDB.byHand ? homeTanks() : homeTanks().sort((a, b) => at(a.T.id) - at(b.T.id)), own = ownFish(), nth = x => own.findIndex(f => 'f:' + f.id === x.T.id);
  return [...list.filter(x => !x.T.loose), ...list.filter(x => x.T.loose).sort((a, b) => nth(a) - nth(b))];
};
const navSoon = () => { if (!navRaf) navRaf = requestAnimationFrame(() => { navRaf = 0; navDraw(); }); };
const navBar = () => document.querySelector('.menubar');
function navWide(on) {
  clearTimeout(navTimer); if (navEdit && navEdit.nav || navDel) on = true; navUp = on && sideMQ.matches && !navMQ.matches && !tour; navBar().classList.toggle('open', navUp); navBar().classList.toggle('wide', navUp || navMQ.matches && sideMQ.matches);
  $('navMore').setAttribute('aria-expanded', navUp);
}
function navDraw() {
  if (navDrag || navEdit) return;   // it is drawn again after the drop, or once the box is closed
  const box = $('navTanks'); if (navUp && (navMQ.matches || !sideMQ.matches)) navUp = false; navWide(navUp);
  if (!sideMQ.matches) { if (navDel) { navDel = false; navDelMode(false); return; } if (navHTML) box.innerHTML = navHTML = ''; return; }
  const list = navList(), tanks = list.filter(x => !x.T.loose), loose = list.filter(x => x.T.loose);
  const page = infoOpen ? '' : curTab, mine = page === 'fish' && !adding ? DB.sel : null, link = mine && fishLink(DB.fish.find(f => f.id === mine) || {}), both = page === 'day' || page === 'tanks' && !addingTank, here = both ? homeSel : link ? link.T.id : null;
  const many = list.reduce((n, x) => n + x.M.gs.length, list.length) > 10;   // then only the tank you are in shows its fish
  const row = (g, T) => {
    const f = fishOf(g, T), name = esc(g.name), on = f && f.id === mine;
    return `<button type="button" class="nvs${on ? ' on' : ''}"${on ? ' aria-current="true"' : ''} ${navDel && g.linked && !isSample(f) ? ` aria-pressed="${navPick.has(f.id)}"` : ''} aria-label="${name}${g.n > 1 ? `, ${g.n}` : ''}" title="${name}${g.linked && !isSample(f) ? '&#10;Drag to move it, double-click to rename it' : ''}"${g.linked && !isSample(f) ? ` data-f="${f.id}"` : ''} data-k="${f ? f.id : T.id + g.e.id}" onclick="${f ? `navFish('${f.id}')` : `navTank('${T.id}')`}">${smallFish(iconOf(g.sp, g.at(0), g.sex), 38)}<span>${name}</span>${g.n > 1 ? `<small>&times;${g.n}</small>` : ''}${isSample(T) ? SAMPLE_TAG : ''}${navDel && g.linked && !isSample(f) ? `<i class="nvck${navPick.has(f.id) ? ' on' : ''}" aria-hidden="true"></i>` : ''}</button>`; };
  const group = (id, name, xs, go) => {
    const todo = xs.reduce((n, x) => n + toDoN(x), 0), on = xs.some(x => x.T.id === here), fish = xs.flatMap(x => x.M.gs.map(g => row(g, x.T))), up = !fish.length || navDel || (id in navFolds ? navFolds[id] : !many || on || xs.some(x => x.M.gs.some(g => g.linked && g.linked.id === mine)));
    const own = id !== 'loose' && !isSample(xs[0].T); return `<div class="nvg${own ? ' own' : ''}${own && tanks.length > 1 ? ' mv' : ''}${on && both ? ' on' : ''}" data-g="${id}"><div class="nvh">${fish.length ? `<button type="button" class="nvf" data-k="f${id}" aria-expanded="${up}" aria-label="${up ? 'Hide' : 'Show'} the fish in ${name}" onclick="navFold('${id}', ${!up})">${icon('down')}</button>` : ''}<button type="button" class="nvt" data-k="t${id}"${on && both ? ' aria-current="true"' : ''} title="${name}${own ? `&#10;${tanks.length > 1 ? 'Drag to change the order, double' : 'Double'}-click the name or the size to change it` : ''}" onclick="${go}"><b>${name}</b><em>${xs.length === 1 && !xs[0].T.loose ? volTxt(xs[0].M.tank.gal) : ''}</em>${todo ? `<i class="vh">, ${toDoSay(todo)}</i>` : ''}</button></div>${up ? fish.join('') : ''}${toDoDot(todo, `navJobs('${(xs.find(x => toDoN(x)) || xs[0]).T.id}')`)}</div>`; };
  const html = `${navDel ? '<p class="nvask">Tick the fish you want to delete, or click a tank to delete the tank.</p>' : '<h2 class="nvhead">Your tanks</h2>'}${tanks.map(x => group(x.T.id, esc(x.T.name.replace(' (sample data)', '')), [x], `navTank('${x.T.id}')`)).join('')}${loose.length ? group('loose', 'No tank yet', loose, `navTank('${loose[0].T.id}')`) : ''}
    <button type="button" class="nva" id="navAddFish" onclick="navAdd('add')" aria-label="Add a fish"><i aria-hidden="true">+ Fish</i><span aria-hidden="true">+ Add a fish</span></button><button type="button" class="nva" id="navAddTank" onclick="navAdd('tank')" aria-label="Add a tank"><i aria-hidden="true">+ Tank</i><span aria-hidden="true">+ Add a tank</span></button>`;
  if (html === navHTML) return;
  const me = box.contains(document.activeElement) ? document.activeElement : null, k = me && (me.dataset.k || me.id); navHTML = html; box.innerHTML = html; paintChipFish(box);
  const lit = box.querySelector('.nvs.on, .nvg.on'), who = lit && page + (mine || here); if (lit && who !== navLit) { const a = lit.getBoundingClientRect(), b = box.getBoundingClientRect(), d = a.top < b.top + 9 ? a.top - b.top - 40 : a.bottom > b.bottom - 14 ? Math.min(a.top - b.top - 9, a.bottom - b.bottom + 20) : 0; box.scrollTop += d; } navLit = who;   // bring the one you picked into view
  if (k) { const e = $(k) || [...box.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); if (e) e.focus({preventScroll: true}); }   // these are rebuilt, so keep keyboard focus in place
  if (tour && !tour.away && !tour.pend && tour.n >= 0) tourFit(true);   // a tank that folded open moves what the tour points at
}
// ----- Delete: click it, then tick the fish or click a tank. Or drag one onto it -----
function navDelMode(on = !navDel) {
  if (on && !ownFish().length && !ownTanks().length) { toast('These are samples. Add your own first, then you can delete here.'); return; }
  navDel = on; navPick.clear(); navDelBtn(); document.documentElement.classList.toggle('navdel', on);
  navHTML = ''; navDraw(); if (on) $('navTanks').scrollTop = 0; else if (!navBar().matches(':hover')) navWide(false);
}
function navDelBtn() { const b = $('delBtn'), n = navPick.size ? fishSum(ownFish().filter(f => navPick.has(f.id))) : 0; document.documentElement.classList.toggle('navpick', n > 0); b.innerHTML = n ? `Delete ${n} fish` : navDel ? 'Cancel' : `${icon('trash')}<span>Delete</span>`; b.setAttribute('aria-pressed', navDel); b.title = navDel ? '' : 'Click, then pick fish or a tank. Or drag one here'; }
function navDelGo() { const ids = [...navPick]; if (!navDel || !ids.length) { navDelMode(); return; } navDelMode(false); delMany(ids, $('delBtn')); }
document.addEventListener('click', e => {
  if (!navDel || $('plusov')) return; const list = e.target.closest('#navTanks'), row = list && e.target.closest('.nvs[data-f]'), name = list && e.target.closest('.nvt'), g = name && name.closest('.nvg').dataset.g; if (e.target.closest('#delBtn, #delCan, .nvf')) return;
  if (!list) { navDelMode(false); return; } e.stopPropagation(); e.preventDefault();
  if (row) { const id = row.dataset.f; if (!navPick.delete(id)) navPick.add(id); navDelBtn(); navHTML = ''; navDraw(); } else if (g && g !== 'loose') { navDelMode(false); delTank(g, $('delBtn')); }
}, true);
addEventListener('keydown', e => { if (navDel && e.key === 'Escape' && !$('plusov')) { e.preventDefault(); navDelMode(false); $('delBtn').focus({preventScroll: true}); } });
// ----- Pointing at an orange circle says what the number is -----
const cntTip = document.createElement('div'); cntTip.className = 'cnttip'; cntTip.hidden = true; cntTip.setAttribute('aria-hidden', 'true'); document.body.appendChild(cntTip);
addEventListener('pointerover', e => {
  const t = e.pointerType === 'mouse' && !e.buttons && e.target.closest && e.target.closest('.cnt'); cntTip.hidden = !t; if (!t) return;
  cntTip.textContent = t.dataset.tip; const b = t.getBoundingClientRect(), w = cntTip.offsetWidth, h = cntTip.offsetHeight, right = b.right + 8 + w < innerWidth;
  cntTip.style.left = `${right ? b.right + 8 : b.left - 8 - w}px`; cntTip.style.top = `${Math.max(4, b.top + b.height / 2 - h / 2)}px`;
});
for (const n of ['pointerdown', 'scroll', 'blur']) addEventListener(n, () => { cntTip.hidden = true; }, true);
document.documentElement.addEventListener('pointerleave', () => { cntTip.hidden = true; });
// ----- Dragging a fish with the mouse: to another tank, out of its tank, or up and down its own list -----
let navDrag = null;   // {fid or tid, to, before} while a fish or a tank is being carried
function navPut(fid, to, before) {   // to: a tank's id, or 'loose'. before: the fish it lands above; nothing means last
  const f = DB.fish.find(x => x.id === fid), link = f && fishLink(f), T = TDB.tanks.find(t => t.id === to); if (!f || !T && to !== 'loose') return false;
  const e = link ? link.e : {id: uid(), fishId: fid}, spot = DB.fish.indexOf(f); takeOut(fid);
  let ids = T ? T.fish.map(x => x.fishId) : ownFish().filter(x => x !== f && !fishLink(x)).map(x => x.id), i = before ? ids.indexOf(before) : -1; if (i < 0) i = ids.length;
  if (T) T.fish.splice(i, 0, e); ids.splice(i, 0, fid);
  // My fish goes through them in the same order: next to its new neighbour, and this group sorted like its list
  const all = DB.fish.filter(x => x !== f), at = id => all.findIndex(x => x.id === id); all.splice(i + 1 < ids.length ? at(ids[i + 1]) : i ? at(ids[i - 1]) + 1 : spot, 0, f);
  const mine = ids.map(id => all.find(x => x.id === id)); let k = 0; DB.fish = all.map(x => mine.includes(x) ? mine[k++] : x);
  return true;
}
function navMoved(fid) {   // save, and show it on the page that is open
  syncTanks(); tkMem.fk = null; save(); saveT();
  if (!infoOpen && !formOpen(curTab)) { if (curTab === 'day' || curTab === 'fish' || curTab === 'tanks' || curTab === 'breed' && mumOf(fid)) drawTab(); }
  navHTML = ''; navDraw(); const row = [...document.querySelectorAll('#navTanks .nvs')].find(b => b.dataset.f === fid); if (row) row.classList.add('just');
}
function navDrop(fid, to, before) {
  const f = DB.fish.find(x => x.id === fid), link = f && fishLink(f), from = link ? link.T.id : 'loose'; if (!f) return;
  const mates = (link ? link.T.fish.map(e => e.fishId) : ownFish().filter(x => !fishLink(x)).map(x => x.id)), next = mates[mates.indexOf(fid) + 1] || null; if (from === to && next === before) return;
  const was = {order: DB.fish.map(x => x.id), tank: f.tank, custom: f.custom && {...f.custom}, home: homeSel, sel: TDB.sel};
  if (!navPut(fid, to, before)) return;
  if (from !== to && to !== 'loose' && (curTab !== 'tanks' && curTab !== 'day' || homeSel === 'f:' + fid)) homeSel = TDB.sel = to;   // like the Move button: on Home and My tanks you stay on the tank you were looking at
  navMoved(fid); if (from === to) return;
  const T = TDB.tanks.find(t => t.id === to), now = homeSel;
  toast(T ? `${f.name} ${link ? 'moved to' : 'is now in'} ${T.name}` : `${f.name} is not in a tank now`, 'Undo', () => {
    if (!navPut(fid, from, next)) { toast('That tank or fish is gone'); return; }
    const at = x => { const i = was.order.indexOf(x.id); return i < 0 ? 1e9 : i; }; DB.fish.sort((a, b) => at(a) - at(b));
    if (from === 'loose') { f.tank = was.tank; if (was.custom) f.custom = was.custom; else delete f.custom; }
    if (homeSel === now) { homeSel = was.home; TDB.sel = was.sel; }
    navMoved(fid); toast(`${f.name} is back where it was`);
  });
}
// A tank goes up or down the list, with its fish. From then on My tanks keeps your order.
function navTankDrop(tid, before) {
  const ids = [...document.querySelectorAll('#navTanks .nvg.mv')].map(g => g.dataset.g), i = ids.indexOf(tid), T = TDB.tanks.find(t => t.id === tid); if (i < 0 || !T || (ids[i + 1] || null) === (before || null)) return;
  const was = {tanks: TDB.tanks.map(t => t.id), hand: TDB.byHand, home: homeList.map(x => x.T.id)}, put = list => (a, b) => { const p = x => { const k = list.indexOf(x); return k < 0 ? 1e6 : k; }; return p(a) - p(b); };
  ids.splice(i, 1); ids.splice(before ? ids.indexOf(before) : ids.length, 0, tid);
  TDB.tanks.sort((a, b) => put(ids)(a.id, b.id)); TDB.byHand = true; editDone(); const g = [...document.querySelectorAll('#navTanks .nvg')].find(x => x.dataset.g === tid); if (g) g.classList.add('just');
  toast(`${T.name} moved`, 'Undo', () => { TDB.tanks.sort((a, b) => put(was.tanks)(a.id, b.id)); if (was.hand) TDB.byHand = true; else delete TDB.byHand; homeList.sort((a, b) => put(was.home)(a.T.id, b.T.id)); editDone(); toast(`${T.name} is back where it was`); });
}
// ----- Double-click a name or a tank size to change it on the spot, in this menu or in the corner of the big tank on My tanks -----
let navEdit = null, navHit = null;   // navEdit: the box that is open. navHit: what the first of the two clicks was on, because that click may have moved the list
function editDone() {   // save, and show it on the page that is open
  syncTanks(); tkMem.fk = null; save(); saveT(); if (!infoOpen && !formOpen(curTab)) drawTab(); navHTML = ''; navDraw();
}
function editTankSize(id, v) {
  const f = id.startsWith('f:') && DB.fish.find(x => x.id === id.slice(2)), o = f || TDB.tanks.find(t => t.id === id), gal = toGal(parseFloat(v)); if (!o || volTxt(gal) === volTxt(tankFor(o).gal)) return;
  if (!(gal >= 1 && gal <= 20000)) { toast(`Type a size from ${volTxt(1)} to ${volTxt(20000)}`); return; }
  const was = {tank: o.tank, custom: o.custom}, t = LADDER.find(x => volTxt(x.gal) === volTxt(gal)); if (t) o.tank = t.label; else { o.tank = CUSTOM; o.custom = shapeFromVol(gal); }   // a standard tank, or a normal shape for that volume
  editDone(); toast(`${o.name}${f ? "'s tank" : ''} is now ${volTxt(tankFor(o).gal)}`, 'Undo', () => { o.tank = was.tank; if (was.custom) o.custom = was.custom; else delete o.custom; editDone(); });
}
function editName(o, v) { v = v.trim(); if (!v || v === o.name) return; o.name = v; editDone(); }
function editOpen({fid, tid, size}, el, host) {   // el: the words the box goes over; host: what it scrolls along with
  const f = fid && DB.fish.find(x => x.id === fid), T = tid && (TDB.tanks.find(t => t.id === tid) || (homeList.find(x => x.T.id === tid) || {}).T), o = f || T; if (!o || !el || navEdit || isSample(o) || !size && T && T.loose) return;
  const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), s = getComputedStyle(el), i = document.createElement('input'), w = size ? 96 : !host.id ? Math.max(200, a.width + 40) : Math.max(a.width + 12, fid ? b.right - a.left - 21 : 0);
  i.className = 'namein'; i.type = size ? 'number' : 'text'; if (size) { i.min = 1; i.step = 'any'; } else i.maxLength = 60; i.value = size ? fromGal(tankFor(o).gal) : o.name; i.setAttribute('aria-label', size ? `Size of ${o.name} (${vunit})` : `Name of ${o.name}`);
  i.style.cssText = `left:${(size && host.id ? a.right - 88 : a.left - 8) - b.left + host.scrollLeft}px;top:${a.top + a.height / 2 - 16 - b.top + host.scrollTop}px;width:${w}px;font-size:${s.fontSize}`;
  let done = false; const end = ok => { if (done) return; done = true; const v = i.value; navEdit = null; i.remove(); if (ok) size ? editTankSize(tid, v) : editName(o, v); navSoon(); if (!navBar().matches(':hover')) navWide(false); };
  navEdit = {nav: !!host.id}; host.append(i); i.focus({preventScroll: true}); i.select();
  i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') end(true); else if (e.key === 'Escape') { e.preventDefault(); end(false); } }); i.addEventListener('blur', () => end(true)); ['pointerdown', 'click', 'dblclick'].forEach(t => i.addEventListener(t, e => e.stopPropagation()));
}
function navEditAt(hit) {
  navDraw(); const box = $('navTanks'), row = [...box.querySelectorAll(hit.fid ? '.nvs' : '.nvg')].find(x => (hit.fid ? x.dataset.f : x.dataset.g) === (hit.fid || hit.tid)); if (row) editOpen(hit, row.querySelector(hit.fid ? 'span' : hit.size ? '.nvt em' : '.nvt b'), box);
}
const navWhat = (t, x) => { const f = t.closest('.nvs[data-f]'), g = t.closest('.nvg'), h = t.closest('.nvt'); return f ? {fid: f.dataset.f} : h && g.dataset.g !== 'loose' ? {tid: g.dataset.g, size: x > h.querySelector('b').getBoundingClientRect().right} : null; };
$('navTanks').addEventListener('click', e => {
  if (e.pointerType && e.pointerType !== 'mouse' || tour || !e.detail) return;
  if (e.detail === 1) { navHit = navWhat(e.target, e.clientX); return; }
  e.stopPropagation(); e.preventDefault(); if (e.detail === 2 && navHit) navEditAt(navHit);
}, true);
window.addEventListener('click', e => {   // while the lamps swap on Home, the browser gives the second click to the whole page
  const b = $('navTanks').getBoundingClientRect(); if (e.detail === 2 && navHit && e.target === document.documentElement && e.pointerType === 'mouse' && !tour && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom) navEditAt(navHit);
}, true);
$('navTanks').addEventListener('keydown', e => { const hit = e.key === 'F2' && navWhat(e.target, 0); if (hit) { e.preventDefault(); navEditAt(hit); } });
$('tanksView').addEventListener('dblclick', e => {   // the name and the size in the corner of the big tank
  const el = e.target.closest('.hwhen b, .hwhen small'), i = el && [...$('homeTanks').children].indexOf(el.closest('.hslide')); if (el && !tour && homeList[i]) editOpen({tid: homeList[i].T.id, size: el.tagName === 'SMALL'}, el, el.parentElement);
});
$('dayView').addEventListener('dblclick', e => {   // and on the tank with its lamp on, on Home
  const el = e.target.closest('.dytank.on .dylab :is(b, small)'); if (el && !tour) editOpen({tid: homeSel, size: el.tagName === 'SMALL'}, el, el.parentElement);
});
$('navTanks').addEventListener('pointerdown', e => {   // only on the fish's own row, or on the name of a tank
  const row = e.target.closest('.nvs[data-f], .nvg.own .nvt'); if (!row || navDel || e.button || e.pointerType === 'touch' || tour || navDrag || navEdit) return;
  const box = $('navTanks'), bar = navBar(), fid = row.dataset.f, tid = fid ? null : row.closest('.nvg').dataset.g, x0 = e.clientX, y0 = e.clientY, stop = new AbortController(), on = (t, fn) => window.addEventListener(t, fn, {capture: true, signal: stop.signal});
  let x = x0, y = y0, ghost = null, raf = 0;
  const line = document.createElement('i'); line.className = 'nvline';
  const begin = () => {
    if (!row.isConnected) { stop.abort(); return; }
    navDrag = {fid, tid, to: null, before: null}; if (!navMQ.matches) navWide(true); try { row.setPointerCapture(e.pointerId); } catch (x) {}
    if (fid && !box.querySelector('[data-g="loose"]')) $('navAddFish').insertAdjacentHTML('beforebegin', '<div class="nvg" data-g="loose"><div class="nvh"><button type="button" class="nvt" tabindex="-1"><b>No tank yet</b><em></em></button></div></div>');   // somewhere to take it out to
    ghost = document.createElement('div'); ghost.className = 'nvghost'; const pic = row.querySelector('canvas'), c = document.createElement(fid ? 'canvas' : 'i'); if (fid) { c.width = pic.width; c.height = pic.height; c.getContext('2d').drawImage(pic, 0, 0); } else c.innerHTML = pixIcon(TAB_ICONS.tanks);
    ghost.append(c, Object.assign(document.createElement('b'), {textContent: row.querySelector(fid ? 'span' : 'b').textContent})); const n = row.querySelector('small'); if (n) ghost.append(n.cloneNode(true)); document.body.append(ghost);
    (fid ? row : row.closest('.nvg')).classList.add('lifted'); document.documentElement.classList.add('nvdrag'); tick();
  };
  const aim = () => {
    const B = bar.getBoundingClientRect(), V = box.getBoundingClientRect(), D = $('delBtn').getBoundingClientRect(), del = x >= D.left - 9 && x <= D.right + 9 && y >= D.top - 5 && y <= D.bottom + 5;
    navDrag.del = del; $('delBtn').classList.toggle('over', del); ghost.classList.toggle('del', del); if (del) { navDrag.to = null; line.remove(); box.querySelectorAll('.nvg').forEach(g => g.classList.remove('drop')); return; }
    if (tid) {   // between two tanks
      const all = [...box.querySelectorAll('.nvg.mv')], at = g => g.getBoundingClientRect(), inn = x >= B.left && x <= B.right && y >= V.top && y <= V.bottom, before = all.find(g => g.dataset.g !== tid && y < at(g).top + at(g).height / 2); if (!all.length) return;   // the only tank: it can go to Delete, and nowhere else
      navDrag.to = inn ? 'tanks' : null; navDrag.before = before ? before.dataset.g : null; if (!inn) { line.remove(); return; } if (line.parentNode !== box) box.append(line); line.style.top = `${(before ? at(before).top - 3 : at(all[all.length - 1]).bottom + 3) - V.top + box.scrollTop - 1.5}px`; return;
    }
    const hit = x >= B.left && x <= B.right && y >= V.top && y <= V.bottom ? [...box.querySelectorAll('.nvg')].find(g => { const r = g.getBoundingClientRect(); return y >= r.top - 3 && y <= r.bottom + 3; }) : null;
    box.querySelectorAll('.nvg').forEach(g => g.classList.toggle('drop', g === hit)); let before = null, lineAt = null;
    if (hit) {
      const rows = [...hit.querySelectorAll('.nvs')], h = hit.getBoundingClientRect(), mid = r => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; };
      before = rows.find(r => r !== row && y < mid(r)) || null;
      if (rows.length) lineAt = (before ? before.getBoundingClientRect().top - 1.5 : rows[rows.length - 1].getBoundingClientRect().bottom + 1) - h.top;
    }
    if (lineAt === null) line.remove(); else { if (line.parentNode !== hit) hit.prepend(line); line.style.top = `${lineAt - 1.5}px`; }
    navDrag.to = hit ? hit.dataset.g : null; navDrag.before = before && before.dataset.f;
  };
  const tick = () => {   // near the top or bottom of a long list it scrolls along
    const V = box.getBoundingClientRect(), up = V.top + 34 - y, down = y - V.bottom + 34; if (up > 0 && y > V.top - 40) box.scrollTop -= Math.min(9, up / 4); else if (down > 0 && y < V.bottom + 40) box.scrollTop += Math.min(9, down / 4);
    ghost.style.transform = `translate(${x + 10}px, ${y - 19}px)`; aim(); raf = requestAnimationFrame(tick);
  };
  const end = drop => {
    if (!ghost) { stop.abort(); return; }
    cancelAnimationFrame(raf); if (drop) aim(); const {to, before, del} = navDrag; navDrag = null; $('delBtn').classList.remove('over'); ghost.remove(); ghost = null; line.remove(); document.documentElement.classList.remove('nvdrag'); navHTML = '';
    if (drop && del) tid ? delTank(tid, $('delBtn')) : delFish(false, fid, $('delBtn')); else if (drop && to) tid ? navTankDrop(tid, before) : navDrop(fid, to, before); navDraw();
  };
  let carried = false;
  on('pointermove', ev => { x = ev.clientX; y = ev.clientY; if (!carried && Math.hypot(x - x0, y - y0) > 5) { carried = true; begin(); } });
  on('pointerup', ev => {
    x = ev.clientX; y = ev.clientY; end(true); stop.abort(); if (!carried) return;
    const no = c => { c.stopPropagation(); c.preventDefault(); }; window.addEventListener('click', no, true); setTimeout(() => window.removeEventListener('click', no, true), 0);   // letting go is not a click
  });
  on('pointercancel', () => { end(false); stop.abort(); });
  on('blur', ev => { if (ev.target === window) { end(false); stop.abort(); } });
  on('keydown', ev => { if (ghost && ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); end(false); } });
});
function navFold(id, up) { navFolds[id] = up; navDraw(); }
function navAdd(job) { navWide(false); plusAsk(job); }
function navFish(id) { if (curTab === 'fish' && !infoOpen && !adding) selectFish(id); else tankLeave('fish', () => openFish(id)); }
function navJobs(id) { if (curTab === 'day' && !infoOpen) { navTank(id); toTop(); } else tankLeave('day', () => { homeSel = id; showTab('day'); window.scrollTo(0, 0); }); }   // the orange circle: what there is to do is on Home
function navTank(id) {
  if (curTab === 'day' && !infoOpen) { dayLight(id); return; }   // there it turns on the lamp
  const i = curTab === 'tanks' && !infoOpen && !addingTank ? homeList.findIndex(x => x.T.id === id) : -1; if (i >= 0) { homeGo(i); return; }
  tankLeave('tanks', () => { homeSel = id; if (!id.startsWith('f:')) TDB.sel = id; addingTank = false; foldOpen = null; tmReset(); saveT(); showTab('tanks'); window.scrollTo(0, 0); });
}
navDelBtn();
{
  const bar = navBar(), later = (on, ms) => { clearTimeout(navTimer); navTimer = setTimeout(() => navWide(on), ms); };
  bar.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !navUp) later(true, 160); });
  bar.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(false, 220); });
  bar.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) navWide(true); });
  bar.addEventListener('focusout', e => { if (!bar.contains(e.relatedTarget) && !bar.matches(':hover')) later(false, 60); });
  bar.addEventListener('keydown', e => { if (e.key === 'Escape' && navUp) navWide(false); });
  document.addEventListener('pointerdown', e => { if (navUp && !bar.contains(e.target)) navWide(false); });
  bar.addEventListener('click', e => { if (e.pointerType !== 'mouse' && navUp && e.target.closest('[data-t], .nvs, .nvt')) navWide(false); });
  navMQ.addEventListener('change', () => { navSoon(); if (sideMQ.matches && !infoOpen) drawTab(); });
}

// ----- Cracked glass: the fish is longer than the tank it is in -----
// One crack, drawn once around 0,0 with a reach of 1. It is shown as far as it has come, so it grows with the fish.
let crackArt = null;
function crackShape() {
  if (crackArt) return crackArt;
  let seed = 31; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, lines = [];
  const jag = (x, y, base, len, w, deep) => {
    const pts = [[x, y]], step = len / 9; let d = 0, bend = 0;
    while (d < len) { const l = step * (.55 + rnd() * .9); d += l; bend += (rnd() - .5) * .1; const a = base + bend + (rnd() - .5) * .55; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]);
      if (deep && d > len * .25 && d < len * .8 && rnd() < .16) jag(x, y, a + (rnd() < .5 ? -1 : 1) * (.45 + rnd() * .4), (len - d) * (.4 + rnd() * .3), w * .6, 0); }
    lines.push({pts, w});
  };
  [[-2.35, 1], [-1.3, .7], [-.25, .6], [.95, .7], [2.45, .95]].forEach(([dir, len]) => jag(0, 0, dir, len, 1, 1));   // five lines, set so that they go around the fish's face
  return crackArt = lines;
}
// box: the picture. after: what it goes in front of. cm, tank: the fish and what it lives in. r: where that tank is drawn {x, y, w, h}. nose: where the fish hits the glass, as shares of r
function crackGlass(box, after, cm, tank, r, nose) {
  let el = box.querySelector('.crack'); const over = cm / (Math.max(tank.l, tank.w) * 2.54); if (!(over > 1)) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'crack'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<svg></svg>'; after.after(el); }
  const t = Math.min(1, (over - 1) / .4), W = Math.round(r.w), H = Math.round(r.h), X = Math.round(W * nose.x), Y = Math.round(H * nose.y), key = [Math.round(r.x), Math.round(r.y), W, H, X, Y, t.toFixed(2)].join(); if (el._key === key) return; el._key = key;
  const S = Math.hypot(W, H) * .62, R = .24 + .76 * t, w0 = Math.max(1.1, Math.min(2.4, S / 150)) * (.8 + .2 * t), P = p => `${(X + p[0] * S).toFixed(1)} ${(Y + p[1] * S).toFixed(1)}`, thick = ['', '', '', ''];
  const add = (a, b, w) => { const k = Math.max(0, Math.min(3, Math.floor(w * 4))); thick[k] += `M${P(a)}L${P(b)}`; };
  crackShape().forEach(l => { for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], d = Math.hypot(...a); let b = l.pts[i]; if (d >= R) break; const e = Math.hypot(...b); if (e > R) { const q = (R - d) / (e - d); b = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; } add(a, b, l.w * (1 - d / R * .8)); } });
  const all = more => thick.map((d, k) => d && `<path d="${d}" stroke-width="${(w0 * (k + 1.2) / 4 + more).toFixed(2)}"/>`).join('');
  el.style.cssText = `left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px;width:${W}px;height:${H}px`; const svg = el.firstChild; svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.innerHTML = `<g class="ckd" transform="translate(1.2 1.2)">${all(.5)}</g><g class="ckl">${all(0)}</g><circle cx="${X}" cy="${Y}" r="${(w0 * 1.4).toFixed(1)}" fill="#fff"/>`;
}
