// ----- The About and References pages, opened from the links at the bottom of every page -----
// The address ends in #about, #references or #contact (the form on the About page) while one is open, so the phone's Back button works and the page can be shared.
const REFS = (/*REFERENCES*/{sections: []}).sections;
const INFO = {about: () => aboutPage(), references: () => refsPage(), contact: () => aboutPage()};
let infoOpen = null, infoFrom = null;   // which page is open, and how far down the last screen was
// The people whose ideas are in the app: shown on both pages.
const THANKS = [   // ideas and suggestions. What came of them was Prana's call, so say "idea" or "suggesting", never that they made it
  ['Arsena E', ['for the idea of picking a fish from pictures', 'for the idea of tank pictures and an upgrade timeline', 'for suggesting a warning about how much space and money a megatank takes', 'for suggesting easier forms', 'for the idea of a welcome tour']],
  ['Michelle S', ['for taking the time to meet up and go through the whole app with me', 'for testing it in depth and giving feedback', 'for a very rough sketch that inspired the Home page, which turned out quite different', 'for the idea of a setup guide that asks what brings you here', 'for suggesting a friendlier welcome tour, and time to look around first', 'for the idea of a short breeding tour', 'for suggesting a warning you can\'t miss when a tank gets too small', 'for suggesting a reminder that a tank that fits is only the minimum', 'for suggesting years on the ruler, so nobody mixes them up with sizes', 'for suggesting easier ways to add and delete fish and tanks', 'for pointing out what was confusing or took up too much space, and suggesting the logo as a shortcut home']],
  ['Rafersa "Echa" N', ['for the idea of a breeding tracker: when fry are due, and when to keep them apart from the adults']],
  ['Phoebe F', ['for the idea of one simple menu at the bottom on phones', 'for suggesting a headline on every page', 'for suggesting a back to top button']]];
const thanksCard = () => `<div class="card thanks"><h2>Special thanks to</h2><p>These people shared ideas and suggestions that got me thinking. I decided what made it into the app, and worked out how it looks and works.</p>${THANKS.map(([who, why]) => `<h3>${who}</h3><ul class="refown">${why.map(w => `<li>${w}</li>`).join('')}</ul>`).join('')}</div>`;
const aboutPage = () => `<h1 tabindex="-1">About</h1><div class="card about"><div class="aboutfish" aria-hidden="true">${['florida-gar', 'red-tail-catfish', 'endlicheri-bichir'].map(id => `<canvas data-sp="${id}"></canvas>`).join('')}</div>
  <p>Hi, I'm Prana. Thanks for checking this out!</p>
  <p>I graduated from the University of British Columbia (UBC) in Natural Resources Conservation, and I'm now doing my master's in Business Analytics there.</p>
  <p>I've been into fish my whole life, mostly the big predatory ones. Red tail catfish, bichirs, gars. They're the fish I always stopped to look at in the store, and they're still my favorites to keep.</p>
  <p>The thing about these fish is that they're usually sold tiny. An RTC at the store might be an inch long, but it'll outgrow a normal tank way sooner than most people expect. I've had to scramble to upgrade tanks myself, and it gets expensive fast.</p>
  <p>I kept seeing other people run into the same problem, not just with monster fish, but also with more common ones like clown loaches, plecos, and black ghost knifefish. A lot of people don't realize how big these fish will eventually get or how quickly they'll get there until it's too late. And unfortunately, the fish are the ones that pay for it.</p>
  <p>So I made this, with ideas from my brother and some amazing friends. You pick a fish, and it'll show you how big it's likely to get, how fast it'll grow, and roughly when you'll need a bigger tank. It's meant to be something you check before buying a fish, but you can also use it to keep track of a fish you already have and plan your next tank upgrade.</p>
  <p>I've had a lot of fun exploring the idea and putting this together. There was plenty to figure out along the way, and I've really enjoyed seeing it turn into something people can actually use. I hope you have fun with it too, whether you're looking up fish you're thinking of getting or checking just how big your current fish might become!</p>
  <p>It's just a side project, and I'm not making money off it (for now anyway, until I need more money for more fish). Mostly, I'd just like to see fewer fish stuck in tanks they've outgrown.</p>
  <p>Thanks for using it! If you have any ideas, spot something that looks off, or just want to show off your fish, feel free to reach out. I'd love to hear from you!</p>
  <p class="sign">Prana E</p></div>${thanksCard()}${contactCard()}`;
