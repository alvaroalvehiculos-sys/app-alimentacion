import { describe, expect, it } from 'vitest'
import { ALIMENTOS_POR_ID as cat } from '../data/alimentos'
import type { Macros, Perfil } from '../types'
import { objetivosDelDia } from './calculo'
import { cantidadCompra, detalleCompra, diasDeCompra, FORMATOS, listaCompra, textoCompra } from './compra'
import { diaDePlan, objetivosDeFecha } from './plan'
import { resumenSemana } from './resumen'
import { ultimosDias } from './fechas'

const perfil: Perfil = { peso: 82, altura: 180, edad: 35, sexo: 'hombre', actividad: 'moderado', diasEntreno: 3, protPorKg: 2 }
const m = (kcal: number, prot: number): Macros => ({ kcal, prot, hc: 0, grasa: 0, fibra: 0 })

describe('lista de la compra', () => {
  it('días: lo que queda de semana y la semana siguiente de lunes a domingo', () => {
    expect(diasDeCompra('2026-12-05', 'esta')).toEqual(['2026-12-05', '2026-12-06'])
    expect(diasDeCompra('2026-12-06', 'esta')).toEqual(['2026-12-06'])
    const sig = diasDeCompra('2026-12-05', 'siguiente')
    expect(sig).toHaveLength(7)
    expect([sig[0], sig[6]]).toEqual(['2026-12-07', '2026-12-13'])
    expect(diasDeCompra('2026-12-07', 'esta')).toHaveLength(7)
  })
  it('suma ingredientes repetidos, agrupa por sección y cuenta unidades', () => {
    const grupos = listaCompra([
      [{ alimento: 'huevo', gramos: 180 }, { alimento: 'patata', gramos: 200 }],
      [{ alimento: 'huevo', gramos: 120 }, { alimento: 'pollo-crudo', gramos: 200 }, { alimento: 'no-existe', gramos: 50 }],
    ], cat)
    const lineas = grupos.flatMap(([, ls]) => ls)
    const huevo = lineas.find((l) => l.alimento.id === 'huevo')!
    expect(huevo).toMatchObject({ gramos: 300, veces: 2 })
    expect(cantidadCompra(huevo)).toBe('media docena de huevos')
    expect(detalleCompra(huevo)).toBe('necesitas 5')
    expect(cantidadCompra(lineas.find((l) => l.alimento.id === 'patata')!)).toBe('1 malla de patatas de 2 kg')
    expect(lineas).toHaveLength(3)
    expect(grupos[0][0]).toBe('Carnes y huevos')
    expect(textoCompra(grupos, new Set(['huevo']))).not.toContain('Huevo')
  })
  it('lo cocinado indica su equivalente en crudo y los kilos se leen bien', () => {
    const [[, [arroz]]] = listaCompra([[{ alimento: 'arroz-blanco', gramos: 1210 }]], cat)
    expect(cantidadCompra(arroz)).toBe('10 vasitos de arroz (125 g)')
    const [[, [fideos]]] = listaCompra([[{ alimento: 'fideos-arroz', gramos: 1210 }]], cat)
    expect(`${cantidadCompra(fideos)} ${detalleCompra(fideos)}`).toBe('1,25 kg ya cocinado; ≈ 500 g en crudo')
  })
  it('envases de súper: bricks, bandejas, latas y despensa', () => {
    const una = (alimento: string, gramos: number) => listaCompra([[{ alimento, gramos }]], cat)[0][1][0]
    expect(cantidadCompra(una('leche-sin-lactosa', 700))).toBe('1 brick de 1 L')
    expect(detalleCompra(una('leche-sin-lactosa', 700))).toBe('necesitas 700 ml · la sin lactosa que ya hay en casa vale')
    expect(cantidadCompra(una('leche-sin-lactosa', 1500))).toBe('2 bricks de 1 L')
    expect(cantidadCompra(una('pollo-crudo', 900))).toBe('2 bandejas de unos 500 g')
    expect(cantidadCompra(una('atun-natural', 280))).toBe('5 latas')
    expect(cantidadCompra(una('huevo', 780))).toBe('2 docenas de huevos')
    expect(cantidadCompra(una('aceite-oliva', 150))).toBe('una botella')
    expect(cantidadCompra(una('yogur-griego-proteico', 600))).toBe('3 tarrinas de 200 g')
    for (const id of Object.keys(FORMATOS)) expect(cat.has(id), id).toBe(true)
  })
  it('la semana del plan sale completa: 6 días de menú', () => {
    const platos = diasDeCompra('2026-12-05', 'siguiente').flatMap((f) => {
      const p = diaDePlan(f)
      return p?.tipo === 'menu' ? Object.values(p.platos).map((x) => x.items) : []
    })
    expect(platos).toHaveLength(24)
    const lineas = listaCompra(platos, cat).flatMap(([, ls]) => ls)
    expect(lineas.find((l) => l.alimento.id === 'pollo-crudo')!.gramos).toBe(900)
    expect(lineas.some((l) => l.alimento.id === 'coliflor')).toBe(false)
  })
})

