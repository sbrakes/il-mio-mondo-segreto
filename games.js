/* I tre giochi per imparare: Numeri, Forme e Parole.
   Usa gli strumenti di app.js (h, art, btn, modal, reward…) e va caricato prima di lui. */
'use strict';

const ROUTES = {}; // tutte le schermate, completate da app.js
const LEVELS = { numeri: 6, parole: 4 };

/* Pochi errori: si sale. Tanti errori: si scende, senza dirlo alla bambina. */
function adapt(game, errors) {
  if (errors <= 1) state.levels[game] = Math.min(LEVELS[game], state.levels[game] + 1);
  else if (errors >= 4) state.levels[game] = Math.max(1, state.levels[game] - 1);
}

/* Finale comune: true = ancora, false = casa */
async function gameEnd(place, title, text) {
  const news = reward(place, 3);
  sound.win();
  const again = await modal({
    title, say: title + ' ' + text, body: h('div', {}, h('div.pic', {}, art(Art.symbol('unicorno'))), h('p', {}, text), starsRow(3)),
    actions: [{ label: 'Ancora', value: true, main: true, icon: 'ancora' }, { label: 'Torna a casa', value: false, icon: 'casa' }]
  });
  await news();
  return again;
}
const progress = (n, total) => h('div.steps', { role: 'img', 'aria-label': `Prova ${n + 1} di ${total}` }, Array.from({ length: total }, (_, i) => h('i' + (i < n ? '.on' : ''), {}, art(Art.symbol('stella')))));

/* ================= Numeri ================= */
const COUNTABLE = { mela: 'Quante mele', stella: 'Quante stelle', farfalla: 'Quante farfalle', fiore: 'Quanti fiori', pesce: 'Quanti pesci', gelato: 'Quanti gelati', cuore: 'Quanti cuori', fungo: 'Quanti funghi' };
const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

/* 1 conta fino a 5 · 2 conta fino a 10 · 3 somme fino a 5 · 4 somme fino a 10
   5 sottrazioni fino a 10 · 6 somme e sottrazioni fino a 20 */
function makeSum(level) {
  if (level <= 2) { const a = level === 1 ? between(1, 5) : between(4, 10); return { op: '', a, b: 0, result: a }; }
  const minus = level === 5 || (level === 6 && Math.random() < .5);
  const max = level === 3 ? 5 : level === 6 ? 20 : 10;
  if (minus) { const a = between(level === 6 ? 11 : 3, max), b = between(1, Math.min(a - 1, 9)); return { op: '−', a, b, result: a - b }; }
  const result = between(level === 6 ? 11 : level === 4 ? 5 : 2, max);
  const a = between(Math.max(1, result - 10), Math.min(10, result - 1));
  return { op: '+', a, b: result - a, result };
}
function numberChoices(n) {
  const near = shuffle([n - 2, n - 1, n + 1, n + 2].filter(x => x >= 0 && x <= 20)).slice(0, 2);
  return [n, ...near].sort((a, b) => a - b);
}