// The app has no server, so Web3Forms (web3forms.com) turns a message into an email. It keeps a copy for as long as the form settings there say (3 years unless changed).
const MAIL = 'cardinalpajama@gmail.com', MAIL_KEY = '5aa0dbfb-84b0-4ab4-a0c7-8863c6ceb524';   // the Web3Forms key is meant to be public: all it can do is send a message to MAIL
let draft = {msg: '', from: ''}, sending = false, sendNo = 0;   // what was typed stays if you look at another page first
const contactCard = () => `<div class="card contact"><h2 tabindex="-1">Get in touch</h2><p>Email <a href="mailto:${MAIL}?subject=TankGrowth">${MAIL}</a>, or write to me here.</p>
  <form id="ct_form" novalidate onsubmit="sendMessage(event)" oninput="draft = {msg: $('ct_msg').value, from: $('ct_from').value}">
    <label for="ct_msg">Your message</label><textarea id="ct_msg" rows="5" maxlength="4000" aria-describedby="ct_say">${esc(draft.msg)}</textarea>
    <label for="ct_from">Your email (optional)</label><input type="email" id="ct_from" maxlength="200" autocomplete="email" autocapitalize="off" spellcheck="false" aria-describedby="ct_hint ct_say" value="${esc(draft.from)}">
    <p class="hint" id="ct_hint">Leave it empty to stay anonymous. I can only write back if you fill it in.</p>
    <input type="text" id="ct_trap" class="ctrap" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn primary" id="ct_send"${sending ? ' disabled' : ''}>${sending ? 'Sending…' : 'Send message'}</button><p class="ctsay" id="ct_say" role="status"></p></form>
  <p class="hint">Messages are passed on by <a href="https://web3forms.com" target="_blank" rel="noopener">Web3Forms</a>, which keeps a copy and may log your IP address. Want to share a photo? Use email.</p></div>`;
function writeAgain() { $('infoView').querySelector('.contact').outerHTML = contactCard(); $('ct_msg').focus(); }
async function sendMessage(e) {
  e.preventDefault(); if (sending) return;
  const msg = $('ct_msg').value.trim(), from = $('ct_from').value.trim(), say = (html, bad) => { const el = $('ct_say'); if (el) { el.className = 'ctsay' + (bad ? ' bad' : ''); el.innerHTML = html; } };
  if (!msg) { say('Write a message first.', true); $('ct_msg').focus(); return; }
  if (from && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(from)) { say('That email looks wrong. Fix it, or leave it empty.', true); $('ct_from').focus(); return; }
  if ($('ct_trap').value) return;   // only a spam robot fills in the hidden box
  sending = true; $('ct_send').disabled = true; $('ct_send').textContent = 'Sending…'; say('');
  // The mail service often answers long after it has passed the message on. So a late answer is not a failure: only say "not sent" when that is certain.
  const mine = ++sendNo, began = Date.now(), slow = setTimeout(() => say('Still sending. The mail service can be slow, and you can look around the app meanwhile.'), 3000);
  const answer = fetch('https://api.web3forms.com/submit', {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify({access_key: MAIL_KEY, subject: 'TankGrowth message', from_name: 'TankGrowth', ...(from ? {email: from} : {name: 'Anonymous'}), message: msg})}).then(async res => {
    const said = String(((await res.json().catch(() => null)) || {}).success);
    return res.ok && said === 'true' ? 'sent' : said === 'false' || res.status >= 400 ? 'no' : 'unsure';
  }).catch(() => navigator.onLine === false || Date.now() - began < 5000 ? 'no' : 'unsure');
  const show = end => {
    if (mine !== sendNo) return;   // a newer message is on its way
    clearTimeout(slow); sending = false; if (end === 'sent' && draft.msg.trim() === msg) draft = {msg: '', from: ''};
    const form = $('ct_form'); if (!form) { toast(end === 'sent' ? 'Message sent. Thank you!' : end === 'no' ? 'Your message was not sent' : 'Your message has probably arrived'); return; }   // they are on another page
    if (end === 'sent' && $('ct_msg').value.trim() !== msg) { $('ct_send').disabled = false; $('ct_send').textContent = 'Send message'; say('Your message was sent. Thank you!'); return; }   // already writing the next one: keep it
    if (end === 'sent') { form.innerHTML = '<p class="ctdone" role="status" tabindex="-1"><b>Sent. Thank you!</b></p><button type="button" class="btn" onclick="writeAgain()">Write another message</button>'; form.firstChild.focus({preventScroll: true}); return; }
    const mail = `<a href="mailto:${MAIL}?subject=TankGrowth&body=${encodeURIComponent(msg.slice(0, 1500))}">`;
    $('ct_send').disabled = false; $('ct_send').textContent = end === 'no' ? 'Send message' : 'Send again';
    if (end === 'no') say(`Your message was not sent. Try again, or ${mail}send it as an email</a>.`, true);
    else say(`Your message has probably arrived, but the mail service did not confirm it. If you want to be sure, ${mail}send it as an email</a>.`);
  };
  const end = await Promise.race([answer, new Promise(r => setTimeout(r, 30000, 'late'))]);
  show(end === 'late' ? 'unsure' : end);
  if (end === 'late') { const last = await answer; if (last !== 'unsure') show(last); }   // the answer came after all
}
// FishBase and Seriously Fish have a page for each fish: those links come from the same data the app shows under each fish.
function refPages(host) {
  const by = new Map();
  SP.forEach(sp => [...(sp.sources || []), ...((CARE[sp.id] || {}).sources || []).map(([title, url]) => ({title, url}))].forEach(s => {
    const key = s.url.replace(/^https?:\/\/(www\.)?|\/$/g, ''); if (!key.startsWith(host + '/') || by.has(key)) return;
    const twin = [...by.values()].some(x => x.name === sp.name), more = /growth/i.test(s.url) ? 'growth' : s.title.split(': ')[1] || '';
    by.set(key, {name: sp.name, url: s.url, label: sp.name + (/growth/i.test(s.url) || twin && more ? ` (${more})` : '')});
  }));
  const all = [...by.values()].sort((a, b) => a.label.localeCompare(b.label));
  return `<details><summary>${all.length} pages used</summary><ul class="refpages">${all.map(x => `<li><a href="${x.url}" target="_blank" rel="noopener">${esc(x.label)}</a></li>`).join('')}</ul></details>`;
}
const refItem = r => `<li><p>${r.ref} <a href="${encodeURI(decodeURI(r.url))}" target="_blank" rel="noopener">${esc(r.url)}</a></p><ul><li>${r.use}</li></ul>${r.pages ? refPages(r.pages) : ''}</li>`;
const refsPage = () => `<h1 tabindex="-1">References</h1>${thanksCard()}<p class="sub">The science, care guides and pictures behind TankGrowth, and what each one was used for.</p>
  ${REFS.map(s => `<div class="card refs"><h2>${s.title}</h2>${s.intro ? `<p class="hint">${s.intro}</p>` : ''}<ul class="reflist">${s.items.map(refItem).join('')}</ul>${s.outro ? `<p class="hint">${s.outro}</p>` : ''}</div>`).join('')}
  <div class="card refs"><h2>Our own estimates</h2><p class="hint">Some numbers have no good source, so we made careful guesses:</p><ul class="refown">
    <li>Adult size and growth speed for many fish. Each fish says how sure we are.</li>
    <li>Black ghost knifefish and bala shark growth: no growth source yet.</li>
    <li>Light feeding at ${Math.round((1 - FEED_PACE.light) * 100)}% slower and Heavy at ${Math.round((FEED_PACE.heavy - 1) * 100)}% faster.</li>
    <li>How long and wide a tank should be for each fish, and how much water it needs.</li>
    <li>When a fish is small enough to be eaten by another.</li>
    <li>Tank prices.</li></ul></div>`;
