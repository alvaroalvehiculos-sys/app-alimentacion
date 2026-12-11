import { lazy, Suspense, useState } from 'react'
import { Avisos, EstadoDrive } from './components/ui'
import { useAhora, usePerfil, useTema } from './hooks'
import Ajustes from './pages/Ajustes'
import Anadir from './pages/Anadir'
import Compra from './pages/Compra'
import Hoy from './pages/Hoy'
import Inicio from './pages/Inicio'
import Recetas from './pages/Recetas'
import type { Comida } from './types'

// Las gráficas (Recharts) se cargan solo al abrir Progreso
const Progreso = lazy(() => import('./pages/Progreso'))

type Pestana = 'hoy' | 'anadir' | 'recetas' | 'compra' | 'progreso' | 'ajustes'

const ICONOS: Record<Pestana, string> = {
  hoy: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2',
  anadir: 'M12 5v14M5 12h14',
  compra: 'M3 4h2.5l2.3 11h9.9l2.3-8H6.6M9.5 19.5h.01M16.5 19.5h.01',
  recetas: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM9 9h6M9 13h4',
  progreso: 'M4 19V5M4 19h16M8 15l4-5 3 3 4-6',
  ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
}
const NOMBRES: Record<Pestana, string> = { hoy: 'Hoy', anadir: 'Añadir', recetas: 'Recetas', compra: 'Lista compra', progreso: 'Progreso', ajustes: 'Ajustes' }
// «Añadir» no va en la barra: se entra desde el botón «+ Añadir» de cada comida en «Hoy».
// La lista de la compra tampoco: se abre desde «Recetas» y desde el aviso del plan en «Hoy»
const BARRA: Pestana[] = ['hoy', 'recetas', 'progreso', 'ajustes']

function comidaPorHora(h: number): Comida {
  if (h < 11) return 'desayuno'
  if (h < 16) return 'comida'
  if (h < 19) return 'snack'
  return 'cena'
}

export default function App() {
  const perfil = usePerfil()
  const { hoy, hora } = useAhora()
  const [pestana, setPestana] = useState<Pestana>('hoy')
  const [fechaElegida, setFecha] = useState<string | null>(null)
  const [comida, setComida] = useState<Comida | null>(null)
  useTema()

  const fecha = fechaElegida ?? hoy
  const ir = (p: Pestana) => {
    setPestana(p)
    window.scrollTo(0, 0)
  }

  if (perfil === undefined) return <div className="tenue flex min-h-dvh items-center justify-center">Cargando…</div>
  if (perfil === null) return <Inicio />

  return (
    <div className="mx-auto min-h-dvh max-w-md px-3 pb-28 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      {pestana === 'hoy' && (
        <Hoy
          perfil={perfil}
          fecha={fecha}
          hoy={hoy}
          hora={hora}
          onFecha={(f) => setFecha(f === hoy ? null : f)}
          onAnadir={(c) => {
            setComida(c)
            ir('anadir')
          }}
          onCompra={() => ir('compra')}
        />
      )}
      {pestana === 'anadir' && (
        <Anadir fecha={fecha} hoy={hoy} comida={comida ?? comidaPorHora(hora)} onComida={setComida} onVolver={() => ir('hoy')} />
      )}
      {pestana === 'recetas' && <Recetas perfil={perfil} hoy={hoy} comidaAhora={comidaPorHora(hora)} onCompra={() => ir('compra')} />}
      {pestana === 'compra' && (
        <>
          <button className="mb-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => ir('recetas')}>‹ Recetas</button>
          <Compra perfil={perfil} hoy={hoy} />
        </>
      )}
      {pestana === 'progreso' && (
        <Suspense fallback={<p className="tenue p-6 text-center">Cargando…</p>}>
        <Progreso
          perfil={perfil}
          hoy={hoy}
          onDia={(f) => {
            setFecha(f === hoy ? null : f)
            ir('hoy')
          }}
        />
        </Suspense>
      )}
      {pestana === 'ajustes' && <Ajustes perfil={perfil} />}

      <div className="mt-3"><EstadoDrive /></div>
      <Avisos />

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/95">
        <div className="mx-auto flex max-w-md">
          {BARRA.map((p) => {
            const activa = p === pestana || (p === 'hoy' && pestana === 'anadir') || (p === 'recetas' && pestana === 'compra')
            return (
              <button
                key={p}
                onClick={() => ir(p)}
                aria-current={activa ? 'page' : undefined}
                className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  activa ? 'text-emerald-600 dark:text-emerald-400' : 'tenue'
                }`}
              >
                <span>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d={ICONOS[p]} />
                  </svg>
                </span>
                {NOMBRES[p]}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
