import { CAMBIOS_SEMANA, FUERA_DEL_PLAN, MENU_PLAN, PLAN } from '../data/plan'
import { PLATOS } from '../data/platos'
import { COMIDAS, type Comida, type Objetivos, type Perfil, type Plato } from '../types'
import { EXTRA_ENTRENO_KCAL, objetivosDelDia, sumar } from './calculo'
import { aFecha, numeroDia } from './fechas'
import { macrosItems, opcionesDelDia, platoPuedeHinchar, type Catalogo, type PlatoEscalado } from './recomendaciones'

export type DiaPlan =
  | { tipo: 'menu'; semana: number; cambios: string; ayuno: 12 | 14; platos: Record<Comida, Plato> }
  | { tipo: 'libre'; semana: number; motivo: string }
  | { tipo: 'pendiente'; faltan: number }

/** Qué toca en el plan en una fecha: menú fijo, día libre, o nada (null) si queda fuera del plan */
export function diaDePlan(fecha: string): DiaPlan | null {
  if (fecha > PLAN.hasta) return null
  if (fecha < PLAN.desde) {
    const faltan = numeroDia(PLAN.desde) - numeroDia(fecha)
    return faltan <= 7 ? { tipo: 'pendiente', faltan } : null
  }
  const semana = Math.floor((numeroDia(fecha) - numeroDia(PLAN.desde)) / 7) + 1
  const diaSemana = aFecha(fecha).getDay()
  if (PLAN.libres[fecha]) return { tipo: 'libre', semana, motivo: PLAN.libres[fecha] }
  if (diaSemana === 0) return { tipo: 'libre', semana, motivo: 'Domingo libre' }
  const cambio = CAMBIOS_SEMANA[semana] ?? CAMBIOS_SEMANA[1]
  const menu = MENU_PLAN[diaSemana]
  const platos = Object.fromEntries(
    COMIDAS.map((c) => [c, {
      id: `plan-${diaSemana}-${c}-s${semana}`,
      comida: c,
      nombre: cambio.nombres.reduce((n, [de, a]) => n.replaceAll(de, a), menu[c].nombre),
      items: menu[c].items.map((i) => ({ ...i, alimento: cambio.alimentos[i.alimento] ?? i.alimento })),
    }]),
  ) as Record<Comida, Plato>
  // Los lunes, tras el domingo libre, se empieza con ayuno de 14 h
  return { tipo: 'menu', semana, cambios: cambio.texto, ayuno: diaSemana === 1 ? 14 : 12, platos }
}

/** El plato del plan se recomienda con sus cantidades tal cual, sin escalar */
export function platoFijo(plato: Plato, cat: Catalogo): PlatoEscalado {
  return { plato, items: plato.items, macros: macrosItems(plato.items, cat), factor: 1, puedeHinchar: platoPuedeHinchar(plato, cat) }
}

/**
 * El plato del plan, encogido para dejar sitio a `kcalFuera` calorías de algo que has añadido tú.
 * Todas las cantidades bajan en la misma proporción (como mucho hasta el 60 %).
 */
export function platoReducido(plato: Plato, cat: Catalogo, kcalFuera: number): PlatoEscalado {
  const fijo = platoFijo(plato, cat)
  const f = fijo.macros.kcal > 0 ? Math.max(0.6, 1 - kcalFuera / fijo.macros.kcal) : 1
  if (f >= 0.97) return fijo
  const items = plato.items.map((i) => {
    const a = cat.get(i.alimento)
    const u = a?.unidad ? a.racion.gramos : 5
    if (i.gramos < u) return i // media unidad (medio plátano): se deja como está, no se redondea a una entera
    return { alimento: i.alimento, gramos: Math.max(u, Math.round((i.gramos * f) / u) * u) }
  })
  return { ...fijo, items, macros: macrosItems(items, cat), factor: f }
}

/** Platos del recomendador que encajan con el plan: sin pan, pasta ni nada que pueda hinchar */
export function platosCompatibles(cat: Catalogo, platos: Plato[] = PLATOS): Plato[] {
  return platos.filter((p) => !platoPuedeHinchar(p, cat) && !p.items.some((i) => FUERA_DEL_PLAN.has(i.alimento)))
}

