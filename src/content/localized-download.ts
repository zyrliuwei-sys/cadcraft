/** Body/FAQ translations only; the full installation template and release URLs are shared. */
export const localizedDownloadGuides: Record<
  string,
  { paragraphs: string[]; faq: [string, string][] }
> = {
  'pt-BR': {
    paragraphs: [
      'Esta página ajuda você a escolher o download oficial do CADCraft, instalar no sistema correto e conferir o pacote antes de abrir um desenho. O aplicativo para desktop é gratuito e de código aberto. Os recursos opcionais de nuvem Pro vendidos pelo cadcraft.org são separados do software original e não são necessários para usar uma instalação local.',
      'A versão indicada oferece instaladores e arquivos portáteis para Windows em várias arquiteturas, um DMG universal para macOS, pacotes Linux para as arquiteturas compatíveis e arquivos para FreeBSD. Escolha a arquitetura do seu computador: um pacote Linux aarch64 não substitui um download x86_64. Confira os arquivos da versão e o SHA256SUMS.txt, em vez de baixar por engano o ZIP do código-fonte do repositório. Rust só é necessário para compilar, não para executar um instalador pronto.',
      'Para desenho no desktop, o CADCraft lê DXF ASCII R12–2018 e binário R13–2018. A conversão de DWG usa acadrust e tem limites de fidelidade; há impressão em PDF e exportação para SVG e PNG. Guarde os originais e confira os arquivos convertidos. As versões desktop precisam de fontes e drivers gráficos compatíveis; a edição de navegador exige WebAssembly e um renderizador compatível, com modo CPU como alternativa. Não prometemos um requisito mínimo de RAM sem verificação. Siga as etapas da sua plataforma e reproduza um desenho pequeno com os tutoriais antes de confiar um arquivo de trabalho ao programa.',
    ],
    faq: [
      [
        'O download para desktop é gratuito?',
        'Sim. O aplicativo original é de código aberto, sob MIT OR Apache-2.0. A assinatura Pro do cadcraft.org é opcional e cobre os recursos de nuvem deste site, não uma licença do aplicativo desktop.',
      ],
      [
        'Qual pacote corresponde ao meu computador?',
        'Escolha o instalador ou arquivo portátil Windows para o seu processador, o DMG universal no macOS ou o pacote Linux/FreeBSD da sua arquitetura. O link rápido do Linux é Flatpak x86_64; os pacotes ARM64 são arquivos separados da versão.',
      ],
      [
        'O ZIP do código-fonte instala o CADCraft?',
        'Não. O ZIP do repositório contém código-fonte. Na página da versão oficial, abra a lista de arquivos e escolha um instalador ou pacote compilado. O arquivo cadcraft-web contém a aplicação de navegador para hospedar, não um instalador desktop.',
      ],
      [
        'Preciso instalar Rust ou criar uma conta?',
        'Não é preciso Rust para executar um pacote já compilado, e desenhar localmente não exige conta no cadcraft.org. Para compilar a partir do código-fonte, use as ferramentas e dependências nativas documentadas para a versão escolhida.',
      ],
      [
        'Como conferir se o download está íntegro?',
        'Baixe o SHA256SUMS.txt da mesma versão, calcule o SHA-256 do pacote com os comandos desta página e compare o hash completo com a linha do arquivo correspondente. Valores iguais confirmam que os bytes baixados correspondem àquele registro.',
      ],
      [
        'Quais formatos de desenho posso usar?',
        'O CADCraft desktop lê DXF ASCII R12–2018 e binário R13–2018, converte DWG com acadrust e salva DXF/DWG 2000–2018. Há impressão em PDF e exportação para SVG e PNG. A compatibilidade depende das entidades e do arquivo; preserve o original e confira o resultado.',
      ],
    ],
  },
  'it-IT': {
    paragraphs: [
      'Questa pagina ti aiuta a scegliere un download ufficiale di CADCraft, installarlo sul sistema giusto e verificare il pacchetto prima di aprire un disegno. L’applicazione desktop è gratuita e a codice aperto. Le funzioni cloud Pro facoltative vendute da cadcraft.org sono separate dal software originale e non servono per usare un’installazione locale.',
      'La versione indicata offre installer e archivi portatili Windows per diverse architetture, un DMG universale macOS, pacchetti Linux per le architetture supportate e archivi FreeBSD. Scegli l’architettura del tuo computer: un pacchetto Linux aarch64 non sostituisce un download x86_64. Controlla l’elenco dei file della versione e SHA256SUMS.txt, anziché scaricare per errore lo ZIP dei sorgenti. Rust serve per compilare, non per eseguire un pacchetto già pronto.',
      'Per il disegno desktop, CADCraft legge DXF ASCII R12–2018 e binario R13–2018. La conversione DWG usa acadrust e presenta limiti di fedeltà; sono disponibili stampa PDF ed esportazioni SVG e PNG. Conserva gli originali e controlla i file convertiti. Le versioni desktop richiedono driver grafici e caratteri compatibili; la versione browser richiede WebAssembly e un sistema di rendering supportato, con modalità CPU disponibile per compatibilità. Non viene promesso un requisito minimo di RAM non verificato. Segui i passaggi per la tua piattaforma e riproduci un piccolo disegno con le lezioni prima di affidare al programma un file di lavoro.',
    ],
    faq: [
      [
        'Il download desktop è gratuito?',
        'Sì. L’applicazione originale è a codice aperto con licenza MIT OR Apache-2.0. L’abbonamento Pro di cadcraft.org è facoltativo e riguarda le funzioni cloud del sito, non una licenza desktop.',
      ],
      [
        'Quale pacchetto va bene per il mio computer?',
        'Scegli l’installer o l’archivio portatile Windows adatto al processore, il DMG universale macOS oppure il pacchetto Linux/FreeBSD per la tua architettura. Il collegamento rapido Linux è Flatpak x86_64; i pacchetti ARM64 sono file separati della versione.',
      ],
      [
        'Lo ZIP dei sorgenti installa CADCraft?',
        'No. Lo ZIP del repository contiene il codice sorgente. Apri l’elenco dei file della versione ufficiale e scegli un installer o pacchetto compilato. L’archivio cadcraft-web contiene l’applicazione browser da ospitare, non un installer desktop.',
      ],
      [
        'Servono Rust o un account?',
        'Non serve Rust per eseguire un pacchetto precompilato e il disegno locale non richiede un account cadcraft.org. Per compilare dal sorgente servono la toolchain e le dipendenze native documentate per la versione scelta.',
      ],
      [
        'Come verifico il file scaricato?',
        'Scarica SHA256SUMS.txt dalla stessa versione, calcola localmente lo SHA-256 del pacchetto con i comandi di questa pagina e confronta l’intero valore con la voce del file corrispondente. Se coincidono, i byte scaricati corrispondono a quella voce.',
      ],
      [
        'Quali formati di disegno sono supportati?',
        'CADCraft desktop legge DXF ASCII R12–2018 e binario R13–2018, converte DWG tramite acadrust e salva DXF/DWG 2000–2018. Sono disponibili stampa PDF ed esportazioni SVG e PNG. La compatibilità varia in base alle entità e al file: conserva gli originali e verifica il risultato.',
      ],
    ],
  },
  'de-DE': {
    paragraphs: [
      'Diese Seite hilft Ihnen, einen offiziellen CADCraft-Download auszuwählen, ihn auf dem richtigen Betriebssystem zu installieren und das Paket vor dem Öffnen einer Zeichnung zu prüfen. Die Desktop-Anwendung ist kostenlos und quelloffen. Die optionalen Pro-Cloud-Funktionen von cadcraft.org sind vom ursprünglichen Programm getrennt und für eine lokale Installation nicht erforderlich.',
      'Die verlinkte Version enthält Windows-Installationsprogramme und portable Archive für mehrere Prozessorarchitekturen, ein universelles macOS-DMG, Linux-Pakete für unterstützte Architekturen sowie FreeBSD-Archive. Wählen Sie die Architektur Ihres Computers: Ein aarch64-Linux-Paket ersetzt keinen x86_64-Download. Prüfen Sie die Dateiliste der Veröffentlichung und SHA256SUMS.txt, statt versehentlich das Quellcode-ZIP des Repositorys herunterzuladen. Rust wird zum Kompilieren benötigt, nicht zum Ausführen eines fertigen Pakets.',
      'Für Desktop-Zeichnungen liest CADCraft ASCII-DXF R12–2018 und binäres DXF R13–2018. Die DWG-Konvertierung verwendet acadrust und hat Grenzen bei der Dateitreue; PDF-Ausgabe sowie SVG- und PNG-Export sind verfügbar. Bewahren Sie Originale auf und prüfen Sie konvertierte Dateien. Desktop-Versionen benötigen passende Grafiktreiber und Schriften; die Browser-Ausgabe benötigt WebAssembly und einen unterstützten Renderer, bei Bedarf mit CPU-Modus. Eine ungeprüfte Mindestanforderung an den Arbeitsspeicher wird hier nicht versprochen. Folgen Sie den Schritten für Ihr System und zeichnen Sie mithilfe der Anleitungen zunächst ein kleines Beispiel, bevor Sie dem Programm eine produktive Datei anvertrauen.',
    ],
    faq: [
      [
        'Ist der Desktop-Download kostenlos?',
        'Ja. Die ursprüngliche Desktop-Anwendung ist unter MIT OR Apache-2.0 quelloffen. Ein cadcraft.org-Pro-Abonnement ist optional und betrifft die Cloud-Funktionen dieser Website, nicht die Desktop-Lizenz.',
      ],
      [
        'Welcher Download passt zu meinem Computer?',
        'Wählen Sie das Windows-Installationsprogramm oder portable Archiv für Ihren Prozessor, das universelle macOS-DMG oder das Linux-/FreeBSD-Paket für Ihre Architektur. Der Linux-Direktlink führt zum x86_64-Flatpak; ARM64-Pakete sind separate Veröffentlichungsdateien.',
      ],
      [
        'Installiert das Quellcode-ZIP CADCraft?',
        'Nein. Das ZIP des Repositorys enthält den Quellcode. Öffnen Sie die Dateiliste der offiziellen Version und wählen Sie ein kompiliertes Installationsprogramm oder Paket. Das cadcraft-web-Archiv ist eine selbst hostbare Browser-Anwendung, kein Desktop-Installationsprogramm.',
      ],
      [
        'Brauche ich Rust oder ein Benutzerkonto?',
        'Für ein vorkompiliertes Desktop-Paket brauchen Sie kein Rust. Lokales Zeichnen erfordert auch kein cadcraft.org-Konto. Zum Kompilieren aus dem Quellcode benötigen Sie die für den jeweiligen Versionsstand dokumentierte Werkzeugkette und native Abhängigkeiten.',
      ],
      [
        'Wie überprüfe ich die heruntergeladene Datei?',
        'Laden Sie SHA256SUMS.txt aus derselben Veröffentlichung herunter, berechnen Sie die SHA-256-Prüfsumme des Pakets mit den Befehlen dieser Seite und vergleichen Sie den vollständigen Wert mit dem zugehörigen Dateieintrag. Stimmen die Werte überein, entsprechen die heruntergeladenen Bytes diesem Eintrag.',
      ],
      [
        'Welche Zeichnungsformate kann ich verwenden?',
        'CADCraft für den Desktop liest ASCII-DXF R12–2018 und binäres DXF R13–2018, konvertiert DWG über acadrust und speichert DXF/DWG 2000–2018. PDF-Ausgabe sowie SVG- und PNG-Export sind verfügbar. Die Kompatibilität hängt von Objekten und Datei ab. Bewahren Sie Originale auf und prüfen Sie die Ausgabe.',
      ],
    ],
  },
  'ko-KR': {
    paragraphs: [
      '이 페이지는 공식 CADCraft 다운로드를 고르고, 운영체제에 맞게 설치하고, 도면을 열기 전에 파일을 확인하는 방법을 안내합니다. 데스크톱 앱은 무료 오픈소스입니다. cadcraft.org가 판매하는 선택형 Pro 클라우드 기능은 원래 소프트웨어와 별개이며, 컴퓨터에 설치해 쓰는 데 필요하지 않습니다.',
      '연결된 릴리스에는 여러 프로세서용 Windows 설치 파일과 무설치 압축 파일, macOS 유니버설 DMG, 지원 아키텍처별 Linux 패키지, FreeBSD 압축 파일이 있습니다. 내 컴퓨터와 같은 아키텍처를 고르세요. aarch64 Linux 패키지는 x86_64 다운로드를 대신할 수 없습니다. 저장소의 소스 ZIP을 잘못 받지 않도록 릴리스 파일 목록과 SHA256SUMS.txt를 확인하세요. Rust는 소스에서 빌드할 때만 필요하고, 완성된 설치 파일을 실행할 때는 필요하지 않습니다.',
      '데스크톱에서 CADCraft는 ASCII DXF R12–2018과 바이너리 DXF R13–2018을 읽습니다. DWG 변환에는 acadrust를 사용하며 재현에 한계가 있습니다. PDF 출력과 SVG, PNG 내보내기를 지원합니다. 원본 도면을 보관하고 변환된 파일을 확인하세요. 데스크톱 버전에는 호환되는 그래픽 드라이버와 글꼴이 필요합니다. 브라우저 버전에는 WebAssembly와 지원되는 렌더러가 필요하며, 호환성을 위한 CPU 모드도 있습니다. 검증된 최소 RAM 사양은 따로 제시하지 않습니다. 아래 플랫폼별 단계를 따르고, 실무 파일을 맡기기 전에 튜토리얼로 작은 도면을 먼저 그려 보세요.',
    ],
    faq: [
      [
        'CADCraft 데스크톱 버전은 무료인가요?',
        '네. 원래 데스크톱 앱은 MIT OR Apache-2.0 라이선스의 오픈소스입니다. cadcraft.org의 Pro 구독은 선택 사항이며, 데스크톱 라이선스가 아니라 이 사이트의 클라우드 기능에 대한 것입니다.',
      ],
      [
        '내 컴퓨터에는 어떤 파일을 받아야 하나요?',
        'Windows는 프로세서에 맞는 설치 파일이나 무설치 압축 파일, macOS는 유니버설 DMG, Linux와 FreeBSD는 아키텍처에 맞는 패키지를 고르세요. Linux 빠른 링크는 x86_64 Flatpak이며, ARM64 패키지는 릴리스에 별도 파일로 있습니다.',
      ],
      [
        'Code → Download ZIP을 받으면 CADCraft가 설치되나요?',
        '아니요. 그 ZIP에는 소스 코드가 들어 있습니다. 공식 릴리스의 Assets 목록에서 완성된 설치 파일이나 패키지를 고르세요. cadcraft-web 압축 파일은 직접 호스팅하는 브라우저 앱이며 데스크톱 설치 파일이 아닙니다.',
      ],
      [
        'Rust나 계정이 필요한가요?',
        '완성된 데스크톱 패키지를 실행할 때 Rust는 필요 없고, 내 컴퓨터에서 그릴 때 cadcraft.org 계정도 필요 없습니다. 소스에서 빌드하려면 해당 버전 문서에 나온 툴체인과 네이티브 의존성이 필요합니다.',
      ],
      [
        '다운로드한 파일은 어떻게 확인하나요?',
        '같은 릴리스에서 SHA256SUMS.txt를 받고, 이 페이지의 명령으로 파일의 SHA-256 값을 계산한 뒤, 해당 파일 항목의 전체 값과 비교하세요. 값이 같으면 다운로드한 파일이 그 항목과 일치합니다.',
      ],
      [
        '어떤 도면 형식을 쓸 수 있나요?',
        '데스크톱용 CADCraft는 ASCII DXF R12–2018과 바이너리 DXF R13–2018을 읽고, acadrust로 DWG를 변환하며, DXF/DWG 2000–2018로 저장합니다. PDF 출력과 SVG, PNG 내보내기를 지원합니다. 호환성은 객체와 파일에 따라 다르므로 원본을 보관하고 결과를 확인하세요.',
      ],
    ],
  },
};
