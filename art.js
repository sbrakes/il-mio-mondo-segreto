/* Illustrazioni originali dell'app, tutte in SVG.
   Ogni simbolo è il contenuto di un riquadro 100×100: lo stesso disegno
   serve per le carte del Memory, gli adesivi, i timbri e le medaglie. */
'use strict';

const Art = (() => {
  const INK = '#43285b';

  const star = (cx, cy, R, r, fill) => {
    let pts = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const d = i % 2 ? r : R;
      pts += `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)} `;
    }
    return `<polygon points="${pts.trim()}" fill="${fill}" stroke="${fill}" stroke-width="${(R * 0.24).toFixed(1)}" stroke-linejoin="round"/>`;
  };

  const eyes = (x1, x2, y, r = 3.2) =>
    `<circle cx="${x1}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${INK}"/>`;
  const line = (d, w = 3, c = INK) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cheeks = (x1, x2, y, c = '#ff9fb2') =>
    `<ellipse cx="${x1}" cy="${y}" rx="4.5" ry="3" fill="${c}"/><ellipse cx="${x2}" cy="${y}" rx="4.5" ry="3" fill="${c}"/>`;

  const CLOUD = 'M27 76 C11 76 6 63 11 54 C14 47 21 44 26 45 C26 30 37 21 50 22 C62 22 70 30 72 40 C84 38 94 46 93 58 C92 69 84 76 74 76 Z';

  const rays = Array.from({ length: 10 }, (_, i) =>
    `<rect x="46" y="4" width="8" height="17" rx="4" fill="#ffb84d" transform="rotate(${i * 36} 50 50)"/>`).join('');
  const petals = [0, 60, 120, 180, 240, 300].map(a =>
    `<ellipse cx="50" cy="20" rx="12" ry="15" fill="#ff8fa8" transform="rotate(${a} 50 38)"/>`).join('');

  /* id: [parola, articolo, disegno] */
  const SYMBOLS = {
    unicorno: ['unicorno', 'un', `
      <path d="M58 26 L79 2 L72 32 Z" fill="#ffcb47"/><path d="M66 18 l8 5 M71 12 l5 4" stroke="#e89f1c" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M40 24 C36 14 38 8 42 5 C50 9 54 16 53 25 Z" fill="#fff"/><path d="M43 21 C41 15 42 12 43 11 C47 14 49 18 49 22 Z" fill="#ffb3c1"/>
      <path d="M30 94 C26 70 26 48 36 34 C46 20 66 20 73 34 C78 44 84 50 90 57 C96 66 90 77 78 77 C70 77 66 75 62 74 C61 82 62 88 64 94 Z" fill="#fff" stroke="#cbb7f2" stroke-width="2.4"/>
      <path d="M80 77 C92 77 95 66 90 57 C87 53 85 51 83 48 C76 52 72 66 78 77 Z" fill="#ffd3db"/>
      <path d="M56 20 C44 12 32 18 30 28 C20 30 15 40 19 49 C11 56 11 68 18 74 C14 82 17 91 24 94 L36 94 C42 86 40 78 35 73 C42 66 41 56 37 51 C44 47 46 40 45 36 C54 35 58 28 56 20 Z" fill="#ff8fa8"/>
      <path d="M19 49 C27 47 34 48 37 51 C41 56 42 66 35 73 C28 70 22 71 18 74 C11 68 11 56 19 49 Z" fill="#8fd9d0"/>
      <circle cx="64" cy="46" r="4.4" fill="${INK}"/><circle cx="65.6" cy="44.4" r="1.5" fill="#fff"/>
      ${line('M76 68 C80 71 85 70 87 67', 2.8)}<circle cx="86" cy="59" r="1.8" fill="${INK}"/><ellipse cx="66" cy="58" rx="5" ry="3.4" fill="#ffb3c1"/>`],
    stella: ['stella', 'una', star(50, 53, 38, 20, '#ffcb47') + eyes(41, 59, 52) + cheeks(34, 66, 60, '#ff9d5c') + line('M44 60 C47 65 53 65 56 60')],
    luna: ['luna', 'una', `<path d="M60 8 C34 8 14 27 14 51 C14 75 34 93 58 92 C71 91 81 85 87 76 C62 80 46 66 46 45 C46 29 52 16 60 8 Z" fill="#ffe08a"/>
      ${line('M24 46 C27 50 32 50 35 46')}${line('M31 63 C34 67 39 67 42 64')}<ellipse cx="26" cy="56" rx="4" ry="3" fill="#ffb84d"/>${star(74, 34, 10, 5, '#b79bea')}`],
    cuore: ['cuore', 'un', `<path d="M50 88 C20 66 9 48 12 33 C16 14 40 11 50 30 C60 11 84 14 88 33 C91 48 80 66 50 88 Z" fill="#f2607f"/><path d="M22 36 C23 28 28 24 33 24" stroke="#ffb3c1" stroke-width="6" stroke-linecap="round" fill="none"/>`],
    arcobaleno: ['arcobaleno', 'un', ['#f2607f', '#ffb84d', '#ffe08a', '#7fd1ae', '#8ec9f0'].map((c, i) =>
      `<path d="M${10 + i * 7} 74 A${40 - i * 7} ${40 - i * 7} 0 0 1 ${90 - i * 7} 74" fill="none" stroke="${c}" stroke-width="7.6"/>`).join('') +
      `<path d="M8 84 a10 10 0 0 1 4 -19 a12 12 0 0 1 22 1 a9 9 0 0 1 3 18 Z M63 84 a9 9 0 0 1 3 -18 a12 12 0 0 1 22 -1 a10 10 0 0 1 4 19 Z" fill="#fff" stroke="#cfe3f3" stroke-width="2"/>`],
    nuvola: ['nuvola', 'una', `<path d="${CLOUD}" fill="#a9d8f5"/>${eyes(41, 61, 53)}${cheeks(33, 69, 61)}${line('M46 61 C49 65 53 65 56 61')}`],
    sole: ['sole', 'un', rays + `<circle cx="50" cy="50" r="26" fill="#ffd45e"/>${eyes(41, 59, 47)}${cheeks(35, 65, 55, '#ff9d5c')}${line('M43 56 C46 62 54 62 57 56')}`],
    fiore: ['fiore', 'un', `<path d="M50 50 L50 94" stroke="#55ad84" stroke-width="6" stroke-linecap="round"/><path d="M50 80 C62 80 70 73 71 64 C59 63 51 69 50 80 Z M50 88 C39 88 31 82 29 73 C41 72 49 78 50 88 Z" fill="#7fd1ae"/>${petals}<circle cx="50" cy="38" r="12" fill="#ffd45e"/>`],
    fungo: ['fungo', 'un', `<path d="M36 52 C36 70 32 78 31 84 C31 92 69 92 69 84 C68 78 64 70 64 52 Z" fill="#fff1d6"/><path d="M10 54 C8 28 28 10 50 10 S92 28 90 54 C90 62 10 62 10 54 Z" fill="#f2607f"/><circle cx="50" cy="26" r="8" fill="#fff"/><circle cx="28" cy="40" r="6" fill="#fff"/><circle cx="72" cy="41" r="7" fill="#fff"/>${eyes(43, 57, 70, 2.8)}${line('M47 77 C49 79 51 79 53 77', 2.6)}`],
    farfalla: ['farfalla', 'una', `<path d="M48 48 C36 14 8 12 8 32 C8 48 28 54 48 50 Z M52 48 C64 14 92 12 92 32 C92 48 72 54 52 50 Z" fill="#b79bea"/><path d="M48 52 C26 52 14 64 20 77 C27 92 46 78 49 56 Z M52 52 C74 52 86 64 80 77 C73 92 54 78 51 56 Z" fill="#ff8fa8"/><circle cx="26" cy="33" r="7" fill="#ffe08a"/><circle cx="74" cy="33" r="7" fill="#ffe08a"/><circle cx="32" cy="69" r="5" fill="#fff"/><circle cx="68" cy="69" r="5" fill="#fff"/><rect x="46" y="30" width="8" height="50" rx="4" fill="${INK}"/>${line('M48 32 C46 22 42 18 38 18 M52 32 C54 22 58 18 62 18')}`],
    gelato: ['gelato', 'un', `<path d="M28 52 L50 96 L72 52 Z" fill="#e6a75c" stroke="#e6a75c" stroke-width="4" stroke-linejoin="round"/><path d="M38 60 L58 78 M62 60 L42 78" stroke="#c98638" stroke-width="3" stroke-linecap="round"/><circle cx="36" cy="42" r="17" fill="#9be0c4"/><circle cx="64" cy="42" r="17" fill="#ff9fb2"/><circle cx="50" cy="24" r="17" fill="#fff1d6"/><circle cx="50" cy="7" r="5" fill="#d8345f"/>`],
    dolcetto: ['dolcetto', 'un', `<path d="M24 54 L32 90 C33 93 67 93 68 90 L76 54 Z" fill="#8ec9f0"/><path d="M38 58 L42 90 M50 58 L50 91 M62 58 L58 90" stroke="#5ba6d6" stroke-width="3.4" stroke-linecap="round"/><path d="M16 52 C12 40 24 34 30 36 C28 22 42 18 50 20 C58 16 72 22 70 36 C78 34 88 41 84 52 C82 61 18 61 16 52 Z" fill="#ff9fb2"/><circle cx="50" cy="15" r="8" fill="#d8345f"/><path d="M34 44 l5 4 M50 34 l-4 5 M62 44 l6 -2" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`],
    castello: ['castello', 'un', `<path d="M14 36 h22 v54 h-22 Z M64 36 h22 v54 h-22 Z" fill="#cbb7f2"/><path d="M34 50 h32 v40 h-32 Z" fill="#e2d6fb"/><path d="M10 38 L25 12 L40 38 Z M60 38 L75 12 L90 38 Z" fill="#ff8fa8" stroke="#ff8fa8" stroke-width="3" stroke-linejoin="round"/><path d="M34 52 v-10 h7 v5 h5.500 v-5 h7 v5 h5.500 v-5 h7 v10 Z" fill="#e2d6fb"/><path d="M42 90 v-15 a8 8 0 0 1 16 0 v15 Z" fill="${INK}"/><rect x="21" y="48" width="8" height="13" rx="4" fill="${INK}"/><rect x="71" y="48" width="8" height="13" rx="4" fill="${INK}"/>`],
    corona: ['corona', 'una', `<path d="M14 78 L10 34 L32 52 L50 20 L68 52 L90 34 L86 78 Z" fill="#ffcb47" stroke="#ffcb47" stroke-width="6" stroke-linejoin="round"/><rect x="13" y="70" width="74" height="13" rx="4" fill="#f2a52b"/><circle cx="50" cy="18" r="7" fill="#f2607f"/><circle cx="10" cy="32" r="6" fill="#7fd1ae"/><circle cx="90" cy="32" r="6" fill="#7fd1ae"/><circle cx="50" cy="60" r="6" fill="#b79bea"/>`],
    gatto: ['gatto', 'un', `<path d="M16 14 L40 28 L60 28 L84 14 L88 54 C88 76 70 88 50 88 S12 76 12 54 Z" fill="#ffb066" stroke="#ffb066" stroke-width="5" stroke-linejoin="round"/><path d="M21 23 L32 31 L21 38 Z M79 23 L68 31 L79 38 Z" fill="#ff9fb2"/><path d="M50 24 v12 M40 26 v8 M60 26 v8" stroke="#e0853a" stroke-width="4.500" stroke-linecap="round"/>${eyes(33, 67, 53, 4.6)}<path d="M45 62 h10 l-5 6 Z" fill="#d8345f"/>${line('M50 68 C49 74 42 75 39 71 M50 68 C51 74 58 75 61 71')}${line('M10 60 L26 63 M10 71 L26 69 M90 60 L74 63 M90 71 L74 69', 2.4)}`],
    coniglio: ['coniglio', 'un', `<ellipse cx="36" cy="26" rx="10" ry="24" fill="#f1e9ff"/><ellipse cx="64" cy="26" rx="10" ry="24" fill="#f1e9ff"/><ellipse cx="36" cy="28" rx="5" ry="16" fill="#ffb3c1"/><ellipse cx="64" cy="28" rx="5" ry="16" fill="#ffb3c1"/><ellipse cx="50" cy="65" rx="34" ry="29" fill="#f1e9ff"/>${eyes(37, 63, 60, 4)}${cheeks(28, 72, 70, '#ffb3c1')}<path d="M46 67 h8 l-4 5 Z" fill="#f2607f"/>${line('M50 72 C49 77 44 77 42 75 M50 72 C51 77 56 77 58 75', 2.6)}`],
    pesce: ['pesce', 'un', `<path d="M66 50 L93 28 C88 42 88 58 93 72 Z" fill="#ffb84d" stroke="#ffb84d" stroke-width="4" stroke-linejoin="round"/><path d="M40 26 C46 12 60 14 64 32 Z" fill="#ffb84d"/><path d="M8 52 C16 30 34 24 48 26 C62 28 70 40 76 50 C70 62 60 76 44 77 C26 77 14 68 8 52 Z" fill="#5fc3d9"/><path d="M44 27 C52 42 52 62 43 77 M58 32 C64 44 63 60 56 71" fill="none" stroke="#c9f0f5" stroke-width="5" stroke-linecap="round"/><circle cx="27" cy="46" r="7" fill="#fff"/><circle cx="26" cy="46" r="3.800" fill="${INK}"/>${line('M14 58 C18 61 22 61 25 59')}`],
    mela: ['mela', 'una', `<path d="M50 32 C40 22 14 24 13 50 C12 74 30 92 42 90 C46 89 48 88 50 88 S54 89 58 90 C70 92 88 74 87 50 C86 24 60 22 50 32 Z" fill="#e94b5b"/><path d="M24 48 C24 40 29 35 34 35" fill="none" stroke="#ffb3c1" stroke-width="6" stroke-linecap="round"/><path d="M50 34 C49 24 51 16 56 10" fill="none" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/><path d="M56 22 C62 10 76 9 82 14 C78 25 66 28 56 22 Z" fill="#7fd1ae"/>`],
    casa: ['casa', 'una', `<rect x="64" y="14" width="11" height="24" fill="#c98638"/><path d="M20 46 h60 v44 h-60 Z" fill="#fff1d6"/><path d="M8 50 L50 12 L92 50 Z" fill="#f2607f" stroke="#f2607f" stroke-width="5" stroke-linejoin="round"/><path d="M42 90 v-20 a8 8 0 0 1 16 0 v20 Z" fill="#8a5a3b"/><rect x="26" y="58" width="12" height="13" rx="2" fill="#8ec9f0"/><rect x="62" y="58" width="12" height="13" rx="2" fill="#8ec9f0"/>`],
    albero: ['albero', 'un', `<path d="M44 58 L42 92 h16 L56 58 Z" fill="#a8703f"/><circle cx="50" cy="30" r="22" fill="#55ad84"/><circle cx="29" cy="48" r="19" fill="#6cc49a"/><circle cx="71" cy="48" r="19" fill="#6cc49a"/><circle cx="50" cy="52" r="17" fill="#7fd1ae"/><circle cx="34" cy="44" r="4.500" fill="#e94b5b"/><circle cx="58" cy="28" r="4.500" fill="#e94b5b"/><circle cx="70" cy="52" r="4.500" fill="#e94b5b"/>`],
    barca: ['barca', 'una', `<path d="M50 10 v56" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/><path d="M55 14 C72 26 80 42 82 58 L55 58 Z" fill="#ff8fa8"/><path d="M45 24 C34 34 24 46 20 58 L45 58 Z" fill="#ffe08a"/><path d="M12 66 H88 C86 80 76 86 66 86 H34 C24 86 14 80 12 66 Z" fill="#b5683c"/>${line('M6 92 C14 86 20 86 27 92 S41 98 49 92 S63 86 71 92 S87 98 94 92', 5, '#5fc3d9')}`],
    lumaca: ['lumaca', 'una', `<path d="M8 84 C20 90 74 90 84 84 C92 78 92 56 92 48 C92 40 78 40 78 50 C78 62 74 70 60 72 L18 78 Z" fill="#ffe08a"/>${line('M81 44 L77 28 M89 44 L92 28', 3.4, '#e8b93c')}<circle cx="77" cy="26" r="4" fill="${INK}"/><circle cx="92" cy="26" r="4" fill="${INK}"/><circle cx="42" cy="50" r="30" fill="#b79bea"/><path d="M42 50 C42 44 50 44 51 51 C52 60 38 63 33 54 C28 42 42 33 53 38 C66 45 64 64 50 69" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${line('M80 60 C82 62 86 62 88 59', 2.6)}`],
    mongolfiera: ['mongolfiera', 'una', `<path d="M50 6 C24 6 12 24 14 40 C16 54 32 62 40 70 h20 C68 62 84 54 86 40 C88 24 76 6 50 6 Z" fill="#ff8fa8"/><path d="M50 6 C38 10 34 26 35 40 C36 54 42 62 45 70 h10 C58 62 64 54 65 40 C66 26 62 10 50 6 Z" fill="#fff1d6"/><path d="M41 72 L43 80 M59 72 L57 80" stroke="${INK}" stroke-width="2.600"/><rect x="39" y="79" width="22" height="16" rx="4" fill="#c98638"/>`]
  };

  /* Le nuvole delle emozioni: colore + faccia */
  const MOODS = {
    felice: ['felice', '#ffd966', eyes(40, 61, 51, 3.8) + cheeks(31, 70, 60, '#ff9d5c') + `<path d="M42 58 H60 C60 70 42 70 42 58 Z" fill="${INK}"/>`],
    calma: ['calma', '#9fe0c6', line('M35 52 C38 56 42 56 45 52 M57 52 C60 56 64 56 67 52', 3.4) + cheeks(31, 71, 61, '#ffb3a6') + line('M45 62 C49 66 54 66 58 62', 3.4)],
    emozionata: ['emozionata', '#ffb0cd', star(40, 51, 6, 3, '#fff') + star(62, 51, 6, 3, '#fff') + `<path d="M43 61 H59 C59 74 43 74 43 61 Z" fill="${INK}"/>` + star(14, 26, 6, 3, '#ffcb47') + star(86, 24, 7, 3.4, '#ffcb47')],
    triste: ['triste', '#a9d3f7', eyes(41, 61, 53, 3.8) + line('M34 45 L42 42 M68 45 L60 42', 3) + line('M44 67 C48 62 54 62 58 67', 3.4) + `<path d="M35 60 C31 66 31 71 35 71 S39 66 35 60 Z M52 82 c-3 5 -3 9 0 9 s3 -4 0 -9 Z M30 82 c-3 5 -3 9 0 9 s3 -4 0 -9 Z M73 82 c-3 5 -3 9 0 9 s3 -4 0 -9 Z" fill="#3f8fd0"/>`],
    arrabbiata: ['arrabbiata', '#ff9a8b', eyes(41, 61, 54, 3.8) + line('M33 44 L45 49 M69 44 L57 49', 4) + line('M43 66 C47 62 55 62 59 66', 3.6) + `<path d="M52 78 L42 90 H50 L46 99 L60 87 H52 L57 78 Z" fill="#ffcb47"/>`],
    spaventata: ['spaventata', '#cbb7f2', `<circle cx="40" cy="51" r="7" fill="#fff"/><circle cx="62" cy="51" r="7" fill="#fff"/>` + eyes(40, 62, 52, 3) + line('M32 40 C35 36 40 36 43 38 M70 40 C67 36 62 36 59 38', 3) + `<ellipse cx="51" cy="66" rx="5" ry="6" fill="${INK}"/>`],
    stanca: ['stanca', '#c3cbe8', line('M34 52 H46 M56 52 H68', 3.6) + `<ellipse cx="51" cy="64" rx="6" ry="5" fill="${INK}"/>` + line('M74 24 h10 l-10 10 h10 M87 8 h8 l-8 8 h8', 3.4)],
    annoiata: ['annoiata', '#e8d3b0', eyes(43, 65, 53, 3.6) + line('M36 47 H49 M58 47 H71', 3.4) + line('M43 65 L59 63', 3.4)]
  };

  const unicornBody = `
    <path d="M44 128 C22 116 12 132 22 146 C10 152 12 170 26 174 C24 184 36 190 44 184 C40 172 48 160 56 150 Z" fill="#ff8fa8"/>
    <path d="M22 146 C30 142 42 144 50 150 C46 158 36 166 26 174 C12 170 10 152 22 146 Z" fill="#8fd9d0"/>
    <rect x="58" y="150" width="21" height="44" rx="10" fill="#f0e6fb"/><rect x="112" y="150" width="21" height="44" rx="10" fill="#f0e6fb"/>
    <path d="M42 144 C42 116 66 108 92 110 C120 104 142 118 142 146 C142 168 124 176 94 176 C62 176 42 168 42 144 Z" fill="#fff"/>
    <rect x="46" y="152" width="22" height="44" rx="10" fill="#fff"/><rect x="100" y="152" width="22" height="44" rx="10" fill="#fff"/>
    <path d="M46 184 h22 v3 a9 9 0 0 1 -9 9 h-4 a9 9 0 0 1 -9 -9 Z M100 184 h22 v3 a9 9 0 0 1 -9 9 h-4 a9 9 0 0 1 -9 -9 Z" fill="#b79bea"/>
    <path d="M58 185 h1 M79 184 v2 a9 9 0 0 1 -7 8 a14 14 0 0 0 -2 -10 Z M133 184 v2 a9 9 0 0 1 -8 9 a14 14 0 0 0 -1 -11 Z" fill="#9c7fd6"/>
    <g transform="translate(58 -2) scale(1.32)">${SYMBOLS.unicorno[2].replace(' stroke="#cbb7f2" stroke-width="2.4"', '')}</g>`;

  /* I sei luoghi del mondo: disegni 120×100 appoggiati su un'isola */
  const PLACES = {
    emozioni: `<g transform="translate(14 -8) scale(.92)"><path d="${CLOUD}" fill="#fff"/>${eyes(40, 61, 51, 3.8)}${cheeks(31, 70, 60)}<path d="M42 58 H60 C60 70 42 70 42 58 Z" fill="${INK}"/></g>
      <path d="M36 70 l-3 9 M60 72 l-3 9 M84 70 l-3 9" stroke="#5fa8e0" stroke-width="5" stroke-linecap="round"/>`,
    diario: `<path d="M26 18 C26 12 30 9 36 9 H88 C93 9 96 12 96 17 V78 H36 C30 78 26 81 26 86 Z" fill="#d8345f"/><path d="M36 74 H96 V88 H36 C22 88 22 74 36 74 Z" fill="#fff8e8"/><path d="M36 86 H98 V91 H36 C20 91 20 72 36 72 H40 V77 H36 C28 77 28 86 36 86 Z" fill="#a8234a"/>${star(56, 40, 12, 6, '#ffcb47')}
      <rect x="76" y="42" width="28" height="23" rx="6" fill="#ffcb47"/><path d="M82 43 v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke="#e89f1c" stroke-width="5"/><circle cx="90" cy="52" r="3.600" fill="${INK}"/><path d="M90 53 v6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    disegno: `<path d="M60 12 C28 12 12 32 14 52 C16 74 38 88 58 86 C68 85 64 76 62 70 C60 62 68 60 78 62 C94 64 104 56 104 44 C104 24 84 12 60 12 Z" fill="#f6d7a7"/><circle cx="36" cy="40" r="9" fill="#f2607f"/><circle cx="58" cy="28" r="9" fill="#ffcb47"/><circle cx="82" cy="36" r="9" fill="#55ad84"/><circle cx="34" cy="62" r="9" fill="#5fa8e0"/>
      <path d="M72 82 L98 28" stroke="#b5683c" stroke-width="8" stroke-linecap="round"/><path d="M62 92 C62 80 68 74 74 74 L80 78 C82 86 74 94 62 92 Z" fill="#9c7fd6"/>`,
    memory: `<g transform="rotate(-10 40 50)"><rect x="16" y="14" width="46" height="66" rx="9" fill="#9c7fd6"/><rect x="22" y="20" width="34" height="54" rx="5" fill="none" stroke="#d9c9f5" stroke-width="3"/>${star(39, 47, 10, 5, '#ffcb47')}</g>
      <g transform="rotate(9 82 52)"><rect x="58" y="18" width="46" height="66" rx="9" fill="#fff"/><g transform="translate(63 33) scale(.36)">${SYMBOLS.cuore[2]}</g></g>`,
    indovina: `<rect x="14" y="12" width="92" height="74" rx="8" fill="#e6a75c"/><rect x="22" y="20" width="76" height="58" rx="3" fill="#c9ecf7"/><g transform="translate(38 24) scale(.52)">${SYMBOLS.gatto[2]}</g>
      <path d="M20 84 a14 14 0 0 1 4 -27 a17 17 0 0 1 32 2 a13 13 0 0 1 4 25 Z" fill="#fff"/><path d="M66 38 a10 10 0 0 1 3 -19 a13 13 0 0 1 24 0 a10 10 0 0 1 6 19 Z" fill="#fff"/>
      <path d="M34 66 C34 58 47 58 46 66 C46 70 40 70 40 75" fill="none" stroke="#d8345f" stroke-width="4.500" stroke-linecap="round"/><circle cx="40" cy="81" r="2.600" fill="#d8345f"/>`,
    stelline: `<path d="M30 30 H90 C100 40 102 52 100 74 C99 86 92 90 84 90 H36 C28 90 21 86 20 74 C18 52 20 40 30 30 Z" fill="#ffffff" fill-opacity=".72"/>${star(44, 72, 11, 5.6, '#ffcb47')}${star(74, 70, 12, 6, '#ffb84d')}${star(59, 51, 10, 5, '#ffd966')}<rect x="28" y="18" width="64" height="13" rx="6" fill="#e6a75c"/><path d="M29 46 C28 54 28 62 29 70" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${star(100, 14, 9, 4.500, '#ffcb47')}${star(14, 20, 6, 3, '#ffcb47')}`
  };

  Object.assign(PLACES, {
    numeri: `<rect x="16" y="10" width="88" height="80" rx="9" fill="#b5683c"/><rect x="25" y="19" width="70" height="62" rx="3" fill="#fff6e6"/><path d="M25 31 H95 M25 50 H95 M25 69 H95" stroke="#c9b8a4" stroke-width="3"/>${[[34, 31, '#f2607f'], [47, 31, '#f2607f'], [60, 31, '#f2607f'], [86, 31, '#f2607f'], [34, 50, '#ffb84d'], [73, 50, '#ffb84d'], [86, 50, '#ffb84d'], [34, 69, '#5fa8e0'], [47, 69, '#5fa8e0'], [73, 69, '#5fa8e0'], [86, 69, '#5fa8e0']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8.500" fill="${c}"/>`).join('')}`,
    forme: `<rect x="16" y="50" width="40" height="40" rx="4" fill="#5fa8e0"/><path d="M36 10 L60 50 H12 Z" fill="#f2607f" stroke="#f2607f" stroke-width="3" stroke-linejoin="round"/><circle cx="82" cy="68" r="22" fill="#ffcb47"/><path d="M84 6 L100 26 L84 46 L68 26 Z" fill="#55ad84"/>${eyes(75, 89, 65)}${line('M77 74 C80 78 84 78 87 74')}`,
    parole: `<g transform="rotate(-7 38 62)"><rect x="12" y="38" width="50" height="50" rx="9" fill="#9c7fd6"/><path d="M37 48 L25 78 M37 48 L49 78 M29.500 68 H44.500" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(6 84 64)"><rect x="62" y="44" width="44" height="44" rx="8" fill="#f2607f"/><path d="M76 54 V78 M76 54 H84 C94 54 94 65 84 65 H76 M84 65 C96 65 96 78 84 78 H76" fill="none" stroke="#fff" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="rotate(-4 66 20)"><rect x="46" y="0" width="38" height="38" rx="7" fill="#ffcb47"/><path d="M74 12 C68 5 56 8 56 19 C56 30 68 33 74 26" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`
  });

  const ISLAND = c => `<ellipse cx="60" cy="100" rx="52" ry="14" fill="${c[0]}"/><path d="M8 101 C12 118 34 124 46 128 C56 134 64 132 72 127 C90 122 108 116 112 101 C100 112 20 112 8 101 Z" fill="${c[1]}"/>`;
  const ISLANDS = {
    emozioni: ['#8fd3b0', '#c79a72'], diario: ['#ffbccb', '#b98fd0'], disegno: ['#a7dc9b', '#c79a72'],
    memory: ['#cbb7f2', '#9079c0'], indovina: ['#8fd3b0', '#c79a72'], stelline: ['#ffdf8f', '#d59a63'],
    numeri: ['#ffc9a3', '#c98a6a'], forme: ['#9fdde0', '#6fa9b8'], parole: ['#e7bdf0', '#a97fc0']
  };

  /* Il paesaggio della casa: cresce man mano che si raccolgono stelline */
  const scene = have => {
    const flower = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V16" stroke="#3f9a70" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-6" r="5" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="4" fill="#ffd45e"/></g>`;
    const put = (id, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${SYMBOLS[id][2]}</g>`;
    return `<svg class="scene" viewBox="0 0 400 230" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      ${have('arcobaleno') ? `<g class="grow">${['#f58ba0', '#ffc37a', '#ffe9a3', '#a4dfc4', '#a9d3f7', '#cbb7f2'].map((c, i) => `<path d="M${40 + i * 12} 190 A${150 - i * 12} ${150 - i * 12} 0 0 1 ${340 - i * 12} 190" fill="none" stroke="${c}" stroke-width="12.500"/>`).join('')}</g>` : ''}
      <path d="M-900 150 C-700 110 -500 170 -300 140 S-40 116 60 140 S240 168 330 128 S560 150 700 130 S1000 110 1300 150 V240 H-900 Z" fill="#cbb7f2"/>
      ${have('castello') ? `<g class="grow">${put('castello', 276, 42, 1.05)}</g>` : ''}
      <path d="M-900 180 C-700 150 -400 190 -200 172 S60 146 170 166 S330 196 420 160 S700 180 1300 170 V240 H-900 Z" fill="#a5dcc0"/>
      ${have('alberi') ? `<g class="grow">${put('albero', 6, 92, .82)}${put('albero', -76, 86, .95)}${put('albero', 356, 104, .7)}${put('albero', 430, 88, .95)}</g>` : ''}
      <path d="M-900 214 C-600 190 -200 214 40 198 S300 206 440 196 S900 214 1300 200 V240 H-900 Z" fill="#7cc9a0"/>
      ${have('fiori') ? `<g class="grow">${flower(28, 196, '#ff8fa8')}${flower(60, 208, '#fff')}${flower(238, 203, '#b79bea')}${flower(262, 211, '#ff8fa8')}${flower(-50, 200, '#b79bea')}${flower(-130, 204, '#ff8fa8')}${flower(460, 204, '#ff8fa8')}${flower(540, 200, '#fff')}</g>` : ''}
      <g transform="translate(94 66) scale(.76)">${unicornBody}</g>
      ${have('mongolfiera') ? `<g class="grow drift">${put('mongolfiera', 326, -2, .62)}</g>` : ''}
      ${have('coniglio') ? `<g class="grow">${put('coniglio', 22, 172, .4)}</g>` : ''}
      ${have('gatto') ? `<g class="grow">${put('gatto', 218, 178, .36)}</g>` : ''}
      ${have('farfalle') ? `<g class="grow">${put('farfalla', 66, 108, .26)}${put('farfalla', 254, 128, .3)}${put('farfalla', 40, 60, .22)}</g>` : ''}
    </svg>`;
  };

  /* Icone dei pulsanti (24×24) */
  const ICONS = {
    casa: 'M3 11 L12 3 L21 11 M6 9.500 V20 H18 V9.500 M10 20 v-5 h4 v5', indietro: 'M14 5 L7 12 L14 19',
    voce: 'M4 9.500 v5 h4 l5 4 V5.500 l-5 4 Z M16.500 9 a4 4 0 0 1 0 6 M19 6.500 a8 8 0 0 1 0 11',
    annulla: 'M8 5 L4 9 L8 13 M4 9 H14 a5.500 5.500 0 0 1 0 11 H9', cestino: 'M4 7 H20 M9 7 V4 H15 V7 M6 7 L7 20 H17 L18 7 M10 11 V16 M14 11 V16',
    scarica: 'M12 4 V15 M7 10.500 L12 15.500 L17 10.500 M5 20 H19', si: 'M5 12.500 L10 17.500 L19 7', piu: 'M12 5 V19 M5 12 H19',
    mescola: 'M4 7 H7 C13 7 11 17 17 17 H20 M17 14 L20 17 L17 20 M4 17 H7 C9 17 10 16 11 14.500 M13 9.500 C14 8 15 7 17 7 H20 M17 4 L20 7 L17 10',
    lucchetto: 'M6 11 H18 V20 H6 Z M8.500 11 V8 a3.500 3.500 0 0 1 7 0 V11', gomma: 'M9 19 L4 14 L13.500 4.500 L20 11 L12 19 Z M8.500 9.500 L15 16 M9 19 H20',
    galleria: 'M4 5 H20 V19 H4 Z M4 16 L9 11 L13 15 L16 12.500 L20 16 M15.500 9 h.01', ancora: 'M19 12 a7 7 0 1 1 -2.200 -5.100 M19 4 V8 H15',
    matita: 'M4 20 L5 16 L16 5 L19 8 L8 19 Z', x: 'M6 6 L18 18 M18 6 L6 18', timbro: 'M9 11 C9 9 7.500 8 7.500 6.500 a4.500 3.500 0 0 1 9 0 C16.500 8 15 9 15 11 V13 H18 V17 H6 V13 H9 Z M6 20 H18'
  };
  const icon = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const svg = (inner, box = '0 0 100 100', cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  /* SVG autonomo, utilizzabile come immagine dentro un canvas */
  const url = (inner, box = '0 0 100 100', w = 200, h = 200) =>
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}">${inner}</svg>`);

  return {
    INK, SYMBOLS, MOODS, CLOUD, star, icon, svg, url, scene, unicornBody,
    symbol: id => svg(SYMBOLS[id][2]),
    mood: id => svg(`<path d="${CLOUD}" fill="${MOODS[id][1]}"/>${MOODS[id][2]}`),
    place: id => svg(ISLAND(ISLANDS[id]) + `<g transform="translate(0 10)">${PLACES[id]}</g>`, '0 0 120 134'),
    medal: (id, won) => svg(Array.from({ length: 12 }, (_, i) => `<circle cx="50" cy="14" r="12" fill="${won ? '#ffcb47' : '#d9d2e6'}" transform="rotate(${i * 30} 50 50)"/>`).join('') +
      `<circle cx="50" cy="50" r="36" fill="${won ? '#fff6da' : '#ece7f4'}"/>` + (won ? `<g transform="translate(24 24) scale(.52)">${SYMBOLS[id][2]}</g>`
        : `<path d="M41 42 C41 30 60 30 59 42 C59 50 50 49 50 57" fill="none" stroke="#8f82a8" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="67" r="4" fill="#8f82a8"/>`))
  };
})();
