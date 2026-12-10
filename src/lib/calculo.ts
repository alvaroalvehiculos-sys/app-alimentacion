import type { Actividad, Alimento, Macros, Objetivos, Perfil } from '../types'
import { aguaKgDe, deficitDe, fibraDe, protMinDe } from './metas'

export const FACTOR_ACTIVIDAD: Record<Actividad, number> = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  alto: 1.725,
}

export const DEFICIT = 0.15
export const PROT_MIN_KG = 1.6
export const PROT_MAX_KG = 2.2
export const GRASA_KG = 0.8
export const FIBRA_OBJETIVO = 28
export const AGUA_ML_KG = 35
export const EXTRA_ENTRENO_KCAL = 150

export const MACROS_CERO: Macros = { kcal: 0, prot: 0, hc: 0, grasa: 0, fibra: 0 }

const limitar = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

/** Metabolismo basal (Mifflin-St Jeor) */
export function tmb(p: Pick<Perfil, 'peso' | 'altura' | 'edad' | 'sexo'>): number {
  return 10 * p.peso + 6.25 * p.altura - 5 * p.edad + (p.sexo === 'hombre' ? 5 : -161)
}

/** Gasto diario: basal × factor de actividad */
export function gastoDiario(p: Perfil): number {
  return tmb(p) * FACTOR_ACTIVIDAD[p.actividad]
}

/** Objetivos calculados a partir del perfil, sin tener en cuenta los ajustes manuales */
export function objetivosCalculados(p: Perfil): Objetivos {
  const kcal = Math.round(gastoDiario(p) * (1 - deficitDe(p.metas)))
  const prot = Math.round(limitar(Math.max(p.protPorKg || 2, protMinDe(p.metas)), PROT_MIN_KG, PROT_MAX_KG) * p.peso)
  const grasa = Math.round(GRASA_KG * p.peso)
  const hc = Math.max(0, Math.round((kcal - prot * 4 - grasa * 9) / 4))
  return { kcal, prot, hc, grasa, fibra: fibraDe(p.metas), agua: Math.round((aguaKgDe(p.metas) * p.peso) / 50) * 50 }
}

/**
 * Objetivos del día: calculados + ajustes manuales (+150 kcal en hidratos si es día de entreno).
 * Si se fija a mano kcal, proteína o grasa pero no los hidratos, estos se recalculan con lo que queda.
 */
export function objetivosDelDia(p: Perfil, entreno = false): Objetivos {
  const base = objetivosCalculados(p)
  const m = p.manual ?? {}
  const kcal = m.kcal ?? base.kcal
  const prot = m.prot ?? base.prot
  const grasa = m.grasa ?? base.grasa
  const hc = m.hc ?? Math.max(0, Math.round((kcal - prot * 4 - grasa * 9) / 4))
  const o: Objetivos = { kcal, prot, grasa, hc, fibra: m.fibra ?? base.fibra, agua: m.agua ?? base.agua }
  if (entreno) {
    o.kcal += EXTRA_ENTRENO_KCAL
    o.hc += Math.round(EXTRA_ENTRENO_KCAL / 4)
  }
  return o
}

/** Macros de una cantidad en gramos a partir de los valores por 100 g */
export function macrosDe(por100: Macros, gramos: number): Macros {
  const f = gramos / 100
  return {
    kcal: por100.kcal * f,
    prot: por100.prot * f,
    hc: por100.hc * f,
    grasa: por100.grasa * f,
    fibra: por100.fibra * f,
  }
}

export function sumar(lista: Macros[]): Macros {
  return lista.reduce<Macros>(
    (t, m) => ({
      kcal: t.kcal + m.kcal,
      prot: t.prot + m.prot,
      hc: t.hc + m.hc,
      grasa: t.grasa + m.grasa,
      fibra: t.fibra + m.fibra,
    }),
    { ...MACROS_CERO },
  )
}

/** Total de una lista de apuntes (gramos + macros por 100 g) */
export function totalRegistros(regs: { gramos: number; por100: Macros }[]): Macros {
  return sumar(regs.map((r) => macrosDe(r.por100, r.gramos)))
}

export function soloMacros(a: Macros): Macros {
  return { kcal: a.kcal, prot: a.prot, hc: a.hc, grasa: a.grasa, fibra: a.fibra }
}

export type Estado = 'verde' | 'ambar' | 'rojo'
export type Nutriente = keyof Macros | 'agua'

/** Franja "vas bien" de cada nutriente, como proporción del objetivo */
export const FRANJAS: Record<Nutriente, [min: number, max: number]> = {
  kcal: [0.9, 1.1],
  prot: [0.9, 1.5],
  hc: [0.8, 1.15],
  grasa: [0.8, 1.2],
  fibra: [0.85, 1.5],
  agua: [0.9, Infinity],
}

