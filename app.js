/* Il Mio Mondo Segreto — nessun account, nessun server, nessuna libreria.
   Testi e progressi: localStorage. Disegni: IndexedDB. */
'use strict';

/* ================= Strumenti di base ================= */
const $app = document.getElementById('app');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
const wait = ms => new Promise(r => setTimeout(r, ms));

/* h('button.btn.main', {onclick, html}, figli…) — i testi passano sempre da
   textContent; "html" si usa solo con i disegni di art.js. */
function h(sel, props = {}, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
const art = svg => { const t = document.createElement('template'); t.innerHTML = svg; return t.content.firstElementChild; };
const ico = n => art(Art.icon(n));
const btn = (label, onclick, { icon, main, cls = '' } = {}) =>
  h('button.btn' + (main ? '.main' : '') + cls, { onclick }, icon && ico(icon), h('span', {}, label));

const when = (t, long) => new Date(t).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', ...(long && { hour: '2-digit', minute: '2-digit' }) });

let toastTimer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
}

const hideToast = () => document.getElementById('toast').classList.remove('on');

/* ================= Memoria del dispositivo ================= */
const KEY = 'imms:stato';
const MEMORY_KEY = 'imms:memory';
const STAMP_IDS = Object.keys(Art.SYMBOLS);
const PLACE_IDS = ['emozioni', 'diario', 'disegno', 'memory', 'indovina', 'stelline', 'numeri', 'forme', 'parole'];

const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const time = v => (Number.isFinite(v) && v > 0 && v < 8.64e15 ? v : Date.now());
const ids = (v, ok, max) => (Array.isArray(v) ? v.filter(x => ok.includes(x)).slice(0, max) : []);
const num = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/* Qualunque cosa arrivi (vecchi dati, copie importate) esce con una forma sicura */
function clean(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
  const set = s.settings || {};
  const draft = s.draft && typeof s.draft === 'object' ? s.draft : null;
  const emo = s.emoDraft && typeof s.emoDraft === 'object' && s.emoDraft.mood in Art.MOODS ? s.emoDraft : null;
  return {
    v: 1,
    stars: num(s.stars),
    played: Object.fromEntries(PLACE_IDS.map(p => [p, num(s.played && s.played[p])])),
    badges: ids(s.badges, Object.keys(BADGES), 50),
    emotions: list(s.emotions).filter(e => e.mood in Art.MOODS).map(e => ({ id: str(e.id, 40) || uid(), t: time(e.t), mood: e.mood, why: ids(e.why, Object.keys(REASONS), 9), text: str(e.text) })),
    pages: list(s.pages).map(p => ({ id: str(p.id, 40) || uid(), t: time(p.t), text: str(p.text), stickers: ids(p.stickers, STAMP_IDS, 8) })),
    draft: draft && { id: str(draft.id, 40) || null, text: str(draft.text), stickers: ids(draft.stickers, STAMP_IDS, 8) },
    emoDraft: emo && { mood: emo.mood, why: ids(emo.why, Object.keys(REASONS), 9), text: str(emo.text) },
    levels: Object.fromEntries(Object.entries(LEVELS).map(([g, max]) => [g, Math.min(max, num(s.levels && s.levels[g]) || 1)])),
    puzzle: num(s.puzzle) % PUZZLES.length,
    lock: ids(s.lock, LOCK_KEYS, 3).length === 3 ? ids(s.lock, LOCK_KEYS, 3) : null,
    settings: { sound: set.sound !== false, voice: set.voice !== false, caps: set.caps !== false }
  };
}

function load() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    return clean(text ? JSON.parse(text) : null);
  } catch (err) {
    // Dati illeggibili: se ne tiene una copia invece di sovrascriverli
    try { if (text) localStorage.setItem(KEY + ':illeggibile', text); } catch { /* memoria non disponibile */ }
    return clean(null);
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    toast('Non riesco a salvare: chiama un grande.');
    return false;
  }
}

