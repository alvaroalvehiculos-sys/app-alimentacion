import { enfoqueDe, MAX_METAS, METAS } from '../lib/metas'
import type { Meta } from '../types'

/** Elegir de 1 a 3 objetivos; debajo se explica qué cambia en la app con lo elegido */
export default function SelectorMetas({ valor, onCambio }: { valor: Meta[]; onCambio: (m: Meta[]) => void }) {
  const lleno = valor.length >= MAX_METAS
  const tocar = (id: Meta) => onCambio(valor.includes(id) ? valor.filter((x) => x !== id) : lleno ? valor : [...valor, id])
  const enfoque = enfoqueDe(valor)
  return (
    <div>
      <p className="tenue mb-2 text-xs">Elige 2 o 3 (como mucho {MAX_METAS}). Con eso la app decide tus calorías, tu proteína y qué platos te propone.</p>
      <div className="grid gap-2">
        {METAS.map((m) => {
          const activo = valor.includes(m.id)
          return (
            <button
              key={m.id}
              aria-pressed={activo}
              disabled={!activo && lleno}
              onClick={() => tocar(m.id)}
              className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition disabled:opacity-40 ${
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
