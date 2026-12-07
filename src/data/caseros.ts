import type { ItemPlato } from '../types'

/**
 * Recetario de platos caseros habituales, para estimar los ingredientes a partir del nombre.
 * Cantidades del plato entero, tal como se compran (carne, arroz y pasta en crudo), para una receta normal.
 */
interface Casero {
  nombre: string
  /** Palabras (sin tildes) que tienen que salir todas en lo que escribe el usuario; varias opciones */
  claves: string[][]
  porciones: number
  ing: [alimento: string, gramos: number][]
}

const CASEROS: Casero[] = [
  { nombre: 'Empanada de atún', claves: [['empanada', 'atun'], ['empanada', 'bonito'], ['empanada']], porciones: 8,
    // Como la haces tú: hojaldre, fritada de pisto, atún al natural, huevo cocido y aceitunas rellenas
    ing: [['masa-hojaldre', 460], ['pisto', 800], ['atun-natural', 168], ['huevo', 180], ['aceitunas-anchoa', 45]] },
  { nombre: 'Empanada de carne', claves: [['empanada', 'carne'], ['empanada', 'picada'], ['empanada', 'ternera']], porciones: 8,
    ing: [['masa-empanada', 500], ['carne-picada', 400], ['tomate-frito', 200], ['cebolla', 150], ['pimiento-rojo', 100], ['huevo', 60], ['aceite-oliva', 20]] },
  { nombre: 'Empanada de pollo', claves: [['empanada', 'pollo']], porciones: 8,
    ing: [['masa-empanada', 500], ['pollo-crudo', 400], ['tomate-frito', 200], ['cebolla', 150], ['pimiento-rojo', 100], ['aceite-oliva', 20]] },
  { nombre: 'Tortilla de patatas', claves: [['tortilla', 'patata']], porciones: 4,
    ing: [['patata', 600], ['huevo', 360], ['cebolla', 100], ['aceite-oliva', 50]] },
  { nombre: 'Lentejas', claves: [['lenteja']], porciones: 4,
    ing: [['lentejas', 800], ['chorizo', 80], ['patata', 200], ['zanahoria', 100], ['cebolla', 100], ['aceite-oliva', 20]] },
  { nombre: 'Garbanzos con espinacas', claves: [['garbanzo'], ['potaje'], ['cocido']], porciones: 4,
    ing: [['garbanzos', 800], ['espinacas', 200], ['huevo', 120], ['cebolla', 100], ['aceite-oliva', 30]] },
  { nombre: 'Pasta con carne (boloñesa)', claves: [['macarron', 'carne'], ['pasta', 'carne'], ['espagueti', 'carne'], ['bolonesa'], ['macarron', 'picada'], ['pasta', 'picada']], porciones: 4,
    ing: [['pasta-cruda', 320], ['carne-picada', 400], ['tomate-frito', 300], ['cebolla', 100], ['queso-rallado', 40], ['aceite-oliva', 20]] },
  { nombre: 'Pasta con atún', claves: [['macarron', 'atun'], ['pasta', 'atun'], ['espagueti', 'atun']], porciones: 4,
    ing: [['pasta-cruda', 320], ['atun-natural', 224], ['tomate-frito', 300], ['aceite-oliva', 15]] },
  { nombre: 'Pasta con tomate', claves: [['macarron'], ['espagueti'], ['pasta']], porciones: 4,
    ing: [['pasta-cruda', 320], ['tomate-frito', 300], ['queso-rallado', 40], ['aceite-oliva', 15]] },
  { nombre: 'Pasta carbonara', claves: [['carbonara']], porciones: 4,
    ing: [['pasta-cruda', 320], ['bacon', 150], ['huevo', 120], ['queso-rallado', 60]] },
  { nombre: 'Lasaña de carne', claves: [['lasana'], ['canelon']], porciones: 6,
    ing: [['pasta-cruda', 250], ['carne-picada', 500], ['tomate-frito', 400], ['leche-entera', 500], ['harina-trigo', 50], ['mantequilla', 50], ['queso-rallado', 100]] },
  { nombre: 'Arroz con pollo', claves: [['arroz', 'pollo']], porciones: 4,
    ing: [['arroz-crudo', 320], ['pollo-crudo', 500], ['pimiento-rojo', 100], ['tomate-triturado', 150], ['aceite-oliva', 30]] },
  { nombre: 'Paella', claves: [['paella'], ['arroz', 'marisco'], ['arroz', 'gamba']], porciones: 4,
    ing: [['arroz-crudo', 320], ['pollo-crudo', 300], ['gambas', 200], ['pimiento-rojo', 100], ['tomate-triturado', 100], ['aceite-oliva', 40]] },
  { nombre: 'Arroz a la cubana', claves: [['arroz', 'cubana'], ['arroz', 'tomate'], ['arroz', 'huevo']], porciones: 2,
    ing: [['arroz-crudo', 160], ['tomate-frito', 200], ['huevo', 120], ['aceite-oliva', 15]] },
  { nombre: 'Arroz con carne picada', claves: [['arroz', 'carne'], ['arroz', 'picada']], porciones: 2,
    ing: [['arroz-crudo', 160], ['carne-picada', 300], ['tomate-triturado', 150], ['aceite-oliva', 10]] },
  { nombre: 'Pollo al curry', claves: [['pollo', 'curry'], ['curry']], porciones: 2,
    ing: [['pollo-crudo', 400], ['nata-sin-lactosa', 80], ['aceite-oliva', 10]] },
  { nombre: 'Pollo al horno con patatas', claves: [['pollo', 'horno'], ['pollo', 'patata'], ['pollo', 'asado']], porciones: 4,
    ing: [['pollo-crudo', 800], ['patata', 600], ['cebolla', 100], ['aceite-oliva', 30]] },
  { nombre: 'Pollo empanado', claves: [['pollo', 'empanado'], ['filete', 'empanado'], ['milanesa'], ['san jacobo']], porciones: 2,
    ing: [['pollo-crudo', 400], ['huevo', 60], ['pan-blanco', 60], ['aceite-oliva', 40]] },
  { nombre: 'Albóndigas en salsa', claves: [['albondiga']], porciones: 4,
    ing: [['carne-picada', 500], ['huevo', 60], ['pan-blanco', 40], ['tomate-frito', 300], ['cebolla', 100], ['aceite-oliva', 30]] },
  { nombre: 'Hamburguesas caseras', claves: [['hamburguesa']], porciones: 2,
    ing: [['carne-picada', 400], ['huevo', 60], ['aceite-oliva', 5]] },
  { nombre: 'Estofado de ternera', claves: [['estofado'], ['guiso'], ['ternera', 'patata'], ['carne', 'guisada'], ['carne', 'salsa']], porciones: 4,
    ing: [['ternera-cruda', 600], ['patata', 500], ['zanahoria', 150], ['cebolla', 100], ['aceite-oliva', 30]] },
  { nombre: 'Batata rellena de carne picada y cottage', claves: [['batata'], ['boniato']], porciones: 1,
    ing: [['boniato', 180], ['carne-picada', 150], ['cottage', 100]] },
  { nombre: 'Pisto', claves: [['pisto'], ['ratatouille'], ['verdura', 'salteada']], porciones: 4,
    ing: [['calabacin', 400], ['berenjena', 300], ['pimiento-rojo', 200], ['tomate-triturado', 400], ['cebolla', 150], ['aceite-oliva', 40]] },
  { nombre: 'Crema de verduras', claves: [['crema', 'calabacin'], ['crema', 'verdura'], ['crema', 'calabaza'], ['pure', 'verdura']], porciones: 4,
    ing: [['calabacin', 800], ['patata', 200], ['cebolla', 100], ['aceite-oliva', 20]] },
  { nombre: 'Ensaladilla rusa', claves: [['ensaladilla']], porciones: 6,
    ing: [['patata', 600], ['atun-aceite', 160], ['huevo', 120], ['zanahoria', 100], ['mayonesa', 150]] },
  { nombre: 'Ensalada de pasta', claves: [['ensalada', 'pasta']], porciones: 4,
    ing: [['pasta-cruda', 280], ['atun-natural', 224], ['tomate', 300], ['huevo', 120], ['aceite-oliva', 30]] },
  { nombre: 'Gazpacho / salmorejo', claves: [['gazpacho'], ['salmorejo']], porciones: 4,
    ing: [['tomate', 1000], ['pan-blanco', 100], ['pimiento-rojo', 80], ['aceite-oliva', 60]] },
  { nombre: 'Croquetas de jamón', claves: [['croqueta']], porciones: 6,
    ing: [['leche-entera', 700], ['harina-trigo', 90], ['mantequilla', 70], ['jamon-serrano', 120], ['huevo', 60], ['pan-blanco', 80], ['aceite-oliva', 60]] },
  { nombre: 'Pizza casera', claves: [['pizza']], porciones: 4,
    ing: [['harina-trigo', 250], ['tomate-frito', 150], ['queso-rallado', 150], ['jamon-cocido', 100], ['aceite-oliva', 15]] },
  { nombre: 'Bizcocho', claves: [['bizcocho'], ['magdalena']], porciones: 10,
    ing: [['harina-trigo', 250], ['azucar', 200], ['huevo', 180], ['aceite-oliva', 100], ['yogur-natural', 125]] },
  { nombre: 'Tortitas de avena', claves: [['tortita', 'avena'], ['pancake']], porciones: 1,
    ing: [['avena', 50], ['clara', 198], ['platano', 120]] },
  { nombre: 'Revuelto de huevos', claves: [['revuelto']], porciones: 1,
    ing: [['huevo', 180], ['aceite-oliva', 5]] },
]

const normalizar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export interface Estimacion {
  nombre: string
  porciones: number
  items: ItemPlato[]
}

/** Receta estimada para lo que ha escrito el usuario; gana la coincidencia con más palabras. null si no se reconoce. */
export function estimarCasero(texto: string): Estimacion | null {
  const t = normalizar(texto)
  let mejor: Casero | null = null
  let puntos = 0
  for (const c of CASEROS)
    for (const grupo of c.claves)
      if (grupo.length > puntos && grupo.every((p) => t.includes(p))) {
        mejor = c
        puntos = grupo.length
      }
  return mejor && { nombre: mejor.nombre, porciones: mejor.porciones, items: mejor.ing.map(([alimento, gramos]) => ({ alimento, gramos })) }
}

export const TODOS_LOS_CASEROS = CASEROS