/* Disegni */
const store = {
  db: null,
  open() {
    this.db ??= new Promise((ok, no) => {
      const r = indexedDB.open('imms-disegni', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('disegni', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    }).catch(e => { this.db = null; throw e; });
    return this.db;
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((ok, no) => {
      const tx = db.transaction('disegni', mode);
      const req = fn(tx.objectStore('disegni'));
      tx.oncomplete = () => ok(req && req.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  },
  put(d) { return this.run('readwrite', s => s.put(d)); },
  get(id) { return this.run('readonly', s => s.get(id)); },
  del(id) { return this.run('readwrite', s => s.delete(id)); },
  clear() { return this.run('readwrite', s => s.clear()); },
  async all() { return (await this.run('readonly', s => s.getAll())).filter(d => d.id !== 'bozza').sort((a, b) => b.t - a.t); }
};

/* ================= Contenuti ================= */
const REASONS = { scuola: ['A scuola', 'mela'], amici: ['Con gli amici', 'cuore'], famiglia: ['In famiglia', 'albero'], gioco: ['Giocando', 'mongolfiera'], animali: ['Un animale', 'gatto'], notte: ['Di notte', 'luna'], cibo: ['Mangiando', 'gelato'], boh: ['Non lo so', 'nuvola'] };

const REPLIES = {
  felice: 'Che bello! Tieni stretto questo momento.',
  calma: 'Che pace. Goditi questo momento tranquillo.',
  emozionata: 'Senti il cuore che fa bum bum? Che energia!',
  triste: 'Va bene essere tristi. Un abbraccio può aiutare: chiedilo a un grande.',
  arrabbiata: 'Va bene essere arrabbiati. Proviamo a respirare insieme?',
  spaventata: 'Tutti a volte hanno paura. Raccontala a un grande di cui ti fidi.',
  stanca: 'Il corpo chiede riposo. Mettiti comoda e fai una pausa.',
  annoiata: 'La noia può far nascere un’idea. Cosa ti va di inventare?'
};
const HEAVY = ['triste', 'arrabbiata', 'spaventata'];

const PROMPTS = [
  'Oggi ho riso quando…', 'La cosa più bella di oggi è stata…', 'Se avessi le ali, volerei…', 'Il mio posto preferito è…',
  'Vorrei dire grazie a…', 'Oggi ho imparato…', 'Un segreto del mio unicorno è…', 'Stanotte ho sognato…',
  'Quando sarò grande…', 'La mia merenda magica è fatta di…', 'Oggi sono stata coraggiosa quando…', 'Mi piace tanto…',
  'Se trovassi una porta segreta…', 'Il mio animale fantastico si chiama…', 'Domani vorrei…'
];

const LOCK_KEYS = ['stella', 'cuore', 'luna', 'fiore', 'gatto', 'mela', 'pesce', 'corona', 'fungo'];

/* id: [disegno, nome, come si ottiene, condizione] */
const BADGES = {
  nuvola: ['nuvola', 'Amica delle nuvole', 'Racconta un’emozione', s => s.played.emozioni >= 1],
  pagina: ['cuore', 'Prima pagina', 'Scrivi nel diario', s => s.played.diario >= 1],
  artista: ['arcobaleno', 'Artista', 'Salva un disegno', s => s.played.disegno >= 1],
  memoria: ['farfalla', 'Super memoria', 'Finisci un Memory', s => s.played.memory >= 1],
  detective: ['gatto', 'Detective', 'Finisci Indovina', s => s.played.indovina >= 1],
  acchiappa: ['stella', 'Acchiappastelle', 'Gioca alle stelline', s => s.played.stelline >= 1],
  numeri: ['mela', 'Maga dei numeri', 'Finisci Numeri', s => s.played.numeri >= 1],
  forme: ['castello', 'Costruttrice', 'Finisci Forme', s => s.played.forme >= 1],
  parole: ['sole', 'Amica delle parole', 'Finisci Parole', s => s.played.parole >= 1],
  esploratrice: ['mongolfiera', 'Esploratrice', 'Completa tutti i nove luoghi', s => PLACE_IDS.every(p => s.played[p] >= 1)],
  regina: ['corona', 'Regina del mondo', 'Raccogli 100 stelline', s => s.stars >= 100]
};

/* Il mondo cresce: stelline necessarie, cosa compare, disegno */
const GROWTH = [
  [5, 'fiori', 'Sono sbocciati i fiori!', 'fiore'], [15, 'arcobaleno', 'È spuntato l’arcobaleno!', 'arcobaleno'],
  [30, 'alberi', 'Sono cresciuti gli alberi!', 'albero'], [50, 'farfalle', 'Sono arrivate le farfalle!', 'farfalla'],
  [75, 'castello', 'È apparso un castello!', 'castello'], [100, 'mongolfiera', 'Vola una mongolfiera!', 'mongolfiera'],
  [130, 'coniglio', 'È arrivato un coniglietto!', 'coniglio'], [160, 'gatto', 'È arrivato un gattino!', 'gatto']
];

const PLACES = { emozioni: 'Emozioni', diario: 'Diario', disegno: 'Disegna', memory: 'Memory', indovina: 'Indovina', stelline: 'Stelline', numeri: 'Numeri', forme: 'Forme', parole: 'Parole' };

let state = load();
addEventListener('storage', e => { if (e.key === KEY) state = load(); });

/* ================= Suoni e voce ================= */
let audio;
function notes(freqs, step = .1, type = 'sine', vol = .16) {
  if (!state.settings.sound) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    freqs.forEach((f, i) => {
      const t = audio.currentTime + i * step;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .32);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .35);
    });
  } catch { /* il suono è un di più */ }
}
const sound = {
  tap: () => notes([520], .1, 'sine', .08), good: () => notes([659, 784, 988]), no: () => notes([330, 294], .13),
  star: () => notes([988, 1319], .06, 'triangle', .1), win: () => notes([523, 659, 784, 1047, 1319], .12, 'triangle')
};

/* Solo voci installate sul dispositivo: quelle "online" manderebbero il testo a un server */
const voice = () => ('speechSynthesis' in window ? speechSynthesis.getVoices().find(v => v.localService && /^it/i.test(v.lang)) : null);
const canSpeak = () => state.settings.voice && !!voice();
function speak(text) {
  const v = voice();
  if (!v || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = 'it-IT'; u.rate = .92; u.pitch = 1.1;
  speechSynthesis.speak(u);
}
const hush = () => 'speechSynthesis' in window && speechSynthesis.cancel();
const refreshVoice = () => document.querySelectorAll('[data-voice]').forEach(b => { b.hidden = !canSpeak(); });
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', refreshVoice);
const voiceBtn = (get, cls = 'round') => h('button.' + cls, { 'aria-label': 'Ascolta', 'data-voice': '', hidden: !canSpeak(), onclick: () => speak(get()) }, ico('voce'));

/* ================= Finestre ================= */
/* Restituisce il valore del pulsante toccato, oppure null se chiusa con "indietro" */
function modal({ title, say, body, actions = [{ label: 'Va bene', value: true, main: true, icon: 'si' }] }) {
  return new Promise(done => {
    const head = h('h2', { tabindex: '-1' }, title);
    const dlg = h('dialog', { 'aria-label': title }, head, body,
      h('div.row', {}, actions.map(a => h('button.btn' + (a.main ? '.main' : ''), { onclick: () => { dlg.returnValue = 'x'; result = a.value; dlg.close(); } }, a.icon && ico(a.icon), h('span', {}, a.label)))));
    let result = null;
    dlg.addEventListener('close', () => { hush(); dlg.remove(); done(result); });
    document.body.append(dlg);
    dlg.showModal();
    head.focus();
    if (say && canSpeak()) speak(say);
  });
}
const confirmDelete = what => modal({
  title: what, body: h('p', {}, 'Poi non torna più.'),
  actions: [{ label: 'No, tienilo', value: false, main: true }, { label: 'Sì, butta via', value: true, icon: 'cestino' }]
});

/* ================= Premi ================= */
function reward(place, n) {
  const before = state.stars;
  state.stars += n;
  state.played[place]++;
  const badges = Object.keys(BADGES).filter(id => !state.badges.includes(id) && BADGES[id][3](state));
  state.badges.push(...badges);
  save();
  document.querySelectorAll('.count').forEach(c => { c.querySelector('span').textContent = state.stars; c.classList.add('bump'); });
  const grown = GROWTH.filter(g => before < g[0] && state.stars >= g[0]);
  return async () => {
    for (const id of badges) {
      sound.win();
      await modal({ title: 'Nuova medaglia!', body: h('div', {}, h('div.pic', { html: Art.medal(BADGES[id][0], true) }), h('p', {}, BADGES[id][1])), say: 'Nuova medaglia! ' + BADGES[id][1] });
    }
    for (const g of grown) {
      sound.win();
      await modal({ title: g[2], body: h('div', {}, h('div.pic', { html: Art.symbol(g[3]) }), h('p', {}, 'Guarda nel tuo mondo.')), say: g[2] });
    }
  };
}
const starsRow = n => h('div.won', { role: 'img', 'aria-label': `${n} stelline vinte` }, Array.from({ length: n }, () => art(Art.symbol('stella'))));

/* ================= Navigazione ================= */
let leave = null;      // pulizia della schermata corrente
let unlocked = false;  // il lucchetto si richiude uscendo dal diario
const go = path => { if (location.hash === '#/' + path) render(); else location.hash = '#/' + path; };

function render() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const route = ROUTES[name] ? name : 'casa';
  if (leave) { leave(); leave = null; }
  hush();
  document.querySelectorAll('dialog').forEach(d => d.close());
  const diary = ['diario', 'pagina', 'leggi'].includes(route);
  if (!diary) unlocked = false;
  document.body.classList.toggle('caps', state.settings.caps);
  $app.replaceChildren();
  scrollTo(0, 0);
  leave = (diary && state.lock && !unlocked ? lockScreen : ROUTES[route])(arg) || null;
  const h1 = $app.querySelector('h1');
  document.title = route === 'casa' ? 'Il Mio Mondo Segreto' : `${h1.textContent} – Il Mio Mondo Segreto`;
  h1.tabIndex = -1;
  h1.focus({ preventScroll: true });
}

const counter = () => h('a.count', { href: '#/tesori', 'aria-label': `${state.stars} stelline: apri i miei tesori` }, art(Art.symbol('stella')), h('span', {}, String(state.stars)));

function screen(id, title, say, { back = '', cls = '', side } = {}) {
  const el = h('main.screen' + cls, { 'data-screen': id },
    h('header.bar', {},
      h('a.round', { href: '#/' + back, 'aria-label': back ? 'Indietro' : 'Torna a casa' }, ico(back ? 'indietro' : 'casa')),
      h('h1', {}, title), say && voiceBtn(typeof say === 'function' ? say : () => say), side || counter()));
  $app.append(el);
  return el;
}

/* ================= Casa ================= */
ROUTES.casa = () => {
  const have = id => GROWTH.some(g => g[1] === id && state.stars >= g[0]);
  const hour = new Date().getHours();
  const hello = hour < 5 || hour >= 18 ? 'Buonasera!' : hour < 13 ? 'Buongiorno!' : 'Buon pomeriggio!';
  const lines = ['Dove andiamo oggi?', 'Sono felice di vederti!', 'Il tuo mondo cresce con le stelline.', 'Hai voglia di disegnare?', 'Hii-hii! Che solletico!', 'Come sta il tuo cuore oggi?'];
  const bubble = h('p.bubble', { 'aria-live': 'polite' }, hello + ' ' + lines[0]);
  // Dopo un po' il fumetto si fa da parte, così si vede il castello
  let quiet = setTimeout(() => bubble.classList.add('quiet'), 7000);
  const ground = h('div.ground', {}, art(Art.scene(have)), bubble,
    h('button.unicorn-tap', { 'aria-label': 'Accarezza l’unicorno', onclick: () => {
      let next; do next = pick(lines); while (bubble.textContent.endsWith(next));
      bubble.textContent = next; bubble.classList.remove('quiet'); clearTimeout(quiet); quiet = setTimeout(() => bubble.classList.add('quiet'), 7000); sound.good(); if (canSpeak()) speak(next);
    } }),
    h('a.adults', { href: '#/grandi' }, 'Per i grandi'));
  $app.append(h('main.screen.home', { 'data-screen': 'casa' },
    h('header.bar', {}, h('h1', {}, h('span', {}, 'Il mio mondo '), h('span', {}, 'segreto')), voiceBtn(() => 'Ciao! Dove andiamo? Puoi toccare: le emozioni, il diario, disegna, memory, indovina, le stelline, i numeri, le forme, o le parole.'), counter()),
    h('nav.places', { 'aria-label': 'I luoghi del mondo' }, PLACE_IDS.map(id => h('a.place', { href: '#/' + id }, art(Art.place(id)), h('b', {}, PLACES[id])))),
    ground));
  return () => clearTimeout(quiet);
};

/* ================= Emozioni ================= */
ROUTES.emozioni = () => {
  const el = screen('emozioni', 'Le emozioni', () => (state.emoDraft ? 'Cosa è successo? Tocca un disegno, oppure scrivi. Poi tocca salva.' : 'Come ti senti adesso? Tocca la nuvola che ti somiglia. ' + Object.values(Art.MOODS).map(m => m[0]).join(', ')));
  const wrap = h('div.wrap');
  el.append(wrap);

  const choose = () => {
    wrap.replaceChildren(
      h('p.lead', {}, 'Come ti senti adesso?'),
      h('div.moods', {}, Object.keys(Art.MOODS).map(m => h('button', { 'data-mood': m, onclick: () => { sound.tap(); state.emoDraft = { mood: m, why: [], text: '' }; save(); tell(); } }, art(Art.mood(m)), Art.MOODS[m][0]))));
    if (state.emotions.length) wrap.append(h('h2', {}, 'Le mie nuvole'), h('ul.list', {}, state.emotions.slice().reverse().slice(0, 60).map(e =>
      h('li', {}, h('button.item', { onclick: () => open(e) }, art(Art.mood(e.mood)), h('span', {}, h('b', {}, Art.MOODS[e.mood][0]), h('small', {}, when(e.t))))))));
  };

  const open = async e => {
    const act = await modal({
      title: Art.MOODS[e.mood][0],
      body: h('div', {}, h('div.pic', {}, art(Art.mood(e.mood))), h('p', {}, when(e.t, true)), e.why.length > 0 && h('p', {}, e.why.map(w => REASONS[w][0]).join(', ')), e.text && h('p', {}, e.text)),
      actions: [{ label: 'Chiudi', value: null, main: true }, { label: 'Butta via', value: 'del', icon: 'cestino' }]
    });
    if (act === 'del' && await confirmDelete('Butto via questa nuvola?')) {
      state.emotions = state.emotions.filter(x => x.id !== e.id); save(); choose();
    }
  };

  const tell = () => {
    const d = state.emoDraft;
    const text = h('textarea', { placeholder: 'Se vuoi, scrivi qui…', 'aria-label': 'Cosa è successo?', oninput: () => { d.text = text.value; save(); } });
    text.value = d.text;
    wrap.replaceChildren(
      h('div.bigmood', {}, art(Art.mood(d.mood))),
      h('p.lead', {}, 'Cosa è successo?'),
      h('div.chips', {}, Object.entries(REASONS).map(([id, [label, sym]]) => h('button.chip', {
        'aria-pressed': String(d.why.includes(id)),
        onclick: ev => { sound.tap(); d.why = d.why.includes(id) ? d.why.filter(x => x !== id) : [...d.why, id]; ev.currentTarget.setAttribute('aria-pressed', String(d.why.includes(id))); save(); }
      }, art(Art.symbol(sym)), label))),
      text,
      h('div.row', {}, btn('Cambia nuvola', () => { state.emoDraft = null; save(); choose(); }, { icon: 'indietro' }), btn('Salva', finish, { main: true, icon: 'si' })));
    scrollTo(0, 0);
  };

  const finish = async () => {
    const d = state.emoDraft;
    if (!d) return;
    state.emotions.push({ id: uid(), t: Date.now(), mood: d.mood, why: d.why, text: d.text.trim() });
    state.emoDraft = null;
    const news = reward('emozioni', 2);
    sound.good();
    choose(); scrollTo(0, 0);
    const heavy = HEAVY.includes(d.mood);
    const act = await modal({
      title: 'Grazie per averlo raccontato', say: REPLIES[d.mood],
      body: h('div', {}, h('div.pic', {}, art(Art.mood(d.mood))), h('p', {}, REPLIES[d.mood]), starsRow(2)),
      actions: heavy ? [{ label: 'Respira con me', value: 'breath', main: true }, { label: 'Va bene così', value: null }] : undefined
    });
    if (act === 'breath') await breathe(d.mood);
    await news();
  };

  state.emoDraft ? tell() : choose();
};

async function breathe(mood) {
  let on = true;
  const cloud = h('div.breath', {}, art(Art.mood(mood)));
  const text = h('p', { 'aria-live': 'polite' }, 'Pronta?');
  const closed = modal({ title: 'Respira con la nuvola', body: h('div', {}, cloud, text), actions: [{ label: 'Basta così', value: true, main: true }] }).then(() => { on = false; });
  (async () => {
    await wait(1200);
    for (let i = 0; i < 4 && on; i++) {
      cloud.classList.add('in'); text.textContent = 'Annusa un fiore…'; if (canSpeak()) speak('Annusa un fiore');
      await wait(4000); if (!on) return;
      cloud.classList.remove('in'); text.textContent = 'Soffia piano su una candelina…'; if (canSpeak()) speak('Soffia piano su una candelina');
      await wait(4500);
    }
    if (on) { text.textContent = 'Bravissima. Come va adesso?'; }
  })();
  await closed;
}

/* ================= Diario segreto ================= */
const draftFull = () => state.draft && (state.draft.text.trim() || state.draft.stickers.length);

/* Trasforma la bozza in pagina. Dice se è una pagina nuova. */
function commitDraft() {
  const d = state.draft;
  state.draft = null;
  if (!d || !(d.text.trim() || d.stickers.length)) { save(); return false; }
  const old = d.id && state.pages.find(p => p.id === d.id);
  if (old) { old.text = d.text.trim(); old.stickers = d.stickers; } else state.pages.push({ id: uid(), t: Date.now(), text: d.text.trim(), stickers: d.stickers });
  save();
  return !old;
}

ROUTES.diario = () => {
  const el = screen('diario', 'Il diario', 'Questo è il tuo diario segreto. Tocca nuova pagina per scrivere, oppure rileggi una pagina.');
  const wrap = h('div.wrap', {},
    btn(draftFull() ? 'Continua la pagina' : 'Nuova pagina', () => go('pagina'), { main: true, icon: draftFull() ? 'matita' : 'piu' }));
  if (state.pages.length) wrap.append(h('ul.list', {}, state.pages.slice().reverse().map(p => h('li', {}, h('button.item', { onclick: () => go('leggi/' + p.id) },
    art(Art.symbol(p.stickers[0] || 'cuore')), h('span', {}, h('b', {}, p.text || 'Pagina di adesivi'), h('small', {}, when(p.t))))))));
  else wrap.append(h('div.pic', { style: { width: '190px', margin: '0 auto' } }, art(Art.place('diario'))), h('p.lead', {}, 'Le pagine sono ancora tutte bianche. Scrivi la prima!'));
  wrap.append(btn(state.lock ? 'Togli il lucchetto' : 'Metti il lucchetto', async () => {
    if (state.lock) {
      if (await modal({ title: 'Tolgo il lucchetto?', actions: [{ label: 'Sì', value: true, main: true }, { label: 'No', value: null }] })) { state.lock = null; save(); render(); }
    } else newLock(el);
  }, { icon: 'lucchetto' }));
  el.append(wrap);
};

function keypad(onFull) {
  let code = [];
  const slots = h('div.slots', { role: 'img', 'aria-label': 'Nessun disegno scelto' });
  const paint = () => {
    slots.replaceChildren(...[0, 1, 2].map(i => h('i' + (code[i] ? '.on' : ''), { html: code[i] ? Art.symbol(code[i]) : '' })));
    slots.setAttribute('aria-label', `${code.length} disegni scelti su 3`);
  };
  paint();
  const pad = h('div.keypad', {}, LOCK_KEYS.map(k => h('button', { 'aria-label': Art.SYMBOLS[k][0], 'data-key': k, onclick: async () => {
    if (code.length >= 3) return;
    sound.tap(); code.push(k); paint();
    if (code.length === 3) {
      await wait(350);
      if (!await onFull(code)) { slots.classList.add('shake'); await wait(450); slots.classList.remove('shake'); code = []; paint(); }
    }
  } }, art(Art.symbol(k)))));
  return [slots, pad];
}

function newLock(el) {
  const wrap = el.querySelector('.wrap');
  wrap.replaceChildren(h('p.lead', {}, 'Scegli tre disegni. Saranno la tua chiave segreta!'), ...keypad(async code => {
    const ok = await modal({
      title: 'È questa la tua chiave?', body: h('div', {}, h('div.slots', {}, code.map(k => h('i.on', { html: Art.symbol(k) }))), h('p', {}, 'Ricordala bene. Se la dimentichi, un grande può aiutarti.')),
      actions: [{ label: 'Sì, chiudi', value: true, main: true, icon: 'lucchetto' }, { label: 'Cambio', value: false }]
    });
    if (ok) { state.lock = [...code]; unlocked = true; save(); sound.good(); toast('Lucchetto messo!'); render(); }
    return ok;
  }), btn('Lascia stare', render));
  scrollTo(0, 0);
}

function lockScreen() {
  const el = screen('diario', 'Il diario è chiuso', 'Tocca i tre disegni della tua chiave segreta.');
  const help = h('p.lead', { 'aria-live': 'polite' }, 'Tocca la tua chiave segreta');
  el.append(h('div.wrap', {}, help, ...keypad(async code => {
    if (code.every((k, i) => k === state.lock[i])) { unlocked = true; sound.good(); render(); return true; }
    sound.no(); help.textContent = 'Non è lei. Riprova! Se l’hai dimenticata, chiedi a un grande.';
    return false;
  })));
}

ROUTES.pagina = () => {
  state.draft ??= { id: null, text: '', stickers: [] };
  const d = state.draft;
  const el = screen('diario', d.id ? 'Cambia la pagina' : 'Nuova pagina', () => 'Puoi cominciare così: ' + hint.textContent, { back: 'diario' });
  const hint = h('p', { 'aria-live': 'polite' }, pick(PROMPTS));
  const text = h('textarea', { 'aria-label': 'La mia pagina', placeholder: 'Scrivi qui…', oninput: () => { d.text = text.value; save(); check(); } });
  text.value = d.text;
  const stuck = h('div.stuck');
  const saveBtn = btn('Salva', async () => {
    if (!draftFull()) return;
    const isNew = commitDraft();
    sound.good();
    if (!isNew) { toast('Pagina salvata!'); go('diario'); return; }
    const news = reward('diario', 3);
    await modal({ title: 'Pagina salvata!', body: h('div', {}, h('div.pic', {}, art(Art.symbol('unicorno'))), starsRow(3)), say: 'Pagina salvata!' });
    await news();
    go('diario');
  }, { main: true, icon: 'si' });
  const check = () => { saveBtn.disabled = !draftFull(); };
  const paint = () => {
    stuck.replaceChildren(...d.stickers.map((s, i) => h('button', { 'aria-label': `Togli ${Art.SYMBOLS[s][0]}`, onclick: () => { d.stickers.splice(i, 1); save(); paint(); } }, art(Art.symbol(s)))));
    check();
  };
  paint();
  el.append(h('div.wrap', {},
    h('div.hint', {}, hint, h('button.round', { 'aria-label': 'Un’altra idea', onclick: () => { let n; do n = pick(PROMPTS); while (n === hint.textContent); hint.textContent = n; sound.tap(); if (canSpeak()) speak(n); } }, ico('mescola'))),
    h('div.leaf', {}, text), stuck,
    h('h2', {}, 'Attacca gli adesivi'),
    h('div.tray', {}, STAMP_IDS.map(s => h('button', { 'aria-label': 'Adesivo ' + Art.SYMBOLS[s][0], onclick: () => {
      if (d.stickers.length >= 8) { toast('La pagina è piena di adesivi!'); return; }
      sound.tap(); d.stickers.push(s); save(); paint();
    } }, art(Art.symbol(s))))),
    saveBtn));
};

ROUTES.leggi = id => {
  const p = state.pages.find(x => x.id === id);
  if (!p) return ROUTES.diario();
  const el = screen('diario', when(p.t), null, { back: 'diario' });
  el.append(h('div.wrap', {},
    p.text && h('div.leaf', {}, h('p', {}, p.text)),
    h('div.stuck', {}, p.stickers.map(s => h('span', {}, art(Art.symbol(s))))),
    h('div.row', {},
      p.text && h('button.btn', { 'data-voice': '', hidden: !canSpeak(), onclick: () => speak(p.text) }, ico('voce'), 'Ascolta'),
      btn('Cambia', () => { if (draftFull() && state.draft.id !== p.id) commitDraft(); state.draft = { id: p.id, text: p.text, stickers: [...p.stickers] }; save(); go('pagina'); }, { icon: 'matita' }),
      btn('Butta via', async () => {
        if (!await confirmDelete('Butto via questa pagina?')) return;
        state.pages = state.pages.filter(x => x.id !== p.id);
        if (state.draft && state.draft.id === p.id) state.draft = null;
        save(); go('diario');
      }, { icon: 'cestino' }))));
};

/* ================= Disegno ================= */
const W = 1000, H = 1200;
/* Il foglio vive fuori dalla schermata: girare per l'app non lo cancella */
const paper = { canvas: null, ctx: null, id: null, dirty: false, blank: true, undo: [], ready: null, timer: 0 };

function setupPaper() {
  if (paper.ready) return paper.ready;
  paper.canvas = h('canvas', { width: W, height: H, 'aria-label': 'Foglio da disegno', role: 'img' });
  paper.ctx = paper.canvas.getContext('2d');
  wipe();
  paper.ready = (async () => {
    try {
      const d = await store.get('bozza');
      if (d) { await paintBlob(d.blob); paper.id = d.of || null; paper.dirty = !!d.dirty; paper.blank = false; }
    } catch { toast('I disegni non si possono salvare su questo browser.'); }
  })();
  return paper.ready;
}
function wipe() { paper.ctx.fillStyle = '#fff'; paper.ctx.fillRect(0, 0, W, H); }
async function paintBlob(blob) { const b = await createImageBitmap(blob); wipe(); paper.ctx.drawImage(b, 0, 0, W, H); b.close(); }
const toBlob = () => new Promise((ok, no) => paper.canvas.toBlob(b => (b ? ok(b) : no(new Error('png'))), 'image/png'));
async function keepDraft() {
  clearTimeout(paper.timer); paper.timer = 0;
  try {
    if (paper.blank) await store.del('bozza');
    else await store.put({ id: 'bozza', of: paper.id, dirty: paper.dirty, t: Date.now(), blob: await toBlob() });
  } catch { /* segnalato al salvataggio vero */ }
}
const keepSoon = () => { clearTimeout(paper.timer); paper.timer = setTimeout(keepDraft, 500); };
addEventListener('visibilitychange', () => { if (document.hidden && paper.timer) keepDraft(); });

function newPaper() { wipe(); paper.id = null; paper.dirty = false; paper.blank = true; paper.undo = []; return keepDraft(); }

/* Salva nella galleria; restituisce il disegno, o null se non riesce */
async function saveDrawing() {
  try {
    const old = paper.id && await store.get(paper.id);
    const d = { id: old ? old.id : uid(), t: old ? old.t : Date.now(), blob: await toBlob() };
    await store.put(d);
    paper.id = d.id; paper.dirty = false;
    keepDraft();
    return { ...d, isNew: !old };
  } catch { toast('Non riesco a salvare il disegno: chiama un grande.'); return null; }
}

function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const dayName = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* Se c'è un disegno non salvato chiede cosa farne. false = lascia tutto com'è */
async function paperIsFree() {
  if (!paper.dirty || paper.blank) return true;
  const act = await modal({ title: 'Salvo il disegno di adesso?', actions: [{ label: 'Sì, salva', value: 'save', main: true, icon: 'si' }, { label: 'No, butta via', value: 'drop', icon: 'cestino' }, { label: 'Continuo a disegnare', value: null }] });
  if (act === 'save') return !!await saveDrawing();
  return act === 'drop';
}

const COLORS = [['#43285b', 'viola scuro'], ['#e02f4f', 'rosso'], ['#ff7f2a', 'arancione'], ['#ffc91f', 'giallo'], ['#35a35f', 'verde'], ['#2f9fe0', 'azzurro'],
  ['#3650c4', 'blu'], ['#9355d6', 'viola'], ['#ff7fae', 'rosa'], ['#8f5a34', 'marrone'], ['#ffd2b0', 'pesca']];
const STAMPS = ['unicorno', 'stella', 'cuore', 'fiore', 'farfalla', 'arcobaleno', 'corona', 'gatto', 'luna', 'nuvola', 'castello', 'fungo'];
const SIZES = [10, 26, 60];
const tool = { color: '#e02f4f', size: 1, mode: 'pen', stamp: 'stella' };

ROUTES.disegno = () => {
  const el = screen('disegno', 'Disegna', 'Scegli un colore e disegna con il dito. Ci sono anche i timbri. Quando hai finito, tocca il segno rosa per salvare.', {
    cls: '.fit', side: h('a.round', { href: '#/disegni', 'aria-label': 'I miei disegni' }, ico('galleria')) });
  const easel = h('div.easel'), paints = h('div.paints'), tools = h('div.tools');
  el.append(h('div.studio', {}, easel, paints, tools));

  const t = (name, label, on, cls = '') => h('button' + cls, { 'aria-label': label, 'data-tool': name, onclick: on }, ico(name));
  const sizeBtn = h('button', { 'data-tool': 'size', onclick: () => { tool.size = (tool.size + 1) % 3; sound.tap(); paint(); } });
  const stampBtn = t('timbro', 'Timbri', () => { tool.mode = tool.mode === 'stamp' ? 'pen' : 'stamp'; sound.tap(); paint(); });
  const rubber = t('gomma', 'Gomma', () => { tool.mode = tool.mode === 'rubber' ? 'pen' : 'rubber'; sound.tap(); paint(); });
  const undo = t('annulla', 'Torna indietro', () => {
    const last = paper.undo.pop();
    if (!last) return;
    paper.ctx.drawImage(last.shot, 0, 0); paper.blank = last.blank; paper.dirty = !paper.blank; keepSoon(); paint();
  });
  const fresh = t('piu', 'Foglio nuovo', async () => { if (await paperIsFree()) { await newPaper(); paint(); } });
  const keep = t('si', 'Salva il disegno', async () => {
    keep.disabled = true;
    const d = await saveDrawing();
    paint();
    if (!d) return;
    const news = d.isNew ? reward('disegno', 3) : null;
    sound.good();
    const img = URL.createObjectURL(d.blob);
    const act = await modal({
      title: 'Disegno salvato!', say: 'Disegno salvato!', body: h('div', {}, h('img.big', { src: img, alt: 'Il tuo disegno' }), d.isNew && starsRow(3)),
      actions: [{ label: 'Continua', value: null, main: true, icon: 'matita' }, { label: 'Foglio nuovo', value: 'new', icon: 'piu' }, { label: 'Scarica l’immagine', value: 'png', icon: 'scarica' }]
    });
    URL.revokeObjectURL(img);
    if (act === 'png') { download(d.blob, `disegno-${dayName(d.t)}.png`); toast('Immagine scaricata.'); }
    if (act === 'new') { await newPaper(); paint(); }
    if (news) await news();
  }, '.save');
  tools.append(sizeBtn, stampBtn, rubber, undo, fresh, keep);

  const paint = () => {
    sizeBtn.replaceChildren(h('i.dot.s' + tool.size));
    sizeBtn.setAttribute('aria-label', 'Grandezza: ' + ['piccola', 'media', 'grande'][tool.size]);
    stampBtn.setAttribute('aria-pressed', String(tool.mode === 'stamp'));
    rubber.setAttribute('aria-pressed', String(tool.mode === 'rubber'));
    undo.disabled = !paper.undo.length;
    fresh.disabled = keep.disabled = paper.blank;
    if (tool.mode === 'stamp') paints.replaceChildren(...STAMPS.map(s => h('button.stamp', { 'aria-label': 'Timbro ' + Art.SYMBOLS[s][0], 'aria-pressed': String(tool.stamp === s), onclick: () => { tool.stamp = s; sound.tap(); paint(); } }, art(Art.symbol(s)))));
    else paints.replaceChildren(...COLORS.map(([c, n]) => h('button', { style: { '--c': c }, 'aria-label': 'Colore ' + n, 'aria-pressed': String(tool.mode === 'pen' && tool.color === c), onclick: () => { tool.color = c; tool.mode = 'pen'; sound.tap(); paint(); } })),
      h('button.rainbow', { 'aria-label': 'Colore arcobaleno', 'aria-pressed': String(tool.mode === 'pen' && tool.color === 'rainbow'), onclick: () => { tool.color = 'rainbow'; tool.mode = 'pen'; sound.tap(); paint(); } }));
  };

  /* Ogni dito ha la sua linea */
  const fingers = new Map();
  let gone = false;
  const ctl = new AbortController();
  const stampImgs = {};
  const stampImg = id => (stampImgs[id] ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = Art.url(Art.SYMBOLS[id][2], '0 0 100 100', 400, 400); }));

  setupPaper().then(() => {
    if (gone) return;
    const { canvas, ctx } = paper;
    easel.append(canvas);
    paint();
    const at = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    const on = (ev, fn) => canvas.addEventListener(ev, fn, { signal: ctl.signal });
    const segment = (f, p) => {
      const mid = { x: (f.last.x + p.x) / 2, y: (f.last.y + p.y) / 2 };
      f.hue = (f.hue + Math.hypot(p.x - f.last.x, p.y - f.last.y) * .5) % 360;
      ctx.strokeStyle = tool.mode === 'rubber' ? '#fff' : tool.color === 'rainbow' ? `hsl(${f.hue} 85% 62%)` : tool.color;
      ctx.lineWidth = SIZES[tool.size] * (tool.mode === 'rubber' ? 1.8 : 1);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(f.mid.x, f.mid.y); ctx.quadraticCurveTo(f.last.x, f.last.y, mid.x, mid.y); ctx.stroke();
      f.last = p; f.mid = mid;
    };
    on('pointerdown', async e => {
      if (e.button > 0) return;
      e.preventDefault();
      if (!fingers.size) {
        // Oltre 10 passi si riusa il foglio più vecchio, per non consumare memoria
        const shot = paper.undo.length >= 10 ? paper.undo.shift().shot : h('canvas', { width: W, height: H });
        shot.getContext('2d').drawImage(canvas, 0, 0);
        paper.undo.push({ shot, blank: paper.blank });
      }
      const p = at(e);
      paper.dirty = true; paper.blank = false;
      if (tool.mode === 'stamp') {
        const s = [130, 220, 360][tool.size];
        const img = await stampImg(tool.stamp);
        ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s); sound.tap(); keepSoon();
      } else {
        try { canvas.setPointerCapture(e.pointerId); } catch { /* dito già sollevato */ }
        const f = { last: p, mid: p, hue: Math.random() * 360 };
        fingers.set(e.pointerId, f); segment(f, { x: p.x + .1, y: p.y });
      }
      paint();
    });
    on('pointermove', e => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (all.length ? all : [e]).forEach(x => {
        // L'arcobaleno procede a passi brevi, così i colori sfumano anche nei gesti veloci
        const p = at(x), from = f.last, n = tool.color === 'rainbow' ? Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 12) || 1 : 1;
        for (let i = 1; i <= n; i++) segment(f, { x: from.x + (p.x - from.x) * i / n, y: from.y + (p.y - from.y) * i / n });
      });
    });
    const end = e => { const f = fingers.get(e.pointerId); if (f) { segment(f, f.last); fingers.delete(e.pointerId); keepSoon(); } };
    on('pointerup', end); on('pointercancel', end);
    on('contextmenu', e => e.preventDefault());
  });
  return () => { gone = true; ctl.abort(); if (paper.timer) keepDraft(); };
};

