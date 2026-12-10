import {
  EXTRA_ENTRENO_KCAL, gastoDiario, objetivosCalculados, objetivosDelDia, PROT_MAX_KG, PROT_MIN_KG,
} from '../lib/calculo'
import type { Actividad, Meta, Objetivos, Perfil } from '../types'
import { CampoNumero, fmt, Segmentos } from './ui'
import SelectorMetas from './SelectorMetas'
import { deficitDe } from '../lib/metas'

const ACTIVIDADES: { valor: Actividad; texto: string; detalle: string }[] = [
  { valor: 'sedentario', texto: 'Sedentario', detalle: 'trabajo sentado, poco movimiento' },
  { valor: 'ligero', texto: 'Ligero', detalle: 'caminas a diario o entrenas 1–3 días' },
  { valor: 'moderado', texto: 'Moderado', detalle: 'entrenas 3–5 días por semana' },
  { valor: 'alto', texto: 'Alto', detalle: 'entrenas 6–7 días o trabajo físico' },
]

const CAMPOS_OBJETIVO: { clave: keyof Objetivos; texto: string; unidad: string }[] = [
  { clave: 'kcal', texto: 'Calorías', unidad: 'kcal' },
  { clave: 'prot', texto: 'Proteína', unidad: 'g' },
  { clave: 'hc', texto: 'Hidratos', unidad: 'g' },
  { clave: 'grasa', texto: 'Grasas', unidad: 'g' },
  { clave: 'fibra', texto: 'Fibra', unidad: 'g' },
  { clave: 'agua', texto: 'Agua', unidad: 'ml' },
]

export function perfilValido(p: Partial<Perfil>): p is Perfil {
  return (
    (p.peso ?? 0) >= 30 && (p.peso ?? 0) <= 300 &&
    (p.altura ?? 0) >= 120 && (p.altura ?? 0) <= 230 &&
    (p.edad ?? 0) >= 14 && (p.edad ?? 0) <= 100 &&
    !!p.sexo && !!p.actividad
  )
}

