import { DECK, type Arcana } from './tarot.ts';

/**
 * Lo que dice cada arcano cuando su Social Link llega al máximo, escrito por el autor de la app. {a} es el arcano.
 * Las frases evitan el género de quien las lee, porque no lo sabemos. Entre asteriscos, las palabras clave.
 * Dos versos para el mensaje, el cierre con el arcano y la despedida que acompaña a la carta.
 */
type Script = [string, string, string, string];
const LINES: Record<string, Script> = {
  rw0: ['Entendiste la plenitud del *vacío*, el movimiento estático', 'Seguiste tu *corazón*, ya que no hay mapa que te lleve dentro de ti', '{a}, como siempre, seguirá con su andar sin sentido...', 'Junto con el mundo, ahora tú también te mueves.'],
  rw1: ['Los *milagros* se hacen con las manos, el poder nace en la mente', 'Tu futuro *radiante* se alza en el horizonte', 'El arcano de {a} te otorga su poder...', 'La magia era la voluntad.'],
  rw2: ['Escucha la melodía *irrepetible* del ahora', 'Dentro de ti, donde no puedes ver colores ni oír sonidos, está la *verdad*', '{a} aparta el velo...', 'La verdad se conoce en silencio.'],
  rw3: ['Crecieron *raíces* bajo un fértil suelo', 'Nos quisimos en lo *bello* y lo *salvaje*, nos recorrimos por dentro', 'Junto a {a}, desde hoy somos árbol...', 'De una sola semilla puede crecer el bosque.'],
  rw4: ['{a} es como una muralla', '*Protege* y *manda*', 'Su poder ahora es tuyo: resiste el *asedio*...', 'Todo en orden.'],
  rw5: ['Nadie sobrevive *solo*', 'Es un acto *heroico* buscar un maestro', 'El arcano de {a} acepta tu graduación...', 'Sigue escuchando.'],
  rw6: ['Amor, amante y amado. Para {a} no existe nada más', 'Y no debe existir *nada más*', '¿Quién es más *feliz*, el que ama o el que es amado?...', 'Tienes más de un corazón.'],
  rw7: ['Has domado el viaje, ahora es tuyo tu *destino*', 'Regocíjate, todos los vítores son para ti', 'Finalmente, {a} ha llegado al final de su camino...', 'Solo hacia adelante.'],
  rw8: ['Vencerse a uno mismo es *imposible*', 'Y tú has logrado lo imposible', 'El arcano de {a} amansó tus fieras...', 'Esas fieras también eres tú.'],
  rw9: ['Incluso la *luz* más pequeña resalta en la oscuridad', 'Esa luz te ha llevado hasta el final', 'Ahora puedes estar a solas con {a}...', 'Otra forma de compañía.'],
  rw10: ['Has conseguido *adaptarte*', 'Sin importar las *vueltas*, siempre vas con ella', 'Has domado a {a}...', 'Tu fortuna es tuya.'],
  rw11: ['Encontraste el punto medio', 'Ahora entiendes el *bien* y el *mal*', 'Ya puedes juzgar, pues comprendes {a}...', 'El punto medio.'],
  rw12: ['Puede que sean los demás quienes estén al *revés*', 'Es virtud traicionar a todos en busca de lo *verdadero*', 'El arcano de {a} te sigue observando...', 'Puede que sea al revés.'],
  rw13: ['Lo has entendido', 'Aquí, en el *fin*, está tu *lugar*', '{a} ahora camina contigo...', 'Punto final.'],
  rw14: ['Lo *completo* y lo *roto* son lo mismo', 'Ahora tú eres tú, íntegramente', 'Usaste a {a} para balancear tu mundo en un hilo...', 'Con paciencia lo lograste.'],
  rw15: ['Has abandonado lo *inútil*', 'Tu *realidad* eres tú', '{a} sonríe, has caído en su trampa...', 'Te encerraste con llave.'],
  rw16: ['Donde estuvo {a} ahora hay un cielo azul', 'Aunque no es lo mismo que antes, puede que sea *mejor*', 'Disfruta del nuevo viento, ahora todo es más *ligero*...', 'Detrás hay un cielo azul.'],
  rw17: ['Este es tu *verdadero* yo', 'Al seguir la luz de {a}, te encontraste', 'Tienes ahora la fuerza de vivir un nuevo *amanecer*...', 'Tú, sin máscaras.'],
  rw18: ['Al final de la noche entiendes la *experiencia*', '{a} llena ha sido tu guía', 'Ahora tú y tus sueños viven en armonía...', 'Lo que se encuentra al final de la noche.'],
  rw19: ['El final del viaje, siente la *victoria*', 'Toda tu *vida* te ha llevado a este momento', 'Regocíjate bajo la luz de {a}...', 'Es el momento.'],
  rw20: ['Falta solo *un* paso', 'El final del camino está *tan* cerca', 'Has superado {a}...', 'Ahora lo entiendes.'],
  rw21: ['{a} es su propio sentido', 'Ahora que lo entiendes, eres *uno* con él', 'Desde hoy vives en *plenitud*...', 'Todos somos uno.'],
};
/** Lo mismo, cuando el vínculo se completa con la carta invertida. */
const REVERSED: Record<string, Script> = {
  rw0: ['Las *dudas* del corazón son las cadenas de tu *destino*,', 'vencer al *miedo* es librarte de ellas', '{a}, aun con dudas, sigue con su andar peregrino...', 'Temer es vivir.'],
  rw1: ['A *contracorriente* nace el poder puro', 'Como el *acero*, la voluntad que ha flaqueado es la más fuerte', '{a} ya no necesita trucos...', 'La magia no son los trucos.'],
  rw2: ['El silencio a veces *mata*, no hay mayor poder que el vacío', 'Dentro de ti has visto a los *monstruos*, ellos son también parte de ti', '{a} ha roto su silencio...', 'La verdad ensangrentada.'],
  rw3: ['Es la *semilla* surgida de las verdes hojas nuevas', 'que en otoño son heridas y en verano son *veredas*', 'De forma rebuscada, la naturaleza de {a} sigue su curso...', 'Una sola chispa puede incendiar el bosque.'],
  rw4: ['Las *grietas* de un muro son los galardones de sus victorias', 'Un poder desaforado *corrompe* a los débiles', 'Pero {a} lo absorbe para sí...', 'Resiste el sismo.'],
  rw5: ['No hay maestro que te enseñe todo', 'La *rebeldía* duerme en el corazón humano', 'El arcano de {a} se enorgullece de tu *libertad*...', 'Así funciona.'],
  rw6: ['Nada es tan cruel como la *primavera*,', 'que se lleva la *esperanza* que trajo', 'Así deja a {a}...', 'Pero volverá la primavera.'],
  rw7: ['Al final somos solo nosotros contra *todo*', 'Cae de ese peñasco, a ver si le importa', 'El arcano de {a} llegó a su última parada...', '¿Será este el camino?'],
  rw8: ['Cuando {a} flaquea, todo cae', 'Sigue tu camino, aunque solo te queden fuerzas de *flaqueza*', 'Llegará un día en el que *vuelva* a ti...', 'Temblar es un tesoro.'],
  rw9: ['Cuídate de la soledad: puede ser una *celda*', 'No todo está dentro de ti, el mundo está *afuera*', '{a} olvidó la llave de su corazón...', 'Se apaga la lámpara.'],
  rw10: ['No todos los giros son *buenos*', 'No puedes *resistirte* al cambio', 'Debes entender cómo vivir con {a}...', 'Aún faltan giros.'],
  rw11: ['Cuando se *rompe* la justicia, nace el caos', 'Cuando nace el caos, llegan los *tiranos*', 'En ocasiones, {a} se retuerce...', 'Nadie debe nada a nadie.'],
  rw12: ['Es *difícil* ser uno mismo', '*Doloroso* es que te obliguen a ser como los otros', 'El arcano de {a} ha roto su cuerda...', '¿Así acabó?'],
  rw13: ['Creció algo dentro de ti, ¿por qué no lo *sueltas*?', 'No sirve la *resistencia*, parece que no lo entiendes', 'De todos modos, llegará {a}...', 'La muerte es la misma para todos.'],
  rw14: ['Blanco y negro, frío y caliente', 'Los *extremos* deciden el *centro*', '{a} funciona de otras maneras...', 'Ni calma ni tempestad: las dos.'],
  rw15: ['Notaste la *trampa*, rompiste las cadenas', '{a} frunce el ceño', 'Superar la *tentación* te liberó...', 'No más trampas.'],
  rw16: ['Los *derrumbes* pueden ser internos', 'Puede que vean {a}, pero ¿sigue ahí?', 'Aunque siga en pie, ya no será la misma con esas *grietas*...', 'Hueco por dentro.'],
  rw17: ['Hoy el cielo es *oscuro*', '{a} ya no está, no hay luz que te guíe', 'El mañana será *sombrío*...', 'Aun sin luz, debes caminar en la oscuridad.'],
  rw18: ['Crece en tu *pecho*', '*Misterio* y *terror*: la noche los intensifica', '{a}, tan siniestra, te observa desde el cielo...', 'Te falta el aire.'],
  rw19: ['Tal vez esté *detrás* de estas nubes', 'Hoy el cielo oculta {a}', 'Puede que la *victoria* no sea hoy...', 'Detrás de las nubes estará.'],
  rw20: ['Tanta *dureza*, tanto *temor*', 'Carece de sentido retractarse', 'Esta vez {a} no ha terminado bien...', 'Tan cerca.'],
  rw21: ['Ahora que estás aquí, ¿qué *esperas*?', 'Lo lograste, ¿no te *satisface*?', 'Estás tan cerca de ser uno con {a}...', 'A un palmo de la gloria.'],
};
/** Lo primero que dice cada arcano, al empezar un Social Link. No cuenta qué hay al final del camino. */
const OPENING: Record<string, [string, string, string]> = {
  rw0: ['El *todo* no es más que la *nada*: como el fuelle, su poder reside donde no *es*', 'Su danza comienza sin rumbo, y no llegará a ninguna parte', 'Tu camino con {a} comienza...'],
  rw1: ['La historia la escriben los *grandes*', 'La *voluntad* se materializa en destino', 'El arcano de {a} está decidido...'],
  rw2: ['¿La *verdad* existe?', 'Como un reflejo, es *diferente* para todos', '{a} mira en su interior y escucha su silencio...'],
  rw3: ['Escucha el grito de la *naturaleza*, siente su poesía', 'De una semilla puede crecer un *bosque*', 'La semilla de {a} echa la primera *raíz*...'],
  rw4: ['No hay mayor sentido que *proteger*', 'La fortaleza es de aquellos que crean la *ley*', '{a} llega a poner orden...'],
  rw5: ['Escucha al tiempo: sus palabras son *sabiduría*', 'No bastan los *eones* para acallar la verdad', 'El arcano de {a} te acepta como aprendiz...'],
  rw6: ['No hay mayor alegría que *unirse* a otros', 'El mundo gira a la velocidad del *amor*', 'Solo {a} entienden esto...'],
  rw7: ['Solo puedes ir hacia *adelante*', 'La *victoria* espera tu llegada', '{a} te acompañará...'],
  rw8: ['Dentro de todo habitan las *bestias*', 'Solo {a} te permite vencerlas', 'Este viaje es para *controlarlas*...'],
  rw9: ['Debes acompañarte de la *soledad*', 'Ahora debes mirar menos por la ventana y más al *espejo*', 'La luz de {a} te guiará...'],
  rw10: ['Nunca deja de *girar*', '{a} seguirá por siempre', 'Ahora puedes girar con ella...'],
  rw11: ['En el *centro* está la virtud', 'Solo entienden todo los *ojos* que miran el panorama completo', '{a} te llevará al equilibrio...'],
  rw12: ['Aunque *todos* lo crean, no tiene por qué ser cierto', 'El camino *menos* transitado puede ser el correcto', 'La virtud de {a} es el coraje de ser quien eres...'],
  rw13: ['El sentido del camino es el *fin*', '*Huye*, no podrás', '{a} es la misma para todos...'],
  rw14: ['¿Podrás balancear el mundo en un *hilo*?', 'En *calma*, podrás', 'Necesitarás a {a}...'],
  rw15: ['Busca el *placer*', 'La vida es *una*', 'Sigue la senda de {a}...'],
  rw16: ['Ha caído {a}', 'Ha llegado la *crisis*', 'Vienen tiempos *duros*...'],
  rw17: ['Hay una nueva *luz* en el cielo,', 'es el camino para un *espléndido* mañana', 'Siguiendo a {a} encontrarás lo que buscas...'],
  rw18: ['En la noche se experimenta lo *profundo*', 'Miedos, *sueños* e ilusiones', 'La luz de {a} te permite seguir...'],
  rw19: ['Sale {a} y surge un nuevo día', 'Disfruta de la *alegría* de su brillo', 'Este nuevo día, *vívelo* como un niño...'],
  rw20: ['Estamos en la *barrera*', 'Cerca, muy cerca está el *cambio*, aunque tal vez no', 'Será {a} quien dé la respuesta...'],
  rw21: ['Este es el sentido', 'Todo en unidad, todo en movimiento', 'Así funciona {a}...'],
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
  return reversed
    ? ['Toda luz tiene su *sombra*', 'Mírala de frente, también eres *tú*', '{a} te observa desde el otro lado del espejo...', '¿Quién mira a quién?']
    : ['Lo que se nombra *existe*', 'La *verdad* no necesita palabras', '{a} ahora vive dentro de ti...', 'Siempre estuvo ahí.'];
}
/** La frase que acompaña a la carta cuando su vínculo se completa. */
export const farewell = (arcana: Arcana, reversed?: boolean) => script(arcana, reversed)[3];

/** Pone el nombre del arcano. Con función: ni un nombre con «$&» ni uno con llaves o asteriscos deben interpretarse. */
const filled = (verses: Verses, arcana: Arcana): Verses => verses.map((v) => v.map((l) => marked(l).replaceAll('{a}', () => MARK + arcana.name + MARK)));
/** Lo que dice un arcano al empezar un Social Link. */
export function opening(arcana: Arcana): Verses {
  const [one, two, close] = genuine(arcana) ? OPENING[arcana.id] : ['Todo nace de la *nada*', 'Escucha su *eco*, aún no tiene palabras', 'El arcano de {a} abre los ojos...'];
  return filled([[VOW], [one, two], [close]], arcana);
}
/** Lo que dice cuando ese Social Link se completa. */
export function dialogue(arcana: Arcana, reversed?: boolean): Verses {
  const [one, two, close] = script(arcana, reversed);
  return filled([[reversed ? REVERSED_VOW : VOW], [one, two], [close]], arcana);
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
