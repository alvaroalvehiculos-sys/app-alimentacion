import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import Grafica from '../components/Grafica'
import { avisar, CampoNumero, fmt, fmt1, Segmentos } from '../components/ui'
import { db } from '../db'
import { useCatalogo, useModoObjetivos, useOscuro, usePlanActivo } from '../hooks'
import { cumplimientoDia, objetivosDelDia, totalRegistros, type Cumplimiento } from '../lib/calculo'
import { aFecha, aISO, fechaCorta, ultimosDias } from '../lib/fechas'
import { objetivosDeFecha } from '../lib/plan'
import { resumenSemana } from '../lib/resumen'
import { analizarHinchazon } from '../lib/hinchazon'
import { UMBRAL_HINCHAZON } from '../lib/recomendaciones'
import type { Macros, Perfil, Registro } from '../types'

const CLASE_DIA: Record<Cumplimiento, string> = {
  verde: 'bg-emerald-500 text-white',
  ambar: 'bg-amber-400 text-amber-950',
  rojo: 'bg-red-500 text-white',
  vacio: 'bg-stone-100 text-stone-500 dark:bg-neutral-800 dark:text-stone-400',
}
const SIMBOLO_DIA: Record<Cumplimiento, string> = { verde: '✓', ambar: '~', rojo: '✕', vacio: '' }

