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
]

/** Las elaboraciones que tocan a un plato, por sus ingredientes */
export const elaboracionesDe = (ids: string[]) => ELABORACIONES.filter((e) => e.para.some((p) => ids.includes(p)))
