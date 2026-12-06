import type { Alimento, ItemPlato } from '../types'
import { aFecha, sumarDias } from './fechas'
import type { Catalogo } from './recomendaciones'

/** Carne y pescado que se guardan congelados y hay que sacar la noche anterior */
export const CONGELADOS = new Set([
  'pechuga-pollo', 'pechuga-pavo', 'muslo-pollo', 'ternera-magra', 'carne-picada', 'lomo-cerdo', 'solomillo-cerdo', 'conejo',
  'pollo-crudo', 'pavo-crudo', 'ternera-cruda', 'lomo-crudo',
  'salmon', 'salmon-crudo', 'trucha', 'merluza', 'bacalao', 'dorada', 'lubina', 'atun-fresco', 'gambas', 'sepia', 'pulpo',
])

export interface LineaDescongelar {
  alimento: Alimento
  gramos: number
}

/** Lo que hay que sacar del congelador para las comidas de un día */
export function paraDescongelar(comidas: ItemPlato[][], cat: Catalogo): LineaDescongelar[] {
  const suma = new Map<string, LineaDescongelar>()
  for (const i of comidas.flat()) {
    const alimento = cat.get(i.alimento)
    if (!alimento || !CONGELADOS.has(alimento.id)) continue
    const l = suma.get(alimento.id) ?? { alimento, gramos: 0 }
    l.gramos += i.gramos
    suma.set(alimento.id, l)
  }
  return [...suma.values()]
}

const corto = (nombre: string) => nombre.replace(/\s*\(.*?\)|\s+a la plancha|\s+asado sin piel/g, '').toLowerCase()

export function textoDescongelar(lineas: LineaDescongelar[]): string {
  return lineas.map((l) => `${Math.round(l.gramos)} g de ${corto(l.alimento.nombre)}`).join(', ')
}

const fechaIcs = (iso: string, hora: number, min = 0) => `${iso.replaceAll('-', '')}T${String(hora).padStart(2, '0')}${String(min).padStart(2, '0')}00`
const escapar = (t: string) => t.replace(/([,;\\])/g, '\\$1')

/**
 * Calendario (.ics) con un aviso la víspera de cada día que tenga algo que descongelar.
 * Cada aviso lleva un identificador fijo por fecha: si se vuelve a importar, se actualiza en vez de duplicarse.
 */
export function calendarioDescongelar(dias: { fecha: string; lineas: LineaDescongelar[] }[], hora = 20): string {
  const eventos = dias.filter((d) => d.lineas.length > 0).flatMap((d) => {
    const vispera = sumarDias(d.fecha, -1)
    const dia = aFecha(d.fecha).toLocaleDateString('es-ES', { weekday: 'long' })
    return [
      'BEGIN:VEVENT',
      `UID:descongelar-${d.fecha}@proteina-barriga-plana`,
      `DTSTAMP:${fechaIcs(vispera, 0)}Z`,
      `DTSTART:${fechaIcs(vispera, hora)}`,
      `DTEND:${fechaIcs(vispera, hora, 15)}`,
      `SUMMARY:${escapar(`Sacar a descongelar: ${textoDescongelar(d.lineas)}`)}`,
      `DESCRIPTION:${escapar(`Para las comidas del ${dia}. Pásalo del congelador a la nevera.`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Sacar a descongelar', 'TRIGGER:PT0S', 'END:VALARM',
      'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Proteina y Barriga Plana//ES', 'CALSCALE:GREGORIAN', ...eventos, 'END:VCALENDAR'].join('\r\n')
}
