import { useRef, useState } from 'react'
import { macrosDe } from '../lib/calculo'
import type { Alimento, Macros } from '../types'
import { Etiquetas, fmt, fmt1, Hoja, Segmentos } from './ui'

/** Elegir cantidad (en raciones o en gramos) con los macros calculados al momento */
export default function HojaAlimento(props: {
  nombre: string
  por100: Macros
  racion?: Alimento['racion']
  etiquetas?: Pick<Alimento, 'altaProteina' | 'amigableDigestion' | 'puedeHinchar'>
  gramosIniciales?: number
  textoBoton: string
  onGuardar: (gramos: number) => void
  onBorrar?: () => void
  textoBorrar?: string
  onCerrar: () => void
  favorito?: boolean
  onFavorito?: () => void
  noMeGusta?: boolean
  onNoMeGusta?: () => void
}) {
  const { racion } = props
  const [modo, setModo] = useState<'raciones' | 'gramos'>(racion && props.gramosIniciales == null ? 'raciones' : 'gramos')
  const [texto, setTexto] = useState(props.gramosIniciales != null ? String(props.gramosIniciales) : racion ? '1' : '100')
  const cantidad = Number(texto.replace(',', '.')) || 0
  const gramos = modo === 'raciones' && racion ? cantidad * racion.gramos : cantidad
  const m = macrosDe(props.por100, gramos)
  // «1 filete», «1 huevo», «1 lata»…: se cuenta de uno en uno
  const contable = !!racion && /^1 /.test(racion.nombre)
  const cosa = contable ? racion!.nombre.slice(2) : ''
  const paso = modo === 'raciones' ? (contable ? 1 : 0.5) : 10

  const previo = useRef<{ texto: string; generado: string } | null>(null)
  const cambiarModo = (nuevo: 'raciones' | 'gramos') => {
    if (nuevo === modo || !racion) return
    // Ir y volver sin tocar la cantidad deja exactamente la que había (130 g no pasa a ser 150 g)
    const convertido = nuevo === 'gramos' ? String(Math.round(gramos)) : String(Math.round((gramos / racion.gramos) * 2) / 2 || 0.5)
    const vuelta = previo.current?.generado === texto ? previo.current.texto : convertido
    previo.current = { texto, generado: vuelta }
    setTexto(vuelta)
    setModo(nuevo)
  }
  const mover = (d: number) => setTexto(String(Math.max(0, Math.round((cantidad + d) * 100) / 100)))

  return (
    <Hoja titulo={props.nombre} onCerrar={props.onCerrar}>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {props.etiquetas && <Etiquetas a={props.etiquetas} />}
        <span className="tenue text-xs">
          Por 100 g: {fmt(props.por100.kcal)} kcal · P {fmt1(props.por100.prot)} g
        </span>
      </div>

      {racion && (
        <Segmentos
          etiqueta="Unidad de la cantidad"
          valor={modo}
          onCambio={cambiarModo}
          opciones={[
            { valor: 'raciones', texto: `${contable ? 'Unidades' : 'Raciones'} (${racion.nombre} = ${racion.gramos} g)` },
            { valor: 'gramos', texto: 'Gramos' },
          ]}
        />
      )}

      <div className="mt-3 flex items-center gap-2">
        <button className="btn-suave !min-h-14 w-14 text-2xl" onClick={() => mover(-paso)} aria-label="Menos">{contable && modo === 'raciones' ? '−1' : '−'}</button>
        <div className="relative flex-1">
          <input
            className="campo !min-h-14 text-center text-2xl font-bold tabular-nums"
            inputMode="decimal"
            aria-label="Cantidad"
            value={texto}
            onFocus={(e) => e.target.select()}
            onChange={(e) => /^\d*[.,]?\d*$/.test(e.target.value) && setTexto(e.target.value)}
          />
          <span className="tenue pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm">
            {modo === 'raciones' ? (contable ? 'ud.' : 'rac.') : 'g'}
          </span>
        </div>
        <button className="btn-suave !min-h-14 w-14 text-2xl" onClick={() => mover(paso)} aria-label="Más">{contable && modo === 'raciones' ? '+1' : '+'}</button>
      </div>
      {modo === 'raciones' && <p className="tenue mt-1 text-center text-xs">{contable ? `${texto || 0} × ${cosa} ` : ''}= {fmt(gramos)} g</p>}
      {modo === 'raciones' && contable && (
        <div className="mt-2 flex gap-1.5" role="group" aria-label="Cuántas unidades">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              aria-pressed={cantidad === n}
              onClick={() => setTexto(String(n))}
              className={`min-h-11 flex-1 rounded-lg text-base font-bold ${cantidad === n ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-neutral-800'}`}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-5 gap-1.5 text-center">
        {(
          [
            ['kcal', fmt(m.kcal), ''],
            ['Proteína', fmt1(m.prot), 'g'],
            ['Hidratos', fmt1(m.hc), 'g'],
            ['Grasas', fmt1(m.grasa), 'g'],
            ['Fibra', fmt1(m.fibra), 'g'],
          ] as const
        ).map(([nombre, valor, u], i) => (
          <div key={nombre} className={`rounded-xl px-1 py-2 ${i === 1 ? 'bg-emerald-100 dark:bg-emerald-950' : 'bg-stone-100 dark:bg-neutral-800'}`}>
            <div className="text-base font-bold tabular-nums">{valor}<span className="text-xs font-normal">{u && ` ${u}`}</span></div>
            <div className="tenue text-[10px]">{nombre}</div>
          </div>
        ))}
      </div>

      {props.onNoMeGusta && (
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={!!props.noMeGusta} onChange={props.onNoMeGusta} />
          No me gusta: que no salga en las recomendaciones
        </label>
      )}

      <div className="mt-5 flex gap-2">
        {props.onFavorito && (
          <button
            className="btn-suave w-12 text-xl"
            onClick={props.onFavorito}
            aria-pressed={!!props.favorito}
            aria-label={props.favorito ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          >
            {props.favorito ? '★' : '☆'}
          </button>
        )}
        {props.onBorrar && (
          <button className="btn-peligro" onClick={props.onBorrar}>{props.textoBorrar ?? 'Borrar'}</button>
        )}
        <button className="btn-primario !min-h-12 flex-1 text-base" disabled={!(gramos > 0)} onClick={() => props.onGuardar(Math.round(gramos * 10) / 10)}>
          {props.textoBoton}
        </button>
      </div>
    </Hoja>
  )
}
