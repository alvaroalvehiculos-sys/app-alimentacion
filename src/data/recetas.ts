import { elaboracionesDe, type Elaboracion } from './elaboraciones'
import type { ItemPlato, Plato } from '../types'
import type { Catalogo } from '../lib/recomendaciones'
import { semilla } from '../lib/recomendaciones'

export interface Receta {
  pasos: string[]
  /** Idea para darle sabor sin complicarse */
  truco?: string
  /** Elaboraciones base (arroz, batata…) que se hacen una vez para varios días */
  bases?: Elaboracion[]
  /** Cómo llevárselo en táper */
  llevar?: string
}

/** Lo que el generador sabe del plato mientras escribe los pasos */
interface Ctx {
  g: (id: string) => number
  hay: (...ids: string[]) => boolean
  nombre: string
  /** Texto del aceite para la sartén («1 cucharada de aceite») o '' si el plato no lleva */
  aceite: string
}

const medida = (g: number, porCucharada: number, de: string) => {
  const n = Math.max(0.5, Math.round((g / porCucharada) * 2) / 2)
  const num = n === 0.5 ? 'media' : String(n).replace('.5', ' y media').replace(/^0 y /, '')
  return `${g} g de ${de} (${num} ${n <= 1 ? 'cucharada sopera' : 'cucharadas soperas'})`
}
const uds = (g: number, porUd: number) => Math.max(1, Math.round(g / porUd))

const sarten = (c: Ctx) => `Pon una sartén a fuego fuerte${c.aceite ? ` con ${c.aceite}` : ' (antiadherente, sin aceite)'} y espera 1 min a que esté bien caliente`
const filete = (que: string) => (g: number, c: Ctx) =>
  `${que} (${g} g en crudo): córtalo en tiras del grosor de un dedo y échale sal. ${sarten(c)}. Echa el ${que.toLowerCase()} y no lo muevas 3 min; dale la vuelta y 3 min más. Está hecho cuando al cortar un trozo se ve blanco por dentro, sin nada rosa. (En freidora de aire: 10–12 min a 190 °C, sin sartén.)`
const vuelta = (que: string) => (g: number, c: Ctx) =>
  `${que} (${g} g en crudo): sécalo con papel de cocina. ${sarten(c)}. Ponlo 2 min por cada lado sin moverlo y échale la sal al sacarlo.`
const vasito = (que: string) => (g: number) =>
  `${que} (${g} g ya cocido): lo más fácil es un vasito de ${que.toLowerCase()} ya hecho (cada vasito trae 125 g). Ábrele un poco la tapa y al microondas 1 min. Si lo cueces tú: son unos ${Math.round((g * 0.36) / 5) * 5} g en seco; abajo tienes cómo hacerlo suelto y dejarlo hecho para varios días.`
const cocer = (que: string, min: string) => (g: number) =>
  `${que} (${g} g en seco): pon un cazo con agua y sal a fuego fuerte. Cuando hierva a borbotones, echa ${que.toLowerCase() === 'quinoa' ? 'la quinoa (enjuágala antes bajo el grifo)' : `el ${que.toLowerCase()}`} y deja ${min} min. Escúrrelo en un colador.`

