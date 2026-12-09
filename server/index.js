require('dotenv').config();
const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '10kb' }));

const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Protezioni ──────────────────────────────────────────────────────
// 1. Si risponde solo alle domande ufficiali dell'app: testo e spiegazione si leggono
//    da domande.json (rigenerarlo quando cambiano i dati, vedi README in fondo al file).
//    Così il server non si può usare come chatbot generico.
// 2. Limite di chiamate per indirizzo IP (in memoria: basta per un solo server).
const DOMANDE = require('./domande.json');
const normalizza = (t) => String(t || '').trim();
const senzaMarkdown = (t) =>
  String(t || '')
    .replace(/\*\*(.+?)\*\*/gs, '$1')
    .replace(/__(.+?)__/gs, '$1')
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|[.,;:!?)]|$)/gs, '$1$2')
    .replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/^\s*[-*\u2022]\s+/gm, '')
    .trim();

const LIMITE_MINUTO = 10;
const LIMITE_GIORNO = 150;
const chiamate = new Map(); // ip -> { minuto, nMinuto, giorno, nGiorno }

function troppeChiamate(ip) {
  const ora = Date.now();
  const minuto = Math.floor(ora / 60000);
  const giorno = Math.floor(ora / 86400000);
  const c = chiamate.get(ip) || { minuto, nMinuto: 0, giorno, nGiorno: 0 };
  if (c.minuto !== minuto) { c.minuto = minuto; c.nMinuto = 0; }
  if (c.giorno !== giorno) { c.giorno = giorno; c.nGiorno = 0; }
  c.nMinuto += 1;
  c.nGiorno += 1;
  chiamate.set(ip, c);
  if (chiamate.size > 50000) chiamate.clear();
  return c.nMinuto > LIMITE_MINUTO || c.nGiorno > LIMITE_GIORNO;
}

app.set('trust proxy', 1); // Railway passa l'IP vero in X-Forwarded-For

const SYSTEM_PROMPT = `Sei Guido, un esperto di codice della strada italiano.
Quando uno studente risponde a una domanda sulla patente, spieghi il concetto in modo chiaro e conciso.
Vai dritto al punto senza preamboli. Massimo 3 frasi. Non usare elenchi puntati.
Scrivi in testo semplice: niente grassetto, niente asterischi, niente markdown, niente titoli.
L'app mostra il testo così com'è, quindi i simboli di formattazione si vedrebbero.`;

app.post('/ask-guido', async (req, res) => {
  const { isCorrect } = req.body || {};
  const question = normalizza(req.body && req.body.question);

  if (!question) {
    return res.status(400).json({ error: 'Campo "question" obbligatorio.' });
  }
  if (!Object.prototype.hasOwnProperty.call(DOMANDE, question)) {
    return res.status(403).json({ error: 'Domanda non riconosciuta.' });
  }
  if (troppeChiamate(req.ip)) {
    return res.status(429).json({ error: 'Troppe richieste, riprova più tardi.' });
  }
  // Stessa frase può avere figure diverse (e spiegazioni diverse): si usa quella
  // mandata dall'app se è una delle ufficiali; altrimenti (app vecchia) la si accetta
  // solo corta, oppure si usa l'unica spiegazione nota.
  const note = DOMANDE[question];
  const inviata = normalizza(req.body && req.body.explanation);
  const explanation = note.includes(inviata)
    ? inviata
    : note.length === 1
      ? note[0]
      : inviata.slice(0, 600);

  const userMessage = isCorrect
    ? `Lo studente ha risposto correttamente a questa domanda: "${question}". Spiegazione ufficiale: "${explanation}". Rinforza brevemente il concetto chiave.`
    : `Lo studente ha risposto in modo errato a questa domanda: "${question}". Spiegazione ufficiale: "${explanation}". Spiega perché la risposta corretta è quella giusta.`;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    // Rete di sicurezza: se il modello usa comunque il markdown, lo togliamo (l'app mostra testo semplice).
    const text = senzaMarkdown(message.content[0]?.text ?? '');
    // 'response' è il campo che leggono le app già sullo store (fino alla 2.x): senza, vedevano risposte vuote.
    res.json({ reply: text, response: text });
  } catch (err) {
    console.error('Errore Anthropic:', err.message);
    res.status(502).json({ error: 'Errore nella generazione della risposta.' });
  }
});

app.listen(port, () => {
  console.log(`Guido server in ascolto su porta ${port}`);
});

// README: quando cambiano le domande o le spiegazioni dell'app, rigenerare domande.json
// (testo della domanda -> elenco delle spiegazioni ufficiali) da data/questions_with_explanations.json.
