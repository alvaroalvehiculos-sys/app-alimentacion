import { useState } from 'react'
import FormularioPerfil, { perfilValido } from '../components/FormularioPerfil'
import { guardarPerfil } from '../db'
import { useTema } from '../hooks'
import type { Perfil } from '../types'
import { FRASE_DE_ESTA_VEZ } from '../lib/metas'

export default function Inicio() {
  useTema()
  const [perfil, setPerfil] = useState<Partial<Perfil>>({ diasEntreno: 3, protPorKg: 2 })
  const valido = perfilValido(perfil) && (perfil.metas?.length ?? 0) >= 1
  return (
    <div className="mx-auto min-h-dvh max-w-md px-3 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <header className="mb-5 px-1">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Proteína &amp; Barriga Plana</p>
        <p className="mt-2 rounded-2xl bg-emerald-600 p-4 text-lg font-bold leading-snug text-white">«{FRASE_DE_ESTA_VEZ}»</p>
        <h1 className="mt-4 text-2xl font-extrabold leading-tight">Dime a dónde quieres llegar</h1>
        <p className="tenue mt-1 text-sm">
          Elige tus objetivos y pon tus datos: con eso calculo lo que te toca comer. Todo se queda en este dispositivo.
        </p>
      </header>
      <FormularioPerfil perfil={perfil} onCambio={setPerfil} />
      <button
        className="btn-primario mt-5 !min-h-14 w-full text-base"
        disabled={!valido}
        onClick={() => valido && perfilValido(perfil) && guardarPerfil({ ...perfil, diasEntreno: perfil.diasEntreno ?? 3, protPorKg: perfil.protPorKg ?? 2 })}
      >
        Empezar
      </button>
      {!valido && <p className="tenue mt-2 text-center text-xs">Elige al menos un objetivo y rellena peso, altura, edad, sexo y actividad para continuar.</p>}
    </div>
  )
}
