import type { Alimento, Categoria, ItemPlato } from '../types'
import { aFecha, sumarDias } from './fechas'
import type { Catalogo } from './recomendaciones'

export interface LineaCompra {
  alimento: Alimento
  /** Gramos tal como van en el plato (cocinado si el alimento es «cocido» o «a la plancha») */
  gramos: number
  /** En cuántos platos aparece */
  veces: number
}

/** Los platos del recomendador van en cocinado: factor para pasar a lo que hay que comprar en crudo */
export const A_CRUDO: Record<string, number> = {
  'arroz-blanco': 0.36, 'arroz-basmati': 0.36, 'arroz-integral': 0.4, quinoa: 0.36,
  'pasta-cocida': 0.45, 'pasta-sin-gluten': 0.45, cuscus: 0.4, 'fideos-arroz': 0.4,
  'pechuga-pollo': 1.3, 'pechuga-pavo': 1.3, 'ternera-magra': 1.3, 'lomo-cerdo': 1.3,
  'muslo-pollo': 1.3, salmon: 1.2, 'atun-fresco': 1.2, sepia: 1.3,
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

/** «6 ud.», «450 g», «1,2 kg»… y, si el plato va en cocinado, lo que supone en crudo */
export function cantidadCompra(l: LineaCompra): string {
  const a = l.alimento
  if (a.unidad) return `${Math.ceil(l.gramos / a.racion.gramos - 0.01)} ud.`
  const f = A_CRUDO[a.id]
  return f ? `${peso(l.gramos)} ya cocinado (≈ ${peso(l.gramos * f)} en crudo)` : peso(l.gramos)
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