ROUTES.disegni = () => {
  const el = screen('disegno', 'I miei disegni', 'Qui ci sono i tuoi disegni. Toccane uno per vederlo grande.', { back: 'disegno' });
  const wrap = h('div.wrap');
  el.append(wrap);
  let urls = [], gone = false;
  const free = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; };
  const show = async () => {
    let all;
    try { all = await store.all(); } catch { wrap.append(h('p.lead', {}, 'Non riesco ad aprire i disegni. Chiama un grande.')); return; }
    if (gone) return;
    free();
    if (!all.length) { wrap.replaceChildren(h('p.lead', {}, 'Qui compariranno i disegni che salvi.'), btn('Disegna', () => go('disegno'), { main: true, icon: 'matita' })); return; }
    wrap.replaceChildren(h('div.gallery', {}, all.map(d => {
      const src = URL.createObjectURL(d.blob); urls.push(src);
      return h('button', { 'aria-label': 'Disegno di ' + when(d.t), onclick: () => open(d, src) }, h('img', { src, alt: '' }), new Date(d.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }));
    })));
  };
  const open = async (d, src) => {
    const act = await modal({
      title: when(d.t), body: h('img.big', { src, alt: 'Il tuo disegno' }),
      actions: [{ label: 'Chiudi', value: null, main: true }, { label: 'Continua a disegnare', value: 'edit', icon: 'matita' }, { label: 'Scarica l’immagine', value: 'png', icon: 'scarica' }, { label: 'Butta via', value: 'del', icon: 'cestino' }]
    });
    if (act === 'png') { download(d.blob, `disegno-${dayName(d.t)}.png`); toast('Immagine scaricata.'); }
    if (act === 'edit') {
      await setupPaper();
      if (paper.id !== d.id || !paper.dirty) {
        if (!await paperIsFree()) return;
        await paintBlob(d.blob); Object.assign(paper, { id: d.id, dirty: false, blank: false, undo: [] }); await keepDraft();
      }
      go('disegno');
    }
    if (act === 'del' && await confirmDelete('Butto via questo disegno?')) {
      await store.del(d.id);
      await setupPaper();
      if (paper.id === d.id) await newPaper();
      show();
    }
  };
  show();
  return () => { gone = true; free(); };
};

