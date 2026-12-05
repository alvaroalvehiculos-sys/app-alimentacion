import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { ALIMENTOS_POR_ID } from './data/alimentos'
import { actualizarDia, apuntar, apuntarVarios, borrarTodo, db, exportarDatos, guardarPerfil, importarDatos, leerPerfil } from './db'
import { totalRegistros } from './lib/calculo'

describe('copia de seguridad', () => {
  it('exporta, borra e importa sin perder nada', async () => {
    await guardarPerfil({ peso: 80, altura: 180, edad: 30, sexo: 'hombre', actividad: 'moderado', diasEntreno: 3, protPorKg: 2 })
    await apuntar('2026-12-05', 'comida', ALIMENTOS_POR_ID.get('pechuga-pollo')!, 150)
    await apuntarVarios('2026-12-05', 'cena', [{ alimento: 'merluza', gramos: 200 }, { alimento: 'patata', gramos: 150 }], ALIMENTOS_POR_ID)
    await actualizarDia('2026-12-05', { aguaMl: 750 })
    await actualizarDia('2026-12-05', { hinchazon: 4 })
    const copia = await exportarDatos()
    await borrarTodo()
    expect(await leerPerfil()).toBeNull()
    expect(await db.registros.count()).toBe(0)
    await importarDatos(copia)
    expect((await leerPerfil())?.peso).toBe(80)
    const regs = await db.registros.where('fecha').equals('2026-12-05').toArray()
    expect(regs).toHaveLength(3)
    expect(totalRegistros(regs).prot).toBeCloseTo(46.5 + 37 + 2.85)
    expect(await db.dias.get('2026-12-05')).toMatchObject({ aguaMl: 750, hinchazon: 4 })
    await expect(importarDatos('{"otra":"cosa"}')).rejects.toThrow()
  })
})
