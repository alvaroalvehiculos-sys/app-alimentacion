import { esAltaProteina } from '../data/alimentos'
import type { Alimento } from '../types'

/** Lo que usamos de la respuesta de Open Food Facts (base de datos pública de productos) */
interface RespuestaOFF {
  status?: number
  product?: {
    product_name?: string
    product_name_es?: string
    brands?: string
    serving_quantity?: number | string
    nutriments?: Record<string, number | string | undefined>
  }
}

const num = (x: unknown): number | undefined => {
  const n = typeof x === 'string' ? Number(x) : x
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined
}
const r1 = (n: number) => Math.round(n * 10) / 10

export const soloDigitos = (codigo: string) => codigo.replace(/\D/g, '')
export const idDeCodigo = (codigo: string) => `codigo-${soloDigitos(codigo)}`

/** Convierte un producto de Open Food Facts en un alimento de la app; null si no trae calorías y proteína por 100 g */
export function alimentoDeOFF(json: RespuestaOFF, codigo: string): Alimento | null {
  const p = json.product
  const n = p?.nutriments
  if (!p || !n || json.status === 0) return null
  const kcal = num(n['energy-kcal_100g']) ?? (num(n['energy_100g']) != null ? num(n['energy_100g'])! / 4.184 : undefined)
  const prot = num(n['proteins_100g'])
  if (kcal == null || prot == null) return null
  const marca = p.brands?.split(',')[0]?.trim()
  const base = (p.product_name_es || p.product_name || '').trim() || `Producto ${soloDigitos(codigo)}`
  const racion = num(p.serving_quantity)
  const gramos = racion && racion > 0 && racion <= 1000 ? Math.round(racion) : 100
  return {
    id: idDeCodigo(codigo),
    nombre: marca && !base.toLowerCase().includes(marca.toLowerCase()) ? `${base} (${marca})` : base,
    kcal: Math.round(kcal), prot: r1(prot), hc: r1(num(n['carbohydrates_100g']) ?? 0), grasa: r1(num(n['fat_100g']) ?? 0), fibra: r1(num(n['fiber_100g']) ?? 0),
    racion: { nombre: gramos === 100 ? '100 g' : '1 ración', gramos },
    categoria: 'Propios',
    altaProteina: esAltaProteina(prot, gramos),
    amigableDigestion: false,
    puedeHinchar: false,
    propio: true,
  }
}

/** Busca un código de barras en Open Food Facts. Lanza error si no hay conexión; devuelve null si no está o le faltan datos. */
export async function buscarCodigo(codigo: string): Promise<Alimento | null> {
  const limpio = soloDigitos(codigo)
  if (limpio.length < 8) return null
  const url = `https://world.openfoodfacts.org/api/v2/product/${limpio}.json?fields=product_name,product_name_es,brands,serving_quantity,nutriments`
  const res = await fetch(url)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Open Food Facts respondió ${res.status}`)
  return alimentoDeOFF((await res.json()) as RespuestaOFF, limpio)
}