/** Cómo se hace cada ingrediente que hay que cocinar, con cantidades, fuego, tiempo y cómo saber que está. Sin ajo ni cebolla. */
const METODO: Record<string, (g: number, c: Ctx) => string> = {
  'pollo-crudo': filete('Pollo'),
  'pechuga-pollo': filete('Pollo'),
  'pavo-crudo': filete('Pavo'),
  'pechuga-pavo': filete('Pavo'),
  'ternera-cruda': vuelta('Filete de ternera'),
  'ternera-magra': vuelta('Filete de ternera'),
  'lomo-crudo': vuelta('Lomo de cerdo'),
  'lomo-cerdo': vuelta('Lomo de cerdo'),
  'solomillo-cerdo': (g, c) => `Solomillo de cerdo (${g} g en crudo): córtalo en rodajas de dos dedos de grosor, con sal y pimienta. ${sarten(c)}. 3 min por cada lado.`,
  'pollo-asado': (g) => `Pollo asado (${g} g, ya hecho): quítale la piel y los huesos y desmenúzalo con las manos. Se puede comer frío, o caliéntalo 1 min al microondas.`,
  'muslo-pollo': (g) => `Muslos de pollo (${g} g): sal y pimentón por encima. Freidora de aire 20 min a 190 °C; dales la vuelta a los 10 min.`,
  'carne-picada': (g, c) => c.nombre.toLowerCase().includes('hamburguesa')
    ? `Hamburguesas (${g} g de carne picada en crudo): échale sal y pimienta, haz ${g > 220 ? 'tres' : 'dos'} bolas y aplástalas con la mano hasta un dedo de grosor. Sartén a fuego fuerte sin aceite; 3–4 min por cada lado sin aplastarlas.`
    : `Carne picada (${g} g en crudo): sartén a fuego fuerte, sin aceite. Echa la carne con sal, pimienta y una cucharadita de pimentón dulce, y ve deshaciéndola con una cuchara de madera. 6–8 min, hasta que no quede nada rosa y empiece a dorarse.`,
  huevo: (g, c) => {
    const n = uds(g, 60)
    const claras = c.hay('clara') ? ` y ${uds(c.g('clara'), 33)} claras` : ''
    const que = `${n} ${n === 1 ? 'huevo' : 'huevos'}${claras}`
    const nombre = c.nombre.toLowerCase()
    if (nombre.includes('duro')) return `Huevos duros (${que}): mételos en un cazo con agua fría que los cubra y ponlo a fuego fuerte. Cuando el agua hierva, cuenta 10 min. Pásalos a agua fría 2 min y pélalos. Cuece media docena de una vez y los tienes hechos para la semana (aguantan 5 días en la nevera).`
    const dePatata = nombre.includes('tortilla de patata') ? ' Añade la patata ya hecha, en trozos pequeños, y mézclalo.' : ''
    if (nombre.includes('tortilla') && !nombre.includes('revuelt')) return `Tortilla (${que}): bátelos en un bol con un tenedor y una pizca de sal.${dePatata} Sartén antiadherente a fuego medio con unas gotas de aceite; echa el huevo y déjalo 1–2 min sin tocar, hasta que por arriba casi no quede líquido. Dóblala por la mitad con una espátula y 30 segundos más.`
    const junto = c.hay('gambas', 'espinacas', 'esparragos', 'calabacin')
    return `Revuelto (${que}): bátelos en un bol con un tenedor y una pizca de sal. ${junto ? 'Baja a fuego medio y échalos en la misma sartén, encima de lo que ya tienes hecho;' : 'Sartén antiadherente a fuego medio; echa el huevo y'} remueve despacio con una espátula 1–2 min. Apaga el fuego cuando todavía brille un poco: con el calor de la sartén termina de hacerse y queda jugoso.`
  },
  'merluza-rebozada': (g) => `Merluza rebozada (${g} g, unos ${uds(g, 60)} filetes): directa del congelador a la freidora de aire, sin descongelar y sin aceite. 12–14 min a 200 °C; dales la vuelta a los 7 min. Están cuando el rebozado está dorado y crujiente.`,
  gambas: (g) => `Gambas (${g} g, ya cocidas): si están congeladas, ponlas en un colador bajo el grifo de agua fría 2–3 min. Escúrrelas bien y dales 1 min de sartén a fuego fuerte para que cojan calor.`,
  'salmon-crudo': (g) => `Salmón (${g} g en crudo): sal por encima. Freidora de aire 8–10 min a 180 °C con la piel hacia abajo (o sartén a fuego medio, 3 min por cada lado). Está cuando se separa en láminas al apretarlo con un tenedor.`,
  merluza: (g) => `Merluza (${g} g en crudo): ponla en un plato con sal y un chorrito de limón, tápala con otro plato y al microondas 4 min. Está cuando se ve blanca y se separa en láminas.`,
  bacalao: (g) => `Bacalao (${g} g en crudo): en un plato con un chorrito de limón, tapado con otro plato, 4 min al microondas.`,
  'atun-natural': (g) => `Atún (${uds(g, 56)} ${uds(g, 56) === 1 ? 'lata' : 'latas'}): abre la lata y aprieta la tapa contra el atún sobre el fregadero para que suelte toda el agua.`,
  boniato: (g) => `Batata (${g} g ya hecha, es una batata ${g > 220 ? 'grande' : g > 140 ? 'mediana' : 'pequeña'}): si tienes de las que asaste al horno para la semana, coge una y caliéntala 1–2 min al microondas (3–4 min si sale del congelador). Si no tienes hecha, plan rápido: lávala bajo el grifo, sin pelar. Pínchala 5 o 6 veces con un tenedor y al microondas a máxima potencia 4 min; dale la vuelta y 3–4 min más. Está cuando el tenedor entra sin hacer fuerza. Ábrela por la mitad; la carne se come con cuchara.`,
  patata: (g) => `Patata (${g} g, ${g > 230 ? 'dos medianas' : 'una mediana tirando a grande'}): lávala, pínchala 5 o 6 veces con un tenedor y al microondas a máxima potencia 6–7 min, con vuelta a mitad. Está cuando el tenedor entra sin esfuerzo. Córtala en trozos y échale sal. (Si la prefieres crujiente: en dados, a la freidora de aire 15–18 min a 200 °C con sal y pimentón.)`,
  'arroz-blanco': vasito('Arroz'),
  'arroz-basmati': vasito('Arroz'),
  'arroz-integral': vasito('Arroz'),
  quinoa: vasito('Quinoa'),
  'arroz-basmati-crudo': (g) => `Arroz basmati (${g} g en seco, ${g <= 70 ? 'un tercio de vaso' : g <= 110 ? 'medio vaso' : 'un vaso escaso'}): lávalo en un colador bajo el grifo hasta que el agua no salga blanca. Cazo con una cucharadita de aceite a fuego medio: sofríelo 1 min. Echa ${Math.round((g * 1.9) / 10) * 10} ml de agua y sal; cuando hierva, fuego al mínimo, tapa y 10 min sin remover ni destapar. Apaga y déjalo tapado 5 min. Suéltalo con un tenedor. (Si tienes arroz ya hecho de otro día, usa ${Math.round((g * 2.8) / 10) * 10} g y caliéntalo 1 min y medio al microondas.)`,
  'quinoa-cruda': cocer('Quinoa', '12–15'),
  'pasta-cocida': (g) => `Pasta (${g} g ya cocida, unos ${Math.round((g * 0.45) / 5) * 5} g en seco): cazo grande con agua y sal a fuego fuerte; cuando hierva, echa la pasta y deja los minutos que ponga el paquete. Escurre.`,
  'fideos-arroz': (g) => `Fideos de arroz (${g} g ya cocidos, unos ${Math.round((g * 0.4) / 5) * 5} g en seco): mételos 3 min en agua hirviendo, escúrrelos y pásalos por agua fría para que no se peguen.`,
  calabacin: (g) => `Calabacín (${g} g, ${g > 180 ? 'uno entero' : 'medio'}): lávalo y córtalo en rodajas finas, sin pelar. A la misma sartén, fuego medio, 5 min con sal, removiendo de vez en cuando. Está cuando se pone blando y algo dorado.`,
  'judias-verdes': (g) => `Judías verdes (${g} g): de bote, que ya vienen cocidas. Escúrrelas en un colador, enjuágalas con agua y caliéntalas 1 min al microondas.`,
  espinacas: (g) => `Espinacas (${g} g, ${g > 120 ? 'una bolsa' : 'media bolsa'}): échalas tal cual a la sartén caliente y remueve 1 min. Bajan muchísimo; cuando estén blandas, fuera.`,
  esparragos: (g) => `Trigueros (${g} g, medio manojo): dobla cada espárrago por abajo hasta que parta solo y tira ese trozo duro. Sartén a fuego fuerte con unas gotas de aceite, 4–5 min dándoles vueltas, y sal gorda al final.`,
  zanahoria: (g) => `Zanahoria (${g} g, una mediana): pélala. Rállala en crudo, o córtala en rodajas finas y al microondas 3 min con una cucharada de agua, tapada.`,
  'pimiento-rojo': (g) => `Pimiento rojo (${g} g, medio pimiento): quítale las semillas y córtalo en tiras. Sartén a fuego medio 5–6 min hasta que esté blando. (O de bote, ya asado: solo escurrir.)`,
  brocoli: (g) => `Brócoli (${g} g): sepáralo en arbolitos, ponlo en un bol con dos cucharadas de agua, tápalo con un plato y al microondas 4 min.`,
  calabaza: (g) => `Calabaza (${g} g): pelada y en dados (la venden ya cortada). En un bol tapado, 6 min al microondas.`,
  champinones: (g) => `Champiñones (${g} g): ya laminados, a la sartén a fuego fuerte 5 min, hasta que suelten el agua y se doren.`,
  berenjena: (g) => `Berenjena (${g} g): en dados, con sal. Freidora de aire 12 min a 190 °C.`,
  'tomate-triturado': (g) => `Tomate triturado (${g} g, unas ${Math.round(g / 15)} cucharadas): échalo a la sartén cuando lo demás ya esté hecho, con una pizca de sal y orégano. 2 min a fuego medio removiendo.`,
  tofu: (g) => `Tofu (${g} g): sécalo con papel, córtalo en dados y a la sartén a fuego fuerte 5–6 min, hasta que dore. Un chorrito de salsa de soja al final.`,
  tempeh: (g) => `Tempeh (${g} g): en láminas, sartén a fuego medio 5 min con un chorrito de salsa de soja.`,
  'pan-masa-madre': (g) => `Pan (${g} g, ${g > 60 ? 'dos rebanadas' : 'una rebanada'}): tuéstalo.`,
  'tortillas-maiz': (g) => `Tortillas de maíz (${uds(g, 25)}): caliéntalas 20 segundos al microondas para que no se rompan al doblarlas.`,
  caldo: (g) => `Caldo (${g} ml, de brik): caliéntalo en un cazo hasta que hierva y cuece dentro lo demás.`,
}