describe('objetivos en días del plan', () => {
  it('en día de menú mandan los totales del plan; fuera, los calculados', () => {
    const base = objetivosDelDia(perfil)
    const plan = objetivosDeFecha(perfil, '2026-12-07', false, cat, true, 'plan')
    expect(plan.kcal).toBeLessThan(base.kcal)
    expect(plan.kcal).toBeGreaterThan(1600)
    expect(plan.prot).toBeGreaterThan(140)
    expect(plan.agua).toBe(base.agua)
    expect(objetivosDeFecha(perfil, '2026-12-07', true, cat, true, 'plan').kcal).toBe(plan.kcal + 150)
    for (const [f, activo, modo] of [['2026-12-07', true, 'calculado'], ['2026-12-07', false, 'plan'], ['2026-12-13', true, 'plan'], ['2026-11-01', true, 'plan']] as const)
      expect(objetivosDeFecha(perfil, f, false, cat, activo, modo)).toEqual(base)
  })
})

describe('resumen semanal', () => {
  const fechas = ultimosDias('2026-12-13', 7)
  const objetivo = () => ({ ...m(2000, 160), agua: 2800 })
  it('sin datos lo dice y no inventa medias', () => {
    const r = resumenSemana({ fechas, totales: new Map(), objetivo, dias: new Map(), pesos: [] })
    expect(r).toMatchObject({ diasApuntados: 0, protMedia: 0, cambioPeso: undefined })
    expect(r.frases).toHaveLength(1)
  })
  it('medias, días cumplidos, peso, cintura e hinchazón', () => {
    const totales = new Map(fechas.slice(0, 5).map((f, i) => [f, m(2000, i < 4 ? 160 : 100)]))
    const dias = new Map(fechas.slice(0, 2).map((f) => [f, { fecha: f, hinchazon: 4 }]))
    const pesos = [{ fecha: '2026-12-05', peso: 82, cintura: 92 }, { fecha: '2026-12-12', peso: 81.4, cintura: 91 }]
    const r = resumenSemana({ fechas, totales, objetivo, dias, pesos })
    expect(r).toMatchObject({ diasApuntados: 5, protMedia: 148, kcalMedia: 2000, diasProt: 4, diasHinchados: 2 })
    expect(r.cambioPeso).toBeCloseTo(-0.6)
    expect(r.cambioCintura).toBeCloseTo(-1)
    expect(r.frases.join(' ')).toMatch(/Proteína cumplida 4 de 5/)
    expect(r.frases.join(' ')).toMatch(/−0,6 kg/)
    expect(r.frases.join(' ')).toMatch(/Cintura: −1 cm/)
    expect(r.frases.join(' ')).toMatch(/2 días con hinchazón alta/)
  })
  it('avisa si la proteína se queda corta o sobran calorías', () => {
    const totales = new Map(fechas.map((f) => [f, m(2400, 110)]))
    const t = resumenSemana({ fechas, totales, objetivo, dias: new Map(), pesos: [] }).frases.join(' ')
    expect(t).toMatch(/Proteína corta: 110 g/)
    expect(t).toMatch(/Te pasas unas 400 kcal/)
  })
})

import { calendarioDescongelar, paraDescongelar, textoDescongelar } from './descongelar'

