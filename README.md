# Proteína & Barriga Plana

App web personal (PWA) de control alimenticio: prioriza la proteína, mantiene un déficit moderado y te ayuda a detectar qué te hincha. Todo se guarda en tu navegador (IndexedDB); no hay servidor ni cuentas.

## Arrancarla

```bash
npm install
npm run dev      # desarrollo: http://localhost:5173 (y en tu red local)
npm test         # tests de la lógica de cálculo (Vitest)
npm run build    # versión final en dist/
npm run preview  # sirve dist/ para probar la versión final
```

## Instalarla en el móvil

Para instalarse y funcionar sin conexión, una PWA tiene que servirse por **HTTPS**. Lo más simple:

1. `npm run build`.
2. Sube la carpeta `dist/` a cualquier hosting estático gratuito (Netlify Drop arrastrando la carpeta, Vercel, GitHub Pages, Cloudflare Pages…). Usa rutas relativas, así que también funciona en una subcarpeta.
3. Abre la dirección en el móvil:
   - **Android (Chrome):** menú ⋮ → «Instalar aplicación» / «Añadir a pantalla de inicio».
   - **iPhone (Safari):** botón Compartir → «Añadir a pantalla de inicio».

Una vez instalada se abre a pantalla completa y funciona offline.

> Para una prueba rápida sin publicar nada: con `npm run dev`, abre en el móvil (misma wifi) la dirección «Network» que muestra la terminal. Se puede usar, pero al ser HTTP no se instala ni funciona sin conexión.

**Tus datos viven en el navegador del dispositivo** (y son distintos por dirección web). Haz una copia de vez en cuando en Ajustes → «Exportar JSON»; con «Importar JSON» la recuperas en otro móvil.

## Añadir alimentos

- **Desde la app:** Añadir → «+ Crear alimento» (nombre, macros por 100 g y ración típica).
- **En la semilla:** edita `src/data/alimentos.ts` y añade una línea:

  ```ts
  a(C, 'pollo-asado', 'Pollo asado', 190, 27, 0, 9, 0, '1 ración', 150, 'd'),
  //  categoría, id único, nombre, kcal, proteína, hidratos, grasas, fibra (por 100 g), ración, gramos, marcas
  ```

  Marcas: `d` = amigable con la digestión, `h` = puede hinchar, `u` = la ración es una unidad (huevo, lata, yogur). «Alta proteína» se calcula sola (≥15 g/100 g o ≥20 g por ración).

## Añadir platos recomendados

Edita `src/data/platos.ts`. Un plato es una lista de `[idAlimento, gramos]`; los macros salen solos:

```ts
p('cena', 'n-rape-patata', 'Rape con patata', ['merluza', 220], ['patata', 150], ['aceite-oliva', 5]),
```

Mínimos de proteína por plato: desayuno 25 g, comida y cena 35 g, snack 15 g. `npm test` avisa si un plato no llega o usa un alimento que no existe.

## Cómo funciona

- **Objetivos** (`src/lib/calculo.ts`): Mifflin-St Jeor × actividad − 15 %; proteína 2 g/kg (1,6–2,2); grasa 0,8 g/kg; hidratos con el resto; fibra 28 g; agua 35 ml/kg; +150 kcal de hidratos los días de entreno. Todo editable a mano en Ajustes.
- **Recomendaciones** (`src/lib/recomendaciones.ts`): dependen de la fecha (mismo día, mismas sugerencias), no repiten plato principal en 3 días seguidos, escalan las raciones a tus objetivos, refuerzan la proteína de la cena si a media tarde vas corto y, si has marcado hinchazón ≥4 en los últimos 3 días, apartan los platos con alimentos que pueden hinchar.
- **Hinchazón contra alimentos** (`src/lib/hinchazon.ts`): cruza tu puntuación diaria con lo comido ese día y el anterior. Es orientativo.

Valores nutricionales aproximados (BEDCA / USDA). Esta app es orientativa y no sustituye a un médico o nutricionista.

## Plan de diciembre

Del 7 de diciembre de 2026 al 2 de enero de 2027 la app sigue tu plan «fuerte, sano y sin hinchazón» (`src/data/plan.ts`):

- De lunes a sábado, la primera opción de cada comida es el plato del plan con sus cantidades tal cual (pensadas para unos 80 kg; carne, pescado, arroz, avena y quinoa en crudo). «Otra opción» ofrece alternativas compatibles: sin pan ni alimentos que puedan hinchar.
- Primera comida → Desayuno; merienda → Snacks.
- Semana 2: pollo por pavo, merluza por bacalao, salmón por trucha. Semana 3: ternera por solomillo de cerdo, gambas por sepia. Semanas 1 y 4: menú base.
- Domingos, 24, 25 y 31 de diciembre y 1 de enero: día libre (recomendaciones normales).
- Aviso diario con el horario de ayuno (14 h los lunes, 12 h el resto).

Se desactiva en Ajustes → «Seguir el plan de diciembre». Para cambiar un plato, edita `MENU_PLAN`; `npm test` comprueba que cada día sume 145–195 g de proteína.

## Mis gustos

En Ajustes → «Mis gustos»:

- **Cocinar poco** (activado): solo se recomiendan platos de 15 min o menos. Los minutos de cada plato están en `MINUTOS`, en `src/data/platos.ts`.
- **No me gusta**: los alimentos de esa lista no salen en ninguna recomendación (por defecto, la coliflor). Se añaden desde «Añadir»: abre el alimento y marca «No me gusta».

## Versión para Google Apps Script (copiar y pegar)

`npm run build:gas` genera en `apps-script/` los dos archivos que se pegan en un proyecto de Apps Script:

- `Code.gs` → en el archivo `Código.gs`.
- `Index.html` → en un archivo HTML nuevo llamado `Index` (toda la app en un solo archivo).

Después: Implementar → Nueva implementación → Aplicación web (ejecutar como «Yo», acceso «Solo yo»). En esta versión los datos se copian solos a un archivo `proteina-barriga-plana-datos.json` de tu Drive, así que son los mismos en el móvil y en el ordenador. No funciona sin conexión.

## Mejoras de diciembre

- **Compra**: pestaña nueva con la lista de la compra de la semana (sale del plan o de las recomendaciones), por secciones, con casillas y botón para enviarla.
- **Aviso de copia**: si pasan 7 días sin guardar copia, «Hoy» lo recuerda; la copia se guarda con el menú de compartir del móvil.
- **Tu semana**: resumen en «Progreso» con medias, cambio de peso y cintura y qué ajustar.
- **Objetivos del plan**: en los días de menú del plan, los objetivos son los del propio menú (se cambia en Ajustes).
- **Lo mismo que ayer**: copia de un toque la comida del día anterior.
