import { DECK, type Arcana } from './tarot.ts';

/**
 * Lo que dice cada arcano cuando su Social Link llega al máximo. {n} es la persona o el grupo:
 * las frases evitan el género y el número, porque no sabemos cuál es. Entre asteriscos, las palabras clave.
 * Dos líneas para el mensaje, el cierre con lo que el arcano te entrega y la despedida que acompaña a la carta.
 */
type Script = [string, string, string, string];
const LINES: Record<string, Script> = {
  rw0: ['Todo camino empieza con un *salto*. Diste el tuyo sin saber qué habría al otro lado.', 'Con {n} no necesitas mapa: perderse también es una forma de llegar.', 'El arcano {a} suelta su hatillo y te da el valor de dar el primer paso...', 'El próximo salto ya no lo das a solas.'],
  rw1: ['Voluntad y talento. Con menos que eso se han hecho *milagros*.', 'Con {n} aprendiste el mejor truco de todos: no tener nada que esconder.', 'El arcano {a} abre la mano, y en ella está la maña de hacer posible lo imposible...', 'La magia era esta: confianza.'],
  rw2: ['Hay cosas que solo se dicen en *silencio*.', 'Los secretos de {n} están ahora en tus manos. Guárdalos como se guarda una llave.', 'El arcano {a} aparta el velo y te susurra el don de oír lo que no se dice...', 'Ya no hacen falta palabras para entenderse.'],
  rw3: ['Lo que se cuida, *crece*. Nunca hubo otro secreto.', 'Regaste con paciencia tu lazo con {n}, y hoy da sombra y da fruto.', 'El arcano {a} abre su jardín y te regala las manos que hacen florecer...', 'Lo que plantaste ya tiene raíces.'],
  rw4: ['Un buen muro protege. Una buena *puerta* invita a entrar.', 'Con {n} levantaste las dos cosas. Aquí siempre habrá un techo para ti.', 'El arcano {a} se levanta del trono y te cede la firmeza de quien sostiene un hogar...', 'Esta casa ya no se cae.'],
  rw5: ['Un *consejo* vale lo que vale quien sabe escucharlo.', 'Te llevas mucho de {n}. Y algo tuyo se queda para siempre en su historia.', 'El arcano {a} te bendice con la voz que otros querrán escuchar...', 'Lo aprendido se queda para siempre.'],
  rw6: ['*Elegir* a alguien un día es fácil. Lo difícil es elegir todos los días.', 'Con {n} lo hiciste, una y otra vez, incluso cuando costaba.', 'El arcano {a} une dos manos y pone en ellas un corazón que sabe elegir...', 'Volverías a elegir lo mismo.'],
  rw7: ['Avanzar no es correr. Es no soltar las *riendas* cuando el camino tiembla.', 'Con {n} a tu lado, ninguna cuesta fue solo tuya.', 'El arcano {a} frena a tu puerta y te tiende las riendas de tu propio camino...', 'Lo que venga, hombro con hombro.'],
  rw8: ['La *fuerza* que cuenta no aprieta: sostiene.', 'La que hay entre tú y {n} ya no necesita demostrar nada.', 'El arcano {a} te mira sin miedo y te contagia la calma que doma a las fieras...', 'Sostener también es de valientes.'],
  rw9: ['Quien busca a solas lleva una *lámpara* pequeña.', 'Con {n} ya son dos luces, y por fin se ve el camino entero.', 'El arcano {a} baja de la montaña y te entrega una lámpara para cualquier noche...', 'Estar a solas ya nunca será lo mismo.'],
  rw10: ['La *rueda* gira. A veces arriba, a veces abajo.', 'Da igual dónde se detenga: tu lazo con {n} es el eje, y el eje no se mueve.', 'El arcano {a} se detiene un instante y te concede la suerte de tu lado en cada vuelta...', 'Gire lo que gire, esto se queda.'],
  rw11: ['La balanza no pide que todo pese igual. Pide que nada se *oculte*.', 'Entre tú y {n} quedó la verdad, y la verdad se sostiene sola.', 'El arcano {a} baja la espada y te confía la mirada que no se deja engañar...', 'Cuentas claras y lazo firme.'],
  rw12: ['A veces hay que mirar el mundo del *revés* para entenderlo.', 'Supiste esperar. Y desde ahí, por fin, viste a {n} de verdad.', 'El arcano {a} pone los pies en el suelo y te enseña la paciencia de quien ve más allá...', 'La espera valió la pena.'],
  rw13: ['Nada *termina* sin dejar sitio a otra cosa.', 'Quien eras antes de conocer a {n} ya se despidió. Quien queda sabe querer mejor.', 'El arcano {a} cierra una puerta y te abre otra: la fuerza de volver a empezar...', 'Un final, y todo por delante.'],
  rw14: ['Dos aguas distintas caben en la misma *copa*, si nadie tiene prisa.', 'Así se mezclaron tus días con los de {n}: gota a gota, hasta ser una sola cosa.', 'El arcano {a} vierte la última gota y te ofrece el equilibrio que nada derrama...', 'Ni una gota se perdió.'],
  rw15: ['Hay lazos que atan y *lazos que se eligen* con los ojos abiertos.', 'Conoces las sombras de {n} y no apartaste la mirada. Las tuyas ya no dan miedo.', 'El arcano {a} abre el candado y te devuelve la libertad de querer sin cadenas...', 'Nadie te ata: te quedas porque quieres.'],
  rw16: ['Hubo muros que tuvieron que *caer*.', 'Entre los escombros estaba {n}. Lo que se construyó después ya no se derrumba.', 'El arcano {a} deja caer la última piedra y libera en ti el rayo que derriba cualquier miedo...', 'Lo que quedó en pie es de verdad.'],
  rw17: ['Hasta en la noche más larga hay una *luz* que no se mueve.', 'Si alguna vez pierdes el rumbo, piensa en {n} y levanta la vista.', 'El arcano {a} se inclina sobre el agua y enciende en ti una esperanza que no se pone...', 'Esa luz ya lleva tu nombre.'],
  rw18: ['La *luna* enseña una sola cara. La otra solo la ve quien se queda.', 'Te quedaste. Y detrás de todos los miedos, con {n}, había confianza.', 'El arcano {a} sale de entre las nubes y te abre los ojos que ven en la oscuridad...', 'Detrás de la niebla había un camino.'],
  rw19: ['Hay presencias que hacen que sea *de día*.', 'Con {n} cerca, hasta el invierno calienta. No dejes de abrir la ventana.', 'El arcano {a} sube por el horizonte y derrama sobre ti la alegría que amanece contigo...', 'Aquí siempre es buena hora.'],
  rw20: ['Suena una *llamada*, y esta vez sabes responder.', 'Lo vivido con {n} te ha puesto en pie. Ya no hay nada que perdonarse.', 'El arcano {a} suena por última vez y hace tuya la voz que despierta a quien duerme...', 'Lo pasado, pasado. Lo bueno, contigo.'],
  rw21: ['El *viaje* da la vuelta entera y regresa al principio, pero ya nada es igual.', 'En el mapa de todo lo que eres, {n} tiene su propio lugar.', 'El arcano {a} cierra el círculo y deja el mundo entero en la palma de tu mano...', 'Un viaje completo. Y quedan más.'],
};
/** Lo mismo, cuando el vínculo se completa con la carta invertida: no es un mal final, es haber llegado por el camino difícil. */
const REVERSED: Record<string, Script> = {
  rw0: ['Nadie te dijo que también se puede saltar con *miedo*. Saltaste igual.', 'Con {n} te equivocaste de camino más de una vez. Así salió uno que no existía.', 'El arcano {a} tropieza, se ríe y te deja el valor de quien duda y aun así da el paso...', 'Con dudas, pero hasta aquí.'],
  rw1: ['Hay talentos que se esconden por si *fallan*.', 'Con {n} no te salieron todos los trucos. Un día dejaste de necesitarlos.', 'El arcano {a} guarda sus trucos y te enseña la maña de empezar con las manos vacías...', 'Sin trucos también funciona.'],
  rw2: ['Lo que se calla demasiado tiempo acaba *pesando*.', 'Con {n} el silencio fue un muro, hasta que dejó de serlo.', 'El arcano {a} rompe su silencio y te dice al oído la palabra justa después del silencio...', 'Lo que costaba decir ya está dicho.'],
  rw3: ['También se *ahoga* lo que se riega demasiado.', 'Con {n} aprendiste a cuidar sin apretar, y a dejarte cuidar.', 'El arcano {a} deja crecer la hierba y te confía las manos que saben cuándo soltar...', 'Creció a su manera, y así está bien.'],
  rw4: ['Quien lo sostiene todo no *descansa* nunca.', 'Con {n} soltaste las llaves, y la casa siguió en pie.', 'El arcano {a} se quita la corona y te lega la firmeza de quien sabe ceder...', 'Esta casa no necesita cerrojo.'],
  rw5: ['No todas las lecciones estaban *escritas*.', 'Nadie te explicó cómo hacerlo. Con {n} hubo que inventar las reglas.', 'El arcano {a} cierra el libro y despierta en ti la voz de quien piensa por su cuenta...', 'Reglas propias, y funcionan.'],
  rw6: ['A veces los corazones eligen *distinto*.', 'Con {n} hubo desencuentros de sobra. Y después de cada uno, una vuelta.', 'El arcano {a} desanda el camino y te trae un corazón que sabe volver...', 'Volver también es elegir.'],
  rw7: ['Las riendas se te fueron de las *manos*.', 'Con {n} perdiste el rumbo más de una vez. Y mira hasta dónde has llegado.', 'El arcano {a} pierde una rueda y encuentra en ti la voluntad de seguir sin mapa...', 'Nadie dijo que hubiera que ir en línea recta.'],
  rw8: ['Hubo días sin *fuerza*. Los hay en todas las vidas.', 'Con {n} pudiste decirlo en voz alta, y eso sostuvo más que cualquier coraza.', 'El arcano {a} baja la guardia y te da el coraje de pedir ayuda...', 'Temblar también es de valientes.'],
  rw9: ['La soledad protege, hasta que *encierra*.', 'Al otro lado de la puerta estaba {n}. Tardaste, pero abriste.', 'El arcano {a} apaga el farol y te muestra la puerta que se abre desde dentro...', 'La lámpara ahora alumbra una mesa.'],
  rw10: ['La rueda no siempre estuvo de tu *parte*.', 'Con {n} vinieron vueltas malas, y este lazo no se bajó de ninguna.', 'El arcano {a} gira al revés y te descubre la calma en mitad de la mala racha...', 'La suerte iba y venía. Esto, no.'],
  rw11: ['No todo fue *justo*. Fingir lo contrario habría sido peor.', 'Con {n} hubo cuentas que nunca cuadraron. Un día dejaste de contarlas.', 'El arcano {a} inclina la balanza y te reconoce la grandeza de perdonar una deuda...', 'Nadie debe nada a nadie.'],
  rw12: ['Esperar demasiado también *duele*.', 'Con {n} dejaste de buscar el momento perfecto y pusiste los pies en el suelo.', 'El arcano {a} corta la cuerda y te entrega el impulso que rompe una larga espera...', 'Del revés, todo estaba en su sitio.'],
  rw13: ['Te *aferraste* a lo que había. Es humano.', 'El cambio llegó igual, y al otro lado seguía {n}.', 'El arcano {a} se sienta a esperar y te concede la paz de dejar ir a tu ritmo...', 'Cambió todo menos esto.'],
  rw14: ['Hubo días de *todo* y días de nada.', 'Con {n} nunca hubo término medio, y encontraste sitio para los dos extremos.', 'El arcano {a} derrama las dos copas y templa en ti el pulso de quien camina entre tormentas...', 'Ni calma ni tempestad: las dos.'],
  rw15: ['Las *cadenas* estaban sueltas desde hacía tiempo.', 'Lo viste con {n}. Y lo primero que hiciste en libertad fue quedarte.', 'El arcano {a} aparta la mirada y deja caer la llave de tus propias cadenas...', 'Sin cadenas, y aquí sigues.'],
  rw16: ['La torre tembló muchas veces. No llegó a *caer*.', 'Con {n} hubo grietas. Las cerraste una por una, y hoy son lo más firme que hay.', 'El arcano {a} aguanta en pie y te agradece las manos que reparan a tiempo...', 'Las grietas también sostienen.'],
  rw17: ['Hubo noches sin una sola *estrella*.', 'Con {n} aprendiste a caminar a oscuras. La luz vino después.', 'El arcano {a} brilla bajo el agua y te guarda una esperanza que no necesita cielo...', 'Brillaba, aunque no se viera.'],
  rw18: ['La *niebla* no se va de golpe. Se va cuando dejas de temerla.', 'Lo que imaginabas de {n} se deshizo, y lo que había detrás era mejor.', 'El arcano {a} se retira con la marea y te deja la claridad que llega tras las dudas...', 'Ya se ve la orilla.'],
  rw19: ['También hay sol detrás de las *nubes*.', 'Con {n} la alegría no hizo ruido. Estuvo ahí, a su manera, todos los días.', 'El arcano {a} asoma entre las nubes y te presta una luz que aguanta en los días grises...', 'No todo lo que brilla deslumbra.'],
  rw20: ['Durante mucho tiempo fuiste tu peor *juez*.', 'Con {n} no hubo sentencia. Y poco a poco dejaste de dictarla tú.', 'El arcano {a} guarda la trompeta y te devuelve el perdón que te debías...', 'Caso cerrado. Puedes descansar.'],
  rw21: ['Quedó algo *abierto*, y no pasa nada.', 'Hay historias que no se cierran porque siguen. La tuya con {n} es una de ellas.', 'El arcano {a} deja el círculo abierto y te regala la libertad de no tener que terminar...', 'Falta un trozo, y así está completo.'],
};
/** Lo primero que dice cada arcano, al empezar un Social Link. Mira hacia delante, sin contar qué hay al final del camino. */
const OPENING: Record<string, [string, string, string]> = {
  rw0: ['Delante hay un *precipicio*, o quizá un puente. Todavía no se sabe.', 'Con {n} acabas de poner un pie en el aire.', 'El arcano {a} echa a andar contigo...'],
  rw1: ['Sobre la mesa hay de *todo*: una copa, una espada, una moneda, un bastón.', 'Solo falta la chispa. Quizá esté en {n}.', 'El arcano {a} levanta la *varita*...'],
  rw2: ['Entre dos columnas cuelga un *velo*.', 'Detrás queda mucho de {n} por conocer. No tires de él: espera.', 'El arcano {a} te invita a sentarte en *silencio*...'],
  rw3: ['Una *semilla* no hace ruido al caer.', 'Hoy cayó una entre tú y {n}. Dale agua, luz y tiempo.', 'El arcano {a} echa contigo la primera *raíz*...'],
  rw4: ['Todo hogar empieza por una sola *piedra*.', 'Esta lleva el nombre de {n}. Colócala con cuidado.', 'El arcano {a} pone los *cimientos*...'],
  rw5: ['Hay una puerta que solo se abre *preguntando*.', 'Llamas, y al otro lado está la voz de {n}. Escucha bien.', 'El arcano {a} te abre su *templo*...'],
  rw6: ['Dos caminos se *cruzan*, y nada obliga a detenerse.', 'Te detuviste. En el cruce estaba el nombre de {n}.', 'El arcano {a} sonríe desde lo alto...'],
  rw7: ['Las ruedas todavía no se *mueven*, pero el camino ya espera.', 'Sube. Hay sitio para ti y para {n}.', 'El arcano {a} te guarda un sitio a su *lado*...'],
  rw8: ['Hay *fieras* que solo quieren que alguien se acerque sin miedo.', 'Tiende la mano a {n}. Despacio.', 'El arcano {a} camina a tu lado, sin prisa...'],
  rw9: ['A lo lejos, una *lámpara* sube sola por la montaña.', 'Hoy se ha parado un momento. Camina un rato con {n}.', 'El arcano {a} levanta un poco más el *farol*...'],
  rw10: ['La *rueda* echa a andar, y nadie sabe dónde parará.', 'Esta vuelta te ha puesto delante de {n}. Algo querrá decir.', 'El arcano {a} empieza a *girar*...'],
  rw11: ['La balanza está *vacía*. Así empieza todo lo justo.', 'Lo que pongas en ella con {n}, que sea de verdad.', 'El arcano {a} te observa con los ojos abiertos...'],
  rw12: ['Para ver algo nuevo hay que saber quedarse *quieto*.', 'No tengas prisa con {n}. Aún no sabes qué estás mirando.', 'El arcano {a} te enseña a *esperar*...'],
  rw13: ['Algo se *acaba* hoy, aunque no lo notes.', 'Se acaba el tiempo de antes de {n}. Empieza el de después.', 'El arcano {a} pasa la *página*...'],
  rw14: ['Dos *copas*, y un hilo de agua que aún no las une.', 'Una es tuya y la otra es de {n}. Empieza a verter, sin prisa.', 'El arcano {a} te acerca la primera *copa*...'],
  rw15: ['Quien se acerca a la luz también enseña su *sombra*.', 'Verás más de una al acercarte a {n}. La tuya también.', 'El arcano {a} te tiende la mano y no dice por qué...'],
  rw16: ['Un *rayo* no avisa.', 'Así ha sido con {n}: de golpe, y moviéndolo todo.', 'El arcano {a} *tiembla* bajo tus pies...'],
  rw17: ['En el cielo hay una *estrella* que ayer no estaba.', 'Esta noche le has puesto nombre: {n}.', 'El arcano {a} empieza a brillar, muy bajito...'],
  rw18: ['El camino sale del agua y se pierde en la *noche*.', 'Con {n} todavía no todo es lo que parece. Sigue andando.', 'El arcano {a} asoma entre las nubes...'],
  rw19: ['Alguien ha abierto una *ventana*.', 'Entra luz, y viene del lado de {n}.', 'El arcano {a} calienta la *mañana*...'],
  rw20: ['Muy lejos suena una *trompeta*. Aún no sabes si es para ti.', 'Acércate a {n} y escucha mejor.', 'El arcano {a} te llama por tu *nombre*...'],
  rw21: ['Todo *viaje* largo empieza sin parecerlo.', 'Este empieza con {n}. No preguntes todavía hasta dónde.', 'El arcano {a} despliega el primer *mapa*...'],
};
/** Un mensaje: estrofas de líneas, con cada palabra clave entre dos MARK. */
export type Verses = string[][];
const MARK = '\u0001';
const marked = (line: string) => line.replaceAll('*', MARK);
/** El mensaje sin marcas, para leerlo en voz alta y medirlo. */
export const spoken = (verses: Verses) => verses.flat().join(' ').replaceAll(MARK, '');
/** Las palabras de una línea; cada una, en trozos que son clave o no («amor» lo es en «amor,», la coma no). */
export function words(line: string): { text: string; key: boolean }[][] {
  const out: { text: string; key: boolean }[][] = [[]];
  line.split(MARK).forEach((part, i) => part.split(/\s+/).forEach((text, j) => {
    if (j) out.push([]);
    if (text) out[out.length - 1].push({ text, key: i % 2 === 1 });
  }));
  return out.filter((w) => w.length);
}

