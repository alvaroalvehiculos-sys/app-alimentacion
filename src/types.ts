export interface Macros {
  kcal: number
  prot: number
  hc: number
  grasa: number
  fibra: number
}

export type Comida = 'desayuno' | 'comida' | 'cena' | 'snack'
export const COMIDAS: Comida[] = ['desayuno', 'comida', 'cena', 'snack']
export const NOMBRE_COMIDA: Record<Comida, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
  snack: 'Snacks',
}

export type Categoria =
  | 'Carnes y huevos'
  | 'Pescados y mariscos'
  | 'Proteína vegetal'
  | 'Lácteos'
  | 'Cereales y tubérculos'
  | 'Legumbres'
  | 'Frutas'
  | 'Verduras'
  | 'Grasas y frutos secos'
  | 'Bebidas'
  | 'Otros'
  | 'Propios'

export interface Alimento extends Macros {
  id: string
  nombre: string
  /** Ración típica */
  racion: { nombre: string; gramos: number }
  /** La ración es una unidad indivisible (huevo, lata, yogur…) */
  unidad?: boolean
  categoria: Categoria
  altaProteina: boolean
  amigableDigestion: boolean
  puedeHinchar: boolean
  propio?: boolean
}

export interface ItemPlato {
  alimento: string
  gramos: number
}

export interface Plato {
  id: string
  nombre: string
  comida: Comida
  items: ItemPlato[]
  /** Minutos de preparación aproximados */
  minutos?: number
}

export type Sexo = 'hombre' | 'mujer'
export type Actividad = 'sedentario' | 'ligero' | 'moderado' | 'alto'

export interface Objetivos extends Macros {
  /** ml */
  agua: number
}

export type Meta =
  | 'musculo' | 'barriga' | 'hinchazon' | 'grasa' | 'mantener'
  | 'definir' | 'volumen' | 'recomposicion' | 'suave' | 'rendimiento' | 'saciedad' | 'digestion' | 'hidratacion'
  /** «Otro: los defino yo»: mandan las cifras escritas a mano (Perfil.manual) */
  | 'propio'

export interface Perfil {
  /** Lo que quiere conseguir (1–3, aparte de «propio»). Sin elegir: el enfoque de siempre (déficit del 15 %) */
  metas?: Meta[]
  peso: number
  altura: number
  edad: number
  sexo: Sexo
  actividad: Actividad
  diasEntreno: number
  /** g de proteína por kg (1,6–2,2) */
  protPorKg: number
  /** Objetivos fijados a mano; tienen prioridad sobre los calculados */
  manual?: Partial<Objetivos>
}

export interface Registro {
  id?: number
  fecha: string
  comida: Comida
  alimentoId: string
  nombre: string
  gramos: number
  /** Macros por 100 g en el momento de apuntarlo */
  por100: Macros
  ts: number
}

export interface Dia {
  fecha: string
  aguaMl?: number
  hinchazon?: number
  nota?: string
  entreno?: boolean
  /** Has pedido reajustar el resto del día tras apuntar algo comido fuera (por defecto no se toca nada) */
  reajustar?: boolean
  /** Índice de la opción recomendada elegida en cada comida */
  opcion?: Partial<Record<Comida, number>>
}

export interface Habitual {
  id?: number
  nombre: string
  items: ItemPlato[]
}

export interface Peso {
  fecha: string
  peso: number
  cintura?: number
}
