# Frontend (React)

Il frontend sta in `src/`. React 19 + TypeScript, bundlato da Vite.

## Struttura

```
src/
├── main.tsx                 entry point
├── App.tsx                  router (/, /overlay)
├── index.css                Tailwind
├── types.ts                 tipi del frontend + alias dei tipi generati
├── bindings.ts              generato da Rust: comandi, tipi ed eventi Tauri
├── mocks.ts                 dati finti per la Dashboard
├── assets/                  badge e trofei (bronze/silver/gold/platinum/cheevo)
├── constants/
│   ├── toastLimits.ts       limiti dei campi toast
│   └── toastThemes.ts       tavolozze e temi degli stili
├── utils/
│   ├── toastSettings.ts     clamp + salvataggio impostazioni
│   ├── toastTests.ts        payload e comandi dei toast di prova
│   └── utils.ts             scelta del trofeo in base ai punti
├── store/store.ts           store Zustand
├── hooks/                   listener eventi Tauri e timer
├── pages/
│   ├── Overlay.tsx          pagina della finestra overlay
│   ├── Panel.tsx            pannello di gioco (partita, aspetto e prove dei toast)
│   └── SettingsPage.tsx     sezione Impostazioni della dashboard
└── components/
    ├── Dashboard/
    ├── Sidebar/
    ├── CredentialsForm/
    ├── EmulatorSettingsForm/
    ├── ToastSettingsForm/
    ├── ToastPreview/
    ├── ToastQueue/
    ├── AchievementToast/
    ├── GameStatusToast/
    ├── NoticeToast/         avvisi dell'app nell'overlay
    └── PanelSettings/       combo e apertura automatica del pannello
```

## Routing

`App.tsx` crea il router con `createBrowserRouter`:

| Percorso | Pagina |
|---|---|
| `/` | `Dashboard` |
| `/overlay` | `Overlay` |
| `/panel` | `Panel` |

La finestra `main` di Tauri apre `/`, la finestra `overlay` apre `/overlay` e
la finestra `panel` apre `/panel` (vedi `tauri.conf.json`).

## Componenti

```
Dashboard
├── Sidebar                  sezioni "dashboard" e "settings"
├── sezione dashboard        gioco corrente + pulsanti di simulazione
└── SettingsPage
    ├── SettingsSection      titolo + descrizione + pannello
    ├── CredentialsForm      username + API key
    ├── ToastSettingsForm     aspetto dei toast
    │   └── ToastPreview      anteprima statica dei toast
    ├── EmulatorSettingsForm percorso log, bersaglio, rilevamento automatico, prova aggancio
    ├── StartupSettings       avvio automatico con Windows
    ├── PanelSettings         combinazione per aprire il pannello + apertura automatica
    └── LogSettings           apre la cartella dei log

Overlay
└── ToastQueue               coda animata (Framer Motion / AnimatePresence)
    ├── AchievementToast
    │   └── AchievementToastContainer + tema da toastThemes
    ├── GameStatusToast
    │   └── AchievementToastContainer + tema da toastThemes
    └── NoticeToast          titolo + testo, tema di GameStatusToast

Panel                        scheda del gioco: progresso, obiettivi mancanti,
                             sessione, "Silenzia notifiche"
```

## Aspetto della GUI

Dashboard e Impostazioni seguono gli schemi di RetroAchievements (**scuro**,
**nero**, **chiaro**), ricavati da RAWeb (`resources/css/theme.css`,
`button.css`, `progress.css`) e definiti in `tailwind.config.js` e
`src/index.css`.

