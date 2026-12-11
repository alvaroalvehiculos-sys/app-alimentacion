import { useMemo, useRef, useState } from 'react'
import FormularioPerfil, { perfilValido } from '../components/FormularioPerfil'
import { avisar, Segmentos } from '../components/ui'
import { guardarCopia } from '../copia'
import { borrarTodo, guardarPerfil, importarDatos } from '../db'
import { PLAN } from '../data/plan'
import {
  guardarGustos, guardarMiPlan, guardarModoObjetivos, guardarPlanTipo, useCatalogo, useCopia, useGustos, useMiPlan, useModoObjetivos, useVer, guardarVer, usePlanTipo, useTema, type Tema,
} from '../hooks'
import { planSugerido, type ModoObjetivos, type PlanTipo } from '../lib/plan'
import { PLATOS } from '../data/platos'
import { cocinaDe, COCINAS, filtrarPlatos, GRUPOS_GUSTO } from '../lib/recomendaciones'
import { fechaCorta } from '../lib/fechas'
import { COMIDAS, NOMBRE_COMIDA, type Perfil } from '../types'

const DIAS_SEMANA: [n: number, corto: string, largo: string][] = [[1, 'L', 'lunes'], [2, 'M', 'martes'], [3, 'X', 'miércoles'], [4, 'J', 'jueves'], [5, 'V', 'viernes'], [6, 'S', 'sábado'], [0, 'D', 'domingo']]
const sinTildes = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export default function Ajustes({ perfil }: { perfil: Perfil }) {
  const [borrador, setBorrador] = useState<Partial<Perfil>>(perfil)
  const [tema, setTema] = useTema()
  const archivo = useRef<HTMLInputElement>(null)
  const planTipo = usePlanTipo()
  const planActivo = planTipo === 'diciembre'
  const miPlan = useMiPlan() ?? {}
  const [diaPlan, setDiaPlan] = useState(1)
  const [semilla, setSemilla] = useState(0)
  const gustos = useGustos()
  const ver = useVer(perfil)
  const { mapa, lista } = useCatalogo()
  const [busca, setBusca] = useState('')
  const platosValidos = useMemo(() => filtrarPlatos(PLATOS, gustos), [gustos])
  const encontrados = useMemo(() => {
    const t = sinTildes(busca.trim())
    if (t.length < 2) return []
    return lista.filter((a) => sinTildes(a.nombre).includes(t) && !gustos.noMeGusta.includes(a.id)).slice(0, 6)
  }, [busca, lista, gustos.noMeGusta])
  const modo = useModoObjetivos()
  const { ultima } = useCopia()
  const diasCopia = ultima == null ? null : Math.floor((Date.now() - ultima) / 86_400_000)

  const cambiar = (p: Partial<Perfil>) => {
    setBorrador(p)
    if (perfilValido(p)) guardarPerfil(p) // sin botón de guardar: se aplica al momento
  }

  const exportar = async () => {
    if (await guardarCopia()) avisar('Copia guardada')
  }

  const importar = async (f: File | undefined) => {
    if (!f) return
    if (!confirm('Importar una copia sustituye TODOS los datos actuales de la app. ¿Continuar?')) return
    try {
      await importarDatos(await f.text())
      avisar('Copia importada')
      setTimeout(() => location.reload(), 600)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'No se ha podido importar el archivo.')
    }
  }

  return (
    <div className="space-y-4">
      <header className="px-1">
        <h1 className="text-lg font-extrabold leading-tight">Ajustes</h1>
        <p className="tenue text-xs">Los cambios se aplican al instante.</p>
      </header>

      <FormularioPerfil perfil={borrador} onCambio={cambiar} />
      {!perfilValido(borrador) && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100">
          Hay algún dato vacío o fuera de rango; hasta que lo corrijas se mantienen los objetivos anteriores.
        </p>
      )}

      <section className="tarjeta" id="mi-plan">
        <h2 className="font-bold">Mi plan de comidas</h2>
        <p className="tenue mb-2 text-xs">Elige qué quieres que te ponga la app cada día en «Hoy» y en la lista de la compra.</p>
        <Segmentos<PlanTipo>
          etiqueta="Qué plan sigo"
          valor={planTipo}
          onCambio={guardarPlanTipo}
          opciones={[{ valor: 'diciembre', texto: 'El de diciembre' }, { valor: 'mio', texto: 'El mío' }, { valor: 'ninguno', texto: 'Ninguno' }]}
        />
        <p className="tenue mt-2 text-xs">
          {planTipo === 'diciembre' && <>
            <b>{PLAN.nombre}.</b> Del {fechaCorta(PLAN.desde)} al {fechaCorta(PLAN.hasta)}: menú fijo de lunes a sábado (bajo en FODMAP, sin pan),
            domingos y festivos libres.
          </>}
          {planTipo === 'mio' && <><b>Lo defines tú.</b> Eliges qué plato quieres cada día de la semana y la app ajusta las cantidades a tus objetivos.</>}
          {planTipo === 'ninguno' && <><b>Sin plan.</b> La app te recomienda cada día platos distintos según tus objetivos y tus gustos.</>}
        </p>
        {planTipo === 'mio' && (
          <div className="mt-3 space-y-3" data-miplan>
            <div className="flex gap-2">
              <button
                className="btn-suave flex-1 !text-sm"
                onClick={async () => {
                  if (Object.values(miPlan).some((d) => Object.keys(d).length) && !confirm('Se cambian todos los platos de tu plan por otras ideas. ¿Seguir?')) return
                  await guardarMiPlan(planSugerido(platosValidos, semilla))
                  setSemilla(semilla + 3)
                  avisar('Plan rellenado. Cambia lo que no te guste')
                }}
              >
                ✨ Rellénamelo con ideas
              </button>
              <button
                className="btn-suave !text-sm"
                onClick={() => { if (confirm('¿Vaciar todo tu plan?')) guardarMiPlan({}) }}
              >
                Vaciar
              </button>
            </div>
            <div className="flex gap-1" role="group" aria-label="Día de la semana">
              {DIAS_SEMANA.map(([n, corto, largo]) => (
                <button
                  key={n}
                  aria-pressed={diaPlan === n}
                  aria-label={largo}
                  onClick={() => setDiaPlan(n)}
                  className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${diaPlan === n ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-neutral-800'}`}
                >
                  {corto}
                  <span className="block text-[9px] font-normal leading-none">{Object.keys(miPlan[n] ?? {}).length}/4</span>
                </button>
              ))}
            </div>
            {COMIDAS.map((c) => (
              <div key={c}>
                <label className="etiqueta" htmlFor={`plan-${c}`}>{NOMBRE_COMIDA[c]} del {DIAS_SEMANA.find(([n]) => n === diaPlan)![2]}</label>
                <select
                  id={`plan-${c}`}
                  className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                  value={miPlan[diaPlan]?.[c] ?? ''}
                  onChange={(e) => {
                    const dia = { ...(miPlan[diaPlan] ?? {}) }
                    if (e.target.value) dia[c] = e.target.value
                    else delete dia[c]
                    guardarMiPlan({ ...miPlan, [diaPlan]: dia })
                  }}
                >
                  <option value="">Lo que recomiende la app</option>
                  {PLATOS.filter((x) => x.comida === c).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                </select>
              </div>
            ))}
            <p className="tenue text-xs">
              Se guarda solo. Tu plato sale el primero en «Hoy» ese día de la semana; deslizando tienes otras dos opciones por si no te apetece.
            </p>
          </div>
        )}
        {planActivo && (
          <div className="mt-3">
            <p className="text-sm font-semibold">Objetivos en los días del plan</p>
            <p className="tenue mb-2 text-xs">
              El menú del plan suma menos calorías que las que salen de tu perfil. «Los del plan»: cumplir el menú es llegar al 100 %.
              «Los de mi perfil»: se mantienen tus objetivos calculados y verás que el menú se queda corto.
            </p>
            <Segmentos<ModoObjetivos>
              etiqueta="Objetivos en los días del plan"
              valor={modo}
              onCambio={guardarModoObjetivos}
              opciones={[{ valor: 'plan', texto: 'Los del plan' }, { valor: 'calculado', texto: 'Los de mi perfil' }]}
            />
            <p className="tenue mt-2 text-xs">
              {Object.values(perfil.manual ?? {}).some((v) => v != null) ? 'Las cifras que has escrito tú se respetan siempre, también en los días del plan. ' : ''}
              Para cambiar tus objetivos o poner tus propias cifras:{' '}
              <button
                className="font-semibold text-emerald-700 underline dark:text-emerald-400"
                onClick={() => document.getElementById('mis-objetivos')?.scrollIntoView({ behavior: 'smooth' })}
              >
                ir a «¿Cuáles son tus objetivos?»
              </button>
            </p>
          </div>
        )}
      </section>

      <section className="tarjeta space-y-3" data-ver>
        <h2 className="font-bold">Qué quiero ver en «Hoy»</h2>
        <p className="tenue text-xs">Cuanto menos tengas que apuntar, más fácil seguir. Activa solo lo que vayas a usar.</p>
        {([['agua', '💧 Agua', 'Apuntar los vasos de agua del día.'], ['hinchazon', '🍃 Hinchazón', 'Puntuar la hinchazón del día y ver consejos para evitarla.']] as const).map(([k, nombre, detalle]) => (
          <label key={k} className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-emerald-600" checked={ver[k]} onChange={(e) => guardarVer({ ...ver, [k]: e.target.checked })} />
            <span>
              <span className="block text-sm font-semibold">{nombre}</span>
              <span className="tenue block text-xs">{detalle}</span>
            </span>
          </label>
        ))}
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="font-bold">Mis gustos</h2>
        <div>
          <p className="text-sm font-semibold">Cuánto quiero cocinar</p>
          <div className="mt-2 grid gap-2" data-cocina>
            {COCINAS.map((k) => {
              const activo = cocinaDe(gustos) === k.id
              return (
                <button
                  key={k.id}
                  aria-pressed={activo}
                  onClick={() => guardarGustos({ ...gustos, cocina: k.id, cocinarPoco: k.id === 'minimo' || k.id === 'poco' })}
                  className={`rounded-xl border p-2 text-left transition ${activo ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60' : 'border-stone-300 dark:border-neutral-700'}`}
                >
                  <span className="block text-[13px] font-semibold leading-tight">{activo ? '✓ ' : ''}{k.nombre}</span>
                  <span className="tenue block text-[11px] leading-tight">{k.detalle}</span>
                </button>
              )
            })}
          </div>
        </div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox" className="mt-1 h-5 w-5 accent-emerald-600" checked={gustos.pocoPescado}
            onChange={(e) => guardarGustos({ ...gustos, pocoPescado: e.target.checked })}
          />
          <span>
            <span className="block text-sm font-semibold">Poco pescado</span>
            <span className="tenue block text-xs">
              No se recomienda pescado que haya que cocinar. Se quedan el atún de lata, las gambas cocidas y el rebozado de freidora.
            </span>
          </span>
        </label>
        <div>
          <p className="text-sm font-semibold">No como…</p>
          <p className="tenue mb-2 text-xs">Marca lo que no quieres y dejan de salir los platos que lo lleven.</p>
          <div className="grid grid-cols-2 gap-2" data-grupos>
            {GRUPOS_GUSTO.map((g) => {
              const activo = !!gustos.evito?.includes(g.id)
              return (
                <button
                  key={g.id}
                  aria-pressed={activo}
                  onClick={() => guardarGustos({ ...gustos, evito: activo ? gustos.evito!.filter((x) => x !== g.id) : [...(gustos.evito ?? []), g.id] })}
                  className={`rounded-xl border p-2 text-left transition ${activo ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60' : 'border-stone-300 dark:border-neutral-700'}`}
                >
                  <span className="block text-[13px] font-semibold leading-tight">{activo ? '✓ ' : ''}{g.nombre}</span>
                  <span className="tenue block text-[11px] leading-tight">{g.detalle}</span>
                </button>
              )
            })}
          </div>
          <p className={`mt-2 text-xs ${COMIDAS.some((c) => platosValidos.filter((x) => x.comida === c).length < 3) ? 'font-semibold text-amber-700 dark:text-amber-400' : 'tenue'}`} data-quedan>
            Con tus gustos te quedan {platosValidos.length} platos: {COMIDAS.map((c) => `${platosValidos.filter((x) => x.comida === c).length} de ${NOMBRE_COMIDA[c].toLowerCase()}`).join(', ')}.
            {COMIDAS.some((c) => platosValidos.filter((x) => x.comida === c).length < 3) && ' Son muy pocos: quita alguna restricción para tener variedad.'}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Otro: lo escribo yo</p>
          <p className="tenue mb-2 text-xs">Busca cualquier alimento que no te guste y tócalo para apartarlo.</p>
          <input
            id="busca-gusto" className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            placeholder="Por ejemplo: brócoli, atún, champiñones…" value={busca} onChange={(e) => setBusca(e.target.value)}
          />
          {encontrados.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {encontrados.map((al) => (
                <button
                  key={al.id}
                  className="chip bg-emerald-100 !px-3 !py-1.5 !text-xs text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
                  onClick={() => { guardarGustos({ ...gustos, noMeGusta: [...gustos.noMeGusta, al.id] }); setBusca('') }}
                >
                  + {al.nombre}
                </button>
              ))}
            </div>
          )}
          {busca.trim().length >= 2 && encontrados.length === 0 && <p className="tenue mt-2 text-xs">No encuentro ningún alimento con ese nombre.</p>}
        </div>
        <div>
          <p className="text-sm font-semibold">No me gusta</p>
          <p className="tenue text-xs">No salen en las recomendaciones. Toca uno para quitarlo de la lista.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {gustos.noMeGusta.length === 0 && <span className="tenue text-sm">Nada por ahora.</span>}
            {gustos.noMeGusta.map((id) => (
              <button
                key={id}
                className="chip bg-stone-200 !px-3 !py-1.5 !text-xs text-stone-800 dark:bg-neutral-800 dark:text-stone-200"
                onClick={() => guardarGustos({ ...gustos, noMeGusta: gustos.noMeGusta.filter((x) => x !== id) })}
                aria-label={`Quitar ${mapa.get(id)?.nombre ?? id} de «No me gusta»`}
              >
                {mapa.get(id)?.nombre ?? id} ✕
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="tarjeta space-y-2">
        <h2 className="font-bold">Apariencia</h2>
        <Segmentos<Tema>
          etiqueta="Tema"
          valor={tema}
          onCambio={setTema}
          opciones={[{ valor: 'sistema', texto: 'Automático' }, { valor: 'claro', texto: 'Claro' }, { valor: 'oscuro', texto: 'Oscuro' }]}
        />
      </section>

      <section className="tarjeta space-y-3">
        <div>
          <h2 className="font-bold">Copia de seguridad</h2>
          <p className="tenue text-xs">
            Tus datos viven solo en este móvil. Guarda una copia de vez en cuando (y siempre antes de cambiar de móvil o de borrar el
            icono): la app te lo recordará cada semana.
          </p>
          <p className="mt-1 text-xs font-semibold">
            {diasCopia == null ? 'Aún no has guardado ninguna copia.' : diasCopia === 0 ? 'Última copia: hoy.' : `Última copia: hace ${diasCopia} ${diasCopia === 1 ? 'día' : 'días'}.`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-suave" onClick={exportar}>Guardar copia</button>
          <button className="btn-suave" onClick={() => archivo.current?.click()}>Recuperar copia</button>
          <input
            ref={archivo} type="file" accept="application/json,.json" className="hidden"
            onChange={(e) => {
              importar(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
        <button
          className="btn-peligro w-full"
          onClick={async () => {
            if (!confirm('Se borrarán el perfil, todo lo apuntado, pesos, favoritos y alimentos propios. No se puede deshacer. ¿Borrar todo?')) return
            await borrarTodo()
          }}
        >
          Borrar todos los datos
        </button>
      </section>

      <p className="tenue px-1 text-xs leading-relaxed">
        Esta app es orientativa y no sustituye a un médico o nutricionista. Si la hinchazón es persistente o dolorosa, consúltalo.
      </p>
      <p className="tenue px-1 text-[11px]">Véncete · v1.0 · Valores nutricionales aproximados (BEDCA / USDA).</p>
    </div>
  )
}
