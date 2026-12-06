import type { Comida, ItemPlato, Plato } from '../types'

/**
 * Platos para el motor de recomendaciones.
 * Cada plato es una lista de [idAlimento, gramos]; sus macros se calculan solas.
 * Mínimos de proteína (comprobados en los tests): desayuno ≥25 g, comida ≥35 g, cena ≥35 g, snack ≥15 g.
 */
export const PROTEINA_MINIMA: Record<Comida, number> = { desayuno: 25, comida: 35, cena: 35, snack: 15 }

type Ing = [alimento: string, gramos: number]

/**
 * Minutos de preparación de los platos que llevan más de 5 min (desayunos y snacks no listados: 5 min).
 * Con «Cocinar poco» activado solo se recomiendan los de 15 min o menos.
 */
const MINUTOS: Record<string, number> = {
  'd-tortilla-claras': 10, 'd-tostadas-pavo-huevo': 8, 'd-tostada-salmon': 8, 'd-tortitas-avena': 12,
  'd-revuelto-espinacas': 10, 'd-tofu-revuelto': 12,
  'c-pollo-basmati': 20, 'c-salmon-patata': 25, 'c-ternera-boniato': 30, 'c-pasta-atun': 15, 'c-pavo-quinoa': 25,
  'c-merluza-patata': 35, 'c-lomo-arroz': 20, 'c-poke-salmon': 25, 'c-tofu-arroz': 20, 'c-hamburguesa': 30,
  'c-ensalada-pollo-quinoa': 20, 'c-arroz-gambas': 20, 'c-wok-pollo': 20, 'c-tempeh-quinoa': 20,
  'c-atun-fresco-arroz': 20, 'c-lentejas-pollo': 15, 'c-garbanzos-atun': 8, 'c-pollo-brocoli': 20,
  'c-pollo-asado-batata': 10, 'c-arroz-atun-huevo': 5, 'c-pollo-batata-trigueros': 12, 'c-salmon-freidora': 15,
  'c-merluza-rebozada-arroz': 15, 'c-hamburguesa-rapida': 12, 'c-ensalada-pollo-asado': 5,
  'n-merluza-vapor': 20, 'n-tortilla-jamon': 10, 'n-pollo-calabaza': 30, 'n-dorada-horno': 35,
  'n-crema-calabacin-pavo': 30, 'n-salmon-espinacas': 15, 'n-bacalao-pisto': 30, 'n-sopa-pollo': 20,
  'n-revuelto-gambas': 12, 'n-lubina-judias': 20, 'n-pavo-pure': 25, 'n-tofu-calabaza': 30, 'n-sepia-arroz': 15,
  'n-ensalada-atun-patata': 12, 'n-muslo-berenjena': 40, 'n-pollo-champinones': 20,
  'n-merluza-rebozada-batata': 15, 'n-pavo-batata': 12, 'n-revuelto-trigueros': 12, 'n-pollo-trigueros': 12,
  'n-tortilla-atun': 10,
  'c-pollo-curry': 12, 'c-pollo-patata-freidora': 15, 'c-picada-arroz': 10, 'c-wrap-pollo': 5, 'c-pollo-pimenton-batata': 12,
  'n-batata-cottage-picada': 12, 'n-pollo-curry-batata': 12, 'n-pollo-pimenton-patata': 12, 'n-hamburguesa-batata': 12,
  'n-pollo-limon-arroz': 10, 'n-picada-patata': 12,
}

/**
 * La carne y el salmón se dan siempre en crudo, que es como se pesan antes de cocinar.
 * Los platos están escritos con el peso ya hecho: aquí se pasan a su equivalente en crudo
 * (misma proteína), redondeado a 10 g.
 */
const EN_CRUDO: Record<string, [id: string, factor: number]> = {
  'pechuga-pollo': ['pollo-crudo', 31 / 23],
  'pechuga-pavo': ['pavo-crudo', 29 / 24],
  'ternera-magra': ['ternera-cruda', 28 / 21],
  'lomo-cerdo': ['lomo-crudo', 27 / 22],
  salmon: ['salmon-crudo', 22 / 20],
}

function p(comida: Comida, id: string, nombre: string, ...ing: Ing[]): Plato {
  const items: ItemPlato[] = ing.map(([alimento, gramos]) => {
    const crudo = EN_CRUDO[alimento]
    return crudo ? { alimento: crudo[0], gramos: Math.round((gramos * crudo[1]) / 10) * 10 } : { alimento, gramos }
  })
  return { id, nombre, comida, items, minutos: MINUTOS[id] ?? 5 }
}

