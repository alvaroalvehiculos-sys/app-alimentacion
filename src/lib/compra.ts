import type { Alimento, Categoria, ItemPlato } from '../types'
import { aFecha, sumarDias } from './fechas'
import { A_CRUDO } from './peso'
import type { Catalogo } from './recomendaciones'

export interface LineaCompra {
  alimento: Alimento
  /** Gramos tal como van en el plato (cocinado si el alimento es «cocido» o «a la plancha») */
  gramos: number
  /** En cuántos platos aparece */
  veces: number
}

const ORDEN: Categoria[] = [
  'Carnes y huevos', 'Pescados y mariscos', 'Lácteos', 'Proteína vegetal', 'Verduras', 'Frutas',
  'Cereales y tubérculos', 'Legumbres', 'Grasas y frutos secos', 'Bebidas', 'Otros', 'Propios',
]

/** Suma los ingredientes de todos los platos y los agrupa por sección del súper */
export function listaCompra(platos: ItemPlato[][], cat: Catalogo): [Categoria, LineaCompra[]][] {
  const suma = new Map<string, LineaCompra>()
  for (const items of platos)
    for (const i of items) {
      const alimento = cat.get(i.alimento)
      if (!alimento || !(i.gramos > 0)) continue
      const l = suma.get(alimento.id) ?? { alimento, gramos: 0, veces: 0 }
      l.gramos += i.gramos
      l.veces += 1
      suma.set(alimento.id, l)
    }
  const grupos = new Map<Categoria, LineaCompra[]>()
  for (const l of suma.values()) {
    if (!grupos.has(l.alimento.categoria)) grupos.set(l.alimento.categoria, [])
    grupos.get(l.alimento.categoria)!.push(l)
  }
  return ORDEN.flatMap((c) => {
    const ls = grupos.get(c)
    return ls ? [[c, ls.sort((a, b) => b.gramos - a.gramos)] as [Categoria, LineaCompra[]]] : []
  })
}

const peso = (g: number) => {
  const r = g >= 100 ? Math.ceil(g / 50) * 50 : Math.ceil(g / 10) * 10
  return r >= 1000 ? `${(r / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg` : `${r} g`
}

/**
 * Cómo se vende cada cosa en el súper: envase habitual y lo que trae (aprox.).
 * `pieza`: se compra por piezas sueltas (fruta, verdura); `g` es lo que pesa una.
 */
interface Formato {
  uno: string
  varios: string
  g: number
  nota?: string
}
const f = (uno: string, varios: string, g: number, nota?: string): Formato => ({ uno, varios, g, nota })
const BRICK = f('brick de 1 L', 'bricks de 1 L', 1030, 'también en pack de 6')
const VASITO = (que: string) => f(`vasito de ${que} (125 g)`, `vasitos de ${que} (125 g)`, 125, 'suelen venir de 2 en 2')
const BANDEJA = (g: number) => f(`bandeja de unos ${g} g`, `bandejas de unos ${g} g`, g, 'o pídelo justo en la carnicería')

