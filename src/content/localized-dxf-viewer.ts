import { MAX_DXF_BYTES } from '@/lib/dwg-format';
import type { SiteLanguage } from '@/lib/site-languages';

import { dwgLimit, dxfLimit } from './file-tools';

type DxfTranslation = {
  copy: {
    title: string;
    description: string;
    h1: string;
    lead: string;
    limits: string;
    choose: string;
    drop: string;
    change: string;
    phases: Record<'loading' | 'converting' | 'opening' | 'exporting', string>;
  };
  labels: Record<
    | 'cancel'
    | 'fit'
    | 'zoomIn'
    | 'zoomOut'
    | 'preview'
    | 'hint'
    | 'fidelity'
    | 'desktop',
    string
  > & { errors: Record<string, string> };
  intro: [string, string];
  asciiTitle: string;
  ascii: string;
  versionsTitle: string;
  versionsNote: string;
  columns: [string, string, string, string];
  yes: string;
  noBinaryR12: string;
  fontsTitle: string;
  fonts: string;
  faqTitle: string;
  faq: [string, string][];
};

const translations: Record<
  Exclude<SiteLanguage, 'en' | 'ko-KR'>,
  DxfTranslation
> = {
  'it-IT': {
    copy: {
      title: 'Visualizzatore DXF online gratuito e senza account',
      description:
        'Apri file DXF online gratis, senza registrarti. Accendi e spegni i layer e misura distanze e aree. DXF ASCII R12–2018 e binari R13–2018.',
      h1: 'Visualizzatore DXF online',
      lead: 'Apri un DXF nel browser per controllare i layer e misurare lunghezze e aree, senza caricare il file.',
      limits: `Fino a ${dxfLimit} MB per file DXF, come nell’editor online. Nessun invio a un server e nessun account.`,
      choose: 'Scegli un file DXF',
      drop: 'Trascina qui un file DXF',
      change: 'Scegli un altro DXF',
      phases: {
        loading: 'Caricamento del lettore DXF locale…',
        converting: 'Lettura del disegno…',
        opening: 'Apertura del DXF su questo dispositivo…',
        exporting: 'Preparazione dell’anteprima in sola lettura…',
      },
    },
    labels: {
      cancel: 'Annulla',
      fit: 'Adatta il disegno',
      zoomIn: 'Ingrandisci',
      zoomOut: 'Riduci',
      preview: 'Anteprima del disegno DXF',
      hint: 'Trascina per spostarti. Per lo zoom usa la rotellina, due dita o i pulsanti.',
      fidelity:
        'Anteprima 2D dello spazio modello in sola lettura. Font mancanti e oggetti non supportati possono alterare l’aspetto del disegno.',
      desktop: 'Prova l’app desktop',
      errors: {
        file_type: 'Scegli un file con estensione .dxf.',
        invalid:
          'Impossibile leggere il disegno. Verifica che il file DXF sia valido e completo.',
        version:
          'Versione non supportata. Sono ammessi DXF ASCII R12–2018 e binari R13–2018. Il formato R12 binario non è supportato.',
        too_large: `Il limite nel browser è di ${dxfLimit} MB per file DXF. Per file più grandi usa l’app desktop.`,
        empty:
          'Nessuna geometria supportata nello spazio modello. I file con soli layout o con oggetti non supportati possono apparire vuoti. Controlla il disegno nell’app desktop.',
        engine:
          'Il motore CADCraft non si è avviato o non ha letto il file. Usa un browser recente con WebAssembly e WebGL2, oppure prova l’app desktop.',
        export:
          'Impossibile generare un’anteprima valida. Prova un disegno più semplice, controlla font e layout oppure usa l’app desktop.',
        timeout:
          'Il disegno ha richiesto troppo tempo. Prova un file più piccolo o l’app desktop.',
        cancelled: 'Elaborazione annullata. Scegli un disegno per riprovare.',
      },
    },
    intro: [
      'Usa questa pagina per visualizzare un DXF. Per modificare la geometria o salvare il disegno, passa all’',
      'editor online',
    ],
    asciiTitle: 'Come riconoscere un DXF ASCII o binario',
    ascii:
      'Prima di aprire un DXF, controlla la prima riga in un editor di testo. Un codice di gruppo leggibile come `0` seguito da `SECTION` indica un DXF ASCII. Può comparire prima un commento `999`. Se il file inizia con i byte di `AutoCAD Binary DXF` seguiti da caratteri di controllo, è binario. Rinominare il file non cambia la codifica.\n\nNell’intestazione, il valore di `$ACADVER` indica il formato di salvataggio. Il visualizzatore legge i file ASCII da R12 a 2018 e i binari da R13 a 2018. Non legge i file R12 binari. Può aprire anche un DXF ASCII senza intestazione, se la sezione `ENTITIES` è valida.',
    versionsTitle: 'Versioni DXF supportate',
    versionsNote: `La tabella indica le versioni del formato, indipendentemente dall’anno di ricezione del file. Il supporto di una versione non garantisce che ogni oggetto personalizzato o layout appaia come nell’originale. Il limite di ingresso è di ${dxfLimit} MB, come nell’editor online.`,
    columns: [
      'Codice',
      'Versione DXF',
      'ASCII nel browser',
      'Binario nel browser',
    ],
    yes: 'Sì',
    noBinaryR12: 'No, R12 binario non supportato',
    fontsTitle: 'Perché il testo può apparire diverso',
    fonts:
      'Quando il font SHX originale non è disponibile, CADCraft lo sostituisce con un font a tratto singolo. La diversa larghezza dei caratteri può spostare le etichette e cambiare le interruzioni di riga. Il visualizzatore non carica su un server né cerca i file dei font del mittente. Per controllare con precisione la tipografia, verifica il disegno con i font originali.\n\nPuoi impostare un sostituto TrueType con `SETVAR FONTALT` nell’[editor online](/online) o nell’app desktop. Scegli un font che contenga i caratteri necessari, quindi controlla l’allineamento e le interruzioni di riga. Questa pagina è in sola lettura e non modifica il disegno o gli stili di testo originali.',
    faqTitle: 'Domande sul visualizzatore DXF',
    faq: [
      [
        'Posso visualizzare un DXF sul telefono?',
        'Puoi provare disegni piccoli con un browser mobile recente che supporti WebAssembly e WebGL2. Trascina per spostare la vista e usa due dita o i pulsanti per lo zoom. I file grandi possono esaurire la memoria del telefono. Per i disegni complessi usa un browser su computer.',
      ],
      [
        'Il mio file DXF viene inviato a un server?',
        'No. Il lettore e il motore di stampa CADCraft funzionano sul tuo dispositivo. Il browser scarica i componenti dell’app, mentre il disegno resta sul dispositivo e non viene salvato in un account cloud.',
      ],
      [
        'Cosa posso fare se il DXF non si apre o appare vuoto?',
        'Controlla la codifica e la versione, perché il formato R12 binario non è supportato. Dopo lo zoom, prova «Adatta il disegno». Qui si vede la geometria 2D nello spazio modello. Un file con soli layout o oggetti non supportati può apparire vuoto. Verifica il supporto di WebAssembly e WebGL2 o apri il file nell’[app desktop](/download).',
      ],
      [
        'Qual è la dimensione massima di un file DXF?',
        `Il limite è ${dxfLimit} MB (${MAX_DXF_BYTES.toLocaleString('it-IT')} byte), come nell’editor online. La memoria del dispositivo può ridurre il limite pratico. Il limite di ${dwgLimit} MB riguarda i file [DWG](/it/dwg-viewer).`,
      ],
    ],
  },
  'pt-BR': {
    copy: {
      title: 'Visualizador de DXF online grátis e sem cadastro',
      description:
        'Abra arquivos DXF online grátis, sem cadastro. Ligue e desligue camadas e meça distâncias e áreas. DXF ASCII R12–2018 e binário R13–2018.',
      h1: 'Visualizador de DXF online',
      lead: 'Abra um DXF no navegador para conferir as camadas e medir comprimentos e áreas, sem enviar o arquivo.',
      limits: `Até ${dxfLimit} MB por DXF, com o mesmo limite do editor online. Sem envio do arquivo nem cadastro.`,
      choose: 'Escolher arquivo DXF',
      drop: 'Solte um arquivo DXF aqui',
      change: 'Escolher outro DXF',
      phases: {
        loading: 'Carregando o leitor local de DXF…',
        converting: 'Lendo o desenho…',
        opening: 'Abrindo o DXF neste dispositivo…',
        exporting: 'Preparando a visualização somente leitura…',
      },
    },
    labels: {
      cancel: 'Cancelar',
      fit: 'Ajustar desenho à tela',
      zoomIn: 'Ampliar',
      zoomOut: 'Reduzir',
      preview: 'Visualização do desenho DXF',
      hint: 'Arraste para mover. Use a roda do mouse, dois dedos ou os botões para ampliar e reduzir.',
      fidelity:
        'Visualização 2D somente leitura do espaço do modelo. Fontes ausentes e objetos sem suporte podem mudar a aparência do desenho.',
      desktop: 'Experimente o aplicativo para computador',
      errors: {
        file_type: 'Escolha um arquivo com a extensão .dxf.',
        invalid:
          'Não foi possível ler o desenho. Verifique se o DXF está completo e é válido.',
        version:
          'Versão sem suporte. O leitor aceita DXF ASCII R12–2018 e binário R13–2018. DXF R12 binário não é compatível.',
        too_large: `O limite no navegador é de ${dxfLimit} MB por DXF. Para arquivos maiores, use o aplicativo para computador.`,
        empty:
          'Nenhuma geometria compatível foi encontrada no espaço do modelo. Desenhos com apenas layouts ou objetos sem suporte podem aparecer vazios. Confira o arquivo no aplicativo para computador.',
        engine:
          'O motor local do CADCraft não pôde iniciar ou ler o desenho. Use um navegador recente com WebAssembly e WebGL2 ou experimente o aplicativo para computador.',
        export:
          'Não foi possível gerar uma visualização válida. Tente um desenho mais simples, confira as fontes e os layouts ou use o aplicativo para computador.',
        timeout:
          'O desenho demorou demais para ser processado. Tente um arquivo menor ou o aplicativo para computador.',
        cancelled:
          'Processamento cancelado. Escolha um desenho para tentar novamente.',
      },
    },
    intro: [
      'Use esta página para visualizar um DXF. Para editar a geometria ou salvar um desenho, use o ',
      'editor online',
    ],
    asciiTitle: 'Como identificar um DXF ASCII ou binário',
    ascii:
      'Antes de abrir um DXF, confira a primeira linha em um editor de texto. Um código de grupo legível, como `0` seguido de `SECTION`, indica DXF ASCII. Um comentário `999` pode aparecer primeiro. Se os bytes começarem com `AutoCAD Binary DXF` seguido de caracteres de controle, o arquivo é binário. Mudar o nome do arquivo não altera a codificação.\n\nO valor de `$ACADVER` no cabeçalho identifica o formato salvo. O visualizador lê DXF ASCII de R12 a 2018 e binário de R13 a 2018. DXF R12 binário não tem suporte. Um DXF ASCII sem cabeçalho também pode abrir se a seção `ENTITIES` for válida.',
    versionsTitle: 'Versões de DXF compatíveis',
    versionsNote: `A tabela indica as versões do formato, independentemente do ano em que você recebeu o arquivo. A compatibilidade do formato não garante que todos os objetos personalizados ou layouts apareçam iguais aos originais. O limite de entrada é de ${dxfLimit} MB, o mesmo do editor online.`,
    columns: [
      'Código',
      'Versão DXF',
      'ASCII no navegador',
      'Binário no navegador',
    ],
    yes: 'Sim',
    noBinaryR12: 'Não, R12 binário sem suporte',
    fontsTitle: 'Por que o texto pode aparecer diferente',
    fonts:
      'Se a fonte SHX original não estiver disponível, o CADCraft usa uma fonte de traço simples. Diferenças na largura dos caracteres podem deslocar rótulos e mudar as quebras de linha. A visualização não procura nem envia os arquivos de fonte do remetente. Para conferir a tipografia com precisão, abra o desenho com as fontes originais.\n\nConfigure uma fonte TrueType substituta com `SETVAR FONTALT` no [editor online](/online) ou no aplicativo para computador. Escolha uma fonte que inclua os caracteres necessários. Depois, confira o alinhamento e as quebras de linha. Esta página é somente leitura e não altera o desenho original nem seus estilos de texto.',
    faqTitle: 'Dúvidas sobre o visualizador de DXF',
    faq: [
      [
        'Posso visualizar um DXF no celular?',
        'Você pode testar desenhos pequenos em um navegador móvel atualizado com WebAssembly e WebGL2. Arraste para mover e use dois dedos ou os botões para controlar o zoom. Arquivos grandes podem esgotar a memória do celular. Para desenhos complexos, use o navegador em um computador.',
      ],
      [
        'Meu arquivo DXF é enviado a um servidor?',
        'Não. O leitor e o mecanismo de impressão do CADCraft funcionam no seu dispositivo. O navegador baixa os componentes do aplicativo. O desenho fica no dispositivo e não é salvo em uma conta na nuvem.',
      ],
      [
        'O que fazer se o DXF não abrir ou aparecer em branco?',
        'Confira a codificação e a versão. DXF R12 binário não é compatível. Use «Ajustar desenho à tela» após mudar o zoom. O visualizador mostra geometria 2D no espaço do modelo. Um arquivo com apenas layouts ou objetos sem suporte pode parecer vazio. Verifique o suporte a WebAssembly e WebGL2 ou abra o arquivo no [aplicativo para computador](/download).',
      ],
      [
        'Qual é o tamanho máximo do arquivo DXF?',
        `O limite é ${dxfLimit} MB (${MAX_DXF_BYTES.toLocaleString('pt-BR')} bytes), o mesmo do editor online. A memória do aparelho pode reduzir o limite na prática. O limite de ${dwgLimit} MB vale para arquivos DWG.`,
      ],
    ],
  },
  'de-DE': {
    copy: {
      title: 'DXF-Viewer online – kostenlos und ohne Anmeldung',
      description:
        'DXF-Dateien kostenlos online öffnen, ohne Konto. Layer ein- und ausblenden, Längen und Flächen messen. ASCII R12–2018 und binäre DXF R13–2018.',
      h1: 'DXF-Viewer online',
      lead: 'Öffnen Sie eine DXF-Datei im Browser, um Layer zu prüfen und Längen und Flächen zu messen – ohne Upload.',
      limits: `Bis zu ${dxfLimit} MB pro DXF-Datei, wie im Online-Editor. Kein Upload und keine Anmeldung erforderlich.`,
      choose: 'DXF-Datei auswählen',
      drop: 'DXF-Datei hier ablegen',
      change: 'Andere DXF-Datei auswählen',
      phases: {
        loading: 'Lokaler DXF-Leser wird geladen…',
        converting: 'Zeichnung wird gelesen…',
        opening: 'DXF wird auf diesem Gerät geöffnet…',
        exporting: 'Schreibgeschützte Vorschau wird vorbereitet…',
      },
    },
    labels: {
      cancel: 'Abbrechen',
      fit: 'Zeichnung einpassen',
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      preview: 'Vorschau der DXF-Zeichnung',
      hint: 'Ziehen zum Verschieben. Zoomen mit Mausrad, zwei Fingern oder den Schaltflächen.',
      fidelity:
        'Schreibgeschützte 2D-Vorschau des Modellbereichs. Fehlende Schriften und nicht unterstützte Objekte können die Darstellung verändern.',
      desktop: 'Desktop-Anwendung ausprobieren',
      errors: {
        file_type: 'Wählen Sie eine Datei mit der Endung .dxf.',
        invalid:
          'Die Zeichnung konnte nicht gelesen werden. Prüfen Sie, ob die DXF-Datei vollständig und gültig ist.',
        version:
          'Nicht unterstütztes Format. DXF wird als ASCII von R12 bis 2018 und binär von R13 bis 2018 unterstützt. Binäre R12-Dateien lassen sich nicht öffnen.',
        too_large: `Im Browser sind bis zu ${dxfLimit} MB pro DXF-Datei möglich. Verwenden Sie für größere Dateien die Desktop-Anwendung.`,
        empty:
          'Im Modellbereich wurde keine unterstützte Geometrie gefunden. Dateien mit reinen Papierbereichslayouts oder nicht unterstützten Objekten können leer erscheinen. Prüfen Sie sie in der Desktop-Anwendung.',
        engine:
          'Die lokale CADCraft-Engine konnte nicht starten oder die Zeichnung nicht lesen. Verwenden Sie einen aktuellen Browser mit WebAssembly und WebGL2 oder die Desktop-Anwendung.',
        export:
          'Es konnte keine gültige Vorschau erstellt werden. Prüfen Sie Schriften und Layouts, versuchen Sie eine einfachere Zeichnung oder verwenden Sie die Desktop-Anwendung.',
        timeout:
          'Die Verarbeitung hat zu lange gedauert. Versuchen Sie eine kleinere Datei oder die Desktop-Anwendung.',
        cancelled:
          'Verarbeitung abgebrochen. Wählen Sie eine Zeichnung aus, um es erneut zu versuchen.',
      },
    },
    intro: [
      'Auf dieser Seite können Sie eine DXF-Datei ansehen. Zum Ändern der Geometrie oder Speichern der Zeichnung wechseln Sie in den ',
      'Online-Editor',
    ],
    asciiTitle: 'So erkennen Sie ASCII- und binäre DXF-Dateien',
    ascii:
      'Prüfen Sie zuerst die erste Zeile der DXF-Datei in einem Texteditor. Ein lesbarer Gruppencode wie `0` gefolgt von `SECTION` kennzeichnet ASCII-DXF. Davor kann ein Kommentar mit dem Code `999` stehen. Beginnt die Datei mit `AutoCAD Binary DXF` und anschließenden Steuerzeichen, liegt ein Binärformat vor. Beim Umbenennen der Datei bleibt die Kodierung gleich.\n\nIm Dateikopf bezeichnet `$ACADVER` das gespeicherte Format. Der Viewer liest ASCII-Dateien von R12 bis 2018 und Binärdateien von R13 bis 2018. Binäres R12 wird nicht unterstützt. Eine ASCII-DXF ohne Dateikopf lässt sich ebenfalls öffnen, wenn der Abschnitt `ENTITIES` gültig ist.',
    versionsTitle: 'Unterstützte DXF-Versionen',
    versionsNote: `Die Tabelle zeigt Dateiformatversionen unabhängig vom Jahr, in dem Sie die Datei erhalten haben. Auch bei einem unterstützten Format können benutzerdefinierte Objekte oder Layouts anders aussehen als im Original. Wie im Online-Editor gilt ein Eingabelimit von ${dxfLimit} MB.`,
    columns: ['Code', 'DXF-Version', 'ASCII im Browser', 'Binär im Browser'],
    yes: 'Ja',
    noBinaryR12: 'Nein, binäres R12 nicht unterstützt',
    fontsTitle: 'Warum Text anders aussehen kann',
    fonts:
      'Ist die ursprüngliche SHX-Schrift nicht verfügbar, verwendet CADCraft eine einlinige Strichschrift. Abweichende Zeichenbreiten können Beschriftungen verschieben und Zeilenumbrüche verändern. Die Vorschau sucht nicht nach Schriftdateien des Absenders und lädt sie nicht hoch. Prüfen Sie die Typografie bei Bedarf mit den Originalschriften.\n\nMit `SETVAR FONTALT` können Sie im [Online-Editor](/online) oder in der Desktop-Anwendung eine passende TrueType-Ersatzschrift einstellen. Wählen Sie eine Schrift mit den benötigten Zeichen und prüfen Sie danach Ausrichtung und Zeilenumbrüche. Diese Seite dient nur der Ansicht und ändert weder die Originalzeichnung noch deren Textstile.',
    faqTitle: 'Fragen zum DXF-Viewer',
    faq: [
      [
        'Kann ich eine DXF-Datei auf dem Smartphone ansehen?',
        'Kleine Zeichnungen lassen sich in einem aktuellen mobilen Browser mit WebAssembly und WebGL2 ausprobieren. Ziehen verschiebt die Ansicht. Zum Zoomen verwenden Sie zwei Finger oder die Schaltflächen. Große Dateien können den Gerätespeicher überlasten. Für komplexe Zeichnungen eignet sich ein Desktop-Browser besser.',
      ],
      [
        'Wird meine DXF-Datei hochgeladen?',
        'Nein. Der CADCraft-Leser und das Plotmodul laufen auf Ihrem Gerät. Die Seite lädt nur die Programmdateien herunter. Ihre Zeichnung bleibt auf dem Gerät und wird nicht in einem Cloud-Konto gespeichert.',
      ],
      [
        'Was kann ich tun, wenn sich die DXF-Datei nicht öffnen lässt oder leer aussieht?',
        'Prüfen Sie zuerst Kodierung und Formatversion. Binäre R12-Dateien werden nicht unterstützt. Wählen Sie nach dem Zoomen „Zeichnung einpassen“. Der Viewer zeigt 2D-Geometrie im Modellbereich. Eine Datei mit reinen Papierbereichslayouts oder nicht unterstützten Objekten kann leer wirken. Prüfen Sie WebAssembly und WebGL2 oder öffnen Sie die Datei in der [Desktop-Anwendung](/download).',
      ],
      [
        'Wie groß darf eine DXF-Datei sein?',
        `Die Grenze liegt wie im Online-Editor bei ${dxfLimit} MB (${MAX_DXF_BYTES.toLocaleString('de-DE')} Byte). Der Gerätespeicher kann die tatsächlich nutzbare Größe einschränken. Die Grenze von ${dwgLimit} MB gilt für DWG-Dateien.`,
      ],
    ],
  },
};

export function getDxfViewerTranslation(
  locale: string
): DxfTranslation | undefined {
  return translations[locale as keyof typeof translations];
}