describe('descongelar', () => {
  const lunes = Object.values((diaDePlan('2026-12-08') as { platos: Record<string, { items: { alimento: string; gramos: number }[] }> }).platos).map((p) => p.items)
  it('solo carne y pescado congelados; ni huevos ni lo que va directo a la freidora', () => {
    const l = paraDescongelar(lunes, cat)
    expect(l.map((x) => x.alimento.id).sort()).toEqual(['pavo-crudo', 'ternera-cruda'])
    expect(textoDescongelar(l)).toBe('180 g de ternera magra, 200 g de pechuga de pavo')
    expect(paraDescongelar([[{ alimento: 'merluza-rebozada', gramos: 250 }, { alimento: 'huevo', gramos: 120 }]], cat)).toEqual([])
  })
  it('el calendario pone el aviso la víspera a las 20:00 y se salta los días sin nada', () => {
    const ics = calendarioDescongelar([
      { fecha: '2026-12-08', lineas: paraDescongelar(lunes, cat) },
      { fecha: '2026-12-09', lineas: [] },
    ])
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1)
    expect(ics).toContain('DTSTART:20261207T200000')
    expect(ics).toContain('UID:descongelar-2026-12-08@')
    expect(ics).toContain('SUMMARY:Sacar a descongelar: 180 g de ternera magra\\, 200 g de pechuga de pavo')
    expect(ics).toContain('BEGIN:VALARM')
  })
})

import { recetaDe } from '../data/recetas'
import { PLATOS } from '../data/platos'
import { MENU_PLAN } from '../data/plan'

describe('recetas', () => {
  it('todos los platos (recomendador y plan) tienen receta con pasos, sin ajo ni cebolla', () => {
    const plan = Object.entries(MENU_PLAN).flatMap(([d, menu]) =>
      Object.entries(menu).map(([c, x]) => ({ id: `plan-${d}-${c}-s1`, nombre: x.nombre, comida: c as 'cena', items: x.items })))
    for (const p of [...PLATOS, ...plan]) {
      const r = recetaDe(p, p.items, cat)
      expect(r.pasos.length, p.nombre).toBeGreaterThan(0)
      expect(r.pasos.length, p.nombre).toBeLessThanOrEqual(8)
      if (!p.items.some((i) => i.alimento === 'cebolla')) expect(JSON.stringify(r), p.nombre).not.toMatch(/\bajo\b|cebolla\b/i)
    }
  })
  it('tu cena de batata, carne picada y cottage tiene su receta, también en el plan', () => {
    const jueves = diaDePlan('2026-12-10')
    if (jueves?.tipo !== 'menu') throw new Error('debería ser menú')
    expect(jueves.platos.cena.nombre).toContain('Batata rellena')
    expect(recetaDe(jueves.platos.cena, jueves.platos.cena.items, cat).pasos[0]).toMatch(/microondas/)
    // nada de «mezcla con el líquido»: el bol de queso batido dice qué, cuánto y que la avena va sin cocer
    const bol = PLATOS.find((p) => p.id === 'd-queso-batido')!
    const pasos = recetaDe(bol, bol.items, cat).pasos.join(' ')
    expect(pasos).toMatch(/Echa 300 g de queso fresco batido 0 % en un bol/)
    expect(pasos).toMatch(/40 g de harina de avena \(4 cucharadas soperas\)/)
    expect(pasos).toMatch(/reposar 10 min/)
    for (const p of PLATOS) expect(recetaDe(p, p.items, cat).pasos.join(' '), p.nombre).not.toMatch(/el líquido|undefined|NaN/)
    const curry = diaDePlan('2026-12-23')
    if (curry?.tipo !== 'menu') throw new Error('debería ser menú')
    expect(recetaDe(curry.platos.comida, curry.platos.comida.items, cat).pasos.join(' ')).toMatch(/curry/)
  })
})

import { estadoPeso, gramosEnCrudo } from './peso'

describe('crudo o hecho', () => {
  it('todo lo que se cocina en los platos y en el plan dice cómo se pesa', () => {
    expect(estadoPeso('pechuga-pollo')).toBe('hecho')
    expect(estadoPeso('pollo-crudo')).toBe('crudo')
    expect(estadoPeso('arroz-blanco')).toBe('hecho')
    expect(estadoPeso('arroz-basmati-crudo')).toBe('crudo')
    expect(estadoPeso('boniato')).toBe('hecho')
    expect(estadoPeso('platano')).toBeNull()
    expect(gramosEnCrudo('pechuga-pollo', 170)).toBe(220)
    expect(gramosEnCrudo('arroz-blanco', 220)).toBe(80)
    expect(gramosEnCrudo('pollo-crudo', 200)).toBeNull()
    const ids = new Set([...PLATOS.flatMap((p) => p.items), ...Object.values(MENU_PLAN).flatMap((d) => Object.values(d).flatMap((x) => x.items))].map((i) => i.alimento))
    const sinMarcar = [...ids].filter((id) => ['Carnes y huevos', 'Pescados y mariscos', 'Cereales y tubérculos', 'Legumbres'].includes(cat.get(id)!.categoria) && !estadoPeso(id))
    // Lo que queda sin marcar se come tal cual: huevos, embutido, latas, ahumado, pan, tortitas…
    expect(sinMarcar.sort()).toEqual([
      'atun-natural', 'clara', 'huevo', 'jamon-cocido', 'jamon-serrano', 'lomo-embuchado', 'pan-masa-madre', 'pavo-lonchas',
      'salmon-ahumado', 'sardinas-lata', 'tortillas-maiz', 'tortitas-arroz', 'tortitas-maiz',
    ])
  })
})

