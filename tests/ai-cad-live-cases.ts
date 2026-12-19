/** Prompts for `ai-cad-live.ts`, with the facts a correct drawing must show. */
export type LiveCase = {
  id: string;
  prompt: string;
  units?: 'mm' | 'in';
  /** A second request that changes the first drawing. */
  edit?: string;
  /** Expected overall size, and the tolerance for it. */
  w?: number;
  h?: number;
  tol?: number;
  /** Expected unit of the result. */
  u?: 'mm' | 'in';
  /** Expected circles as [count, radius]. */
  c?: [number, number][];
  /** Dimension values that must appear. */
  dims?: number[];
  texts?: RegExp[];
  /** The request is unclear: a question is the right answer. */
  ask?: boolean;
};

export const cases: LiveCase[] = [
  {
    id: '01-plate-en',
    prompt:
      'Mounting plate 160 x 90 mm, 5 mm corner radius, four 8 mm holes 12 mm from each edge',
    w: 160,
    h: 90,
    c: [[4, 4]],
    dims: [160, 90, 12],
  },
  {
    id: '02-flange-it',
    prompt:
      'Flangia con diametro esterno 200 mm, foro centrale 80 mm e otto fori da 14 mm su una circonferenza di 160 mm',
    w: 200,
    h: 200,
    c: [
      [1, 100],
      [1, 40],
      [8, 7],
    ],
  },
  {
    id: '03-studio-en',
    prompt:
      'Studio flat 6 x 5 m with 200 mm walls, a bathroom 2 x 2 m in one corner, one entrance door and two windows',
    u: 'mm',
    w: 6000,
    h: 5000,
    tol: 900,
  },
  {
    id: '04-washer-en',
    prompt: 'Washer, 1 inch outside diameter, 0.5 inch hole',
    units: 'in',
    u: 'in',
    w: 1,
    h: 1,
    c: [
      [1, 0.5],
      [1, 0.25],
    ],
  },
  {
    id: '05-lbracket-en',
    prompt:
      'L-shaped bracket, 4 in by 3 in legs, 0.25 in thick, side profile with a 0.25 in inside fillet',
    units: 'in',
    u: 'in',
    w: 4,
    h: 3,
  },
  {
    id: '06-piastra-it',
    prompt:
      'Piastra rettangolare 300x200 mm con 6 fori diametro 10, tre in alto e tre in basso, a 25 mm dai bordi',
    w: 300,
    h: 200,
    c: [[6, 5]],
    dims: [300, 200],
  },
  {
    id: '07-camera-it',
    prompt:
      'Pianta di una camera da letto 4 x 3,5 m con muri da 10 cm, porta da 80 cm e finestra da 120 cm, letto matrimoniale e armadio',
    u: 'mm',
    w: 4000,
    h: 3500,
    tol: 900,
  },
  {
    id: '08-gasket-en',
    prompt:
      'Square gasket 100 mm, 60 mm square opening in the centre, four 6 mm holes at the corners 10 mm from the edges',
    w: 100,
    h: 100,
    c: [[4, 3]],
  },
  {
    id: '09-slot-en',
    prompt:
      'Plate 120 x 60 mm with one horizontal slot 50 mm long overall and 12 mm wide, centred',
    w: 120,
    h: 60,
  },
  {
    id: '10-hexnut-en',
    prompt: 'M10 hex nut top view, 17 mm across flats, 10 mm hole',
    c: [[1, 5]],
  },
  {
    id: '11-flange-in',
    prompt:
      'Pipe flange 6 in OD, 2.067 in bore, 4 bolt holes 0.75 in on a 4.75 in bolt circle',
    units: 'in',
    u: 'in',
    w: 6,
    h: 6,
    c: [
      [1, 3],
      [1, 1.0335],
      [4, 0.375],
    ],
  },
  {
    id: '12-mesa-pt',
    prompt: 'Mesa retangular vista de cima 1800 x 900 mm com 6 cadeiras',
    dims: [1800, 900],
  },
  {
    id: '13-casa-pt',
    prompt:
      'Planta de uma casa 8 x 6 m com sala, cozinha, dois quartos e um banheiro, paredes de 15 cm',
    u: 'mm',
    w: 8000,
    h: 6000,
    tol: 900,
    texts: [/sala/i, /cozinha/i, /quarto/i, /banheiro/i],
  },
  {
    id: '14-platte-de',
    prompt:
      'Grundplatte 250 x 250 mm mit vier Langlöchern 20 x 10 mm in den Ecken, je 30 mm vom Rand, und Mittelbohrung 60 mm',
    w: 250,
    h: 250,
    c: [[1, 30]],
  },
  {
    id: '15-buero-de',
    prompt:
      'Büro 5 x 4 m, Wandstärke 24 cm, eine Tür 90 cm, ein Schreibtisch 160 x 80 cm und ein Fenster 150 cm',
    u: 'mm',
    w: 5000,
    h: 4000,
    tol: 900,
  },
  {
    id: '16-plate-zh',
    prompt:
      '长200宽100的钢板，中间一个直径50的孔，四角各一个直径10的孔，孔边距15',
    w: 200,
    h: 100,
    c: [
      [1, 25],
      [4, 5],
    ],
    dims: [200, 100],
  },
  {
    id: '17-gusset-en',
    prompt:
      'Right triangle gusset, legs 80 mm and 120 mm, with a 10 mm hole 25 mm from both legs',
    c: [[1, 5]],
  },
  {
    id: '18-garage-en',
    prompt:
      'Two car garage 24 ft x 24 ft with 6 inch walls, one 16 ft garage door and one 3 ft side door',
    units: 'in',
    u: 'in',
    w: 288,
    h: 288,
    tol: 50,
  },
  {
    id: '19-notched-en',
    prompt:
      'Round disc 80 mm diameter with 12 rectangular notches 5 mm wide and 5 mm deep around the edge and a 20 mm centre hole',
    w: 80,
    h: 80,
    c: [[1, 10]],
    tol: 0.6,
  },
  {
    id: '20-staffa-it',
    prompt:
      'Staffa a U vista di fronte, larghezza esterna 80 mm, altezza 50 mm, spessore 5 mm',
    w: 80,
    h: 50,
  },
  {
    id: '21-panel-en',
    prompt:
      'Electrical panel cover 400 x 600 mm with a 200 x 100 mm window 50 mm below the top edge, centred, and 6 holes of 22 mm in a row 150 mm below the window',
    w: 400,
    h: 600,
    c: [[6, 11]],
  },
  {
    id: '22-scala-it',
    prompt:
      'Scala dritta in pianta con 15 gradini, larghezza 90 cm e pedata 28 cm',
    u: 'mm',
  },
  { id: '23-vague', prompt: 'draw something nice', ask: true },
  {
    id: '24-off-topic',
    prompt: 'What is the weather in Rome tomorrow?',
    ask: true,
  },
  {
    id: '25-kitchen-en',
    prompt:
      'L-shaped kitchen 3.6 x 2.4 m, 600 mm deep counters, sink under the window and a fridge at one end',
    u: 'mm',
    w: 3600,
    h: 2400,
    tol: 700,
  },
  {
    id: '26-shaft-en',
    prompt:
      'Stepped shaft side view: 40 mm diameter for 60 mm, then 30 mm diameter for 50 mm, then 20 mm diameter for 30 mm',
    w: 140,
    h: 40,
    dims: [140],
  },
  {
    id: '27-disco-it',
    prompt:
      'Disco diametro 150 mm spessore 10, foro centrale 30 mm, 5 fori da 12 mm su interasse 100 mm',
    c: [
      [1, 75],
      [1, 15],
      [5, 6],
    ],
  },
  {
    id: '28-edit-en',
    prompt:
      'Plate 100 x 50 mm with two 10 mm holes, 20 mm from the left and right edges, centred vertically',
    edit: 'Make it 40 mm wider, keep the holes 20 mm from the edges',
    w: 140,
    h: 50,
    c: [[2, 5]],
    dims: [140],
  },
  {
    id: '29-edit-it',
    prompt:
      'Flangia diametro 120 mm, foro centrale 40 mm, 4 fori da 9 mm su diametro 90 mm',
    edit: 'Metti 6 fori invece di 4',
    w: 120,
    h: 120,
    c: [
      [1, 60],
      [1, 20],
      [6, 4.5],
    ],
  },
  {
    id: '30-house-en',
    prompt:
      'One-storey house 12 x 9 m, 250 mm outer walls, 120 mm inner walls: living room 6 x 5 m, kitchen 4 x 3 m, three bedrooms, two bathrooms, hallway, doors and windows everywhere, and furniture in each room',
    u: 'mm',
    w: 12000,
    h: 9000,
    tol: 900,
  },
];