export const FORMATOS: Record<string, Formato> = {
  'leche-sin-lactosa': f('brick de 1 L', 'bricks de 1 L', 1030, 'la sin lactosa que ya hay en casa vale'), 'leche-semi': BRICK, 'leche-entera': BRICK,
  'bebida-soja': BRICK, 'bebida-avena': BRICK, 'bebida-almendra': BRICK,
  kefir: f('botella de 500 g', 'botellas de 500 g', 500),
  clara: f('brick de claras de 500 g', 'bricks de claras de 500 g', 500, 'un brick trae unas 15 claras'),
  'yogur-griego-proteico': f('tarrina de 200 g', 'tarrinas de 200 g', 200),
  'yogur-griego-0': f('yogur de 150 g', 'yogures de 150 g', 150),
  'yogur-griego': f('yogur de 125 g', 'yogures de 125 g', 125, 'pack de 4 o de 6'),
  'yogur-proteinas': f('yogur proteico de 120 g', 'yogures proteicos de 120 g', 120, 'pack de 4'),
  skyr: f('tarrina de 150 g', 'tarrinas de 150 g', 150),
  'queso-batido': f('tarrina de 500 g', 'tarrinas de 500 g', 500),
  cottage: f('tarrina de 200 g', 'tarrinas de 200 g', 200),
  'cottage-sin-lactosa': f('tarrina de 200 g', 'tarrinas de 200 g', 200),
  requeson: f('tarrina de 250 g', 'tarrinas de 250 g', 250),
  'nata-sin-lactosa': f('brick pequeño de 200 ml', 'bricks pequeños de 200 ml', 200),
  'batido-proteico': f('botella', 'botellas', 330),
  'atun-natural': f('lata', 'latas', 56, 'pack de 3 o de 6'),
  'atun-aceite': f('lata', 'latas', 56, 'pack de 3 o de 6'),
  'sardinas-lata': f('lata', 'latas', 85),
  'pollo-crudo': BANDEJA(500), 'pavo-crudo': BANDEJA(400), 'ternera-cruda': BANDEJA(300), 'lomo-crudo': BANDEJA(400),
  'carne-picada': BANDEJA(500), 'solomillo-cerdo': f('solomillo envasado (unos 450 g)', 'solomillos envasados (unos 450 g)', 450),
  'salmon-crudo': f('bandeja de 2 lomos de salmón (unos 300 g)', 'bandejas de 2 lomos de salmón (unos 300 g)', 300),
  'pollo-asado': f('medio pollo asado', 'medios pollos asados', 300, 'medio pollo da unos 300 g de carne'),
  'merluza-rebozada': f('bolsa congelada (unos 400 g)', 'bolsas congeladas (unos 400 g)', 400),
  gambas: f('bolsa congelada de 400 g', 'bolsas congeladas de 400 g', 400),
  'pavo-lonchas': f('sobre de unos 150 g', 'sobres de unos 150 g', 150),
  'jamon-cocido': f('sobre de unos 150 g', 'sobres de unos 150 g', 150),
  'jamon-serrano': f('sobre de unos 100 g', 'sobres de unos 100 g', 100),
  'arroz-blanco': VASITO('arroz'), 'arroz-basmati': VASITO('arroz'), 'arroz-integral': VASITO('arroz integral'), quinoa: VASITO('quinoa'),
  'arroz-basmati-crudo': f('paquete de 1 kg', 'paquetes de 1 kg', 1000), 'arroz-crudo': f('paquete de 1 kg', 'paquetes de 1 kg', 1000),
  'quinoa-cruda': f('paquete de 500 g', 'paquetes de 500 g', 500),
  'pasta-cruda': f('paquete de 500 g', 'paquetes de 500 g', 500),
  avena: f('bolsa de 1 kg', 'bolsas de 1 kg', 1000, 'si te queda en casa, no hace falta'),
  'tortitas-arroz': f('paquete (unas 12 tortitas)', 'paquetes (unas 12 tortitas)', 110),
  'tortitas-maiz': f('paquete (unas 12 tortitas)', 'paquetes (unas 12 tortitas)', 110),
  'tortillas-maiz': f('paquete de 8 tortillas', 'paquetes de 8 tortillas', 200),
  'pan-masa-madre': f('barra o hogaza', 'barras u hogazas', 400),
  patata: f('malla de patatas de 2 kg', 'mallas de patatas de 2 kg', 2000, 'aguantan semanas; también hay bolsa de 1 kg para microondas'),
  boniato: f('malla de batatas (1 kg aprox.)', 'mallas de batatas (1 kg aprox.)', 1000),
  tomate: f('bandeja de tomates (1 kg aprox., unos 6)', 'bandejas de tomates (1 kg aprox.)', 1000),
  calabacin: f('calabacín', 'calabacines', 300, 'se vende por piezas'),
  zanahoria: f('bolsa de zanahorias de 1 kg', 'bolsas de zanahorias de 1 kg', 1000, 'en algunos súper es de 500 g'),
  'pimiento-rojo': f('pimiento rojo', 'pimientos rojos', 180, 'por piezas o en bandeja de 3 colores'),
  pepino: f('pepino', 'pepinos', 200, 'se vende por piezas'),
  aguacate: f('malla de 2-3 aguacates', 'mallas de 2-3 aguacates', 300),
  berenjena: f('berenjena', 'berenjenas', 300),
  lechuga: f('bolsa de ensalada', 'bolsas de ensalada', 150),
  rucula: f('bolsa de rúcula o canónigos', 'bolsas de rúcula o canónigos', 100),
  espinacas: f('bolsa de espinacas de 300 g', 'bolsas de espinacas de 300 g', 300),
  esparragos: f('manojo de trigueros', 'manojos de trigueros', 250),
  'judias-verdes': f('bote de judías verdes', 'botes de judías verdes', 350),
  champinones: f('bandeja de champiñones', 'bandejas de champiñones', 250),
  'tomate-triturado': f('bote de 400 g', 'botes de 400 g', 400),
  'tomate-frito': f('brick de 350 g', 'bricks de 350 g', 350),
  lentejas: f('bote de lentejas cocidas', 'botes de lentejas cocidas', 400),
  garbanzos: f('bote de garbanzos cocidos', 'botes de garbanzos cocidos', 400),
  alubias: f('bote de alubias cocidas', 'botes de alubias cocidas', 400),
  platano: f('bolsa o manojo de plátanos (5-6, 1 kg aprox.)', 'bolsas o manojos de plátanos (1 kg aprox.)', 720),
  kiwi: f('bandeja de kiwis (6 uds., 600 g aprox.)', 'bandejas de kiwis (6 uds.)', 450),
  naranja: f('malla de naranjas de 2 kg', 'mallas de naranjas de 2 kg', 1400),
  mandarina: f('malla de mandarinas de 1 kg', 'mallas de mandarinas de 1 kg', 800),
  fresas: f('tarrina de fresas de 500 g', 'tarrinas de fresas de 500 g', 500),
  arandanos: f('tarrina de arándanos (unos 250 g)', 'tarrinas de arándanos (unos 250 g)', 250),
  pina: f('tarrina de piña pelada (400 g aprox.)', 'tarrinas de piña pelada (400 g aprox.)', 400, 'o bote de piña en su jugo'),
  'masa-empanada': f('lámina de masa', 'láminas de masa', 250),
  caldo: BRICK,
}

