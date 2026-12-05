import type { Dia, Macros, Objetivos, Peso } from '../types'
import { sumarDias } from './fechas'
import { UMBRAL_HINCHAZON } from './recomendaciones'

export interface ResumenSemana {
  diasApuntados: number
  protMedia: number
  kcalMedia: number
  protObjetivo: number
  kcalObjetivo: number
  /** Días con la proteína cumplida (≥90 % del objetivo) */
  diasProt: number
  diasHinchados: number
  cambioPeso?: number
  cambioCintura?: number
  frases: string[]
}

const media = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)
const kg = (n: number) => Math.abs(n).toLocaleString('es-ES', { maximumFractionDigits: 1 })

/** Cambio entre la última medida de la semana y la última anterior a ella (hasta 14 días antes) */
function cambio(pesos: Peso[], clave: 'peso' | 'cintura', desde: string, hasta: string): number | undefined {
  const con = pesos.filter((p) => p[clave] != null).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const actual = con.filter((p) => p.fecha >= desde && p.fecha <= hasta).at(-1)
  const previo = con.filter((p) => p.fecha < desde && p.fecha >= sumarDias(desde, -14)).at(-1)
  return actual && previo ? actual[clave]! - previo[clave]! : undefined
}

/** Resumen de 7 días (`fechas`, en orden) con dos o tres frases de qué ajustar */
export function resumenSemana(p: {
  fechas: string[]
  totales: Map<string, Macros>
  objetivo: (fecha: string) => Objetivos
  dias: Map<string, Dia>
  pesos: Peso[]
}): ResumenSemana {
  const apuntados = p.fechas.filter((f) => (p.totales.get(f)?.kcal ?? 0) > 0)
  const protMedia = media(apuntados.map((f) => p.totales.get(f)!.prot))
  const kcalMedia = media(apuntados.map((f) => p.totales.get(f)!.kcal))
  const base = apuntados.length ? apuntados : p.fechas
  const protObjetivo = media(base.map((f) => p.objetivo(f).prot))
  const kcalObjetivo = media(base.map((f) => p.objetivo(f).kcal))
  const diasProt = apuntados.filter((f) => p.totales.get(f)!.prot >= p.objetivo(f).prot * 0.9).length
  const diasHinchados = p.fechas.filter((f) => (p.dias.get(f)?.hinchazon ?? 0) >= UMBRAL_HINCHAZON).length
  const cambioPeso = cambio(p.pesos, 'peso', p.fechas[0], p.fechas.at(-1)!)
  const cambioCintura = cambio(p.pesos, 'cintura', p.fechas[0], p.fechas.at(-1)!)

  const frases: string[] = []
  const n = apuntados.length
  if (n === 0) frases.push('Aún no hay nada apuntado esta semana. Apunta lo que comes unos días y aquí verás qué ajustar.')
  else {
    if (n < 4) frases.push(`Solo has apuntado ${n} ${n === 1 ? 'día' : 'días'}: con 5 o más el resumen es de fiar.`)
    if (protMedia < protObjetivo * 0.9)
      frases.push(`Proteína corta: ${Math.round(protMedia)} g de media frente a ${Math.round(protObjetivo)} g. Lo más fácil es reforzar desayuno y merienda (yogur proteico, whey, huevos, atún).`)
    else frases.push(`Proteína cumplida ${diasProt} de ${n} ${n === 1 ? 'día' : 'días'} apuntados. Es lo más importante: sigue así.`)
    if (kcalMedia > kcalObjetivo * 1.1)
      frases.push(`Te pasas unas ${Math.round(kcalMedia - kcalObjetivo)} kcal al día de media: recorta primero aceite, frutos secos y picoteo, no la proteína.`)
    else if (kcalMedia < kcalObjetivo * 0.85)
      frases.push(`Comes unas ${Math.round(kcalObjetivo - kcalMedia)} kcal menos de lo previsto: con tan poco cuesta ganar músculo. Sube arroz, patata o batata en la comida.`)
  }
  if (cambioPeso != null) {
    if (cambioPeso < -1) frases.push(`Has bajado ${kg(cambioPeso)} kg en una semana: es rápido. Si te notas flojo entrenando, sube 100–150 kcal.`)
    else if (cambioPeso <= -0.2) frases.push(`Peso: −${kg(cambioPeso)} kg. Buen ritmo para perder grasa sin perder músculo.`)
    else if (cambioPeso > 0.4) frases.push(`Peso: +${kg(cambioPeso)} kg. Una semana suelta no dice mucho (agua, sal, festivos); mira la tendencia de dos o tres.`)
    else frases.push('Peso estable esta semana. Si la cintura baja, vas bien aunque la báscula no se mueva.')
  }
  if (cambioCintura != null && cambioCintura <= -0.5) frases.push(`Cintura: −${kg(cambioCintura)} cm. Esa es la señal buena de la grasa abdominal.`)
  if (diasHinchados >= 2) frases.push(`${diasHinchados} días con hinchazón alta: mira más abajo qué alimentos se repiten esos días.`)

  return { diasApuntados: n, protMedia, kcalMedia, protObjetivo, kcalObjetivo, diasProt, diasHinchados, cambioPeso, cambioCintura, frases }
}