/* ================= Memory ================= */
ROUTES.memory = () => {
  const el = screen('memory', 'Memory', 'Gira due carte. Se sono uguali, restano scoperte! Trova tutte le otto coppie.');
  const board = h('div.board');
  const info = h('p.lead', { 'aria-live': 'polite' });
  el.append(h('div.wrap', {}, info, board, h('div.row', {}, btn('Mescola', () => deal(), { icon: 'mescola' }))));
  let g, up = [], busy = false, turn = 0;
  const keep = () => { try { sessionStorage.setItem(MEMORY_KEY, JSON.stringify(g)); } catch { /* solo comodità */ } };
  const found = () => g.done.filter(Boolean).length / 2;
  const tell = () => { info.textContent = found() ? `Coppie trovate: ${found()} su 8` : 'Trova le carte uguali'; };

  const deal = saved => {
    turn++; up = []; busy = false;
    g = saved || { cards: shuffle(shuffle(STAMP_IDS).slice(0, 8).flatMap(x => [x, x])), done: Array(16).fill(false), moves: 0 };
    keep(); tell();
    board.replaceChildren(...g.cards.map((c, i) => h('button.card' + (g.done[i] ? '.up.done' : ''), { 'aria-label': label(i, g.done[i]), 'data-card': c, onclick: () => flip(i) },
      h('i', {}, h('span.back', {}, art(Art.symbol('stella'))), h('span.front', {}, art(Art.symbol(c)))))));
  };
  const label = (i, open) => `Carta ${i + 1}: ${open ? Art.SYMBOLS[g.cards[i]][0] : 'coperta'}`;
  const set = (i, open) => { board.children[i].classList.toggle('up', open); board.children[i].setAttribute('aria-label', label(i, open)); };

  const flip = async i => {
    if (busy || g.done[i] || up.includes(i)) return;
    sound.tap(); set(i, true); up.push(i);
    if (up.length < 2) return;
    busy = true; g.moves++;
    const [a, b] = up, mine = turn;
    if (g.cards[a] === g.cards[b]) {
      g.done[a] = g.done[b] = true; keep();
      await wait(380); if (mine !== turn) return;
      board.children[a].classList.add('done'); board.children[b].classList.add('done');
      up = []; busy = false; tell(); sound.good();
      if (g.done.every(Boolean)) {
        try { sessionStorage.removeItem(MEMORY_KEY); } catch { /* */ }
        const news = reward('memory', 3);
        await wait(700); if (mine !== turn) return;
        sound.win();
        const again = await modal({ title: 'Le hai trovate tutte!', say: 'Le hai trovate tutte! Che memoria!', body: h('div', {}, starsRow(3), h('p', {}, `In ${g.moves} mosse`)), actions: [{ label: 'Ancora', value: true, main: true, icon: 'ancora' }, { label: 'Torna a casa', value: false, icon: 'casa' }] });
        await news();
        if (mine !== turn) return;
        again ? deal() : go('');
      }
    } else {
      keep(); await wait(1100); if (mine !== turn) return;
      set(a, false); set(b, false); up = []; busy = false;
    }
  };

  let old = null;
  try { old = JSON.parse(sessionStorage.getItem(MEMORY_KEY)); } catch { /* */ }
  const ok = old && Array.isArray(old.cards) && old.cards.length === 16 && old.cards.every(c => STAMP_IDS.includes(c)) && Array.isArray(old.done) && old.done.length === 16 && !old.done.every(Boolean);
  deal(ok ? { cards: old.cards, done: old.done.map(Boolean), moves: num(old.moves) } : null);
  return () => { turn++; };
};

