# Contesto progetto Guido Quiz — da leggere ad ogni sessione

## ISTRUZIONI PER CLAUDE
- **Leggi questo file all'inizio di ogni sessione, sempre.**
- **Aggiorna questo file alla fine di ogni sessione, sempre.**
- Non chiedere cose già scritte qui.

---

## Cos'è Guido Quiz
App iOS (e presto Android) per prepararsi all'esame della patente B in Italia.
- Nome app: **Guido Quiz**
- Bundle ID: `com.t0ds.guidoapp`
- Repo: `github.com/emat0ds/guido-app`
- Stack: React Native / Expo SDK 57, Expo Router
- Owner: Emanuele Todini (`t0ds`)
- Versione in app.json: **2.0.2** (buildNumber 41 in app.json, EAS userà versionCode 5)
- Build 2.0.1 live su App Store (build 45, Oct 6 2026).
- Build 2.0.2 **live su App Store** (Nov 4 2026): 63 risposte corrette + 121 spiegazioni riscritte. ✅
- Build 2.0.0 approvata da Apple il 1 settembre 2026. Live sull'App Store.
- **Android**: versionCode 4 in app.json. AAB 2.0.0 (versionCode 3) già caricato su Play Console ma non usabile per test chiuso (versionCode già usato in produzione). Serve nuova build Android con versionCode 4.
- **Google Play**: test chiuso Alpha attivo. Mailing list tester creata. Serve caricare release nel canale Alpha per attivare link opt-in tester.
- **TODO Android**: fare build Android 2.0.1 (versionCode 4), caricarla nel canale Alpha, ottenere link opt-in, trovare 12 tester x 14 giorni.
- **TODO**: configurare prodotti in-app su Play Console (guido_premium 1,99€ e guido_richieste_extra 2,99€).