export default function FormularioPerfil({ perfil, onCambio }: { perfil: Partial<Perfil>; onCambio: (p: Partial<Perfil>) => void }) {
  const set = (c: Partial<Perfil>) => onCambio({ ...perfil, ...c })
  const valido = perfilValido(perfil)
  const calculados = valido ? objetivosCalculados(perfil) : null
  const finales = valido ? objetivosDelDia(perfil) : null
  const manual = perfil.manual ?? {}
  const hayManual = Object.values(manual).some((v) => v != null)
  // Quien ya tenía cifras a mano de antes ve marcada «Otro: los defino yo»
  const metasVista: Meta[] = hayManual && !perfil.metas?.includes('propio') ? [...(perfil.metas ?? []), 'propio'] : perfil.metas ?? []

  const setManual = (clave: keyof Objetivos, v: number | undefined) => {
    const m = { ...manual }
    if (v == null) delete m[clave]
    else m[clave] = v
    set({ manual: Object.keys(m).length ? m : undefined })
  }

  return (
    <div className="space-y-4">
      <section className="tarjeta space-y-2" id="mis-objetivos">
        <h2 className="font-bold">¿Cuáles son tus objetivos?</h2>
        <SelectorMetas
          valor={metasVista}
          onCambio={(metas) => set(metas.includes('propio') ? { metas } : { metas, manual: undefined })}
          propio={
            <div className="mt-2 space-y-2 rounded-xl border border-emerald-500/50 p-3" data-propio>
              <p className="tenue text-xs">
                Escribe lo que quieres tomar cada día. Lo que dejes vacío lo calcula la app (en gris ves su cifra).
              </p>
              {!calculados || !finales ? (
                <p className="tenue text-sm">Rellena primero «Tus datos», aquí abajo.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {CAMPOS_OBJETIVO.map((c) => (
                    <div key={c.clave}>
                      <label className="etiqueta" htmlFor={`obj-${c.clave}`}>
                        {c.texto} ({c.unidad}){manual[c.clave] != null && ' ✎'}
                      </label>
                      <CampoNumero
                        id={`obj-${c.clave}`}
                        valor={manual[c.clave]}
                        onCambio={(v) => setManual(c.clave, v)}
                        placeholder={String(c.clave === 'hc' ? finales.hc : calculados[c.clave])}
                        max={20000}
                      />
                    </div>
                  ))}
                </div>
              )}
              {hayManual && (
                <button className="text-sm font-semibold text-emerald-700 dark:text-emerald-400" onClick={() => set({ manual: undefined })}>
                  Borrar mis cifras
                </button>
              )}
            </div>
          }
        />
      </section>
      <section className="tarjeta space-y-3">
        <h2 className="font-bold">Tus datos</h2>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="etiqueta" htmlFor="peso">Peso (kg)</label>
            <CampoNumero id="peso" valor={perfil.peso} onCambio={(peso) => set({ peso })} placeholder="80" max={300} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="altura">Altura (cm)</label>
            <CampoNumero id="altura" valor={perfil.altura} onCambio={(altura) => set({ altura })} placeholder="178" max={230} />
          </div>
          <div>
            <label className="etiqueta" htmlFor="edad">Edad</label>
            <CampoNumero id="edad" valor={perfil.edad} onCambio={(edad) => set({ edad })} placeholder="35" max={100} />
          </div>
        </div>
        <div>
          <span className="etiqueta">Sexo</span>
          <Segmentos
            etiqueta="Sexo"
            valor={perfil.sexo ?? ('' as never)}
            onCambio={(sexo) => set({ sexo })}
            opciones={[{ valor: 'hombre', texto: 'Hombre' }, { valor: 'mujer', texto: 'Mujer' }]}
          />
        </div>
        <div>
          <span className="etiqueta">Nivel de actividad</span>
          <div className="grid grid-cols-2 gap-2">
            {ACTIVIDADES.map((a) => (
              <button
                key={a.valor}
                aria-pressed={perfil.actividad === a.valor}
                onClick={() => set({ actividad: a.valor })}
                className={`rounded-xl border p-2.5 text-left transition ${
                  perfil.actividad === a.valor
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60'
                    : 'border-stone-300 dark:border-neutral-700'
                }`}
              >
                <div className="text-sm font-semibold">{a.texto}</div>
                <div className="tenue text-[11px] leading-tight">{a.detalle}</div>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="etiqueta">Días de entreno por semana</span>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button
                key={n}
                aria-pressed={(perfil.diasEntreno ?? 3) === n}
                onClick={() => set({ diasEntreno: n })}
                className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${
                  (perfil.diasEntreno ?? 3) === n ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-neutral-800'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="tenue mt-1 text-xs">
            Los días que entrenes, márcalo en «Hoy» y se suman {EXTRA_ENTRENO_KCAL} kcal en hidratos.
          </p>
        </div>
        <div>
          <label className="etiqueta" htmlFor="protkg">
            Proteína: <b className="text-stone-900 dark:text-stone-100">{(perfil.protPorKg ?? 2).toLocaleString('es-ES', { minimumFractionDigits: 1 })} g por kg</b> (entre {PROT_MIN_KG.toLocaleString('es-ES')} y {PROT_MAX_KG.toLocaleString('es-ES')})
          </label>
          <input
            id="protkg" type="range" className="w-full accent-emerald-600"
            min={PROT_MIN_KG} max={PROT_MAX_KG} step={0.1}
            value={perfil.protPorKg ?? 2}
            onChange={(e) => set({ protPorKg: Number(e.target.value) })}
          />
        </div>
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="font-bold">Objetivos diarios</h2>
        {!calculados || !finales ? (
          <p className="tenue text-sm">Rellena tus datos y aquí verás tus objetivos calculados.</p>
        ) : (
          <>
            <p className="tenue text-xs">
              Gastas unas <b>{fmt(gastoDiario(perfil as Perfil))} kcal</b> al día (Mifflin-St Jeor × actividad).{' '}
              {(() => {
                const d = deficitDe(perfil.metas)
                return d > 0 ? `Con tus objetivos comes un ${Math.round(d * 100)} % menos de eso.` : d < 0 ? `Con tus objetivos comes un ${Math.round(-d * 100)} % más de eso.` : 'Con tus objetivos comes lo mismo que gastas.'
              })()}{' '}
              {hayManual ? 'Mandan las cifras que has escrito tú arriba, en «Otro: los defino yo».' : '¿Quieres otras cifras? Marca arriba «Otro: los defino yo» y escríbelas.'}
            </p>
            <p className="text-sm" data-finales>
              Cada día: <b>{fmt(finales.kcal)} kcal</b> · <b className="text-emerald-700 dark:text-emerald-400">{finales.prot} g proteína</b> ·{' '}
              {finales.hc} g hidratos · {finales.grasa} g grasas · {finales.fibra} g fibra · {fmt(finales.agua)} ml agua
            </p>
          </>
        )}
      </section>
    </div>
  )
}
