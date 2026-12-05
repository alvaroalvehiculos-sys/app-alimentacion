import { useState } from 'react'
import FormularioPerfil, { perfilValido } from '../components/FormularioPerfil'
import { guardarPerfil } from '../db'
import { useTema } from '../hooks'
import type { Perfil } from '../types'

export default function Inicio() {
  useTema()
  const [perfil, setPerfil] = useState<Partial<Perfil>>({ diasEntreno: 3, protPorKg: 2 })
  const valido = perfilValido(perfil)
  return (
    <div className="mx-auto min-h-dvh max-w-md px-3 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))]">
      <header className="mb-5 px-1">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Proteína &amp; Barriga Plana</p>
        <h1 className="text-2xl font-extrabold leading-tight">Vamos a calcular tus objetivos</h1>
        <p className="tenue mt-1 text-sm">
          Menos hinchazón, menos grasa abdominal y más músculo, con la proteína por delante. Tus datos se quedan en este dispositivo.
        </p>
      </header>
      <FormularioPerfil perfil={perfil} onCambio={setPerfil} />
      <button
        className="btn-primario mt-5 !min-h-14 w-full text-base"
        disabled={!valido}
        onClick={() => valido && guardarPerfil({ ...perfil, diasEntreno: perfil.diasEntreno ?? 3, protPorKg: perfil.protPorKg ?? 2 })}
      >
        Empezar
      </button>
      {!valido && <p className="tenue mt-2 text-center text-xs">Rellena peso, altura, edad, sexo y actividad para continuar.</p>}
    </div>
  )
}