export const HORARIO_AYUNO: Record<12 | 14, string> = {
  12: 'Ayuno de 12 h: primera comida 8:00 · comida 14:00 · merienda 17:30 · cena 20:00',
  14: 'Ayuno de 14 h: primera comida 10:00 · comida 14:00 · merienda 17:00 · cena 19:30–20:00',
}

/**
 * Opciones de una comida en una fecha. Con menú del plan, la 1.ª es el plato del plan (cantidades fijas)
 * y las otras dos, alternativas compatibles; sin menú, las 3 del recomendador.
 */
export function opcionesDeComida(
  comida: Comida,
  fecha: string,
  cat: Catalogo,
  o: { menu: Extract<DiaPlan, { tipo: 'menu' }> | null; evitar: boolean; platos: Plato[]; compatibles: Plato[]; mio?: Plato | null },
): Plato[] {
  // Con tu propio plan: 1.ª opción, el plato que pusiste tú; después, dos recomendaciones por si ese día no te apetece
  if (!o.menu && o.mio) return [o.mio, ...opcionesDelDia(comida, fecha, cat, o.evitar, o.platos).filter((p) => p.id !== o.mio!.id).slice(0, 2)]
  return o.menu
    ? [o.menu.platos[comida], ...opcionesDelDia(comida, fecha, cat, true, o.compatibles).slice(0, 2)]
    : opcionesDelDia(comida, fecha, cat, o.evitar, o.platos)
}

/** Qué plan se sigue: el de diciembre (menú fijo), uno hecho por ti, o ninguno (recomendaciones de cada día) */
export type PlanTipo = 'diciembre' | 'mio' | 'ninguno'

/** Tu plan: para cada día de la semana (0 = domingo … 6 = sábado) y comida, el id del plato elegido */
export type MiPlan = Record<number, Partial<Record<Comida, string>>>

/** El plato que has puesto tú para esa fecha y comida, si lo hay */
export function platoMio(miPlan: MiPlan | null | undefined, fecha: string, comida: Comida): Plato | null {
  const id = miPlan?.[aFecha(fecha).getDay()]?.[comida]
  return (id && PLATOS.find((p) => p.id === id && p.comida === comida)) || null
}

/** Un plan de partida: para cada hueco, un plato distinto de los que encajan con tus gustos */
export function planSugerido(platos: Plato[], semilla = 0): MiPlan {
  const plan: MiPlan = {}
  for (const c of COMIDAS) {
    const pool = platos.filter((p) => p.comida === c)
    if (!pool.length) continue
    const paso = Math.max(1, Math.floor(pool.length / 7))
    for (let d = 0; d < 7; d++) (plan[d] ??= {})[c] = pool[(semilla + d * paso) % pool.length].id
  }
  return plan
}

/** Qué objetivos mandan en los días de menú del plan: los del propio menú o los calculados con tu perfil */
export type ModoObjetivos = 'plan' | 'calculado'

/**
 * Objetivos de una fecha. En los días de menú del plan (y con el modo «plan») son lo que suma el menú
 * de ese día, para que seguirlo al pie de la letra sea cumplir al 100 %. El resto de días, los calculados.
 * Las cifras fijadas a mano («Otro: los defino yo») se respetan siempre.
 */
export function objetivosDeFecha(
  perfil: Perfil,
  fecha: string,
  entreno: boolean | undefined,
  cat: Catalogo,
  planActivo: boolean,
  modo: ModoObjetivos,
): Objetivos {
  const base = objetivosDelDia(perfil, entreno)
  const plan = planActivo && modo === 'plan' ? diaDePlan(fecha) : null
  if (plan?.tipo !== 'menu') return base
  const t = sumar(COMIDAS.map((c) => macrosItems(plan.platos[c].items, cat)))
  const extra = entreno ? EXTRA_ENTRENO_KCAL : 0
  const o: Objetivos = {
    kcal: Math.round(t.kcal) + extra,
    prot: Math.round(t.prot),
    hc: Math.round(t.hc) + Math.round(extra / 4),
    grasa: Math.round(t.grasa),
    fibra: Math.min(base.fibra, Math.round(t.fibra)),
    agua: base.agua,
  }
  // Lo que la persona ha escrito a mano manda también en los días del plan
  for (const k of Object.keys(o) as (keyof Objetivos)[]) if (perfil.manual?.[k] != null) o[k] = base[k]
  return o
}
