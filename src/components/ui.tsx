import { useEffect, useState, type ReactNode } from 'react'
import type { Estado } from '../lib/calculo'
import { estadoPeso, gramosEnCrudo, type EstadoPeso } from '../lib/peso'
import type { Alimento, Macros } from '../types'

export const fmt = (n: number) => Math.round(n).toLocaleString('es-ES')
export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toLocaleString('es-ES')

export const COLOR_ESTADO: Record<Estado, string> = { verde: '#10b981', ambar: '#f59e0b', rojo: '#ef4444' }
export const TEXTO_ESTADO: Record<Estado, string> = { verde: 'bien', ambar: 'corto', rojo: 'te pasas' }

export function Anillo(props: {
  valor: number
  objetivo: number
  estado: Estado
  tam: number
  grosor: number
  children?: ReactNode
  etiqueta: string
}) {
  const { valor, objetivo, estado, tam, grosor, children, etiqueta } = props
  const r = (tam - grosor) / 2
  const c = 2 * Math.PI * r
  const pct = objetivo > 0 ? Math.min(1, valor / objetivo) : 0
  return (
    <div
      className="relative shrink-0"
      style={{ width: tam, height: tam }}
      role="img"
      aria-label={`${etiqueta}: ${fmt(valor)} de ${fmt(objetivo)} (${TEXTO_ESTADO[estado]})`}
    >
      <svg width={tam} height={tam} className="-rotate-90">
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" strokeWidth={grosor} className="stroke-stone-200 dark:stroke-neutral-800" />
        <circle
          cx={tam / 2} cy={tam / 2} r={r} fill="none" strokeWidth={grosor} strokeLinecap="round"
          stroke={COLOR_ESTADO[estado]} strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset .4s ease, stroke .3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">{children}</div>
    </div>
  )
}

export function Barra(props: { etiqueta: string; valor: number; objetivo: number; unidad: string; estado: Estado }) {
  const { etiqueta, valor, objetivo, unidad, estado } = props
  const pct = objetivo > 0 ? Math.min(100, (valor / objetivo) * 100) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium">{etiqueta}</span>
        <span className="tenue tabular-nums">
          <span className="font-semibold text-stone-900 dark:text-stone-100">{fmt(valor)}</span> / {fmt(objetivo)} {unidad}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-neutral-800">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, background: COLOR_ESTADO[estado], transition: 'width .4s ease, background .3s' }}
        />
      </div>
    </div>
  )
}

/** Hoja inferior modal */
export function Hoja(props: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  useEffect(() => {
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previo
    }
  }, [])
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50" onClick={props.onCerrar}>
      <div
        role="dialog"
        aria-label={props.titulo}
        className="animar-subir max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-bold leading-snug">{props.titulo}</h2>
          <button className="btn-suave !min-h-9 !px-3" onClick={props.onCerrar} aria-label="Cerrar">✕</button>
        </div>
        {props.children}
      </div>
    </div>
  )
}

/** Campo numérico que admite estados intermedios (vacío, coma decimal) */
export function CampoNumero(props: {
  valor: number | undefined
  onCambio: (n: number | undefined) => void
  placeholder?: string
  min?: number
  max?: number
  id?: string
  className?: string
}) {
  const [texto, setTexto] = useState(props.valor == null ? '' : String(props.valor))
  useEffect(() => {
    const actual = texto === '' ? undefined : Number(texto.replace(',', '.'))
    if (actual !== props.valor) setTexto(props.valor == null ? '' : String(props.valor))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.valor])
  return (
    <input
      id={props.id}
      className={props.className ?? 'campo'}
      inputMode="decimal"
      placeholder={props.placeholder}
      value={texto}
      onChange={(e) => {
        const t = e.target.value
        if (!/^\d*[.,]?\d*$/.test(t)) return
        setTexto(t)
        if (t === '' || t === '.' || t === ',') return props.onCambio(undefined)
        let n = Number(t.replace(',', '.'))
        if (props.max != null) n = Math.min(props.max, n)
        if (props.min != null && n < props.min) return props.onCambio(undefined)
        props.onCambio(n)
      }}
    />
  )
}

export function MacrosLinea({ m, className = '' }: { m: Macros; className?: string }) {
  return (
    <p className={`tabular-nums text-xs ${className}`}>
      <span className="font-semibold">{fmt(m.kcal)} kcal</span>
      <span className="tenue"> · </span>
      <span className="font-semibold text-emerald-700 dark:text-emerald-400">P {fmt(m.prot)} g</span>
      <span className="tenue"> · HC {fmt(m.hc)} · G {fmt(m.grasa)} · Fibra {fmt(m.fibra)}</span>
    </p>
  )
}