/** Con esto abren todos. Lo demás es de cada arcano; el tema solo pone la letra, los colores y la animación. */
const VOW = 'Yo soy *tú*... Tú eres *yo*...';
/** Con la carta invertida, también se dice del revés. */
const REVERSED_VOW = 'Tú eres *yo*... Yo soy *tú*...';

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const genuine = (arcana: Arcana) => DECK.some((a) => a.id === arcana.id && same(a.name, arcana.name));
/** Lo que dice un arcano. Los inventados, o los de fábrica que has convertido en otro, usan una plantilla. */
function script(arcana: Arcana, reversed?: boolean): Script {
  if (genuine(arcana)) return (reversed ? REVERSED : LINES)[arcana.id];
  if (reversed) return [
    'Mi nombre es {a}, y me tienes del *revés*. Así también existo.',
    arcana.reversed?.trim() ? 'Boca abajo significo otra cosa: «{r}». Con {n}, hoy es *verdad*.' : 'Nadie había mirado nunca mi otra cara. La encontraste tú, con {n}.',
    'El arcano {a} se da la vuelta y te entrega un poder que nadie había escrito...',
    'Del revés, y aun así completo.',
  ];
  return [
    'Mi nombre es {a}. No vengo de ninguna baraja *antigua*: existo porque hacía falta una carta para {n}.',
    arcana.meaning.trim() ? 'Me diste un significado: «{m}». Hoy, por fin, es *verdad*.' : 'Nadie escribió nunca qué significo. Lo has hecho tú, día a día.',
    'El arcano {a}, que salió de ti, te entrega un poder que no existía hasta hoy...',
    'Este lazo ya no se rompe.',
  ];
}
/** La frase que acompaña a la carta cuando su vínculo se completa. */
export const farewell = (arcana: Arcana, reversed?: boolean) => script(arcana, reversed)[3];

