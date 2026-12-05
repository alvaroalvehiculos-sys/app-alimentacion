import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { avisar, Segmentos } from '../components/ui'
import { PLAN } from '../data/plan'
import { PLATOS } from '../data/platos'
import { db } from '../db'
import { useCatalogo, useGustos, useModoObjetivos, usePlanActivo } from '../hooks'
import { cantidadCompra, diasDeCompra, listaCompra, textoCompra } from '../lib/compra'
import { aFecha, fechaCorta } from '../lib/fechas'
import { diaDePlan, objetivosDeFecha, opcionesDeComida, platosCompatibles } from '../lib/plan'
import { escalarPlato, filtrarPlatos, metaComida } from '../lib/recomendaciones'
import { COMIDAS, NOMBRE_COMIDA, type ItemPlato, type Perfil } from '../types'

type Cual = 'esta' | 'siguiente'
interface Marcas {
  lista: string
  hechos: string[]
}

export default function Compra({ perfil, hoy }: { perfil: Perfil; hoy: string }) {
  const { mapa } = useCatalogo()
  const gustos = useGustos()
  const planActivo = usePlanActivo()
  const modo = useModoObjetivos()
  // De viernes a domingo lo normal es comprar ya para la semana siguiente
  const [cual, setCual] = useState<Cual>(() => ([0, 5, 6].includes(aFecha(hoy).getDay()) ? 'siguiente' : 'esta'))
  const fechas = useMemo(() => diasDeCompra(hoy, cual), [hoy, cual])
  const dias = useLiveQuery(() => db.dias.where('fecha').between(fechas[0], fechas.at(-1)!, true, true).toArray(), [fechas]) ?? []
  const marcas = useLiveQuery(() => db.ajustes.get('compra'), [])?.valor as Marcas | undefined

  const platos = useMemo(() => filtrarPlatos(PLATOS, gustos), [gustos])
  const compatibles = useMemo(() => platosCompatibles(mapa, platos), [mapa, platos])

  // Para cada día, el plato que saldría en «Hoy» (o el que ya hayas elegido deslizando)
  const menu = useMemo(() => fechas.map((fecha) => {
    const plan = planActivo ? diaDePlan(fecha) : null
    if (plan?.tipo === 'libre') return { fecha, libre: plan.motivo, comidas: [] as { nombre: string; items: ItemPlato[] }[] }
    const m = plan?.tipo === 'menu' ? plan : null
    const dia = dias.find((d) => d.fecha === fecha)
    const obj = objetivosDeFecha(perfil, fecha, dia?.entreno, mapa, planActivo, modo)
    const comidas = COMIDAS.flatMap((c) => {
      const ops = opcionesDeComida(c, fecha, mapa, { menu: m, evitar: false, platos, compatibles })
      if (!ops.length) return []
      const i = (dia?.opcion?.[c] ?? 0) % ops.length
      const items = m && i === 0 ? ops[i].items : escalarPlato(ops[i], metaComida(c, obj), mapa).items
      return [{ nombre: `${NOMBRE_COMIDA[c]}: ${ops[i].nombre}`, items }]
    })
    return { fecha, libre: null, comidas }
  }), [fechas, dias, planActivo, modo, perfil, mapa, platos, compatibles])

  const grupos = useMemo(() => listaCompra(menu.flatMap((d) => d.comidas.map((c) => c.items)), mapa), [menu, mapa])
  const clave = `${fechas[0]}/${fechas.at(-1)}`
  // Las marcas se pintan al momento desde el estado local y se guardan en la base de datos
  const [local, setLocal] = useState<Marcas | null>(null)
  const hechos = useMemo(
    () => new Set(local?.lista === clave ? local.hechos : marcas?.lista === clave ? marcas.hechos : []),
    [local, marcas, clave],
  )
  const total = grupos.reduce((n, [, ls]) => n + ls.length, 0)
  const marcar = (ids: string[]) => {
    const valor: Marcas = { lista: clave, hechos: ids }
    setLocal(valor)
    db.ajustes.put({ clave: 'compra', valor })
  }
  const alternar = (id: string) => marcar(hechos.has(id) ? [...hechos].filter((x) => x !== id) : [...hechos, id])

  const enviar = async () => {
    const texto = `Compra del ${fechaCorta(fechas[0])} al ${fechaCorta(fechas.at(-1)!)}\n\n${textoCompra(grupos, hechos)}`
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

  const conPlan = menu.some((d) => planActivo && diaDePlan(d.fecha)?.tipo === 'menu')
  return (
    <div className="space-y-3">
      <header className="px-1">
        <h1 className="text-lg font-extrabold leading-tight">Lista de la compra</h1>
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

      {total === 0 ? (
        <p className="tarjeta tenue text-sm">Estos días son libres en el plan: no hay nada fijo que comprar.</p>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="text-sm tabular-nums"><b>{hechos.size}</b> de {total} en el carro</p>
            <div className="flex gap-2">
              {hechos.size > 0 && (
                <button className="btn-suave" onClick={() => marcar([])}>Desmarcar</button>
              )}
              <button className="btn-primario" onClick={enviar}>Enviar lista</button>
            </div>
          </div>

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
                          <span className="tenue block text-xs font-normal">{l.veces} {l.veces === 1 ? 'comida' : 'comidas'}</span>
                        </span>
                        <span className={`max-w-[45%] text-right text-sm tabular-nums ${hecho ? 'tenue' : 'font-semibold'}`}>{cantidadCompra(l)}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          <p className="tenue px-1 text-xs">
            Cantidades justas para lo que marca el menú, redondeadas hacia arriba. Carne, pescado, arroz y quinoa del plan van en crudo.
            Lo que ya tengas en casa (aceite, whey, avena…), márcalo y listo.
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
                <ul className="tenue space-y-0.5 text-xs">{d.comidas.map((c) => <li key={c.nombre}>{c.nombre}</li>)}</ul>
              )}
            </div>
          ))}
        </div>
        <p className="tenue mt-3 text-xs">Si en «Hoy» deslizas a otra opción, la lista se actualiza sola.</p>
      </details>
    </div>
  )
}
