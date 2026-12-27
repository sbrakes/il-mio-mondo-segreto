/* Prove automatiche in Chromium con le misure e il tocco di un Pixel 7.
   Uso:  cd tests && npm install && npx playwright install chromium && npm test
   BASE_URL=https://… prova un sito già pubblicato; SHOTS=cartella salva le schermate. */
import { chromium, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let base = process.env.BASE_URL, server;
if (!base) {
  // Sotto /il-mio-mondo-segreto/ come su GitHub Pages
  server = http.createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace('/il-mio-mondo-segreto/', '/');
    if (p.endsWith('/')) p += 'index.html';
    try { const b = await fs.readFile(path.join(ROOT, path.normalize(p))); r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/il-mio-mondo-segreto/`;
}
const browser = await chromium.launch();
const problems = [], external = [];
let ctx, page, failed = 0;

async function fresh(opts = {}) {
  await ctx?.close();
  ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: true, ...opts });
  page = await ctx.newPage();
  page.on('console', m => { /* l'avviso su willReadFrequently nasce dalla lettura dei pixel fatta qui, non dall'app */ if (['error', 'warning'].includes(m.type()) && !m.text().includes('willReadFrequently')) problems.push(m.text()); });
  page.on('pageerror', e => problems.push(String(e)));
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(base).origin)) external.push(r.url()); });
  await page.goto(base);
}
const shot = n => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, n + '.png') });
const button = name => page.getByRole('button', { name, exact: true });
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('imms:stato')));
const go = async hash => { await page.evaluate(h => { location.hash = '#/' + h; }, hash); await page.waitForTimeout(60); };
const dismiss = async () => { for (let i = 0; i < 6; i++) { await page.waitForTimeout(120); const b = page.locator('dialog button.main'); if (!await b.count()) return; await b.first().tap(); } };
async function test(name, fn) {
  const from = problems.length;
  try { await fn(); assert.deepEqual(problems.slice(from), [], 'console pulita'); console.log('✓', name); } catch (e) { failed++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    ')); await shot('errore-' + failed); }
}
const stroke = async (pts) => {
  const b = await page.locator('.easel canvas').boundingBox();
  await page.mouse.move(b.x + b.width * pts[0][0], b.y + b.height * pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts.slice(1)) await page.mouse.move(b.x + b.width * x, b.y + b.height * y, { steps: 8 });
  await page.mouse.up();
};
const inked = () => page.evaluate(() => { const c = document.querySelector('.easel canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 760) n++; return n; });

await fresh();
await test('Casa: nove luoghi, unicorno che risponde, navigazione e tasto indietro', async () => {
  await page.evaluate(() => document.fonts.ready); await shot('casa');
  assert.equal(await page.locator('.place').count(), 9);
  const said = await page.locator('.bubble').textContent();
  await button('Accarezza l’unicorno').tap();
  assert.notEqual(await page.locator('.bubble').textContent(), said);
  for (const id of ['emozioni', 'diario', 'disegno', 'memory', 'indovina', 'stelline', 'numeri', 'forme', 'parole']) {
    await page.locator(`.place[href="#/${id}"]`).tap();
    await page.waitForSelector(`[data-screen=${id}]`);
    await page.goBack(); await page.waitForSelector('[data-screen=casa]');
  }
});

await test('Emozioni: scelta, bozza che resiste al refresh, salvataggio, respiro, eliminazione', async () => {
  await go('emozioni'); await shot('emozioni');
  await page.locator('[data-mood=triste]').tap();
  await button('A scuola').tap();
  await page.locator('textarea').fill('Ho perso il cappello');
  await page.reload();
  assert.equal(await page.locator('textarea').inputValue(), 'Ho perso il cappello');
  assert.equal(await button('A scuola').getAttribute('aria-pressed'), 'true');
  await shot('emozioni-racconto');
  await button('Salva').tap(); await shot('emozioni-grazie');
  await button('Respira con me').tap(); await page.waitForTimeout(3200); await shot('respiro');
  assert.match(await page.locator('dialog').textContent(), /Annusa un fiore/);
  await button('Basta così').tap(); await dismiss();
  let s = await state();
  assert.equal(s.emotions.length, 1); assert.equal(s.emotions[0].text, 'Ho perso il cappello'); assert.equal(s.stars, 2); assert.deepEqual(s.badges, ['nuvola']);
  await page.reload(); await page.locator('.item').tap();
  assert.match(await page.locator('dialog').textContent(), /Ho perso il cappello/);
  await button('Butta via').tap(); await button('Sì, butta via').tap();
  await page.waitForTimeout(100); s = await state(); assert.equal(s.emotions.length, 0);
});

await test('Diario: scrittura, adesivi, refresh, salvataggio, modifica, testo non interpretato come codice', async () => {
  await go('diario'); await shot('diario-vuoto');
  await button('Nuova pagina').tap();
  assert.ok(await button('Salva').isDisabled(), 'pagina vuota non salvabile');
  const text = 'Oggi ho visto un gatto <img src=x onerror=alert(1)>';
  await page.locator('textarea').fill(text);
  await button('Adesivo gatto').tap(); await button('Adesivo cuore').tap(); await button('Togli cuore').tap();
  await page.reload();
  assert.equal(await page.locator('textarea').inputValue(), text);
  await shot('pagina');
  await button('Salva').tap(); await dismiss(); await dismiss();
  await page.waitForSelector('.item'); await shot('diario');
  await page.locator('.item').tap(); await page.waitForSelector('.leaf p');
  assert.equal(await page.locator('.leaf p').textContent(), text); await shot('leggi');
  await button('Cambia').tap(); await page.locator('textarea').fill('Pagina cambiata'); await button('Salva').tap();
  await page.waitForSelector('.item');
  const s = await state();
  assert.equal(s.pages.length, 1); assert.equal(s.pages[0].text, 'Pagina cambiata'); assert.deepEqual(s.pages[0].stickers, ['gatto']); assert.equal(s.stars, 5, 'la modifica non dà altre stelline');
});

const key = k => page.locator(`[data-key=${k}]`).tap();
await test('Lucchetto: chiave a disegni, errore, apertura, richiusura', async () => {
  await button('Metti il lucchetto').tap();
  for (const k of ['stella', 'gatto', 'luna']) await key(k);
  await page.waitForSelector('dialog'); await shot('lucchetto'); await button('Sì, chiudi').tap(); await page.waitForSelector('.item');
  await go(''); await go('diario');
  assert.equal(await page.locator('.item').count(), 0, 'pagine nascoste');
  for (const k of ['stella', 'luna', 'gatto']) await key(k);
  await page.waitForTimeout(1000); assert.match(await page.locator('.lead').textContent(), /Riprova/); assert.equal(await page.locator('.item').count(), 0);
  const id = (await state()).pages[0].id;
  await go('leggi/' + id); assert.equal(await page.locator('.leaf').count(), 0, 'chiuso anche con il link diretto');
  await go('diario');
  for (const k of ['stella', 'gatto', 'luna']) await key(k);
  await page.waitForSelector('.item');
  await page.reload(); assert.equal(await page.locator('.item').count(), 0, 'si richiude al refresh');
});

await test('Disegno: tratti, colori, timbri, gomma, annulla, refresh, salvataggio, PNG', async () => {
  await go('disegno'); await page.waitForSelector('.easel canvas');
  assert.ok(await page.locator('[data-tool=si]').isDisabled());
  await button('Colore azzurro').tap(); await stroke([[.1, .2], [.4, .1], [.9, .3]]);
  const one = await inked(); assert.ok(one > 5000, 'il tratto si vede: ' + one);
  await button('Colore arcobaleno').tap(); await page.locator('[data-tool=size]').tap(); await stroke([[.1, .6], [.5, .4], [.9, .6]]);
  await button('Timbri').tap(); await button('Timbro unicorno').tap(); await stroke([[.5, .75]]); await page.waitForTimeout(300);
  await shot('disegno'); const three = await inked(); assert.ok(three > one);
  await button('Torna indietro').tap(); const two = await inked(); assert.ok(two < three && two > one, 'annulla solo il timbro');
  await button('Gomma').tap(); await stroke([[.1, .6], [.5, .4], [.9, .6]]); assert.ok(await inked() < two, 'la gomma cancella');
  await button('Timbri').tap(); await stroke([[.5, .75]]); await page.waitForTimeout(1200);
  const before = await inked();
  await page.reload(); await page.waitForSelector('.easel canvas'); await page.waitForTimeout(200);
  assert.equal(await inked(), before, 'il foglio torna dopo il refresh');
  await page.locator('[data-tool=si]').tap(); await page.waitForSelector('dialog img'); await shot('disegno-salvato');
  const [d] = await Promise.all([page.waitForEvent('download'), button('Scarica l’immagine').tap()]);
  assert.match(d.suggestedFilename(), /^disegno-\d{4}-\d\d-\d\d\.png$/);
  const png = await fs.readFile(await d.path()); assert.equal(png.subarray(1, 4).toString(), 'PNG'); assert.equal(png.readUInt32BE(16), 1000); assert.equal(png.readUInt32BE(20), 1200);
  await dismiss();
  await page.locator('[data-tool=si]').tap(); await page.waitForSelector('dialog img'); await dismiss();
  await go('disegni'); await page.waitForSelector('.gallery img');
  assert.equal(await page.locator('.gallery img').count(), 1, 'risalvare non crea doppioni'); await shot('galleria');
});

await test('Disegno: due dita insieme, foglio nuovo che protegge il lavoro, eliminazione', async () => {
  await go('disegno'); await page.waitForSelector('.easel canvas');
  await button('Foglio nuovo').tap(); await page.waitForTimeout(200); assert.equal(await inked(), 0);
  await button('Colore verde').tap();
  await page.evaluate(() => {
    const c = document.querySelector('.easel canvas'), r = c.getBoundingClientRect();
    const f = (t, id, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: r.x + r.width * x, clientY: r.y + r.height * y, bubbles: true }));
    f('pointerdown', 11, .1, .2); f('pointerdown', 12, .1, .8); for (let i = 1; i <= 8; i++) { f('pointermove', 11, .1 + i / 10, .2); f('pointermove', 12, .1 + i / 10, .8); } f('pointerup', 11, .9, .2); f('pointerup', 12, .9, .8);
  });
  const mid = await page.evaluate(() => { const x = document.querySelector('.easel canvas').getContext('2d'), p = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).join(); return [p(500, 240), p(500, 960), p(500, 600)]; });
  assert.equal(mid[0], '53,163,95'); assert.equal(mid[1], '53,163,95'); assert.equal(mid[2], '255,255,255', 'le due linee non si uniscono');
  await button('Foglio nuovo').tap(); await button('Continuo a disegnare').tap(); assert.ok(await inked() > 0);
  await button('Foglio nuovo').tap(); await button('Sì, salva').tap(); await page.waitForTimeout(500); assert.equal(await inked(), 0);
  await go('disegni'); await page.waitForSelector('.gallery img'); assert.equal(await page.locator('.gallery img').count(), 2);
  await page.locator('.gallery button').first().tap(); await button('Butta via').tap(); await button('Sì, butta via').tap(); await page.waitForTimeout(300);
  assert.equal(await page.locator('.gallery img').count(), 1);
});

await test('Memory: coppia sbagliata, refresh a metà, partita completa', async () => {
  await go('memory');
  const cards = await page.locator('.card').evaluateAll(a => a.map(x => x.dataset.card));
  assert.equal(new Set(cards).size, 8); assert.ok([...new Set(cards)].every(c => cards.filter(x => x === c).length === 2));
  const card = i => page.locator('.card').nth(i);
  const other = cards.findIndex(c => c !== cards[0]);
  await card(0).tap(); await card(other).tap(); await page.waitForTimeout(400); await shot('memory');
  const third = cards.findIndex((_, i) => i !== 0 && i !== other); await card(third).tap(); assert.equal(await page.locator('.card.up').count(), 2, 'terza carta ignorata');
  await page.waitForTimeout(1100); assert.equal(await page.locator('.card.up').count(), 0);
  let n = 0;
  for (const c of new Set(cards)) {
    const [a, b] = cards.flatMap((x, i) => (x === c ? [i] : []));
    await card(a).tap(); await card(b).tap(); await page.waitForTimeout(450);
    if (++n === 3) { await page.reload(); await page.waitForSelector('.card'); assert.equal(await page.locator('.card.done').count(), 6, 'partita ripresa'); }
  }
  await page.waitForSelector('dialog'); await shot('memory-vinto');
  assert.match(await page.locator('dialog').textContent(), /In 9 mosse/);
  await button('Ancora').tap(); await dismiss(); assert.equal(await page.locator('.card.up').count(), 0);
});

await test('Indovina: nuvole, risposta sbagliata, cinque immagini', async () => {
  await go('indovina'); const names = await page.evaluate(() => Object.fromEntries(Object.entries(Art.SYMBOLS).map(([k, v]) => [k, v[0]])));
  await page.locator('.veil button').nth(4).tap(); await page.locator('.veil button').nth(1).tap(); await page.waitForTimeout(400); await shot('indovina');
  for (let r = 0; r < 5; r++) {
    const target = await page.locator('.guess').getAttribute('data-target');
    if (r === 0) { const wrong = page.locator('.answers .btn', { hasNotText: names[target] }).first(); await wrong.tap(); assert.ok(await wrong.isDisabled()); }
    await button(names[target]).tap(); await page.waitForTimeout(400); if (r === 0) await shot('indovina-giusto');
    if (r < 4) await page.waitForFunction(k => document.querySelectorAll('.steps .on').length === k && !document.querySelector('.answers .right'), r + 1);
  }
  await page.waitForSelector('dialog'); await button('Torna a casa').tap(); await dismiss(); await page.waitForSelector('[data-screen=casa]');
});

await test('Stelline: partita intera guidata dal dito', async () => {
  await go('stelline'); await shot('stelline-inizio'); await button('Inizia').tap();
  const b = await page.locator('.sky canvas').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 60); await page.mouse.down();
  const t0 = Date.now(); let shotDone = false;
  while (!await page.locator('dialog').count() && Date.now() - t0 < 60000) {
    for (const x of [.15, .4, .65, .85, .6, .35]) await page.mouse.move(b.x + b.width * x, b.y + b.height - 60, { steps: 6 }).then(() => page.waitForTimeout(110));
    if (!shotDone && Date.now() - t0 > 12000) { shotDone = true; await shot('stelline'); }
  }
  await page.mouse.up(); const secs = (Date.now() - t0) / 1000;
  assert.match(await page.locator('dialog h2').textContent(), /Ne hai prese \d+!/); assert.ok(secs > 36 && secs < 50, `durata ${secs}s`);
  await button('Torna a casa').tap(); await dismiss(); await page.waitForSelector('[data-screen=casa]');
  const s = await state(); assert.ok(s.badges.includes('acchiappa')); console.log('    stelline totali:', s.stars, 'medaglie:', s.badges.length);
  await go('tesori'); await shot('tesori');
});

const setLevel = (g, n) => page.evaluate(([g, n]) => { state.levels[g] = n; save(); }, [g, n]);
await test('Numeri: tutti i livelli, conteggio col tocco, errore, difficoltà che sale', async () => {
  await page.evaluate(() => { for (let l = 1; l <= 6; l++) for (let i = 0; i < 3000; i++) { const q = makeSum(l), max = [5, 10, 5, 10, 10, 20][l - 1], c = numberChoices(q.result);
    const r = q.op === '+' ? q.a + q.b : q.op ? q.a - q.b : q.a;
    if (r !== q.result || q.result < 1 || Math.max(q.a, q.result) > max || (q.op && q.b < 1) || (q.op === '+' && (q.a > 10 || q.b > 10)) || new Set(c).size !== 3 || !c.includes(q.result)) throw new Error('livello ' + l + ' ' + JSON.stringify([q, c])); } });
  for (const lv of [1, 4, 5, 6]) {
    await go(''); await setLevel('numeri', lv); await go('numeri'); await shot('numeri-' + lv);
    for (let r = 0; r < 5; r++) {
      const { result, op } = await page.locator('.wrap').evaluate(w => ({ ...w.dataset }));
      const things = page.locator('.thing:not(.gone)'); assert.equal(await things.count(), +result, 'i disegni corrispondono al risultato');
      if (r === 0) { await things.first().tap(); await things.first().tap(); assert.equal(await things.first().textContent(), '1');
        const w = page.locator('.numbers .btn', { hasNotText: new RegExp(`^${result}$`) }).first(); await w.tap(); assert.ok(await w.isDisabled()); }
      await page.locator('.numbers').getByRole('button', { name: result, exact: true }).tap(); if (op) assert.match(await page.locator('.sum').textContent(), new RegExp(`=${result}$`));
      if (r < 4) await page.waitForFunction(k => document.querySelectorAll('.steps .on').length === k && !document.querySelector('.numbers .right'), r + 1);
    }
    await page.waitForSelector('dialog'); assert.equal((await state()).levels.numeri, Math.min(6, lv + 1)); await button('Torna a casa').tap(); await dismiss();
  }
});

await test('Forme: tutte le figure, trascinamento, tocco, posto sbagliato, ricerca', async () => {
  const total = await page.evaluate(() => PUZZLES.length);
  for (let n = 0; n < total; n++) {
    await go(''); await go('forme'); await page.waitForSelector('.puzzle'); await shot('forme-' + n);
    const parts = await page.evaluate(() => PUZZLES[state.puzzle][1]);
    if (n === 0) { await page.locator('.piece[data-kind=cerchio]').first().tap(); await page.locator('[data-slot="0"]').dispatchEvent('click'); assert.match(await page.locator('.lead').first().textContent(), /non ci sta/); await go(''); await go('forme'); }
    let i = 0;
    while (await page.locator('.piece').count()) {
      const left = await page.locator('.piece').count(), info = await page.evaluate(() => { const p = document.querySelector('.piece').piece, b = document.querySelector('.puzzle').getBoundingClientRect(), all = PUZZLES[state.puzzle][1];
        const s = all.findIndex((q, j) => q[0] === p.k && q[3] === p.w && q[4] === p.h && document.querySelector(`[data-slot="${j}"]`).classList.contains('slot')); return { s, x: b.x + all[s][1] * b.width / 300, y: b.y + all[s][2] * b.width / 300 }; });
      if (i++ % 2) { await page.locator('.piece').first().tap(); await page.locator(`[data-slot="${info.s}"]`).dispatchEvent('click'); }
      else { const b = await page.locator('.piece').first().boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(info.x + 12, info.y - 9, { steps: 6 }); if (n === 1 && i === 1) await shot('forme-trascina'); await page.mouse.up(); await page.waitForTimeout(80); }
      assert.equal(await page.locator('.piece').count(), left - 1, `figura ${n}, pezzo ${info.s}`); assert.equal(await page.locator('.ghost').count(), 0);
    }
    await page.waitForSelector('[data-find]'); const k = await page.locator('.shapes').getAttribute('data-find');
    await page.locator(`[data-slot="${parts.findIndex(p => p[0] !== k)}"]`).dispatchEvent('click'); assert.match(await page.locator('.lead').first().textContent(), /Questo è un/);
    // Tocco vero al centro: ogni forma cercata deve essere raggiungibile
    for (let j = 0; j < parts.length; j++) if (parts[j][0] === k) { const b = await page.locator('.puzzle').boundingBox(); await page.touchscreen.tap(b.x + parts[j][1] * b.width / 300, b.y + parts[j][2] * b.width / 300); }
    await shot('forme-fine-' + n); await page.waitForSelector('dialog'); await button('Torna a casa').tap(); await dismiss();
  }
  assert.equal((await state()).puzzle, 0);
});

const trace = async (from = 0) => {
  const paths = await page.evaluate(() => { const s = document.querySelector('.trace'), m = s.getScreenCTM(); return [...s.querySelectorAll('.ink')].map(p => { const n = p.getTotalLength(), a = []; for (let i = 0; i <= n + 5.9; i += 6) { const q = p.getPointAtLength(Math.min(i, n)); a.push([q.x * m.a + m.e + 2, q.y * m.d + m.f - 2]); } return a; }); });
  for (const p of paths.slice(from)) { await page.mouse.move(...p[0]); await page.mouse.down(); for (const q of p.slice(1)) await page.mouse.move(...q); await page.mouse.up(); await page.waitForTimeout(30); }
};
await test('Parole: leggere, comporre e ricalcare a ogni livello', async () => {
  for (const lv of [1, 2, 3, 4]) {
    await go(''); await setLevel('parole', lv); await go('parole');
    for (let r = 0; r < 5; r++) {
      const { kind, word } = await page.locator('.wrap').evaluate(w => ({ ...w.dataset })); await page.waitForTimeout(80); if (r < 3) await shot(`parole-${lv}-${kind}`);
      if (kind === 'leggi') { if (r === 0) await page.locator(`.pics button:not([data-pic=${word}])`).first().tap(); await page.locator(`[data-pic=${word}]`).tap(); }
      if (kind === 'componi') for (const b of await page.evaluate(([w, l]) => (l === 1 ? SYLLABLES[w].split('-') : [...w]), [word, lv])) await page.locator(`[data-tile="${b}"]:not([disabled])`).first().tap();
      if (kind === 'componi') assert.equal(await page.locator('.letters').textContent(), word);
      if (kind === 'ricalca') { await trace(); assert.equal(await page.locator('.trace.yes').count(), 1, 'lettera completata'); if (lv === 1) await shot('parole-scritta'); }
      if (r < 4) await page.waitForFunction(k => document.querySelectorAll('.steps .on').length === k && !document.querySelector('.yes'), r + 1);
    }
    await page.waitForSelector('dialog'); await button('Torna a casa').tap(); await dismiss();
  }
  const s = await state(); assert.ok(s.badges.includes('esploratrice')); assert.equal(s.levels.parole, 4);
});

await test('Parole: ognuna delle 18 lettere si può scrivere; uno scarabocchio non basta', async () => {
  await go(''); await setLevel('parole', 3);
  const letters = await page.evaluate(() => Object.keys(LETTERS)); assert.equal(letters.length, 18);
  assert.ok(await page.evaluate(() => Object.entries(SYLLABLES).every(([w, s]) => s.replaceAll('-', '') === w && w in Art.SYMBOLS && [...w].every(c => c in LETTERS))));
  for (const c of letters) {
    await go('');
    await go('parole');
    await page.waitForSelector('[data-kind=leggi]');
    await page.evaluate(() => { const w = document.querySelector('.wrap').dataset.word; document.querySelector(`[data-pic=${w}]`).click(); });
    await page.waitForSelector('[data-kind=componi]');
    await page.evaluate(() => { const w = document.querySelector('.wrap').dataset.word; for (const b of w) document.querySelector(`[data-tile="${b}"]:not([disabled])`).click(); });
    await page.waitForSelector('.trace'); await page.waitForTimeout(60);
    // "Un'altra lettera" finché non esce quella voluta
    for (let i = 0; i < 1500 && await page.locator('.trace').getAttribute('data-letter') !== c; i++) { await page.evaluate(() => document.querySelector('.skip')?.click()); }
    assert.equal(await page.locator('.trace').getAttribute('data-letter'), c); await page.waitForTimeout(60);
    if (c === 's') { const b = await page.locator('.trace').boundingBox(); await page.mouse.move(b.x + 20, b.y + b.height - 20); await page.mouse.down(); await page.mouse.move(b.x + b.width - 20, b.y + 20, { steps: 10 }); await page.mouse.up(); assert.equal(await page.locator('.trace.yes').count(), 0); }
    await trace(); assert.equal(await page.locator('.trace.yes').count(), 1, 'lettera ' + c); await shot('lettera-' + c);
  }
});

let copy;
const enter = async () => { await go('grandi'); const [a, b] = (await page.locator('.gate h2').textContent()).match(/\d+/g).map(Number); await page.getByLabel('Risultato').fill(String(a * b)); await button('Entra').tap(); await page.waitForSelector('text=Copia di sicurezza'); };
await test('Area grandi: domanda d’ingresso, copia, cancellazione totale, ripristino, file non valido', async () => {
  await go('grandi'); await page.getByLabel('Risultato').fill('1'); await button('Entra').tap(); assert.match(await page.locator('.gate').textContent(), /riprova/); await shot('grandi-domanda');
  await go(''); await enter(); await page.screenshot({ path: path.join(process.env.SHOTS || os.tmpdir(), 'grandi.png'), fullPage: true });
  const before = await state();
  const [d] = await Promise.all([page.waitForEvent('download'), button('Salva una copia').tap()]);
  copy = path.join(os.tmpdir(), 'copia-test.json'); await d.saveAs(copy);
  await button('Cancella tutto').tap(); await button('Sì, cancella tutto').tap(); await page.waitForSelector('[data-screen=casa]');
  assert.equal((await state()).stars, 0); await go('disegni'); await page.waitForSelector('text=Qui compariranno');
  await enter();
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"altro"}') }); await page.waitForSelector('text=non è una copia valida'); assert.equal((await state()).stars, 0);
  await page.locator('input[type=file]').setInputFiles(copy); await button('Sì, ripristina').tap(); await page.waitForSelector('[data-screen=casa]');
  assert.deepEqual(await state(), before); await go('disegni'); await page.waitForSelector('.gallery img'); assert.equal(await page.locator('.gallery img').count(), 1);
  await enter(); await button('Togli il lucchetto dimenticato').tap(); assert.equal((await state()).lock, null); await go('diario'); await page.waitForSelector('.item');
});

await test('Dati rovinati: l’app parte lo stesso e conserva il vecchio contenuto', async () => {
  await page.evaluate(() => localStorage.setItem('imms:stato', '{rotto')); await go(''); await page.reload();
  assert.equal(await page.locator('.place').count(), 9); assert.equal(await page.evaluate(() => localStorage.getItem('imms:stato:illeggibile')), '{rotto');
  await page.evaluate(() => localStorage.setItem('imms:stato', '{"stars":"x","pages":[null,{"text":5}],"emotions":[{"mood":"zzz"}],"badges":[9]}')); await page.reload(); await go('diario'); await page.waitForSelector('.item');
});

await test('Senza internet: l’app si apre e i disegni si salvano', async () => {
  await fresh(); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await ctx.setOffline(true); if (server) await new Promise(r => { server.close(r); server.closeAllConnections(); });
  await page.reload(); assert.equal(await page.locator('.place').count(), 9);
  await go('disegno'); await page.waitForSelector('.easel canvas'); await stroke([[.2, .2], [.8, .8]]); await page.locator('[data-tool=si]').tap(); await page.waitForSelector('dialog img');
  assert.ok(await page.evaluate(() => document.fonts.check('800 20px Grandstander')));
  if (server) await new Promise(r => server.listen(+new URL(base).port, '127.0.0.1', r));
});

await test('Misure: niente scorrimento laterale e pulsanti grandi, da 320 px al tablet', async () => {
  for (const [w, hh] of [[320, 568], [360, 640], [412, 839], [800, 360], [800, 1280], [1280, 800]]) {
    await fresh({ viewport: { width: w, height: hh } });
    await page.evaluate(() => localStorage.setItem('imms:stato', JSON.stringify({ stars: 170, levels: { numeri: 6, parole: 3 }, puzzle: 6, emotions: [{ mood: 'felice', t: 1 }], pages: [{ id: 'p', text: 'Parola'.repeat(20), t: 1, stickers: ['sole'] }] }))); await page.reload();
    for (const r of ['', 'emozioni', 'diario', 'pagina', 'leggi/p', 'disegno', 'disegni', 'memory', 'indovina', 'stelline', 'numeri', 'forme', 'parole', 'tesori', 'grandi']) {
      await go(r); await page.waitForTimeout(120);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, small: [...document.querySelectorAll('button:not([hidden]), a')].filter(b => b.offsetParent).map(b => [b.getAttribute('aria-label') || b.textContent, Math.round(b.offsetWidth), Math.round(b.offsetHeight)]).filter(x => x[1] < 44 || x[2] < 44) }));
      assert.ok(m.sw <= w, `${r} a ${w}px: larghezza ${m.sw}`); assert.deepEqual(m.small, [], `${r} a ${w}px: pulsanti piccoli`);
      if ((w === 800 && hh === 360) || w === 1280 || w === 320) await shot(`m-${w}-${r.replace('/', '-') || 'casa'}`);
      if (r === '' && w === 412) await shot('casa-fiorita');
    }
  }
});

await test('Voce: solo se installata sul dispositivo, mai quella via internet', async () => {
  const fake = local => `Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [{ lang: 'it-IT', localService: ${local} }], speak: u => { (window.__detto ??= []).push(u.text); }, cancel() {}, addEventListener() {} } }); window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };`;
  await fresh(); await ctx.addInitScript(fake(false)); await page.reload(); await go('memory'); assert.equal(await button('Ascolta').count(), 0);
  await fresh(); await ctx.addInitScript(fake(true)); await page.reload(); await shot('casa-voce'); await go('memory'); await button('Ascolta').tap();
  assert.match(await page.evaluate(() => window.__detto[0]), /otto coppie/);
});

await test('Nessuna richiesta verso altri siti', async () => assert.deepEqual(external, []));
await browser.close(); server?.close(); server?.closeAllConnections();
console.log(failed ? `\n${failed} prove fallite` : '\nTutte le prove superate');
process.exit(failed ? 1 : 0);