| Token | Scuro | Uso |
|---|---|---|
| `ink-900` / `ink-950` / `ink-850` | `#1a1a1a` / `#161616` / `#232323` | sfondo pagina, embed, box |
| `ink-800` / `ink-600` / `ink-500` | `#2a2a2a` / `#2a2a2a` / `#5a5a5a` | hover, bordi, divider |
| `fg` / `fg-muted` / `fg-faint` | `#c8c8c8` / `#a3a3a3` / `#7d7d7d` | testo, secondario, note |
| `accent` | `#2c97fa` | titoli e bordo dei titoli (grigio scuro nel chiaro) |
| `bar` | `#2c97fa` | focus, selezione, stato attivo e barra softcore |
| `gold` | `#cc9900` | pulsanti, link, hardcore, badge 100% |
| `danger` | `#ff5252` | errori e stato watcher |

Lo schema **nero** abbassa le superfici a `#0a0a0a`/`#141414`/`#000`; lo schema
**chiaro** usa `#f8f8f8`/`#fff`/`#f1f1f1`, testo `#424242`, oro `#a87e00` e blu
`#0b71c1`, come i temi RA. I colori sono variabili CSS, quindi le classi non
cambiano al cambio tema.

Il font è **Verdana** (con Arial di riserva) sia per il testo sia per i titoli,
come sul sito; **Cascadia Mono** resta per numeri, percorsi e metadati. I tratti
caratteristici di RA sono: titoli con bordo inferiore di 1px, pulsanti oro su
fondo embed con bordo sottile, angoli da 4px e badge con bordo da 2px. La barra
del gioco è alta 6px con bordo ed è oro in hardcore, blu altrimenti.

Il tema si sceglie in **Impostazioni → Tema** (`ThemeSettings`):
`saveScheme()` scrive `ui.json` e applica subito
`data-scheme="dark|black|light"` sull'elemento `html`; lo schema viene anche
copiato in `localStorage` per applicarlo prima del primo render. Per la finestra
principale `applyScheme()` aggiorna `setTheme` e `setBackgroundColor`, mentre
l'overlay trasparente resta invariato.

Le classi condivise stanno in `src/index.css` (`@layer components`): `.field`,
`.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`, `.label`,
`.panel`, `.meta`.

Il `body` non ha sfondo: la finestra `overlay` deve restare trasparente.

### Toast

`AchievementToast` e `GameStatusToast` sono **un solo componente per tipo**:
leggono `settings.style` e prendono classi e testi da
`src/constants/toastThemes.ts` (`ACHIEVEMENT_THEMES` e `GAME_STATUS_THEMES`).
Aggiungere uno stile significa aggiungere una voce alla tabella, non un nuovo
componente.

`AchievementToastContainer` è il wrapper comune: applica font,
larghezza/altezza e colori dalle impostazioni e gestisce il pop della card e
l'uscita (Framer Motion). Ogni stile ha una coreografia di ingresso diversa:
classic sale di 6 px e scala da 0.96, RA scatta dall'alto a step (`steps`),
PS4 scivola inclinata dal lato della posizione, PS5 emerge da una sfocatura,
Xbox 360 arriva dal lato con rimbalzo; PS4 e Xbox 360 seguono la direzione
della posizione scelta, gli altri hanno un ingresso proprio. `TOAST_MOTION`
tiene durata, uscita e `popDuration` per stile; il dettaglio interno cambia con
`data-toast-style` sul container. `ToastQueue` usa `AnimatePresence`
in `popLayout` con `layout` sulle card: quando il toast in testa scade gli altri
scorrono su invece di saltare, e gli arrivi simultanei sono scaglionati (70 ms
l'uno dall'altro, massimo tre). Il ritardo di ogni card arriva alle animazioni
CSS interne come `--toast-entry-delay`, quindi badge, trofeo, testi e riflessi
partono quando la card è arrivata davvero.

