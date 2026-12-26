/**
 * El tutorial: qué enseña cada pantalla la primera vez que se abre.
 * No debe desvelar sorpresas; tests/tour.test.mjs lo vigila.
 */
export type CardId = 'intro' | 'stats' | 'links' | 'arcana' | 'create' | 'profile';
export type Card = { title: string; points: { head: string; text: string }[] };
/** Una tarjeta a pantalla completa, o un foco sobre una parte de la pantalla. */
export type Step = { card: CardId } | { spot: string; title: string; text: string };
export type TourId = 'stats' | 'registrar' | 'links' | 'link' | 'menor' | 'carta' | 'estrellas' | 'historia' | 'arcanos' | 'historial' | 'perfil' | 'ajustes';

export const CARDS: Record<CardId, Card> = {
  intro: {
    title: 'Tu vida, en estadísticas',
    points: [
      { head: 'Haz algo', text: 'Leer, entrenar, ayudar a alguien… Lo importante pasa fuera de la app.' },
      { head: 'Regístralo', text: 'Tócalo en Carmin y ganarás puntos en las estadísticas que trabaja.' },
      { head: 'Crece', text: 'Tus estadísticas suben de rango, y tus relaciones también tienen su sitio.' },
    ],
  },
  stats: {
    title: 'Estadísticas y rangos',
    points: [
      { head: 'Suben con puntos', text: 'Cada actividad da puntos a una o varias estadísticas. Al llenar la barra, la estadística sube de rango y estrena nombre.' },
      { head: 'Brillan si las cuidas', text: 'El número de una estadística que trabajas brilla. Si la dejas semanas, se apaga, pero nunca pierde lo ganado.' },
      { head: 'Buscan el equilibrio', text: 'Si una va muy por delante, su siguiente rango cuesta más. Las descuidadas cuestan menos.' },
      { head: 'Estadística de la semana', text: 'Cada lunes se elige la que menos has trabajado. La primera vez que la subas, te da un punto extra.' },
    ],
  },
  links: {
    title: 'Social Links',
    points: [
      { head: 'Tu gente', text: 'Un Social Link es alguien que te importa: un amigo, tu familia, un grupo. A cada uno le das un arcano.' },
      { head: 'Momentos ★', text: 'Una charla, un plan, algo especial. Hacen que el vínculo brille. Cuenta uno al día por persona.' },
      { head: 'Avances', text: 'El rango solo sube cuando cuentas algo que hizo avanzar la relación. Tú decides cuándo, y queda guardado en su historia.' },
      { head: 'También te hacen crecer', text: 'Puedes unir a cada persona una estadística: subirá un poco cada vez que se vean.' },
    ],
  },
  arcana: {
    title: 'Los arcanos',
    points: [
      { head: 'Mayores', text: 'Los 22 grandes, para tus vínculos más importantes. Tienen rangos, momentos y avances.' },
      { head: 'Menores', text: 'Cuatro palos, del as al rey, para la gente que también está ahí. Suben de nivel cuando tú lo dices, sin más.' },
      { head: 'Una carta, una persona', text: 'Nadie comparte carta. Si algo cambia entre ustedes, puedes darle otra sin perder lo vivido.' },
      { head: 'Derecha o invertida', text: 'Cada carta tiene dos caras. Invertida no es peor: es otra forma de vivir lo mismo.' },
      { head: 'Inventa los tuyos', text: 'En «Arcanos» puedes crear arcanos mayores, palos enteros y ponerles tus propias fotos.' },
    ],
  },
  create: {
    title: 'Hazla tuya',
    points: [
      { head: 'Estadísticas', text: 'En Ajustes creas las tuyas, con su color y los nombres de sus rangos. También puedes cambiar las que ya hay.' },
      { head: 'Actividades', text: 'En Ajustes añades lo que haces a menudo y decides cuántos puntos da a cada estadística.' },
      { head: 'Actividades de una vez', text: 'En Registrar, para algo puntual. Al completarla da sus puntos y desaparece de la lista.' },
      { head: 'Eventos personalizados', text: 'Dentro de un Social Link, para un momento distinto. Eliges sus estrellas y qué estadísticas sube, solo por esa vez.' },
      { head: 'Sin miedo a equivocarte', text: 'Nada se guarda hasta que lo confirmas. Si sales con algo a medias, te pregunta antes.' },
    ],
  },
  profile: {
    title: 'Tu perfil',
    points: [
      { head: 'Tus cuatro arcanos', text: 'Personalidad, nacimiento, signo y favorito. Elige cuál te representa.' },
      { head: 'El test', text: 'Son 24 preguntas para saber a qué arcano te pareces. Se puede dejar a medias y repetir.' },
      { head: 'Cartas y gráficas', text: 'Tus rachas, tu mejor estadística, los días que más registras… Se llenan solas mientras usas la app.' },
    ],
  },
};

