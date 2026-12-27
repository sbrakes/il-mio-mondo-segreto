# Il Mio Mondo Segreto

Un piccolo mondo di diari, disegni e giochi per bambine e bambini intorno ai 6 anni. È una pagina web che si installa sul telefono come un'app e funziona anche senza internet.

Nessun account, nessun server, nessuna pubblicità, nessuna statistica, nessuna libreria esterna.

## Cosa c'è dentro

| Luogo | Cosa si fa |
| --- | --- |
| **Le emozioni** | Otto nuvole tra cui scegliere, cosa è successo, un pensiero se si vuole. Per le emozioni difficili c'è un respiro guidato. |
| **Il diario** | Pagine con idee per iniziare, adesivi e un lucchetto che si apre con tre disegni. |
| **Disegna** | Undici colori più l'arcobaleno, tre grandezze, timbri, gomma, annulla, galleria e immagini PNG da scaricare. |
| **Memory** | Otto coppie di carte, senza tempo. |
| **Indovina** | Si spostano le nuvole e si indovina l'immagine nascosta. |
| **Stelline** | Si guida l'unicorno con il dito per 40 secondi. |
| **Numeri** | Contare, sommare e sottrarre fino a 20. I disegni si toccano per contarli. Sei livelli. |
| **Forme** | Sette figure da costruire trascinando cerchi, triangoli, quadrati, rettangoli, rombi e semicerchi. Poi si cercano le forme. |
| **Parole** | Leggere una parola, comporla con sillabe o lettere, scrivere 18 lettere in stampatello con il dito. Quattro livelli. |

In Numeri e Parole la difficoltà si regola da sola in base alle risposte; si può cambiare in **Per i grandi**. Sbagliare non toglie nulla.

Le stelline fanno crescere il paesaggio della schermata iniziale (fiori, arcobaleno, alberi, farfalle, castello, mongolfiera, coniglietto, gattino). Ci sono undici medaglie. Le stelline non si perdono mai.

Le scritte sono in stampatello maiuscolo, il primo carattere che si impara a scuola. Si può cambiare nella sezione **Per i grandi**.

## Installarla su Android

1. Apri l'indirizzo dell'app con **Chrome**.
2. Tocca i tre puntini in alto a destra.
3. Scegli **Aggiungi a schermata Home**, poi **Installa**.

Conviene installarla prima di iniziare a usarla, e usarla sempre dalla stessa icona.

## Privacy e perdita dei dati

- Diario, emozioni e disegni restano nel browser del dispositivo. L'app non li invia a nessuno.
- Una regola nella pagina (Content Security Policy) impedisce al browser di caricare contenuti da altri siti o di inviarvi dati.
- La lettura a voce alta usa solo voci installate sul dispositivo.
- **Cancellando i dati del browser o del sito si perde tutto.** Può succedere anche disinstallando l'app, cambiando telefono o usando una finestra in incognito.
- In **Per i grandi → Copia di sicurezza** si salva un file con tutto il contenuto, da cui si può ripristinare. Il file non è protetto da password.
- Il lucchetto del diario tiene lontani i curiosi, ma non cifra i testi.
- GitHub, che ospita i file dell'app, può registrare gli indirizzi IP di chi la scarica, come ogni sito. Non riceve i contenuti del diario.

## Struttura

```
index.html              pagina unica
styles.css              aspetto
art.js                  illustrazioni SVG originali
games.js                Numeri, Forme e Parole
app.js                  altre schermate, salvataggio, avvio
sw.js                   funzionamento senza internet
manifest.webmanifest    installazione come app
fonts/  icons/          caratteri e icone, tutti locali
tests/                  prove automatiche
```

Non c'è nulla da compilare. Per provarla sul computer: `python3 -m http.server`, poi apri `http://localhost:8000`.

**Dopo ogni modifica aumenta `VERSION` in `sw.js`**, altrimenti chi ha già aperto l'app continua a vedere la versione precedente.

I testi e i progressi stanno in `localStorage` (chiavi `imms:`), i disegni in IndexedDB (`imms-disegni`). Tutti i siti GitHub Pages dello stesso utente condividono la stessa memoria del browser: su quell'account pubblica solo pagine di cui ti fidi.

## Prove

```
cd tests
npm install
npx playwright install chromium
npm test
```

Provano i percorsi principali in Chromium con le misure e il tocco di un Pixel 7. Con `BASE_URL=https://…/` si prova il sito pubblicato.

## Pubblicazione

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**.

## Caratteri

[Grandstander](https://github.com/Etcetera-Type-Co/Grandstander) e [Andika](https://software.sil.org/andika/), entrambi con licenza SIL Open Font License (testi in `fonts/`).
