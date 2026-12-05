import type { Comida, ItemPlato, Plato } from '../types'

/**
 * Plan de alimentación de diciembre: «fuerte, sano y sin hinchazón».
 * Menú fijo de lunes a sábado (4 semanas), bajo en FODMAP y sin pan; domingos y festivos, libres.
 * Cantidades pensadas para unos 80 kg; carne, pescado, arroz, avena y quinoa van en crudo.
 * Correspondencia con la app: primera comida → desayuno · merienda → snacks.
 */
export const PLAN = {
  nombre: 'Plan de diciembre',
  desde: '2026-12-07',
  hasta: '2027-01-02',
  /** Días libres además de los domingos */
  libres: {
    '2026-12-24': 'Nochebuena',
    '2026-12-25': 'Navidad',
    '2026-12-31': 'Nochevieja',
    '2027-01-01': 'Año Nuevo',
  } as Record<string, string>,
}

type Ing = [alimento: string, gramos: number]
type MenuDia = Record<Comida, { nombre: string; items: ItemPlato[] }>

const m = (nombre: string, ...ing: Ing[]) => ({ nombre, items: ing.map(([alimento, gramos]) => ({ alimento, gramos })) })
const AOVE: Ing = ['aceite-oliva', 10]

/** Índice = día de la semana de JavaScript (1 = lunes … 6 = sábado) */
export const MENU_PLAN: Record<number, MenuDia> = {
  1: {
    desayuno: m('Yogur griego proteico con whey, avena y arándanos', ['yogur-griego-proteico', 200], ['whey', 30], ['avena', 40], ['arandanos', 100]),
    comida: m('Pollo a la plancha con patata asada, calabacín y zanahoria', ['pollo-crudo', 200], ['patata', 250], ['calabacin', 75], ['zanahoria', 80], AOVE),
    snack: m('Cottage sin lactosa con piña y nueces', ['cottage-sin-lactosa', 200], ['pina', 150], ['nueces', 10]),
    // Tu pescado congelado del Mercadona, a la freidora de aire o al horno: sin sartén ni aceite
    cena: m('Pescado rebozado al huevo (congelado, freidora de aire) con batata y judías verdes', ['merluza-rebozada', 250], ['boniato', 100], ['judias-verdes', 75]),
  },
  2: {
    desayuno: m('Tortilla de 3 huevos y claras con tortitas de arroz y 2 kiwis', ['huevo', 180], ['clara', 99], ['tortitas-arroz', 18], ['kiwi', 150]),
    comida: m('Ternera magra con arroz basmati, pimiento rojo y espinacas', ['ternera-cruda', 180], ['arroz-basmati-crudo', 80], ['pimiento-rojo', 80], ['espinacas', 80], AOVE),
    snack: m('Batido de whey, leche sin lactosa y plátano poco maduro', ['whey', 30], ['leche-sin-lactosa', 250], ['platano', 120]),
    cena: m('Pechuga de pavo con boniato y calabacín al horno', ['pavo-crudo', 200], ['boniato', 100], ['calabacin', 75], AOVE),
  },
  3: {
    desayuno: m('Cottage con tortitas de arroz, pavo en lonchas y naranja', ['cottage-sin-lactosa', 200], ['tortitas-arroz', 18], ['pavo-lonchas', 60], ['naranja', 180]),
    comida: m('Salmón con patata, boniato y zanahoria asada', ['salmon-crudo', 180], ['patata', 150], ['boniato', 100], ['zanahoria', 80], AOVE),
    snack: m('Yogur griego proteico con whey, fresas y chocolate 85 %', ['yogur-griego-proteico', 200], ['whey', 15], ['fresas', 150], ['chocolate-85', 15]),
    cena: m('Revuelto de 3 huevos con gambas y espinacas + tortita de arroz', ['huevo', 180], ['gambas', 150], ['espinacas', 80], ['tortitas-arroz', 9], AOVE),
  },
  4: {
    desayuno: m('Avena de la noche anterior con whey, fresas y crema de cacahuete', ['avena', 50], ['leche-sin-lactosa', 200], ['whey', 30], ['fresas', 100], ['mantequilla-cacahuete', 15]),
    comida: m('Bol de arroz con pollo especiado, judías verdes y zanahoria', ['arroz-basmati-crudo', 80], ['pollo-crudo', 200], ['judias-verdes', 75], ['zanahoria', 80], AOVE),
    snack: m('Atún al natural con tortitas de arroz y tomate', ['atun-natural', 56], ['tortitas-arroz', 18], ['tomate', 150]),
    cena: m('Lomo de cerdo fresco con patata y pimiento rojo asado', ['lomo-crudo', 180], ['patata', 200], ['pimiento-rojo', 80], AOVE),
  },
  5: {
    desayuno: m('Tortillas de maíz con 3 huevos revueltos, jamón serrano y tomate', ['tortillas-maiz', 50], ['huevo', 180], ['jamon-serrano', 40], ['tomate', 100]),
    comida: m('Hamburguesas caseras de ternera con patatas al horno y ensalada', ['carne-picada', 200], ['patata', 250], ['lechuga', 80], ['tomate', 100], ['pepino', 100], AOVE),
    snack: m('Yogur griego proteico con whey y arándanos', ['yogur-griego-proteico', 200], ['whey', 30], ['arandanos', 80]),
    cena: m('Pollo con quinoa y calabacín salteado', ['pollo-crudo', 200], ['quinoa-cruda', 60], ['calabacin', 75], AOVE),
  },
  6: {
    desayuno: m('Tortitas de avena y claras con plátano y crema de cacahuete', ['avena', 40], ['clara', 198], ['platano', 60], ['mantequilla-cacahuete', 15]),
    comida: m('Arroz con gambas y merluza, sofrito de pimiento y tomate', ['arroz-basmati-crudo', 80], ['gambas', 100], ['merluza', 100], ['pimiento-rojo', 80], ['tomate-triturado', 100], AOVE),
    snack: m('Batido de whey, leche sin lactosa y kiwi', ['whey', 30], ['leche-sin-lactosa', 250], ['kiwi', 75]),
    cena: m('Tortilla de patata sin cebolla (3 huevos y claras) con ensalada', ['huevo', 180], ['clara', 165], ['patata', 200], ['lechuga', 80], ['tomate', 100], AOVE),
  },
}

