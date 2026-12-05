import { describe, expect, it } from 'vitest'
import { ALIMENTOS_POR_ID as cat } from '../data/alimentos'
import { CAMBIOS_SEMANA, FUERA_DEL_PLAN, MENU_PLAN } from '../data/plan'
import { COMIDAS } from '../types'
import { sumar } from './calculo'
import { sumarDias } from './fechas'
import { diaDePlan, platoFijo, platosCompatibles } from './plan'
import { filtrarPlatos, GUSTOS_POR_DEFECTO } from './recomendaciones'
import { PLATOS } from '../data/platos'

describe('plan de diciembre', () => {
  it('todos los alimentos del menú y de los cambios existen', () => {
    for (const dia of Object.values(MENU_PLAN))
      for (const c of COMIDAS) for (const i of dia[c].items) expect(cat.has(i.alimento), i.alimento).toBe(true)
    for (const s of Object.values(CAMBIOS_SEMANA))
      for (const [de, a] of Object.entries(s.alimentos)) expect(cat.has(de) && cat.has(a), `${de}→${a}`).toBe(true)
  })
  it('fechas: antes, menú, domingos, festivos y después', () => {
    expect(diaDePlan('2026-11-20')).toBeNull()
    expect(diaDePlan('2026-12-05')).toEqual({ tipo: 'pendiente', faltan: 2 })
    expect(diaDePlan('2026-12-07')).toMatchObject({ tipo: 'menu', semana: 1, ayuno: 14 })
    expect(diaDePlan('2026-12-08')).toMatchObject({ tipo: 'menu', semana: 1, ayuno: 12 })
    expect(diaDePlan('2026-12-13')).toMatchObject({ tipo: 'libre', motivo: 'Domingo libre' })
    expect(diaDePlan('2026-12-24')).toMatchObject({ tipo: 'libre', semana: 3, motivo: 'Nochebuena' })
    expect(diaDePlan('2027-01-01')).toMatchObject({ tipo: 'libre', semana: 4 })
    expect(diaDePlan('2027-01-02')).toMatchObject({ tipo: 'menu', semana: 4 })
    expect(diaDePlan('2027-01-03')).toBeNull()
  })
  it('cada día de menú suma 145–195 g de proteína, sin pan ni alimentos que hinchan, en las 4 semanas', () => {
    let f = '2026-12-07'
    while (f <= '2027-01-02') {
      const d = diaDePlan(f)!
      if (d.tipo === 'menu') {
        const fijos = COMIDAS.map((c) => platoFijo(d.platos[c], cat))
        const total = sumar(fijos.map((x) => x.macros))
        expect(total.prot, f).toBeGreaterThanOrEqual(145)
        expect(total.prot, f).toBeLessThanOrEqual(195)
        for (const x of fijos) {
          expect(x.puedeHinchar, x.plato.nombre).toBe(false)
          expect(x.plato.items.some((i) => FUERA_DEL_PLAN.has(i.alimento)), x.plato.nombre).toBe(false)
        }
      }
      f = sumarDias(f, 1)
    }
  })
  it('los cambios de semana sustituyen alimento y nombre', () => {
    const s2 = diaDePlan('2026-12-14')
    if (s2?.tipo !== 'menu') throw new Error('debería ser menú')
    expect(s2.platos.comida.nombre).toContain('Pavo')
    expect(s2.platos.comida.items[0].alimento).toBe('pavo-crudo')
    // el pescado rebozado del lunes no cambia; la merluza del arroz del sábado sí pasa a bacalao
    expect(s2.platos.cena.items[0].alimento).toBe('merluza-rebozada')
    const sabado = diaDePlan('2026-12-19')
    if (sabado?.tipo !== 'menu') throw new Error('debería ser menú')
    expect(sabado.platos.comida.items.map((i) => i.alimento)).toContain('bacalao')
    const s3 = diaDePlan('2026-12-22')
    if (s3?.tipo !== 'menu') throw new Error('debería ser menú')
    expect(s3.platos.comida.items[0].alimento).toBe('solomillo-cerdo')
  })
  it('quedan alternativas compatibles suficientes en cada comida', () => {
    const ok = platosCompatibles(cat, filtrarPlatos(PLATOS, GUSTOS_POR_DEFECTO))
    for (const c of COMIDAS) expect(ok.filter((p) => p.comida === c).length, c).toBeGreaterThanOrEqual(6)
    expect(ok.some((p) => p.items.some((i) => i.alimento.startsWith('pan-')))).toBe(false)
  })
})