const CLASE_PESO: Record<EstadoPeso, string> = {
  crudo: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  hecho: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
}

/** Etiqueta «crudo» / «hecho»: cómo hay que pesar ese alimento. No pinta nada si da igual. */
export function Peso({ id, largo = false }: { id: string; largo?: boolean }) {
  const e = estadoPeso(id)
  if (!e) return null
  return <span className={`chip ${CLASE_PESO[e]}`}>{largo ? (e === 'crudo' ? 'Se pesa en crudo' : 'Se pesa ya cocinado') : e}</span>
}

/** Ingredientes de un plato, cada uno con su etiqueta crudo/hecho y, si va hecho, lo que es en crudo */
export function Ingredientes({ items, mapa, className = '' }: { items: { alimento: string; gramos: number }[]; mapa: Map<string, Alimento>; className?: string }) {
  return (
    <ul className={`space-y-1 ${className}`}>
      {items.map((it) => {
        const a = mapa.get(it.alimento)
        const crudo = gramosEnCrudo(it.alimento, it.gramos)
        return (
          <li key={it.alimento} className="flex items-baseline justify-between gap-3">
            <span>
              {a ? a.nombre.replace(/\s*\(en crudo\)/, '') : it.alimento} <Peso id={it.alimento} />
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <b>{a?.unidad ? `${(Math.round((it.gramos / a.racion.gramos) * 2) / 2 || 0.5).toLocaleString('es-ES')} ud.` : `${it.gramos} g`}</b>
              {crudo != null && <span className="tenue block text-[11px] leading-tight">≈ {crudo} g en crudo</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function Etiquetas({ a }: { a: Pick<Alimento, 'altaProteina' | 'amigableDigestion' | 'puedeHinchar'> & { id?: string } }) {
  return (
    <>
      {a.id && <Peso id={a.id} largo />}
      {a.altaProteina && <span className="chip bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">Alta proteína</span>}
      {a.amigableDigestion && <span className="chip bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">Digestivo</span>}
      {a.puedeHinchar && <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">Puede hinchar</span>}
    </>
  )
}

/** Avisos breves: avisar('texto') desde cualquier sitio */
export function avisar(texto: string) {
  window.dispatchEvent(new CustomEvent('aviso', { detail: texto }))
}

export function Avisos() {
  const [texto, setTexto] = useState<string | null>(null)
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    const oir = (e: Event) => {
      setTexto((e as CustomEvent<string>).detail)
      clearTimeout(id)
      id = setTimeout(() => setTexto(null), 2200)
    }
    window.addEventListener('aviso', oir)
    return () => {
      window.removeEventListener('aviso', oir)
      clearTimeout(id)
    }
  }, [])
  if (!texto) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4" role="status">
      <div className="animar-subir rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-stone-100 dark:text-stone-900">
        {texto}
      </div>
    </div>
  )
}

/** Indicador de la copia en Drive (solo en la versión de Apps Script) */
export function EstadoDrive() {
  const [e, setE] = useState<'ok' | 'guardando' | 'error' | null>(null)
  useEffect(() => {
    const oir = (ev: Event) => setE((ev as CustomEvent<'ok' | 'guardando' | 'error'>).detail)
    window.addEventListener('sync', oir)
    return () => window.removeEventListener('sync', oir)
  }, [])
  if (!e) return null
  const texto = { ok: '✓ Guardado en Drive', guardando: 'Guardando en Drive…', error: '⚠ Sin conexión con Drive: se reintentará' }[e]
  return (
    <p className={`px-1 text-center text-[11px] ${e === 'error' ? 'font-semibold text-amber-700 dark:text-amber-400' : 'tenue'}`} role="status">
      {texto}
    </p>
  )
}

export function Segmentos<T extends string>(props: {
  opciones: { valor: T; texto: string }[]
  valor: T
  onCambio: (v: T) => void
  etiqueta: string
}) {
  return (
    <div className="flex rounded-xl bg-stone-200/70 p-1 dark:bg-neutral-800" role="group" aria-label={props.etiqueta}>
      {props.opciones.map((o) => (
        <button
          key={o.valor}
          aria-pressed={o.valor === props.valor}
          onClick={() => props.onCambio(o.valor)}
          className={`min-h-9 flex-1 rounded-lg px-2 text-sm font-medium transition ${
            o.valor === props.valor ? 'bg-white shadow-sm dark:bg-neutral-600' : 'tenue'
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  )
}
