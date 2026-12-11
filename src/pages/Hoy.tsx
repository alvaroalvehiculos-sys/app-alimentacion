import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import HojaAlimento from '../components/HojaAlimento'
import { Anillo, avisar, Barra, fmt, Hoja, Ingredientes, MacrosLinea, Peso } from '../components/ui'
import { CONSEJOS } from '../data/consejos'
import { guardarCopia, posponerAviso } from '../copia'
import { actualizarDia, apuntar, apuntarVarios, copiarRegistros, db, guardarPerfil } from '../db'
import { quitarExtras, useExtras, type Extra } from '../extras'
import { PLAN } from '../data/plan'
import { PLATOS } from '../data/platos'
import { recetaDe } from '../data/recetas'
import { useCatalogo, useCopia, useGustos, useMiPlan, useModoObjetivos, usePlanActivo, useVer } from '../hooks'
import { estadoNutriente, macrosDe, textoAyuda, totalRegistros } from '../lib/calculo'
import { paraDescongelar, textoDescongelar } from '../lib/descongelar'
import { fechaLarga, numeroDia, sumarDias } from '../lib/fechas'
import { evitaHinchazon, FRASE_DE_ESTA_VEZ } from '../lib/metas'
import SelectorMetas from '../components/SelectorMetas'
import FichaElaboracion from '../components/Elaboracion'
import { A_OJO_GENERICOS, buscarAOjo, gramosAOjo, palabrasClave, TAMANOS } from '../lib/aojo'
import { useMenuDias } from '../menu'
import {
  avisoProteina, COMIDAS_FUERA, escalarPlato, filtrarPlatos, hinchazonReciente, metaCena, metaComida, metaRestante, PROTEINA_EN_RUTA,
  type MetaCena, type PlatoEscalado,
} from '../lib/recomendaciones'
import { diaDePlan, HORARIO_AYUNO, objetivosDeFecha, opcionesDeComida, platoFijo, platoMio, platoReducido, platosCompatibles } from '../lib/plan'
import { COMIDAS, NOMBRE_COMIDA, type Alimento, type Comida, type Dia, type Perfil, type Meta, type Registro } from '../types'

interface Tarjeta {
  rec: PlatoEscalado
  titulo: string
  reajuste: number
  /** kcal de más o de menos por haber comido fuera */
  ajusteFuera: number
}

const VASO_ML = 250
export const ICONO_COMIDA: Record<Comida, string> = { desayuno: '🌅', comida: '🍽️', cena: '🌙', snack: '🥜' }
/** Suma o resta agua leyendo lo guardado en ese instante: dos toques rápidos cuentan dos vasos */
const moverAgua = (fecha: string, ml: number) =>
  db.transaction('rw', db.dias, async () => {
    const d = await db.dias.get(fecha)
    await db.dias.put({ ...(d ?? { fecha }), fecha, aguaMl: Math.max(0, (d?.aguaMl ?? 0) + ml) })
  })
/** Para que un doble toque en «Lo he comido» o «Lo mismo que ayer» no lo apunte dos veces */
let apuntando = false
async function unaVez(f: () => Promise<void>) {
  if (apuntando) return
  apuntando = true
  try {
    await f()
  } finally {
    setTimeout(() => { apuntando = false }, 600)
  }
}
/** La hoja de «elige tus objetivos» se abre sola una única vez por sesión */
let objetivosPreguntados = false
const NIVELES_HINCHAZON = ['Nada', 'Poca', 'Algo', 'Bastante', 'Mucha']

type PropsHoy = {
  perfil: Perfil
  fecha: string
  hoy: string
  hora: number
  onFecha: (f: string) => void
  onAnadir: (c: Comida) => void
  onCompra: () => void
}

/**
 * Los días son páginas puestas una al lado de otra: la de ayer a la izquierda y la de mañana a la derecha.
 * Al deslizar se mueven todas a la vez, así la siguiente ya asoma mientras arrastras.
 */
