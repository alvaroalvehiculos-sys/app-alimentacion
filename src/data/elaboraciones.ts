/**
 * Elaboraciones base: cosas que se hacen una vez y sirven para varios días (arroz, batata…).
 * Salen dentro de la receta de cualquier plato que lleve ese ingrediente y en «Cómo se hace», al añadir.
 */
export interface Elaboracion {
  id: string
  nombre: string
  resumen: string
  /** Ingredientes que hacen que salga en la receta de un plato */
  para: string[]
  pasos: string[]
  /** Cómo saber que ha salido bien y qué hacer si no */
  claves: string[]
  guardar: string
  /** Lo que se apunta al comerse una ración */
  racion: { alimento: string; gramos: number; texto: string }
}

export const ELABORACIONES: Elaboracion[] = [
  {
    id: 'arroz-suelto',
    nombre: 'Arroz basmati suelto, que no se pega',
    resumen: 'Lavarlo, sofreírlo un minuto y cocerlo tapado sin remover. 20 minutos y sale para 4 raciones.',
    para: ['arroz-basmati-crudo', 'arroz-crudo', 'arroz-basmati', 'arroz-blanco'],
    pasos: [
      'Mide con un vaso: 1 vaso de arroz basmati (unos 200 g, salen 3–4 raciones) y aparta 1 vaso y medio de agua. La proporción es siempre esa: 1 de arroz por 1,5 de agua.',
      'Lava el arroz: échalo en un colador y pásalo bajo el grifo de agua fría, removiéndolo con la mano, 30–40 segundos, hasta que el agua que cae deje de salir blanca. Escúrrelo bien. Esto quita el almidón de fuera, que es lo que hace que se pegue y quede pastoso.',
      'Cazo con tapa a fuego medio con una cucharadita de aceite. Echa el arroz escurrido y sofríelo 1 minuto removiendo, hasta que los granos brillen. Tu costumbre de sofreírlo es buena: el aceite envuelve cada grano y ayuda a que quede suelto.',
      'Echa el vaso y medio de agua y media cucharadita de sal. Sube a fuego fuerte hasta que hierva a borbotones.',
      'En cuanto hierva: baja al fuego más bajo que tengas, pon la tapa y cuenta 10 minutos. No levantes la tapa y no remuevas: removerlo es lo que más lo pega.',
      'A los 10 minutos destapa un segundo: ya no se ve agua y hay agujeritos en la superficie (los que tú decías). Si aún hay agua, 2 minutos más tapado.',
      'Apaga el fuego y déjalo tapado 5–10 minutos más. En este reposo termina de hacerse con su vapor y se despega solo del fondo.',
      'Suéltalo con un tenedor, nunca con cuchara, levantando de abajo arriba.',
    ],
    claves: [
      'Si se te pega al fondo: el fuego estaba demasiado alto en los 10 minutos o faltó el reposo final.',
      'Si queda duro: añade 3 cucharadas de agua, tapa y 3 minutos más a fuego bajo.',
      'Si queda pastoso: faltó lavarlo o sobró agua; la próxima vez, un poco menos de agua.',
      'Con arroz blanco normal (redondo o largo): mismo método, pero 2 vasos de agua por vaso de arroz y 15 minutos en vez de 10.',
    ],
    guardar:
      'Repártelo en táperes cuando deje de humear y a la nevera antes de una hora (el arroz no debe quedarse horas fuera). Aguanta 3 días en la nevera. También se congela en raciones, hasta 2 meses. Para comerlo: una cucharada de agua por encima y 1 min y medio al microondas tapado; del congelador, 3 min.',
    racion: { alimento: 'arroz-basmati', gramos: 180, texto: 'un plato (180 g ya cocido, unos 65 g en crudo)' },
  },
  {
    id: 'batata-horno',
    nombre: 'Batatas al horno para toda la semana',
    resumen: 'Se asan 5 o 6 de una vez y quedan hechas para toda la semana.',
    para: ['boniato'],
    pasos: [
      'Enciende el horno a 200 °C, calor arriba y abajo.',
      'Lava 5 o 6 batatas medianas bajo el grifo, sin pelar, y pínchalas 5 o 6 veces con un tenedor.',
      'Ponlas en la bandeja sobre papel de horno, separadas, y déjalas 45–60 minutos.',
      'Están cuando el tenedor entra hasta el centro sin hacer fuerza. Las grandes tardan más: sácalas según vayan estando.',
      'Déjalas enfriar en la bandeja antes de guardarlas.',
    ],
    claves: ['Si tienes prisa y solo quieres una: pinchada, al microondas 4 min, vuelta y 3–4 min más.'],
    guardar:
      'En un táper en la nevera aguantan 4–5 días. También se congelan bien: cada una en su bolsa, hasta 3 meses. Para comerla: 1–2 min al microondas; del congelador, pásala a la nevera la noche antes o directa al microondas 3–4 min.',
    racion: { alimento: 'boniato', gramos: 180, texto: 'una batata mediana (180 g ya hecha)' },
  },
  {
    id: 'pollo-bbq-patatas',
    nombre: 'Pollo BBQ con miel, patatas al parmesano y salsa cremosa (5 tápers)',
    resumen: 'Batch cooking: 1 kg de pollo y 1 kg de patatas para 5 tápers. Cada uno: 578 kcal, 55 g de proteína, 50 g de hidratos y 17 g de grasa. Unos 45 minutos.',
    para: ['pollo-bbq-patatas'],
    pasos: [
      'Lo que necesitas. Pollo: 1 kg de pechuga cruda, 2 cucharaditas de pimentón ahumado, 1 y media de comino, 1 y media de sal, 2 de pimienta negra, 2 cucharaditas de aceite de oliva, 30 g de mantequilla ligera, 60 g de miel, 160 g de salsa barbacoa sin azúcar y 2 cucharadas de perejil fresco picado. Patatas: 1 kg de patatas, 1 y media cucharadita de sal, 2 de hierbas italianas (orégano, albahaca, tomillo), 2 de pimentón ahumado, 30 g de parmesano rallado y 2 cucharaditas de aceite (opcional). Salsa: 200 g de queso cottage desnatado, 300 ml de leche semidesnatada, 1 cucharadita de hierbas italianas y 40 g de parmesano rallado.',
      'La receta original lleva también ajo en polvo y cebolla en polvo. Aquí van sin ellos, como el resto de tus recetas. Si algún día los quieres, son 2 cucharaditas de ajo en el pollo, 1 y media de ajo y 1 y media de cebolla en las patatas, y 1 de ajo en la salsa.',
      'Patatas primero, que son lo que más tarda. Pélalas o déjalas con piel bien lavadas y córtalas en dados de unos 2 cm, todos parecidos para que se hagan igual. Sécalas con papel de cocina.',
      'En un bol grande echa las patatas, la sal, las hierbas, el pimentón, el aceite y el parmesano. Mézclalo con las manos hasta que todos los dados queden cubiertos.',
      'Freidora de aire a 200 °C, 20–22 minutos, sacudiendo el cesto a mitad. Si no caben en una capa, hazlas en dos tandas: amontonadas salen blandas. En horno: 200 °C, bandeja con papel, en una sola capa, 25–30 minutos, dándoles la vuelta a mitad. Están cuando están doradas por fuera y el tenedor entra sin fuerza.',
      'Mientras, el pollo: córtalo en dados de unos 3 cm. En un bol, mézclalo con el pimentón, el comino, la sal, la pimienta y las 2 cucharaditas de aceite hasta que quede todo rojizo.',
      'Sartén grande a fuego medio con un trozo de la mantequilla ligera (unos 10 g por tanda). Echa el pollo en una sola capa, sin amontonar: 1 kg suele necesitar 2 o 3 tandas. 5 minutos sin moverlo, dale la vuelta y 5 minutos más, hasta que esté dorado y blanco por dentro.',
      'Cuando estén todas las tandas hechas, vuelve a echar todo el pollo a la sartén y baja el fuego al mínimo (la miel se quema enseguida). Añade la miel y la salsa barbacoa y remueve 1 minuto hasta que quede todo brillante y bien cubierto. Apaga y échale el perejil.',
      'La salsa cremosa: pon en la batidora el cottage, la leche, las hierbas y el parmesano. Bátelo 30–40 segundos hasta que quede liso, sin grumos.',
      'Echa la salsa en un cazo (o en la sartén ya limpia) a fuego muy bajo, solo 1–2 minutos para templarla, removiendo. Que no hierva: no hace falta cocinarla, y si hierve el cottage se corta y queda granulado.',
      'Monta 5 tápers: en cada uno, una quinta parte de las patatas (unos 150 g), una de pollo (unos 150 g) y la salsa por encima o aparte en un botecito, para que las patatas no se ablanden.',
    ],
    claves: [
      'Si el pollo suelta agua y no se dora: había demasiado en la sartén. Hazlo en más tandas.',
      'Si la miel se pone negra o amarga: el fuego estaba alto. Siempre al mínimo para la miel y la barbacoa.',
      'Si la salsa se corta: hirvió. Pásala otra vez por la batidora y se arregla bastante.',
      'Salsa barbacoa sin azúcar: la de la receta es G Hughes, pero vale cualquiera sin azúcar del súper. Con una normal suben bastante los hidratos.',
      'Si quieres más proteína y menos grasa: quita la mantequilla y usa solo el aceite en spray.',
    ],
    guardar:
      'En la nevera aguantan 4 días, así que haz 5 si te los vas a comer de lunes a viernes y congela el último el mismo día. El congelado aguanta 2 meses, aunque la patata queda algo más blanda. Para comerlo: con la salsa aparte, el pollo y las patatas 2–3 minutos al microondas tapado; luego echa la salsa y 30 segundos más. Del congelador: pásalo a la nevera la noche antes.',
    racion: { alimento: 'pollo-bbq-patatas', gramos: 460, texto: 'un táper (1 de las 5 raciones)' },
  },
]

/** Las elaboraciones que tocan a un plato, por sus ingredientes */
export const elaboracionesDe = (ids: string[]) => ELABORACIONES.filter((e) => e.para.some((p) => ids.includes(p)))