const tidy = (text = '') => text.trim().replace(/[.\s]+$/, '');
/** Pone los nombres. De una pasada y con función: ni un nombre con «$&» ni uno con llaves o asteriscos deben interpretarse. */
function filled(verses: Verses, arcana: Arcana, name: string): Verses {
  const fill: Record<string, string> = { '{n}': MARK + name + MARK, '{a}': MARK + arcana.name + MARK, '{m}': tidy(arcana.meaning), '{r}': tidy(arcana.reversed) };
  return verses.map((v) => v.map((l) => marked(l).replace(/\{[namr]\}/g, (k) => fill[k])));
}
/** Lo que dice un arcano al empezar un Social Link. */
export function opening(arcana: Arcana, name: string): Verses {
  const [one, two, close] = genuine(arcana) ? OPENING[arcana.id] : [
    'Mi nombre es {a}. No salgo en ningún libro: acabo de *nacer*.',
    arcana.meaning.trim() ? 'Me diste un sentido, «{m}», y un nombre que cuidar: {n}.' : 'Todavía no significo nada. Eso lo irás escribiendo tú, con {n}.',
    'El arcano {a} empieza hoy, contigo...',
  ];
  return filled([[VOW], [one, two], [close]], arcana, name);
}
/** Lo que dice cuando ese Social Link se completa. */
export function dialogue(arcana: Arcana, name: string, reversed?: boolean): Verses {
  const [one, two, close] = script(arcana, reversed);
  return filled([[reversed ? REVERSED_VOW : VOW], [one, two], [close]], arcana, name);
}

/** La carta que te queda a ti cuando todo está al máximo. */
export type Finale = 'world' | 'universe';
export const WORLD = 'rw21';
export const UNIVERSE: Arcana = { id: 'universe', number: '∞', name: 'El Universo', meaning: 'Todo lo que aún no tiene nombre' };
export const SELF = 'Tú';
export const FINALE_VERSES: Record<Finale, Verses> = {
  world: [[VOW], ['Has llegado hasta el *final* de cada camino, y en todos dejaste a alguien mejor de como estaba.'], ['Pero quedaba una carta sin *dueño*. Pensaste que faltaba encontrar a la persona adecuada.'], ['Eras *tú*. *El Mundo* siempre fue para ti...']].map((v) => v.map(marked)),
  universe: [[VOW], ['*El Mundo* ya está completo. Ninguna baraja llega más allá.'], ['Y, sin embargo, queda una carta. No tiene *número* que la cuente ni dibujo que la explique.'], ['Solo *luz*. La que has ido encendiendo en los demás, y que ahora vuelve a *ti*...']].map((v) => v.map(marked)),
};