export default function Hoy(props: PropsHoy) {
  const { fecha, hoy, onFecha } = props
  const esHoy = fecha === hoy
  const tira = useRef<HTMLDivElement>(null)
  const toque = useRef<{ x: number; y: number; eje: 'x' | 'y' | null } | null>(null)
  const pasando = useRef(false)
  const ancho = () => (tira.current?.offsetWidth ?? window.innerWidth) + HUECO

  const mover = (x: number, suave: boolean) => {
    const el = tira.current
    if (!el) return
    el.dataset.mov = '1'
    el.style.transition = suave ? `transform ${PASO_MS}ms ease-out` : 'none'
    el.style.transform = `translateX(${x}px)`
  }
  // Sin transform al acabar: si se queda puesto, las hojas que salen desde abajo se descolocan
  const limpiar = () => {
    const el = tira.current
    if (!el) return
    el.style.transform = el.style.transition = ''
    delete el.dataset.mov
  }
  const volver = () => {
    mover(0, true)
    setTimeout(() => !toque.current && !pasando.current && limpiar(), PASO_MS + 20)
  }
  /** dir −1: día anterior · +1: día siguiente */
  const pasar = (dir: number) => {
    if (pasando.current) return
    if (dir > 0 && esHoy) return volver()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onFecha(sumarDias(fecha, dir))
    pasando.current = true
    mover(-dir * ancho(), true)
    setTimeout(() => onFecha(sumarDias(fecha, dir)), PASO_MS + 10)
  }
  // Ya ha cambiado el día: la página que acaba de entrar pasa a ser la del centro, sin salto
  useLayoutEffect(() => {
    pasando.current = false
    limpiar()
  }, [fecha])

  const alTocar = (e: React.TouchEvent) => {
    const el = e.target as HTMLElement
    // Ni en las hojas, ni en los carruseles que ya se deslizan de lado, ni al mover un control
    const libre = !pasando.current && e.touches.length === 1 && !el.closest('[role=dialog], .overflow-x-auto, input, textarea, select')
    toque.current = libre ? { x: e.touches[0].clientX, y: e.touches[0].clientY, eje: null } : null
  }
  const alMover = (e: React.TouchEvent) => {
    const t = toque.current
    if (!t) return
    const dx = e.touches[0].clientX - t.x
    const dy = e.touches[0].clientY - t.y
    if (!t.eje && Math.abs(dx) + Math.abs(dy) > 12) t.eje = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y'
    // Hacia mañana no hay página: se resiste
    if (t.eje === 'x') mover(dx < 0 && esHoy ? dx / 5 : dx, false)
  }
  const alSoltar = (e: React.TouchEvent) => {
    const t = toque.current
    toque.current = null
    if (!t || t.eje !== 'x') return
    const dx = e.changedTouches[0].clientX - t.x
    if (Math.abs(dx) < 70) volver()
    else pasar(dx > 0 ? -1 : 1)
  }
  const alCancelar = () => {
    if (toque.current?.eje === 'x') volver()
    toque.current = null
  }

  const paginas = [sumarDias(fecha, -1), fecha, ...(esHoy ? [] : [sumarDias(fecha, 1)])]
  return (
    <div className="-mx-3 overflow-clip px-3" onTouchStart={alTocar} onTouchMove={alMover} onTouchEnd={alSoltar} onTouchCancel={alCancelar}>
      <div ref={tira} className="group relative min-h-[75dvh] touch-pan-y">
        {paginas.map((f) => {
          const lado = f < fecha ? 'ant' : f > fecha ? 'sig' : null
          return (
            <div
              key={f}
              inert={lado !== null}
              aria-hidden={lado !== null}
              className={lado ? 'invisible absolute top-0 w-full group-data-[mov]:visible' : ''}
              style={lado === 'ant' ? { right: `calc(100% + ${HUECO}px)` } : lado === 'sig' ? { left: `calc(100% + ${HUECO}px)` } : undefined}
            >
              <DiaHoy {...props} fecha={f} onPasar={pasar} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

const PASO_MS = 220
/** Separación entre una página y la de al lado */
const HUECO = 24

function DiaHoy(props: PropsHoy & { onPasar: (dir: number) => void }) {
  const { perfil, fecha, hoy, onFecha } = props
  const { mapa } = useCatalogo()
  const registros = useLiveQuery(() => db.registros.where('fecha').equals(fecha).sortBy('ts'), [fecha]) ?? []
  const dia = useLiveQuery(() => db.dias.get(fecha), [fecha])
  const deAyer = useLiveQuery(() => db.registros.where('fecha').equals(sumarDias(fecha, -1)).sortBy('ts'), [fecha]) ?? []
  const diasRecientes =
    useLiveQuery(() => db.dias.where('fecha').between(sumarDias(fecha, -2), fecha, true, true).toArray(), [fecha]) ?? []

  const esHoy = fecha === hoy
  const hora = esHoy ? props.hora : 23
  const total = useMemo(() => totalRegistros(registros), [registros])
  const agua = dia?.aguaMl ?? 0
  const hinchazonAlta = hinchazonReciente(diasRecientes, fecha)
  const evitar = hinchazonAlta || evitaHinchazon(perfil.metas)
  const planActivo = usePlanActivo()
  const modo = useModoObjetivos()
  const miPlan = useMiPlan()
  const obj = useMemo(
    () => objetivosDeFecha(perfil, fecha, dia?.entreno, mapa, planActivo, modo),
    [perfil, fecha, dia?.entreno, mapa, planActivo, modo],
  )
  const delPlan = planActivo && modo === 'plan' && diaDePlan(fecha)?.tipo === 'menu'
  const plan = planActivo ? diaDePlan(fecha) : null
  const menu = plan?.tipo === 'menu' ? plan : null
  const ver = useVer(perfil)
  const gustos = useGustos()
  const platos = useMemo(() => filtrarPlatos(PLATOS, gustos), [gustos])
  const compatibles = useMemo(() => platosCompatibles(mapa, platos), [mapa, platos])
  const porComida = (c: Comida) => registros.filter((r) => r.comida === c)

  const cena: MetaCena = metaCena({
    objetivos: obj,
    consumido: totalRegistros(registros.filter((r) => r.comida !== 'cena')),
    hora,
    comidaApuntada: porComida('comida').length > 0,
    snackApuntado: porComida('snack').length > 0,
  })

  const faltaProt = Math.max(0, Math.round(obj.prot - total.prot))
  // Si has comido fuera, lo que queda del día se reparte entre las comidas aún sin apuntar
  const comioFuera = registros.some((r) => COMIDAS_FUERA.includes(r.alimentoId))
  // …pero solo si lo pides: apuntar un bocadillo de fuera no significa que el resto del día también comas fuera
  const fuera = comioFuera && !!dia?.reajustar
  // …y cuya hora no haya pasado ya (a las 5 de la tarde no tiene sentido reajustar el desayuno)
  const HORA_LIMITE: Record<Comida, number> = { desayuno: 13, comida: 18, snack: 21, cena: 24 }
  const pendientes = COMIDAS.filter((c) => porComida(c).length === 0 && hora < HORA_LIMITE[c])
  const protCorta = esHoy ? avisoProteina(hora, total.prot, obj.prot) : null
  // Productos que añadiste tú a la lista de la compra para este día
  const extras = useExtras().filter((e) => e.fecha === fecha && e.alimento && e.comida && mapa.has(e.alimento))

  const pasar = props.onPasar

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between gap-2 px-1">
        <button className="btn-suave w-11 !px-0 text-xl" onClick={() => pasar(-1)} aria-label="Día anterior">‹</button>
        <div className="text-center">
          <h1 className="text-lg font-extrabold leading-tight">{esHoy ? 'Hoy' : fechaLarga(fecha)}</h1>
          {esHoy ? (
            <p className="tenue text-xs">{fechaLarga(fecha)}</p>
          ) : (
            <button className="text-xs font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => onFecha(hoy)}>Volver a hoy</button>
          )}
        </div>
        <button className="btn-suave w-11 !px-0 text-xl" disabled={esHoy} onClick={() => pasar(1)} aria-label="Día siguiente">›</button>
      </header>
      {esHoy && <Animo perfil={perfil} />}

      {/* Progreso del día */}
      <section className="tarjeta" aria-label="Progreso del día">
        <div className="flex items-center justify-around gap-3">
          <Anillo etiqueta="Proteína" valor={total.prot} objetivo={obj.prot} estado={estadoNutriente('prot', total.prot, obj.prot)} tam={156} grosor={15}>
            <span className="tenue text-[11px] font-semibold uppercase tracking-wide">Proteína</span>
            <span className="text-4xl font-extrabold tabular-nums leading-none">{fmt(total.prot)}</span>
            <span className="tenue text-xs">de {obj.prot} g</span>
            <span className="mt-0.5 text-[11px] font-semibold">{faltaProt > 0 ? `faltan ${faltaProt} g` : '¡cumplida!'}</span>
          </Anillo>
          <div className="flex flex-col items-center gap-2">
            <Anillo etiqueta="Calorías" valor={total.kcal} objetivo={obj.kcal} estado={estadoNutriente('kcal', total.kcal, obj.kcal)} tam={104} grosor={10}>
              <span className="text-xl font-extrabold tabular-nums leading-none">{fmt(total.kcal)}</span>
              <span className="tenue text-[11px]">de {fmt(obj.kcal)} kcal</span>
              {delPlan && <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-400">según el plan</span>}
            </Anillo>
            <button
              aria-pressed={!!dia?.entreno}
              onClick={() => actualizarDia(fecha, { entreno: !dia?.entreno })}
              className={`chip !px-3 !py-1.5 !text-xs ${
                dia?.entreno ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-700 dark:bg-neutral-800 dark:text-stone-300'
              }`}
            >
              {dia?.entreno ? '✓ Día de entreno (+150 kcal)' : 'Hoy entreno'}
            </button>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          <Barra etiqueta="Hidratos" unidad="g" valor={total.hc} objetivo={obj.hc} estado={estadoNutriente('hc', total.hc, obj.hc)} />
          <Barra etiqueta="Grasas" unidad="g" valor={total.grasa} objetivo={obj.grasa} estado={estadoNutriente('grasa', total.grasa, obj.grasa)} />
          <Barra etiqueta="Fibra" unidad="g" valor={total.fibra} objetivo={obj.fibra} estado={estadoNutriente('fibra', total.fibra, obj.fibra)} />
          {ver.agua && <Barra etiqueta="Agua" unidad="ml" valor={agua} objetivo={obj.agua} estado={estadoNutriente('agua', agua, obj.agua)} />}
        </div>
        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100" aria-live="polite">
          {textoAyuda(total, obj, mapa)}
        </p>
      </section>

      {comioFuera && !fuera && pendientes.length > 0 && (
        <p className="rounded-2xl bg-stone-100 p-3 text-sm dark:bg-neutral-800" role="status" data-fuera="no">
          Has apuntado algo de fuera. El resto del día sigue como estaba.{' '}
          <button className="font-semibold text-emerald-700 underline dark:text-emerald-400" onClick={() => actualizarDia(fecha, { reajustar: true })}>
            Reajustar lo que queda
          </button>
        </p>
      )}
      {fuera && (
        <p className="rounded-2xl bg-violet-100 p-3 text-sm text-violet-900 dark:bg-violet-950/70 dark:text-violet-100" role="status" data-fuera="si">
          <b>Día reajustado.</b>{' '}
          {pendientes.length
            ? `He cambiado ${pendientes.map((c) => NOMBRE_COMIDA[c].toLowerCase()).join(', ')} para cuadrar el día: te quedan ${fmt(Math.max(0, obj.kcal - total.kcal))} kcal y ${faltaProt} g de proteína.`
            : 'Ya está todo apuntado.'}{' '}
          <button className="font-semibold underline" onClick={() => actualizarDia(fecha, { reajustar: false })}>Dejarlo como estaba</button>
        </p>
      )}
      {protCorta != null && (
        <div className="rounded-2xl bg-emerald-100 p-3 text-sm text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-50" role="status">
          <p><b>Vas corto de proteína: te faltan {protCorta} g.</b> Sin cocinar, en cualquier súper o gasolinera (toca + para apuntarlo en snacks):</p>
          <ul className="mt-1.5 divide-y divide-emerald-900/10 dark:divide-emerald-100/10">
            {PROTEINA_EN_RUTA.map((x) => {
              const a = mapa.get(x.alimento)
              if (!a) return null
              return (
                <li key={x.alimento} className="flex items-center justify-between gap-2 py-1">
                  <span>{x.texto} <b className="tabular-nums">· {fmt((a.prot * x.gramos) / 100)} g</b></span>
                  <button
                    className="btn-primario !min-h-9 w-10 !px-0 text-lg"
                    aria-label={`Apuntar ${x.texto}`}
                    onClick={async () => {
                      await apuntar(fecha, 'snack', a, x.gramos)
                      avisar(`${x.texto}: apuntado en snacks`)
                    }}
                  >
                    +
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {esHoy && <Descongelar perfil={perfil} hoy={hoy} hora={hora} />}
      {esHoy && <FotosDelMes hoy={hoy} />}
      {esHoy && <AvisoCopia />}

      {hinchazonAlta && (
        <p className="rounded-2xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100" role="status">
          <b>Modo antihinchazón activo.</b> Has marcado hinchazón alta estos días, así que las recomendaciones evitan de momento los
          alimentos que pueden hinchar (legumbres, lácteos con lactosa, coles, cebolla…).
        </p>
      )}

      {plan?.tipo === 'pendiente' && (
        <p className="rounded-2xl bg-sky-100 p-3 text-sm text-sky-900 dark:bg-sky-950/70 dark:text-sky-100" role="status">
          <b>{PLAN.nombre}:</b> empieza {plan.faltan === 1 ? 'mañana' : `en ${plan.faltan} días`} (lunes 7). Hasta entonces, recomendaciones normales.
          Buen momento para hacer la compra y cocinar por adelantado.{' '}
          <button className="font-bold underline" onClick={props.onCompra}>Ver la lista de la compra</button>
        </p>
      )}
      {menu && (
        <div className="rounded-2xl bg-sky-100 p-3 text-sm text-sky-900 dark:bg-sky-950/70 dark:text-sky-100" role="status">
          <details>
            <summary className="cursor-pointer font-bold">📋 {PLAN.nombre} · semana {menu.semana} de 4</summary>
            <p className="mt-1">{menu.cambios}. Sin pan y bajo en FODMAP.</p>
            <p className="mt-1 text-xs">{HORARIO_AYUNO[menu.ayuno]}. En ayunas: agua, café solo, té e infusiones.</p>
            {dia?.entreno && <p className="mt-1 text-xs">Entreno fuerte: añade 50 g más de arroz o 150 g más de patata en la comida.</p>}
          </details>
          <button className="mt-1 text-xs font-bold underline" onClick={props.onCompra}>🛒 Lista de la compra de la semana</button>
        </div>
      )}
      {plan?.tipo === 'libre' && (
        <div className="rounded-2xl bg-sky-100 p-3 text-sm text-sky-900 dark:bg-sky-950/70 dark:text-sky-100" role="status">
          <p><b>{plan.motivo} · día libre del plan.</b> Come lo que te apetezca, pero mantén proteína en cada comida.</p>
          <p className="mt-1 text-xs">
            Para saber qué te hincha, toma solo un «sospechoso» (pan, cebolla, legumbres o leche) y puntúa mañana tu hinchazón.
            Al día siguiente: ayuno de 14 h y agua abundante.
          </p>
        </div>
      )}

      {COMIDAS.map((c) => {
        // Con menú del plan: 1.ª opción = plato del plan (cantidades fijas); las otras, alternativas compatibles
        const mio = platoMio(miPlan, fecha, c)
        const opciones = opcionesDeComida(c, fecha, mapa, { menu, evitar, platos, compatibles, mio })
        const indice = opciones.length ? (dia?.opcion?.[c] ?? 0) % opciones.length : 0
        const restante = fuera ? metaRestante(c, obj, total, pendientes) : null
        const tuyos = extras.filter((e) => e.comida === c)
        const sitio = totalRegistros(tuyos.map((e) => ({ gramos: e.gramos ?? 0, por100: mapa.get(e.alimento!)! })))
        const normal = restante ?? (c === 'cena' ? cena : metaComida(c, obj))
        // El plato recomendado se encoge para dejar sitio a lo que has añadido tú
        const meta = tuyos.length ? { ...normal, kcal: Math.max(normal.kcal * 0.5, normal.kcal - sitio.kcal), prot: Math.max(normal.prot * 0.5, normal.prot - sitio.prot) } : normal
        const tarjetas: Tarjeta[] = opciones.map((plato, i) => {
          const delPlan = !!menu && i === 0
          // Comiendo fuera, también el plato del plan se ajusta a lo que queda del día
          const fijo = delPlan && !restante?.ajuste
          return {
            rec: fijo ? (tuyos.length ? platoReducido(plato, mapa, sitio.kcal) : platoFijo(plato, mapa)) : escalarPlato(plato, meta, mapa),
            titulo: delPlan ? PLAN.nombre : menu ? 'Alternativa compatible' : mio && i === 0 ? 'Mi plan' : 'Recomendación',
            reajuste: !restante && c === 'cena' && cena.reajustada && !delPlan ? cena.extraProt : 0,
            ajusteFuera: restante?.ajuste ?? 0,
          }
        })
        return (
          <BloqueComida
            key={c}
            comida={c}
            fecha={fecha}
            dia={dia}
            registros={porComida(c)}
            deAyer={deAyer.filter((r) => r.comida === c)}
            extras={tuyos}
            mapa={mapa}
            tarjetas={tarjetas}
            indice={indice}
            onAnadir={() => props.onAnadir(c)}
          />
        )
      })}

      {/* Agua (opcional: se activa en Ajustes) */}
      {ver.agua && (<section className="tarjeta">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">Agua</h2>
            <p className="tenue text-sm tabular-nums">
              <b className="text-stone-900 dark:text-stone-100">{fmt(agua)} ml</b> de {fmt(obj.agua)} ml · {Math.round(agua / VASO_ML)} vasos
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-suave w-11 !px-0 text-xl" disabled={agua <= 0} onClick={() => moverAgua(fecha, -VASO_ML)} aria-label="Quitar 250 ml">−</button>
            <button className="btn bg-sky-600 text-white hover:bg-sky-700" onClick={() => moverAgua(fecha, VASO_ML)}>+250 ml</button>
          </div>
        </div>
      </section>)}

      {ver.hinchazon && <Hinchazon fecha={fecha} dia={dia} />}
      {ver.hinchazon && <Consejo fecha={fecha} />}
    </div>
  )
}

function BloqueComida(props: {
  comida: Comida
  fecha: string
  dia: Dia | undefined
  registros: Registro[]
  deAyer: Registro[]
  extras: Extra[]
  mapa: Map<string, Alimento>
  tarjetas: Tarjeta[]
  indice: number
  onAnadir: () => void
}) {
  const { comida, fecha, registros, mapa, tarjetas, indice } = props
  const n = tarjetas.length
  const recomendado = tarjetas[indice]?.rec ?? null
  const [verSugerencia, setVerSugerencia] = useState(false)
  const [editando, setEditando] = useState<Registro | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [verReceta, setVerReceta] = useState(false)
  const [comoFuera, setComoFuera] = useState(false)
  const total = totalRegistros(registros)
  const hayApuntes = registros.length > 0
  const mostrar = n > 0 && (!hayApuntes || verSugerencia)
  const elegir = (i: number) => actualizarDia(fecha, { opcion: { ...props.dia?.opcion, [comida]: ((i % n) + n) % n } })

  // Carrusel: se desliza con el dedo; la opción visible queda guardada como elegida
  const carril = useRef<HTMLDivElement>(null)
  const montado = useRef(false)
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  const visible = () => {
    const el = carril.current
    if (!el) return indice
    const distancia = (i: number) => Math.abs((el.children[i] as HTMLElement).offsetLeft - el.offsetLeft - el.scrollLeft)
    let mejor = 0
    for (let i = 1; i < el.children.length; i++) if (distancia(i) < distancia(mejor)) mejor = i
    return mejor
  }
  useLayoutEffect(() => {
    const el = carril.current
    if (!el) {
      montado.current = false
      return
    }
    const destino = el.children[indice] as HTMLElement | undefined
    if (destino && visible() !== indice)
      el.scrollTo({ left: destino.offsetLeft - el.offsetLeft, behavior: montado.current ? 'smooth' : 'instant' })
    montado.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice, mostrar, fecha])
  useEffect(() => () => clearTimeout(espera.current), [])
  const alDeslizar = () => {
    clearTimeout(espera.current)
    espera.current = setTimeout(() => {
      const i = visible()
      if (i !== indice) elegir(i)
    }, 140)
  }

  return (
    <section className="tarjeta" aria-label={NOMBRE_COMIDA[comida]}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold"><span aria-hidden>{ICONO_COMIDA[comida]} </span>{NOMBRE_COMIDA[comida]}</h2>
        <div className="flex items-center gap-2">
          {hayApuntes && (
            <span className="tabular-nums text-xs">
              <b>{fmt(total.kcal)} kcal</b> · <b className="text-emerald-700 dark:text-emerald-400">P {fmt(total.prot)} g</b>
            </span>
          )}
          {recomendado && (!hayApuntes || verSugerencia || recomendado.items.every((i) => registros.some((r) => r.alimentoId === i.alimento))) && (
            <button
              className="chip bg-emerald-100 !px-3 !py-1.5 !text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              onClick={() => setVerReceta(true)}
              aria-label={`Receta de ${recomendado.plato.nombre}`}
            >
              ⓘ Receta
            </button>
          )}
        </div>
      </div>

      {mostrar && (
        <div
          ref={carril}
          onScroll={alDeslizar}
          className="-mx-1 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-roledescription="carrusel"
          aria-label={`Opciones de ${NOMBRE_COMIDA[comida].toLowerCase()}: desliza para cambiar`}
        >
          {tarjetas.map((t, i) => (
            <div
              key={t.rec.plato.id}
              aria-hidden={i !== indice}
              className="flex w-full shrink-0 snap-center snap-always flex-col rounded-xl border border-dashed border-emerald-400/70 bg-emerald-50/60 p-3 dark:border-emerald-700 dark:bg-emerald-950/30"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  {t.titulo} · opción {i + 1} de {n}
                </span>
                <span className="flex gap-1" aria-hidden>
                  {tarjetas.map((_, j) => (
                    <i key={j} className={`h-1.5 w-1.5 rounded-full ${j === i ? 'bg-emerald-600' : 'bg-emerald-600/25'}`} />
                  ))}
                </span>
              </div>
              <p className="mt-1 font-semibold leading-snug">{t.rec.plato.nombre}</p>
              <Ingredientes items={t.rec.items} mapa={mapa} className="mt-1.5 text-xs" />
              <MacrosLinea m={t.rec.macros} className="mt-1.5" />
              {(t.reajuste > 0 || t.ajusteFuera !== 0 || t.rec.puedeHinchar || t.rec.plato.minutos != null) && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {t.rec.plato.minutos != null && (
                    <span className="chip bg-stone-200/80 text-stone-700 dark:bg-neutral-800 dark:text-stone-300">⏱ {t.rec.plato.minutos} min</span>
                  )}
                  {t.ajusteFuera !== 0 && (
                    <span className="chip bg-violet-600 text-white">
                      {t.ajusteFuera > 0 ? 'Más cantidad' : 'Más ligero'}: día reajustado
                    </span>
                  )}
                  {t.reajuste > 0 && (
                    <span className="chip bg-emerald-600 text-white">Cena reajustada: +{t.reajuste} g de proteína para compensar</span>
                  )}
                  {t.rec.puedeHinchar && (
                    <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">Lleva algo que puede hinchar</span>
                  )}
                </div>
              )}
              <div className="mt-auto flex gap-2 pt-3">
                <button
                  className="btn-primario flex-1"
                  tabIndex={i === indice ? 0 : -1}
                  onClick={() => unaVez(async () => {
                    await apuntarVarios(fecha, comida, t.rec.items, mapa)
                    setVerSugerencia(false)
                    avisar(`Añadido a ${NOMBRE_COMIDA[comida].toLowerCase()}`)
                  })}
                >
                  ✓ Lo he comido
                </button>
                {n > 1 && (
                  <button className="btn-suave" tabIndex={i === indice ? 0 : -1} onClick={() => elegir(i + 1)}>
                    ↻ Otra opción
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {props.extras.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {props.extras.map((e) => {
            const a = mapa.get(e.alimento!)!
            const m = macrosDe(a, e.gramos ?? 0)
            return (
              <li key={e.id} className="flex items-center gap-2 rounded-xl bg-violet-50 p-2 pl-3 dark:bg-violet-950/30">
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">De tu lista de la compra</span>
                  <span className="block text-sm font-medium leading-snug">{a.nombre}</span>
                  <span className="tenue block tabular-nums text-xs">{e.gramos} g · {fmt(m.kcal)} kcal · P {fmt(m.prot)} g</span>
                </span>
                <button className="tenue min-h-11 w-8 text-lg" onClick={() => quitarExtras([e.id])} aria-label={`Quitar ${a.nombre} del menú`}>✕</button>
                <button
                  className="btn-primario"
                  onClick={async () => {
                    await apuntar(fecha, comida, a, e.gramos ?? 0)
                    await quitarExtras([e.id])
                    avisar(`${a.nombre}: apuntado`)
                  }}
                >
                  ✓ Comido
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {hayApuntes && (
        <ul className="mt-2 divide-y divide-stone-200 dark:divide-neutral-800">
          {registros.map((r) => {
            const m = macrosDe(r.por100, r.gramos)
            // Si lo apuntado son raciones enteras (1 porción, 2 huevos…), se puede sumar o quitar una de un toque
            const racion = mapa.get(r.alimentoId)?.racion
            const veces = racion ? r.gramos / racion.gramos : 0
            const porRaciones = racion && veces >= 0.99 && Math.abs(veces - Math.round(veces)) < 0.02
            const poner = (n: number) => db.registros.update(r.id!, { gramos: Math.round(n * racion!.gramos) })
            return (
              <li key={r.id} className="flex items-center gap-1">
                <button className="min-h-12 flex-1 py-1.5 text-left" onClick={() => setEditando(r)} aria-label={`Editar ${r.nombre}`}>
                  <span className="block text-sm font-medium leading-snug">{r.nombre} <Peso id={r.alimentoId} /></span>
                  <span className="tenue block tabular-nums text-xs">
                    {fmt(r.gramos)} g · {fmt(m.kcal)} kcal · <span className="font-semibold text-emerald-700 dark:text-emerald-400">P {fmt(m.prot)}</span> · HC {fmt(m.hc)} · G {fmt(m.grasa)}
                  </span>
                </button>
                {porRaciones && (
                  <span className="flex shrink-0 items-center rounded-xl bg-stone-200/70 dark:bg-neutral-800" role="group" aria-label={`Raciones de ${r.nombre} (${racion.nombre})`}>
                    <button className="min-h-11 w-10 text-xl font-semibold disabled:opacity-30" disabled={Math.round(veces) <= 1} onClick={() => poner(Math.round(veces) - 1)} aria-label="Quitar una">−</button>
                    <span className="min-w-5 text-center text-sm font-bold tabular-nums" aria-live="polite">{Math.round(veces)}</span>
                    <button className="min-h-11 w-10 text-xl font-semibold" onClick={() => poner(Math.round(veces) + 1)} aria-label="Añadir una más">+</button>
                  </span>
                )}
                <button className="tenue min-h-11 w-10 text-lg" onClick={() => db.registros.delete(r.id!)} aria-label={`Borrar ${r.nombre}`}>✕</button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-suave flex-1" onClick={props.onAnadir}>+ Añadir</button>
        <button className="btn-suave" onClick={() => setComoFuera(true)}>✍ A ojo</button>
        {!hayApuntes && props.deAyer.length > 0 && (
          <button
            className="btn-suave"
            onClick={() => unaVez(async () => {
              await copiarRegistros(props.deAyer, fecha)
              avisar(`Copiado lo de ayer (${fmt(totalRegistros(props.deAyer).prot)} g de proteína)`)
            })}
          >
            ↺ Lo mismo que ayer
          </button>
        )}
        {hayApuntes && recomendado && (
          <button className="btn-suave" onClick={() => setVerSugerencia((v) => !v)}>{verSugerencia ? 'Ocultar sugerencia' : 'Sugerencia'}</button>
        )}
        {registros.length >= 2 && (
          <button className="btn-suave" onClick={() => setGuardando(true)} aria-label="Guardar como comida habitual">★ Habitual</button>
        )}
      </div>

      {editando && (
        <HojaAlimento
          nombre={editando.nombre}
          por100={editando.por100}
          racion={mapa.get(editando.alimentoId)?.racion}
          gramosIniciales={editando.gramos}
          textoBoton="Guardar cambios"
          onCerrar={() => setEditando(null)}
          onGuardar={async (gramos) => {
            await db.registros.update(editando.id!, { gramos })
            setEditando(null)
          }}
          onBorrar={async () => {
            await db.registros.delete(editando.id!)
            setEditando(null)
          }}
        />
      )}
      {comoFuera && <HojaAOjo comida={comida} fecha={fecha} mapa={mapa} onCerrar={() => setComoFuera(false)} />}
      {verReceta && recomendado && <HojaReceta rec={recomendado} mapa={mapa} onCerrar={() => setVerReceta(false)} />}
      {guardando && <GuardarHabitual comida={comida} registros={registros} onCerrar={() => setGuardando(false)} />}
    </section>
  )
}

/** Apuntar algo imprevisto sin saber cantidades: se escribe qué ha sido y se elige el tamaño */
function HojaAOjo({ comida, fecha, mapa, onCerrar }: { comida: Comida; fecha: string; mapa: Map<string, Alimento>; onCerrar: () => void }) {
  const [texto, setTexto] = useState('')
  const todos = useMemo(() => [...mapa.values()], [mapa])
  const encontrados = useMemo(() => buscarAOjo(texto, todos), [texto, todos])
  const escrito = palabrasClave(texto).length > 0
  const lista = escrito
    ? [...encontrados, ...A_OJO_GENERICOS.slice(1).map((id) => mapa.get(id)!)]
    : [...A_OJO_GENERICOS, ...COMIDAS_FUERA].map((id) => mapa.get(id)!)
  const limpio = (n: string) => n.replace(/^(Fuera|A ojo): /, '').replace(' (aprox.)', '').replace(/^./, (x) => x.toUpperCase())
  return (
    <Hoja titulo={`${NOMBRE_COMIDA[comida]} a ojo`} onCerrar={onCerrar}>
      <p className="tenue mb-2 text-sm">Escribe lo que ha sido y elige cuánto. No hace falta pesar nada: lo apunto aproximado y reajusto el resto del día.</p>
      <label className="etiqueta" htmlFor="a-ojo">¿Qué has comido?</label>
      <input id="a-ojo" className="campo" type="search" enterKeyHint="search" placeholder="burrito, salchichas con salsa, pizza…" value={texto} onChange={(e) => setTexto(e.target.value)} />
      {escrito && encontrados.length === 0 && (
        <p className="mt-3 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100">No tengo «{texto.trim()}». Elige el tamaño de la comida y vale igual:</p>
      )}
      {escrito && encontrados.length > 0 && <p className="tenue mt-3 text-xs font-semibold uppercase tracking-wide">Lo que más se parece</p>}
      <ul className="mt-2 space-y-2">
        {lista.filter(Boolean).map((a, i) => {
          const generico = A_OJO_GENERICOS.includes(a.id)
          return (
            <li key={a.id} className="rounded-xl bg-stone-100 p-3 dark:bg-neutral-800">
              {escrito && generico && i === encontrados.length && encontrados.length > 0 && <p className="tenue mb-1 text-[11px] font-semibold uppercase tracking-wide">O solo el tamaño</p>}
              <p className="text-sm font-semibold leading-snug">{limpio(a.nombre)}</p>
              <p className="tenue text-xs">Normal = {a.racion.nombre}</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TAMANOS.map((t) => {
                  const g = gramosAOjo(a, t.factor)
                  const m = macrosDe(a, g)
                  return (
                    <button
                      key={t.id}
                      className={`rounded-lg px-1 py-2 text-center ${t.id === 'normal' ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-neutral-700'}`}
                      aria-label={`${limpio(a.nombre)}: ${t.nombre}, ${fmt(m.kcal)} kcal`}
                      onClick={async () => {
                        await apuntar(fecha, comida, a, g)
                        onCerrar()
                        avisar(`Apuntado a ojo: ${fmt(m.kcal)} kcal y ${fmt(m.prot)} g de proteína`)
                      }}
                    >
                      <span className="block text-sm font-semibold">{t.nombre}</span>
                      <span className="block tabular-nums text-[11px] opacity-80">{fmt(m.kcal)} kcal · P {fmt(m.prot)}</span>
                    </button>
                  )
                })}
              </div>
            </li>
          )
        })}
      </ul>
      <p className="tenue mt-3 text-xs">Son valores aproximados. Si luego sabes más, toca el apunte y corrige los gramos.</p>
    </Hoja>
  )
}

export function HojaReceta({ rec, mapa, onCerrar, onComer }: { rec: PlatoEscalado; mapa: Map<string, Alimento>; onCerrar: () => void; onComer?: () => void }) {
  const receta = recetaDe(rec.plato, rec.items, mapa)
  return (
    <Hoja titulo={rec.plato.nombre} onCerrar={onCerrar}>
      <div className="flex flex-wrap items-center gap-2">
        {rec.plato.minutos != null && <span className="chip bg-stone-200/80 text-stone-700 dark:bg-neutral-800 dark:text-stone-300">⏱ {rec.plato.minutos} min</span>}
        <MacrosLinea m={rec.macros} />
      </div>
      <h3 className="mt-4 text-sm font-bold">Ingredientes</h3>
      <Ingredientes items={rec.items} mapa={mapa} className="mt-1 text-sm" />
      <p className="tenue mt-2 text-xs">
        <b>Crudo</b>: pésalo antes de cocinar. <b>Hecho</b>: pésalo ya cocinado; debajo tienes lo que es en crudo, por si prefieres pesarlo antes.
      </p>
      <h3 className="mt-4 text-sm font-bold">Cómo se hace</h3>
      <ol className="mt-1 space-y-2 text-sm leading-snug">
        {receta.pasos.map((paso, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span>
            <span>{paso}</span>
          </li>
        ))}
      </ol>
      {receta.bases?.map((e) => <div key={e.id} className="mt-4"><FichaElaboracion e={e} /></div>)}
      {receta.truco && (
        <p className="mt-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100"><b>Para darle sabor:</b> {receta.truco}</p>
      )}
      {receta.llevar && (
        <p className="mt-2 rounded-xl bg-sky-100 p-3 text-sm text-sky-900 dark:bg-sky-950/70 dark:text-sky-100"><b>Para llevar:</b> {receta.llevar}</p>
      )}
      {onComer && <button className="btn-primario mt-4 !min-h-12 w-full" onClick={onComer}>✓ Apuntarlo hoy</button>}
    </Hoja>
  )
}

/** Qué sacar del congelador esta noche para mañana */
function Descongelar({ perfil, hoy, hora }: { perfil: Perfil; hoy: string; hora: number }) {
  const { mapa } = useCatalogo()
  const fechas = useMemo(() => [sumarDias(hoy, 1)], [hoy])
  const manana = paraDescongelar(useMenuDias(perfil, fechas)[0].comidas.map((c) => c.items), mapa)
  const toca = hora >= 18 && manana.length > 0

  return (
    <div className={`rounded-2xl p-3 text-sm ${toca ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-100'}`} role="status">
      <p>
        <b>❄ Para mañana:</b>{' '}
        {manana.length ? `saca esta noche del congelador ${textoDescongelar(manana)}.` : 'no hay nada que descongelar.'}
      </p>
    </div>
  )
}

/** Lo primero al abrir: una frase para arrancar y, debajo, hacia dónde va esta persona. La primera vez, pide elegir objetivos. */
function Animo({ perfil }: { perfil: Perfil }) {
  const [eligiendo, setEligiendo] = useState(false)
  const [metas, setMetas] = useState<Meta[]>(perfil.metas ?? [])
  const caja = useRef<HTMLDivElement>(null)
  // Solo se abre sola una vez, y nunca desde la página de al lado (la que está oculta mientras miras otro día)
  useEffect(() => {
    if (perfil.metas?.length || objetivosPreguntados || caja.current?.closest('[inert]')) return
    objetivosPreguntados = true
    setEligiendo(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
    <div ref={caja} className="rounded-2xl bg-emerald-600 p-4 text-white">
      <p className="text-base font-bold leading-snug">«{FRASE_DE_ESTA_VEZ}»</p>
      {!perfil.metas?.length && (
        <button className="mt-2 text-left text-xs font-medium text-emerald-50 underline" onClick={() => setEligiendo(true)}>Elige tus objetivos</button>
      )}
    </div>
      {eligiendo && (
        <Hoja titulo="¿Cuáles son tus objetivos?" onCerrar={() => setEligiendo(false)}>
          <SelectorMetas valor={metas} onCambio={setMetas} />
          <button
            className="btn-primario mt-4 w-full"
            disabled={metas.length === 0}
            onClick={async () => {
              await guardarPerfil({ ...perfil, metas })
              setEligiendo(false)
              avisar('Objetivos guardados. Puedes cambiarlos en Ajustes')
            }}
          >
            Guardar mis objetivos
          </button>
        </Hoja>
      )}
    </>
  )
}

/** El día 1 de cada mes (y hasta el 5, por si se pasa): recordatorio de hacerse las fotos de progreso */
function FotosDelMes({ hoy }: { hoy: string }) {
  const mes = hoy.slice(0, 7)
  const [hecho, setHecho] = useState(() => localStorage.getItem('fotosMes') === mes)
  const [info, setInfo] = useState(false)
  if (hecho || Number(hoy.slice(8, 10)) > 5) return null
  return (
    <div className="rounded-2xl bg-violet-100 p-3 text-sm text-violet-950 dark:bg-violet-950/50 dark:text-violet-100" role="status">
      <div className="flex items-start gap-2">
        <p className="flex-1">
          <b>📸 Fotos del mes.</b> Empieza un mes nuevo: hazte hoy tus fotos para ver cómo vas cambiando.
        </p>
        <button
          className="chip shrink-0 bg-white/70 !px-3 !py-1.5 !text-xs font-semibold text-violet-900 dark:bg-violet-900 dark:text-violet-100"
          aria-expanded={info}
          onClick={() => setInfo((v) => !v)}
        >
          ⓘ Info
        </button>
      </div>
      {info && (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-snug">
          <li>Siempre en el mismo sitio y con la misma luz (mejor de día, frente a una ventana).</li>
          <li>A la misma hora: por la mañana, en ayunas y después de ir al baño.</li>
          <li>Tres fotos: de frente, de lado y de espaldas. Relajado, sin meter barriga ni sacar músculo.</li>
          <li>La misma ropa cada mes (o la misma ropa interior) y el móvil a la misma altura y distancia: apóyalo y usa el temporizador.</li>
          <li>Guárdalas en un álbum del móvil solo para esto, y compara mes con mes, no día con día.</li>
          <li>Aprovecha y apunta hoy también tu peso y tu cintura en Progreso.</li>
        </ul>
      )}
      <div className="mt-2 flex gap-2">
        <button
          className="btn flex-1 bg-violet-700 text-white hover:bg-violet-800"
          onClick={() => {
            localStorage.setItem('fotosMes', mes)
            setHecho(true)
            avisar('Fotos del mes: hecho. Hasta el día 1')
          }}
        >
          ✓ Ya las tengo
        </button>
      </div>
    </div>
  )
}

function AvisoCopia() {
  const { diasSin } = useCopia()
  if (diasSin == null) return null
  return (
    <div className="rounded-2xl bg-stone-200/80 p-3 text-sm dark:bg-neutral-800" role="status">
      <p>
        <b>Llevas {diasSin} días sin guardar copia.</b> Tus datos solo están en este móvil: guarda una copia en Archivos o iCloud por si acaso.
      </p>
      <div className="mt-2 flex gap-2">
        <button className="btn-primario flex-1" onClick={async () => (await guardarCopia()) && avisar('Copia guardada')}>Guardar copia</button>
        <button className="btn-suave" onClick={() => posponerAviso()}>Ahora no</button>
      </div>
    </div>
  )
}

function GuardarHabitual({ comida, registros, onCerrar }: { comida: Comida; registros: Registro[]; onCerrar: () => void }) {
  const [nombre, setNombre] = useState(`Mi ${NOMBRE_COMIDA[comida].toLowerCase().replace(/s$/, '')} habitual`)
  return (
    <Hoja titulo="Guardar como comida habitual" onCerrar={onCerrar}>
      <p className="tenue mb-3 text-sm">
        Guarda estos {registros.length} alimentos juntos para añadirlos de un toque otro día desde «Añadir».
      </p>
      <label className="etiqueta" htmlFor="nombre-habitual">Nombre</label>
      <input id="nombre-habitual" className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus onFocus={(e) => e.target.select()} />
      <p className="tenue mt-2 text-xs">{registros.map((r) => `${fmt(r.gramos)} g ${r.nombre}`).join(' · ')}</p>
      <button
        className="btn-primario mt-4 !min-h-12 w-full"
        disabled={!nombre.trim()}
        onClick={async () => {
          await db.habituales.add({ nombre: nombre.trim(), items: registros.map((r) => ({ alimento: r.alimentoId, gramos: r.gramos })) })
          avisar('Comida habitual guardada')
          onCerrar()
        }}
      >
        Guardar
      </button>
    </Hoja>
  )
}

function Hinchazon({ fecha, dia }: { fecha: string; dia: Dia | undefined }) {
  const [nota, setNota] = useState('')
  const cargado = dia !== undefined
  useEffect(() => {
    setNota(dia?.nota ?? '')
    // Solo al cambiar de día o al terminar de cargar: mientras se escribe manda el estado local
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, cargado])
  return (
    <section className="tarjeta">
      <h2 className="font-bold">Hinchazón del día</h2>
      <p className="tenue text-xs">1 = nada · 5 = mucha. Toca otra vez para quitarla.</p>
      <div className="mt-2 grid grid-cols-5 gap-1.5" role="group" aria-label="Hinchazón del 1 al 5">
        {NIVELES_HINCHAZON.map((texto, i) => {
          const n = i + 1
          const activo = dia?.hinchazon === n
          const color = n >= 4 ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'
          return (
            <button
              key={n}
              aria-pressed={activo}
              onClick={() => actualizarDia(fecha, { hinchazon: activo ? undefined : n })}
              className={`flex min-h-14 flex-col items-center justify-center rounded-xl text-lg font-bold ${activo ? color : 'bg-stone-100 dark:bg-neutral-800'}`}
            >
              {n}
              <span className="text-[10px] font-medium opacity-80">{texto}</span>
            </button>
          )
        })}
      </div>
      <label className="etiqueta mt-3" htmlFor={`nota-dia-${fecha}`}>Nota (opcional)</label>
      <textarea
        id={`nota-dia-${fecha}`}
        className="campo py-2"
        rows={2}
        placeholder="Cómo te has sentido, qué te ha sentado mal…"
        value={nota}
        onChange={(e) => {
          setNota(e.target.value)
          actualizarDia(fecha, { nota: e.target.value || undefined })
        }}
      />
    </section>
  )
}

function Consejo({ fecha }: { fecha: string }) {
  const [salto, setSalto] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setSalto((s) => s + 1), 12_000)
    return () => clearInterval(id)
  }, [])
  const i = (((numeroDia(fecha) + salto) % CONSEJOS.length) + CONSEJOS.length) % CONSEJOS.length
  return (
    <button className="tarjeta block w-full text-left" onClick={() => setSalto((s) => s + 1)} aria-label="Consejo antihinchazón. Toca para ver otro.">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400">
        Consejo antihinchazón · {i + 1}/{CONSEJOS.length}
      </span>
      <span className="mt-1 block text-sm leading-snug">{CONSEJOS[i]}</span>
    </button>
  )
}
