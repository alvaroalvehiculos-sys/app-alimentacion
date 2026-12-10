import type { Alimento, Comida, Dia, ItemPlato, Macros, Objetivos, Plato } from '../types'
import { PLATOS, PROTEINA_MINIMA } from '../data/platos'
import { macrosDe, sumar } from './calculo'
import { numeroDia, sumarDias } from './fechas'

export type Catalogo = Map<string, Alimento>

/** Hash FNV-1a de un texto → entero sin signo de 32 bits */
export function semilla(texto: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function mulberry32(a: number): () => number {
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Baraja determinista (Fisher-Yates con semilla) */
export function barajar<T>(lista: T[], seed: number): T[] {
  const r = mulberry32(seed)
  const out = [...lista]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * Orden de los platos dentro de un ciclo (un ciclo = tantos días como platos haya).
 * Cada ciclo se baraja con una semilla distinta y se retocan sus dos primeros puestos para que
 * no coincidan con los dos últimos del ciclo anterior: así nunca se repite plato en 3 días seguidos.
 */
export function ordenCiclo(ids: string[], clave: string, ciclo: number): string[] {
  const ordenados = [...ids].sort()
  const base = (c: number) => barajar(ordenados, semilla(`${clave}:${c}`))
  const orden = base(ciclo)
  const n = orden.length
  if (n >= 6) {
    // El retoque solo toca los puestos 0,1 y 2…n-3, así que los dos últimos del ciclo anterior son los de su baraja base
    const previos = base(ciclo - 1).slice(-2)
    for (const pos of [0, 1]) {
      if (!previos.includes(orden[pos])) continue
      for (let j = 2; j <= n - 3; j++) {
        if (!previos.includes(orden[j])) {
          ;[orden[pos], orden[j]] = [orden[j], orden[pos]]
          break
        }
      }
    }
  }
  return orden
}

export function macrosItems(items: ItemPlato[], cat: Catalogo): Macros {
  return sumar(items.map((i) => {
    const a = cat.get(i.alimento)
    return a ? macrosDe(a, i.gramos) : macrosDe({ kcal: 0, prot: 0, hc: 0, grasa: 0, fibra: 0 }, 0)
  }))
}

export function platoPuedeHinchar(plato: Plato, cat: Catalogo): boolean {
  return plato.items.some((i) => cat.get(i.alimento)?.puedeHinchar)
}

export interface Gustos {
  /** Ids de alimentos que no quieres ver en las recomendaciones */
  noMeGusta: string[]
  /** Recomendar solo platos de 15 min o menos */
  cocinarPoco: boolean
  /** Cuánto quieres cocinar. Si falta, sale de `cocinarPoco` (lo de antes): «poco» o «igual» */
  cocina?: Cocina
  /** No recomendar pescado que haya que cocinar (se mantienen latas, gambas cocidas y el rebozado de freidora) */
  pocoPescado: boolean
  /** Grupos enteros que no quieres (ids de GRUPOS_GUSTO): «sin lácteos», «sin cerdo»… */
  evito?: string[]
}

const CERDO = ['lomo-cerdo', 'solomillo-cerdo', 'lomo-crudo', 'jamon-serrano', 'jamon-cocido', 'lomo-embuchado', 'chorizo', 'salchichas', 'bacon']
const CARNE_ROJA = ['ternera-magra', 'ternera-cruda', 'carne-picada', 'filete-ternera', 'hamburguesa-ternera', 'entrecot']
const AVES = ['pechuga-pollo', 'pechuga-pavo', 'muslo-pollo', 'pollo-asado', 'pollo-crudo', 'pavo-crudo', 'pavo-lonchas', 'conejo']
const MARISCO = ['gambas', 'sepia', 'mejillones', 'pulpo']
const PESCADO = ['salmon', 'salmon-ahumado', 'salmon-crudo', 'trucha', 'merluza', 'merluza-rebozada', 'bacalao', 'dorada', 'lubina', 'atun-natural', 'atun-aceite', 'atun-fresco', 'sardinas-lata', 'caballa-lata']
const POLVOS = ['whey', 'proteina-vegetal', 'batido-proteico']
const LACTEOS = [
  'yogur-griego', 'yogur-griego-0', 'skyr', 'queso-batido', 'kefir', 'leche-sin-lactosa', 'leche-semi', 'leche-entera', 'requeson', 'cottage',
  'nata-sin-lactosa', 'cottage-sin-lactosa', 'yogur-griego-proteico', 'queso-burgos', 'mozzarella', 'queso-curado', 'queso-light', 'yogur-natural',
  'yogur-proteinas', 'yogur-sin-lactosa', 'yogur-sabores', 'queso-rallado', 'whey', 'batido-proteico',
]

/** Opciones de «Mis gustos»: cada una aparta de las recomendaciones todos los platos que lleven algo del grupo */
export const GRUPOS_GUSTO: { id: string; nombre: string; detalle: string; alimentos: string[] }[] = [
  { id: 'vegetariano', nombre: 'Sin carne ni pescado', detalle: 'vegetariano: huevos, lácteos, tofu y legumbres', alimentos: [...CERDO, ...CARNE_ROJA, ...AVES, ...PESCADO, ...MARISCO] },
  { id: 'pescado', nombre: 'Nada de pescado', detalle: 'ni fresco ni de lata', alimentos: PESCADO },
  { id: 'marisco', nombre: 'Sin marisco', detalle: 'gambas, sepia, mejillones, pulpo', alimentos: MARISCO },
  { id: 'carne-roja', nombre: 'Sin carne roja', detalle: 'ternera y carne picada', alimentos: CARNE_ROJA },
  { id: 'cerdo', nombre: 'Sin cerdo', detalle: 'lomo, jamón, embutido', alimentos: CERDO },
  { id: 'huevo', nombre: 'Sin huevo', detalle: 'ni huevos ni claras', alimentos: ['huevo', 'clara'] },
  { id: 'lacteos', nombre: 'Sin lácteos', detalle: 'yogur, queso, leche y whey', alimentos: LACTEOS },
  { id: 'polvos', nombre: 'Sin batidos de proteína', detalle: 'solo comida normal, sin proteína en polvo', alimentos: POLVOS },
  { id: 'pan', nombre: 'Sin pan ni pasta', detalle: 'tampoco cuscús ni tortillas de trigo', alimentos: ['pan-masa-madre', 'pan-blanco', 'pan-integral', 'pan-molde', 'pan-sin-gluten', 'pasta-cocida', 'pasta-cruda', 'pasta-sin-gluten', 'cuscus', 'tortilla-trigo'] },
  { id: 'legumbres', nombre: 'Sin legumbres', detalle: 'lentejas, garbanzos, alubias', alimentos: ['lentejas', 'garbanzos', 'alubias', 'guisantes', 'hummus'] },
  { id: 'soja', nombre: 'Sin tofu ni soja', detalle: 'tofu, tempeh, seitán', alimentos: ['tofu', 'tempeh', 'seitan', 'soja-texturizada', 'edamame', 'bebida-soja'] },
  { id: 'frutos-secos', nombre: 'Sin frutos secos', detalle: 'nueces, almendras, cacahuete', alimentos: ['nueces', 'almendras', 'cacahuetes', 'anacardos', 'pistachos', 'mantequilla-cacahuete'] },
]

/** Pescado que hay que cocinar */
export const PESCADO_FRESCO = ['salmon', 'salmon-crudo', 'trucha', 'merluza', 'bacalao', 'dorada', 'lubina', 'atun-fresco', 'sepia', 'pulpo', 'mejillones']

export const GUSTOS_POR_DEFECTO: Gustos = { noMeGusta: ['coliflor'], cocinarPoco: true, pocoPescado: true }
export const MINUTOS_COCINAR_POCO = 15

export type Cocina = 'minimo' | 'poco' | 'normal' | 'elaborado' | 'igual'
/** Opciones de «Cuánto quiero cocinar», de menos a más */
export const COCINAS: { id: Cocina; nombre: string; detalle: string }[] = [
  { id: 'minimo', nombre: 'Lo mínimo', detalle: '10 minutos como mucho: abrir, mezclar, microondas' },
  { id: 'poco', nombre: 'Poco', detalle: '15 minutos o menos: plancha, freidora de aire, cosas ya hechas' },
  { id: 'normal', nombre: 'Lo normal', detalle: 'hasta media hora en la cocina' },
  { id: 'elaborado', nombre: 'Me gusta cocinar', detalle: 'en comida y cena salen las recetas más elaboradas: horno, guisos, salsas' },
  { id: 'igual', nombre: 'Me da igual', detalle: 'salen todos los platos, rápidos y largos' },
]
export const cocinaDe = (g: Gustos): Cocina => g.cocina ?? (g.cocinarPoco ? 'poco' : 'igual')
const ENCAJA: Record<Cocina, (min: number) => boolean> = {
  minimo: (m) => m <= 10,
  poco: (m) => m <= MINUTOS_COCINAR_POCO,
  normal: (m) => m <= 30,
  elaborado: (m) => m >= 20,
  igual: () => true,
}

/**
 * Aplica tus gustos a la lista de platos: quita los que llevan algo que no te gusta y deja los que encajan con
 * cuánto quieres cocinar (si en una comida quedan menos de 6, se mantienen todos los de esa comida).
 */
export function filtrarPlatos(platos: Plato[], gustos: Gustos): Plato[] {
  const fuera = new Set([
    ...gustos.noMeGusta,
    ...(gustos.pocoPescado ? PESCADO_FRESCO : []),
    ...GRUPOS_GUSTO.filter((g) => gustos.evito?.includes(g.id)).flatMap((g) => g.alimentos),
  ])
  const validos = platos.filter((p) => !p.items.some((i) => fuera.has(i.alimento)))
  const cocina = cocinaDe(gustos)
  if (cocina === 'igual') return validos
  return (['desayuno', 'comida', 'cena', 'snack'] as Comida[]).flatMap((c) => {
    const deComida = validos.filter((p) => p.comida === c)
    const elegidos = deComida.filter((p) => ENCAJA[cocina](p.minutos ?? 99))
    if (elegidos.length >= 6) return elegidos
    // «Lo mínimo» sin platos suficientes: se abre la mano a los de 15 minutos antes que a todos
    const rapidos = cocina === 'minimo' ? deComida.filter((p) => ENCAJA.poco(p.minutos ?? 99)) : []
    return rapidos.length >= 6 ? rapidos : deComida
  })
}

/** Platos candidatos de una comida. Con `evitarHinchazon` se apartan los que llevan alimentos que pueden hinchar. */
export function poolPlatos(comida: Comida, evitarHinchazon: boolean, cat: Catalogo, platos: Plato[] = PLATOS): Plato[] {
  const todos = platos.filter((p) => p.comida === comida)
  if (!evitarHinchazon) return todos
  const suaves = todos.filter((p) => !platoPuedeHinchar(p, cat))
  return suaves.length >= 6 ? suaves : todos
}

/**
 * Las 3 opciones del día para una comida. La primera es la recomendación principal.
 * Depende solo de la fecha: mismo día, mismas sugerencias.
 */
export function opcionesDelDia(
  comida: Comida,
  fecha: string,
  cat: Catalogo,
  evitarHinchazon = false,
  platos: Plato[] = PLATOS,
): Plato[] {
  const pool = poolPlatos(comida, evitarHinchazon, cat, platos)
  const n = pool.length
  if (n === 0) return []
  const dia = numeroDia(fecha)
  const ciclo = Math.floor(dia / n)
  const pos = ((dia % n) + n) % n
  const orden = ordenCiclo(pool.map((p) => p.id), comida, ciclo)
  const salto = Math.max(1, Math.floor(n / 3))
  const elegidos = [...new Set([orden[pos], orden[(pos + salto) % n], orden[(pos + 2 * salto) % n]])]
  return elegidos.map((id) => pool.find((p) => p.id === id)!)
}

/** Reparto de los objetivos del día entre las comidas */
export const REPARTO: Record<Comida, { kcal: number; prot: number }> = {
  desayuno: { kcal: 0.25, prot: 0.25 },
  comida: { kcal: 0.35, prot: 0.32 },
  cena: { kcal: 0.28, prot: 0.3 },
  snack: { kcal: 0.12, prot: 0.13 },
}

export interface MetaComida {
  kcal: number
  prot: number
}

export function metaComida(comida: Comida, obj: Objetivos): MetaComida {
  return { kcal: obj.kcal * REPARTO[comida].kcal, prot: obj.prot * REPARTO[comida].prot }
}

export interface PlatoEscalado {
  plato: Plato
  items: ItemPlato[]
  macros: Macros
  factor: number
  puedeHinchar: boolean
}

/** Un alimento cuenta como "fuente de proteína" si ≥35 % de sus kcal vienen de la proteína */
function esFuenteProteina(a: Alimento | undefined): boolean {
  return !!a && a.kcal > 0 && (a.prot * 4) / a.kcal >= 0.35
}

const limitar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

/**
 * Escala las raciones de un plato para acercarse a la meta de proteína y de calorías.
 * Usa dos factores: uno para las fuentes de proteína (pollo, pescado, huevo, lácteos…) y otro para
 * el acompañamiento (hidratos, verdura, grasa), de modo que se puedan cuadrar las dos metas a la vez.
 * Nunca baja del mínimo de proteína de esa comida. Los alimentos por unidades se redondean a unidades.
 */
export function escalarPlato(plato: Plato, meta: MetaComida, cat: Catalogo): PlatoEscalado {
  const prote = plato.items.filter((i) => esFuenteProteina(cat.get(i.alimento)))
  const resto = plato.items.filter((i) => !esFuenteProteina(cat.get(i.alimento)))
  const mp = macrosItems(prote, cat)
  const mr = macrosItems(resto, cat)
  const minProt = PROTEINA_MINIMA[plato.comida]
  let fp = 1
  let fr = 1
  if (mp.prot <= 0 || mr.kcal <= 0) {
    // Sin separación posible: un único factor, dando más peso a la proteína
    const total = mp.prot + mr.prot
    const kcal = mp.kcal + mr.kcal
    const f = 0.65 * (total > 0 ? meta.prot / total : 1) + 0.35 * (kcal > 0 ? meta.kcal / kcal : 1)
    fp = fr = limitar(f, Math.max(0.6, total > 0 ? minProt / total : 0.6), 2)
  } else {
    // Dos pasadas: proteína con el acompañamiento actual, luego calorías con el acompañamiento
    for (let i = 0; i < 3; i++) {
      fp = limitar((meta.prot - fr * mr.prot) / mp.prot, 0.6, 2)
      fr = limitar((meta.kcal - fp * mp.kcal) / mr.kcal, 0.6, 2)
    }
    const minimo = (minProt - fr * mr.prot) / mp.prot
    if (fp < minimo) fp = Math.min(2.5, minimo)
  }
  const items = plato.items.map((i) => {
    const a = cat.get(i.alimento)
    const g = i.gramos * (esFuenteProteina(a) ? fp : fr)
    if (a?.unidad) {
      const u = a.racion.gramos
      return { alimento: i.alimento, gramos: Math.max(1, Math.round(g / u)) * u }
    }
    return { alimento: i.alimento, gramos: Math.max(5, Math.round(g / 5) * 5) }
  })
  return { plato, items, macros: macrosItems(items, cat), factor: fp, puedeHinchar: platoPuedeHinchar(plato, cat) }
}

export interface MetaCena extends MetaComida {
  reajustada: boolean
  /** g de proteína añadidos respecto a una cena normal */
  extraProt: number
}

/**
 * Meta de la cena. A partir de media tarde (16 h) o con la comida ya apuntada, si lo comido
 * hasta entonces deja la proteína corta, la cena sube su proteína (hasta +60 %) para compensar.
 */
export function metaCena(params: {
  objetivos: Objetivos
  /** Lo comido en el día sin contar la cena */
  consumido: Macros
  hora: number
  comidaApuntada: boolean
  snackApuntado: boolean
}): MetaCena {
  const { objetivos, consumido, hora, comidaApuntada, snackApuntado } = params
  const base = metaComida('cena', objetivos)
  if (hora < 16 && !comidaApuntada) return { ...base, reajustada: false, extraProt: 0 }
  const reservaSnack = snackApuntado ? { kcal: 0, prot: 0 } : metaComida('snack', objetivos)
  const faltaProt = objetivos.prot - consumido.prot - reservaSnack.prot
  if (faltaProt <= base.prot + 5) return { ...base, reajustada: false, extraProt: 0 }
  const prot = Math.min(faltaProt, base.prot * 1.6)
  const faltaKcal = objetivos.kcal - consumido.kcal - reservaSnack.kcal
  const kcal = Math.min(base.kcal * 1.25, Math.max(base.kcal * 0.8, faltaKcal))
  return { kcal, prot, reajustada: true, extraProt: Math.round(prot - base.prot) }
}

export const UMBRAL_HINCHAZON = 4

/** ¿Hay hinchazón alta (≥4) hoy o en los `ventana - 1` días anteriores? */
export function hinchazonReciente(dias: Pick<Dia, 'fecha' | 'hinchazon'>[], fecha: string, ventana = 3): boolean {
  const desde = sumarDias(fecha, -(ventana - 1))
  return dias.some((d) => d.fecha >= desde && d.fecha <= fecha && (d.hinchazon ?? 0) >= UMBRAL_HINCHAZON)
}

/** Comidas hechas fuera de casa (ración = la comida entera) */
export const COMIDAS_FUERA = ['fuera-plancha', 'fuera-menu', 'fuera-combinado', 'fuera-bocadillo', 'fuera-rapida']

/**
 * Meta de una comida aún sin apuntar cuando el día se ha torcido (p. ej. has comido fuera):
 * lo que queda del objetivo se reparte entre las comidas pendientes según su peso habitual.
 * No baja del 60 % ni sube del 130 % de calorías de una comida normal, y la proteína nunca baja de la normal.
 */
export function metaRestante(comida: Comida, obj: Objetivos, consumido: Macros, pendientes: Comida[]): MetaComida & { ajuste: number } {
  const base = metaComida(comida, obj)
  const peso = (k: 'kcal' | 'prot') => pendientes.reduce((s, c) => s + REPARTO[c][k], 0)
  if (!pendientes.includes(comida) || peso('kcal') <= 0) return { ...base, ajuste: 0 }
  const kcal = limitar(((obj.kcal - consumido.kcal) * REPARTO[comida].kcal) / peso('kcal'), base.kcal * 0.6, base.kcal * 1.3)
  const prot = limitar(((obj.prot - consumido.prot) * REPARTO[comida].prot) / peso('prot'), base.prot, base.prot * 1.6)
  return { kcal, prot, ajuste: Math.round(kcal - base.kcal) }
}

/** Qué parte de la proteína del día debería llevarse a cada hora de la tarde */
const PROTEINA_ESPERADA: [desde: number, parte: number][] = [[21, 0.8], [19, 0.65], [16, 0.5]]

/** Gramos de proteína que faltan si a media tarde se va claramente corto; null si se va bien o aún es pronto */
export function avisoProteina(hora: number, prot: number, objetivo: number): number | null {
  const parte = PROTEINA_ESPERADA.find(([desde]) => hora >= desde)?.[1]
  if (parte == null || prot >= objetivo * parte - 10) return null
  return Math.round(objetivo - prot)
}

/** Proteína rápida que hay en cualquier súper o gasolinera, sin cocinar */
export const PROTEINA_EN_RUTA: { alimento: string; gramos: number; texto: string }[] = [
  { alimento: 'batido-proteico', gramos: 330, texto: 'Batido proteico de nevera' },
  { alimento: 'yogur-proteinas', gramos: 240, texto: '2 yogures proteicos' },
  { alimento: 'atun-natural', gramos: 112, texto: '2 latas de atún al natural' },
  { alimento: 'pavo-lonchas', gramos: 100, texto: 'Un paquete pequeño de pavo en lonchas' },
  { alimento: 'huevo', gramos: 120, texto: '2 huevos duros (los venden pelados)' },
  { alimento: 'jamon-serrano', gramos: 60, texto: 'Un sobre de jamón serrano' },
]
