import type { Alimento, Categoria } from '../types'

/**
 * Base de datos de alimentos (semilla).
 * Macros por 100 g de porción comestible: kcal, proteína, hidratos (sin fibra), grasas, fibra.
 * Valores aproximados a partir de BEDCA (bedca.net) y USDA FoodData Central.
 *
 * Marcas (último argumento):
 *   d → amigableDigestion (bajo en FODMAP o de fácil digestión)
 *   h → puedeHinchar
 *   u → la ración es una unidad (huevo, lata, yogur…): las recomendaciones redondean a unidades
 * `altaProteina` se calcula sola: ≥15 g por 100 g o ≥20 g por ración.
 */
export function esAltaProteina(prot100: number, gramosRacion: number): boolean {
  return prot100 >= 15 || (prot100 * gramosRacion) / 100 >= 20
}

function a(
  categoria: Categoria,
  id: string,
  nombre: string,
  kcal: number,
  prot: number,
  hc: number,
  grasa: number,
  fibra: number,
  racionNombre: string,
  racionGramos: number,
  marcas = '',
): Alimento {
  return {
    id, nombre, kcal, prot, hc, grasa, fibra, categoria,
    racion: { nombre: racionNombre, gramos: racionGramos },
    unidad: marcas.includes('u') || undefined,
    altaProteina: esAltaProteina(prot, racionGramos),
    amigableDigestion: marcas.includes('d'),
    puedeHinchar: marcas.includes('h'),
  }
}

const C = 'Carnes y huevos', P = 'Pescados y mariscos', V = 'Proteína vegetal', L = 'Lácteos',
  CE = 'Cereales y tubérculos', LE = 'Legumbres', F = 'Frutas', VE = 'Verduras',
  G = 'Grasas y frutos secos', B = 'Bebidas', O = 'Otros'