/** Cambios de proteína por semana para no aburrirse: alimento → sustituto, y cómo cambia el nombre del plato */
export const CAMBIOS_SEMANA: Record<number, { texto: string; alimentos: Record<string, string>; nombres: [string, string][] }> = {
  1: { texto: 'Menú base', alimentos: {}, nombres: [] },
  2: {
    texto: 'Pollo por pavo, merluza por bacalao fresco y salmón por trucha',
    alimentos: { 'pollo-crudo': 'pavo-crudo', merluza: 'bacalao', 'salmon-crudo': 'trucha' },
    nombres: [['Pollo', 'Pavo'], ['pollo', 'pavo'], ['Merluza', 'Bacalao fresco'], ['merluza', 'bacalao fresco'], ['Salmón', 'Trucha']],
  },
  3: {
    texto: 'Ternera por solomillo de cerdo y gambas por sepia o calamar',
    alimentos: { 'ternera-cruda': 'solomillo-cerdo', gambas: 'sepia' },
    nombres: [['Ternera magra', 'Solomillo de cerdo'], ['gambas', 'sepia']],
  },
  4: { texto: 'Vuelta al menú base', alimentos: {}, nombres: [] },
}

/** Alimentos que el plan deja fuera aunque no estén marcados como «puede hinchar» (pan, pasta, embutido con ajo…) */
export const FUERA_DEL_PLAN = new Set([
  'pan-masa-madre', 'pan-blanco', 'pan-integral', 'pan-molde', 'pasta-cocida', 'pasta-cruda', 'cuscus',
  'tortilla-trigo', 'lomo-embuchado', 'chorizo', 'corn-flakes', 'granola',
])

export type { Plato }
