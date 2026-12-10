import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { avisar, CampoNumero, Hoja, Segmentos } from '../components/ui'
import { PLAN } from '../data/plan'
import { db } from '../db'
import { anadirExtras, quitarExtras, useExtras } from '../extras'
import { useCatalogo } from '../hooks'
import { cantidadCompra, detalleCompra, diasDeCompra, listaCompra, textoCompra } from '../lib/compra'
import { aFecha, fechaCorta } from '../lib/fechas'
import { useMenuDias } from '../menu'
import { COMIDAS, NOMBRE_COMIDA, type Alimento, type Categoria, type Comida, type Perfil } from '../types'
import { normalizar } from './Anadir'

type Cual = 'esta' | 'siguiente'
/** Lo marcado de cada lista, por el domingo en que acaba (así «lo que queda de semana» no se borra al pasar de día) */
type Marcas = { listas: Record<string, string[]> } | { lista: string; hechos: string[] }
const listasDe = (m: Marcas | null | undefined): Record<string, string[]> => (m && 'listas' in m ? m.listas : {})

export default function Compra({ perfil, hoy }: { perfil: Perfil; hoy: string }) {
  const { mapa } = useCatalogo()
  // De viernes a domingo lo normal es comprar ya para la semana siguiente
  const [cual, setCual] = useState<Cual>(() => ([0, 5, 6].includes(aFecha(hoy).getDay()) ? 'siguiente' : 'esta'))
  const fechas = useMemo(() => diasDeCompra(hoy, cual), [hoy, cual])
  const marcas = useLiveQuery(() => db.ajustes.get('compra'), [])?.valor as Marcas | undefined
  const menu = useMenuDias(perfil, fechas)
  const extras = useExtras()
  const [anadiendo, setAnadiendo] = useState(false)
  // Lo que has añadido tú: lo planificado para estos días y los apuntes sueltos
  const planificados = extras.filter((e) => e.alimento && e.fecha && fechas.includes(e.fecha))
  const sueltos = extras.filter((e) => e.texto)
  const idsTuyos = new Set(planificados.map((e) => e.alimento!))

  const grupos = useMemo(() => listaCompra(menu.flatMap((d) => d.comidas.map((c) => c.items)), mapa), [menu, mapa])
  const clave = fechas.at(-1)!
  // Las marcas se pintan al momento desde el estado local y se guardan en la base de datos
  const [local, setLocal] = useState<Record<string, string[]> | null>(null)
  const listas = local ?? listasDe(marcas)
  const hechos = useMemo(() => new Set(listas[clave] ?? []), [listas, clave])
  // En el contador entra todo lo que se ve: los productos de la lista y lo que has apuntado tú a mano
  const visibles = [...grupos.flatMap(([, ls]) => ls.map((l) => l.alimento.id)), ...sueltos.map((e) => e.id)]
  const enCarro = visibles.filter((id) => hechos.has(id)).length
  const marcar = (ids: string[]) => {
    // Se guardan las dos listas (esta semana y la que viene); las de semanas pasadas se tiran
    const valor = Object.fromEntries([...Object.entries(listas).filter(([k]) => k >= hoy && k !== clave), [clave, ids]])
    setLocal(valor)
    db.ajustes.put({ clave: 'compra', valor: { listas: valor } })
  }
  const alternar = (id: string) => marcar(hechos.has(id) ? [...hechos].filter((x) => x !== id) : [...hechos, id])

  const enviar = async () => {
    const texto = `Compra del ${fechaCorta(fechas[0])} al ${fechaCorta(fechas.at(-1)!)}\n\n${[...sueltos.filter((e) => !hechos.has(e.id)).map((e) => `- ${e.texto}`), textoCompra(grupos, hechos)].join('\n')}`
    try {
      if (navigator.share) await navigator.share({ text: texto })
      else {
        await navigator.clipboard.writeText(texto)
        avisar('Lista copiada')
      }
    } catch {
      /* cancelado */
    }
  }

  const conPlan = menu.some((d) => d.delPlan)
  return (
    <div className="space-y-3">
      <header className="px-1">
        <h1 className="text-lg font-extrabold leading-tight">Lista de la compra</h1>
        <p className="text-sm">Todo lo que tienes que tener en casa para las comidas de la semana.</p>
        <p className="tenue text-xs">
          Del {fechaCorta(fechas[0])} al {fechaCorta(fechas.at(-1)!)} · sale de {conPlan ? `tu ${PLAN.nombre.toLowerCase()}` : 'las recomendaciones de cada día'}
        </p>
      </header>

      <Segmentos<Cual>
        etiqueta="Semana para la que compras"
        valor={cual}
        onCambio={setCual}
        opciones={[{ valor: 'esta', texto: 'Lo que queda de semana' }, { valor: 'siguiente', texto: 'Semana que viene' }]}
      />

      {visibles.length === 0 && planificados.length === 0 ? (
        <>
          <p className="tarjeta tenue text-sm">Estos días son libres en el plan: no hay nada fijo que comprar.</p>
          <button className="btn-primario w-full" onClick={() => setAnadiendo(true)}>+ Añadir un producto</button>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="text-sm tabular-nums"><b>{enCarro}</b> de {visibles.length} en el carro</p>
            <div className="flex gap-2">
              {enCarro > 0 && (
                <button className="btn-suave" onClick={() => marcar([])}>Desmarcar</button>
              )}
              <button className="btn-suave" onClick={enviar}>Enviar lista</button>
            </div>
          </div>
          <button className="btn-primario w-full" onClick={() => setAnadiendo(true)}>+ Añadir un producto</button>

          {(planificados.length > 0 || sueltos.length > 0) && (
            <section className="tarjeta !py-3">
              <h2 className="text-sm font-bold">Añadido por ti</h2>
              <ul className="divide-y divide-stone-200 dark:divide-neutral-800">
                {sueltos.map((e) => {
                  const hecho = hechos.has(e.id)
                  return (
                    <li key={e.id} className="flex items-center gap-1">
                      <label className="flex min-h-12 flex-1 items-center gap-3 py-1.5">
                        <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-600" checked={hecho} onChange={() => alternar(e.id)} />
                        <span className={`text-sm ${hecho ? 'tenue line-through' : 'font-medium'}`}>{e.texto}</span>
                      </label>
                      <button className="tenue min-h-11 w-9 text-lg" onClick={() => quitarExtras([e.id])} aria-label={`Quitar ${e.texto}`}>✕</button>
                    </li>
                  )
                })}
                {planificados.map((e) => (
                  <li key={e.id} className="flex items-center gap-1">
                    <span className="min-h-12 flex-1 py-1.5 text-sm leading-snug">
                      <span className="font-medium">{mapa.get(e.alimento!)?.nombre ?? e.alimento}</span>
                      <span className="tenue block text-xs first-letter:uppercase">
                        {e.gramos} g · {NOMBRE_COMIDA[e.comida!].toLowerCase()} del {aFecha(e.fecha!).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}
                      </span>
                    </span>
                    <button className="tenue min-h-11 w-9 text-lg" onClick={() => quitarExtras([e.id])} aria-label="Quitar de la lista y del menú">✕</button>
                  </li>
                ))}
              </ul>
              {planificados.length > 0 && <p className="tenue mt-1 text-xs">Lo planificado ya está sumado en la lista de abajo y aparece en «Hoy» el día que toca.</p>}
            </section>
          )}

          {grupos.map(([categoria, lineas]) => (
            <section key={categoria} className="tarjeta !py-3">
              <h2 className="text-sm font-bold">{categoria}</h2>
              <ul className="divide-y divide-stone-200 dark:divide-neutral-800">
                {lineas.map((l) => {
                  const hecho = hechos.has(l.alimento.id)
                  return (
                    <li key={l.alimento.id}>
                      <label className="flex min-h-12 items-center gap-3 py-1.5">
                        <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-600" checked={hecho} onChange={() => alternar(l.alimento.id)} />
                        <span className={`flex-1 text-sm leading-snug ${hecho ? 'tenue line-through' : 'font-medium'}`}>
                          {l.alimento.nombre}
                          <span className="tenue block text-xs font-normal">
                            {l.veces} {l.veces === 1 ? 'comida' : 'comidas'}{idsTuyos.has(l.alimento.id) && ' · añadido por ti'}
                          </span>
                        </span>
                        <span className={`max-w-[50%] text-right text-sm leading-snug ${hecho ? 'tenue' : 'font-semibold'}`}>
                          {cantidadCompra(l)}
                          <span className="tenue block text-[11px] font-normal leading-tight">{detalleCompra(l)}</span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          <p className="tenue px-1 text-xs">
            En grande, lo que hay que coger (envases normales de súper, redondeando hacia arriba); debajo, lo que de verdad vas a gastar.
            Todo va en paquetes, como en Mercadona, Carrefour, Hipercor o Aldi (tamaños aproximados); solo la carne puedes pedirla justa en la carnicería. Lo que ya tengas en casa (aceite, whey, avena…), márcalo y listo.
          </p>
        </>
      )}

      <details className="tarjeta">
        <summary className="cursor-pointer text-sm font-bold">Menú de estos días</summary>
        <div className="mt-2 space-y-3">
          {menu.map((d) => (
            <div key={d.fecha}>
              <p className="text-sm font-semibold first-letter:uppercase">
                {aFecha(d.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}
              </p>
              {d.libre ? (
                <p className="tenue text-xs">{d.libre}: día libre</p>
              ) : (
                <ul className="tenue space-y-0.5 text-xs">
                  {d.comidas.map((c, i) => <li key={i} className={c.extra ? 'font-semibold text-emerald-700 dark:text-emerald-400' : ''}>{c.nombre}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
        <p className="tenue mt-3 text-xs">Si en «Hoy» deslizas a otra opción, la lista se actualiza sola.</p>
      </details>
      {anadiendo && <AnadirProducto fechas={fechas} hoy={hoy} onCerrar={() => setAnadiendo(false)} />}
    </div>
  )
}

/** A qué comida suele ir cada tipo de producto */
const COMIDA_HABITUAL: Partial<Record<Categoria, Comida>> = {
  Frutas: 'snack', 'Lácteos': 'desayuno', 'Grasas y frutos secos': 'snack', Bebidas: 'snack', Otros: 'snack',
  'Carnes y huevos': 'comida', 'Pescados y mariscos': 'comida', Verduras: 'cena', 'Cereales y tubérculos': 'comida', Legumbres: 'comida',
}

/** Añadir un producto a la lista: se elige cuánto, en qué comida y qué días, y queda metido en el menú de la semana */
function AnadirProducto({ fechas, hoy, onCerrar }: { fechas: string[]; hoy: string; onCerrar: () => void }) {
  const { lista } = useCatalogo()
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState<Alimento | null>(null)
  const [gramos, setGramos] = useState<number | undefined>()
  const [comida, setComida] = useState<Comida>('comida')
  const [dias, setDias] = useState<string[]>([])
  const q = normalizar(busqueda.trim())
  const encontrados = useMemo(() => {
    if (!q) return []
    const palabras = q.split(/\s+/)
    return lista
      .filter((a) => palabras.every((p) => normalizar(a.nombre).includes(p)))
      .sort((a, b) => Number(normalizar(b.nombre).startsWith(q)) - Number(normalizar(a.nombre).startsWith(q)))
      .slice(0, 7)
  }, [q, lista])
  const posibles = fechas.filter((f) => f >= hoy)

  if (!elegido)
    return (
      <Hoja titulo="Añadir un producto" onCerrar={onCerrar}>
        <input
          className="campo !min-h-12" type="search" placeholder="¿Qué quieres comprar? (aguacate, salchichas…)" aria-label="Buscar producto"
          autoComplete="off" autoFocus value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
        />
        {encontrados.length > 0 && (
          <ul className="mt-2 divide-y divide-stone-200 dark:divide-neutral-800">
            {encontrados.map((a) => (
              <li key={a.id}>
                <button
                  className="flex min-h-12 w-full items-center justify-between gap-2 text-left text-sm"
                  onClick={() => {
                    setElegido(a)
                    setGramos(a.racion.gramos)
                    setComida(COMIDA_HABITUAL[a.categoria] ?? 'comida')
                    setDias(posibles.slice(0, 1))
                  }}
                >
                  <span>{a.nombre}</span>
                  <span className="tenue shrink-0 text-xs">{a.racion.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {busqueda.trim() && (
          <button
            className="btn-suave mt-3 w-full !justify-start text-left"
            onClick={async () => {
              await anadirExtras([{ texto: busqueda.trim() }])
              avisar('Apuntado en la lista')
              onCerrar()
            }}
          >
            Apuntar «{busqueda.trim()}» solo en la lista
          </button>
        )}
        <p className="tenue mt-3 text-xs">
          Si eliges un alimento de la lista, te pregunto cuándo te lo vas a comer y lo meto en el menú de la semana.
          «Solo en la lista» sirve para lo que no es comida o no quieres planificar.
        </p>
      </Hoja>
    )

  const valido = (gramos ?? 0) > 0 && dias.length > 0
  return (
    <Hoja titulo={elegido.nombre} onCerrar={onCerrar}>
      <label className="etiqueta" htmlFor="extra-gramos">Cuánto cada vez (g) · {elegido.racion.nombre} = {elegido.racion.gramos} g</label>
      <CampoNumero id="extra-gramos" valor={gramos} onCambio={setGramos} max={5000} />
      <p className="etiqueta mt-4">¿En qué comida?</p>
      <Segmentos<Comida> etiqueta="Comida" valor={comida} onCambio={setComida} opciones={COMIDAS.map((c) => ({ valor: c, texto: NOMBRE_COMIDA[c] }))} />
      <p className="etiqueta mt-4">¿Qué días? (puedes marcar varios)</p>
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Días">
        {posibles.map((f) => {
          const activo = dias.includes(f)
          return (
            <button
              key={f}
              aria-pressed={activo}
              onClick={() => setDias(activo ? dias.filter((x) => x !== f) : [...dias, f])}
              className={`min-h-12 rounded-xl text-sm font-semibold capitalize ${activo ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-neutral-800'}`}
            >
              {aFecha(f).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })}
            </button>
          )
        })}
      </div>
      {valido && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm dark:bg-emerald-950/40">
          Compra <b>{(gramos ?? 0) * dias.length} g</b> en total. Te saldrá en {NOMBRE_COMIDA[comida].toLowerCase()} {dias.length === 1 ? 'ese día' : `esos ${dias.length} días`},
          y el plato recomendado se hará un poco más pequeño para dejarle sitio.
        </p>
      )}
      <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
        <button className="btn-suave" onClick={() => setElegido(null)}>‹ Otro</button>
        <button
          className="btn-primario !min-h-12"
          disabled={!valido}
          onClick={async () => {
            await anadirExtras(dias.map((fecha) => ({ alimento: elegido.id, gramos, fecha, comida })))
            avisar('Añadido a la lista y al menú')
            onCerrar()
          }}
        >
          Añadir a la lista y al menú
        </button>
      </div>
    </Hoja>
  )
}
