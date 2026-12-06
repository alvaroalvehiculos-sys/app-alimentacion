import { useEffect, useRef, useState } from 'react'
import { db } from '../db'
import { buscarCodigo, idDeCodigo, soloDigitos } from '../lib/off'
import type { Alimento } from '../types'
import { Hoja } from './ui'

type Estado = { tipo: 'camara' } | { tipo: 'sin-camara'; motivo: string } | { tipo: 'buscando'; codigo: string } | { tipo: 'no-esta'; codigo: string } | { tipo: 'sin-red'; codigo: string }

/** Lee un código de barras con la cámara (o tecleado) y trae el producto de Open Food Facts */
export default function Escaner(props: { onCerrar: () => void; onAlimento: (a: Alimento) => void; onCrear: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<Estado>({ tipo: 'camara' })
  const [manual, setManual] = useState('')
  const ocupado = useRef(false)

  const buscar = async (codigo: string) => {
    const limpio = soloDigitos(codigo)
    if (limpio.length < 8 || ocupado.current) return
    ocupado.current = true
    setEstado({ tipo: 'buscando', codigo: limpio })
    try {
      // Si ya lo escaneaste otro día, sale de tus alimentos sin necesidad de conexión
      const guardado = await db.propios.get(idDeCodigo(limpio))
      const a = guardado ?? (await buscarCodigo(limpio))
      if (a) {
        if (!guardado) await db.propios.put(a)
        props.onAlimento(a)
        return
      }
      setEstado({ tipo: 'no-esta', codigo: limpio })
    } catch {
      setEstado({ tipo: 'sin-red', codigo: limpio })
    } finally {
      ocupado.current = false
    }
  }

  const conCamara = estado.tipo === 'camara'
  useEffect(() => {
    if (!conCamara) return
    let parar: (() => void) | undefined
    let cancelado = false
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('sin cámara')
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        const controles = await new BrowserMultiFormatReader().decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          video.current!,
          (resultado) => {
            if (resultado && !cancelado) {
              controles.stop()
              buscar(resultado.getText())
            }
          },
        )
        if (cancelado) controles.stop()
        else parar = () => controles.stop()
      } catch (e) {
        if (!cancelado)
          setEstado({
            tipo: 'sin-camara',
            motivo: e instanceof DOMException && e.name === 'NotAllowedError'
              ? 'No has dado permiso para usar la cámara. Puedes darlo en Ajustes del iPhone → Safari → Cámara, o escribir el número.'
              : 'No se ha podido abrir la cámara en este dispositivo. Escribe el número que hay debajo de las barras.',
          })
      }
    })()
    return () => {
      cancelado = true
      parar?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conCamara])

  return (
    <Hoja titulo="Escanear código de barras" onCerrar={props.onCerrar}>
      {conCamara && (
        <>
          <div className="relative overflow-hidden rounded-2xl bg-black">
            <video ref={video} className="aspect-[4/3] w-full object-cover" playsInline muted autoPlay />
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-emerald-400/90" />
          </div>
          <p className="tenue mt-2 text-center text-xs">Pon el código de barras del envase sobre la línea, con buena luz y a un palmo.</p>
        </>
      )}
      {estado.tipo === 'sin-camara' && <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100">{estado.motivo}</p>}
      {estado.tipo === 'buscando' && <p className="tenue py-8 text-center text-sm">Buscando el producto {estado.codigo}…</p>}
      {estado.tipo === 'no-esta' && (
        <div className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100">
          <p><b>Ese producto ({estado.codigo}) no está en la base de datos</b>, o le faltan las calorías y la proteína.</p>
          <p className="mt-1">Puedes crearlo tú copiando la tabla del envase: solo se hace una vez.</p>
        </div>
      )}
      {estado.tipo === 'sin-red' && (
        <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 dark:bg-amber-950/70 dark:text-amber-100">
          <b>No hay conexión</b> para buscar el producto {estado.codigo}. Inténtalo otra vez cuando tengas cobertura.
        </p>
      )}

      {estado.tipo !== 'buscando' && (
        <>
          {(estado.tipo === 'no-esta' || estado.tipo === 'sin-red') && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="btn-suave" onClick={() => setEstado({ tipo: 'camara' })}>Escanear otro</button>
              {estado.tipo === 'no-esta'
                ? <button className="btn-primario" onClick={props.onCrear}>Crearlo a mano</button>
                : <button className="btn-primario" onClick={() => buscar(estado.codigo)}>Reintentar</button>}
            </div>
          )}
          <label className="etiqueta mt-4" htmlFor="codigo-manual">O escribe el número del código</label>
          <div className="flex gap-2">
            <input
              id="codigo-manual" className="campo" inputMode="numeric" placeholder="8480000123456"
              value={manual} onChange={(e) => setManual(soloDigitos(e.target.value))}
            />
            <button className="btn-primario" disabled={manual.length < 8} onClick={() => buscar(manual)}>Buscar</button>
          </div>
          <p className="tenue mt-3 text-[11px] leading-snug">
            Los datos salen de Open Food Facts, una base de datos pública hecha por voluntarios: compara con el envase la primera vez.
            Solo se envía el número del código.
          </p>
        </>
      )}
    </Hoja>
  )
}