ROUTES.numeri = () => {
  let alive = true, ask = '';
  const el = screen('numeri', 'Numeri', () => ask + ' Tocca i disegni per contarli, poi tocca il numero giusto.');
  const wrap = h('div.wrap'); el.append(wrap);
  const ROUNDS = 5;
  let round, errors, before;
  const start = () => { round = errors = 0; before = ''; next(); };
  const next = () => {
    let q; do q = makeSum(state.levels.numeri); while (JSON.stringify(q) === before);
    before = JSON.stringify(q);
    const sym = pick(Object.keys(COUNTABLE)), how = COUNTABLE[sym];
    ask = q.op === '+' ? `${how} in tutto?` : q.op ? `${q.b === 1 ? 'Uno va' : q.b + ' vanno'} via. ${how} restano?` : `${how} ci sono?`;
    let count = 0, solved = false;
    // Toccare un disegno lo conta: resta il numero sopra
    const thing = gone => h('button.thing' + (gone ? '.gone' : ''), { disabled: gone, 'aria-label': gone ? 'Andato via' : Art.SYMBOLS[sym][0], onclick: e => {
      const b = e.currentTarget;
      if (b.dataset.n) return;
      b.dataset.n = ++count; b.setAttribute('aria-label', String(count)); b.append(h('b', {}, String(count)));
      sound.tap(); if (canSpeak()) speak(String(count));
    } }, art(Art.symbol(sym)));
    const group = (n, gone = 0) => h('div.group', {}, Array.from({ length: n }, (_, i) => thing(i >= n - gone)));
    const answers = h('div.numbers', {}, numberChoices(q.result).map(n => h('button.btn', { onclick: async e => {
      if (solved) return;
      const b = e.currentTarget;
      if (n !== q.result) { errors++; sound.no(); b.classList.add('shake'); b.disabled = true; toast('Quasi! Tocca i disegni per contarli.'); return; }
      solved = true; hideToast(); sound.good(); b.classList.add('right');
      answers.querySelectorAll('button').forEach(x => { x.disabled = true; });
      if (sum) sum.lastElementChild.textContent = q.result;
      if (canSpeak()) speak(q.op ? `${q.a} ${q.op === '+' ? 'più' : 'meno'} ${q.b} fa ${q.result}` : `Sì, sono ${q.result}`);
      steps.children[round].classList.add('on');
      await wait(1700);
      if (!alive) return;
      if (++round < ROUNDS) { next(); return; }
      adapt('numeri', errors);
      const again = await gameEnd('numeri', 'Che brava con i numeri!', 'Hai finito tutte le prove.');
      if (alive) again ? start() : go('');
    } }, String(n))));
    const sum = q.op && h('p.sum', {}, h('span', {}, String(q.a)), h('span', {}, q.op), h('span', {}, String(q.b)), h('span', {}, '='), h('b', {}, '?'));
    const steps = progress(round, ROUNDS);
    wrap.replaceChildren(...[steps, h('p.lead', {}, ask),
      h('div.groups', {}, q.op === '+' ? [group(q.a), h('b.op', { 'aria-hidden': 'true' }, '+'), group(q.b)] : group(q.a, q.b)), sum, answers].filter(Boolean));
    Object.assign(wrap.dataset, { result: q.result, op: q.op });
  };
  start();
  return () => { alive = false; };
};

