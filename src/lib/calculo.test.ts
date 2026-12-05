import { describe, expect, it } from 'vitest'
import {
  cumplimientoDia, estadoNutriente, gastoDiario, macrosDe, objetivosCalculados, objetivosDelDia,
  sugerirProteina, sumar, textoAyuda, tmb, totalRegistros,
} from './calculo'
import { ALIMENTOS_POR_ID } from '../data/alimentos'
import type { Perfil } from '../types'

const perfil: Perfil = { peso: 80, altura: 180, edad: 30, sexo: 'hombre', actividad: 'moderado', diasEntreno: 3, protPorKg: 2 }

describe('objetivos', () => {
  it('Mifflin-St Jeor', () => {
    expect(tmb(perfil)).toBe(1780) // 800 + 1125 − 150 + 5
    expect(tmb({ ...perfil, sexo: 'mujer' })).toBe(1614)
  })
  it('gasto = basal × actividad', () => {
    expect(gastoDiario(perfil)).toBeCloseTo(1780 * 1.55)
    expect(gastoDiario({ ...perfil, actividad: 'sedentario' })).toBeCloseTo(1780 * 1.2)
  })
  it('déficit del 15 %, proteína 2 g/kg, grasa 0,8 g/kg, hidratos = resto', () => {
    const o = objetivosCalculados(perfil)
    expect(o.kcal).toBe(Math.round(2759 * 0.85))
    expect(o.prot).toBe(160)
    expect(o.grasa).toBe(64)
    expect(o.hc).toBe(Math.round((o.kcal - 160 * 4 - 64 * 9) / 4))
    expect(o.fibra).toBeGreaterThanOrEqual(25)
    expect(o.fibra).toBeLessThanOrEqual(30)
    expect(o.agua).toBe(2800)
  })
  it('la proteína se limita a 1,6–2,2 g/kg', () => {
    expect(objetivosCalculados({ ...perfil, protPorKg: 3 }).prot).toBe(176)
    expect(objetivosCalculados({ ...perfil, protPorKg: 1 }).prot).toBe(128)
  })
  it('día de entreno: +150 kcal en hidratos', () => {
    const normal = objetivosDelDia(perfil)
    const entreno = objetivosDelDia(perfil, true)
    expect(entreno.kcal - normal.kcal).toBe(150)
    expect(entreno.hc - normal.hc).toBe(38)
    expect(entreno.prot).toBe(normal.prot)
  })
  it('los ajustes manuales mandan y los hidratos se recalculan', () => {
    const o = objetivosDelDia({ ...perfil, manual: { kcal: 2000, prot: 170 } })
    expect(o.kcal).toBe(2000)
    expect(o.prot).toBe(170)
    expect(o.hc).toBe(Math.round((2000 - 170 * 4 - 64 * 9) / 4))
    expect(objetivosDelDia({ ...perfil, manual: { hc: 200 } }).hc).toBe(200)
  })
})

describe('macros', () => {
  const pollo = ALIMENTOS_POR_ID.get('pechuga-pollo')!
  it('macros por gramos', () => {
    const m = macrosDe(pollo, 150)
    expect(m.kcal).toBeCloseTo(247.5)
    expect(m.prot).toBeCloseTo(46.5)
  })
  it('sumas diarias', () => {
    const t = totalRegistros([
      { gramos: 150, por100: pollo },
      { gramos: 200, por100: ALIMENTOS_POR_ID.get('arroz-blanco')! },
    ])
    expect(t.kcal).toBeCloseTo(247.5 + 260)
    expect(t.prot).toBeCloseTo(46.5 + 5.4)
    expect(sumar([]).kcal).toBe(0)
  })
})

describe('estados y ayuda', () => {
  it('verde / ámbar / rojo', () => {
    expect(estadoNutriente('kcal', 2000, 2000)).toBe('verde')
    expect(estadoNutriente('kcal', 1000, 2000)).toBe('ambar')
    expect(estadoNutriente('kcal', 2300, 2000)).toBe('rojo')
    expect(estadoNutriente('prot', 150, 160)).toBe('verde')
    expect(estadoNutriente('prot', 100, 160)).toBe('ambar')
    expect(estadoNutriente('agua', 5000, 2800)).toBe('verde')
  })
  it('cumplimiento del día', () => {
    const o = objetivosCalculados(perfil)
    const m = (kcal: number, prot: number) => ({ kcal, prot, hc: 0, grasa: 0, fibra: 0 })
    expect(cumplimientoDia(m(0, 0), o)).toBe('vacio')
    expect(cumplimientoDia(m(o.kcal, o.prot), o)).toBe('verde')
    expect(cumplimientoDia(m(o.kcal, 80), o)).toBe('ambar')
    expect(cumplimientoDia(m(o.kcal * 1.4, 60), o)).toBe('rojo')
  })
  it('sugiere cómo rematar la proteína', () => {
    const s = sugerirProteina(42, ALIMENTOS_POR_ID)!
    expect(s.cubre).toBe(true)
    expect(s.prot).toBeGreaterThanOrEqual(41)
    expect(s.prot).toBeLessThan(50)
    expect(sugerirProteina(0, ALIMENTOS_POR_ID)).toBeNull()
    expect(sugerirProteina(120, ALIMENTOS_POR_ID)!.cubre).toBe(false)
  })
  it('texto de ayuda', () => {
    const o = objetivosCalculados(perfil)
    const t = textoAyuda({ kcal: 1500, prot: o.prot - 42, hc: 0, grasa: 0, fibra: 0 }, o, ALIMENTOS_POR_ID)
    expect(t).toContain('Te faltan 42 g de proteína')
    expect(t).toContain('y lo cumples')
    expect(textoAyuda({ kcal: o.kcal * 1.3, prot: o.prot, hc: 0, grasa: 0, fibra: 0 }, o, ALIMENTOS_POR_ID)).toContain('Te has pasado')
  })
})