import { platoCasero } from './casero'

describe('plato casero', () => {
  const empanada = [
    { alimento: 'masa-empanada', gramos: 500 }, { alimento: 'atun-natural', gramos: 240 },
    { alimento: 'tomate-frito', gramos: 200 }, { alimento: 'huevo', gramos: 120 }, { alimento: 'pimiento-rojo', gramos: 100 },
  ]
  it('una empanada en 8 porciones: cada porción es la octava parte del total', () => {
    const a = platoCasero('Empanada de atún casera', empanada, 8, cat)!
    expect(a.racion).toEqual({ nombre: '1 porción (de 8)', gramos: 145 })
    expect(a).toMatchObject({ categoria: 'Propios', propio: true, puedeHinchar: true })
    const porcion = (a.kcal * a.racion.gramos) / 100
    expect(porcion).toBeGreaterThan(280)
    expect(porcion).toBeLessThan(310)
    expect((a.prot * a.racion.gramos) / 100).toBeGreaterThan(13)
  })
  it('con el peso ya hecho las porciones pesan menos pero aportan lo mismo', () => {
    const crudo = platoCasero('E', empanada, 8, cat)!
    const hecho = platoCasero('E', empanada, 8, cat, 1000)!
    expect(hecho.racion.gramos).toBe(125)
    expect((hecho.kcal * 125) / 100).toBeCloseTo((crudo.kcal * 145) / 100, -1)
  })
  it('sin nombre, ingredientes o porciones no se crea', () => {
    expect(platoCasero('', empanada, 8, cat)).toBeNull()
    expect(platoCasero('E', [], 8, cat)).toBeNull()
    expect(platoCasero('E', empanada, 0, cat)).toBeNull()
  })
})

import { alimentoDeOFF } from './off'
import { avisoProteina, COMIDAS_FUERA, metaComida, metaRestante, PROTEINA_EN_RUTA } from './recomendaciones'

describe('código de barras', () => {
  it('convierte un producto de Open Food Facts', () => {
    const a = alimentoDeOFF({ status: 1, product: { product_name: 'Yogur griego natural', brands: 'Hacendado, Mercadona', serving_quantity: '125',
      nutriments: { 'energy-kcal_100g': 121.4, proteins_100g: 3.94, carbohydrates_100g: '4.1', fat_100g: 10, } } }, '8480000 123456')!
    expect(a).toMatchObject({ id: 'codigo-8480000123456', nombre: 'Yogur griego natural (Hacendado)', kcal: 121, prot: 3.9, hc: 4.1, grasa: 10, fibra: 0, propio: true })
    expect(a.racion).toEqual({ nombre: '1 ración', gramos: 125 })
  })
  it('si solo trae kilojulios los pasa a kcal; sin datos o sin producto, null', () => {
    expect(alimentoDeOFF({ product: { product_name: 'X', nutriments: { energy_100g: 418.4, proteins_100g: 10 } } }, '12345678')!.kcal).toBe(100)
    expect(alimentoDeOFF({ product: { product_name: 'X', nutriments: { proteins_100g: 10 } } }, '12345678')).toBeNull()
    expect(alimentoDeOFF({ status: 0 }, '12345678')).toBeNull()
  })
})

