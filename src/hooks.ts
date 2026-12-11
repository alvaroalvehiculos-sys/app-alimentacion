import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ALIMENTOS } from './data/alimentos'
import { db, leerPerfil } from './db'
import { hoyISO } from './lib/fechas'
import { GUSTOS_POR_DEFECTO, type Gustos } from './lib/recomendaciones'
import type { MiPlan, ModoObjetivos, PlanTipo } from './lib/plan'
import { diasSinCopia, ultimaCopia } from './copia'
import type { Alimento, Perfil } from './types'

/** undefined = cargando · null = sin configurar */
export function usePerfil(): Perfil | null | undefined {
  return useLiveQuery(leerPerfil, [])
}

/** Alimentos de la semilla + los creados por el usuario */
export function useCatalogo(): { lista: Alimento[]; mapa: Map<string, Alimento> } {
  const propios = useLiveQuery(() => db.propios.toArray(), [])
  return useMemo(() => {
    const lista = [...(propios ?? []), ...ALIMENTOS]
    return { lista, mapa: new Map(lista.map((a) => [a.id, a])) }
  }, [propios])
}

/** Fecha de hoy y hora actual; se refresca cada minuto y al volver a la app */
export function useAhora(): { hoy: string; hora: number } {
  const leer = () => ({ hoy: hoyISO(), hora: new Date().getHours() })
  const [ahora, setAhora] = useState(leer)
  useEffect(() => {
    const tic = () => setAhora((prev) => {
      const n = leer()
      return n.hoy === prev.hoy && n.hora === prev.hora ? prev : n
    })
    const id = setInterval(tic, 60_000)
    document.addEventListener('visibilitychange', tic)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tic)
    }
  }, [])
  return ahora
}

export type Tema = 'sistema' | 'claro' | 'oscuro'

export function useTema(): [Tema, (t: Tema) => void] {
  const [tema, setTema] = useState<Tema>(() => {
    try {
      return (localStorage.getItem('tema') as Tema) || 'sistema'
    } catch {
      return 'sistema'
    }
  })
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const aplicar = () => {
      const oscuro = tema === 'oscuro' || (tema === 'sistema' && mq.matches)
      document.documentElement.classList.toggle('dark', oscuro)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#0a0a0a' : '#111827')
    }
    aplicar()
    try {
      localStorage.setItem('tema', tema)
    } catch {
      /* almacenamiento bloqueado: el tema no se recuerda */
    }
    mq.addEventListener('change', aplicar)
    return () => mq.removeEventListener('change', aplicar)
  }, [tema])
  return [tema, setTema]
}

export function useOscuro(): boolean {
  const [oscuro, setOscuro] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const obs = new MutationObserver(() => setOscuro(document.documentElement.classList.contains('dark')))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  return oscuro
}

/** ¿Seguir el plan de diciembre? (activado por defecto; se cambia en Ajustes) */
export function usePlanActivo(): boolean {
  return usePlanTipo() === 'diciembre'
}

/** Qué plan se sigue. Quien venía de antes: el de diciembre si lo tenía activado, ninguno si no */
export function usePlanTipo(): PlanTipo {
  const tipo = useLiveQuery(() => db.ajustes.get('planTipo'), [])
  const activo = useLiveQuery(() => db.ajustes.get('planActivo'), [])
  return (tipo?.valor as PlanTipo | undefined) ?? (((activo?.valor as boolean | undefined) ?? true) ? 'diciembre' : 'ninguno')
}

export async function guardarPlanTipo(tipo: PlanTipo): Promise<void> {
  await db.ajustes.bulkPut([{ clave: 'planTipo', valor: tipo }, { clave: 'planActivo', valor: tipo === 'diciembre' }])
}

/** Tu propio plan (null si no sigues uno hecho por ti) */
export function useMiPlan(): MiPlan | null {
  const tipo = usePlanTipo()
  const fila = useLiveQuery(() => db.ajustes.get('miPlan'), [])
  return useMemo(() => (tipo === 'mio' ? ((fila?.valor as MiPlan | undefined) ?? {}) : null), [tipo, fila])
}

export function guardarMiPlan(plan: MiPlan): Promise<string> {
  return db.ajustes.put({ clave: 'miPlan', valor: plan })
}

/** Gustos para las recomendaciones: lo que no te gusta y si prefieres cocinar poco */
export function useGustos(): Gustos {
  const fila = useLiveQuery(() => db.ajustes.get('gustos'), [])
  return useMemo(() => ({ ...GUSTOS_POR_DEFECTO, ...(fila?.valor as Partial<Gustos> | undefined) }), [fila])
}

export function guardarGustos(gustos: Gustos): Promise<string> {
  return db.ajustes.put({ clave: 'gustos', valor: gustos })
}

/** En los días de menú del plan, ¿mandan los objetivos del plan (por defecto) o los calculados? */
export function useModoObjetivos(): ModoObjetivos {
  const fila = useLiveQuery(() => db.ajustes.get('objetivosPlan'), [])
  return (fila?.valor as ModoObjetivos | undefined) ?? 'plan'
}

export function guardarModoObjetivos(modo: ModoObjetivos): Promise<string> {
  return db.ajustes.put({ clave: 'objetivosPlan', valor: modo })
}

/** Copia de seguridad: cuándo fue la última y cuántos días lleva sin hacerse si ya toca avisar */
export function useCopia(): { ultima: number | null; diasSin: number | null } {
  const primero = useLiveQuery(async () => (await db.registros.orderBy('ts').first())?.ts ?? null, [])
  const [, repintar] = useState(0)
  useEffect(() => {
    const oir = () => repintar((n) => n + 1)
    window.addEventListener('copia', oir)
    return () => window.removeEventListener('copia', oir)
  }, [])
  return { ultima: ultimaCopia(), diasSin: diasSinCopia(primero ?? null) }
}

/** Apartados opcionales de «Hoy». Sin elegir en Ajustes: se ven solo si ya los usas (o tienes la meta «menos hinchazón») */
export interface Ver { agua: boolean; hinchazon: boolean }
export function useVer(perfil?: Perfil | null): Ver {
  const fila = useLiveQuery(() => db.ajustes.get('ver'), [])
  const usados = useLiveQuery(async () => {
    const dias = await db.dias.toArray()
    return { agua: dias.some((d) => (d.aguaMl ?? 0) > 0), hinchazon: dias.some((d) => d.hinchazon != null) }
  }, [])
  const elegido = fila?.valor as Partial<Ver> | undefined
  const metaHinchazon = !!perfil?.metas?.includes('hinchazon')
  return useMemo(() => ({
    agua: elegido?.agua ?? usados?.agua ?? false,
    hinchazon: elegido?.hinchazon ?? ((usados?.hinchazon ?? false) || metaHinchazon),
  }), [elegido, usados, metaHinchazon])
}

export function guardarVer(ver: Ver): Promise<string> {
  return db.ajustes.put({ clave: 'ver', valor: ver })
}
