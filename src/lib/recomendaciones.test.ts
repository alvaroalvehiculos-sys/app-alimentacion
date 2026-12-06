import { describe, expect, it } from 'vitest'
import { ALIMENTOS, ALIMENTOS_POR_ID, esAltaProteina } from '../data/alimentos'
import { PLATOS, PROTEINA_MINIMA } from '../data/platos'
import { COMIDAS, type Objetivos } from '../types'
import { sumarDias } from './fechas'
import { analizarHinchazon } from './hinchazon'
import {
  PESCADO_FRESCO,
  escalarPlato, filtrarPlatos, GUSTOS_POR_DEFECTO, hinchazonReciente, macrosItems, metaCena, metaComida, opcionesDelDia, platoPuedeHinchar,
} from './recomendaciones'

const cat = ALIMENTOS_POR_ID
const obj: Objetivos = { kcal: 2345, prot: 160, hc: 282, grasa: 64, fibra: 28, agua: 2800 }

describe('datos semilla', () => {
  it('unos 150 alimentos, con ids únicos y macros coherentes', () => {
    expect(ALIMENTOS.length).toBeGreaterThanOrEqual(150)
    expect(new Set(ALIMENTOS.map((a) => a.id)).size).toBe(ALIMENTOS.length)
    for (const a of ALIMENTOS) {
      const kcalMacros = a.prot * 4 + a.hc * 4 + a.grasa * 9 + a.fibra * 2
      // alcohol y polialcoholes no siguen la regla 4-4-9
      if (!['cerveza', 'vino-tinto', 'chicle'].includes(a.id))
        expect(Math.abs(kcalMacros - a.kcal), a.id).toBeLessThanOrEqual(Math.max(25, a.kcal * 0.2))
      expect(a.altaProteina, a.id).toBe(esAltaProteina(a.prot, a.racion.gramos))
      expect(a.amigableDigestion && a.puedeHinchar, a.id).toBe(false)
    }
  })
  it('al menos 15 platos por comida, con alimentos existentes y proteína mínima', () => {
    for (const c of COMIDAS) expect(PLATOS.filter((p) => p.comida === c).length, c).toBeGreaterThanOrEqual(15)
    expect(new Set(PLATOS.map((p) => p.id)).size).toBe(PLATOS.length)
    for (const p of PLATOS) {
      for (const i of p.items) expect(cat.has(i.alimento), `${p.id}: ${i.alimento}`).toBe(true)
      expect(macrosItems(p.items, cat).prot, p.id).toBeGreaterThanOrEqual(PROTEINA_MINIMA[p.comida])
    }
  })
  it('la mayoría de platos son amigables con la digestión', () => {
    const suaves = PLATOS.filter((p) => !platoPuedeHinchar(p, cat))
    expect(suaves.length / PLATOS.length).toBeGreaterThan(0.75)
  })
})

describe('recomendación del día', () => {
  it('misma fecha, mismas sugerencias; 3 opciones distintas', () => {
    for (const c of COMIDAS) {
      const a = opcionesDelDia(c, '2026-12-05', cat)
      const b = opcionesDelDia(c, '2026-12-05', cat)
      expect(a.map((p) => p.id)).toEqual(b.map((p) => p.id))
      expect(new Set(a.map((p) => p.id)).size).toBe(3)
      expect(a.every((p) => p.comida === c)).toBe(true)
    }
  })
  it('no repite plato principal en 3 días seguidos (2 años, con y sin modo antihinchazón)', () => {
    for (const evitar of [false, true])
      for (const c of COMIDAS) {
        let f = '2026-01-01'
        const serie: string[] = []
        for (let i = 0; i < 730; i++) {
          serie.push(opcionesDelDia(c, f, cat, evitar)[0].id)
          f = sumarDias(f, 1)
        }
        for (let i = 2; i < serie.length; i++) {
          expect(serie[i], `${c} ${i}`).not.toBe(serie[i - 1])
          expect(serie[i], `${c} ${i}`).not.toBe(serie[i - 2])
        }
        expect(new Set(serie).size).toBeGreaterThanOrEqual(10)
      }
  })
  it('con hinchazón alta reciente evita los platos que pueden hinchar', () => {
    let f = '2026-03-01'
    for (let i = 0; i < 60; i++) {
      for (const c of COMIDAS)
        for (const p of opcionesDelDia(c, f, cat, true)) expect(platoPuedeHinchar(p, cat), p.id).toBe(false)
      f = sumarDias(f, 1)
    }
  })
  it('hinchazón reciente = ≥4 en los últimos 3 días', () => {
    const dias = [{ fecha: '2026-05-10', hinchazon: 4 }, { fecha: '2026-05-05', hinchazon: 5 }, { fecha: '2026-05-11', hinchazon: 2 }]
    expect(hinchazonReciente(dias, '2026-05-12')).toBe(true)
    expect(hinchazonReciente(dias, '2026-05-13')).toBe(false)
    expect(hinchazonReciente(dias, '2026-05-09')).toBe(false)
  })
})

