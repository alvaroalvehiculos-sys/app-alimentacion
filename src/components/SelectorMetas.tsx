import type { ReactNode } from 'react'
import { enfoqueDe, MAX_METAS, METAS, sinPropio } from '../lib/metas'
import type { Meta } from '../types'

/**
 * Elegir de 1 a 3 objetivos; debajo se explica qué cambia en la app con lo elegido.
 * «Otro: los defino yo» va aparte (no cuenta para el máximo) y solo sale si se pasa `propio`:
 * lo que se pinta justo debajo de esa opción cuando está marcada (los campos para escribir las cifras).
 */
export default function SelectorMetas({ valor, onCambio, propio }: { valor: Meta[]; onCambio: (m: Meta[]) => void; propio?: ReactNode }) {
  const lleno = sinPropio(valor).length >= MAX_METAS
  const tocar = (id: Meta) =>
    onCambio(valor.includes(id) ? valor.filter((x) => x !== id) : lleno && id !== 'propio' ? valor : [...valor, id])
  const enfoque = enfoqueDe(valor)
  return (
    <div>
      <p className="tenue mb-2 text-xs">
        Toca los que quieras (como mucho {MAX_METAS}). Con eso la app decide tus calorías, tu proteína y qué platos te propone.
        {propio != null && ' Y si prefieres poner tú las cifras, marca la última: «Otro: los defino yo».'}
      </p>
      <div className="grid gap-2">
        {METAS.filter((m) => m.id !== 'propio' || propio != null).map((m) => {
          const activo = valor.includes(m.id)
          return (
            <div key={m.id}>
              <button
                aria-pressed={activo}
                disabled={!activo && lleno && m.id !== 'propio'}
                onClick={() => tocar(m.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition disabled:opacity-40 ${
                  activo ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60' : 'border-stone-300 dark:border-neutral-700'
                }`}
              >
                <span className="text-xl" aria-hidden>{m.icono}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{m.nombre}</span>
                  <span className="tenue block text-[11px] leading-tight">{m.detalle}</span>
                </span>
                <span className={`text-lg font-bold ${activo ? 'text-emerald-600' : 'text-transparent'}`} aria-hidden>✓</span>
              </button>
              {m.id === 'propio' && activo && propio}
            </div>
          )
        })}
      </div>
      {enfoque.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-xl bg-emerald-50 p-3 text-[13px] leading-snug text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-50" aria-live="polite">
          {enfoque.map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
    </div>
  )
}