/* ================= Indovina ================= */
ROUTES.indovina = () => {
  let options = [], alive = true;
  const nameOf = id => `${Art.SYMBOLS[id][1]}${Art.SYMBOLS[id][1].endsWith('’') ? '' : ' '}${Art.SYMBOLS[id][0]}`;
  const el = screen('indovina', 'Indovina', () => 'Tocca le nuvole per spostarle. Cosa si nasconde? ' + options.map(nameOf).join(', ') + '?');
  const wrap = h('div.wrap.guess');
  el.append(wrap);
  const ROUNDS = 5;
  let round = 0, deck = [];
  const start = () => { round = 0; deck = shuffle(STAMP_IDS).slice(0, ROUNDS); next(); };
  const next = () => {
    const target = deck[round];
    options = shuffle([target, ...shuffle(STAMP_IDS.filter(x => x !== target)).slice(0, 2)]);
    let solved = false;
    const veil = h('div.veil', {}, Array.from({ length: 9 }, (_, i) => h('button', { 'aria-label': `Sposta la nuvola ${i + 1}`, onclick: e => { sound.tap(); lift(e.currentTarget); } }, art(Art.svg(`<path d="${Art.CLOUD}" fill="#e3f3fd"/>`)))));
    const lift = b => { b.classList.add('off'); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); };
    const pic = h('div.hidden-pic', {}, art(Art.symbol(target)), veil);
    const steps = h('div.steps', { role: 'img', 'aria-label': `Immagine ${round + 1} di ${ROUNDS}` }, deck.map((_, i) => h('i' + (i < round ? '.on' : ''), {}, art(Art.symbol('stella')))));
    const answers = h('div.answers', {}, options.map(o => btn(Art.SYMBOLS[o][0], async e => {
      if (solved) return;
      const b = e.currentTarget;
      if (o !== target) { sound.no(); b.classList.add('shake'); b.disabled = true; toast('Quasi! Sposta un’altra nuvola.'); return; }
      solved = true; hideToast(); sound.good();
      if (canSpeak()) speak('Sì! È ' + nameOf(target));
      b.classList.add('right');
      answers.querySelectorAll('.btn').forEach(x => { x.disabled = true; });
      veil.querySelectorAll('button').forEach(lift);
      steps.children[round].classList.add('on');
      await wait(1700);
      if (!alive) return;
      round++;
      if (round < ROUNDS) { next(); return; }
      const news = reward('indovina', 3);
      sound.win();
      const again = await modal({ title: 'Che occhio!', say: 'Che occhio! Le hai indovinate tutte.', body: h('div', {}, h('div.pic', {}, art(Art.symbol('unicorno'))), h('p', {}, 'Le hai indovinate tutte.'), starsRow(3)), actions: [{ label: 'Ancora', value: true, main: true, icon: 'ancora' }, { label: 'Torna a casa', value: false, icon: 'casa' }] });
      await news();
      if (alive) again ? start() : go('');
    })));
    wrap.replaceChildren(steps, pic, answers);
    wrap.dataset.target = target;
  };
  start();
  return () => { alive = false; };
};

