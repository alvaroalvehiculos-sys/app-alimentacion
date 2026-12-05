import { db, exportarDatos, importarDatos } from './db'

/**
 * Sincronización con Google Drive cuando la app corre dentro de Apps Script.
 * Los datos se siguen leyendo y escribiendo en el navegador (rápido), y cada cambio se copia
 * a un archivo JSON de tu Drive. Al abrir la app se baja la copia de Drive si es más reciente,
 * así tienes lo mismo en el móvil y en el ordenador.
 */
type Ejecutor = {
  withSuccessHandler: (f: (r: unknown) => void) => Ejecutor
  withFailureHandler: (f: (e: unknown) => void) => Ejecutor
} & Record<string, (...args: unknown[]) => void>

const run = (): Ejecutor | undefined => (window as unknown as { google?: { script?: { run?: Ejecutor } } }).google?.script?.run
export const enAppsScript = (): boolean => !!run()

export type EstadoSync = 'ok' | 'guardando' | 'error'
function estado(e: EstadoSync) {
  window.dispatchEvent(new CustomEvent('sync', { detail: e }))
}

function llamar<T>(funcion: string, ...args: unknown[]): Promise<T> {
  return new Promise((ok, mal) => run()!.withSuccessHandler((r) => ok(r as T)).withFailureHandler(mal)[funcion](...args))
}

let ignorar = false
let pendiente = false
let subiendo = false
let temporizador: ReturnType<typeof setTimeout> | undefined

const marcaLocal = async () => ((await db.ajustes.get('modificado'))?.valor as number | undefined) ?? 0

function marcar() {
  if (ignorar) return
  pendiente = true
  estado('guardando')
  clearTimeout(temporizador)
  temporizador = setTimeout(subir, 1500)
}

async function subir(): Promise<void> {
  if (!pendiente || subiendo) return
  subiendo = true
  pendiente = false
  try {
    ignorar = true
    await db.ajustes.put({ clave: 'modificado', valor: Date.now() })
    ignorar = false
    await llamar('guardarDatos', await exportarDatos())
    estado(pendiente ? 'guardando' : 'ok')
  } catch {
    ignorar = false
    pendiente = true
    estado('error')
    clearTimeout(temporizador)
    temporizador = setTimeout(subir, 15_000)
  } finally {
    subiendo = false
    if (pendiente && !temporizador) temporizador = setTimeout(subir, 1500)
  }
}

async function bajar(): Promise<void> {
  if (pendiente || subiendo) return
  try {
    const json = await llamar<string>('cargarDatos')
    const local = await marcaLocal()
    let remota = 0
    if (json) {
      const filas = JSON.parse(json)?.datos?.ajustes as { clave: string; valor: unknown }[] | undefined
      remota = (filas?.find((f) => f.clave === 'modificado')?.valor as number | undefined) ?? 1
    }
    if (remota > local) {
      ignorar = true
      try {
        await importarDatos(json)
      } finally {
        ignorar = false
      }
    } else if (remota < local || (!json && (await db.ajustes.count()) > 0)) {
      pendiente = true
      await subir()
      return
    }
    estado('ok')
  } catch {
    estado('error')
  }
}

/** Arranca la sincronización. Fuera de Apps Script no hace nada. */
export async function iniciarSync(): Promise<void> {
  if (!enAppsScript()) return
  await bajar()
  for (const tabla of db.tables) {
    tabla.hook('creating', () => marcar())
    tabla.hook('updating', () => marcar())
    tabla.hook('deleting', () => marcar())
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearTimeout(temporizador)
      temporizador = undefined
      void subir()
    } else void bajar()
  })
}
