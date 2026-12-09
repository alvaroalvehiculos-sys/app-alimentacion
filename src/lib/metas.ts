import type { Meta } from '../types'

/** Lo que cada persona quiere conseguir. Se eligen de 1 a 3 y la app ajusta calorías, proteína y platos. */
export const METAS: { id: Meta; nombre: string; icono: string; detalle: string }[] = [
  { id: 'musculo', nombre: 'Ganar masa muscular', icono: '💪', detalle: 'proteína alta en cada comida' },
  { id: 'barriga', nombre: 'Barriga plana', icono: '🎯', detalle: 'algo menos de calorías, sin pasar hambre' },
  { id: 'hinchazon', nombre: 'Menos hinchazón', icono: '🍃', detalle: 'platos suaves, que sientan bien' },
  { id: 'grasa', nombre: 'Perder grasa', icono: '🔥', detalle: 'déficit más marcado, cuidando el músculo' },
  { id: 'mantener', nombre: 'Comer mejor y mantenerme', icono: '⚖️', detalle: 'sin déficit, comida ordenada' },
]
export const MAX_METAS = 3

/** Quien ya usaba la app antes de elegir: el enfoque de siempre */
export const DEFICIT_SIN_METAS = 0.15

const tiene = (metas: Meta[] | undefined, ...m: Meta[]) => m.some((x) => metas?.includes(x))

/**
 * Cuánto por debajo (o por encima, en negativo) del gasto diario se come.
 * Perder grasa manda; ganar músculo a la vez que se baja barriga suaviza el déficit; solo músculo es un pequeño superávit.
 */
export function deficitDe(metas: Meta[] | undefined): number {
  if (!metas?.length) return DEFICIT_SIN_METAS
  const musculo = tiene(metas, 'musculo')
  if (tiene(metas, 'grasa')) return musculo ? 0.15 : 0.2
  if (tiene(metas, 'barriga')) return musculo ? 0.1 : 0.15
  if (musculo) return -0.08
  return 0
}

/** Proteína mínima por kilo según las metas (el ajuste del perfil puede subirla, no bajarla) */
export function protMinDe(metas: Meta[] | undefined): number {
  if (tiene(metas, 'musculo')) return 2
  if (tiene(metas, 'grasa', 'barriga')) return 1.8
  return 1.6
}

/** Con «menos hinchazón», las recomendaciones evitan siempre lo que puede hinchar, no solo tras un mal día */
export const evitaHinchazon = (metas: Meta[] | undefined) => tiene(metas, 'hinchazon')

/** En cristiano: qué va a hacer la app con lo elegido */
export function enfoqueDe(metas: Meta[] | undefined): string[] {
  if (!metas?.length) return []
  const d = deficitDe(metas)
  const lineas: string[] = []
  if (d > 0) lineas.push(`Calorías: un ${Math.round(d * 100)} % por debajo de lo que gastas, para bajar grasa poco a poco${tiene(metas, 'musculo') ? ' sin frenar el músculo' : ''}.`)
  else if (d < 0) lineas.push(`Calorías: un ${Math.round(-d * 100)} % por encima de lo que gastas, lo justo para construir músculo sin coger grasa de más.`)
  else lineas.push('Calorías: las mismas que gastas, para mantenerte.')
  lineas.push(`Proteína: al menos ${String(protMinDe(metas)).replace('.', ',')} g por kilo de peso, repartida en todas las comidas.`)
  if (evitaHinchazon(metas)) lineas.push('Platos: siempre los que mejor sientan; se apartan los que llevan alimentos que suelen hinchar.')
  return lineas
}

export const nombresMetas = (metas: Meta[] | undefined) => METAS.filter((m) => metas?.includes(m.id)).map((m) => m.nombre.toLowerCase())

/** Frases para arrancar. Una distinta cada vez que se abre la app. */
export const FRASES = [
  'No tienes que ser perfecto. Tienes que ser constante.',
  'Hoy no hace falta hacerlo todo bien. Hace falta hacerlo.',
  'El cuerpo que quieres se construye en los días que no te apetece.',
  'Un mal día no borra una buena semana. Sigue.',
  'Cada comida es una oportunidad nueva. La anterior ya pasó.',
  'Poco a poco también es avanzar.',
  'No busques motivación: crea la costumbre.',
  'Lo que haces cada día pesa más que lo que haces de vez en cuando.',
  'Dentro de un mes te alegrarás de haber empezado hoy.',
  'La disciplina es acordarte de lo que quieres de verdad.',
  'No es una dieta. Es cómo te cuidas.',
  'Come como alguien que se quiere.',
  'El progreso lento sigue siendo progreso.',
  'Si te has salido del plan, vuelve en la siguiente comida, no el lunes.',
  'Los resultados llegan a quien no lo deja.',
  'Tu único rival es el de ayer.',
  'Hazlo por el que vas a ser dentro de seis meses.',
  'Apuntar lo que comes ya es media victoria.',
  'No esperes a tener ganas. Empieza y las ganas llegan.',
  'Los grandes cambios son pequeñas decisiones repetidas.',
  'Hoy suma. Aunque sea poco, suma.',
  'El músculo se entrena en el gimnasio y se construye en la cocina.',
  'Un burrito no arruina nada. Dejar de apuntar, sí.',
  'Sé paciente con el espejo y exigente con la rutina.',
  'Cuidarte no es un castigo: es un regalo que te haces.',
  'No cuentes los días. Haz que los días cuenten.',
  'Lo difícil no es empezar. Es seguir. Y tú sigues.',
  'Cada vaso de agua, cada plato bien elegido, cada paso: todo cuenta.',
  'Mejor hecho que perfecto.',
  'El día que menos te apetece es el que más vale.',
  'Tu cuerpo escucha todo lo que haces por él.',
  'Constancia gana a intensidad, siempre.',
  'No lo dejes para mañana: mañana querrás haber empezado hoy.',
  'Estás más cerca que ayer.',
  'La mejor versión de ti se cocina a fuego lento.',
  'Fallar una comida no es fallar el plan.',
  'Come para el cuerpo que quieres, no para el antojo de ahora.',
  'Cuando dudes, proteína y un vaso de agua.',
  'Un día cada vez. Una comida cada vez.',
  'Ya has hecho lo más difícil: abrir la app.',
]

/** Se elige al cargar la app y no cambia hasta que se vuelve a abrir */
export const FRASE_DE_ESTA_VEZ = FRASES[Math.floor(Math.random() * FRASES.length)]