/** Lo que se sirve sin cocinar: cómo prepararlo */
const EN_FRIO: Record<string, (g: number) => string> = {
  tomate: (g) => `tomate (${g} g, ${g > 130 ? 'uno grande' : 'uno pequeño'}) lavado y cortado en gajos`,
  lechuga: (g) => `lechuga de bolsa (${g} g, un buen puñado)`,
  rucula: (g) => `rúcula o canónigos de bolsa (${g} g, un puñado)`,
  pepino: (g) => `pepino (${g} g, medio) pelado y en rodajas`,
  aguacate: (g) => `aguacate (${g} g, ${g > 55 ? 'medio' : 'un cuarto'}): córtalo por la mitad rodeando el hueso y saca la carne con una cuchara`,
  kiwi: (g) => (uds(g, 75) > 1 ? `${uds(g, 75)} kiwis pelados y en trozos` : 'un kiwi pelado y en trozos'),
  platano: (g) => `plátano (${g > 90 ? 'uno' : 'medio'}) en rodajas`,
  fresas: (g) => `fresas (${g} g, unas ${Math.round(g / 15)}): lávalas, quítales lo verde y córtalas por la mitad`,
  arandanos: (g) => `arándanos (${g} g, un puñado) lavados`,
  pina: (g) => `piña (${g} g, dos rodajas) en trozos; vale la de bote en su jugo, escurrida`,
  naranja: () => 'una naranja pelada',
  mandarina: (g) => `${uds(g, 70)} mandarinas`,
  nueces: (g) => `nueces (${g} g, unas ${Math.round(g / 5)} nueces)`,
  chia: (g) => medida(g, 10, 'semillas de chía'),
  'mantequilla-cacahuete': (g) => medida(g, 15, 'crema de cacahuete'),
  'chocolate-85': (g) => `chocolate negro (${g} g, ${Math.round(g / 5)} onzas pequeñas)`,
  'pavo-lonchas': (g) => `pavo en lonchas (${g} g, ${uds(g, 15)} lonchas)`,
  'jamon-cocido': (g) => `jamón cocido (${g} g, ${uds(g, 20)} lonchas)`,
  'jamon-serrano': (g) => `jamón serrano (${g} g, ${uds(g, 15)} lonchas)`,
  'tortitas-arroz': (g) => (uds(g, 9) === 1 ? 'una tortita de arroz' : `${uds(g, 9)} tortitas de arroz`),
  'tortitas-maiz': (g) => (uds(g, 9) === 1 ? 'una tortita de maíz' : `${uds(g, 9)} tortitas de maíz`),
  'salsa-soja': () => 'un chorrito de salsa de soja',
}

