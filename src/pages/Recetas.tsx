import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { avisar, fmt } from '../components/ui'
import { PLATOS } from '../data/platos'
import { apuntar, apuntarVarios, db } from '../db'
import { useCatalogo, useGustos } from '../hooks'
import { objetivosDelDia } from '../lib/calculo'
import { escalarPlato, filtrarPlatos, metaComida, type PlatoEscalado } from '../lib/recomendaciones'
import { COMIDAS, NOMBRE_COMIDA, type Comida, type Perfil } from '../types'
import { PlatoCasero } from './Anadir'
import { HojaReceta, ICONO_COMIDA } from './Hoy'

/** Recetas: las propuestas por la app (con sus cantidades ya ajustadas a tus objetivos) y las tuyas */
export default function Recetas(props: { perfil: Perfil; hoy: string; comidaAhora: Comida; onCompra: () => void }) {
  const { perfil, hoy } = props
  const { lista, mapa } = useCatalogo()
  const gustos = useGustos()
  const [comida, setComida] = useState<Comida>(props.comidaAhora)
  const [todas, setTodas] = useState(false)
  const [abierta, setAbierta] = useState<PlatoEscalado | null>(null)
  const [creando, setCreando] = useState(false)
  const propios = useLiveQuery(() => db.propios.toArray(), []) ?? []
  const obj = useMemo(() => objetivosDelDia(perfil), [perfil])
  const recetas = useMemo(() => {
    const deMisGustos = new Set(filtrarPlatos(PLATOS, gustos).map((p) => p.id))
    return PLATOS.filter((p) => p.comida === comida && (todas || deMisGustos.has(p.id))).map((p) => escalarPlato(p, metaComida(comida, obj), mapa))
  }, [comida, todas, gustos, obj, mapa])
  const ocultas = PLATOS.filter((p) => p.comida === comida).length - recetas.length

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between gap-2 px-1">
        <h1 className="text-lg font-extrabold leading-tight">Recetas</h1>
        <button className="btn-suave" onClick={props.onCompra}>🛒 Lista de la compra</button>
      </header>

      <section className="tarjeta">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">⭐ Mis recetas</h2>
          <button className="btn-primario !min-h-9 !px-3 text-sm" onClick={() => setCreando(true)}>+ Nueva</button>
        </div>
        {propios.length === 0 ? (
          <p className="tenue mt-1 text-sm">Aún no tienes ninguna. Toca «+ Nueva», dime qué lleva y te calculo la porción.</p>
        ) : (
          <ul className="mt-1 divide-y divide-stone-200 dark:divide-neutral-800" data-mias>
            {propios.map((a) => (
              <li key={a.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug">{a.nombre}</span>
                  <span className="tenue block tabular-nums text-xs">
                    {a.racion.nombre} · {fmt((a.kcal * a.racion.gramos) / 100)} kcal ·{' '}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">P {fmt((a.prot * a.racion.gramos) / 100)} g</span>
                  </span>
                </span>
                <button
                  className="tenue min-h-11 w-8 text-lg"
                  aria-label={`Borrar ${a.nombre}`}
                  onClick={async () => {
                    if (!confirm(`¿Borrar «${a.nombre}» de tus recetas? Lo ya apuntado se conserva.`)) return
                    await db.propios.delete(a.id)
                    await db.favoritos.delete(a.id)
                  }}
                >
                  ✕
                </button>
                <button
                  className="btn-suave !min-h-9 !px-3 text-sm"
                  aria-label={`Apuntar hoy ${a.nombre}`}
                  onClick={async () => {
                    await apuntar(hoy, props.comidaAhora, a, a.racion.gramos)
                    avisar(`${a.nombre}: apuntado en ${NOMBRE_COMIDA[props.comidaAhora].toLowerCase()}`)
                  }}
                >
                  ✓ Hoy
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta">
        <h2 className="font-bold">🍳 Recetas propuestas</h2>
        <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl bg-stone-200/70 p-1 dark:bg-neutral-800" role="group" aria-label="Tipo de comida">
          {COMIDAS.map((c) => (
            <button
              key={c}
              aria-pressed={c === comida}
              aria-label={NOMBRE_COMIDA[c]}
              onClick={() => setComida(c)}
              className={`min-h-12 rounded-lg text-[11px] font-medium leading-tight ${c === comida ? 'bg-white shadow-sm dark:bg-neutral-600' : 'tenue'}`}
            >
              <span className="block text-lg leading-none" aria-hidden>{ICONO_COMIDA[c]}</span>
              {NOMBRE_COMIDA[c]}
            </button>
          ))}
        </div>
        <ul className="mt-1 divide-y divide-stone-200 dark:divide-neutral-800" data-propuestas>
          {recetas.map((r) => (
            <li key={r.plato.id}>
              <button className="flex min-h-14 w-full items-center gap-2 py-2 text-left" onClick={() => setAbierta(r)}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug">{r.plato.nombre}</span>
                  <span className="tenue block tabular-nums text-xs">
                    ⏱ {r.plato.minutos ?? 5} min · {fmt(r.macros.kcal)} kcal ·{' '}
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">P {fmt(r.macros.prot)} g</span>
                  </span>
                </span>
                <span className="tenue text-xl" aria-hidden>›</span>
              </button>
            </li>
          ))}
        </ul>
        {(ocultas > 0 || todas) && (
          <button className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => setTodas(!todas)}>
            {todas ? 'Ver solo las de mis gustos' : `Ver también las ${ocultas} que no encajan con mis gustos`}
          </button>
        )}
      </section>

      {abierta && (
        <HojaReceta
          rec={abierta}
          mapa={mapa}
          onCerrar={() => setAbierta(null)}
          onComer={async () => {
            await apuntarVarios(hoy, abierta.plato.comida, abierta.items, mapa)
            avisar(`Apuntado en ${NOMBRE_COMIDA[abierta.plato.comida].toLowerCase()} de hoy`)
            setAbierta(null)
          }}
        />
      )}
      {creando && (
        <PlatoCasero
          lista={lista}
          mapa={mapa}
          onCerrar={() => setCreando(false)}
          onCreado={() => {
            setCreando(false)
            avisar('Receta guardada en «Mis recetas»')
          }}
        />
      )}
    </div>
  )
}
