import { useRef, useState } from 'react'
import FormularioPerfil, { perfilValido } from '../components/FormularioPerfil'
import { avisar, Segmentos } from '../components/ui'
import { guardarCopia } from '../copia'
import { borrarTodo, guardarPerfil, importarDatos } from '../db'
import { PLAN } from '../data/plan'
import {
  guardarGustos, guardarModoObjetivos, guardarPlanActivo, useCatalogo, useCopia, useGustos, useModoObjetivos, usePlanActivo, useTema, type Tema,
} from '../hooks'
import type { ModoObjetivos } from '../lib/plan'
import { fechaCorta } from '../lib/fechas'
import type { Perfil } from '../types'

export default function Ajustes({ perfil }: { perfil: Perfil }) {
  const [borrador, setBorrador] = useState<Partial<Perfil>>(perfil)
  const [tema, setTema] = useTema()
  const archivo = useRef<HTMLInputElement>(null)
  const planActivo = usePlanActivo()
  const gustos = useGustos()
  const { mapa } = useCatalogo()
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

      <section className="tarjeta">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-emerald-600" checked={planActivo} onChange={(e) => guardarPlanActivo(e.target.checked)} />
          <span>
            <span className="block font-bold">Seguir el {PLAN.nombre.toLowerCase()}</span>
            <span className="tenue block text-xs">
              Del {fechaCorta(PLAN.desde)} al {fechaCorta(PLAN.hasta)}: menú fijo de lunes a sábado (bajo en FODMAP, sin pan), domingos y
              festivos libres. Si lo desactivas, vuelven las recomendaciones normales.
            </span>
          </span>
        </label>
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

      <section className="tarjeta space-y-3">
        <h2 className="font-bold">Mis gustos</h2>
        <label className="flex items-start gap-3">
          <input
            type="checkbox" className="mt-1 h-5 w-5 accent-emerald-600" checked={gustos.cocinarPoco}
            onChange={(e) => guardarGustos({ ...gustos, cocinarPoco: e.target.checked })}
          />
          <span>
            <span className="block text-sm font-semibold">Cocinar poco</span>
            <span className="tenue block text-xs">
              Solo se recomiendan platos de 15 minutos o menos: plancha, microondas, freidora de aire, vasitos y cosas ya hechas.
            </span>
          </span>
        </label>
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
          <p className="text-sm font-semibold">No me gusta</p>
          <p className="tenue text-xs">
            No salen en las recomendaciones. Para añadir uno: búscalo en «Añadir», ábrelo y marca «No me gusta».
          </p>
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
