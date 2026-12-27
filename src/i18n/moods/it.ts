import type { MoodDict } from './tr';

export const itMood: MoodDict = {
  question: 'Prima di iniziare questa attività, come ti senti in questo momento?',
  hint: 'Non c’è una risposta giusta o sbagliata. Ho una lettera proprio per te.',
  skip: 'Salta per ora',
  greeting: 'Caro/a {name},',
  signature: 'Da chi ti conosce meglio,\ntu 💛',
  another: 'Un’altra lettera',
  start: 'Sono pronto, iniziamo',
  screenTitle: 'Il me del futuro',
  opening: 'Hai una lettera 💌',
  labels: {
    unmotivated: 'Molto demotivato',
    tired: 'Stanco',
    stressed: 'Stressato',
    anxious: 'Spaventato',
    overwhelmed: 'Sopraffatto',
    unsure: 'Indeciso',
    calm: 'Calmo',
    ready: 'Pronto',
    excited: 'Entusiasta',
  },
  letters: {
    unmotivated: [
      'Lo so, in questo momento non hai nessuna voglia di “{task}”. Non è pigrizia; il tuo cervello fa solo sembrare l’inizio più difficile di quello che è.\n\nAffare fatto? Fai solo il primo piccolo passo, al resto pensiamo dopo. La voglia di solito arriva dopo aver iniziato, non prima.',
      'Essere demotivati è del tutto normale, e non ti metterò fretta.\n\nProva solo 2 minuti: apri una cosa per “{task}”, guarda una sola cosa. Se dopo 2 minuti vuoi smettere, puoi. Ma probabilmente andrai avanti, perché lo fai sempre.',
      'Oggi niente motivazione, va bene. Non ci serve; basta un piccolo passo.\n\nRicorda quanto ti sentirai leggero quando “{task}” sarà finito. Regala questa leggerezza al te del futuro. Solo il primo passo, promesso.',
    ],
    tired: [
      'Sei stanco e lo vedo. Oggi non devi essere perfetto.\n\nScegli il passo più facile di “{task}” e fallo con calma. Andare piano è comunque andare avanti. Quando avrai finito, ti sarai meritato una bella pausa.',
      'Forse hai poca energia, ma non è zero, e basta così.\n\nBevi un bicchiere d’acqua, rilassa le spalle e poi fai solo un passo di “{task}”. Sii gentile con te; provarci anche da stanco vale tantissimo.',
      'Oggi andiamo con la marcia bassa, e va benissimo così.\n\nFacciamo “{task}” a piccoli pezzi, con un respiro profondo dopo ognuno. Sono qui e sono fiero di te.',
    ],
    stressed: [
      'Prima di tutto respira: inspira per quattro secondi, trattieni per quattro, espira per quattro.\n\n“{task}” non è grande come sembra. Non devi fare tutto adesso, solo il prossimo piccolo passo. Una cosa alla volta. Ce la puoi fare.',
      'Lo stress dimostra che questa cosa ti importa, e non è un male.\n\nOra concentrati solo su questo momento. Un passo di “{task}”, poi un altro. Il resto lascialo al timer.',
      'Metti da parte tutto il resto che hai in testa; può aspettare.\n\nIl tuo unico compito adesso è “{task}”, e solo il suo primo passo. Abbassa le spalle, rilassa la mascella. Lo finiremo con calma, senza fretta.',
    ],
    anxious: [
      'Avere paura dimostra che ci tieni. Il coraggio non è non avere paura, ma provarci anche con la paura.\n\nIl primo passo di “{task}” è piccolo e sicuro. Sbagliare è permesso. Sono sempre dalla tua parte.',
      'Ringrazia la parte di te che si preoccupa; cerca di proteggerti. Ma questa volta al volante ci sei tu.\n\nAnche se “{task}” andasse male, non sarebbe la fine del mondo. Molto probabilmente andrà molto meglio di quanto pensi. Inizia e basta.',
      'Hai già avuto paura di altre cose e le hai superate tutte. Questa è una di quelle.\n\nNon devi essere perfetto in “{task}”; provarci basta. Fai un piccolo passo, poi guarda come ti senti.',
    ],
    overwhelmed: [
      'Sembra che tutto ti stia cadendo addosso insieme, lo so. Ma adesso guardiamo una cosa sola: “{task}”.\n\nEd è già divisa in piccoli passi. Il resto della lista per ora non esiste. Solo il primo passo, il resto dopo.',
      'Fermati e respira. Non devi risolvere tutto oggi.\n\nNon guardare tutta la montagna, solo il sasso davanti a te. Il primo sasso di “{task}” è minuscolo. Sollevalo, poi guardiamo il prossimo.',
      'Sentirsi sopraffatti significa che ti importano tante cose. Ma non devi portarle tutte insieme.\n\nPer ora solo “{task}”. Fai partire il timer e fai un solo passo. Al resto penseremo insieme più tardi.',
    ],
    unsure: [
      'Non sapere da dove iniziare è normalissimo. Per questo abbiamo diviso il lavoro in piccoli passi per te.\n\nGuarda il primo passo di “{task}” e fai solo quello. Fare invece di pensare è il modo più rapido per vincere l’indecisione.',
      'Non aspettare l’inizio perfetto; potrebbe non arrivare mai. Qualsiasi inizio è meglio di nessun inizio.\n\nScegli il passo di “{task}” che sembra più facile. Non c’è una scelta sbagliata. La strada si chiarisce mentre ti muovi.',
      'Forse ti senti confuso, ed è normale. La chiarezza di solito arriva dopo aver iniziato.\n\nFai il primo passo di “{task}” e chiediti: “E adesso?”. La risposta arriverà da lì. Credo in te.',
    ],
    calm: [
      'Essere calmi è un ottimo inizio. Usiamo questa energia serena.\n\nProcedi con “{task}” passo dopo passo, senza fretta. Quando avrai finito, aggiungerai un po’ di orgoglio a questa calma.',
      'Oggi c’è un bell’equilibrio dentro di te; prenditene cura.\n\nEntra in “{task}” con il tuo ritmo. Metti via il telefono e resta solo con questa cosa. In questo stato fai un lavoro splendido.',
      'Una mente calma è il tuo strumento più forte, e adesso è il momento perfetto.\n\nNon dimenticare di farti un piccolo regalo quando “{task}” sarà finito. Grazie per esserti preso cura di te oggi.',
    ],
    ready: [
      'Così si fa! Se ti senti pronto, non facciamo aspettare questa energia.\n\nAvvia il timer per “{task}” e lasciati andare. Immagina già adesso quanto ti sentirai bene alla fine.',
      'Essere pronti è metà del lavoro; manca solo farlo.\n\n“{task}” non è troppo per te. Concentrati, vai passo dopo passo e sii fiero di te. Andiamo!',
      'Ricorda questa sensazione: pronto e forte. Ripensa a questo momento nel prossimo giorno difficile.\n\nOra è il momento di “{task}”. Chiudi tutto ciò che ti distrae e brilla. So che ce la farai.',
    ],
    excited: [
      'Questo entusiasmo è fantastico! Trasformiamolo in carburante per “{task}”.\n\nUn piccolo consiglio: l’entusiasmo può farti venire voglia di buttarti su tutto insieme. Concentrati solo sul prossimo passo, così l’energia ti dura fino alla fine.',
      'Che bello che tu sia entusiasta; questa energia è contagiosa!\n\nAvvia il timer per “{task}” e vai avanti con questa bella sensazione. Non dimenticare di festeggiare alla fine; te lo meriti.',
      'Ama questa scintilla dentro di te; oggi puoi fare grandi cose.\n\nInizia con “{task}” e vai passo dopo passo. Ricordati di fare brevi pause, così l’entusiasmo non si spegne. Fatti vedere di cosa sei capace!',
    ],
  },
};
