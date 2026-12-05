import { sumarDias } from './fechas'
import { UMBRAL_HINCHAZON } from './recomendaciones'

export interface FilaHinchazon {
  alimentoId: string
  nombre: string
  /** Días de hinchazón alta en los que aparece (ese día o el anterior) */
  enAltos: number
  /** Resto de días puntuados en los que aparece */
  enOtros: number
  pctAltos: number
  pctOtros: number
}

export interface AnalisisHinchazon {
  diasAltos: number
  diasOtros: number
  alimentos: FilaHinchazon[]
}

/**
 * Cruza la hinchazón de cada día con lo comido ese día y el anterior.
 * Devuelve los alimentos que aparecen más en los días de hinchazón alta (≥4) que en el resto.
 * Es una pista orientativa (correlación, no causa).
 */
export function analizarHinchazon(
  dias: { fecha: string; hinchazon?: number }[],
  registros: { fecha: string; alimentoId: string; nombre: string }[],
  max = 8,
): AnalisisHinchazon {
  const porFecha = new Map<string, Map<string, string>>()
  for (const r of registros) {
    if (!porFecha.has(r.fecha)) porFecha.set(r.fecha, new Map())
    porFecha.get(r.fecha)!.set(r.alimentoId, r.nombre)
  }
  const cuenta = new Map<string, { nombre: string; altos: number; otros: number }>()
  let diasAltos = 0
  let diasOtros = 0
  for (const d of dias) {
    if (d.hinchazon == null) continue
    const alto = d.hinchazon >= UMBRAL_HINCHAZON
    if (alto) diasAltos++
    else diasOtros++
    const ventana = new Map([...(porFecha.get(sumarDias(d.fecha, -1)) ?? []), ...(porFecha.get(d.fecha) ?? [])])
    for (const [id, nombre] of ventana) {
      const c = cuenta.get(id) ?? { nombre, altos: 0, otros: 0 }
      if (alto) c.altos++
      else c.otros++
      cuenta.set(id, c)
    }
  }
  const alimentos = [...cuenta.entries()]
    .map(([alimentoId, c]) => ({
      alimentoId,
      nombre: c.nombre,
      enAltos: c.altos,
      enOtros: c.otros,
      pctAltos: diasAltos ? c.altos / diasAltos : 0,
      pctOtros: diasOtros ? c.otros / diasOtros : 0,
    }))
    // con varios días malos, una sola aparición es ruido
    .filter((f) => f.enAltos >= Math.min(2, diasAltos) && f.pctAltos > f.pctOtros)
    .sort((a, b) => b.pctAltos - b.pctOtros - (a.pctAltos - a.pctOtros) || b.enAltos - a.enAltos)
    .slice(0, max)
  return { diasAltos, diasOtros, alimentos }
}
