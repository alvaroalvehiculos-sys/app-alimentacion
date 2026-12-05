/** Fechas como texto ISO local 'AAAA-MM-DD' */
export function aISO(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dia}`
}

export function hoyISO(): string {
  return aISO(new Date())
}

export function aFecha(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export function sumarDias(iso: string, n: number): string {
  const d = aFecha(iso)
  d.setDate(d.getDate() + n)
  return aISO(d)
}

/** Número de día absoluto (días desde 1970), independiente de la zona horaria */
export function numeroDia(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return Math.floor(Date.UTC(a, m - 1, d) / 86400000)
}

/** Lista de n fechas que termina en `hasta` (incluida), en orden cronológico */
export function ultimosDias(hasta: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => sumarDias(hasta, i - n + 1))
}

export function fechaLarga(iso: string): string {
  const t = aFecha(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export function fechaCorta(iso: string): string {
  return aFecha(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}
