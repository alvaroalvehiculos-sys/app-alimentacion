import { esAltaProteina } from '../data/alimentos'
import type { Alimento, ItemPlato } from '../types'
import { macrosItems, type Catalogo } from './recomendaciones'

/**
 * Convierte un plato hecho en casa (ingredientes + en cuántas porciones se corta) en un alimento propio,
 * para apuntar luego «1 porción» de un toque. Si se da el peso del plato ya hecho, los valores por 100 g
 * se calculan sobre ese peso; si no, sobre la suma de los ingredientes.
 */
export function platoCasero(nombre: string, items: ItemPlato[], porciones: number, cat: Catalogo, pesoHecho?: number): Alimento | null {
  const validos = items.filter((i) => i.gramos > 0 && cat.has(i.alimento))
  const suma = validos.reduce((s, i) => s + i.gramos, 0)
  const peso = pesoHecho && pesoHecho > 0 ? pesoHecho : suma
  if (!nombre.trim() || !validos.length || !(porciones > 0) || !(peso > 0)) return null
  const t = macrosItems(validos, cat)
  const por100 = (x: number) => Math.round((x / peso) * 1000) / 10
  const racionG = Math.round(peso / porciones)
  const prot = por100(t.prot)
  return {
    id: `propio-${Date.now()}`,
    nombre: nombre.trim(),
    kcal: por100(t.kcal), prot, hc: por100(t.hc), grasa: por100(t.grasa), fibra: por100(t.fibra),
    racion: { nombre: porciones === 1 ? 'el plato entero' : `1 porción (de ${porciones})`, gramos: racionG },
    categoria: 'Propios',
    altaProteina: esAltaProteina(prot, racionG),
    amigableDigestion: false,
    puedeHinchar: validos.some((i) => cat.get(i.alimento)!.puedeHinchar),
    propio: true,
  }
}
