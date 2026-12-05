import { CAMBIOS_SEMANA, FUERA_DEL_PLAN, MENU_PLAN, PLAN } from '../data/plan'
import { PLATOS } from '../data/platos'
import { COMIDAS, type Comida, type Plato } from '../types'
import { aFecha, numeroDia } from './fechas'
import { macrosItems, platoPuedeHinchar, type Catalogo, type PlatoEscalado } from './recomendaciones'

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

/** Platos del recomendador que encajan con el plan: sin pan, pasta ni nada que pueda hinchar */
export function platosCompatibles(cat: Catalogo, platos: Plato[] = PLATOS): Plato[] {
  return platos.filter((p) => !platoPuedeHinchar(p, cat) && !p.items.some((i) => FUERA_DEL_PLAN.has(i.alimento)))
}

export const HORARIO_AYUNO: Record<12 | 14, string> = {
  12: 'Ayuno de 12 h: primera comida 8:00 · comida 14:00 · merienda 17:30 · cena 20:00',
  14: 'Ayuno de 14 h: primera comida 10:00 · comida 14:00 · merienda 17:00 · cena 19:30–20:00',
}
