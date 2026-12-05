import { exportarDatos } from './db'
import { hoyISO } from './lib/fechas'

const DIA_MS = 86_400_000
export const DIAS_ENTRE_COPIAS = 7

const leer = (clave: string): number | null => {
  try {
    const n = Number(localStorage.getItem(clave))
    return n > 0 ? n : null
  } catch {
    return null
  }
}
const escribir = (clave: string, valor: number) => {
  try {
    localStorage.setItem(clave, String(valor))
    window.dispatchEvent(new Event('copia'))
  } catch {
    /* almacenamiento bloqueado */
  }
}

export const ultimaCopia = (): number | null => leer('ultimaCopia')
export const posponerAviso = (dias = 3) => escribir('copiaLuego', Date.now() + dias * DIA_MS)

/** Días sin copia si ya toca avisar; null si no. `primerApunte` = cuándo se empezó a usar la app */
export function diasSinCopia(primerApunte: number | null, ahora = Date.now()): number | null {
  if (primerApunte == null) return null
  if ((leer('copiaLuego') ?? 0) > ahora) return null
  const dias = Math.floor((ahora - (ultimaCopia() ?? primerApunte)) / DIA_MS)
  return dias >= DIAS_ENTRE_COPIAS ? dias : null
}

/**
 * Guarda la copia de seguridad. En el móvil abre el menú de compartir (para «Guardar en Archivos»,
 * iCloud, Drive…); si no se puede, la descarga como archivo. Devuelve false si se cancela.
 */
export async function guardarCopia(): Promise<boolean> {
  const nombre = `proteina-barriga-plana-${hoyISO()}.json`
  const json = await exportarDatos()
  const archivo = new File([json], nombre, { type: 'application/json' })
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Copia de seguridad de Proteína' })
      escribir('ultimaCopia', Date.now())
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      // si compartir falla por otro motivo, se descarga
    }
  }
  const url = URL.createObjectURL(archivo)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  URL.revokeObjectURL(url)
  escribir('ultimaCopia', Date.now())
  return true
}