/* ================= Acchiappa le stelline ================= */
ROUTES.stelline = () => {
  const el = screen('stelline', 'Acchiappa le stelline', 'Muovi l’unicorno con il dito e prendi le stelline che cadono. La luna vale tre!', { cls: '.fit' });
  const LENGTH = 40;
  const meter = h('i'), sky = h('div.sky'), canvas = h('canvas', { role: 'img', 'aria-label': 'Cielo con le stelline che cadono' }), c = canvas.getContext('2d');
  const img = (inner, box) => { const i = new Image(); i.src = Art.url(inner, box || '0 0 100 100', 300, 300); return i; };
  const pics = { stella: img(Art.SYMBOLS.stella[2]), luna: img(Art.SYMBOLS.luna[2]), me: img(Art.unicornBody, '0 0 200 200') };
  const twinkle = Array.from({ length: 34 }, () => [Math.random(), Math.random() * .8, 1 + Math.random() * 2]);
  let w = 0, hh = 0, x = .5, goal = .5, face = 1, items = [], pops = [], left = LENGTH, caught = 0, playing = false, last = 0, nextIn = 0, raf = 0, alive = true;
  const keys = new Set();
  const start = h('div.start', {}, h('p.lead', {}, 'Muovi l’unicorno con il dito e prendi le stelline!'), btn('Inizia', () => { begin(); }, { main: true }));
  el.append(h('div.meter', {}, meter), sky); sky.append(canvas, start);
  meter.parentElement.style.width = 'calc(100% - 2rem)'; meter.parentElement.style.alignSelf = 'center';

  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = sky.clientWidth; hh = sky.clientHeight; canvas.width = w * d; canvas.height = hh * d; c.setTransform(d, 0, 0, d, 0, 0); if (!playing) draw(); };
  const me = () => Math.min(130, Math.max(84, hh * .24));
  const begin = () => { start.hidden = true; items = []; pops = []; left = LENGTH; caught = 0; nextIn = 0; playing = true; last = 0; sound.good(); raf = requestAnimationFrame(loop); };

  function draw() {
    c.clearRect(0, 0, w, hh);
    c.fillStyle = '#8d7bd0';
    twinkle.forEach(([a, b, r]) => { c.beginPath(); c.arc(a * w, b * hh, r, 0, 7); c.fill(); });
    c.fillStyle = '#6f5bb5'; c.beginPath(); c.ellipse(w * .25, hh + 30, w * .6, 80, 0, 0, 7); c.fill();
    c.fillStyle = '#8c76d0'; c.beginPath(); c.ellipse(w * .8, hh + 34, w * .7, 74, 0, 0, 7); c.fill();
    items.forEach(i => { c.save(); c.translate(i.x * w, i.y); c.rotate(Math.sin(i.a) * .3); c.drawImage(pics[i.k], -i.s / 2, -i.s / 2, i.s, i.s); c.restore(); });
    const s = me();
    c.save(); c.translate(x * w, hh - 14); c.scale(face, 1); c.drawImage(pics.me, -s / 2, -s, s, s); c.restore();
    c.textAlign = 'center'; c.font = '800 34px Grandstander, sans-serif'; c.fillStyle = '#ffe08a';
    pops.forEach(p => { c.globalAlpha = Math.max(0, 1 - p.t); c.fillText('+' + p.n, p.x, p.y - p.t * 50); });
    c.globalAlpha = 1;
    if (playing) { c.fillStyle = '#fff'; c.font = '800 44px Grandstander, sans-serif'; c.fillText(String(caught), w / 2, 56); }
  }

  function loop(now) {
    if (!playing || !alive) return;
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now; left -= dt; nextIn -= dt;
    if (keys.has('ArrowLeft')) goal -= dt * .9;
    if (keys.has('ArrowRight')) goal += dt * .9;
    goal = Math.min(.92, Math.max(.08, goal));
    const dx = (goal - x) * Math.min(1, dt * 12);
    if (Math.abs(dx) * w > .6) face = dx > 0 ? 1 : -1;
    x += dx;
    if (nextIn <= 0 && left > 2.5) { const moon = Math.random() < .12; items.push({ k: moon ? 'luna' : 'stella', x: .1 + Math.random() * .8, y: -30, a: Math.random() * 6, s: moon ? 62 : 52, v: hh * (.2 + Math.random() * .12) }); nextIn = .62 + Math.random() * .4; }
    const s = me();
    items = items.filter(i => {
      i.y += i.v * dt; i.a += dt * 3;
      if (i.y > hh - 14 - s && i.y < hh - 10 && Math.abs(i.x - x) * w < s * .5 + 14) {
        const n = i.k === 'luna' ? 3 : 1; caught += n; canvas.dataset.caught = caught; pops.push({ x: i.x * w, y: i.y, n, t: 0 }); sound.star(); return false;
      }
      return i.y < hh + 40;
    });
    pops = pops.filter(p => (p.t += dt * 1.3) < 1);
    meter.style.transform = `scaleX(${Math.max(0, left / LENGTH)})`;
    draw();
    if (left > 0) raf = requestAnimationFrame(loop); else finish();
  }

  async function finish() {
    playing = false;
    if (!caught) { start.hidden = false; toast('Prova a stare sotto le stelline!'); draw(); return; }
    const news = reward('stelline', 3);
    sound.win();
    const again = await modal({ title: `Ne hai prese ${caught}!`, say: `Ne hai prese ${caught}! Bravissima!`, body: h('div', {}, h('div.pic', {}, art(Art.place('stelline'))), starsRow(3)), actions: [{ label: 'Ancora', value: true, main: true, icon: 'ancora' }, { label: 'Torna a casa', value: false, icon: 'casa' }] });
    await news();
    if (alive) again ? begin() : go('');
  }

  const ctl = new AbortController(), { signal } = ctl;
  const move = e => { const r = canvas.getBoundingClientRect(); goal = (e.clientX - r.left) / r.width; };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* */ } move(e); }, { signal });
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || playing) move(e); }, { signal });
  addEventListener('keydown', e => { if (playing && /^Arrow(Left|Right)$/.test(e.key)) { keys.add(e.key); e.preventDefault(); } }, { signal });
  addEventListener('keyup', e => keys.delete(e.key), { signal });
  // Schermo spento o altra app: il gioco aspetta
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); keys.clear(); if (!document.hidden && playing) { last = 0; raf = requestAnimationFrame(loop); } }, { signal });
  const ro = new ResizeObserver(size); ro.observe(sky);
  Promise.all(Object.values(pics).map(i => i.decode().catch(() => {}))).then(() => { if (alive && !playing) draw(); });
  return () => { alive = playing = false; cancelAnimationFrame(raf); ctl.abort(); ro.disconnect(); };
};

