/**
 * ¿Los gramos de un alimento se pesan en crudo o ya cocinado?
 * Depende de cómo esté apuntado en el catálogo: «a la plancha», «cocido» o «asado» son pesos ya hechos.
 */
export type EstadoPeso = 'crudo' | 'hecho'

/** Alimentos apuntados ya cocinados → factor para saber cuánto es en crudo (lo que pesas antes de cocinar) */
export const A_CRUDO: Record<string, number> = {
  'arroz-blanco': 0.36, 'arroz-basmati': 0.36, 'arroz-integral': 0.4, quinoa: 0.36,
  'pasta-cocida': 0.45, 'pasta-sin-gluten': 0.45, cuscus: 0.4, 'fideos-arroz': 0.4,
  'pechuga-pollo': 1.3, 'pechuga-pavo': 1.3, 'ternera-magra': 1.3, 'lomo-cerdo': 1.3,
  'muslo-pollo': 1.3, salmon: 1.2, 'atun-fresco': 1.2, sepia: 1.3,
  boniato: 1.15,
}

/** Ya cocinados que no hace falta convertir: vienen hechos (bote, asador, cocidos) o pesan casi igual que en crudo */
const HECHO_SIN_FACTOR = ['patata', 'pollo-asado', 'gambas', 'pulpo', 'mejillones', 'lentejas', 'garbanzos', 'alubias', 'remolacha', 'merluza-rebozada']

/** Se pesan en crudo: carne y pescado frescos, cereales en seco y la verdura que luego se cocina */
const CRUDO = [
  'pollo-crudo', 'pavo-crudo', 'ternera-cruda', 'lomo-crudo', 'salmon-crudo', 'carne-picada', 'solomillo-cerdo', 'conejo',
  'trucha', 'merluza', 'bacalao', 'dorada', 'lubina',
  'arroz-basmati-crudo', 'quinoa-cruda', 'pasta-cruda', 'avena', 'crema-arroz',
  'calabacin', 'espinacas', 'judias-verdes', 'zanahoria', 'pimiento-rojo', 'brocoli', 'calabaza', 'champinones', 'berenjena',
  'esparragos', 'coliflor', 'tofu', 'tempeh',
]

/** null = da igual (fruta, lácteos, latas, pan…): se pesa tal cual */
export function estadoPeso(id: string): EstadoPeso | null {
  if (id in A_CRUDO || HECHO_SIN_FACTOR.includes(id)) return 'hecho'
  return CRUDO.includes(id) ? 'crudo' : null
}

/** Para un alimento apuntado ya hecho, los gramos que hay que pesar en crudo (redondeado a 5 g); null si no aplica */
export function gramosEnCrudo(id: string, gramos: number): number | null {
  const f = A_CRUDO[id]
  return f ? Math.round((gramos * f) / 5) * 5 : null
}

/** Nombre sin la coletilla de cocción, para no repetirla junto a la etiqueta */
export const nombreSinEstado = (nombre: string) => nombre.replace(/\s*\(en crudo\)/, '')