export const PLATOS: Plato[] = [
  // ── Desayunos ──────────────────────────────────────────────────────
  p('desayuno', 'd-tortilla-claras', 'Tortilla de huevos y claras con tostada y kiwi', ['huevo', 120], ['clara', 99], ['pan-masa-madre', 80], ['kiwi', 75]),
  p('desayuno', 'd-skyr-avena', 'Bol de skyr con avena, arándanos y nueces', ['skyr', 300], ['avena', 40], ['arandanos', 80], ['nueces', 15]),
  p('desayuno', 'd-gachas-whey', 'Gachas de avena con whey y plátano', ['avena', 50], ['whey', 30], ['leche-sin-lactosa', 200], ['platano', 120]),
  p('desayuno', 'd-tostadas-pavo-huevo', 'Tostadas con pavo, huevo y tomate', ['pan-masa-madre', 80], ['pavo-lonchas', 60], ['huevo', 120], ['tomate', 100]),
  p('desayuno', 'd-tostada-salmon', 'Tostada de salmón ahumado, huevo y aguacate', ['pan-masa-madre', 80], ['salmon-ahumado', 80], ['huevo', 60], ['aguacate', 40]),
  p('desayuno', 'd-batido-whey', 'Batido de whey, plátano y mantequilla de cacahuete', ['whey', 30], ['leche-sin-lactosa', 300], ['platano', 120], ['mantequilla-cacahuete', 15]),
  p('desayuno', 'd-griego-fresas', 'Yogur griego 0 % con fresas, avena y chía', ['yogur-griego-0', 300], ['fresas', 150], ['avena', 40], ['chia', 10]),
  p('desayuno', 'd-tortitas-avena', 'Tortitas de avena y claras con plátano', ['avena', 50], ['clara', 198], ['huevo', 60], ['platano', 120], ['arandanos', 50]),
  p('desayuno', 'd-revuelto-espinacas', 'Revuelto con espinacas y jamón cocido + tostada', ['huevo', 120], ['clara', 66], ['espinacas', 80], ['jamon-cocido', 60], ['pan-masa-madre', 80]),
  p('desayuno', 'd-tortitas-atun', 'Tortitas de arroz con atún, aguacate y tomate', ['tortitas-arroz', 36], ['atun-natural', 112], ['aguacate', 60], ['tomate', 100]),
  p('desayuno', 'd-kefir-whey', 'Batido de kéfir, whey y frutos rojos con avena', ['kefir', 250], ['whey', 25], ['arandanos', 80], ['avena', 40]),
  p('desayuno', 'd-tofu-revuelto', 'Tofu revuelto con espinacas y tostada', ['tofu', 180], ['espinacas', 60], ['pimiento-rojo', 50], ['pan-masa-madre', 80], ['aceite-oliva', 5]),
  p('desayuno', 'd-serrano-yogur', 'Tostada de jamón serrano con tomate + yogur proteico', ['pan-masa-madre', 80], ['jamon-serrano', 45], ['tomate', 80], ['aceite-oliva', 5], ['yogur-proteinas', 120]),
  p('desayuno', 'd-crema-arroz', 'Crema de arroz con whey y plátano', ['crema-arroz', 50], ['whey', 30], ['platano', 120], ['mantequilla-cacahuete', 10]),
  p('desayuno', 'd-bocadillo-lomo', 'Tostadas con lomo embuchado, tomate y naranja', ['pan-masa-madre', 80], ['lomo-embuchado', 60], ['tomate', 80], ['naranja', 180], ['aceite-oliva', 5]),
  p('desayuno', 'd-queso-batido', 'Queso fresco batido con kiwi, avena y nueces', ['queso-batido', 300], ['kiwi', 75], ['avena', 40], ['nueces', 20]),
  p('desayuno', 'd-requeson-pavo', 'Tostadas con requesón y pavo + naranja', ['pan-masa-madre', 80], ['requeson', 100], ['pavo-lonchas', 60], ['naranja', 180]),
  // Tu desayuno de siempre (yogur griego + scoop), completado con avena y fruta
  p('desayuno', 'd-griego-scoop-platano', 'Tu yogur griego con scoop de proteína, avena y plátano', ['yogur-griego-proteico', 200], ['whey', 30], ['avena', 40], ['platano', 120]),
  p('desayuno', 'd-griego-scoop-frutos', 'Tu yogur griego con scoop de proteína, avena, arándanos y nueces', ['yogur-griego-proteico', 200], ['whey', 30], ['avena', 30], ['arandanos', 100], ['nueces', 15]),
  p('desayuno', 'd-griego-scoop-tortitas', 'Tu yogur griego con scoop de proteína y plátano + tortitas de arroz (sin avena)', ['yogur-griego-proteico', 200], ['whey', 30], ['platano', 120], ['tortitas-arroz', 27]),

  // ── Comidas ────────────────────────────────────────────────────────
  p('comida', 'c-pollo-basmati', 'Pollo a la plancha con arroz basmati y calabacín', ['pechuga-pollo', 160], ['arroz-basmati', 200], ['calabacin', 150], ['aceite-oliva', 10]),
  p('comida', 'c-salmon-patata', 'Salmón con patata cocida y judías verdes', ['salmon', 160], ['patata', 220], ['judias-verdes', 150], ['aceite-oliva', 5]),
  p('comida', 'c-ternera-boniato', 'Ternera a la plancha con boniato y ensalada', ['ternera-magra', 150], ['boniato', 220], ['lechuga', 80], ['tomate', 100], ['aceite-oliva', 10]),
  p('comida', 'c-pasta-atun', 'Pasta con atún y tomate', ['pasta-cocida', 220], ['atun-natural', 112], ['tomate-triturado', 100], ['aceite-oliva', 10]),
  p('comida', 'c-pavo-quinoa', 'Salteado de pavo con quinoa, pimiento y calabacín', ['pechuga-pavo', 160], ['quinoa', 200], ['pimiento-rojo', 80], ['calabacin', 100], ['aceite-oliva', 10]),
  p('comida', 'c-merluza-patata', 'Merluza al horno con patata y zanahoria', ['merluza', 220], ['patata', 250], ['zanahoria', 80], ['aceite-oliva', 10]),
  p('comida', 'c-lomo-arroz', 'Lomo de cerdo con arroz y pimientos', ['lomo-cerdo', 150], ['arroz-blanco', 200], ['pimiento-rojo', 80], ['aceite-oliva', 5]),
  p('comida', 'c-poke-salmon', 'Poke de salmón con arroz, pepino y edamame', ['arroz-basmati', 200], ['salmon', 130], ['pepino', 100], ['aguacate', 40], ['zanahoria', 50], ['edamame', 50], ['salsa-soja', 10]),
  p('comida', 'c-tofu-arroz', 'Tofu salteado con arroz y verduras', ['tofu', 200], ['arroz-basmati', 200], ['calabacin', 100], ['zanahoria', 60], ['salsa-soja', 10], ['aceite-oliva', 5]),
  p('comida', 'c-hamburguesa', 'Hamburguesa de ternera con patata y ensalada', ['carne-picada', 180], ['patata', 250], ['lechuga', 60], ['tomate', 100], ['aceite-oliva', 5]),
  p('comida', 'c-ensalada-pollo-quinoa', 'Ensalada de pollo, quinoa y aguacate', ['pechuga-pollo', 140], ['quinoa', 180], ['rucula', 50], ['tomate', 100], ['aguacate', 60], ['aceite-oliva', 10]),
  p('comida', 'c-arroz-gambas', 'Arroz con gambas y calabacín', ['arroz-blanco', 220], ['gambas', 150], ['calabacin', 150], ['pimiento-rojo', 50], ['aceite-oliva', 10]),
  p('comida', 'c-wok-pollo', 'Wok de fideos de arroz con pollo y verduras', ['fideos-arroz', 220], ['pechuga-pollo', 150], ['zanahoria', 60], ['pimiento-rojo', 60], ['salsa-soja', 10], ['aceite-oliva', 5]),
  p('comida', 'c-tempeh-quinoa', 'Tempeh con quinoa, espinacas y zanahoria', ['tempeh', 150], ['quinoa', 200], ['espinacas', 100], ['zanahoria', 60], ['aceite-oliva', 5]),
  p('comida', 'c-atun-fresco-arroz', 'Atún fresco con arroz integral y tomate', ['atun-fresco', 160], ['arroz-integral', 200], ['tomate', 150], ['aceite-oliva', 10]),
  p('comida', 'c-lentejas-pollo', 'Lentejas con arroz y pollo', ['lentejas', 200], ['arroz-blanco', 80], ['pechuga-pollo', 90], ['zanahoria', 50]),
  p('comida', 'c-garbanzos-atun', 'Ensalada de garbanzos con atún y huevo', ['garbanzos', 180], ['atun-natural', 112], ['huevo', 60], ['tomate', 100], ['pimiento-rojo', 50], ['aceite-oliva', 10]),
  p('comida', 'c-pollo-brocoli', 'Pollo con brócoli y arroz', ['pechuga-pollo', 160], ['brocoli', 200], ['arroz-blanco', 200], ['aceite-oliva', 10]),
  // Fáciles: plancha, microondas, freidora de aire, vasitos y cosas ya hechas
  p('comida', 'c-pollo-asado-batata', 'Pollo asado ya hecho con batata al microondas y ensalada de bolsa', ['pollo-asado', 180], ['boniato', 250], ['lechuga', 80], ['tomate', 100], ['aceite-oliva', 10]),
  p('comida', 'c-arroz-atun-huevo', 'Vasito de arroz con atún, huevos duros y tomate', ['arroz-blanco', 250], ['atun-natural', 112], ['huevo', 120], ['tomate', 150], ['aceite-oliva', 10]),
  p('comida', 'c-pollo-batata-trigueros', 'Pollo a la plancha con batata al microondas y espárragos trigueros', ['pechuga-pollo', 160], ['boniato', 250], ['esparragos', 150], ['aceite-oliva', 10]),
  p('comida', 'c-salmon-freidora', 'Salmón a la freidora de aire con batata y judías verdes de bote', ['salmon', 160], ['boniato', 250], ['judias-verdes', 150]),
  p('comida', 'c-merluza-rebozada-arroz', 'Merluza rebozada al huevo (freidora de aire) con vasito de arroz y ensalada', ['merluza-rebozada', 300], ['arroz-blanco', 125], ['lechuga', 80], ['tomate', 100], ['aceite-oliva', 5]),
  p('comida', 'c-hamburguesa-rapida', 'Hamburguesas a la plancha con batata al microondas y tomate', ['carne-picada', 200], ['boniato', 250], ['tomate', 150], ['aceite-oliva', 5]),
  p('comida', 'c-ensalada-pollo-asado', 'Ensalada de bolsa con pollo asado, quinoa de vasito y aguacate', ['pollo-asado', 160], ['quinoa', 180], ['rucula', 50], ['tomate', 100], ['aguacate', 60], ['aceite-oliva', 10]),
  // A tu manera: mucho pollo, carne picada, batata y poco fogón; aguantan bien en táper
  p('comida', 'c-pollo-curry', 'Pollo al curry rápido con arroz de vasito', ['pechuga-pollo', 170], ['arroz-blanco', 220], ['nata-sin-lactosa', 40], ['zanahoria', 60], ['aceite-oliva', 5]),
  p('comida', 'c-pollo-patata-freidora', 'Pollo y patatas a la freidora de aire con pimentón', ['pechuga-pollo', 170], ['patata', 280], ['tomate', 100], ['aceite-oliva', 10]),
  p('comida', 'c-picada-arroz', 'Arroz con carne picada y tomate', ['carne-picada', 180], ['arroz-blanco', 220], ['tomate-triturado', 100], ['aceite-oliva', 5]),
  p('comida', 'c-wrap-pollo', 'Tortillas de maíz con pollo asado, lechuga y tomate', ['tortillas-maiz', 100], ['pollo-asado', 170], ['lechuga', 50], ['tomate', 100], ['aguacate', 40]),
  p('comida', 'c-pollo-pimenton-batata', 'Pollo al pimentón con batata al microondas y calabacín', ['pechuga-pollo', 170], ['boniato', 250], ['calabacin', 120], ['aceite-oliva', 10]),

  // ── Cenas (ligeras y fáciles de digerir) ───────────────────────────
  p('cena', 'n-merluza-vapor', 'Merluza al vapor con patata y calabacín', ['merluza', 220], ['patata', 150], ['calabacin', 150], ['aceite-oliva', 5]),
  p('cena', 'n-tortilla-jamon', 'Tortilla francesa con jamón cocido, judías verdes y tostada', ['huevo', 120], ['clara', 99], ['jamon-cocido', 60], ['judias-verdes', 150], ['pan-masa-madre', 40], ['aceite-oliva', 5]),
  p('cena', 'n-pollo-calabaza', 'Pollo a la plancha con calabaza asada y arroz', ['pechuga-pollo', 150], ['calabaza', 200], ['arroz-blanco', 100], ['aceite-oliva', 5]),
  p('cena', 'n-dorada-horno', 'Dorada al horno con patata y zanahoria', ['dorada', 200], ['patata', 150], ['zanahoria', 80], ['aceite-oliva', 5]),
  p('cena', 'n-crema-calabacin-pavo', 'Crema de calabacín y pavo a la plancha', ['calabacin', 250], ['patata', 150], ['pechuga-pavo', 150], ['aceite-oliva', 10]),
  p('cena', 'n-salmon-espinacas', 'Salmón con espinacas salteadas y boniato', ['salmon', 150], ['espinacas', 150], ['boniato', 120]),
  p('cena', 'n-bacalao-pisto', 'Bacalao con pisto suave y arroz', ['bacalao', 220], ['berenjena', 80], ['calabacin', 100], ['tomate-triturado', 80], ['arroz-blanco', 100], ['aceite-oliva', 5]),
  p('cena', 'n-sopa-pollo', 'Sopa de pollo con fideos de arroz y zanahoria', ['caldo', 300], ['pechuga-pollo', 130], ['fideos-arroz', 150], ['zanahoria', 60], ['aceite-oliva', 5]),
  p('cena', 'n-revuelto-gambas', 'Revuelto de gambas y calabacín con patata', ['gambas', 120], ['huevo', 120], ['calabacin', 150], ['patata', 100], ['aceite-oliva', 5]),
  p('cena', 'n-lubina-judias', 'Lubina a la plancha con judías verdes y patata', ['lubina', 200], ['judias-verdes', 150], ['patata', 150], ['aceite-oliva', 5]),
  p('cena', 'n-pavo-pure', 'Pavo a la plancha con puré de patata y zanahoria', ['pechuga-pavo', 150], ['patata', 200], ['zanahoria', 80], ['aceite-oliva', 5]),
  p('cena', 'n-tofu-calabaza', 'Tofu al horno con calabaza y quinoa', ['tofu', 200], ['calabaza', 200], ['quinoa', 100]),
  p('cena', 'n-sepia-arroz', 'Sepia a la plancha con arroz y ensalada', ['sepia', 220], ['arroz-basmati', 120], ['lechuga', 60], ['pepino', 80], ['aceite-oliva', 5]),
  p('cena', 'n-ensalada-atun-patata', 'Ensalada templada de atún, patata y huevo', ['atun-natural', 112], ['patata', 200], ['huevo', 60], ['judias-verdes', 100], ['aceite-oliva', 10]),
  p('cena', 'n-muslo-berenjena', 'Muslo de pollo asado con berenjena y arroz', ['muslo-pollo', 160], ['berenjena', 150], ['arroz-blanco', 100]),
  p('cena', 'n-pollo-champinones', 'Pollo salteado con champiñones y cebolla', ['pechuga-pollo', 150], ['champinones', 150], ['cebolla', 50], ['arroz-blanco', 100], ['aceite-oliva', 5]),
  p('cena', 'n-merluza-rebozada-batata', 'Merluza rebozada al huevo (freidora de aire) con batata y judías verdes', ['merluza-rebozada', 300], ['boniato', 150], ['judias-verdes', 150]),
  p('cena', 'n-pavo-batata', 'Pavo a la plancha con batata al microondas y espinacas', ['pechuga-pavo', 150], ['boniato', 200], ['espinacas', 100], ['aceite-oliva', 5]),
  p('cena', 'n-tortilla-atun', 'Tortilla francesa de atún con batata al microondas y tomate', ['huevo', 120], ['clara', 99], ['atun-natural', 56], ['boniato', 200], ['tomate', 150], ['aceite-oliva', 5]),
  p('cena', 'n-revuelto-trigueros', 'Revuelto de espárragos trigueros con gambas y batata', ['esparragos', 150], ['huevo', 120], ['gambas', 120], ['boniato', 150], ['aceite-oliva', 5]),
  p('cena', 'n-pollo-trigueros', 'Pollo a la plancha con espárragos trigueros y batata', ['pechuga-pollo', 150], ['esparragos', 150], ['boniato', 150], ['aceite-oliva', 5]),
  p('cena', 'n-batata-cottage-picada', 'Batata rellena de carne picada y queso cottage', ['boniato', 180], ['carne-picada', 150], ['cottage-sin-lactosa', 100]),
  p('cena', 'n-pollo-curry-batata', 'Pollo al curry con batata y espinacas', ['pechuga-pollo', 150], ['boniato', 180], ['nata-sin-lactosa', 30], ['espinacas', 80]),
  p('cena', 'n-pollo-pimenton-patata', 'Pollo al pimentón con patata al microondas y judías verdes', ['pechuga-pollo', 150], ['patata', 200], ['judias-verdes', 120], ['aceite-oliva', 5]),
  p('cena', 'n-hamburguesa-batata', 'Hamburguesa de ternera con batata y ensalada', ['carne-picada', 170], ['boniato', 180], ['lechuga', 60], ['tomate', 100], ['aceite-oliva', 5]),
  p('cena', 'n-pollo-limon-arroz', 'Pollo al limón con arroz de vasito y calabacín', ['pechuga-pollo', 150], ['arroz-blanco', 125], ['calabacin', 150], ['aceite-oliva', 5]),
  p('cena', 'n-picada-patata', 'Carne picada salteada con patata y pimiento', ['carne-picada', 160], ['patata', 200], ['pimiento-rojo', 80], ['aceite-oliva', 5]),

  // ── Snacks ─────────────────────────────────────────────────────────
  p('snack', 's-skyr-arandanos', 'Skyr con arándanos y avena', ['skyr', 150], ['arandanos', 80], ['avena', 20]),
  p('snack', 's-batido-whey', 'Batido de whey con plátano', ['whey', 30], ['platano', 120]),
  p('snack', 's-tortitas-pavo', 'Tortitas de arroz con pavo', ['tortitas-arroz', 27], ['pavo-lonchas', 75]),
  p('snack', 's-atun-tortitas', 'Atún con tortitas de maíz y tomate', ['atun-natural', 112], ['tortitas-maiz', 18], ['tomate', 100]),
  p('snack', 's-griego-nueces', 'Yogur griego 0 % con nueces', ['yogur-griego-0', 200], ['nueces', 15]),
  p('snack', 's-huevos-kiwi', 'Huevos duros y un kiwi', ['huevo', 120], ['kiwi', 75]),
  p('snack', 's-serrano-tortitas', 'Jamón serrano con tortitas de arroz', ['jamon-serrano', 50], ['tortitas-arroz', 18]),
  p('snack', 's-yogur-proteico', 'Yogur proteico con plátano', ['yogur-proteinas', 240], ['platano', 120]),
  p('snack', 's-edamame', 'Bol de edamame', ['edamame', 150]),
  p('snack', 's-kefir-whey', 'Kéfir con whey y fresas', ['kefir', 200], ['whey', 15], ['fresas', 100]),
  p('snack', 's-tostada-pavo', 'Tostada de masa madre con pavo y tomate', ['pan-masa-madre', 40], ['pavo-lonchas', 75], ['tomate', 50]),
  p('snack', 's-gambas-pepino', 'Gambas cocidas con pepino, aguacate y tortitas de maíz', ['gambas', 100], ['pepino', 100], ['aguacate', 40], ['tortitas-maiz', 18]),
  p('snack', 's-skyr-cacahuete', 'Skyr con tortitas y mantequilla de cacahuete', ['skyr', 150], ['tortitas-arroz', 18], ['mantequilla-cacahuete', 15]),
  p('snack', 's-lomo-mandarina', 'Lomo embuchado con mandarinas', ['lomo-embuchado', 45], ['mandarina', 140]),
  p('snack', 's-sardinas-tostada', 'Sardinas en lata con tostada', ['sardinas-lata', 85], ['pan-masa-madre', 40]),
  p('snack', 's-queso-batido-fresas', 'Queso fresco batido con fresas y nueces', ['queso-batido', 250], ['fresas', 150], ['nueces', 15]),
  p('snack', 's-cottage-pina', 'Queso cottage con piña', ['cottage', 150], ['pina', 150]),
  p('snack', 's-barrita', 'Barrita de proteínas', ['barrita-proteina', 60]),
]