/* ================= Tesori ================= */
ROUTES.tesori = () => {
  const next = GROWTH.find(g => state.stars < g[0]);
  const el = screen('tesori', 'I miei tesori', () => `Hai ${state.stars} stelline e ${state.badges.length} medaglie.` + (next ? ` Ancora ${next[0] - state.stars} stelline e il tuo mondo cresce.` : ''));
  const prev = next ? (GROWTH[GROWTH.indexOf(next) - 1] || [0])[0] : 0;
  el.append(h('div.wrap', {},
    next ? h('p.lead', {}, `Ancora ${next[0] - state.stars} stelline e nel tuo mondo spunta una sorpresa!`) : h('p.lead', {}, 'Il tuo mondo è tutto fiorito!'),
    next && h('div.grow-bar', { role: 'progressbar', 'aria-label': 'Prossima sorpresa', 'aria-valuemin': '0', 'aria-valuemax': String(next[0] - prev), 'aria-valuenow': String(state.stars - prev) }, h('i', { style: { width: `${100 * (state.stars - prev) / (next[0] - prev)}%` } })),
    h('h2', {}, 'Le medaglie'),
    h('ul.grid2', {}, Object.entries(BADGES).map(([id, [sym, name, how]]) => { const won = state.badges.includes(id); return h('li', {}, art(Art.medal(sym, won)), h('b', {}, name), won ? 'Conquistata!' : how); }))));
};

