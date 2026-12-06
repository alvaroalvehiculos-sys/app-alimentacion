import type { ItemPlato, Plato } from '../types'
import type { Catalogo } from '../lib/recomendaciones'
import { semilla } from '../lib/recomendaciones'

export interface Receta {
  pasos: string[]
  /** Idea para darle sabor sin complicarse */
  truco?: string
  /** Cómo llevárselo en táper */
  llevar?: string
}

const POLLO = 'en tiras o filetes finos, con sal. Sartén o plancha bien caliente, 3–4 min por lado (o freidora de aire, 10–12 min a 190 °C).'
const ARROZ = 'vasito al microondas 1 min. Si lo cueces tú: 12 min en agua con sal, y haz de más para dos o tres días.'

/** Cómo se hace cada ingrediente que necesita algo más que servirlo. Sin ajo ni cebolla (hinchan). */
const METODO: Record<string, string> = {
  'pechuga-pollo': `Pollo: ${POLLO}`,
  'pollo-crudo': `Pollo: ${POLLO}`,
  'pechuga-pavo': `Pavo: ${POLLO}`,
  'pavo-crudo': `Pavo: ${POLLO}`,
  'pollo-asado': 'Pollo asado: ya está hecho. Desmenúzalo y caliéntalo 1 min al microondas (frío también vale).',
  'muslo-pollo': 'Muslos: sal y pimentón, freidora de aire 20 min a 190 °C, vuelta a mitad.',
  'ternera-magra': 'Ternera: filete fino, plancha muy caliente, 1–2 min por lado. Sal al final.',
  'ternera-cruda': 'Ternera: filete fino, plancha muy caliente, 1–2 min por lado. Sal al final.',
  'solomillo-cerdo': 'Solomillo: en medallones, plancha 2–3 min por lado con sal y pimienta.',
  'lomo-cerdo': 'Lomo: plancha caliente, 2–3 min por lado con sal y pimentón.',
  'lomo-crudo': 'Lomo: plancha caliente, 2–3 min por lado con sal y pimentón.',
  'carne-picada': 'Carne picada: sartén caliente sin aceite, con sal, pimienta y pimentón dulce; desmenuza y dora 6–8 min. Para hamburguesa: dale forma y 3–4 min por lado.',
  huevo: 'Huevos: revueltos o en tortilla, 2–3 min a fuego medio. Duros: 10 min desde que hierve (cuece media docena y tienes para la semana).',
  clara: 'Claras: van junto con los huevos, en la misma sartén.',
  'merluza-rebozada': 'Merluza rebozada: directa del congelador a la freidora de aire, 12–14 min a 200 °C, vuelta a mitad. Sin aceite.',
  gambas: 'Gambas: ya vienen cocidas. Descongélalas bajo el grifo y dales 1 min de sartén.',
  salmon: 'Salmón: freidora de aire 8–10 min a 180 °C, o plancha 3 min por lado.',
  'salmon-crudo': 'Salmón: freidora de aire 8–10 min a 180 °C, o plancha 3 min por lado.',
  merluza: 'Merluza: microondas 4 min tapada con un chorrito de limón, o plancha 3 min por lado.',
  bacalao: 'Bacalao: microondas 4 min tapado, o plancha 3 min por lado.',
  'atun-natural': 'Atún: abre la lata y escúrrela.',
  boniato: 'Batata: lávala, pínchala con un tenedor y al microondas 6–8 min (vuelta a mitad) hasta que esté blanda. Sin pelar ni cortar.',
  patata: 'Patata: pinchada y al microondas 6–7 min; o en dados a la freidora de aire, 15–18 min a 200 °C con sal y pimentón.',
  'arroz-blanco': `Arroz: ${ARROZ}`,
  'arroz-basmati': `Arroz: ${ARROZ}`,
  'arroz-integral': `Arroz: ${ARROZ}`,
  'arroz-basmati-crudo': 'Arroz: 12 min en agua hirviendo con sal y escurrir. Haz de más y guárdalo en la nevera para otro día.',
  quinoa: 'Quinoa: vasito al microondas 1 min.',
  'quinoa-cruda': 'Quinoa: enjuágala y cuécela 12–15 min en el doble de agua.',
  'pasta-cocida': 'Pasta: cuécela lo que diga el paquete.',
  'fideos-arroz': 'Fideos de arroz: 3 min en agua hirviendo y escurrir.',
  avena: 'Avena: mézclala con el líquido y microondas 2 min, o déjala en la nevera la noche anterior y te la llevas hecha.',
  whey: 'Whey: mézclalo bien con el yogur, o bátelo con la leche.',
  calabacin: 'Calabacín: en rodajas, sartén 5 min con sal (va en la misma sartén que la carne).',
  'judias-verdes': 'Judías verdes: de bote, escurridas y calentadas 1 min al microondas.',
  espinacas: 'Espinacas: de bolsa, a la sartén 1 min hasta que bajen.',
  esparragos: 'Trigueros: plancha 4–5 min con sal gorda.',
  zanahoria: 'Zanahoria: rallada en crudo, o en rodajas al microondas 3 min.',
  'pimiento-rojo': 'Pimiento: en tiras, sartén 5 min (o de bote, ya asado).',
  brocoli: 'Brócoli: microondas 4 min con un dedo de agua, tapado.',
  calabaza: 'Calabaza: en dados, microondas 6 min.',
  champinones: 'Champiñones: laminados, sartén 5 min.',
  berenjena: 'Berenjena: en dados, freidora de aire 12 min a 190 °C.',
  'tomate-triturado': 'Tomate triturado: échalo a la sartén los 2 últimos minutos, con sal y una pizca de orégano.',
  tofu: 'Tofu: en dados, sartén 5–6 min con un chorrito de soja.',
  tempeh: 'Tempeh: en láminas, sartén 5 min con un chorrito de soja.',
  'pan-masa-madre': 'Pan: tuéstalo.',
  'tortillas-maiz': 'Tortillas de maíz: 20 segundos al microondas o vuelta y vuelta en la sartén.',
  caldo: 'Caldo: caliéntalo y cuece dentro lo demás.',
}