const BASES = ['yogur-griego-proteico', 'yogur-griego-0', 'yogur-proteinas', 'skyr', 'queso-batido', 'cottage', 'cottage-sin-lactosa', 'requeson']
const LIQUIDOS = ['leche-sin-lactosa', 'leche-semi', 'kefir']
const ENCIMA = ['kiwi', 'platano', 'fresas', 'arandanos', 'pina', 'nueces', 'chia', 'mantequilla-cacahuete', 'chocolate-85']

/** Orden de los pasos: primero lo que más tarda */
const ORDEN = ['boniato', 'patata', 'arroz', 'quinoa', 'pasta', 'fideos', 'caldo']
const prioridad = (id: string) => {
  const i = ORDEN.findIndex((o) => id.startsWith(o))
  return i >= 0 ? i : id === 'huevo' ? 100 : 50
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
      'Batata (una mediana): si tienes de las que asaste al horno para la semana, coge una y caliéntala 1–2 min al microondas (3–4 min si sale del congelador). Si no tienes hecha, plan rápido: lávala bajo el grifo, sin pelar. Pínchala 5 o 6 veces con un tenedor y al microondas a máxima potencia 4 min; dale la vuelta y 3–4 min más. Está cuando el tenedor entra sin hacer fuerza.',
      'Mientras: sartén a fuego fuerte, sin aceite. Echa la carne picada con sal, pimienta y una cucharadita de pimentón dulce, y deshazla con una cuchara de madera. 6–8 min, hasta que no quede nada rosa y empiece a dorarse.',
      'Abre la batata a lo largo sin llegar a partirla del todo y aplasta un poco el interior con el tenedor.',
      'Rellénala con la carne y pon el cottage encima, frío, tal cual sale de la tarrina (media tarrina son unos 100 g).',
    ],
    truco: 'Un poco de pimentón o cebollino por encima del cottage. Si lo quieres más jugoso, una cucharada de tomate triturado en la carne.',
    llevar: 'Aguanta bien en táper: batata y carne juntas, el cottage aparte y se lo echas al comer.',
  },
  'c-pollo-curry': {
    pasos: [
      'Corta el pollo en tiras del grosor de un dedo y échale sal.',
      'Sartén a fuego fuerte con una cucharadita de aceite; espera 1 min a que esté bien caliente. Echa el pollo y no lo muevas 3 min; dale la vuelta y 3 min más, hasta que esté blanco por dentro.',
      'Baja a fuego bajo. Añade una cucharadita de curry en polvo, media de pimentón dulce y la nata (2–3 cucharadas soperas). Remueve 2 min: la salsa tiene que quedar naranja y cremosa.',
      'Arroz: ábrele un poco la tapa al vasito y 1 min al microondas. Sírvelo con el pollo y su salsa por encima, y la zanahoria pelada y rallada al lado.',
    ],
    truco: 'Si la salsa queda espesa, un chorrito de agua. Con leche de coco ligera en vez de nata también va bien.',
    llevar: 'De lo mejor para táper: todo junto, y al día siguiente está más rico. Haz doble.',
  },
}
A_MANO['n-pollo-curry-batata'] = {
  pasos: [
    'Batata: si tienes de las que asaste al horno para la semana, caliéntala 1–2 min al microondas. Si no: lávala, pínchala 5 o 6 veces con un tenedor y al microondas a máxima potencia 4 min; vuelta y 3–4 min más, hasta que el tenedor entre sin fuerza.',
    'Pollo: en tiras del grosor de un dedo, con sal. Sartén a fuego fuerte bien caliente; 3 min sin moverlo, vuelta y 3 min más.',
    'Baja a fuego bajo. Añade una cucharadita de curry en polvo, media de pimentón dulce y la nata (2 cucharadas soperas). Remueve 2 min.',
    'Echa las espinacas a la misma sartén y remueve 1 min, hasta que bajen. Sirve con la batata abierta por la mitad.',
  ],
  truco: A_MANO['c-pollo-curry'].truco,
  llevar: 'Todo en el mismo táper; se recalienta bien.',
}
A_MANO['plan-3-comida'] = {
  pasos: [
    'Patata y batata (si tienes batata ya asada de la semana, mete solo la patata 5–6 min y calienta la batata 1–2 min): lávalas, pínchalas 5 o 6 veces con un tenedor y al microondas juntas a máxima potencia 8–9 min, con vuelta a mitad. Están cuando el tenedor entra sin fuerza.',
    'Zanahoria: pelada y en rodajas finas, en un bol con una cucharada de agua, tapado, 3 min al microondas.',
    'Pollo: en tiras del grosor de un dedo, con sal. Sartén a fuego fuerte bien caliente; 3 min sin moverlo, vuelta y 3 min más, hasta que esté blanco por dentro.',
    'Baja a fuego bajo. Añade una cucharadita de curry en polvo, media de pimentón dulce y la nata (2 cucharadas soperas). Remueve 2 min y sírvelo encima de la patata y la batata troceadas.',
  ],
  truco: 'Es tu receta de pollo al curry: si sobra salsa, mójala con la patata.',
  llevar: 'Va perfecto en táper. Hazlo la noche anterior y solo queda calentar.',
}
A_MANO['plan-4-cena'] = A_MANO['n-batata-cottage-picada']
const TORTITAS: Receta = {
  pasos: [
    'En un bol: la harina de avena, las claras (de brik es lo más cómodo: 200 ml son unas 6 claras), el huevo si el plato lo lleva y medio plátano aplastado con un tenedor. Bate con el tenedor 1 min hasta que quede una masa líquida y sin grumos (con batidora, 10 segundos). Al ser harina, no hace falta triturar.',
    'Sartén antiadherente a fuego medio con unas gotas de aceite repartidas con papel de cocina. Espera 1 min a que caliente.',
    'Echa un cucharón de masa (una tortita del tamaño de la palma de la mano). Cuando salgan burbujitas por arriba, a los 1–2 min, dale la vuelta con una espátula y 1 min más. Repite hasta acabar la masa: salen 3 o 4.',
    'Encima: el resto del plátano en rodajas y lo demás que lleve el plato (crema de cacahuete, arándanos).',
  ],
  truco: 'Una pizca de canela en la masa. Si se te pegan, es que la sartén no estaba caliente todavía.',
  llevar: 'Se pueden hacer la noche anterior y comer frías.',
}
A_MANO['d-tortitas-avena'] = TORTITAS
A_MANO['plan-6-desayuno'] = TORTITAS