/* ================= Forme ================= */
const SHAPES = {
  cerchio: ['cerchio', 'cerchi', 'Il cerchio è tutto tondo.'], quadrato: ['quadrato', 'quadrati', 'Il quadrato ha quattro lati uguali.'],
  triangolo: ['triangolo', 'triangoli', 'Il triangolo ha tre lati.'], rettangolo: ['rettangolo', 'rettangoli', 'Il rettangolo ha due lati lunghi e due corti.'],
  rombo: ['rombo', 'rombi', 'Il rombo ha quattro lati uguali e sta in punta.'], semicerchio: ['semicerchio', 'semicerchi', 'Il semicerchio è mezzo cerchio.']
};
/* Ogni pezzo: forma, centro x y, larghezza, altezza, colore, rotazione */
const PUZZLES = [
  ['gelato', [['triangolo', 150, 218, 120, 130, '#e6a75c', 180], ['cerchio', 110, 122, 84, 84, '#9be0c4'], ['cerchio', 190, 122, 84, 84, '#ff9fb2'], ['cerchio', 150, 72, 84, 84, '#ffe08a'], ['cerchio', 150, 22, 34, 34, '#d8345f']]],
  ['casa', [['quadrato', 150, 212, 130, 130, '#ffe08a'], ['triangolo', 150, 101, 180, 88, '#f2607f'], ['rettangolo', 150, 244, 40, 66, '#9c7fd6'], ['cerchio', 114, 180, 38, 38, '#5fa8e0'], ['cerchio', 186, 180, 38, 38, '#5fa8e0'], ['cerchio', 42, 42, 60, 60, '#ffcb47']]],
  ['barca', [['semicerchio', 150, 235, 210, 105, '#b5683c', 180], ['rettangolo', 150, 112, 22, 140, '#8a5a3b'], ['triangolo', 215, 118, 96, 120, '#ff8fa8'], ['triangolo', 96, 132, 76, 92, '#ffcb47'], ['cerchio', 40, 40, 58, 58, '#ffb84d']]],
  ['razzo', [['rettangolo', 150, 160, 84, 130, '#cbb7f2'], ['triangolo', 150, 58, 84, 72, '#f2607f'], ['triangolo', 82, 196, 50, 62, '#ffb84d'], ['triangolo', 218, 196, 50, 62, '#ffb84d'], ['cerchio', 150, 142, 50, 50, '#5fc3d9'], ['triangolo', 150, 260, 56, 60, '#ff7f2a', 180], ['rombo', 46, 70, 44, 60, '#ffcb47']]],
  ['pesce', [['rombo', 128, 160, 190, 130, '#5fc3d9'], ['triangolo', 246, 160, 100, 80, '#ffb84d', 270], ['semicerchio', 128, 78, 84, 42, '#ffb84d'], ['cerchio', 88, 152, 34, 34, '#e2d6fb'], ['cerchio', 40, 74, 46, 46, '#a9d8f5'], ['cerchio', 74, 28, 34, 34, '#a9d8f5']]],
  ['castello', [['quadrato', 150, 222, 116, 116, '#e2d6fb'], ['rettangolo', 64, 200, 58, 160, '#cbb7f2'], ['rettangolo', 236, 200, 58, 160, '#cbb7f2'], ['triangolo', 64, 86, 84, 66, '#ff8fa8'], ['triangolo', 236, 86, 84, 66, '#ff8fa8'], ['rettangolo', 150, 248, 40, 62, '#43285b'], ['rombo', 150, 128, 44, 64, '#ffcb47']]],
  ['treno', [['quadrato', 82, 158, 100, 100, '#f2607f'], ['rettangolo', 204, 176, 140, 64, '#7fd1ae'], ['quadrato', 82, 146, 44, 44, '#c9ecf7'], ['rettangolo', 240, 114, 34, 56, '#9c7fd6'], ['cerchio', 72, 240, 60, 60, '#8c76d0'], ['cerchio', 150, 240, 60, 60, '#8c76d0'], ['cerchio', 228, 240, 60, 60, '#8c76d0'], ['cerchio', 246, 50, 50, 50, '#a9d8f5']]]
];
const outline = (k, w, hh) => ({
  cerchio: `<circle r="${w / 2}"/>`, quadrato: `<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="3"/>`, rettangolo: `<rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="3"/>`,
  triangolo: `<path d="M0 ${-hh / 2} L${w / 2} ${hh / 2} H${-w / 2} Z"/>`, rombo: `<path d="M0 ${-hh / 2} L${w / 2} 0 L0 ${hh / 2} L${-w / 2} 0 Z"/>`,
  semicerchio: `<path d="M${-w / 2} ${hh / 2} A${w / 2} ${hh} 0 0 1 ${w / 2} ${hh / 2} Z"/>`
})[k];