export default function Progreso({ perfil, hoy, onDia }: { perfil: Perfil; hoy: string; onDia: (f: string) => void }) {
  const registros = useLiveQuery(() => db.registros.toArray(), []) ?? []
  const dias = useLiveQuery(() => db.dias.toArray(), []) ?? []
  const pesos = useLiveQuery(() => db.pesos.orderBy('fecha').toArray(), []) ?? []
  const [rango, setRango] = useState<'7' | '30'>('7')
  const oscuro = useOscuro()

  const totales = useMemo(() => {
    const grupos = new Map<string, Registro[]>()
    for (const r of registros) {
      if (!grupos.has(r.fecha)) grupos.set(r.fecha, [])
      grupos.get(r.fecha)!.push(r)
    }
    return new Map<string, Macros>([...grupos].map(([f, rs]) => [f, totalRegistros(rs)]))
  }, [registros])
  const diaPorFecha = useMemo(() => new Map(dias.map((d) => [d.fecha, d])), [dias])
  const objBase = useMemo(() => objetivosDelDia(perfil), [perfil])
  const { mapa } = useCatalogo()
  const planActivo = usePlanActivo()
  const modo = useModoObjetivos()
  const resumen = useMemo(() => {
    const objetivo = (f: string) => objetivosDeFecha(perfil, f, diaPorFecha.get(f)?.entreno, mapa, planActivo, modo)
    return { objetivo, semana: resumenSemana({ fechas: ultimosDias(hoy, 7), totales, objetivo, dias: diaPorFecha, pesos }) }
  }, [perfil, hoy, totales, diaPorFecha, pesos, mapa, planActivo, modo])
  const sem = resumen.semana
  const signo = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt1(Math.abs(n))}`

  const serie = useMemo(
    () => ultimosDias(hoy, Number(rango)).map((f) => ({
      fecha: f,
      dia: aFecha(f).toLocaleDateString('es-ES', rango === '7' ? { weekday: 'short' } : { day: 'numeric' }),
      prot: Math.round(totales.get(f)?.prot ?? 0),
      kcal: Math.round(totales.get(f)?.kcal ?? 0),
    })),
    [hoy, rango, totales],
  )
  // La línea de objetivo es la media de los objetivos de esos días (plan, entreno…), no solo la del perfil
  const objGraf = (k: 'prot' | 'kcal') => (serie.length ? Math.round(serie.reduce((s, d) => s + resumen.objetivo(d.fecha)[k], 0) / serie.length) : objBase[k])
  const conDatos = serie.filter((d) => d.kcal > 0)
  const media = (k: 'prot' | 'kcal') => (conDatos.length ? conDatos.reduce((s, d) => s + d[k], 0) / conDatos.length : 0)

  const analisis = useMemo(() => analizarHinchazon(dias, registros), [dias, registros])

  const grafBarras = (clave: 'prot' | 'kcal', objetivo: number, unidad: string, nombre: string) => (
    <Grafica
      tipo="barras" nombre={`${nombre} por día, últimos ${rango} días, objetivo ${fmt(objetivo)} ${unidad}`} unidad={unidad} objetivo={objetivo} oscuro={oscuro}
      datos={serie.map((d) => ({ etiqueta: d.dia, titulo: fechaCorta(d.fecha), valor: d[clave] }))}
    />
  )

  const puntosPeso = pesos.slice(rango === '7' ? -10 : -40)
  const puntosCintura = puntosPeso.filter((p) => p.cintura != null)
  const grafLinea = (datos: typeof puntosPeso, clave: 'peso' | 'cintura', unidad: string, nombre: string) => (
    <Grafica
      tipo="linea" nombre={`Evolución de ${nombre.toLowerCase()}`} unidad={unidad} oscuro={oscuro} alto={150}
      datos={datos.map((p) => ({ etiqueta: fechaCorta(p.fecha), titulo: fechaCorta(p.fecha), valor: p[clave] ?? 0 }))}
    />
  )

  return (
    <div className="space-y-3">
      <header className="px-1">
        <h1 className="text-lg font-extrabold leading-tight">Historial y progreso</h1>
      </header>

      <section className="tarjeta" aria-label="Resumen de la semana">
        <h2 className="font-bold">Tu semana</h2>
        <p className="tenue text-xs">Últimos 7 días · {sem.diasApuntados} con comidas apuntadas</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          {[
            ['Proteína media', sem.diasApuntados ? `${fmt(sem.protMedia)} g` : '—', `objetivo ${fmt(sem.protObjetivo)} g`],
            ['Calorías medias', sem.diasApuntados ? fmt(sem.kcalMedia) : '—', `objetivo ${fmt(sem.kcalObjetivo)} kcal`],
            ['Peso', sem.cambioPeso == null ? '—' : `${signo(sem.cambioPeso)} kg`, sem.cambioPeso == null ? 'pésate cada semana' : 'frente a la semana anterior'],
            ['Cintura', sem.cambioCintura == null ? '—' : `${signo(sem.cambioCintura)} cm`, sem.cambioCintura == null ? 'mídela al pesarte' : 'frente a la semana anterior'],
          ].map(([titulo, valor, pie]) => (
            <div key={titulo} className="rounded-xl bg-stone-100 p-2.5 dark:bg-neutral-800">
              <p className="tenue text-[11px] font-medium">{titulo}</p>
              <p className="text-xl font-extrabold tabular-nums leading-tight">{valor}</p>
              <p className="tenue text-[11px]">{pie}</p>
            </div>
          ))}
        </div>
        <ul className="mt-3 space-y-1.5 text-sm leading-snug">
          {sem.frases.map((f) => (
            <li key={f} className="flex gap-2"><span className="text-emerald-600 dark:text-emerald-400" aria-hidden>→</span><span>{f}</span></li>
          ))}
        </ul>
      </section>

      <Calendario hoy={hoy} onDia={onDia} estado={(f) => {
        const t = totales.get(f)
        return t ? cumplimientoDia(t, resumen.objetivo(f)) : 'vacio'
      }} hinchado={(f) => (diaPorFecha.get(f)?.hinchazon ?? 0) >= UMBRAL_HINCHAZON} />

      <Segmentos
        etiqueta="Periodo de las gráficas"
        valor={rango}
        onCambio={setRango}
        opciones={[{ valor: '7', texto: 'Semana' }, { valor: '30', texto: 'Mes' }]}
      />

      <section className="tarjeta">
        <h2 className="font-bold">Proteína diaria</h2>
        <p className="tenue mb-2 text-xs">
          Media de los días apuntados: <b className="text-stone-900 dark:text-stone-100">{fmt(media('prot'))} g</b> · objetivo {objGraf('prot')} g (línea discontinua)
        </p>
        {grafBarras('prot', objGraf('prot'), 'g', 'Proteína')}
      </section>

      <section className="tarjeta">
        <h2 className="font-bold">Calorías diarias</h2>
        <p className="tenue mb-2 text-xs">
          Media de los días apuntados: <b className="text-stone-900 dark:text-stone-100">{fmt(media('kcal'))} kcal</b> · objetivo {fmt(objGraf('kcal'))} kcal (línea discontinua)
        </p>
        {grafBarras('kcal', objGraf('kcal'), 'kcal', 'Calorías')}
      </section>

      <section className="tarjeta space-y-3">
        <div>
          <h2 className="font-bold">Peso y cintura</h2>
          <p className="tenue text-xs">Pésate siempre igual (en ayunas, mismo día de la semana). La cintura es lo que mejor refleja la grasa abdominal.</p>
        </div>
        <FormularioPeso hoy={hoy} pesoActual={pesos.at(-1)?.peso ?? perfil.peso} />
        {puntosPeso.length >= 2 ? (
          <>
            <h3 className="text-sm font-semibold">Peso (kg)</h3>
            {grafLinea(puntosPeso, 'peso', 'kg', 'Peso')}
          </>
        ) : (
          <p className="tenue text-sm">Con dos registros o más verás aquí tu evolución.</p>
        )}
        {puntosCintura.length >= 2 && (
          <>
            <h3 className="text-sm font-semibold">Cintura (cm)</h3>
            {grafLinea(puntosCintura, 'cintura', 'cm', 'Cintura')}
          </>
        )}
        {pesos.length > 0 && (
          <ul className="divide-y divide-stone-200 text-sm dark:divide-neutral-800">
            {[...pesos].reverse().slice(0, 6).map((p) => (
              <li key={p.fecha} className="flex items-center justify-between py-1">
                <span className="tenue">{fechaCorta(p.fecha)}</span>
                <span className="tabular-nums">
                  <b>{fmt1(p.peso)} kg</b>{p.cintura != null && ` · ${fmt1(p.cintura)} cm`}
                  <button className="tenue ml-2 min-h-9 w-8" onClick={() => db.pesos.delete(p.fecha)} aria-label={`Borrar registro del ${fechaCorta(p.fecha)}`}>✕</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="tarjeta">
        <h2 className="font-bold">Hinchazón contra alimentos</h2>
        <p className="tenue text-xs">
          Qué aparece más en tus días de hinchazón alta (4–5), mirando lo comido ese día y el anterior.{' '}
          <b>Es orientativo:</b> una coincidencia no demuestra que ese alimento sea la causa.
        </p>
        {analisis.diasAltos === 0 ? (
          <p className="tenue mt-3 text-sm">
            Aún no has marcado ningún día con hinchazón alta. Puntúa tu hinchazón cada día en «Hoy» y aquí irán saliendo los patrones.
          </p>
        ) : analisis.alimentos.length === 0 ? (
          <p className="tenue mt-3 text-sm">
            Llevas {analisis.diasAltos} día(s) con hinchazón alta, pero ningún alimento destaca todavía frente al resto de días.
          </p>
        ) : (
          <>
            <p className="mt-3 text-xs">
              <b>{analisis.diasAltos}</b> día(s) con hinchazón alta · <b>{analisis.diasOtros}</b> día(s) puntuados sin ella
            </p>
            <ul className="mt-2 space-y-2.5">
              {analisis.alimentos.map((f) => (
                <li key={f.alimentoId}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{f.nombre}</span>
                    <span className="tenue shrink-0 tabular-nums text-xs">
                      {f.enAltos} de {analisis.diasAltos} días malos · {f.enOtros} de {analisis.diasOtros} del resto
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-neutral-800">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${f.pctAltos * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

function Calendario(props: {
  hoy: string
  onDia: (f: string) => void
  estado: (f: string) => Cumplimiento
  hinchado: (f: string) => boolean
}) {
  const [mes, setMes] = useState(() => {
    const d = aFecha(props.hoy)
    return { a: d.getFullYear(), m: d.getMonth() }
  })
  const primero = new Date(mes.a, mes.m, 1)
  const nDias = new Date(mes.a, mes.m + 1, 0).getDate()
  const hueco = (primero.getDay() + 6) % 7 // lunes primero
  const mover = (d: number) => {
    const n = new Date(mes.a, mes.m + d, 1)
    setMes({ a: n.getFullYear(), m: n.getMonth() })
  }
  const titulo = primero.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
  return (
    <section className="tarjeta">
      <div className="mb-2 flex items-center justify-between">
        <button className="btn-suave w-10 !px-0 text-lg" onClick={() => mover(-1)} aria-label="Mes anterior">‹</button>
        <h2 className="font-bold first-letter:uppercase">{titulo}</h2>
        <button className="btn-suave w-10 !px-0 text-lg" onClick={() => mover(1)} aria-label="Mes siguiente">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <span key={d} className="tenue text-[11px] font-medium">{d}</span>
        ))}
        {Array.from({ length: hueco }, (_, i) => <span key={`h${i}`} />)}
        {Array.from({ length: nDias }, (_, i) => {
          const f = aISO(new Date(mes.a, mes.m, i + 1))
          const futuro = f > props.hoy
          const e = futuro ? 'vacio' : props.estado(f)
          const hinchado = !futuro && props.hinchado(f)
          return (
            <button
              key={f}
              disabled={futuro}
              onClick={() => props.onDia(f)}
              aria-label={`${fechaCorta(f)}: ${e === 'vacio' ? 'sin datos' : e === 'verde' ? 'proteína y calorías cumplidas' : e === 'ambar' ? 'cumplido a medias' : 'no cumplido'}${hinchado ? ', hinchazón alta' : ''}`}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-semibold leading-none disabled:opacity-40 ${CLASE_DIA[e]} ${
                f === props.hoy ? 'ring-2 ring-stone-900 ring-offset-1 ring-offset-white dark:ring-white dark:ring-offset-neutral-900' : ''
              }`}
            >
              {i + 1}
              <span className="mt-0.5 h-2.5 text-[10px] font-normal">{SIMBOLO_DIA[e]}</span>
              {hinchado && <i className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-fuchsia-600 ring-1 ring-white" />}
            </button>
          )
        })}
      </div>
      <p className="tenue mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-emerald-500" />✓ proteína y kcal</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber-400" />~ solo una</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-red-500" />✕ ninguna</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-fuchsia-600" />hinchazón alta</span>
      </p>
      <p className="tenue mt-1 text-[11px]">Toca un día para verlo o corregirlo.</p>
    </section>
  )
}