Le animazioni di dettaglio stanno in `src/index.css`: il badge fa uno scatto
diverso per stile (`.toast-pop`: scala con rimbalzo, clip a step, oscillazione
inclinata, scala morbida, capriola 3D), PS4 ha una barra d'accento che cresce
dall'alto (`.toast-card::before`), il trofeo del grado rimbalza solo su PS4/PS5
(`.toast-trophy`), etichetta/titolo/dettagli entrano in cascata con tempi e
curve per stile (`.toast-reveal-1..3`: dissolvenza, clip da sinistra a step,
scivolamento da sinistra, salita morbida, rimbalzo). Oro e platino hanno il
riflesso diagonale una tantum (`.toast-shine`); al completamento del gioco la
card manda anche un breve alone col colore d'accento (`.toast-complete-glow`) e
il platino entra con uno scatto (`.toast-platinum`); il badge Hardcore pulsa
una volta all'ingresso (`.toast-hardcore-pulse`). `disableEntryAnimation`
(anteprime statiche) ferma tutte le animazioni interne con `.toast-static`; con
`prefers-reduced-motion` durata e ritardi si azzerano e l'entrata resta una
semplice dissolvenza.

Il container calcola variabili CSS usate dai temi: `--toast-pad` (spazio
orizzontale) e `--toast-badge` (lato del badge), derivate da altezza e font;
`--toast-bg`, `--toast-text` e `--toast-accent` vengono invece dalle
impostazioni. I testi dei temi usano `em`, quindi **fontSize scala anche PS4,
PS5 e Xbox 360**, non solo il classico. I temi applicano i colori tramite
queste variabili: niente tinte fisse, così ogni stile è personalizzabile.

Lo sfondo di PS4 e Xbox 360 è una sfumatura derivata da `--toast-bg` con
`color-mix()`, così resta fedele allo stile anche cambiando colore. Il colore
d'accento colora la barra laterale PS4, la barra superiore e il gamerscore
Xbox 360, le etichette PS4/PS5 e i punti nel classico; le descrizioni usano il
colore del testo con opacità ridotta.

PS4 e PS5 mostrano il trofeo del grado come una piccola medaglia sul badge; lo
stile Xbox 360 non lo usa e mette il gamerscore a destra.

Al completamento del gioco, `GameStatusToast` sovrappone `platinum.png`
all'icona (o lo mostra da solo se l'icona manca) e aggiunge un alone alla card
(`completedGlowClass` del tema), oltre alle animazioni descritte sopra.

`ToastQueue` posiziona la pila con `position: fixed` in base a
`settings.position` (8 posizioni) e a `offsetX`/`offsetY`.

## Store (Zustand)

`src/store/store.ts`:

```ts
{
  queue: ToastItem[];      // toast da mostrare, in ordine
  settings: ToastSettings; // aspetto corrente
  add(item);               // accoda
  pop();                   // rimuove il toast in testa
  setSettings(settings);
}
```

Lo store della finestra overlay non è condiviso con la dashboard (sono due
webview distinti): lo storico degli achievement vive nel backend e la
Dashboard lo legge con `get_achievement_history`.

## Hook

| Hook | Dove | Cosa fa |
|---|---|---|
| `useAchievement` | Overlay | ascolta `achievement-sent` e accoda il toast |
| `useGameStatus` | Overlay | ascolta `game-loaded` e accoda il toast |
| `useGameCompleted` | Overlay | ascolta `game-completed` e accoda un toast "gioco completato" |
| `useOverlayNotice` | Overlay | ascolta `overlay-mode` e `panel-blocked` e accoda un avviso |
| `useNotificationsMuted` | Overlay | tiene allineato il flag `muted` dello store con il backend; con `muted` lo store scarta tutto tranne gli avvisi |
| `useToastSettingsSync` | Overlay | carica `toastSettings` da `settings.json` all'avvio e ascolta `toast-settings-updated` |
| `useToastAutoDismiss` | Overlay | un solo timer legato al toast in testa: dopo `durationMs` fa `pop()` |

`useToastAutoDismiss` è legato all'id del toast in testa (non a un timer per
evento): con più toast ravvicinati ognuno resta a schermo esattamente per la
durata configurata.

## Impostazioni dei toast

`ToastSettingsForm` carica e salva `settings.json` tramite
`@tauri-apps/plugin-store`. `saveToastSettings()` (in
`src/utils/toastSettings.ts`):

1. salva su store;
2. emette `toast-settings-updated`, così l'overlay aperto si aggiorna subito
   senza riavvio.