ROUTES.forme = () => {
  let alive = true, help = '', drop = null;
  const el = screen('forme', 'Forme', () => help);
  const wrap = h('div.wrap.shapes'); el.append(wrap);

  const start = () => {
    const [name, parts] = PUZZLES[state.puzzle % PUZZLES.length];
    const pieces = parts.map(([k, x, y, w, hh, c, r = 0]) => ({ k, x, y, w, h: hh, c, r }));
    const same = (a, b) => a.k === b.k && a.w === b.w && a.h === b.h && a.r === b.r;
    help = 'Trascina ogni forma al suo posto.';
    const say = h('p.lead', { 'aria-live': 'polite' }, 'Trascina ogni forma al suo posto');
    const tell = (t, aloud = true) => { say.textContent = t; if (aloud && canSpeak()) speak(t); };
    const board = art(`<svg class="puzzle" viewBox="0 0 300 300" role="group" aria-label="Figura da costruire">${pieces.map((p, i) => `<g data-slot="${i}" tabindex="0" role="button" aria-label="Posto vuoto ${i + 1}" transform="translate(${p.x} ${p.y}) rotate(${p.r})" class="slot">${outline(p.k, p.w, p.h)}</g>`).join('')}</svg>`);
    const slots = [...board.children];
    const tray = h('div.shape-tray');
    let chosen = null, finding = null;

    /* Mette il pezzo del vassoio nel posto s. Dice se ci sta. */
    const place = (item, s) => {
      const p = item.piece, q = pieces[s];
      if (q.done) return false;
      if (!same(p, q)) {
        sound.no();
        tell(p.k === q.k ? `Sì, è un ${p.k}, ma questo posto ha un’altra misura.` : `Qui non ci sta. ${SHAPES[p.k][2]}`);
        return false;
      }
      q.done = true; choose(null); item.remove(); sound.good();
      slots[s].setAttribute('class', 'placed'); slots[s].setAttribute('fill', p.c); slots[s].setAttribute('aria-label', p.k);
      tell(SHAPES[p.k][2]);
      if (pieces.every(x => x.done)) setTimeout(() => alive && find(), 1500);
      return true;
    };
    const choose = item => { chosen = item; [...tray.children].forEach(b => b.setAttribute('aria-pressed', String(b === item))); };

    /* Figura finita: ora si cercano le forme */
    const find = () => {
      const kinds = [...new Set(pieces.map(p => p.k))].filter(k => k !== 'rettangolo');
      const n = k => pieces.filter(p => p.k === k).length;
      const k = kinds.sort((a, b) => n(b) - n(a))[0];
      finding = { k, left: n(k) };
      help = `Tocca tutti i ${SHAPES[k][1]}. Sono ${finding.left}.`;
      wrap.dataset.find = k;
      tray.replaceChildren(h('p.lead', {}, `Bella! Hai costruito ${{ casa: 'una casa', barca: 'una barca' }[name] || 'un ' + name}.`));
      tell(`Ora tocca tutti i ${SHAPES[k][1]}!`);
    };
    const touch = async s => {
      if (!finding) {
        if (chosen) place(chosen, s); else if (!pieces[s].done) toast('Prima scegli una forma qui sotto.');
        return;
      }
      const p = pieces[s];
      if (p.found || !finding.left) return;
      if (p.k !== finding.k) { sound.no(); tell(`Questo è un ${p.k}. ${SHAPES[p.k][2]}`); return; }
      p.found = true; finding.left--; sound.star(); slots[s].setAttribute('class', 'placed found');
      if (finding.left) { tell(`Sì! Ne mancano ${finding.left}.`.replace('Ne mancano 1', 'Ne manca 1')); return; }
      tell('Li hai trovati tutti!');
      await wait(1200); if (!alive) return;
      state.puzzle = (state.puzzle + 1) % PUZZLES.length;
      const again = await gameEnd('forme', 'Che costruttrice!', 'La prossima figura ti aspetta.');
      if (alive) again ? start() : go('');
    };
    slots.forEach((g, i) => { g.addEventListener('click', () => touch(i)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touch(i); } }); });

    for (const p of shuffle(pieces)) {
      const turned = p.r % 180 ? [p.h, p.w] : [p.w, p.h];
      const draw = () => art(`<svg viewBox="${-turned[0] / 2 - 2} ${-turned[1] / 2 - 2} ${turned[0] + 4} ${turned[1] + 4}" aria-hidden="true"><g fill="${p.c}" transform="rotate(${p.r})">${outline(p.k, p.w, p.h)}</g></svg>`);
      const pic = draw(); pic.style.width = `${turned[0] * .42 + 4}px`;
      const item = h('button.piece', { 'aria-label': `${p.k}`, 'aria-pressed': 'false', 'data-kind': p.k }, pic);
      item.piece = p;
      // Trascinare con il dito, oppure toccare la forma e poi il suo posto
      item.addEventListener('pointerdown', e => {
        if (drop || e.button > 0) return;
        const from = { x: e.clientX, y: e.clientY }, id = e.pointerId;
        let ghost = null;
        const scale = board.getBoundingClientRect().width / 300;
        const move = ev => {
          if (ev.pointerId !== id) return;
          if (!ghost && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 8) {
            ghost = h('div.ghost', { style: { width: `${(turned[0] + 4) * scale}px` } }, draw());
            document.body.append(ghost); item.classList.add('lifted');
          }
          // Sul tocco il pezzo sta un po' sopra il dito, così si vede
          if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY - (ev.pointerType === 'touch' ? 34 : 0) + 'px'; }
        };
        const end = ev => {
          if (ev && ev.pointerId !== id) return;
          drop?.abort(); drop = null; item.classList.remove('lifted');
          if (!ghost) return;
          ghost.remove(); item.skipClick = true; setTimeout(() => { item.skipClick = false; }, 60);
          if (!ev || ev.type !== 'pointerup') return;
          const r = board.getBoundingClientRect();
          const x = (ev.clientX - r.left) / scale, y = (ev.clientY - (ev.pointerType === 'touch' ? 34 : 0) - r.top) / scale;
          const near = pieces.map((q, i) => ({ i, q, d: Math.hypot(q.x - x, q.y - y) })).filter(o => !o.q.done).sort((a, b) => a.d - b.d);
          const fits = near.find(o => same(o.q, p) && o.d < 55);
          if (fits) place(item, fits.i); else if (near[0] && near[0].d < 45) place(item, near[0].i);
        };
        drop = new AbortController(); drop.end = end;
        const o = { signal: drop.signal };
        addEventListener('pointermove', move, o); addEventListener('pointerup', end, o); addEventListener('pointercancel', end, o);
      });
      item.addEventListener('click', () => { if (!item.skipClick) { sound.tap(); choose(chosen === item ? null : item); } });
      tray.append(item);
    }
    delete wrap.dataset.find;
    wrap.replaceChildren(say, board, tray);
  };
  start();
  return () => { alive = false; drop?.end(); };
};