describe('comer fuera y proteína por la tarde', () => {
  const obj = { ...m(2300, 164), agua: 2800 }
  it('las comidas de fuera existen y una ración es la comida entera', () => {
    for (const id of COMIDAS_FUERA) expect(cat.get(id)?.unidad, id).toBe(true)
    for (const x of PROTEINA_EN_RUTA) expect(cat.has(x.alimento), x.alimento).toBe(true)
  })
  it('tras un menú del día fuerte, la cena baja de calorías pero no de proteína', () => {
    const base = metaComida('cena', obj)
    const consumido = m(550 + 1100, 40 + 45)
    const cena = metaRestante('cena', obj, consumido, ['cena', 'snack'])
    expect(cena.kcal).toBeLessThan(base.kcal)
    expect(cena.kcal).toBeGreaterThanOrEqual(base.kcal * 0.6)
    expect(cena.prot).toBeGreaterThanOrEqual(base.prot)
    expect(cena.ajuste).toBeLessThan(0)
  })
  it('tras un bocadillo flojo de proteína, la cena sube la proteína; lo ya apuntado no se toca', () => {
    const cena = metaRestante('cena', obj, m(1100, 55), ['cena'])
    expect(cena.prot).toBeGreaterThan(metaComida('cena', obj).prot)
    expect(metaRestante('comida', obj, m(1100, 55), ['cena'])).toMatchObject({ ...metaComida('comida', obj), ajuste: 0 })
  })
  it('aviso de proteína: solo por la tarde y si se va claramente corto', () => {
    expect(avisoProteina(13, 20, 164)).toBeNull()
    expect(avisoProteina(17, 50, 164)).toBe(114)
    expect(avisoProteina(17, 80, 164)).toBeNull()
    expect(avisoProteina(20, 90, 164)).toBe(74)
    expect(avisoProteina(22, 125, 164)).toBeNull()
  })
})

import { platoFijo, platoReducido } from './plan'

describe('hacer sitio a un producto añadido', () => {
  it('el plato del plan se encoge, nunca crece, y como mucho hasta el 60 %', () => {
    const lunes = diaDePlan('2026-12-07')
    if (lunes?.tipo !== 'menu') throw new Error('debería ser menú')
    const entero = platoFijo(lunes.platos.cena, cat).macros.kcal
    const con = platoReducido(lunes.platos.cena, cat, 128).macros.kcal
    expect(con).toBeLessThan(entero)
    expect(con + 128).toBeGreaterThan(entero * 0.93)
    expect(con + 128).toBeLessThan(entero * 1.07)
    expect(platoReducido(lunes.platos.cena, cat, 5000).macros.kcal).toBeGreaterThan(entero * 0.55)
    expect(platoReducido(lunes.platos.cena, cat, 5).items).toEqual(lunes.platos.cena.items)
  })
})

import { estimarCasero, TODOS_LOS_CASEROS } from '../data/caseros'

describe('estimar un plato casero por el nombre', () => {
  it('todos los ingredientes del recetario existen', () => {
    for (const c of TODOS_LOS_CASEROS) for (const [id] of c.ing) expect(cat.has(id), `${c.nombre}: ${id}`).toBe(true)
  })
  it('reconoce lo que escribes, con o sin tildes, y elige la receta más concreta', () => {
    expect(estimarCasero('Empanada con atún')?.nombre).toBe('Empanada de atún')
    expect(estimarCasero('empanada')?.nombre).toBe('Empanada de atún')
    expect(estimarCasero('EMPANADA DE CARNE casera')?.nombre).toBe('Empanada de carne')
    expect(estimarCasero('macarrones con carne picada')?.nombre).toBe('Pasta con carne (boloñesa)')
    expect(estimarCasero('macarrones')?.nombre).toBe('Pasta con tomate')
    expect(estimarCasero('Lasaña')?.nombre).toBe('Lasaña de carne')
    expect(estimarCasero('pollo al curry')?.nombre).toBe('Pollo al curry')
    expect(estimarCasero('tortilla de patatas')?.porciones).toBe(4)
    expect(estimarCasero('sushi')).toBeNull()
    expect(estimarCasero('')).toBeNull()
  })
  it('la empanada estimada da una porción razonable', () => {
    const e = estimarCasero('empanada de atún')!
    const a = platoCasero('Empanada', e.items, e.porciones, cat)!
    const kcal = (a.kcal * a.racion.gramos) / 100
    expect(kcal).toBeGreaterThan(280)
    expect(kcal).toBeLessThan(400)
  })
})

