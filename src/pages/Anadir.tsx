import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import HojaAlimento from '../components/HojaAlimento'
import { avisar, CampoNumero, Etiquetas, fmt, Hoja, MacrosLinea } from '../components/ui'
import { esAltaProteina } from '../data/alimentos'
import { apuntar, apuntarVarios, db } from '../db'
import { guardarGustos, useCatalogo, useGustos } from '../hooks'
import { fechaCorta } from '../lib/fechas'
import { macrosItems } from '../lib/recomendaciones'
import { COMIDAS, NOMBRE_COMIDA, type Alimento, type Comida } from '../types'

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
        <button
          className="btn-primario w-11 !px-0 text-xl"
          onClick={() => anadir(a, g)}
          aria-label={`Añadir ${fmt(g)} g de ${a.nombre}`}
        >
          +
        </button>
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
                  className="btn-primario"
                  onClick={async () => {
                    await apuntarVarios(fecha, comida, h.items, mapa)
                    avisar(`${h.nombre}: añadida a ${NOMBRE_COMIDA[comida].toLowerCase()}`)
                  }}
                >
                  + Añadir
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
      <p className="mt-3 text-sm font-semibold">Valores por 100 g</p>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {campo('kcal', 'Calorías (kcal)')}
        {campo('prot', 'Proteína (g)')}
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