export const ALIMENTOS: Alimento[] = [
  // ── Carnes y huevos ────────────────────────────────────────────────
  a(C, 'huevo', 'Huevo', 143, 12.6, 0.7, 9.5, 0, '1 huevo', 60, 'du'),
  a(C, 'clara', 'Clara de huevo', 52, 10.9, 0.7, 0.2, 0, '1 clara', 33, 'du'),
  a(C, 'pechuga-pollo', 'Pechuga de pollo a la plancha', 165, 31, 0, 3.6, 0, '1 filete', 150, 'd'),
  a(C, 'pechuga-pavo', 'Pechuga de pavo a la plancha', 135, 29, 0, 1.5, 0, '1 filete', 150, 'd'),
  a(C, 'muslo-pollo', 'Muslo de pollo asado sin piel', 180, 25, 0, 8.5, 0, '1 muslo', 120, 'd'),
  a(C, 'ternera-magra', 'Ternera magra a la plancha', 170, 28, 0, 6, 0, '1 filete', 150, 'd'),
  a(C, 'carne-picada', 'Carne picada de ternera (5 % grasa)', 137, 21.4, 0, 5, 0, '1 hamburguesa', 125, 'd'),
  a(C, 'lomo-cerdo', 'Lomo de cerdo a la plancha', 165, 27, 0, 6, 0, '2 filetes', 120, 'd'),
  a(C, 'solomillo-cerdo', 'Solomillo de cerdo', 143, 26, 0, 3.5, 0, '1 ración', 150, 'd'),
  a(C, 'conejo', 'Conejo', 136, 21, 0, 5.5, 0, '1 ración', 150, 'd'),
  // Pesos en crudo y limpio (los usa el plan de diciembre)
  a(C, 'pollo-asado', 'Pollo asado ya hecho (sin piel)', 170, 27, 0, 6.5, 0, '1/4 de pollo', 150, 'd'),
  a(C, 'pollo-crudo', 'Pechuga de pollo (en crudo)', 112, 23, 0, 2, 0, '1 filete', 200, 'd'),
  a(C, 'pavo-crudo', 'Pechuga de pavo (en crudo)', 107, 24, 0, 1, 0, '1 filete', 200, 'd'),
  a(C, 'ternera-cruda', 'Ternera magra (en crudo)', 124, 21, 0, 4.4, 0, '1 filete', 180, 'd'),
  a(C, 'lomo-crudo', 'Lomo de cerdo fresco (en crudo)', 131, 22, 0, 4.7, 0, '2 filetes', 180, 'd'),
  a(C, 'jamon-serrano', 'Jamón serrano', 241, 31, 0, 13, 0, '2 lonchas', 30),
  a(C, 'jamon-cocido', 'Jamón cocido extra', 105, 19, 1, 3, 0, '2 lonchas', 40, 'd'),
  a(C, 'pavo-lonchas', 'Pechuga de pavo en lonchas', 100, 20, 1.5, 1.5, 0, '3 lonchas', 45, 'd'),
  a(C, 'lomo-embuchado', 'Lomo embuchado', 209, 34, 1.5, 7.5, 0, '4 lonchas', 30),
  a(C, 'chorizo', 'Chorizo', 455, 24, 2, 38, 0, '4 rodajas', 30, 'h'),
  a(C, 'salchichas', 'Salchichas tipo Frankfurt', 290, 12, 3, 26, 0, '2 salchichas', 70, 'h'),
  a(C, 'bacon', 'Bacon', 458, 14, 1, 44, 0, '2 lonchas', 30, 'h'),

  // ── Pescados y mariscos ────────────────────────────────────────────
  a(P, 'salmon', 'Salmón a la plancha', 206, 22, 0, 13, 0, '1 lomo', 150, 'd'),
  a(P, 'salmon-ahumado', 'Salmón ahumado', 175, 22, 0, 9.5, 0, '4 lonchas', 60, 'd'),
  a(P, 'salmon-crudo', 'Salmón (en crudo)', 190, 20, 0, 12, 0, '1 lomo', 180, 'd'),
  a(P, 'trucha', 'Trucha (en crudo)', 119, 20.5, 0, 3.5, 0, '1 trucha limpia', 180, 'd'),
  a(P, 'merluza', 'Merluza', 90, 18.5, 0, 1.5, 0, '1 filete', 150, 'd'),
  // Valores orientativos: comprueba la etiqueta del envase
  a(P, 'merluza-rebozada', 'Merluza rebozada al huevo (congelada, Mercadona)', 175, 12, 14, 8, 0.8, '2 filetes', 150),
  a(P, 'bacalao', 'Bacalao fresco', 82, 18, 0, 0.7, 0, '1 lomo', 150, 'd'),
  a(P, 'dorada', 'Dorada', 100, 20, 0, 2.3, 0, '1 ración', 150, 'd'),
  a(P, 'lubina', 'Lubina', 97, 18.4, 0, 2.5, 0, '1 ración', 150, 'd'),
  a(P, 'atun-natural', 'Atún al natural (lata, escurrido)', 108, 24, 0, 1, 0, '1 lata', 56, 'du'),
  a(P, 'atun-aceite', 'Atún en aceite de oliva (lata, escurrido)', 190, 26, 0, 9.5, 0, '1 lata', 52, 'du'),
  a(P, 'atun-fresco', 'Atún fresco a la plancha', 130, 23.5, 0, 4, 0, '1 filete', 150, 'd'),
  a(P, 'sardinas-lata', 'Sardinas en aceite (lata, escurridas)', 208, 24.6, 0, 11.5, 0, '1 lata', 85, 'du'),
  a(P, 'caballa-lata', 'Caballa en conserva', 190, 22, 0, 11, 0, '1 lata', 60, 'du'),
  a(P, 'gambas', 'Gambas / langostinos cocidos', 99, 24, 0.2, 0.3, 0, '1 ración', 100, 'd'),
  a(P, 'sepia', 'Sepia / calamar a la plancha', 79, 16.2, 0.8, 0.7, 0, '1 ración', 150, 'd'),
  a(P, 'mejillones', 'Mejillones al vapor', 172, 24, 7.4, 4.5, 0, '1 ración', 100),
  a(P, 'pulpo', 'Pulpo cocido', 164, 30, 4.4, 2.1, 0, '1 ración', 100, 'd'),

  // ── Proteína vegetal ───────────────────────────────────────────────
  a(V, 'tofu', 'Tofu firme', 144, 17.3, 2.8, 8.7, 2.3, '1/2 bloque', 125, 'd'),
  a(V, 'tempeh', 'Tempeh', 192, 20.3, 7.6, 10.8, 5, '1 ración', 100, 'd'),
  a(V, 'seitan', 'Seitán', 121, 24, 4, 1.9, 0.6, '1 ración', 100),
  a(V, 'soja-texturizada', 'Soja texturizada (seca)', 330, 50, 16, 2, 17, '1 ración', 40, 'h'),
  a(V, 'edamame', 'Edamame (vainas peladas)', 121, 11.9, 3.7, 5.2, 5.2, '1 bol', 100, 'd'),

  // ── Lácteos y proteína en polvo ────────────────────────────────────
  a(L, 'yogur-griego', 'Yogur griego natural (colado)', 95, 9, 3.5, 5, 0, '1 yogur', 150),
  a(L, 'yogur-griego-0', 'Yogur griego 0 %', 57, 10.3, 3.6, 0.2, 0, '1 yogur', 150),
  a(L, 'skyr', 'Skyr natural', 63, 11, 4, 0.2, 0, '1 skyr', 150, 'u'),
  a(L, 'queso-batido', 'Queso fresco batido 0 %', 46, 8, 3.5, 0.1, 0, '1 bol', 200, 'h'),
  a(L, 'kefir', 'Kéfir natural', 62, 3.4, 4.5, 3.3, 0, '1 vaso', 200, 'd'),
  a(L, 'leche-sin-lactosa', 'Leche semidesnatada sin lactosa', 46, 3.3, 4.8, 1.6, 0, '1 vaso', 250, 'd'),
  a(L, 'leche-semi', 'Leche semidesnatada', 46, 3.3, 4.8, 1.6, 0, '1 vaso', 250, 'h'),
  a(L, 'leche-entera', 'Leche entera', 63, 3.1, 4.7, 3.6, 0, '1 vaso', 250, 'h'),
  a(L, 'requeson', 'Requesón', 98, 11, 3.4, 4.3, 0, '1 ración', 100, 'h'),
  a(L, 'cottage', 'Queso cottage', 84, 11, 4.3, 2.3, 0, '1 tarrina', 200, 'd'),
  a(L, 'nata-sin-lactosa', 'Nata ligera para cocinar (15 %)', 160, 2.5, 4, 15, 0, '2 cucharadas', 30),
  a(L, 'cottage-sin-lactosa', 'Queso cottage sin lactosa', 84, 11, 4.3, 2.3, 0, '1 tarrina', 200, 'd'),
  a(L, 'yogur-griego-proteico', 'Yogur griego proteico', 62, 10, 3.8, 0.4, 0, '1 tarrina', 200, 'd'),
  a(L, 'queso-burgos', 'Queso fresco de Burgos', 190, 13, 3, 14, 0, '1 tarrina', 75, 'h'),
  a(L, 'mozzarella', 'Mozzarella', 250, 18, 2, 19, 0, '1/2 bola', 60),
  a(L, 'queso-curado', 'Queso curado (manchego)', 400, 26, 0.5, 33, 0, '2 cuñas', 40),
  a(L, 'queso-light', 'Queso tierno light en lonchas', 200, 27, 1, 10, 0, '2 lonchas', 40),
  a(L, 'yogur-natural', 'Yogur natural', 61, 3.5, 4.7, 3.3, 0, '1 yogur', 125, 'hu'),
  a(L, 'yogur-proteinas', 'Yogur alto en proteínas', 58, 10, 4, 0.2, 0, '1 yogur', 120, 'u'),
  a(L, 'yogur-sin-lactosa', 'Yogur natural sin lactosa', 55, 4, 4.5, 2.5, 0, '1 yogur', 125, 'du'),
  a(L, 'yogur-sabores', 'Yogur de sabores azucarado', 90, 3.2, 14, 2, 0, '1 yogur', 125, 'hu'),
  a(L, 'whey', 'Proteína whey isolate (polvo, Prozis)', 370, 86, 3, 1.5, 0, '1 cazo', 30, 'd'),
  a(L, 'proteina-vegetal', 'Proteína vegetal de guisante (polvo)', 375, 78, 5, 6, 2, '1 cazo', 30, 'd'),

  // ── Cereales y tubérculos ──────────────────────────────────────────
  a(CE, 'arroz-blanco', 'Arroz blanco cocido', 130, 2.7, 28, 0.3, 0.4, '1 plato', 180, 'd'),
  a(CE, 'arroz-basmati', 'Arroz basmati cocido', 121, 3.5, 25, 0.4, 0.4, '1 plato', 180, 'd'),
  a(CE, 'arroz-integral', 'Arroz integral cocido', 123, 2.7, 25.6, 1, 1.6, '1 plato', 180, 'd'),
  a(CE, 'arroz-crudo', 'Arroz blanco (en crudo)', 360, 6.7, 79, 0.6, 1.3, '1 ración', 70, 'd'),
  a(CE, 'patata', 'Patata cocida', 87, 1.9, 18.2, 0.1, 1.8, '1 mediana', 170, 'd'),
  a(CE, 'boniato', 'Batata / boniato (asada o al microondas)', 90, 2, 17.4, 0.2, 3.3, '1 mediano', 150, 'd'),
  a(CE, 'avena', 'Harina de avena', 379, 13.5, 58, 6.5, 10, '4 cucharadas', 40, 'd'),
  a(CE, 'quinoa', 'Quinoa cocida', 120, 4.4, 18.5, 1.9, 2.8, '1 ración', 150, 'd'),
  a(CE, 'pan-masa-madre', 'Pan de masa madre', 250, 8.5, 49, 1.2, 2.8, '1 rebanada', 40, 'du'),
  a(CE, 'pan-blanco', 'Pan blanco (barra)', 265, 8.5, 52, 1.6, 2.7, '1 trozo', 50),
  a(CE, 'pan-integral', 'Pan integral', 245, 9.5, 42, 3, 7, '1 rebanada', 40),
  a(CE, 'pan-molde', 'Pan de molde', 265, 8, 48, 3.8, 3, '2 rebanadas', 56, 'h'),
  a(CE, 'pan-sin-gluten', 'Pan sin gluten', 250, 3.5, 47, 5, 4.5, '1 rebanada', 40, 'd'),
  a(CE, 'tortitas-arroz', 'Tortitas de arroz', 385, 8, 81, 2.8, 3.5, '1 tortita', 9, 'du'),
  a(CE, 'tortitas-maiz', 'Tortitas de maíz', 380, 7.5, 80, 2.5, 5, '1 tortita', 9, 'du'),
  a(CE, 'tortillas-maiz', 'Tortillas de maíz (wrap)', 218, 5.7, 41, 2.9, 6.3, '1 tortilla', 25, 'du'),
  a(CE, 'arroz-basmati-crudo', 'Arroz basmati (en crudo)', 350, 8.5, 77, 0.6, 1.3, '1 ración', 80, 'd'),
  a(CE, 'quinoa-cruda', 'Quinoa (en crudo)', 368, 14, 57, 6, 7, '1 ración', 60, 'd'),
  a(CE, 'pasta-cocida', 'Pasta cocida', 158, 5.8, 30.9, 0.9, 1.8, '1 plato', 200),
  a(CE, 'pasta-cruda', 'Pasta (en crudo)', 360, 12.5, 72, 1.5, 3, '1 ración', 80),
  a(CE, 'pasta-sin-gluten', 'Pasta de arroz/maíz sin gluten cocida', 140, 2.6, 31, 0.5, 1, '1 plato', 200, 'd'),
  a(CE, 'cuscus', 'Cuscús cocido', 112, 3.8, 21.8, 0.2, 1.4, '1 ración', 150),
  a(CE, 'fideos-arroz', 'Fideos de arroz cocidos', 108, 1.8, 24, 0.2, 1, '1 plato', 180, 'd'),
  a(CE, 'tortilla-trigo', 'Tortilla de trigo (wrap)', 310, 8.5, 52, 7, 2.5, '1 tortilla', 40, 'u'),
  a(CE, 'corn-flakes', 'Copos de maíz (corn flakes)', 378, 7, 84, 0.9, 3, '1 bol', 30, 'd'),
  a(CE, 'granola', 'Granola / muesli crujiente', 450, 9, 62, 17, 7, '1 ración', 40),
  a(CE, 'crema-arroz', 'Crema de arroz (harina)', 360, 7, 80, 1, 1, '1 ración', 50, 'd'),
  a(CE, 'maiz-dulce', 'Maíz dulce (lata)', 82, 2.7, 15, 1.2, 2.4, '1/2 lata', 70),

  // ── Legumbres ──────────────────────────────────────────────────────
  a(LE, 'lentejas', 'Lentejas cocidas', 116, 9, 12.2, 0.4, 7.9, '1 plato', 200, 'h'),
  a(LE, 'garbanzos', 'Garbanzos cocidos', 164, 8.9, 19.8, 2.6, 7.6, '1 plato', 200, 'h'),
  a(LE, 'alubias', 'Alubias blancas cocidas', 139, 9.7, 18.8, 0.4, 6.3, '1 plato', 200, 'h'),
  a(LE, 'guisantes', 'Guisantes', 81, 5.4, 8.8, 0.4, 5.7, '1 ración', 100, 'h'),
  a(LE, 'hummus', 'Hummus', 166, 7.9, 8.3, 9.6, 6, '2 cucharadas', 40, 'h'),

  // ── Frutas ─────────────────────────────────────────────────────────
  a(F, 'platano', 'Plátano', 89, 1.1, 20.2, 0.3, 2.6, '1 plátano', 120, 'du'),
  a(F, 'kiwi', 'Kiwi', 61, 1.1, 11.7, 0.5, 3, '1 kiwi', 75, 'du'),
  a(F, 'fresas', 'Fresas', 32, 0.7, 5.7, 0.3, 2, '1 bol', 150, 'd'),
  a(F, 'arandanos', 'Arándanos', 57, 0.7, 12.1, 0.3, 2.4, '1 puñado', 80, 'd'),
  a(F, 'frambuesas', 'Frambuesas', 52, 1.2, 5.4, 0.7, 6.5, '1 puñado', 80, 'd'),
  a(F, 'pina', 'Piña', 50, 0.5, 11.7, 0.1, 1.4, '2 rodajas', 150, 'd'),
  a(F, 'naranja', 'Naranja', 47, 0.9, 9.4, 0.1, 2.4, '1 naranja', 180, 'du'),
  a(F, 'mandarina', 'Mandarina', 53, 0.8, 11.5, 0.3, 1.8, '1 mandarina', 70, 'du'),
  a(F, 'uvas', 'Uvas', 69, 0.7, 17, 0.2, 0.9, '1 racimo', 120, 'd'),
  a(F, 'melon', 'Melón', 34, 0.8, 7.4, 0.2, 0.9, '1 tajada', 200, 'd'),
  a(F, 'manzana', 'Manzana', 52, 0.3, 11.4, 0.2, 2.4, '1 manzana', 180, 'hu'),
  a(F, 'pera', 'Pera', 57, 0.4, 12, 0.1, 3.1, '1 pera', 170, 'hu'),
  a(F, 'sandia', 'Sandía', 30, 0.6, 7.2, 0.2, 0.4, '1 tajada', 250, 'h'),
  a(F, 'melocoton', 'Melocotón', 39, 0.9, 8, 0.3, 1.5, '1 melocotón', 150, 'hu'),
  a(F, 'mango', 'Mango', 60, 0.8, 13.4, 0.4, 1.6, '1/2 mango', 150, 'h'),
  a(F, 'datiles', 'Dátiles', 282, 2.5, 67, 0.4, 8, '1 dátil', 8, 'u'),
  a(F, 'zumo-naranja', 'Zumo de naranja natural', 45, 0.7, 10, 0.2, 0.2, '1 vaso', 200),

  // ── Verduras ───────────────────────────────────────────────────────
  a(VE, 'calabacin', 'Calabacín', 17, 1.2, 2.1, 0.3, 1, '1/2 calabacín', 150, 'd'),
  a(VE, 'zanahoria', 'Zanahoria', 41, 0.9, 6.8, 0.2, 2.8, '1 zanahoria', 80, 'd'),
  a(VE, 'espinacas', 'Espinacas', 23, 2.9, 1.4, 0.4, 2.2, '1 bol', 100, 'd'),
  a(VE, 'pepino', 'Pepino', 15, 0.7, 3.1, 0.1, 0.5, '1/2 pepino', 100, 'd'),
  a(VE, 'tomate', 'Tomate', 18, 0.9, 2.7, 0.2, 1.2, '1 tomate', 150, 'd'),
  a(VE, 'pimiento-rojo', 'Pimiento rojo', 31, 1, 3.9, 0.3, 2.1, '1/2 pimiento', 80, 'd'),
  a(VE, 'berenjena', 'Berenjena', 25, 1, 2.9, 0.2, 3, '1/2 berenjena', 150, 'd'),
  a(VE, 'judias-verdes', 'Judías verdes', 31, 1.8, 4.3, 0.2, 2.7, '1 plato', 150, 'd'),
  a(VE, 'lechuga', 'Lechuga', 15, 1.4, 1.5, 0.2, 1.3, '1 bol', 80, 'd'),
  a(VE, 'rucula', 'Rúcula / canónigos', 25, 2.6, 2, 0.7, 1.6, '1 bol', 50, 'd'),
  a(VE, 'calabaza', 'Calabaza', 26, 1, 6, 0.1, 0.5, '1 ración', 150, 'd'),
  a(VE, 'acelgas', 'Acelgas', 19, 1.8, 2.1, 0.2, 1.6, '1 plato', 150, 'd'),
  a(VE, 'brocoli', 'Brócoli', 34, 2.8, 4, 0.4, 2.6, '1 plato', 150, 'h'),
  a(VE, 'coliflor', 'Coliflor', 25, 1.9, 3, 0.3, 2, '1 plato', 150, 'h'),
  a(VE, 'col', 'Col / repollo', 25, 1.3, 3.3, 0.1, 2.5, '1 plato', 150, 'h'),
  a(VE, 'cebolla', 'Cebolla', 40, 1.1, 7.6, 0.1, 1.7, '1/2 cebolla', 75, 'h'),
  a(VE, 'ajo', 'Ajo', 149, 6.4, 31, 0.5, 2.1, '1 diente', 4, 'h'),
  a(VE, 'puerro', 'Puerro', 61, 1.5, 12, 0.3, 1.8, '1 puerro', 80, 'h'),
  a(VE, 'champinones', 'Champiñones', 22, 3.1, 2.3, 0.3, 1, '1 ración', 100, 'h'),
  a(VE, 'esparragos', 'Espárragos trigueros', 20, 2.2, 1.9, 0.1, 2.1, '6 espárragos', 100, 'h'),
  a(VE, 'alcachofa', 'Alcachofa', 47, 3.3, 5.1, 0.2, 5.4, '2 alcachofas', 120, 'h'),
  a(VE, 'remolacha', 'Remolacha cocida', 44, 1.7, 8, 0.2, 2, '1 remolacha', 80),
  a(VE, 'tomate-triturado', 'Tomate triturado', 32, 1.5, 5, 0.3, 1.5, '1/2 vaso', 100, 'd'),
  a(VE, 'gazpacho', 'Gazpacho', 45, 0.8, 3.5, 2.8, 0.8, '1 vaso', 250),
  a(VE, 'aceitunas', 'Aceitunas', 145, 1, 0.5, 15, 3.3, '10 aceitunas', 40),

  // ── Grasas y frutos secos ──────────────────────────────────────────
  a(G, 'aguacate', 'Aguacate', 160, 2, 1.8, 14.7, 6.7, '1/2 aguacate', 80),
  a(G, 'aceite-oliva', 'Aceite de oliva virgen extra', 884, 0, 0, 100, 0, '1 cucharada', 10, 'd'),
  a(G, 'nueces', 'Nueces', 654, 15.2, 7, 65.2, 6.7, '1 puñado', 30, 'd'),
  a(G, 'almendras', 'Almendras', 579, 21.2, 9.1, 49.9, 12.5, '1 puñado', 30),
  a(G, 'cacahuetes', 'Cacahuetes tostados', 567, 25.8, 7.6, 49.2, 8.5, '1 puñado', 30, 'd'),
  a(G, 'anacardos', 'Anacardos', 553, 18.2, 26.9, 43.8, 3.3, '1 puñado', 30, 'h'),
  a(G, 'pistachos', 'Pistachos', 560, 20.2, 17, 45, 10.6, '1 puñado', 30, 'h'),
  a(G, 'mantequilla-cacahuete', 'Mantequilla de cacahuete 100 %', 588, 25, 14, 50, 6, '1 cucharada', 15, 'd'),
  a(G, 'chia', 'Semillas de chía', 486, 16.5, 7.7, 30.7, 34.4, '1 cucharada', 12, 'd'),
  a(G, 'pipas-calabaza', 'Pipas de calabaza', 559, 30, 4.7, 49, 6, '1 puñado', 20, 'd'),
  a(G, 'mantequilla', 'Mantequilla', 717, 0.9, 0.1, 81, 0, '1 nuez', 10),
  a(G, 'mayonesa', 'Mayonesa', 680, 1, 1, 75, 0, '1 cucharada', 15),
  a(G, 'chocolate-85', 'Chocolate negro 85 %', 584, 12.5, 19, 46, 13, '2 onzas', 20, 'd'),

  // ── Bebidas ────────────────────────────────────────────────────────
  a(B, 'infusion-jengibre', 'Infusión de jengibre', 1, 0, 0.2, 0, 0, '1 taza', 250, 'd'),
  a(B, 'infusion-menta', 'Infusión de menta', 1, 0, 0.2, 0, 0, '1 taza', 250, 'd'),
  a(B, 'infusion-hinojo', 'Infusión de hinojo', 1, 0, 0.2, 0, 0, '1 taza', 250, 'd'),
  a(B, 'cafe', 'Café solo', 2, 0.1, 0, 0, 0, '1 taza', 100),
  a(B, 'caldo', 'Caldo de pollo o verduras', 7, 0.8, 0.5, 0.2, 0, '1 taza', 250, 'd'),
  a(B, 'bebida-soja', 'Bebida de soja sin azúcar', 33, 3.3, 0.5, 1.8, 0.5, '1 vaso', 250),
  a(B, 'bebida-avena', 'Bebida de avena', 46, 1, 6.7, 1.5, 0.8, '1 vaso', 250),
  a(B, 'bebida-almendra', 'Bebida de almendra sin azúcar', 13, 0.5, 0.1, 1.1, 0.3, '1 vaso', 250, 'd'),
  a(B, 'refresco-cola', 'Refresco de cola', 42, 0, 10.6, 0, 0, '1 lata', 330, 'hu'),
  a(B, 'refresco-zero', 'Refresco zero (con gas)', 0.3, 0, 0, 0, 0, '1 lata', 330, 'hu'),
  a(B, 'agua-con-gas', 'Agua con gas', 0, 0, 0, 0, 0, '1 botellín', 330, 'h'),
  a(B, 'cerveza', 'Cerveza', 43, 0.5, 3.6, 0, 0, '1 tercio', 330, 'h'),
  a(B, 'vino-tinto', 'Vino tinto', 85, 0.1, 2.6, 0, 0, '1 copa', 150),

  // ── Otros ──────────────────────────────────────────────────────────
  a(O, 'barrita-proteina', 'Barrita de proteínas (con polialcoholes)', 370, 33, 30, 13, 8, '1 barrita', 60, 'hu'),
  a(O, 'chicle', 'Chicle sin azúcar (sorbitol)', 160, 0, 65, 0, 0, '1 chicle', 2, 'hu'),
  a(O, 'miel', 'Miel', 304, 0.3, 82, 0, 0, '1 cucharadita', 10, 'h'),
  a(O, 'mermelada', 'Mermelada', 250, 0.4, 60, 0.1, 1, '1 cucharada', 15),
  a(O, 'salsa-soja', 'Salsa de soja', 53, 8, 5, 0.6, 0.8, '1 cucharada', 15),
  a(O, 'tortilla-patatas', 'Tortilla de patatas', 170, 6, 11, 11.5, 1.2, '1 pincho', 150),
  // Platos hechos y de bar (valores orientativos: cambian mucho según quién los haga)
  a(O, 'empanada-atun', 'Empanada de atún (aprox.)', 270, 9, 28, 13, 1.5, '1 porción', 150, 'h'),
  // La de casa: 2 láminas de hojaldre, 2 botes de fritada de pisto, 3 latas de atún al natural, 3 huevos cocidos y aceitunas rellenas; cortada en 8
  a(O, 'empanada-atun-casera', 'Tu empanada de atún con pisto (hojaldre)', 199, 6.8, 15.5, 11.9, 1.3, '1 porción (de 8)', 190, 'h'),
  a(O, 'pisto', 'Fritada de pisto (bote)', 80, 1.3, 7.5, 4.8, 1.6, '1 bote', 400),
  a(O, 'aceitunas-anchoa', 'Aceitunas rellenas de anchoa', 150, 1.3, 0.5, 15.5, 2.5, '10 aceitunas', 40),
  a(O, 'empanada-carne', 'Empanada de carne (aprox.)', 285, 10, 27, 15, 1.5, '1 porción', 150, 'h'),
  a(O, 'bocadillo-jamon', 'Bocadillo de jamón serrano (aprox.)', 250, 13, 32, 7, 2, '1 bocadillo', 200, 'h'),
  a(O, 'bocadillo-lomo', 'Bocadillo de lomo (aprox.)', 245, 14, 29, 8, 2, '1 bocadillo', 220, 'h'),
  a(O, 'bocadillo-tortilla', 'Bocadillo de tortilla (aprox.)', 215, 7.5, 27, 8.5, 2, '1 bocadillo', 250, 'h'),
  a(O, 'hamburguesa-completa', 'Hamburguesa con pan (aprox.)', 250, 13, 22, 12, 1.5, '1 hamburguesa', 220, 'h'),
  a(O, 'pollo-empanado', 'Pechuga de pollo empanada (aprox.)', 220, 18, 12, 11, 0.8, '1 filete', 150, 'h'),
  a(O, 'croquetas', 'Croquetas (aprox.)', 220, 7, 20, 12, 1, '4 croquetas', 120, 'h'),
  a(O, 'paella', 'Paella / arroz con cosas (aprox.)', 150, 8, 20, 4, 1, '1 plato', 350),
  a(O, 'lasana', 'Lasaña de carne (aprox.)', 150, 8, 12, 8, 1, '1 ración', 300, 'h'),
  a(O, 'menu-plato-combinado', 'Plato combinado: filete, huevo y patatas (aprox.)', 165, 9, 12, 9, 1.2, '1 plato', 400),
  // Comer fuera: una ración = la comida entera (los usa el botón «Como fuera»)
  a(O, 'fuera-plancha', 'Fuera: carne o pescado a la plancha con ensalada o patata (aprox.)', 133, 10, 8.9, 6.2, 1, '1 comida', 450, 'u'),
  a(O, 'fuera-menu', 'Fuera: menú del día completo, dos platos, pan y postre (aprox.)', 157, 6.4, 15.7, 7.1, 1.1, '1 menú', 700, 'u'),
  a(O, 'fuera-combinado', 'Fuera: plato combinado, filete, huevo y patatas (aprox.)', 165, 9, 12, 9, 1.2, '1 plato', 400, 'u'),
  a(O, 'fuera-bocadillo', 'Fuera: bocadillo de lomo o pechuga (aprox.)', 245, 14, 29, 8, 2, '1 bocadillo', 220, 'hu'),
  a(O, 'fuera-rapida', 'Fuera: hamburguesa, patatas y refresco (aprox.)', 175, 5.8, 20, 7.5, 1, '1 menú', 600, 'hu'),
  a(L, 'batido-proteico', 'Batido proteico de nevera (botella)', 52, 7.6, 3.5, 0.9, 0, '1 botella', 330, 'u'),
  // Para tus platos caseros
  a(O, 'masa-empanada', 'Masa de empanada refrigerada', 330, 7, 45, 13, 2, '1 lámina', 250, 'h'),
  a(O, 'masa-hojaldre', 'Masa de hojaldre', 400, 6, 37, 25, 1.5, '1 lámina', 230, 'h'),
  a(O, 'harina-trigo', 'Harina de trigo', 345, 10, 72, 1.2, 3.5, '1 taza', 120, 'h'),
  a(O, 'azucar', 'Azúcar', 400, 0, 100, 0, 0, '1 cucharada', 12),
  a(L, 'queso-rallado', 'Queso rallado / mozzarella', 300, 24, 2, 22, 0, '1 puñado', 30, 'h'),
  a(O, 'tomate-frito', 'Tomate frito', 80, 1.5, 9, 4, 1.5, '1 cucharada', 20),
  a(O, 'pizza', 'Pizza (ultraprocesada)', 266, 11, 33, 10, 2.3, '1/2 pizza', 200, 'h'),
  a(O, 'patatas-bolsa', 'Patatas fritas de bolsa', 536, 6.5, 50, 34, 4.4, '1 bolsa pequeña', 40, 'h'),
  a(O, 'galletas-maria', 'Galletas tipo María', 440, 7, 74, 12, 2.5, '4 galletas', 24),
  a(O, 'croissant', 'Croissant / bollería', 406, 8, 45, 21, 2.5, '1 croissant', 60, 'h'),
  a(O, 'helado', 'Helado', 207, 3.5, 24, 11, 0.7, '2 bolas', 100, 'h'),
]

export const ALIMENTOS_POR_ID: Map<string, Alimento> = new Map(ALIMENTOS.map((x) => [x.id, x]))