describe('batata hecha para la semana', () => {
  it('los platos con batata explican la tanda al horno y que se congela', async () => {
    const { recetaDe } = await import('../data/recetas')
    const { PLATOS } = await import('../data/platos')
    const c = cat
    const con = PLATOS.find((p) => p.id === 'n-batata-cottage-picada')!
    const r = recetaDe(con, con.items, c)
    expect(r.bases?.[0].pasos.join(' ')).toMatch(/200 °C/)
    expect(r.bases?.[0].guardar).toMatch(/congelan/)
    expect(r.pasos[0]).toMatch(/asaste al horno/)
    const sin = PLATOS.find((p) => !p.items.some((i) => i.alimento === 'boniato'))!
    expect(recetaDe(sin, sin.items, c).bases?.some((e) => e.id === 'batata-horno') ?? false).toBe(false)
    const arroz = PLATOS.find((p) => p.items.some((i) => i.alimento.startsWith('arroz-b')))!
    expect(recetaDe(arroz, arroz.items, c).bases?.map((e) => e.id)).toContain('arroz-suelto')
    const { ELABORACIONES } = await import('../data/elaboraciones')
    for (const e of ELABORACIONES) expect(c.has(e.racion.alimento), e.id).toBe(true)
  })
})

describe('apuntar a ojo', () => {
  it('encuentra lo imprevisto por el nombre, aunque se escriba con otras palabras', async () => {
    const { buscarAOjo, gramosAOjo, A_OJO_GENERICOS } = await import('./aojo')
    const todos = [...cat.values()]
    expect(buscarAOjo('me he comido un burrito en un mexicano', todos)[0].id).toBe('burrito')
    expect(buscarAOjo('salchichas con salsa', todos)[0].id).toBe('salchichas-salsa')
    expect(buscarAOjo('pizza', todos)[0].id).toBe('pizza')
    expect(buscarAOjo('unos tacos', todos)[0].id).toBe('tacos')
    expect(buscarAOjo('xyzzy', todos)).toEqual([])
    expect(buscarAOjo('de la', todos)).toEqual([])
    for (const id of A_OJO_GENERICOS) expect(cat.has(id), id).toBe(true)
    expect(gramosAOjo(cat.get('burrito')!, 0.6)).toBe(210)
    expect(gramosAOjo(cat.get('burrito')!, 1.5)).toBe(530)
  })
})