Lo stesso form è usato nel pannello di gioco (scheda **Toast**, con la prop
`embedded` per l'anteprima a tutta larghezza): valgono le stesse impostazioni,
salvate nello stesso file. Ogni istanza ascolta `toast-settings-updated`, così
Impostazioni e pannello non si sovrascrivono con valori vecchi. Dopo il
salvataggio compare la conferma «Impostazioni salvate.», che sparisce da sola
dopo qualche secondo.

Nel form i valori numerici sono **slider** con valore corrente in oro e limiti
scritti sotto la barra (la durata è in secondi). L'anteprima in alto è
**sticky**: resta visibile mentre si scorrono i controlli, ha due tab
(Achievement / Stato gioco) e si aggiorna a ogni movimento senza salvare.

Prima del salvataggio i valori sono limitati con `clampToastSettings()`.

Campi (`ToastSettings`):

| Campo | Default | Limiti |
|---|---|---|
| `style` | `classic` | `classic` · `ra` · `ps4` · `ps5` · `xbox360` |
| `position` | `top-left` | 8 posizioni (angoli, lati, centro alto/basso) |
| `offsetX` / `offsetY` | 8 px | 0–200 |
| `durationMs` | 3000 | 1000–10000 |
| `fontSize` | 14 | 10–32 |
| `width` | 384 | 200–600 |
| `height` | 64 | 40–160 |
| `backgroundColor` | dipende dallo stile | tutti gli stili |
| `textColor` | dipende dallo stile | tutti gli stili |
| `accentColor` | dipende dallo stile | tutti gli stili |

I colori di partenza di ogni stile sono in `TOAST_STYLE_COLORS`
(`src/constants/toastThemes.ts`): classico nero/bianco, RetroAchievements
`#232323` con titolo blu e accento oro, PS4 blu, PS5 bianco, Xbox 360 verde.
`normalizeToastSettings()` completa le impostazioni salvate prima
dell'introduzione di `accentColor` usando la tavolozza dello stile.

Scegliere uno stile nel form riporta i colori alla tavolozza di quello stile;
il pulsante **Ripristina i colori dello stile** fa la stessa cosa senza
cambiare stile. Font, larghezza e altezza valgono per tutti gli stili: nei temi
console badge e testi si ridimensionano di conseguenza.

In sviluppo la rotta `/toast-lab` (solo con `npm run dev`) mostra tutti gli
stili a tre dimensioni, utile per confronti e screenshot.

## Icone e trofei

`checkTrophy(points)` in `src/utils/utils.ts`:

| Punti | Trofeo |
|---|---|
| ≤ 10 | bronzo |
| 11–20 | argento |
| > 20 | oro |

PS4 e PS5 usano il trofeo come medaglia sul badge; lo stile Xbox 360 non usa
il trofeo: mostra i punti come `NG`.

## Dashboard

La sezione dashboard mostra:

- **Gioco corrente** — titolo, icona e progresso (`unlocked/total`) ricevuti da
  `game-loaded`, aggiornati da `game-progress-updated` a ogni sblocco e azzerati
  da `game-unloaded` alla chiusura del gioco; se il log segnala `hardcore
  enabled` compare il badge **Hardcore**;
- **Profilo RetroAchievements** — quando l'account è collegato invoca
  `get_user_stats` e mostra rank (con il totale dei classificati), punti (con i
  punti veri come nota), giochi completati (con i battuti come nota), giochi
  giocati, avatar e nome utente, più l'ora dell'ultima lettura. Il chip in alto
  apre il profilo RA nel browser (`open_ra_profile`), **Aggiorna** forza la
  lettura saltando la cache del backend, e durante il primo caricamento il
  pannello mostra quattro celle skeleton; errori e caricamento restano dentro
  il pannello, senza nascondere il resto;
- **Ultimi completamenti** — fino a cinque award `Mastery/Completion`
  restituiti da `get_user_stats`, con icona, console, badge 100% e data del
  premio;
- **Banner credenziali** — se `get_credentials` risponde `has_api_key: false`
  compare un avviso che porta a Impostazioni;
- **Stato emulatori** — ascolta `watcher-status` e mostra un pallino
  verde/giallo/rosso con nome e messaggio per ogni emulatore (chiave `id`,
  quindi due emulatori possono condividere lo stesso log);
- **Achievement recenti** — legge `get_achievement_history` al montaggio e
  ascolta `achievement-sent` per aggiungere i nuovi in cima (max 20, badge,
  titolo, descrizione, gioco di provenienza e punti). Lo storico è persistito
  in `history.json`, quindi resta anche dopo un riavvio; gli achievement
  salvati prima dell'introduzione di `game_title` mostrano solo le altre righe.

I pulsanti di simulazione della Dashboard (`simulate_achievement` /
`simulate_game_status`) sono dentro un `details` "Strumenti di sviluppo"
visibile solo con `import.meta.env.DEV`: non compaiono nella build di
produzione. Il pannello di gioco ha invece prove sempre disponibili, raccolte
in `src/utils/toastTests.ts` (`test_achievement`, `simulate_game_status`,
`simulate_game_completed`); `test_achievement` non tocca lo storico.

## Pannello di gioco

`Panel` (finestra `panel`, sopra l'emulatore) ha due schede:

- **Partita** — titolo, icona, progressione, durata e sblocchi della sessione,
  elenco degli obiettivi ancora da sbloccare e pulsante per silenziare i toast;
- **Toast** — lo stesso `ToastSettingsForm` delle Impostazioni (stile, colori,
  posizione, durata e misure) con anteprima, più i pulsanti **Prova
  achievement**, **Prova stato gioco** e **Prova completamento**: invocano
  `test_achievement`, `simulate_game_status` e `simulate_game_completed`,
  quindi il toast passa dalla coda vera dell'overlay con le impostazioni
  salvate e la prova non entra nello storico. Le schede si cambiano anche con
  le frecce e il form resta montato, così le modifiche non salvate non si
  perdono. Se le notifiche sono silenziate la scheda lo segnala, perché i test
  non comparirebbero.

Esc o la combo chiudono il pannello e riportano il focus al gioco in entrambe
le schede.

## Credenziali

`CredentialsForm` salva username e API key, e ha un pulsante **Verifica
credenziali** che invoca `verify_credentials`: il backend interroga
`API_GetUserProfile` e risponde `Ok` oppure con un messaggio d'errore che il
form mostra sotto i campi. Se il campo API key è vuoto la verifica usa la
chiave già salvata.

Quando esistono credenziali salvate compare anche **Rimuovi credenziali**:
dopo una conferma invoca `delete_credentials` e svuota il form. È l'unico modo
per cancellare davvero la API key, visto che salvare con il campo vuoto la
mantiene.

## Avvio

`StartupSettings` (sezione "Avvio" delle Impostazioni) usa
`@tauri-apps/plugin-autostart` per leggere e cambiare l'avvio automatico con
il sistema operativo. L'app parte ridotta nella tray.

## Diagnostica

`LogSettings` (sezione "Diagnostica") ha il pulsante **Apri cartella log**, che
invoca `open_log_folder` e apre Esplora risorse sul file di log del backend.
Serve a leggere gli errori in produzione, dove stderr non è visibile.

## Emulatori

`EmulatorSettingsForm` ha **Rileva automaticamente**, che invoca
`detect_emulators` e aggiunge RetroArch, PCSX2 e Dolphin solo se il loro log
esiste davvero nei percorsi comuni. Per ogni emulatore **Prova aggancio**
invoca `probe_emulator` e mostra se il log è leggibile e se la finestra o il
processo sono agganciabili in quel momento.

## Error boundary

`App` avvolge il router in `ErrorBoundary`: se un componente lancia durante il
render, al posto della finestra bianca compare un messaggio con il pulsante
**Riprova**.