/* ================= Parole ================= */
const SYLLABLES = {
  unicorno: 'u-ni-cor-no', stella: 'stel-la', luna: 'lu-na', cuore: 'cuo-re', arcobaleno: 'ar-co-ba-le-no', nuvola: 'nu-vo-la', sole: 'so-le', fiore: 'fio-re', fungo: 'fun-go',
  farfalla: 'far-fal-la', gelato: 'ge-la-to', dolcetto: 'dol-cet-to', castello: 'ca-stel-lo', corona: 'co-ro-na', gatto: 'gat-to', coniglio: 'co-ni-glio', pesce: 'pe-sce', mela: 'me-la',
  casa: 'ca-sa', albero: 'al-be-ro', barca: 'bar-ca', lumaca: 'lu-ma-ca'
};
/* Lettere in stampatello, un tratto alla volta, in un riquadro 100×120 */
const LETTERS = {
  a: ['M50 10 L15 110', 'M50 10 L85 110', 'M28 74 H72'], b: ['M25 10 V110', 'M25 10 H50 C82 10 82 56 50 56 H25', 'M25 56 H54 C92 56 92 110 54 110 H25'], c: ['M82 28 C66 2 18 2 18 60 C18 118 66 118 82 92'],
  d: ['M25 10 V110', 'M25 10 H42 C98 10 98 110 42 110 H25'], e: ['M25 10 V110', 'M25 10 H78', 'M25 58 H68', 'M25 110 H78'], f: ['M25 10 V110', 'M25 10 H78', 'M25 58 H68'],
  g: ['M82 28 C66 2 18 2 18 60 C18 122 82 122 82 66', 'M54 66 H82'], i: ['M50 10 V110'], l: ['M28 10 V110 H76'], m: ['M16 10 V110', 'M16 10 L50 68 L84 10 V110'], n: ['M22 10 V110', 'M22 10 L78 110 V10'],
  o: ['M50 10 C4 10 4 110 50 110 C96 110 96 10 50 10'], p: ['M25 10 V110', 'M25 10 H50 C88 10 88 62 50 62 H25'], r: ['M25 10 V110', 'M25 10 H50 C88 10 88 62 50 62 H25', 'M48 62 L80 110'],
  s: ['M78 26 C66 2 22 2 22 34 C22 66 80 52 80 86 C80 118 28 118 20 92'], t: ['M14 10 H86', 'M50 10 V110'], u: ['M20 10 V70 C20 124 80 124 80 70 V10'], v: ['M16 10 L50 110 L84 10']
};