## Personaggio AI: Guido
L'assistente AI si chiama **Guido** — tono da istruttore di scuola guida, non da robot.
Target utenti: ragazzi 17-20 anni. Tono: diretto, positivo, né vecchio né finto giovane.
Nelle spiegazioni usare **linguaggio giovane** (istruzione esplicita dell'utente).
AI sottostante: Claude (Anthropic).

## Features principali
**Già in produzione (1.x):**
- Quiz ufficiali illimitati con spiegazioni
- Esame simulato (40 domande, 30 minuti)
- Guido AI: risponde a domande sul CdS
- Prezzi: gratis / 1,99€ (esami illimitati + 50 AI) / 2,99€ (200 AI)

**Novità della 2.0 (già implementate, live):**
- Statistiche avanzate: contatori corretti, punti forti/deboli
- Punteggio di prontezza esame aggiornato ogni giorno
- Grafico 7 giorni con accuratezza, confronto settimane
- Guido commenta i progressi (come istruttore, non come AI)
- Modalità pratica libera: domande casuali da tutte le aree
- `guidoSummary.ts` — logica commenti Guido

## URL importanti
- **Sito web app**: https://guidoquiz.it
- **Privacy Policy**: https://guidoquiz.it/privacy-policy/ (vecchio URL: emat0ds.github.io/guido-app/privacy-policy.html)
- **Email contatto**: etodini@gmail.com
- **TODO**: aggiornare Privacy Policy URL su Play Console al nuovo URL guidoquiz.it/privacy-policy/ (App Store già aggiornato con 2.0.1)
- **Nota**: "Fedal" è il detentore del copyright — non cambiare nelle policy

## File chiave
- `data/questions_with_explanations.json` — dataset domande (**7165 ID** dopo pulizia MIT)
- `assets/img_sign/` — immagini segnali e diagrammi incroci (solo fino a ~972.png)
- `src/lib/imageMap.ts` — mappa statica require() per le immagini
- `src/components/QuestionImage.tsx` — componente immagine (usa getSignImage)
- `app.json` — config Expo
- `eas.json` — profili build EAS

## Workflow bug fixing
- L'utente manda screenshot di bug → registro silenziosamente
- Quando dice "procedi" o "vai" → applico tutto in batch
- Poi commit + push (il push lo fa sempre l'utente dal suo terminale)
- `rm -f .git/HEAD.lock` prima del commit se necessario (il sandbox non riesce a farlo)

## Comandi build
```bash
# iOS build
eas build --platform ios --profile production
# Submit a TestFlight
eas submit --platform ios --latest
# Android build
eas build --platform android --profile production
```

## Testi lancio 2.0
Bozze pronte in `/Users/EmaTods/Developer/guido_launch_2.0.md`
- App Store description + release notes 2.0 già scritte e approvate
- **Promotional Text** (170 car, aggiornabile senza review): "Guido 2.0 è qui. La versione più grande di sempre. Spiegazioni migliorate, statistiche avanzate. Passare l'esame non è mai stato così facile. Aggiorna adesso."
- **IMPORTANTE**: leggere guido_launch_2.0.md prima di rispondere a qualsiasi domanda sui testi — non inventare.

## App Store Optimization (TODO)
- Sottotitolo attuale: "Preparati all'esame patente" (3 car rimasti su 30)
- Proposta migliore: "Quiz patente con spiegazioni" — più distintivo
- Parole chiave attuali: patente,quiz patente,patente B,codice della strada,esame patente,guida,autoscuola,teoria patente
- Il cambio sottotitolo richiede nuova build (non modificabile senza review)
- Analytics (Sep 2026): 1.800 impressioni, 51 page views (2.8% CTR), 18 download, 1.63% conversion

## Sito web guidoquiz.it (creato Sep 30 2026)
- Dominio: guidoquiz.it (register.it, gratuito)
- Hosting: GitHub Pages → repo emat0ds/guidoquiz.it
- CDN/HTTPS: Cloudflare (SSL Flexible, Always Use HTTPS attivo)
- Nameserver: clark.ns.cloudflare.com / mariah.ns.cloudflare.com
- Stack: HTML/CSS statico, zero dipendenze
- Brand: bianco + viola (#5b3fff), diverso dal dark dell'app
- Pagine live: / · /blog/ · /blog/come-passare-esame-patente-b/ · /autoscuole/ · /android/
- Articoli pubblicati: come-passare-esame-patente-b, domande-difficili-patente-b, neopatentati-regole
- Cadenza articoli: 1 nuovo articolo ogni 2 settimane (istruzione utente)
- Prossimi articoli da scrivere: "Segnali stradali: la guida completa", "Codice della strada: le 20 regole che tutti dimenticano", "Quanto costa la patente B in Italia nel 2026"
- TODO grafica: da rivedere quando c'è chiarezza sull'identità visiva
- TODO: registrare su Google Search Console per indicizzazione

## Watermark rimossi (PATENTATI.IT) — lista completa
383, 384, 385, 386, 595, 604, 607, 608, 614, 615, 617, 618, 620, 631, 632, 633, 636, 637, 638, 640, 642, 643, 646, 647, 648, 651, 652, 654, 661, 669, 676, 705.png

## Spiegazioni/domande corrette (ID) — lista completa
14, 342, 531, 545, 600, 653, 724, 894, 1062, 1091, 1334, 1347, 1348, 1454, 1682, 1920, 1940,
2200, 2221, 2247, 2258, 2383, 2442, 2453, 2465, 2490, 2506, 2507, 2613, 2647, 2652, 2724,
2752, 2772, 2812, 2836, 2876, 2935, 2990, 3082, 3287, 3330, 3432, 3522, 3570, 3580, 3628, 3647,
3674, 3689, 3695, 3696, 3704, 3712, 3755, 3777, 3783, 3843, 3853, 3876, 3911, 4209, 4276,
4282, 4284, 4424, 4741, 4743, 4760, 4797, 4815, 4818, 4849, 4902, 4913, 5044, 5054, 5383,
5451, 5548, 5782, 5957, 6213, 6954, 6957
- ID 2258: answer corretto da true a false
- ID 1091: img corretta a /img_sign/34.png
- ID 4209: domanda capitalizzata ("Il valore della distanza...")
- ID 5451: spiegazione cassonetti corretta (era VERO, è FALSO)
- ID 653: spiegazione "doppia curva" → "curva pericolosa"
- ID 2490: spiegazione corsia BUS riscritta (diceva VERO con risposta FALSO)
- ID 2935: spiegazione SS2 riscritta (parlava di "comunale" invece di Strada Statale)
- 31 domande capitalizzate (iniziavano minuscolo)

## Cosa include la build 2.0.1
- Fix tema chiaro/scuro (QuestionCard, AnswerButton, ripasso/index.tsx, lezione/[macroId].tsx)
- Spiegazioni corrette: ID 5451, 653, 2490, 2935
- Watermark rimosso da 642.png
- Versione bumped a 2.0.1, EAS build 45, versionCode 4

## Stato dataset domande (aggiornato)
- **7165 domande totali** nel JSON (era 7139 prima della pulizia MIT)
- **413 immagini** in assets/img_sign/ — tutte sostituite con originali MIT (zero watermark PATENTATI)
- **87 risposte corrette** allineate al MIT (sessione precedente)
- **26 articoli aggiunti** a domande che iniziavano senza articolo (es. "Conducente deve" → "Il conducente deve")
- **26 domande nuove** aggiunte (MIT 24799–24826, tema motociclisti/visibilità/rotaie tram)
- Matching MIT→DB: normalizzazione apostrofi (U+2019↔'), spazi prima punteggiatura, articoli iniziali
- Word ufficiale MIT: `uploads/domande-AB_italiano_23_04_2025.docx` (6577 domande)
- **TODO prossimo**: aggiungere spiegazioni a tutte le domande
- **Obiettivo futuro**: rilasciare dataset pulito open source

## Note tecniche ricorrenti
- Watermark removal: whiten lum<250 su bottom 25% full width (soglia 250, non 245)
- Le immagini JSON usano il campo `img` (non `image`) — es. `'/img_sign/383.png'`
- Il sandbox non può eliminare .git/HEAD.lock → l'utente lo fa dal terminale
- SSH push dal sandbox sempre fallisce → push sempre dal terminale utente
- PDF ufficiale MIT quiz: `data/domande-AB_italiano_23_04_2025.pdf`
- Neopatentati (aggiornato): 75 kW/t e 105 kW max (non più 55 kW/t e 70 kW)
- Filobus ≠ Tram: filobus NON ha precedenza assoluta (solo tram su rotaie, art. 145 CdS)
- EAS ignora buildNumber in app.json quando usa version source remote — usa il suo contatore (era 43, ora 45)
