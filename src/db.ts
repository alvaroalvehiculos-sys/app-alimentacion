import Dexie, { type Table } from 'dexie'
import type { Alimento, Comida, Dia, Habitual, ItemPlato, Perfil, Peso, Registro } from './types'
import { soloMacros } from './lib/calculo'

interface Ajuste {
  clave: string
  valor: unknown
}

class BaseDatos extends Dexie {
  ajustes!: Table<Ajuste, string>
  registros!: Table<Registro, number>
  dias!: Table<Dia, string>
  propios!: Table<Alimento, string>
  favoritos!: Table<{ alimentoId: string }, string>
  habituales!: Table<Habitual, number>
  pesos!: Table<Peso, string>

  constructor() {
    super('proteina-barriga-plana')
    this.version(1).stores({
      ajustes: 'clave',
      registros: '++id, fecha, ts',
      dias: 'fecha',
      propios: 'id',
      favoritos: 'alimentoId',
      habituales: '++id',
      pesos: 'fecha',
    })
  }
}

export const db = new BaseDatos()

export async function leerPerfil(): Promise<Perfil | null> {
  return ((await db.ajustes.get('perfil'))?.valor as Perfil | undefined) ?? null
}

export async function guardarPerfil(perfil: Perfil): Promise<void> {
  await db.ajustes.put({ clave: 'perfil', valor: perfil })
}

export async function apuntar(fecha: string, comida: Comida, alimento: Alimento, gramos: number): Promise<void> {
  if (!(gramos > 0)) return
  await db.registros.add({
    fecha, comida, alimentoId: alimento.id, nombre: alimento.nombre, gramos,
    por100: soloMacros(alimento), ts: Date.now(),
  })
}

export async function apuntarVarios(
  fecha: string,
  comida: Comida,
  items: ItemPlato[],
  catalogo: Map<string, Alimento>,
): Promise<void> {
  const ts = Date.now()
  const filas: Registro[] = items.flatMap((i, n) => {
    const a = catalogo.get(i.alimento)
    return a && i.gramos > 0
      ? [{ fecha, comida, alimentoId: a.id, nombre: a.nombre, gramos: i.gramos, por100: soloMacros(a), ts: ts + n }]
      : []
  })
  await db.registros.bulkAdd(filas)
}

/** Copia unos apuntes (p. ej. los de ayer) a otra fecha, con las mismas cantidades */
export async function copiarRegistros(regs: Registro[], fecha: string): Promise<void> {
  const ts = Date.now()
  await db.registros.bulkAdd(regs.map(({ id: _id, ...r }, n) => ({ ...r, fecha, ts: ts + n })))
}

export async function actualizarDia(fecha: string, cambios: Partial<Dia>): Promise<void> {
  await db.transaction('rw', db.dias, async () => {
    const actual = (await db.dias.get(fecha)) ?? { fecha }
    await db.dias.put({ ...actual, ...cambios, fecha })
  })
}

const TABLAS = ['ajustes', 'registros', 'dias', 'propios', 'favoritos', 'habituales', 'pesos'] as const

export async function exportarDatos(): Promise<string> {
  const datos: Record<string, unknown[]> = {}
  for (const t of TABLAS) datos[t] = await db.table(t).toArray()
  return JSON.stringify({ app: 'proteina-barriga-plana', version: 1, exportado: new Date().toISOString(), datos }, null, 2)
}

export async function importarDatos(json: string): Promise<void> {
  const copia = JSON.parse(json)
  if (copia?.app !== 'proteina-barriga-plana' || typeof copia.datos !== 'object')
    throw new Error('El archivo no es una copia de seguridad de esta app.')
  await db.transaction('rw', TABLAS.map((t) => db.table(t)), async () => {
    for (const t of TABLAS) {
      await db.table(t).clear()
      const filas = copia.datos[t]
      if (Array.isArray(filas) && filas.length) await db.table(t).bulkPut(filas)
    }
  })
}

export async function borrarTodo(): Promise<void> {
  await db.transaction('rw', TABLAS.map((t) => db.table(t)), async () => {
    for (const t of TABLAS) await db.table(t).clear()
  })
}