/** Cosas que duran meses: se compra un envase y listo */
const DESPENSA: Record<string, string> = {
  'aceite-oliva': 'una botella', whey: 'un bote de 1,8 kg (58 cazos)', nueces: 'una bolsa', chia: 'una bolsa', 'mantequilla-cacahuete': 'un bote',
  'chocolate-85': 'una tableta', 'salsa-soja': 'una botella', 'harina-trigo': 'un paquete', azucar: 'un paquete', 'crema-arroz': 'un bote',
}

/** Lo que hay que coger en el súper: «1 brick de 1 L», «2 bandejas de unos 500 g», «media docena de huevos»… */
export function cantidadCompra(l: LineaCompra): string {
  const a = l.alimento
  if (a.id === 'huevo') {
    const n = Math.ceil(l.gramos / 60 - 0.01)
    return n <= 6 ? 'media docena de huevos' : n <= 12 ? 'una docena de huevos' : `${Math.ceil(n / 12)} docenas de huevos`
  }
  if (DESPENSA[a.id]) return DESPENSA[a.id]
  const fo = FORMATOS[a.id]
  if (fo) {
    const n = Math.max(1, Math.ceil(l.gramos / fo.g - 0.05))
    return `${n} ${n === 1 ? fo.uno : fo.varios}`
  }
  if (a.unidad) return `${Math.ceil(l.gramos / a.racion.gramos - 0.01)} ud.`
  return peso(l.gramos)
}

/** Letra pequeña: lo que de verdad vas a gastar, para que sepas si te sobra */
export function detalleCompra(l: LineaCompra): string {
  const a = l.alimento
  if (a.id === 'huevo') return `necesitas ${Math.ceil(l.gramos / 60 - 0.01)}`
  if (a.id === 'clara') return `necesitas unas ${Math.round(l.gramos / 33)} claras`
  if (a.id === 'whey') return `aquí gastas ${peso(l.gramos)} (unos ${Math.round(l.gramos / 31)} cazos); si te queda bote, no hace falta`
  if (DESPENSA[a.id]) return `gastas ${peso(l.gramos)}; si tienes en casa, no hace falta`
  const fo = FORMATOS[a.id]
  if (!fo) {
    const crudo = A_CRUDO[a.id]
    return crudo ? `ya cocinado; ≈ ${peso(l.gramos * crudo)} en crudo` : ''
  }
  const liquido = fo === BRICK || a.id === 'leche-sin-lactosa' || a.id === 'nata-sin-lactosa'
  const gasto = liquido ? `${Math.ceil(l.gramos / 50) * 50} ml` : peso(l.gramos)
  return [`necesitas ${gasto}`, fo.nota].filter(Boolean).join(' · ')
}

/** Días para los que se compra: lo que queda de esta semana (desde hoy) o la semana que viene entera, de lunes a domingo */
export function diasDeCompra(hoy: string, cual: 'esta' | 'siguiente'): string[] {
  const hastaDomingo = (7 - aFecha(hoy).getDay()) % 7
  const desde = cual === 'esta' ? hoy : sumarDias(hoy, hastaDomingo + 1)
  const n = cual === 'esta' ? hastaDomingo + 1 : 7
  return Array.from({ length: n }, (_, i) => sumarDias(desde, i))
}

export function textoCompra(grupos: [Categoria, LineaCompra[]][], hechos: Set<string>): string {
  return grupos
    .map(([c, ls]) => [c.toUpperCase(), ...ls.filter((l) => !hechos.has(l.alimento.id)).map((l) => `- ${l.alimento.nombre}: ${cantidadCompra(l)}`)])
    .filter((b) => b.length > 1)
    .map((b) => b.join('\n'))
    .join('\n\n')
}