function openInfo(id) {
  if (!infoOpen) infoFrom = window.scrollY;
  leaveNo++;   // a tab tapped just before no longer opens on top of this
  infoOpen = id; document.documentElement.dataset.tab = 'info'; navSoon();
  document.querySelectorAll('#tabs button, #iconbar button').forEach(b => b.classList.remove('on'));
  ['day', 'buy', 'fish', 'tanks', 'breed'].forEach(k => $(k + 'View').classList.add('hidden'));
  $('unitRow').classList.add('hidden');
  const v = $('infoView'); v.innerHTML = `<button type="button" class="btn small infoback" onclick="history.state && history.state.info ? history.back() : leaveInfo()">&larr; Back</button>${INFO[id]()}`; v.classList.remove('hidden');
  v.querySelectorAll('canvas').forEach(c => paintFish(c, c.dataset.sp));
  document.querySelectorAll('.sitefoot a').forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.scrollTo(0, 0); if (id === 'contact') toForm(); else v.querySelector('h1').focus({preventScroll: true});
}
function toForm() { const c = $('infoView').querySelector('.contact'); c.scrollIntoView(); c.querySelector('h2').focus({preventScroll: true}); }
function closeInfo() {   // showTab calls this too, so any tab also leaves these pages
  if (!infoOpen) return;
  infoOpen = null; document.documentElement.dataset.tab = curTab; $('infoView').classList.add('hidden'); $('infoView').innerHTML = '';
  document.querySelectorAll('.sitefoot a').forEach(a => a.removeAttribute('aria-current'));
  if (INFO[location.hash.slice(1)]) history.replaceState({tab: curTab, form: formOpen(curTab)}, '', location.pathname + location.search);
}
function leaveInfo() { const y = infoFrom || 0; showTab(curTab); window.scrollTo(0, y); }
function readHash() { const id = location.hash.slice(1); if (INFO[id]) openInfo(id); else if (infoOpen) leaveInfo(); }
history.scrollRestoration = 'manual';   // going back puts you where you were by itself
if (!INFO[location.hash.slice(1)]) history.replaceState({tab: curTab}, '');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="#about"], a[href="#references"], a[href="#contact"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault(); const id = a.getAttribute('href').slice(1); if (id === infoOpen) { if (id === 'contact') toForm(); else toTop(); return; }
  history.pushState({info: true}, '', '#' + id); openInfo(id);
});
readHash();
