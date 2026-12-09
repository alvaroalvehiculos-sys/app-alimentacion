import type { Alimento } from '../types'

/**
 * Apuntar «a ojo»: cuando comes algo imprevisto y no sabes cantidades.
 * Se escribe lo que ha sido y se elige el tamaño; vale más un apunte aproximado que un día en blanco.
 */
export const TAMANOS = [
  { id: 'poco', nombre: 'Poco', factor: 0.6 },
  { id: 'normal', nombre: 'Normal', factor: 1 },
  { id: 'mucho', nombre: 'Mucho', factor: 1.5 },
] as const

/** Cuando no se parece a nada del catálogo: solo el tamaño de la comida */
export const A_OJO_GENERICOS = ['aojo-picoteo', 'aojo-ligera', 'aojo-normal', 'aojo-grande']

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const VACIAS = new Set(['con', 'del', 'las', 'los', 'una', 'uno', 'unos', 'unas', 'para', 'por', 'que', 'muy', 'poco', 'mucho', 'algo', 'comido', 'comi', 'cene', 'plato'])
/** Raíz burda para que «salchichas» encuentre «salchicha» y «tacos», «taco» */
const raiz = (p: string) => (p.length > 4 ? p.replace(/(es|s)$/, '') : p)

export function palabrasClave(texto: string): string[] {
  return normalizar(texto).split(/[^a-z0-9ñ]+/).filter((p) => p.length >= 3 && !VACIAS.has(p)).map(raiz)
}

/** Lo del catálogo que más se parece a lo escrito; primero lo que coincide en más palabras y los platos ya preparados */
export function buscarAOjo(texto: string, alimentos: Alimento[], max = 5): Alimento[] {
  const claves = palabrasClave(texto)
  if (!claves.length) return []
  return alimentos
    .filter((a) => !A_OJO_GENERICOS.includes(a.id))
    .map((a) => {
      const n = normalizar(a.nombre)
      const aciertos = claves.filter((c) => n.includes(c)).length
      const empieza = n.startsWith(claves[0]) || n.startsWith(`fuera: ${claves[0]}`) ? 1 : 0
      return { a, puntos: aciertos * 10 + empieza * 3 + (n.includes('aprox') ? 2 : 0) - n.length / 200, aciertos }
    })
    .filter((x) => x.aciertos > 0)
    .sort((x, y) => y.puntos - x.puntos)
    .slice(0, max)
    .map((x) => x.a)
}

/** Gramos a apuntar según el tamaño elegido, redondeados a 10 g */
export const gramosAOjo = (a: Alimento, factor: number) => Math.max(10, Math.round((a.racion.gramos * factor) / 10) * 10)