/** Orden de los pasos: primero lo que más tarda */
const ORDEN = ['boniato', 'patata', 'arroz', 'quinoa', 'pasta', 'fideos', 'avena', 'caldo']
const prioridad = (id: string) => {
  const i = ORDEN.findIndex((o) => id.startsWith(o))
  return i >= 0 ? i : 99
}

const TRUCOS: [alimentos: string[], ideas: string[]][] = [
  [['pechuga-pollo', 'pollo-crudo', 'pechuga-pavo', 'pavo-crudo'], [
    'Curry rápido: con el pollo ya dorado, una cucharadita de curry, pimentón dulce y un chorrito de nata ligera; 2 min y listo.',
    'Al limón: zumo de medio limón y orégano en la sartén el último minuto.',
    'Pimentón: pimentón dulce, comino y sal antes de la plancha. Con eso ya sabe a algo.',
    'Soja: un chorrito de salsa de soja y jengibre en polvo el último minuto.',
  ]],
  [['carne-picada'], [
    'Pimentón dulce, comino y orégano mientras se dora. Una cucharada de tomate triturado al final la deja jugosa.',
    'Hazla doble: la mitad hoy y la otra en táper para mañana con arroz de vasito.',
  ]],
  [['huevo'], ['Una pizca de pimentón o de orégano en el revuelto. Sácalo del fuego cuando aún esté jugoso.']],
  [['whey', 'avena'], ['Canela por encima: sabe dulce sin azúcar.']],
]

