import { useState } from 'react'
import { fmt1 } from './ui'

export interface Punto {
  /** Texto corto del eje X */
  etiqueta: string
  /** Texto largo para el detalle al tocar */
  titulo: string
  valor: number
}

/** Gráfica ligera en SVG (barras o línea) con detalle al tocar o pasar el ratón */
export default function Grafica(props: {
  tipo: 'barras' | 'linea'
  datos: Punto[]
  unidad: string
  nombre: string
  objetivo?: number
  oscuro: boolean
  alto?: number
}) {
  const { tipo, datos, unidad, objetivo, oscuro } = props
  const [sel, setSel] = useState<number | null>(null)
  const W = 340
  const H = props.alto ?? 170
  const m = { izq: 34, der: 8, arr: 10, aba: 20 }
  const tinta = oscuro ? '#9c9c9c' : '#666666'
  const rejilla = oscuro ? '#2a2a2a' : '#e7e5e4'
  const azul = oscuro ? '#338ced' : '#257de0'
  const fondo = oscuro ? '#171717' : '#ffffff'

  const valores = datos.map((d) => d.valor)
  let min = 0
  let max = Math.max(1, ...valores, objetivo ?? 0) * 1.1
  if (tipo === 'linea') {
    min = Math.floor(Math.min(...valores) - 1)
    max = Math.ceil(Math.max(...valores) + 1)
  }
  // 4 divisiones "redondas" en el eje Y
  const bruto = (max - min) / 4
  const base = Math.pow(10, Math.floor(Math.log10(bruto)))
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * base).find((p) => p >= bruto) ?? bruto
  const marcas: number[] = []
  for (let v = Math.ceil(min / paso) * paso; v <= max + 1e-9; v += paso) marcas.push(Math.round(v * 100) / 100)
  if (tipo === 'barras') max = Math.max(max, marcas[marcas.length - 1] ?? max)

  const n = datos.length
  const anchoPlot = W - m.izq - m.der
  const altoPlot = H - m.arr - m.aba
  const hueco = anchoPlot / Math.max(1, n)
  const x = (i: number) => m.izq + hueco * (i + 0.5)
  const y = (v: number) => m.arr + altoPlot * (1 - (v - min) / (max - min || 1))
  const cada = Math.ceil(n / 8)
  const anchoBarra = Math.min(22, hueco * 0.68)

  const elegir = (e: React.PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - caja.left) / caja.width) * W
    setSel(Math.max(0, Math.min(n - 1, Math.floor((px - m.izq) / hueco))))
  }
  const p = sel != null ? datos[sel] : null

  return (
    <div>
      <p className="tenue h-4 text-right text-[11px] tabular-nums" aria-live="polite">
        {p ? (
          <>
            {p.titulo}: <b className="text-stone-900 dark:text-stone-100">{fmt1(p.valor)} {unidad}</b>
          </>
        ) : (
          'Toca la gráfica para ver el detalle'
        )}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-pan-y select-none"
        role="img"
        aria-label={`${props.nombre}: ${datos.map((d) => `${d.titulo} ${fmt1(d.valor)} ${unidad}`).join(', ')}`}
        onPointerDown={elegir}
        onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons > 0) && elegir(e)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setSel(null)}
      >
        {marcas.map((v) => (
          <g key={v}>
            <line x1={m.izq} x2={W - m.der} y1={y(v)} y2={y(v)} stroke={rejilla} strokeWidth={1} />
            <text x={m.izq - 6} y={y(v) + 3.5} textAnchor="end" fontSize={10} fill={tinta}>{v.toLocaleString('es-ES')}</text>
          </g>
        ))}
        {datos.map((d, i) => (i % cada === 0 || i === n - 1 && cada === 1) && (
          <text key={i} x={x(i)} y={H - 5} textAnchor="middle" fontSize={10} fill={tinta}>{d.etiqueta}</text>
        ))}
        {sel != null && <rect x={x(sel) - hueco / 2} y={m.arr} width={hueco} height={altoPlot} fill={oscuro ? '#ffffff14' : '#0000000a'} />}
        {tipo === 'barras' &&
          datos.map((d, i) => {
            if (d.valor <= 0) return null
            const h = Math.max(2, y(min) - y(d.valor))
            const r = Math.min(4, h, anchoBarra / 2)
            const x0 = x(i) - anchoBarra / 2
            const y0 = y(min) - h
            return (
              <path
                key={i}
                fill={azul}
                d={`M${x0},${y0 + h} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + anchoBarra - r} Q${x0 + anchoBarra},${y0} ${x0 + anchoBarra},${y0 + r} V${y0 + h} Z`}
              />
            )
          })}
        {objetivo != null && <line x1={m.izq} x2={W - m.der} y1={y(objetivo)} y2={y(objetivo)} stroke={tinta} strokeWidth={1.5} strokeDasharray="5 4" />}
        {tipo === 'linea' && (
          <>
            <polyline fill="none" stroke={azul} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={datos.map((d, i) => `${x(i)},${y(d.valor)}`).join(' ')} />
            {datos.map((d, i) => (
              <circle key={i} cx={x(i)} cy={y(d.valor)} r={i === sel ? 6 : 4} fill={azul} stroke={fondo} strokeWidth={2} />
            ))}
          </>
        )}
      </svg>
    </div>
  )
}