/* ================= Per i grandi ================= */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; document.querySelectorAll('[data-install]').forEach(b => { b.hidden = false; }); });

ROUTES.grandi = () => {
  const el = screen('grandi', 'Per i grandi', null, { cls: '.normale' });
  const wrap = h('div.wrap');
  el.append(wrap);
  const a = 6 + Math.floor(Math.random() * 4), b = 3 + Math.floor(Math.random() * 6);
  const input = h('input', { inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Risultato', maxlength: '3' });
  const wrong = h('p', { role: 'status' });
  const enter = () => { if (+input.value === a * b) adults(wrap); else { wrong.textContent = 'Non è giusto, riprova.'; input.value = ''; input.focus(); } };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') enter(); });
  wrap.append(h('section.gate', {}, h('h2', {}, `Quanto fa ${a} × ${b}?`), h('p', {}, 'Questa parte serve a mamma e papà.'), input, btn('Entra', enter), wrong));
};

function adults(wrap) {
  const toggle = (key, label) => { const i = h('input', { type: 'checkbox', checked: state.settings[key], onchange: () => { state.settings[key] = i.checked; save(); document.body.classList.toggle('caps', state.settings.caps); } }); return h('label.switch', {}, i, label); };
  const level = (game, label, names) => { const s = h('select', { onchange: () => { state.levels[game] = +s.value; save(); } }, names.map((n, i) => h('option', { value: String(i + 1) }, `${i + 1}. ${n}`))); s.value = String(state.levels[game]); return h('label.level', {}, label, s); };
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'File della copia', onchange: () => { if (file.files[0]) restore(file.files[0]); file.value = ''; } });
  const standalone = matchMedia('(display-mode: standalone)').matches;
  const kept = h('p', {});
  navigator.storage?.persisted?.().then(p => { kept.textContent = p ? 'Il browser ha promesso di non cancellare da solo questi dati per fare spazio.' : 'Se il telefono resta senza spazio, il browser potrebbe cancellare questi dati: conviene fare una copia ogni tanto.'; }).catch(() => {});
  wrap.replaceChildren(
    h('section', {}, h('h2', {}, 'Dove finiscono i contenuti'),
      h('p', {}, 'Diario, emozioni e disegni restano solo in questo browser, su questo dispositivo. Non ci sono account, server, pubblicità o statistiche.'),
      h('p', {}, h('b', {}, 'Se cancelli i dati del browser o del sito, perdi tutto.'), ' Lo stesso può succedere disinstallando l’app o cambiando telefono. In una finestra in incognito i contenuti spariscono alla chiusura.'),
      kept,
      h('p', {}, 'Il lucchetto del diario tiene lontani i curiosi, ma non cifra i testi: chi usa questo telefono con competenza può leggerli.')),
    h('section', {}, h('h2', {}, 'Copia di sicurezza'),
      h('p', {}, 'La copia è un unico file con testi, disegni e stelline. Non è protetta da password: conservala in un posto tuo.'),
      btn('Salva una copia', backup, { icon: 'scarica' }),
      btn('Ripristina da una copia', () => file.click(), { icon: 'ancora' }), file),
    h('section', {}, h('h2', {}, 'Impostazioni'),
      toggle('caps', 'Scritte in stampatello maiuscolo'), toggle('sound', 'Suoni'), toggle('voice', 'Voce che legge le scritte'),
      !voice() && h('p', {}, 'Su questo dispositivo non c’è una voce italiana installata, quindi il pulsante della voce resta nascosto. Su Android si aggiunge da Impostazioni, cercando “sintesi vocale”.'),
      level('numeri', 'Difficoltà di Numeri', ['Contare fino a 5', 'Contare fino a 10', 'Somme fino a 5', 'Somme fino a 10', 'Sottrazioni fino a 10', 'Somme e sottrazioni fino a 20']),
      level('parole', 'Difficoltà di Parole', ['Sillabe', 'Lettere, parole corte', 'Lettere, parole lunghe', 'Lettere con intruse']),
      h('p', {}, 'La difficoltà si regola da sola in base alle risposte.'),
      state.lock && btn('Togli il lucchetto dimenticato', e => { state.lock = null; save(); e.currentTarget.remove(); toast('Lucchetto tolto.'); }, { icon: 'lucchetto' })),
    !standalone && h('section', {}, h('h2', {}, 'Mettere l’app nella schermata Home'),
      h('button.btn', { 'data-install': '', hidden: !installPrompt, onclick: async e => { const b = e.currentTarget; await installPrompt?.prompt(); installPrompt = null; b.hidden = true; } }, 'Installa l’app'),
      h('ol', {}, h('li', {}, 'Apri questa pagina con Chrome.'), h('li', {}, 'Tocca i tre puntini in alto a destra.'), h('li', {}, 'Scegli “Aggiungi a schermata Home”, poi “Installa”.'))),
    h('section', {}, h('h2', {}, 'Ricominciare da capo'), h('p', {}, 'Cancella diario, emozioni, disegni, stelline e medaglie da questo dispositivo.'),
      btn('Cancella tutto', async () => {
        if (!await modal({ title: 'Cancellare tutto?', body: h('p', {}, 'Non si può annullare. Se vuoi conservare qualcosa, prima salva una copia.'), actions: [{ label: 'No, torna indietro', value: null, main: true }, { label: 'Sì, cancella tutto', value: true, icon: 'cestino' }] })) return;
        try { await store.clear(); } catch { toast('Non riesco a cancellare i disegni. Riprova.'); return; }
        state = clean({ settings: state.settings }); save();
        try { sessionStorage.removeItem(MEMORY_KEY); localStorage.removeItem(KEY + ':illeggibile'); } catch { /* */ }
        paper.ready = null; paper.undo = []; paper.id = null; paper.dirty = false; paper.blank = true; clearTimeout(paper.timer); paper.timer = 0;
        toast('Tutto cancellato.'); go('');
      }, { cls: '.danger', icon: 'cestino' })));
  scrollTo(0, 0);
}

const blobToUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
function urlToBlob(u) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(u);
  if (!m) throw new Error('immagine non valida');
  return new Blob([Uint8Array.from(atob(m[1]), ch => ch.charCodeAt(0))], { type: 'image/png' });
}

async function backup() {
  try {
    const drawings = await Promise.all((await store.all()).map(async d => ({ id: d.id, t: d.t, png: await blobToUrl(d.blob) })));
    download(new Blob([JSON.stringify({ app: 'il-mio-mondo-segreto', v: 1, stato: state, disegni: drawings })], { type: 'application/json' }), `mondo-segreto-copia-${dayName(Date.now())}.json`);
    toast('Copia salvata tra i download.');
  } catch { toast('Non riesco a preparare la copia. Riprova.'); }
}

async function restore(file) {
  let next, drawings;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'il-mio-mondo-segreto' || !data.stato || !Array.isArray(data.disegni)) throw new Error('formato');
    next = clean(data.stato);
    drawings = data.disegni.map(d => ({ id: str(d.id, 40) || uid(), t: time(d.t), blob: urlToBlob(d.png) })).filter(d => d.id !== 'bozza');
    await Promise.all(drawings.map(async d => (await createImageBitmap(d.blob)).close()));
  } catch { toast('Questo file non è una copia valida. Non ho cambiato niente.'); return; }
  if (!await modal({ title: 'Ripristinare la copia?', body: h('p', {}, `Contiene ${next.pages.length} pagine, ${next.emotions.length} emozioni e ${drawings.length} disegni. Prenderà il posto di tutto quello che c’è adesso.`), actions: [{ label: 'Sì, ripristina', value: true, main: true }, { label: 'No', value: null }] })) return;
  try {
    await setupPaper(); clearTimeout(paper.timer); paper.timer = 0;
    // Un'unica transazione: o entra tutto, o resta tutto com'era
    await store.run('readwrite', s => { s.clear(); drawings.forEach(d => s.put(d)); });
    state = next;
    if (!save()) return;
    await newPaper();
    toast('Copia ripristinata.'); go('');
  } catch { toast('Ripristino non riuscito.'); }
}

/* ================= Avvio ================= */
addEventListener('hashchange', render);
render();
// Chiede al browser di non eliminare i dati quando lo spazio scarseggia
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