/** Recetas escritas a mano para tus platos de siempre (por id de plato; en el plan, «plan-día-comida») */
const A_MANO: Record<string, Receta> = {
  'n-batata-cottage-picada': {
    pasos: [
      'Batata: pínchala con un tenedor y al microondas 6–8 min, vuelta a mitad, hasta que esté blanda.',
      'Mientras, la carne picada a la sartén sin aceite, con sal, pimienta y pimentón dulce: 6–8 min desmenuzando.',
      'Abre la batata por la mitad, aplasta un poco el interior, y encima la carne y el cottage.',
    ],
    truco: 'Un poco de pimentón o cebollino por encima del cottage. Si lo quieres más jugoso, una cucharada de tomate triturado en la carne.',
    llevar: 'Aguanta bien en táper: batata y carne juntas, el cottage aparte y se lo echas al comer.',
  },
  'c-pollo-curry': {
    pasos: [
      'Pollo en tiras con sal a la sartén caliente con el aceite: 5–6 min hasta que dore.',
      'Baja el fuego. Añade una cucharadita de curry, media de pimentón dulce y la nata; remueve 2 min.',
      'Arroz de vasito 1 min al microondas. Zanahoria rallada por encima o al lado.',
    ],
    truco: 'Si la salsa queda espesa, un chorrito de agua. Con leche de coco ligera en vez de nata también va bien.',
    llevar: 'De lo mejor para táper: todo junto, y al día siguiente está más rico. Haz doble.',
  },
}
A_MANO['n-pollo-curry-batata'] = {
  pasos: [
    'Batata pinchada al microondas 6–8 min.',
    'Pollo en tiras con sal a la sartén caliente, 5–6 min. Añade curry, pimentón dulce y la nata; 2 min a fuego bajo.',
    'Echa las espinacas a la misma sartén 1 min, hasta que bajen. Sirve con la batata abierta.',
  ],
  truco: A_MANO['c-pollo-curry'].truco,
  llevar: 'Todo en el mismo táper; se recalienta bien.',
}
A_MANO['plan-3-comida'] = {
  pasos: [
    'Patata y batata pinchadas al microondas, 7–8 min las dos juntas. Zanahoria en rodajas, 3 min.',
    'Pollo en tiras con sal a la sartén caliente, 5–6 min hasta que dore.',
    'Fuego bajo: una cucharadita de curry, media de pimentón dulce y la nata. Remueve 2 min y sirve encima de la patata.',
  ],
  truco: 'Es tu receta de pollo al curry: si sobra salsa, mójala con la patata.',
  llevar: 'Va perfecto en táper. Hazlo la noche anterior y solo queda calentar.',
}
A_MANO['plan-4-cena'] = A_MANO['n-batata-cottage-picada']

const ENSALADA = new Set(['lechuga', 'rucula', 'pepino'])

/** Receta de un plato: la escrita a mano si la hay; si no, se monta con el método de cada ingrediente */
export function recetaDe(plato: Plato, items: ItemPlato[], cat: Catalogo): Receta {
  const clave = plato.id.startsWith('plan-') ? plato.id.replace(/-s\d+$/, '') : plato.id
  if (A_MANO[clave]) return A_MANO[clave]

  const ids = items.map((i) => i.alimento)
  const pasos = ids.filter((id) => METODO[id]).sort((a, b) => prioridad(a) - prioridad(b)).map((id) => METODO[id])
  const resto = ids.filter((id) => !METODO[id] && id !== 'aceite-oliva').map((id) => cat.get(id)?.nombre.replace(/\s*\(.*?\)/g, '').toLowerCase() ?? id)
  const aceite = ids.includes('aceite-oliva')
  if (resto.length) pasos.push(`${pasos.length ? 'Sirve con' : 'Junta en un bol'}: ${resto.join(', ')}.${aceite ? ' Aliña con el aceite en crudo y sal.' : ''}`)
  else if (aceite && pasos.length) pasos.push('Usa el aceite para la sartén o échalo en crudo al final.')
  if (!pasos.length) pasos.push('No hay que cocinar nada: tal cual.')

  const truco = TRUCOS.find(([als]) => als.some((a) => ids.includes(a)))?.[1]
  const cocinado = ids.some((id) => METODO[id] && !['whey', 'avena', 'atun-natural', 'pan-masa-madre'].includes(id))
  const llevar = plato.comida === 'snack' || plato.comida === 'desayuno'
    ? (ids.some((id) => ['huevo', 'clara'].includes(id)) ? undefined : 'Se prepara en un momento y se puede llevar en un bote o táper pequeño.')
    : !cocinado ? 'Se monta en 5 min en cualquier sitio: lleva los ingredientes en un táper y una lata.'
    : ids.some((id) => ENSALADA.has(id)) ? 'En táper aguanta bien; lleva la ensalada y el aliño aparte para que no se ablande.'
    : 'Aguanta bien en táper y se recalienta en 2 min. Si haces doble, tienes la comida de mañana.'
  return { pasos, truco: truco && truco[semilla(plato.id) % truco.length], llevar }
}