describe('objetivos personales', () => {
  it('cada combinación da su enfoque de calorías y proteína', async () => {
    const { deficitDe, protMinDe, evitaHinchazon, enfoqueDe, FRASES } = await import('./metas')
    const { objetivosCalculados, gastoDiario } = await import('./calculo')
    expect(deficitDe(undefined)).toBe(0.15)
    expect(deficitDe(['musculo', 'barriga', 'hinchazon'])).toBe(0.1)
    expect(deficitDe(['grasa'])).toBe(0.2)
    expect(deficitDe(['musculo'])).toBe(-0.08)
    expect(deficitDe(['mantener', 'hinchazon'])).toBe(0)
    expect(protMinDe(['musculo'])).toBe(2)
    expect(evitaHinchazon(['hinchazon'])).toBe(true)
    expect(evitaHinchazon(['musculo'])).toBe(false)
    expect(enfoqueDe(['musculo', 'barriga', 'hinchazon'])).toHaveLength(3)
    const p = { peso: 80, altura: 178, edad: 35, sexo: 'hombre', actividad: 'moderado', diasEntreno: 3, protPorKg: 1.6 } as const
    const o = objetivosCalculados({ ...p, metas: ['musculo'] })
    expect(o.kcal).toBe(Math.round(gastoDiario(p) * 1.08))
    expect(o.prot).toBe(160)
    expect(objetivosCalculados(p).prot).toBe(128)
    expect(new Set(FRASES).size).toBe(FRASES.length)
  })

  it('los objetivos nuevos cambian calorías, proteína, fibra y agua', async () => {
    const { deficitDe, protMinDe, fibraDe, aguaKgDe, enfoqueDe, METAS } = await import('./metas')
    const { objetivosCalculados, objetivosDelDia } = await import('./calculo')
    expect(deficitDe(['definir'])).toBe(0.2)
    expect(deficitDe(['recomposicion'])).toBe(0.1)
    expect(deficitDe(['grasa', 'recomposicion'])).toBe(0.15)
    expect(deficitDe(['suave'])).toBe(0.1)
    expect(deficitDe(['volumen'])).toBe(-0.15)
    expect(deficitDe(['rendimiento', 'hidratacion'])).toBe(0)
    expect(deficitDe(['propio'])).toBe(0)
    expect(deficitDe(['propio', 'grasa'])).toBe(0.2)
    expect(protMinDe(['definir'])).toBe(2.2)
    expect(protMinDe(['saciedad'])).toBe(2)
    expect(fibraDe(['saciedad', 'digestion'])).toBe(35)
    expect(aguaKgDe(['hidratacion'])).toBe(40)
    expect(enfoqueDe(['propio']).join(' ')).toContain('Tus cifras')
    expect(new Set(METAS.map((m) => m.id)).size).toBe(METAS.length)
    const p = { peso: 80, altura: 178, edad: 35, sexo: 'hombre', actividad: 'moderado', diasEntreno: 3, protPorKg: 1.6 } as const
    const o = objetivosCalculados({ ...p, metas: ['digestion'] })
    expect(o.fibra).toBe(32)
    expect(o.agua).toBe(3200)
    const mio = objetivosDelDia({ ...p, metas: ['propio'], manual: { kcal: 2000, prot: 150 } })
    expect(mio.kcal).toBe(2000)
    expect(mio.prot).toBe(150)
    expect(mio.hc).toBe(Math.round((2000 - 150 * 4 - 64 * 9) / 4))
  })

  it('gustos por grupos y plan propio', async () => {
    const { filtrarPlatos, GRUPOS_GUSTO, GUSTOS_POR_DEFECTO } = await import('./recomendaciones')
    const { PLATOS } = await import('../data/platos')
    const { ALIMENTOS_POR_ID } = await import('../data/alimentos')
    const { platoMio, planSugerido, opcionesDeComida } = await import('./plan')
    for (const g of GRUPOS_GUSTO) for (const id of g.alimentos) expect(ALIMENTOS_POR_ID.has(id), `${g.id}: ${id}`).toBe(true)
    const base = { ...GUSTOS_POR_DEFECTO, cocinarPoco: false, pocoPescado: false, noMeGusta: [] }
    const sinLacteos = filtrarPlatos(PLATOS, { ...base, evito: ['lacteos'] })
    expect(sinLacteos.length).toBeGreaterThan(20)
    expect(sinLacteos.some((p) => p.items.some((i) => ['whey', 'skyr', 'cottage'].includes(i.alimento)))).toBe(false)
    const vege = filtrarPlatos(PLATOS, { ...base, evito: ['vegetariano'] })
    expect(vege.some((p) => p.items.some((i) => /pollo|atun|salmon|ternera/.test(i.alimento)))).toBe(false)
    // cuánto cocinar
    const de = (cocina: 'minimo' | 'poco' | 'normal' | 'elaborado' | 'igual', c: string) => filtrarPlatos(PLATOS, { ...base, cocina }).filter((p) => p.comida === c)
    expect(de('elaborado', 'comida').every((p) => (p.minutos ?? 0) >= 20)).toBe(true)
    expect(de('elaborado', 'cena').length).toBeGreaterThanOrEqual(6)
    expect(de('elaborado', 'desayuno')).toHaveLength(de('igual', 'desayuno').length)
    expect(de('normal', 'cena').every((p) => (p.minutos ?? 0) <= 30)).toBe(true)
    expect(de('minimo', 'comida').every((p) => (p.minutos ?? 0) <= 15)).toBe(true)
    expect(de('minimo', 'desayuno').every((p) => (p.minutos ?? 0) <= 10)).toBe(true)
    expect(filtrarPlatos(PLATOS, { ...base, cocinarPoco: true })).toEqual(filtrarPlatos(PLATOS, { ...base, cocina: 'poco' }))
    // plan propio: 2026-12-14 es lunes
    const plan = planSugerido(PLATOS)
    expect(Object.keys(plan)).toHaveLength(7)
    const cena = PLATOS.find((p) => p.comida === 'cena')!
    const mio = platoMio({ 1: { cena: cena.id } }, '2026-12-14', 'cena')
    expect(mio?.id).toBe(cena.id)
    expect(platoMio({ 1: { cena: cena.id } }, '2026-12-15', 'cena')).toBeNull()
    expect(platoMio({ 1: { cena: 'no-existe' } }, '2026-12-14', 'cena')).toBeNull()
    const ops = opcionesDeComida('cena', '2026-12-14', ALIMENTOS_POR_ID, { menu: null, evitar: false, platos: PLATOS, compatibles: PLATOS, mio })
    expect(ops[0].id).toBe(cena.id)
    expect(new Set(ops.map((o) => o.id)).size).toBe(ops.length)
  })
})
