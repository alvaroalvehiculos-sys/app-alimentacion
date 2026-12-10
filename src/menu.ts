import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { PLATOS } from './data/platos'
import { db } from './db'
import { useExtras } from './extras'
import { useCatalogo, useGustos, useMiPlan, useModoObjetivos, usePlanActivo } from './hooks'
import { diaDePlan, objetivosDeFecha, opcionesDeComida, platoMio, platosCompatibles } from './lib/plan'
import { escalarPlato, filtrarPlatos, hinchazonReciente, metaComida } from './lib/recomendaciones'
import { evitaHinchazon } from './lib/metas'
import { sumarDias } from './lib/fechas'
import { COMIDAS, NOMBRE_COMIDA, type ItemPlato, type Perfil } from './types'

export interface MenuDia {
  fecha: string
  /** Motivo si es día libre del plan */
  libre: string | null
  delPlan: boolean
  /** `extra`: producto que has añadido tú desde la lista de la compra */
  comidas: { nombre: string; items: ItemPlato[]; extra?: boolean }[]
}

/** Para cada fecha, el plato que saldría en «Hoy» en cada comida (o el que ya se haya elegido deslizando) */
export function useMenuDias(perfil: Perfil, fechas: string[]): MenuDia[] {
  const { mapa } = useCatalogo()
  const gustos = useGustos()
  const planActivo = usePlanActivo()
  const modo = useModoObjetivos()
  const miPlan = useMiPlan()
  const desde = fechas[0]
  const hasta = fechas.at(-1)!
  const dias = useLiveQuery(() => db.dias.where('fecha').between(sumarDias(desde, -2), hasta, true, true).toArray(), [desde, hasta]) ?? []
  const extras = useExtras()
  const platos = useMemo(() => filtrarPlatos(PLATOS, gustos), [gustos])
  const compatibles = useMemo(() => platosCompatibles(mapa, platos), [mapa, platos])
  return useMemo(() => fechas.map((fecha) => {
    const plan = planActivo ? diaDePlan(fecha) : null
    const tuyos = extras.filter((e) => e.fecha === fecha && e.alimento && e.comida).map((e) => ({
      nombre: `${NOMBRE_COMIDA[e.comida!]}: + ${mapa.get(e.alimento!)?.nombre ?? e.alimento} (añadido por ti)`,
      items: [{ alimento: e.alimento!, gramos: e.gramos ?? 0 }],
      extra: true,
    }))
    if (plan?.tipo === 'libre') return { fecha, libre: plan.motivo, delPlan: false, comidas: tuyos }
    const m = plan?.tipo === 'menu' ? plan : null
    const dia = dias.find((d) => d.fecha === fecha)
    // Igual que en «Hoy»: con «menos hinchazón» o tras días de hinchazón alta se apartan los platos que pueden hinchar
    const evitar = evitaHinchazon(perfil.metas) || hinchazonReciente(dias, fecha)
    const obj = objetivosDeFecha(perfil, fecha, dia?.entreno, mapa, planActivo, modo)
    const comidas = COMIDAS.flatMap((c) => {
      const ops = opcionesDeComida(c, fecha, mapa, { menu: m, evitar, platos, compatibles, mio: platoMio(miPlan, fecha, c) })
      if (!ops.length) return []
      const i = (dia?.opcion?.[c] ?? 0) % ops.length
      const items = m && i === 0 ? ops[i].items : escalarPlato(ops[i], metaComida(c, obj), mapa).items
      return [{ nombre: `${NOMBRE_COMIDA[c]}: ${ops[i].nombre}`, items }]
    })
    return { fecha, libre: null, delPlan: !!m, comidas: [...comidas, ...tuyos] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [desde, hasta, dias, planActivo, modo, perfil, mapa, platos, compatibles, extras, miPlan])
}