const ENSALADA = new Set(['lechuga', 'rucula', 'pepino'])
const lista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join('; ')}; y ${xs.at(-1)}` : xs[0] ?? '')

/** Receta de un plato, con las elaboraciones base (arroz suelto, batata al horno…) de los ingredientes que lleve */
export function recetaDe(plato: Plato, items: ItemPlato[], cat: Catalogo): Receta {
  const r = recetaBase(plato, items, cat)
  const bases = elaboracionesDe(items.map((i) => i.alimento))
  return bases.length ? { ...r, bases } : r
}

/** La escrita a mano si la hay; si no, se monta paso a paso con el método de cada ingrediente */
function recetaBase(plato: Plato, items: ItemPlato[], cat: Catalogo): Receta {
  const clave = plato.id.startsWith('plan-') ? plato.id.replace(/-s\d+$/, '') : plato.id
  if (A_MANO[clave]) return A_MANO[clave]

  const gramos = new Map(items.map((i) => [i.alimento, i.gramos]))
  const ids = items.map((i) => i.alimento)
  const g = (id: string) => gramos.get(id) ?? 0
  const hay = (...x: string[]) => x.some((id) => gramos.has(id))
  const nombreDe = (id: string) => cat.get(id)?.nombre.replace(/\s*\(.*?\)/g, '').toLowerCase() ?? id
  const frio = (id: string) => EN_FRIO[id]?.(g(id)) ?? `${nombreDe(id)} (${g(id)} g)`
  const c: Ctx = { g, hay, nombre: plato.nombre, aceite: hay('aceite-oliva') ? `${g('aceite-oliva') >= 10 ? 'una cucharada' : 'una cucharadita'} de aceite` : '' }
  const pasos: string[] = []
  const usados = new Set<string>(['aceite-oliva', 'clara'])
  const usar = (...x: string[]) => x.filter((id) => gramos.has(id) && !usados.has(id)).map((id) => (usados.add(id), id))

  const base = ids.find((id) => BASES.includes(id))
  const liquido = ids.find((id) => LIQUIDOS.includes(id))
  const seCocina = ids.some((id) => METODO[id])

  const esBatido = /batido/i.test(plato.nombre) || liquido === 'kefir'
  if (hay('whey') && liquido && !base && (esBatido || !hay('avena', 'crema-arroz'))) {
    // Batido
    const fruta = usar(...ENCIMA)
    usar('whey', liquido)
    const avena = usar('avena').length ? `, ${medida(g('avena'), 10, 'harina de avena')}` : ''
    pasos.push(`En el vaso de la batidora (o en una coctelera, si no lleva fruta): ${g(liquido)} ml de ${nombreDe(liquido)}, ${g('whey')} g de whey (un cazo raso son unos 30 g)${avena}${fruta.length ? ` y ${lista(fruta.map(frio))}` : ''}.`)
    pasos.push('Bate 30 segundos, hasta que no queden grumos. Tómatelo en el momento, o llévatelo en una botella y agítalo antes de beber.')
    if (avena) pasos.push('La harina de avena aquí va sin cocinar. Si notas que te hincha, déjalo reposar 10 min antes de beberlo o quita la avena de este batido.')
  } else if (hay('avena', 'crema-arroz') && liquido && !base) {
    // Gachas
    const cereal = hay('avena') ? 'avena' : 'crema-arroz'
    usar(cereal, liquido, 'whey')
    pasos.push(`En un bol hondo y grande (sube al calentarse): ${cereal === 'avena' ? medida(g(cereal), 10, 'harina de avena') : `${g(cereal)} g de crema de arroz`} y ${g(liquido)} ml de ${nombreDe(liquido)}. ${cereal === 'avena' ? 'Echa primero la harina y la leche poco a poco, removiendo con un tenedor para que no queden grumos.' : 'Remueve.'}`)
    pasos.push(cereal === 'avena' ? 'Al microondas a máxima potencia 1 min; saca y remueve bien. Si sigue líquido, 30 segundos más. Con harina espesa enseguida: tiene que quedar como una crema. Si está muy seco, añade un chorrito de leche. Así, cocinada, es como mejor sienta.' : 'Al microondas a máxima potencia 1 min; saca, remueve y 1 min más. Tiene que quedar espeso, como una papilla. Si está muy seco, añade un chorrito de leche.')
    if (hay('whey')) pasos.push(`Ahora, ya fuera del microondas, echa ${g('whey')} g de whey (un cazo raso son unos 30 g) y remueve hasta que se deshaga. Siempre después de calentar: si lo calientas con el whey dentro, se hacen grumos.`)
    const fruta = usar(...ENCIMA)
    if (fruta.length) pasos.push(`Por encima: ${lista(fruta.map(frio))}.`)
    pasos.push('Sin microondas: mezcla lo mismo en un bote con tapa la noche anterior, a la nevera, y por la mañana te lo comes frío. El remojo de toda la noche ablanda la avena y sienta mejor que recién mezclada.')
  } else if (base && !ids.some((id) => METODO[id] && !['avena', 'whey'].includes(id))) {
    // Bol frío de yogur, skyr, queso batido o cottage
    usar(base)
    pasos.push(`Echa ${g(base)} g de ${nombreDe(base)} en un bol${g(base) >= 300 ? ' grande' : ''} (o en un bote con tapa si te lo llevas).`)
    if (usar('whey').length) pasos.push(`Añade ${g('whey')} g de whey (un cazo raso son unos 30 g; medio cazo, 15 g) y remueve con una cuchara hasta que no queden grumos.`)
    if (usar('avena').length) pasos.push(`Añade ${medida(g('avena'), 10, 'harina de avena')} y remueve hasta que no se vea polvo suelto. Déjalo reposar 10 min antes de comer (o prepáralo la noche antes y a la nevera): remojada sienta mejor que recién echada. Si aun así te hincha, caliéntala antes 1 min al microondas con 3 cucharadas de agua o leche y échala ya hecha.`)
    const fruta = usar(...ENCIMA)
    if (fruta.length) pasos.push(`Por encima: ${lista(fruta.map(frio))}.`)
  } else {
    for (const id of ids.filter((x) => METODO[x] && x !== 'clara').sort((a, b) => prioridad(a) - prioridad(b))) {
      usar(id)
      pasos.push(METODO[id](g(id), c))
    }
  }

  const resto = ids.filter((id) => !usados.has(id))
  const alinar = hay('aceite-oliva') && (!seCocina || resto.some((id) => ENSALADA.has(id) || id === 'tomate'))
  if (resto.length) pasos.push(`${seCocina || base || liquido ? 'Acompaña con' : 'Junta en un plato o táper'}: ${lista(resto.map(frio))}.${alinar ? ' Aliña con el aceite, sal y, si te gusta, un chorrito de limón.' : ''}`)
  if (!pasos.length) pasos.push('No hay que cocinar nada: se come tal cual.')

  const truco = TRUCOS.find(([als]) => als.some((a) => ids.includes(a)))?.[1]
  const cocinado = ids.some((id) => METODO[id] && !['atun-natural', 'pan-masa-madre'].includes(id))
  const llevar = plato.comida === 'snack' || plato.comida === 'desayuno'
    ? (hay('huevo') || hay('pan-masa-madre') ? undefined : 'Se prepara en un momento y se puede llevar en un bote con tapa.')
    : !cocinado ? 'Se monta en 5 min en cualquier sitio: lleva los ingredientes en un táper y la lata sin abrir.'
    : ids.some((id) => ENSALADA.has(id)) ? 'En táper aguanta bien; lleva la ensalada y el aliño aparte para que no se ablande.'
    : 'Aguanta bien en táper y se recalienta en 2 min de microondas. Si haces el doble, tienes la comida de mañana.'
  return { pasos, truco: truco && truco[semilla(plato.id) % truco.length], llevar }
}