ROUTES.parole = () => {
  let alive = true, help = '';
  const el = screen('parole', 'Parole', () => help);
  const wrap = h('div.wrap'); el.append(wrap);
  const PLAN = ['leggi', 'componi', 'ricalca', 'componi', 'leggi'];
  let round, errors, used;
  const words = Object.keys(SYLLABLES);
  /* 1 sillabe · 2 lettere, parole corte · 3 lettere, parole lunghe · 4 anche lettere intruse */
  const suits = w => { const l = state.levels.parole, n = SYLLABLES[w].split('-').length; return l === 1 ? n === 2 : l === 2 ? w.length <= 5 : w.length >= 5 && w.length <= 8; };
  const start = () => { round = errors = 0; used = []; next(); };
  const next = () => {
    let free = words.filter(x => suits(x) && !used.includes(x));
    if (!free.length) { used = []; free = words.filter(suits); }
    const w = pick(free);
    used.push(w);
    const steps = progress(round, PLAN.length);
    const done = async (text, still = 1700) => {
      hideToast(); sound.good(); if (canSpeak()) speak(text);
      steps.children[round].classList.add('on');
      await wait(still); if (!alive) return;
      if (++round < PLAN.length) { next(); return; }
      adapt('parole', errors);
      const again = await gameEnd('parole', 'Che brava con le parole!', 'Hai letto e scritto benissimo.');
      if (alive) again ? start() : go('');
    };
    wrap.dataset.kind = PLAN[round]; wrap.dataset.word = w;
    wrap.replaceChildren(steps, ...({ leggi, componi, ricalca })[PLAN[round]](w, done));
    scrollTo(0, 0);
  };

  const leggi = (w, done) => {
    help = 'Leggi la parola e tocca il disegno giusto.';
    // Più avanti gli altri disegni cominciano con la stessa lettera
    const others = shuffle(words.filter(x => x !== w)).sort((a, b) => (state.levels.parole > 2 ? (b[0] === w[0]) - (a[0] === w[0]) : 0)).slice(0, 2);
    let solved = false;
    return [h('p.lead', {}, 'Leggi e tocca il disegno giusto'), h('p.word', {}, w), h('div.pics', {}, shuffle([w, ...others]).map(o => h('button', { 'aria-label': 'Disegno: ' + o, 'data-pic': o, onclick: e => {
      if (solved) return;
      const b = e.currentTarget;
      if (o !== w) { errors++; sound.no(); b.classList.add('shake'); b.disabled = true; toast('Non è questo. Rileggi piano piano.'); return; }
      solved = true; b.classList.add('yes'); done(w);
    } }, art(Art.symbol(o)))))];
  };

  const componi = (w, done) => {
    const l = state.levels.parole, bits = l === 1 ? SYLLABLES[w].split('-') : [...w];
    help = `Componi la parola ${w}. Tocca ${l === 1 ? 'i pezzetti' : 'le lettere'} nell’ordine giusto.`;
    const extra = l === 1 ? [SYLLABLES[pick(words.filter(x => x !== w))].split('-')[0]].filter(x => !bits.includes(x)) : l === 4 ? shuffle([...'aeioulmrstn'].filter(c => !w.includes(c))).slice(0, 2) : [];
    let tiles; do tiles = shuffle([...bits, ...extra]); while (tiles.slice(0, bits.length).join() === bits.join());
    let at = 0;
    const slots = h('div.letters', { 'aria-label': 'Parola da comporre', role: 'group' }, bits.map(() => h('i')));
    slots.style.setProperty('--n', l === 1 ? bits.length * 1.6 : bits.length);
    return [h('p.lead', {}, 'Componi la parola'), h('div.pic.small', {}, art(Art.symbol(w))), slots, h('div.tiles', {}, tiles.map(t => h('button.btn', { 'data-tile': t, onclick: e => {
      if (at >= bits.length) return;
      const b = e.currentTarget;
      if (t !== bits[at]) { errors++; sound.no(); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
      slots.children[at].textContent = t; slots.children[at].className = 'on'; b.disabled = true; at++;
      if (at === bits.length) { slots.classList.add('yes'); done(w); } else sound.tap();
    } }, t)))];
  };

  const ricalca = (w, done) => {
    const c = pick([...new Set(w)].filter(x => LETTERS[x]));
    help = `Scrivi la lettera ${c}, di ${w}. Trascina la stellina lungo la strada.`;
    const pad = art(`<svg class="trace" viewBox="-6 -6 112 132" role="img" aria-label="Lettera ${c} da ricalcare">${LETTERS[c].map(d => `<path class="road" d="${d}"/>`).join('')}${LETTERS[c].map(d => `<path class="middle" d="${d}"/>`).join('')}${LETTERS[c].map(d => `<path class="ink" d="${d}"/>`).join('')}<g class="guide"><circle r="11"/>${Art.star(0, 0, 7, 3.5, '#ffcb47')}</g></svg>`);
    const inks = [...pad.querySelectorAll('.ink')], guide = pad.querySelector('.guide');
    let s = 0, pos = 0, len = 0, last = null, finger = null;
    const show = () => { const p = inks[s].getPointAtLength(pos); guide.setAttribute('transform', `translate(${p.x} ${p.y})`); inks[s].style.strokeDashoffset = len - pos; };
    const begin = () => { len = inks[s].getTotalLength(); pos = 0; inks[s].style.strokeDasharray = `${len} ${len + 20}`; inks[s].classList.add('live'); show(); };
    const at = e => { const m = pad.getScreenCTM(); return { x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d }; };
    /* La stellina avanza solo se il dito resta vicino alla strada */
    const follow = p => {
      // Si cerca il punto più vicino poco più avanti: così si superano anche le punte di V, M e N
      let best = pos, near = Infinity;
      for (let t = pos; t <= Math.min(len, pos + 26); t += 2) {
        const q = inks[s].getPointAtLength(t), d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < near) { near = d; best = t; }
      }
      if (near < 24) pos = best;
      show();
      const endPoint = inks[s].getPointAtLength(len);
      if (len - pos < 5 && Math.hypot(p.x - endPoint.x, p.y - endPoint.y) < 20) {
        pos = len; show(); finger = null; s++;
        if (s < inks.length) { sound.tap(); begin(); } else { guide.remove(); pad.classList.add('yes'); done(`${c}, come in ${w}`, 2000); }
      }
    };
    pad.addEventListener('pointerdown', e => { if (s >= inks.length || finger !== null) return; const p = at(e), g = inks[s].getPointAtLength(pos); if (Math.hypot(p.x - g.x, p.y - g.y) > 26) return; e.preventDefault(); finger = e.pointerId; last = p; try { pad.setPointerCapture(finger); } catch { /* */ } });
    pad.addEventListener('pointermove', e => {
      if (e.pointerId !== finger) return;
      const p = at(e), n = Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / 4) || 1, from = last;
      last = p;
      for (let i = 1; i <= n && finger !== null; i++) follow({ x: from.x + (p.x - from.x) * i / n, y: from.y + (p.y - from.y) * i / n });
    });
    const up = e => { if (e.pointerId === finger) finger = null; };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    requestAnimationFrame(() => { if (alive && s < inks.length) begin(); });
    pad.dataset.letter = c;
    // Chi non può trascinare può andare avanti lo stesso
    return [h('p.lead', {}, 'Trascina la stellina e scrivi la lettera'), pad,
      h('div.row.with-word', {}, h('span', {}, art(Art.symbol(w))), h('p.word.mini', {}, [...w].map(x => (x === c ? h('mark', {}, x) : x)))),
      h('button.skip', { onclick: () => { if (s < inks.length) { s = inks.length; next(); } } }, 'Un’altra lettera')];
  };

  start();
  return () => { alive = false; };
};