/** verde: dentro de la franja · ámbar: te quedas corto · rojo: te pasas */
export function estadoNutriente(n: Nutriente, valor: number, objetivo: number): Estado {
  if (objetivo <= 0) return 'verde'
  const r = valor / objetivo
  const [min, max] = FRANJAS[n]
  if (r > max) return 'rojo'
  if (r < min) return 'ambar'
  return 'verde'
}

export type Cumplimiento = Estado | 'vacio'

/** Color del día en el calendario según proteína y calorías */
export function cumplimientoDia(total: Macros, obj: Objetivos): Cumplimiento {
  if (total.kcal <= 0) return 'vacio'
  const protOk = total.prot >= obj.prot * 0.9
  const kcalOk = total.kcal >= obj.kcal * 0.85 && total.kcal <= obj.kcal * 1.1
  if (protOk && kcalOk) return 'verde'
  if (protOk || kcalOk) return 'ambar'
  return 'rojo'
}

interface Remate {
  alimento: string
  gramos: number
  texto: string
}

/** Formas rápidas de rematar la proteína del día */
const REMATES: Remate[] = [
  { alimento: 'atun-natural', gramos: 56, texto: 'una lata de atún' },
  { alimento: 'atun-natural', gramos: 112, texto: '2 latas de atún' },
  { alimento: 'huevo', gramos: 120, texto: '2 huevos' },
  { alimento: 'skyr', gramos: 150, texto: 'un skyr' },
  { alimento: 'yogur-griego-0', gramos: 150, texto: 'un yogur griego 0 %' },
  { alimento: 'pavo-lonchas', gramos: 45, texto: '3 lonchas de pavo' },
  { alimento: 'whey', gramos: 30, texto: 'un batido de whey' },
  { alimento: 'pechuga-pollo', gramos: 150, texto: 'un filete de pollo' },
  { alimento: 'merluza', gramos: 200, texto: 'un buen filete de merluza' },
]

/** Combinación de 1–2 alimentos que cubre (por poco) los gramos de proteína que faltan */
export function sugerirProteina(
  faltan: number,
  catalogo: Map<string, Alimento>,
): { texto: string; prot: number; cubre: boolean } | null {
  const ops = REMATES.flatMap((r) => {
    const a = catalogo.get(r.alimento)
    return a ? [{ ...r, prot: (a.prot * r.gramos) / 100 }] : []
  })
  if (!ops.length || faltan <= 0) return null
  type Combo = { texto: string; prot: number; n: number }
  const combos: Combo[] = ops.map((o) => ({ texto: o.texto, prot: o.prot, n: 1 }))
  for (let i = 0; i < ops.length; i++)
    for (let j = i + 1; j < ops.length; j++) {
      if (ops[i].alimento === ops[j].alimento) continue
      combos.push({ texto: `${ops[i].texto} y ${ops[j].texto}`, prot: ops[i].prot + ops[j].prot, n: 2 })
    }
  const suficientes = combos.filter((c) => c.prot >= faltan - 1)
  if (suficientes.length) {
    const mejor = suficientes.sort((a, b) => a.prot - b.prot || a.n - b.n)[0]
    return { texto: mejor.texto, prot: mejor.prot, cubre: true }
  }
  const mayor = combos.sort((a, b) => b.prot - a.prot)[0]
  return { texto: mayor.texto, prot: mayor.prot, cubre: false }
}

/** Frase de ayuda de la pantalla "Hoy" */
export function textoAyuda(total: Macros, obj: Objetivos, catalogo: Map<string, Alimento>): string {
  const faltaProt = Math.round(obj.prot - total.prot)
  const quedanKcal = Math.round(obj.kcal - total.kcal)
  if (total.kcal <= 0)
    return `Hoy toca llegar a ${obj.prot} g de proteína con ${obj.kcal} kcal. Empieza fuerte con el desayuno.`
  if (total.kcal > obj.kcal * 1.1) {
    const extra = Math.round(total.kcal - obj.kcal)
    return faltaProt > 5
      ? `Te has pasado ${extra} kcal y aún faltan ${faltaProt} g de proteína: si comes algo más, que sea proteína magra.`
      : `Te has pasado ${extra} kcal. No pasa nada: mañana vuelve al plan y sal a caminar un rato.`
  }
  if (faltaProt > 5) {
    const s = sugerirProteina(faltaProt, catalogo)
    if (!s) return `Te faltan ${faltaProt} g de proteína.`
    return s.cubre
      ? `Te faltan ${faltaProt} g de proteína: ${s.texto} y lo cumples.`
      : `Te faltan ${faltaProt} g de proteína: prioriza proteína en lo que queda de día (${s.texto} ya son ${Math.round(s.prot)} g).`
  }
  if (quedanKcal > 150) return `Proteína cumplida. Te quedan ${quedanKcal} kcal: complétalas con hidratos y verdura fáciles de digerir.`
  return 'Proteína y calorías en su sitio. Buen día.'
}
