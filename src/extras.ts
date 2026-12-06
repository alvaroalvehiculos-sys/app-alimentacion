import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { sumarDias, hoyISO } from './lib/fechas'
import type { Comida } from './types'

/**
 * Producto que añades tú a la lista de la compra.
 * Con `alimento` + `fecha` + `comida` queda planificado en esa comida de ese día;
 * con solo `texto` es un apunte libre de la lista (papel de cocina, especias…).
 */
export interface Extra {
  id: string
  alimento?: string
  gramos?: number
  fecha?: string
  comida?: Comida
  texto?: string
  /** Fecha en que se apuntó (para los apuntes libres) */
  creado: string
}

const VACIO: Extra[] = []

export function useExtras(): Extra[] {
  return (useLiveQuery(() => db.ajustes.get('extras'), [])?.valor as Extra[] | undefined) ?? VACIO
}

async function cambiar(f: (lista: Extra[]) => Extra[]): Promise<void> {
  await db.transaction('rw', db.ajustes, async () => {
    const actual = ((await db.ajustes.get('extras'))?.valor as Extra[] | undefined) ?? []
    // De paso se tira lo que ya pasó hace más de dos semanas
    const limite = sumarDias(hoyISO(), -14)
    await db.ajustes.put({ clave: 'extras', valor: f(actual).filter((e) => (e.fecha ?? e.creado) >= limite) })
  })
}

let n = 0
const nuevoId = () => `x${Date.now().toString(36)}${n++}`

export const anadirExtras = (nuevos: Omit<Extra, 'id' | 'creado'>[]) =>
  cambiar((l) => [...l, ...nuevos.map((e) => ({ ...e, id: nuevoId(), creado: hoyISO() }))])
export const quitarExtras = (ids: string[]) => cambiar((l) => l.filter((e) => !ids.includes(e.id)))
