import { ELABORACIONES } from '../data/elaboraciones'
import FichaElaboracion from '../components/Elaboracion'
import { lazy, Suspense, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import HojaAlimento from '../components/HojaAlimento'
import { avisar, CampoNumero, Etiquetas, fmt, fmt1, Hoja, MacrosLinea } from '../components/ui'
import { esAltaProteina } from '../data/alimentos'
import { estimarCasero } from '../data/caseros'
import { apuntar, apuntarVarios, db } from '../db'
import { guardarGustos, useCatalogo, useGustos } from '../hooks'
import { platoCasero } from '../lib/casero'
import { fechaCorta } from '../lib/fechas'
import { macrosItems } from '../lib/recomendaciones'
import { COMIDAS, NOMBRE_COMIDA, type Alimento, type Comida, type ItemPlato } from '../types'

// El lector de códigos de barras pesa lo suyo: solo se carga al abrirlo
const Escaner = lazy(() => import('../components/Escaner'))

export const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function Anadir(props: {
  fecha: string
  hoy: string
  comida: Comida
  onComida: (c: Comida) => void
  onVolver: () => void
}) {
  const { fecha, comida } = props
  const { lista, mapa } = useCatalogo()
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState<Alimento | null>(null)
  const [creando, setCreando] = useState(false)
  const [cocinando, setCocinando] = useState(false)
  const [comoSeHace, setComoSeHace] = useState(false)
  const [escaneando, setEscaneando] = useState(false)
  const gustos = useGustos()
  const alternarGusto = (id: string) =>
    guardarGustos({ ...gustos, noMeGusta: gustos.noMeGusta.includes(id) ? gustos.noMeGusta.filter((x) => x !== id) : [...gustos.noMeGusta, id] })

  const favoritos = useLiveQuery(() => db.favoritos.toArray(), []) ?? []
  const habituales = useLiveQuery(() => db.habituales.toArray(), []) ?? []
  const ultimos = useLiveQuery(() => db.registros.orderBy('ts').reverse().limit(150).toArray(), []) ?? []

  const idsFav = useMemo(() => new Set(favoritos.map((f) => f.alimentoId)), [favoritos])
  const recientes = useMemo(() => {
    const vistos = new Map<string, number>()
    for (const r of ultimos) if (!vistos.has(r.alimentoId)) vistos.set(r.alimentoId, r.gramos)
    return [...vistos.entries()].flatMap(([id, gramos]) => {
      const a = mapa.get(id)
      return a ? [{ a, gramos }] : []
    }).slice(0, 8)
  }, [ultimos, mapa])

  const q = normalizar(busqueda.trim())
  const resultados = useMemo(() => {
    if (!q) return lista
    const palabras = q.split(/\s+/)
    return lista
      .filter((a) => {
        const n = normalizar(a.nombre)
        return palabras.every((p) => n.includes(p))
      })
      .sort((a, b) => Number(normalizar(b.nombre).startsWith(q)) - Number(normalizar(a.nombre).startsWith(q)))
  }, [q, lista])

  // Lo que ya hay apuntado en esta comida: para marcarlo como «añadido» y poder sumar o quitar de uno en uno
  const deLaComida = useLiveQuery(async () => (await db.registros.where('fecha').equals(fecha).toArray()).filter((r) => r.comida === comida), [fecha, comida]) ?? []
  const [habitualesHechas, setHabitualesHechas] = useState<string[]>([])
  const claveHabitual = (id: number) => `${fecha}/${comida}/${id}`
  /** Suma (o resta) `gramos` al apunte de ese alimento en esta comida; si se queda en nada, lo borra */
  const mover = async (a: Alimento, gramos: number) => {
    // Se lee de la base de datos en el momento: dos toques seguidos suman dos veces, no una
    await db.transaction('rw', db.registros, async () => {
      const ya = (await db.registros.where('fecha').equals(fecha).toArray()).filter((r) => r.comida === comida && r.alimentoId === a.id).at(-1)
      if (!ya) {
        if (gramos > 0) await apuntar(fecha, comida, a, gramos)
        return
      }
      const total = Math.round((ya.gramos + gramos) * 10) / 10
      if (total > 0.5) await db.registros.update(ya.id!, { gramos: total })
      else await db.registros.delete(ya.id!)
    })
  }

  const anadir = async (a: Alimento, gramos: number) => {
    await apuntar(fecha, comida, a, gramos)
    avisar(`${a.nombre}: añadido a ${NOMBRE_COMIDA[comida].toLowerCase()}`)
  }
  const alternarFavorito = (id: string) => (idsFav.has(id) ? db.favoritos.delete(id) : db.favoritos.put({ alimentoId: id }))

  const fila = (a: Alimento, gramosRapidos?: number) => {
    const g = gramosRapidos ?? a.racion.gramos
    return (
      <li key={a.id} className="flex items-center gap-2">
        <button className="min-h-14 flex-1 py-2 text-left" onClick={() => setElegido(a)}>
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-sm font-medium leading-snug">{a.nombre}</span>
            {idsFav.has(a.id) && <span className="text-amber-500" aria-label="Favorito">★</span>}
          </span>
          <span className="tenue block tabular-nums text-xs">
            {gramosRapidos ? `${fmt(g)} g` : `${a.racion.nombre} (${a.racion.gramos} g)`} · {fmt((a.kcal * g) / 100)} kcal ·{' '}
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">P {fmt((a.prot * g) / 100)} g</span>
          </span>
          <span className="mt-0.5 flex flex-wrap gap-1"><Etiquetas a={a} /></span>
        </button>
        {(() => {
          const total = deLaComida.filter((r) => r.alimentoId === a.id).reduce((t, r) => t + r.gramos, 0)
          if (!total) return (
            <button className="btn-primario w-11 !px-0 text-xl" onClick={() => mover(a, g)} aria-label={`Añadir ${fmt(g)} g de ${a.nombre}`}>
              +
            </button>
          )
          const contable = /^1 /.test(a.racion.nombre)
          // Una vez añadido, +1 y −1 van siempre de ración en ración (en «Recientes» `g` es lo último apuntado y crecería solo)
          const paso = a.racion.gramos
          const gris = 'min-h-11 w-10 rounded-xl bg-stone-200 text-base font-bold text-stone-700 dark:bg-neutral-700 dark:text-stone-200'
          return (
            <div className="flex shrink-0 items-center gap-1" data-anadido={a.id}>
              <button className={gris} onClick={() => mover(a, -paso)} aria-label={`Quitar ${fmt(paso)} g de ${a.nombre}`}>−1</button>
              <span className="min-w-14 rounded-xl bg-stone-200 px-1.5 py-1 text-center leading-tight text-stone-600 dark:bg-neutral-700 dark:text-stone-300" role="status">
                <span className="block text-[10px] font-semibold">✓ Añadido</span>
                <span className="block text-sm font-bold tabular-nums">{contable ? `${fmt1(total / a.racion.gramos)} ud.` : `${fmt(total)} g`}</span>
              </span>
              <button className={gris} onClick={() => mover(a, paso)} aria-label={`Añadir ${fmt(paso)} g más de ${a.nombre}`}>+1</button>
            </div>
          )
        })()}
      </li>
    )
  }

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between gap-2 px-1">
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Añadir alimento</h1>
          <p className="tenue text-xs">{fecha === props.hoy ? 'Hoy' : fechaCorta(fecha)} · se suma al instante</p>
        </div>
        <button className="btn-suave" onClick={props.onVolver}>Ver el día</button>
      </header>

      <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-200/70 p-1 dark:bg-neutral-800" role="group" aria-label="Comida a la que se añade">
        {COMIDAS.map((c) => (
          <button
            key={c}
            aria-pressed={c === comida}
            onClick={() => props.onComida(c)}
            className={`min-h-10 rounded-lg text-sm font-medium ${c === comida ? 'bg-white shadow-sm dark:bg-neutral-600' : 'tenue'}`}
          >
            {NOMBRE_COMIDA[c]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button className="tarjeta !p-3 text-left" onClick={() => setEscaneando(true)}>
          <span className="block text-sm font-bold">▮▯▮ Escanear código</span>
          <span className="tenue block text-xs">Apunta con la cámara al envase y lo busco yo.</span>
        </button>
        <button className="tarjeta !p-3 text-left" onClick={() => setCocinando(true)}>
          <span className="block text-sm font-bold">🍳 He cocinado algo</span>
          <span className="tenue block text-xs">Empanada, guiso… dime qué lleva y calculo la porción.</span>
        </button>
        <button className="tarjeta !p-3 text-left" onClick={() => setCreando(true)}>
          <span className="block text-sm font-bold">➕ Crear alimento</span>
          <span className="tenue block text-xs">Si no está en la lista: nombre, calorías y proteína.</span>
        </button>
        <button className="tarjeta !p-3 text-left" onClick={() => setComoSeHace(true)}>
          <span className="block text-sm font-bold">📖 Cómo se hace</span>
          <span className="tenue block text-xs">Arroz suelto, batatas al horno… paso a paso, y lo apuntas cuando te lo comas.</span>
        </button>
      </div>

      <div className="relative">
        <input
          className="campo !min-h-12 pr-10"
          type="search"
          placeholder="Buscar alimento… (pollo, arroz, yogur)"
          aria-label="Buscar alimento"
          autoComplete="off"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {!q && habituales.length > 0 && (
        <section className="tarjeta">
          <h2 className="text-sm font-bold">Comidas habituales</h2>
          <ul className="divide-y divide-stone-200 dark:divide-neutral-800">
            {habituales.map((h) => (
              <li key={h.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{h.nombre}</p>
                  <p className="tenue truncate text-xs">{h.items.map((i) => mapa.get(i.alimento)?.nombre ?? i.alimento).join(' · ')}</p>
                  <MacrosLinea m={macrosItems(h.items, mapa)} />
                </div>
                <button className="tenue min-h-11 w-9 text-lg" onClick={() => confirm(`¿Borrar «${h.nombre}»?`) && db.habituales.delete(h.id!)} aria-label={`Borrar ${h.nombre}`}>✕</button>
                <button
                  className={habitualesHechas.includes(claveHabitual(h.id!)) ? 'min-h-11 rounded-xl bg-stone-200 px-3 text-sm font-semibold text-stone-600 dark:bg-neutral-700 dark:text-stone-300' : 'btn-primario'}
                  onClick={async () => {
                    if (habitualesHechas.includes(claveHabitual(h.id!)) && !confirm(`Ya has añadido «${h.nombre}» a ${NOMBRE_COMIDA[comida].toLowerCase()}. ¿Añadirla otra vez?`)) return
                    await apuntarVarios(fecha, comida, h.items, mapa)
                    setHabitualesHechas((l) => [...l, claveHabitual(h.id!)])
                    avisar(`${h.nombre}: añadida a ${NOMBRE_COMIDA[comida].toLowerCase()}`)
                  }}
                >
                  {habitualesHechas.includes(claveHabitual(h.id!)) ? '✓ Añadida' : '+ Añadir'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!q && idsFav.size > 0 && (
        <section className="tarjeta">
          <h2 className="text-sm font-bold">Favoritos</h2>
          <ul className="divide-y divide-stone-200 dark:divide-neutral-800">{lista.filter((a) => idsFav.has(a.id)).map((a) => fila(a))}</ul>
        </section>
      )}

      {!q && recientes.length > 0 && (
        <section className="tarjeta">
          <h2 className="text-sm font-bold">Recientes</h2>
          <ul className="divide-y divide-stone-200 dark:divide-neutral-800">{recientes.map(({ a, gramos }) => fila(a, gramos))}</ul>
        </section>
      )}

      <section className="tarjeta">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">{q ? `Resultados (${resultados.length})` : 'Todos los alimentos'}</h2>
          <button className="text-sm font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => setCreando(true)}>+ Crear alimento</button>
        </div>
        {resultados.length === 0 ? (
          <p className="tenue py-4 text-sm">
            No hay nada con «{busqueda}». Puedes{' '}
            <button className="font-semibold text-emerald-700 underline dark:text-emerald-400" onClick={() => setCreando(true)}>crear tu propio alimento</button>.
          </p>
        ) : (
          <ul className="divide-y divide-stone-200 dark:divide-neutral-800">{resultados.slice(0, q ? 40 : 400).map((a) => fila(a))}</ul>
        )}
      </section>

      {elegido && (
        <HojaAlimento
          nombre={elegido.nombre}
          por100={elegido}
          racion={elegido.racion}
          etiquetas={elegido}
          textoBoton={`Añadir a ${NOMBRE_COMIDA[comida].toLowerCase()}`}
          favorito={idsFav.has(elegido.id)}
          onFavorito={() => alternarFavorito(elegido.id)}
          noMeGusta={gustos.noMeGusta.includes(elegido.id)}
          onNoMeGusta={() => alternarGusto(elegido.id)}
          onCerrar={() => setElegido(null)}
          onGuardar={async (gramos) => {
            await anadir(elegido, gramos)
            setElegido(null)
            setBusqueda('')
          }}
          onBorrar={
            elegido.propio
              ? async () => {
                  if (!confirm(`¿Eliminar «${elegido.nombre}» de tus alimentos? Lo ya apuntado se conserva.`)) return
                  await db.propios.delete(elegido.id)
                  await db.favoritos.delete(elegido.id)
                  setElegido(null)
                }
              : undefined
          }
          textoBorrar="Eliminar"
        />
      )}
      {escaneando && (
        <Suspense fallback={null}>
          <Escaner
            onCerrar={() => setEscaneando(false)}
            onAlimento={(a) => {
              setEscaneando(false)
              setElegido(a)
            }}
            onCrear={() => {
              setEscaneando(false)
              setCreando(true)
            }}
          />
        </Suspense>
      )}
      {comoSeHace && (
        <Hoja titulo="Cómo se hace" onCerrar={() => setComoSeHace(false)}>
          <p className="tenue mb-3 text-sm">Lo que me vas preguntando cómo se hace queda aquí guardado. Toca una para ver los pasos.</p>
          <div className="space-y-3">
            {ELABORACIONES.map((e) => {
              const a = mapa.get(e.racion.alimento)
              return (
                <FichaElaboracion key={e.id} e={e}>
                  {a && (
                    <button
                      className="btn-primario w-full"
                      onClick={async () => {
                        await apuntar(fecha, comida, a, e.racion.gramos)
                        setComoSeHace(false)
                        avisar(`Apuntado: ${e.racion.texto}`)
                      }}
                    >
                      ✓ Me como {e.racion.texto}
                    </button>
                  )}
                </FichaElaboracion>
              )
            })}
          </div>
        </Hoja>
      )}
      {cocinando && (
        <PlatoCasero
          lista={lista}
          mapa={mapa}
          onCerrar={() => setCocinando(false)}
          onCreado={(a) => {
            setCocinando(false)
            setElegido(a)
          }}
        />
      )}
      {creando && (
        <CrearAlimento
          nombreInicial={busqueda.trim()}
          onCerrar={() => setCreando(false)}
          onCreado={(a) => {
            setCreando(false)
            setBusqueda('')
            setElegido(a)
          }}
        />
      )}
    </div>
  )
}

function CrearAlimento(props: { nombreInicial: string; onCerrar: () => void; onCreado: (a: Alimento) => void }) {
  const [nombre, setNombre] = useState(props.nombreInicial)
  const [n, setN] = useState<Record<'kcal' | 'prot' | 'hc' | 'grasa' | 'fibra' | 'racionGramos', number | undefined>>({
    kcal: undefined, prot: undefined, hc: undefined, grasa: undefined, fibra: undefined, racionGramos: 100,
  })
  const [racionNombre, setRacionNombre] = useState('1 ración')
  const [digestion, setDigestion] = useState<'' | 'd' | 'h'>('')
  const valido = nombre.trim() && n.kcal != null && n.prot != null && (n.racionGramos ?? 0) > 0
  const campo = (clave: keyof typeof n, texto: string) => (
    <div>
      <label className="etiqueta" htmlFor={`nuevo-${clave}`}>{texto}</label>
      <CampoNumero id={`nuevo-${clave}`} valor={n[clave]} onCambio={(v) => setN({ ...n, [clave]: v })} max={5000} placeholder="0" />
    </div>
  )
  return (
    <Hoja titulo="Crear alimento propio" onCerrar={props.onCerrar}>
      <label className="etiqueta" htmlFor="nuevo-nombre">Nombre</label>
      <input id="nuevo-nombre" className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej.: Hamburguesa de pollo Hacendado" />
      <p className="mt-3 text-sm font-semibold">Por 100 g (lo pone en la etiqueta)</p>
      <div className="mt-1 grid grid-cols-2 gap-2">
        {campo('kcal', '🔥 Calorías (kcal)')}
        {campo('prot', '💪 Proteína (g)')}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-emerald-700 dark:text-emerald-400">Más datos (opcional)</summary>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {campo('hc', 'Hidratos (g)')}
          {campo('grasa', 'Grasas (g)')}
          {campo('fibra', 'Fibra (g)')}
        </div>
        <p className="mt-3 text-sm font-semibold">Ración típica</p>
        <div className="mt-1 grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="etiqueta" htmlFor="nuevo-racion">Nombre de la ración</label>
            <input id="nuevo-racion" className="campo" value={racionNombre} onChange={(e) => setRacionNombre(e.target.value)} placeholder="1 unidad" />
          </div>
          {campo('racionGramos', 'Gramos')}
        </div>
        <label className="etiqueta mt-3" htmlFor="nuevo-digestion">¿Cómo te sienta?</label>
        <select id="nuevo-digestion" className="campo" value={digestion} onChange={(e) => setDigestion(e.target.value as '' | 'd' | 'h')}>
          <option value="">Sin marcar</option>
          <option value="d">Fácil de digerir</option>
          <option value="h">Puede hinchar</option>
        </select>
      </details>
      <button
        className="btn-primario mt-4 !min-h-12 w-full"
        disabled={!valido}
        onClick={async () => {
          const racionGramos = n.racionGramos ?? 100
          const a: Alimento = {
            id: `propio-${Date.now()}`,
            nombre: nombre.trim(),
            kcal: n.kcal ?? 0, prot: n.prot ?? 0, hc: n.hc ?? 0, grasa: n.grasa ?? 0, fibra: n.fibra ?? 0,
            racion: { nombre: racionNombre.trim() || '1 ración', gramos: racionGramos },
            categoria: 'Propios',
            altaProteina: esAltaProteina(n.prot ?? 0, racionGramos),
            amigableDigestion: digestion === 'd',
            puedeHinchar: digestion === 'h',
            propio: true,
          }
          await db.propios.put(a)
          avisar('Alimento creado')
          props.onCreado(a)
        }}
      >
        Crear alimento
      </button>
    </Hoja>
  )
}

/** Plato hecho en casa: ingredientes + porciones → alimento propio con los valores de cada porción */
export function PlatoCasero(props: { lista: Alimento[]; mapa: Map<string, Alimento>; onCerrar: () => void; onCreado: (a: Alimento) => void }) {
  const [nombre, setNombre] = useState('')
  const [items, setItems] = useState<ItemPlato[]>([])
  const [porciones, setPorciones] = useState<number | undefined>(4)
  const [pesoHecho, setPesoHecho] = useState<number | undefined>()
  const [busqueda, setBusqueda] = useState('')
  const q = normalizar(busqueda.trim())
  const encontrados = useMemo(() => {
    if (!q) return []
    const palabras = q.split(/\s+/)
    return props.lista
      .filter((a) => palabras.every((p) => normalizar(a.nombre).includes(p)))
      .sort((a, b) => Number(normalizar(b.nombre).startsWith(q)) - Number(normalizar(a.nombre).startsWith(q)))
      .slice(0, 6)
  }, [q, props.lista])
  // Mientras no toques los ingredientes a mano, se rellenan solos según el nombre que escribas
  const [tocado, setTocado] = useState(false)
  const [estimado, setEstimado] = useState<string | null>(null)
  const estimacion = useMemo(() => estimarCasero(nombre), [nombre])
  const aplicar = () => {
    if (!estimacion) return
    setItems(estimacion.items.filter((i) => props.mapa.has(i.alimento)))
    setPorciones(estimacion.porciones)
    setEstimado(estimacion.nombre)
    setTocado(false)
  }
  const escribir = (texto: string) => {
    setNombre(texto)
    const e = estimarCasero(texto)
    if (tocado || e?.nombre === estimado) return
    setItems(e ? e.items.filter((i) => props.mapa.has(i.alimento)) : [])
    if (e) setPorciones(e.porciones)
    setEstimado(e?.nombre ?? null)
  }
  const plato = platoCasero(nombre || 'Plato', items, porciones ?? 0, props.mapa, pesoHecho)
  const total = macrosItems(items, props.mapa)
  const n = porciones ?? 0

  return (
    <Hoja titulo="He cocinado algo" onCerrar={props.onCerrar}>
      <label className="etiqueta" htmlFor="casero-nombre">¿Qué has hecho?</label>
      <input id="casero-nombre" className="campo" value={nombre} onChange={(e) => escribir(e.target.value)} placeholder="Ej.: Empanada de atún" autoFocus />
      <p className="tenue mt-1 text-xs">Escribe el nombre y te relleno los ingredientes de una receta normal. Luego corriges lo que no cuadre.</p>

      {estimado && !tocado && items.length > 0 && (
        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm dark:bg-emerald-950/40">
          <b>Estimado como «{estimado}»</b>, para {porciones} {porciones === 1 ? 'porción' : 'porciones'}. Cambia los gramos, quita con ✕ lo que no lleve y añade lo que falte.
        </p>
      )}
      {estimacion && tocado && estimacion.nombre !== estimado && (
        <button className="btn-suave mt-3 w-full" onClick={aplicar}>Rellenar con la receta de «{estimacion.nombre}»</button>
      )}
      {nombre.trim().length >= 4 && !estimacion && items.length === 0 && (
        <p className="tenue mt-3 rounded-xl bg-stone-100 p-3 text-xs dark:bg-neutral-800">
          Ese plato no me lo sé de memoria. Añade tú los ingredientes aquí abajo: solo hay que hacerlo la primera vez.
        </p>
      )}

      <p className="mt-4 text-sm font-semibold">1. Qué lleva</p>
      <p className="tenue text-xs">Gramos de todo el plato (los del paquete valen). Para añadir otro ingrediente, búscalo y tócalo.</p>
      <input
        className="campo mt-2" type="search" placeholder="Buscar ingrediente… (masa, atún, huevo)" aria-label="Buscar ingrediente"
        autoComplete="off" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
      />
      {encontrados.length > 0 && (
        <ul className="mt-1 divide-y divide-stone-200 rounded-xl border border-stone-200 dark:divide-neutral-800 dark:border-neutral-800">
          {encontrados.map((a) => (
            <li key={a.id}>
              <button
                className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm"
                onClick={() => {
                  if (!items.some((i) => i.alimento === a.id)) setItems([...items, { alimento: a.id, gramos: a.racion.gramos }])
                  setTocado(true)
                  setBusqueda('')
                }}
              >
                <span>{a.nombre}</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">+</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q && encontrados.length === 0 && <p className="tenue mt-1 text-xs">No lo encuentro. Prueba con otra palabra o pon lo más parecido.</p>}

      {items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((it) => (
            <li key={it.alimento} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 text-sm leading-snug">{props.mapa.get(it.alimento)?.nombre ?? it.alimento}</span>
              <CampoNumero
                className="campo !w-20 text-right" valor={it.gramos} max={20000}
                onCambio={(g) => {
                  setTocado(true)
                  setItems(items.map((x) => (x.alimento === it.alimento ? { ...x, gramos: g ?? 0 } : x)))
                }}
              />
              <span className="tenue text-sm">g</span>
              <button className="tenue min-h-11 w-8 text-lg" onClick={() => { setTocado(true); setItems(items.filter((x) => x.alimento !== it.alimento)) }} aria-label="Quitar ingrediente">✕</button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-sm font-semibold">2. En cuántas porciones lo cortas</p>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <div>
          <label className="etiqueta" htmlFor="casero-porciones">Porciones</label>
          <CampoNumero id="casero-porciones" valor={porciones} onCambio={setPorciones} min={1} max={100} placeholder="4" />
        </div>
        <div>
          <label className="etiqueta" htmlFor="casero-peso">Peso ya hecho (g), opcional</label>
          <CampoNumero id="casero-peso" valor={pesoHecho} onCambio={setPesoHecho} max={50000} placeholder="si lo pesas" />
        </div>
      </div>

      {items.length > 0 && n > 0 && (
        <div className="mt-4 rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Cada porción</p>
          <MacrosLinea m={{ kcal: total.kcal / n, prot: total.prot / n, hc: total.hc / n, grasa: total.grasa / n, fibra: total.fibra / n }} className="!text-sm" />
          <p className="tenue mt-1 text-xs">El plato entero: {fmt(total.kcal)} kcal · {fmt(total.prot)} g de proteína</p>
        </div>
      )}

      <button
        className="btn-primario mt-4 !min-h-12 w-full"
        disabled={!plato || !nombre.trim()}
        onClick={async () => {
          const a = platoCasero(nombre, items, n, props.mapa, pesoHecho)
          if (!a) return
          await db.propios.put(a)
          avisar('Plato guardado en tus alimentos')
          props.onCreado(a)
        }}
      >
        Guardar y apuntar una porción
      </button>
      <p className="tenue mt-2 text-xs">Se queda guardado en tus alimentos: la próxima vez lo buscas por su nombre y apuntas las porciones que comas.</p>
    </Hoja>
  )
}