export const TOURS: Record<TourId, Step[]> = {
  stats: [
    { card: 'intro' },
    { card: 'stats' },
    { spot: 'star', title: 'Tu estrella', text: 'Cada punta es una estadística. Cuanto más sube, más se llena por ese lado.' },
    { spot: 'stat', title: 'Cada estadística, de cerca', text: 'El número es su rango y debajo va el nombre que tiene ahora. La barra dice cuánto falta para el siguiente.' },
    { spot: 'tabs', title: 'Muévete por aquí', text: 'El botón del centro es para registrar. Cada pantalla te contará lo suyo la primera vez que entres.' },
  ],
  registrar: [
    { spot: 'activity', title: 'Toca lo que hiciste', text: 'Así de simple: ganas los puntos que ves. Si te equivocas, puedes deshacerlo al momento.' },
    { spot: 'weekly', title: 'Estadística de la semana', text: 'La que menos has trabajado. Súbela una vez esta semana y te da un punto extra.' },
    { spot: 'once', title: 'Solo una vez', text: 'Para algo que no vas a repetir: un examen, un trámite, un reto. La creas, la completas y se va.' },
    { card: 'create' },
  ],
  links: [
    { card: 'links' },
    { card: 'arcana' },
    { spot: 'deck', title: 'Mayores y menores', text: 'Van por separado. Cambia aquí de unos a otros.' },
    { spot: 'link-new', title: 'Añade a alguien', text: 'Crea un Social Link con su nombre, su foto y su carta. En «Arcanos» ves la baraja e inventas los tuyos.' },
    { spot: 'link-row', title: 'Entra en su historia', text: 'Toca a una persona para registrar un momento o contar un avance.' },
  ],
  link: [
    { spot: 'link-rank', title: 'Rango y brillo', text: 'El rango cuenta hasta dónde ha llegado la relación, y la barra se llena con él. El brillo de la carta va aparte: se apaga si pasa el tiempo sin verse.' },
    { spot: 'link-advance', title: 'La relación avanzó', text: 'Cuando lo sientas, cuenta qué pasó y sube de rango. Es lo único que lo sube, y queda guardado en su historia.' },
    { spot: 'link-moment', title: 'Un momento juntos', text: 'Toca el que más se parezca. Da brillo y estrellas y, si tiene estadística, también puntos.' },
    { spot: 'link-event', title: 'Evento personalizado', text: '¿No encaja ninguno? Invéntalo: nombre, estrellas y puntos, solo por esta vez.' },
  ],
  menor: [
    { spot: 'minor-level', title: 'Niveles, no rangos', text: 'Un arcano menor va más ligero: no se apaga ni lleva la cuenta de los momentos.' },
    { spot: 'minor-raise', title: 'Súbelo cuando quieras', text: 'Si sienten que están más cerca, sube su nivel. Contar qué pasó y repartir puntos es opcional.' },
  ],
  carta: [
    { spot: 'link-card', title: 'Su carta', text: 'Inviértela si el vínculo se vive de otra manera: hacia dentro, a destiempo, con sus dudas. Cuentas qué pasó y cambia su significado, no lo que han avanzado. Aquí también puedes darle otro arcano.' },
  ],
  estrellas: [
    { spot: 'link-stars', title: 'Las estrellas', text: 'Se juntan con cada momento. De vez en cuando te preguntaré si la relación avanzó, y puedes decir que todavía no. Con cada rango empiezan de nuevo.' },
  ],
  historia: [
    { spot: 'link-story', title: 'Lo que han vivido', text: 'Aquí queda cada avance y cada cambio de carta. Con «Editar recuerdo» puedes reescribir lo que contaste.' },
    { spot: 'link-edit', title: 'Sus datos', text: 'Cambia su nombre, su foto y lo demás cuando haga falta. Nada se guarda hasta que lo confirmas.' },
  ],
  arcanos: [
    { spot: 'deck-card', title: 'Cada carta, a tu manera', text: 'Toca una para ver qué significa y ponerle una foto tuya. A las mayores también puedes cambiarles el nombre y el texto.' },
    { spot: 'deck-new', title: 'Inventa las tuyas', text: 'En Mayores, un arcano con su nombre y su significado. En Menores, un palo entero, con su símbolo y su color.' },
  ],
  historial: [
    { spot: 'history', title: 'Todo lo que has hecho', text: 'Aquí queda cada registro, con sus puntos y lo que contaste. Si borras uno, sus puntos se van con él.' },
  ],
  perfil: [
    { card: 'profile' },
    { spot: 'my-arcana', title: 'Descúbrelos', text: 'Toca una carta para ver qué significa y de dónde sale, o para que te represente. En Personalidad está el test.' },
    { spot: 'gear', title: 'Ajustes', text: 'El tema, tus estadísticas, tus actividades y la copia de seguridad están aquí.' },
  ],
  ajustes: [
    { spot: 'theme', title: 'Cambia de aspecto', text: 'Cinco temas, cada uno con sus formas y sus animaciones. Pruébalos sin miedo: no afectan a tus datos.' },
    { spot: 'set-stats', title: 'Tus estadísticas', text: 'Cámbiales el nombre, el color o los rangos, y crea las que te falten.' },
    { spot: 'set-activities', title: 'Tus actividades', text: 'Con «Nueva actividad» añades la tuya: su nombre y los puntos que da. Con «Editar» la cambias o la borras.' },
    { spot: 'backup', title: 'Guarda una copia', text: 'Tus datos solo viven en este dispositivo. Guarda una copia de vez en cuando.' },
    { spot: 'start-over', title: 'Empezar de nuevo', text: 'Vacía solo tu progreso o déjalo todo como recién instalado. Puedes deshacerlo hasta que cierres la app.' },
  ],
};
export const ALL_TOURS = Object.keys(TOURS) as TourId[];