describe('gustos', () => {
  it('por defecto: sin coliflor y solo platos de 15 min o menos, con variedad suficiente', () => {
    const lista = filtrarPlatos(PLATOS, GUSTOS_POR_DEFECTO)
    expect(lista.some((p) => p.items.some((i) => i.alimento === 'coliflor'))).toBe(false)
    expect(lista.every((p) => (p.minutos ?? 99) <= 15)).toBe(true)
    for (const c of COMIDAS) {
      const suaves = lista.filter((p) => p.comida === c && !platoPuedeHinchar(p, cat))
      expect(suaves.length, c).toBeGreaterThanOrEqual(6)
    }
    expect(lista.some((p) => p.items.some((i) => PESCADO_FRESCO.includes(i.alimento)))).toBe(false)
    expect(lista.filter((p) => p.items.some((i) => ['pollo-crudo', 'pollo-asado', 'carne-picada'].includes(i.alimento))).length).toBeGreaterThanOrEqual(12)
    // la carne va siempre en crudo
    expect(PLATOS.some((p) => p.items.some((i) => ['pechuga-pollo', 'pechuga-pavo', 'ternera-magra', 'lomo-cerdo', 'salmon'].includes(i.alimento)))).toBe(false)
    // tus básicos aparecen: batata, merluza rebozada y trigueros
    for (const id of ['boniato', 'merluza-rebozada', 'esparragos'])
      expect(lista.some((p) => p.items.some((i) => i.alimento === id)), id).toBe(true)
  })
  it('«no me gusta» quita cualquier plato que lleve ese alimento', () => {
    const lista = filtrarPlatos(PLATOS, { noMeGusta: ['atun-natural', 'salmon'], cocinarPoco: false, pocoPescado: false })
    expect(lista.some((p) => p.items.some((i) => ['atun-natural', 'salmon'].includes(i.alimento)))).toBe(false)
    expect(lista.length).toBeGreaterThan(40)
  })
  it('sigue sin repetir plato en 3 días con los gustos aplicados', () => {
    const lista = filtrarPlatos(PLATOS, GUSTOS_POR_DEFECTO)
    for (const c of COMIDAS) {
      let f = '2026-12-01'
      const serie: string[] = []
      for (let i = 0; i < 200; i++) {
        serie.push(opcionesDelDia(c, f, cat, false, lista)[0].id)
        f = sumarDias(f, 1)
      }
      for (let i = 2; i < serie.length; i++) expect(new Set([serie[i], serie[i - 1], serie[i - 2]]).size, `${c} ${i}`).toBe(3)
    }
  })
})

describe('escalado de raciones', () => {
  it('la suma de los platos recomendados se acerca a los objetivos', () => {
    let f = '2026-06-01'
    for (let i = 0; i < 45; i++) {
      let kcal = 0
      let prot = 0
      for (const c of COMIDAS) {
        const e = escalarPlato(opcionesDelDia(c, f, cat)[0], metaComida(c, obj), cat)
        kcal += e.macros.kcal
        prot += e.macros.prot
        expect(e.macros.prot, e.plato.id).toBeGreaterThanOrEqual(PROTEINA_MINIMA[c] * 0.9)
      }
      expect(Math.abs(prot - obj.prot) / obj.prot, `prot ${f}`).toBeLessThan(0.15)
      expect(Math.abs(kcal - obj.kcal) / obj.kcal, `kcal ${f}`).toBeLessThan(0.2)
      f = sumarDias(f, 1)
    }
  })
  it('los alimentos por unidades salen en unidades enteras', () => {
    const tortilla = PLATOS.find((p) => p.id === 'n-tortilla-jamon')!
    const e = escalarPlato(tortilla, { kcal: 700, prot: 55 }, cat)
    const huevos = e.items.find((i) => i.alimento === 'huevo')!
    expect(huevos.gramos % 60).toBe(0)
    expect(e.factor).toBeGreaterThan(1)
  })
})

describe('reajuste de la cena', () => {
  const base = metaComida('cena', obj)
  const m = (kcal: number, prot: number) => ({ kcal, prot, hc: 0, grasa: 0, fibra: 0 })
  it('si vas bien de proteína, la cena no cambia', () => {
    const r = metaCena({ objetivos: obj, consumido: m(1600, 112), hora: 18, comidaApuntada: true, snackApuntado: true })
    expect(r.reajustada).toBe(false)
    expect(r.prot).toBeCloseTo(base.prot)
  })
  it('si a media tarde vas corto, la cena sube su proteína', () => {
    const r = metaCena({ objetivos: obj, consumido: m(1200, 60), hora: 17, comidaApuntada: true, snackApuntado: false })
    expect(r.reajustada).toBe(true)
    expect(r.prot).toBeGreaterThan(base.prot + 5)
    expect(r.prot).toBeLessThanOrEqual(base.prot * 1.6)
    expect(r.extraProt).toBeGreaterThan(5)
  })
  it('por la mañana no se reajusta', () => {
    const r = metaCena({ objetivos: obj, consumido: m(300, 10), hora: 10, comidaApuntada: false, snackApuntado: false })
    expect(r.reajustada).toBe(false)
  })
})

describe('hinchazón contra alimentos', () => {
  it('destaca lo que aparece más en los días malos (ese día o el anterior)', () => {
    const dias = [
      { fecha: '2026-04-01', hinchazon: 1 }, { fecha: '2026-04-02', hinchazon: 5 },
      { fecha: '2026-04-03', hinchazon: 2 }, { fecha: '2026-04-05', hinchazon: 4 },
      { fecha: '2026-04-06' },
    ]
    const r = (fecha: string, alimentoId: string) => ({ fecha, alimentoId, nombre: alimentoId })
    const regs = [
      r('2026-04-01', 'arroz'), r('2026-04-01', 'lentejas'), r('2026-04-02', 'arroz'),
      r('2026-04-03', 'arroz'), r('2026-04-04', 'lentejas'), r('2026-04-05', 'pollo'),
    ]
    const a = analizarHinchazon(dias, regs)
    expect(a.diasAltos).toBe(2)
    expect(a.diasOtros).toBe(2)
    expect(a.alimentos[0].alimentoId).toBe('lentejas')
    expect(a.alimentos[0].enAltos).toBe(2)
    expect(a.alimentos.find((x) => x.alimentoId === 'arroz')).toBeUndefined()
  })
})
