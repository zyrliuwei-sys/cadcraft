import { dwgLimit, dxfLimit } from './file-tools';

// Lessico condiviso per le pagine italiane: file, disegno, editor online,
// livello, quota, tratteggio, tavola, spazio modello, spazio carta, stampa.
export const italianDwgToPdf = {
  copy: {
    title: 'Convertire DWG in PDF online gratis | CADCraft',
    h1: 'Convertire DWG in PDF online',
    description:
      'Trasforma un file DWG o DXF in un PDF vettoriale nel browser. Conversione locale, senza account, con indicazioni per linee, scala e tavole A4 e A3.',
    lead: 'Scegli il disegno e scarica un PDF di anteprima dello spazio modello. L’importazione DWG nel browser è in beta.',
    limits: `DWG in beta fino a ${dwgLimit} MB. DXF fino a ${dxfLimit} MB. Un file alla volta, senza caricamento su server né account.`,
    choose: 'Scegli un file DWG o DXF',
    drop: 'Trascina qui un file DWG o DXF',
    change: 'Converti un altro disegno',
    phases: {
      loading: 'Caricamento del motore di stampa locale…',
      converting: 'Conversione locale del DWG (beta)…',
      opening: 'Lettura del disegno…',
      exporting: 'Creazione del PDF vettoriale…',
    },
  },
  intro: [
    'Per preparare il disegno prima di creare il PDF, aprilo nell’',
    'editor online',
  ],
  desktop: [
    `Per DWG oltre ${dwgLimit} MB, stampa da un layout o lavoro in serie, usa l’`,
    'app desktop',
  ],
  labels: {
    cancel: 'Annulla',
    fit: 'Inquadra il disegno',
    zoomIn: 'Ingrandisci',
    zoomOut: 'Riduci',
    download: 'Scarica PDF',
    stepOne: 'Scegli un disegno',
    stepTwo: 'Scarica il PDF',
    ready: 'Il PDF è pronto',
    preview: 'Anteprima della conversione DWG in PDF',
    hint: 'Trascina per spostarti. Usa la rotella, il gesto a due dita o i pulsanti per ingrandire.',
    fidelity:
      'Esportazione in beta dello spazio modello. Prima di inviare il PDF, controlla testo, spessori e oggetti mancanti.',
    desktop: 'Prova l’app desktop',
    errors: {
      file_type: 'Scegli un file con una delle estensioni indicate qui sopra.',
      invalid:
        'Il disegno è illeggibile. Verifica che il file CAD sia valido e completo.',
      version:
        'Revisione non supportata. DWG da R13 a 2018, DXF ASCII da R12 a 2018 oppure binario da R13 a 2018.',
      too_large: `Nel browser il limite è di ${dwgLimit} MB per DWG e ${dxfLimit} MB per DXF. Per file più grandi usa l’app desktop.`,
      empty:
        'Nessuna geometria supportata nello spazio modello. Apri il disegno nell’app desktop per controllare i layout.',
      engine:
        'Il motore locale non è riuscito ad aprire il disegno. Prova un browser con WebAssembly e WebGL2 oppure l’app desktop.',
      conversion:
        'Conversione DWG non riuscita. Il file potrebbe essere danneggiato o contenere oggetti non gestiti. Conserva l’originale.',
      reader_failed:
        'Impossibile caricare il lettore DWG. Verifica la connessione e riprova.',
      export:
        'Impossibile creare un PDF valido. Prova un disegno più semplice, controlla i font oppure usa l’app desktop.',
      timeout:
        'Elaborazione troppo lunga. Prova un file più piccolo o usa l’app desktop.',
      cancelled: 'Elaborazione annullata. Scegli un disegno per riprovare.',
    },
  },
  schema: {
    operatingSystem: 'Browser web',
    browserRequirements: 'Supporto per WebAssembly e WebGL2',
  },
  sections: {
    printing: 'Spessori, scala e formati di carta',
    workflow: 'Quando passare dal browser all’app desktop',
  },
  related: {
    title: 'Strumenti e guide per il tuo disegno',
    check: 'Controlla il file con il ',
    dwgViewer: 'visualizzatore DWG',
    or: ' o il ',
    dxfViewer: 'visualizzatore DXF',
    edit: ' Per le modifiche, apri l’',
    editor: 'editor online',
    tutorial: 'Tutorial per stampare in PDF in scala',
  },
  faqTitle: 'Domande sulla conversione DWG in PDF',
  faq: [
    [
      'Come preparo una tavola in A4 o A3 in scala?',
      'L’anteprima nel browser adatta lo spazio modello a un solo foglio. Per scegliere A4 o A3 e controllare una scala come 1:50, usa PLOT nell’app desktop. Verifica la dimensione del foglio e disattiva l’adattamento del lettore PDF quando stampi alla scala prevista.',
    ],
    [
      'Come controllo gli spessori di linea nel PDF?',
      'Verifica gli spessori dei livelli e delle singole entità nell’originale. Il convertitore produce un PDF vettoriale con le geometrie gestite, ma non applica automaticamente le tabelle CTB o STB di AutoCAD. Per una consegna, usa una prova di stampa dall’app desktop.',
    ],
    [
      'Posso convertire un’intera cartella?',
      'Nel browser si lavora con un file per volta. Per uno script di conversione usa la [riga di comando](/it/cadcraft-cli). Tieni distinti gli originali e i PDF prodotti.',
    ],
    [
      'Il mio DWG viene inviato a un server?',
      'La conversione del disegno avviene nel browser sul tuo dispositivo. Non occorre creare un account per usare questo strumento.',
    ],
    [
      'Cosa faccio se la conversione fallisce?',
      'Verifica che il file sia completo, che il DWG sia compreso tra R13 e 2018 e che rispetti il limite indicato. Oggetti personalizzati, font mancanti o tavole composte solo in spazio carta possono richiedere l’app desktop. Conserva il DWG ricevuto e confrontalo con l’anteprima.',
    ],
  ] as [string, string][],
  printing: `
Il PDF contiene linee e curve vettoriali per le geometrie supportate. Nel browser il disegno viene inquadrato nello spazio modello e adattato a una pagina. Questo è utile per una prova di lettura rapida, ad esempio quando vuoi mostrare un dettaglio di una planimetria a un collega.

Per consegnare una tavola in **A4 (210 × 297 mm)** o **A3 (297 × 420 mm)**, apri il disegno nell’app desktop. Configura il layout, l’orientamento e l’area di stampa con **PLOT**. Se una parete lunga 5 m deve essere rappresentata in scala **1:50**, sul foglio deve misurare 100 mm. Controllala con una quota nota e stampa il PDF a dimensioni effettive quando occorre verificare la scala.

Una prova su carta rivela i problemi che lo zoom sul monitor può nascondere. Controlla che un contorno da 0,35 mm si distingua da un asse da 0,18 mm, che le quote siano leggibili e che le linee tratteggiate non risultino piene. Controlla i font: le scritte SHX possono diventare tratti, mentre i font TrueType o OpenType possono rimanere ricercabili quando sono incorporabili. Se mancano entità o annotazioni, chiedi anche una tavola PDF esportata dall’app con cui è stato creato il disegno.
`,
  workflow: `
**Nel browser** puoi convertire un DWG o un DXF senza installare programmi. Viene usato un passaggio locale da DWG a DXF e il risultato è un’anteprima dello spazio modello, con un file per volta.

**Su desktop** puoi scegliere layout, foglio, finestra e scala. La memoria del computer e la complessità del file restano importanti. Per una cartella di file, usa [cadcraft-cli](/it/cadcraft-cli) e mantieni gli originali separati dai PDF.
`,
};