function FormularioPeso({ hoy, pesoActual }: { hoy: string; pesoActual: number }) {
  const [fecha, setFecha] = useState(hoy)
  const [peso, setPeso] = useState<number | undefined>()
  const [cintura, setCintura] = useState<number | undefined>()
  return (
    <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2">
      <div className="col-span-4">
        <label className="etiqueta" htmlFor="peso-fecha">Fecha</label>
        <input id="peso-fecha" type="date" className="campo" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value || hoy)} />
      </div>
      <div className="col-span-2 sm:col-span-1">
        <label className="etiqueta" htmlFor="peso-kg">Peso (kg)</label>
        <CampoNumero id="peso-kg" valor={peso} onCambio={setPeso} placeholder={String(pesoActual)} max={400} />
      </div>
      <div className="col-span-2 sm:col-span-1">
        <label className="etiqueta" htmlFor="peso-cintura">Cintura (cm), opcional</label>
        <CampoNumero id="peso-cintura" valor={cintura} onCambio={setCintura} placeholder="—" max={300} />
      </div>
      <button
        className="btn-primario col-span-4"
        disabled={!peso}
        onClick={async () => {
          if (!peso) return
          // Corregir solo el peso no borra la cintura que ya tenía ese día
          const antes = await db.pesos.get(fecha)
          await db.pesos.put({ ...antes, fecha, peso, ...(cintura ? { cintura } : {}) })
          setPeso(undefined)
          setCintura(undefined)
          avisar('Peso guardado')
        }}
      >
        Guardar peso
      </button>
    </div>
  )
}
