import { dwgLimit, dxfLimit } from './file-tools';
import type { italianDwgToPdf } from './localized-dwg-to-pdf.it';

// Vocabulário das páginas em português: arquivo, desenho, editor online,
// layer, cota, hachura, prancha, espaço modelo, espaço papel, impressão.
export const portugueseDwgToPdf: typeof italianDwgToPdf = {
  copy: {
    title: 'Converter DWG em PDF online grátis | CADCraft',
    h1: 'Converter DWG em PDF online',
    description:
      'Transforme um arquivo DWG ou DXF em PDF vetorial no navegador. Conversão local, sem conta, com dicas de linhas, escala e pranchas A4 e A3.',
    lead: 'Escolha o desenho e baixe um PDF de prévia do espaço modelo. A importação de DWG no navegador está em beta.',
    limits: `DWG em beta até ${dwgLimit} MB. DXF até ${dxfLimit} MB. Um arquivo por vez, sem envio a servidor e sem conta.`,
    choose: 'Escolher um arquivo DWG ou DXF',
    drop: 'Arraste um arquivo DWG ou DXF para cá',
    change: 'Converter outro desenho',
    phases: {
      loading: 'Carregando o motor de impressão local…',
      converting: 'Convertendo o DWG localmente (beta)…',
      opening: 'Lendo o desenho…',
      exporting: 'Gerando o PDF vetorial…',
    },
  },
  intro: [
    'Para preparar o desenho antes de gerar o PDF, abra-o no ',
    'editor online',
  ],
  desktop: [
    `Para DWG acima de ${dwgLimit} MB, impressão a partir de um layout ou trabalho em lote, use o `,
    'app desktop',
  ],
  labels: {
    cancel: 'Cancelar',
    fit: 'Enquadrar o desenho',
    zoomIn: 'Aproximar',
    zoomOut: 'Afastar',
    download: 'Baixar PDF',
    stepOne: 'Escolha um desenho',
    stepTwo: 'Baixe o PDF',
    ready: 'O PDF está pronto',
    preview: 'Prévia da conversão de DWG em PDF',
    hint: 'Arraste para mover. Use a roda do mouse, o gesto de pinça ou os botões para dar zoom.',
    fidelity:
      'Exportação em beta do espaço modelo. Antes de enviar o PDF, confira textos, espessuras e objetos ausentes.',
    desktop: 'Experimente o app desktop',
    errors: {
      file_type: 'Escolha um arquivo com uma das extensões indicadas acima.',
      invalid:
        'Não foi possível ler o desenho. Confirme que o arquivo CAD é válido e está completo.',
      version:
        'Versão não suportada. DWG de R13 a 2018, DXF ASCII de R12 a 2018 ou binário de R13 a 2018.',
      too_large: `No navegador o limite é de ${dwgLimit} MB para DWG e ${dxfLimit} MB para DXF. Para arquivos maiores, use o app desktop.`,
      empty:
        'Nenhuma geometria compatível no espaço modelo. Abra o desenho no app desktop para conferir os layouts.',
      engine:
        'O motor local não conseguiu abrir o desenho. Tente um navegador com WebAssembly e WebGL2 ou use o app desktop.',
      conversion:
        'A conversão do DWG falhou. O arquivo pode estar danificado ou conter objetos não suportados. Guarde o original.',
      reader_failed:
        'Não foi possível carregar o leitor de DWG. Verifique a conexão e tente de novo.',
      export:
        'Não foi possível gerar um PDF válido. Tente um desenho mais simples, confira as fontes ou use o app desktop.',
      timeout:
        'O processamento demorou demais. Tente um arquivo menor ou use o app desktop.',
      cancelled:
        'Processamento cancelado. Escolha um desenho para tentar de novo.',
    },
  },
  schema: {
    operatingSystem: 'Navegador',
    browserRequirements: 'Requer WebAssembly e WebGL2',
  },
  sections: {
    printing: 'Espessuras, escala e formatos de papel',
    workflow: 'Quando passar do navegador para o app desktop',
  },
  related: {
    title: 'Ferramentas e guias para o seu desenho',
    check: 'Confira o arquivo no ',
    dwgViewer: 'visualizador de DWG',
    or: ' ou no ',
    dxfViewer: 'visualizador de DXF',
    edit: ' Para editar, abra o ',
    editor: 'editor online',
    tutorial: 'Tutorial de impressão em PDF em escala',
  },
  faqTitle: 'Dúvidas sobre a conversão de DWG em PDF',
  faq: [
    [
      'Como preparo uma prancha A4 ou A3 em escala?',
      'A prévia no navegador ajusta o espaço modelo a uma única folha. Para escolher A4 ou A3 e controlar uma escala como 1:50, use PLOT no app desktop. Confira o tamanho da folha e desative o ajuste à página do leitor de PDF ao imprimir na escala prevista.',
    ],
    [
      'Como confiro as espessuras de linha no PDF?',
      'Confira as espessuras dos layers e de cada entidade no original. O conversor gera um PDF vetorial com as geometrias compatíveis, mas não aplica automaticamente as tabelas CTB ou STB do AutoCAD. Para uma entrega, faça uma impressão de teste pelo app desktop.',
    ],
    [
      'Posso converter uma pasta inteira?',
      'No navegador você trabalha com um arquivo por vez. Para um script de conversão, use a [linha de comando](/pt/cadcraft-cli). Mantenha separados os originais e os PDFs gerados.',
    ],
    [
      'Meu DWG é enviado para um servidor?',
      'A conversão do desenho acontece no navegador, no seu dispositivo. Não é preciso criar conta para usar esta ferramenta.',
    ],
    [
      'O que faço se a conversão falhar?',
      'Confirme que o arquivo está completo, que o DWG está entre R13 e 2018 e que respeita o limite indicado. Objetos personalizados, fontes ausentes ou pranchas montadas só no espaço papel podem exigir o app desktop. Guarde o DWG recebido e compare com a prévia.',
    ],
  ],
  printing: `
O PDF contém linhas e curvas vetoriais para as geometrias compatíveis. No navegador, o desenho é enquadrado no espaço modelo e ajustado a uma página. Isso é útil para uma conferência rápida, por exemplo quando você quer mostrar um detalhe de uma planta a um colega.

Para entregar uma prancha **A4 (210 × 297 mm)** ou **A3 (297 × 420 mm)**, abra o desenho no app desktop. Configure o layout, a orientação e a área de impressão com **PLOT**. Se uma parede de 5 m deve aparecer na escala **1:50**, ela precisa medir 100 mm na folha. Confira com uma cota conhecida e imprima o PDF em tamanho real quando precisar verificar a escala.

Um teste no papel revela problemas que o zoom no monitor pode esconder. Confira se um contorno de 0,35 mm se distingue de um eixo de 0,18 mm, se as cotas estão legíveis e se as linhas tracejadas não saem contínuas. Confira as fontes: textos SHX podem virar traços, enquanto fontes TrueType ou OpenType podem continuar pesquisáveis quando podem ser incorporadas. Se faltarem entidades ou anotações, peça também uma prancha em PDF exportada pelo programa em que o desenho foi criado.
`,
  workflow: `
**No navegador** você converte um DWG ou DXF sem instalar programas. É usada uma etapa local de DWG para DXF, e o resultado é uma prévia do espaço modelo, um arquivo por vez.

**No desktop** você escolhe layout, folha, viewport e escala. A memória do computador e a complexidade do arquivo continuam importando. Para uma pasta de arquivos, use o [cadcraft-cli](/pt/cadcraft-cli) e mantenha os originais separados dos PDFs.
`,
};
