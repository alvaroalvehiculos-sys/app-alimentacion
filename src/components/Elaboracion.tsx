import type { ReactNode } from 'react'
import type { Elaboracion } from '../data/elaboraciones'

/** Una elaboración base desplegable: pasos numerados, claves para que salga bien y cómo guardarla */
export default function FichaElaboracion({ e, abierta, children }: { e: Elaboracion; abierta?: boolean; children?: ReactNode }) {
  return (
    <details className="rounded-xl bg-emerald-50 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-50" open={abierta}>
      <summary className="cursor-pointer list-none p-3 [&::-webkit-details-marker]:hidden">
        <span className="block text-sm font-bold">📖 {e.nombre}</span>
        <span className="block text-xs opacity-80">{e.resumen} <span className="underline">Ver pasos</span></span>
      </summary>
      <div className="space-y-3 px-3 pb-3 text-sm leading-snug">
        <ol className="space-y-2">
          {e.pasos.map((p, i) => (
            <li key={i} className="flex gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
        <ul className="list-disc space-y-1 pl-5 text-[13px]">
          {e.claves.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <p className="text-[13px]"><b>Para guardarlo:</b> {e.guardar}</p>
        {children}
      </div>
    </details>
  )
}
