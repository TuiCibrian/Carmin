import { DECK, type Arcana } from './tarot.ts';
import type { ThemeId } from './themes.ts';

/**
 * Lo que dice cada arcano cuando su Social Link llega al máximo. {n} es la persona o el grupo:
 * las frases evitan el género y el número, porque no sabemos cuál es. Entre asteriscos, las palabras clave.
 * Dos líneas para el mensaje, lo que el arcano te entrega al cerrarlo y la despedida que acompaña a la carta.
 */
type Script = [string, string, string, string];
const LINES: Record<string, Script> = {
  rw0: ['Todo camino empieza con un *salto*. Diste el tuyo sin saber qué habría al otro lado.', 'Con {n} no necesitas mapa: perderse también es una forma de llegar.', 'el valor de dar el primer paso', 'El próximo salto ya no lo das a solas.'],
  rw1: ['Voluntad y talento. Con menos que eso se han hecho *milagros*.', 'Con {n} aprendiste el mejor truco de todos: no tener nada que esconder.', 'la maña de hacer posible lo imposible', 'La magia era esta: confianza.'],
  rw2: ['Hay cosas que solo se dicen en *silencio*.', 'Los secretos de {n} están ahora en tus manos. Guárdalos como se guarda una llave.', 'el don de oír lo que no se dice', 'Ya no hacen falta palabras para entenderse.'],
  rw3: ['Lo que se cuida, *crece*. Nunca hubo otro secreto.', 'Regaste con paciencia tu lazo con {n}, y hoy da sombra y da fruto.', 'las manos que hacen florecer', 'Lo que plantaste ya tiene raíces.'],
  rw4: ['Un buen muro protege. Una buena *puerta* invita a entrar.', 'Con {n} levantaste las dos cosas. Aquí siempre habrá un techo para ti.', 'la firmeza de quien sostiene un hogar', 'Esta casa ya no se cae.'],
  rw5: ['Un *consejo* vale lo que vale quien sabe escucharlo.', 'Te llevas mucho de {n}. Y algo tuyo se queda para siempre en su historia.', 'la voz que otros querrán escuchar', 'Lo aprendido se queda para siempre.'],
  rw6: ['*Elegir* a alguien un día es fácil. Lo difícil es elegir todos los días.', 'Con {n} lo hiciste, una y otra vez, incluso cuando costaba.', 'un corazón que sabe elegir', 'Volverías a elegir lo mismo.'],
  rw7: ['Avanzar no es correr. Es no soltar las *riendas* cuando el camino tiembla.', 'Con {n} a tu lado, ninguna cuesta fue solo tuya.', 'las riendas de tu propio camino', 'Lo que venga, hombro con hombro.'],
  rw8: ['La *fuerza* que cuenta no aprieta: sostiene.', 'La que hay entre tú y {n} ya no necesita demostrar nada.', 'la calma que doma a las fieras', 'Sostener también es de valientes.'],
  rw9: ['Quien busca a solas lleva una *lámpara* pequeña.', 'Con {n} ya son dos luces, y por fin se ve el camino entero.', 'una lámpara para cualquier noche', 'Estar a solas ya nunca será lo mismo.'],
  rw10: ['La *rueda* gira. A veces arriba, a veces abajo.', 'Da igual dónde se detenga: tu lazo con {n} es el eje, y el eje no se mueve.', 'la suerte de tu lado en cada vuelta', 'Gire lo que gire, esto se queda.'],
  rw11: ['La balanza no pide que todo pese igual. Pide que nada se *oculte*.', 'Entre tú y {n} quedó la verdad, y la verdad se sostiene sola.', 'la mirada que no se deja engañar', 'Cuentas claras y lazo firme.'],
  rw12: ['A veces hay que mirar el mundo del *revés* para entenderlo.', 'Supiste esperar. Y desde ahí, por fin, viste a {n} de verdad.', 'la paciencia de quien ve más allá', 'La espera valió la pena.'],
  rw13: ['Nada *termina* sin dejar sitio a otra cosa.', 'Quien eras antes de conocer a {n} ya se despidió. Quien queda sabe querer mejor.', 'la fuerza de volver a empezar', 'Un final, y todo por delante.'],
  rw14: ['Dos aguas distintas caben en la misma *copa*, si nadie tiene prisa.', 'Así se mezclaron tus días con los de {n}: gota a gota, hasta ser una sola cosa.', 'el equilibrio que nada derrama', 'Ni una gota se perdió.'],
  rw15: ['Hay lazos que atan y *lazos que se eligen* con los ojos abiertos.', 'Conoces las sombras de {n} y no apartaste la mirada. Las tuyas ya no dan miedo.', 'la libertad de querer sin cadenas', 'Nadie te ata: te quedas porque quieres.'],
  rw16: ['Hubo muros que tuvieron que *caer*.', 'Entre los escombros estaba {n}. Lo que se construyó después ya no se derrumba.', 'el rayo que derriba cualquier miedo', 'Lo que quedó en pie es de verdad.'],
  rw17: ['Hasta en la noche más larga hay una *luz* que no se mueve.', 'Si alguna vez pierdes el rumbo, piensa en {n} y levanta la vista.', 'una esperanza que no se pone', 'Esa luz ya lleva tu nombre.'],
  rw18: ['La *luna* enseña una sola cara. La otra solo la ve quien se queda.', 'Te quedaste. Y detrás de todos los miedos, con {n}, había confianza.', 'los ojos que ven en la oscuridad', 'Detrás de la niebla había un camino.'],
  rw19: ['Hay presencias que hacen que sea *de día*.', 'Con {n} cerca, hasta el invierno calienta. No dejes de abrir la ventana.', 'la alegría que amanece contigo', 'Aquí siempre es buena hora.'],
  rw20: ['Suena una *llamada*, y esta vez sabes responder.', 'Lo vivido con {n} te ha puesto en pie. Ya no hay nada que perdonarse.', 'la voz que despierta a quien duerme', 'Lo pasado, pasado. Lo bueno, contigo.'],
  rw21: ['El *viaje* da la vuelta entera y regresa al principio, pero ya nada es igual.', 'En el mapa de todo lo que eres, {n} tiene su propio lugar.', 'el mundo entero en la palma de tu mano', 'Un viaje completo. Y quedan más.'],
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

/** La fórmula con la que hablan los arcanos: abre y cierra con el tono de cada entrega. */
const VOW = 'Yo soy *tú*... Tú eres *yo*...';
const FORMULA: Record<ThemeId, [string, string]> = {
  mariposa: ['Has encontrado un *lazo* que ningún sueño podrá borrar.', 'Despierta en ti la otra cara del arcano {a}: {g}...'],
  espinas: ['Has grabado un *lazo* que ningún rumor podrá torcer.', 'Arde en ti todo el *poder* del arcano {a}: {g}...'],
  marea: ['El *lazo* que cuidaste por fin ha *madurado*.', 'El *poder* más hondo del arcano {a} queda libre en ti: {g}...'],
  sintonia: ['Has forjado un *lazo* verdadero...', 'El arcano {a} te ayuda a ver la *verdad*, y te entrega {g}...'],
  golpe: ['Has convertido un *lazo* en juramento.', 'Has despertado el *secreto* del arcano {a}, y con él {g}...'],
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Lo que dice un arcano. Los inventados, o los de fábrica que has convertido en otro, usan una plantilla. */
function script(arcana: Arcana): Script {
  const original = DECK.find((a) => a.id === arcana.id);
  if (original && same(original.name, arcana.name)) return LINES[arcana.id];
  return [
    'Mi nombre es {a}. No vengo de ninguna baraja *antigua*: existo porque hacía falta una carta para {n}.',
    arcana.meaning.trim() ? 'Me diste un significado: «{m}». Hoy, por fin, es *verdad*.' : 'Nadie escribió nunca qué significo. Lo has hecho tú, día a día.',
    'un poder que no existía hasta hoy',
    'Este lazo ya no se rompe.',
  ];
}
/** La frase que acompaña a la carta cuando su vínculo se completa. */
export const farewell = (arcana: Arcana) => script(arcana)[3];

export function dialogue(arcana: Arcana, name: string, theme: ThemeId): Verses {
  const meaning = arcana.meaning.trim().replace(/[.\s]+$/, '');
  const [one, two, gift] = script(arcana);
  const [open, close] = FORMULA[theme];
  // De una pasada y con función: ni un nombre con «$&» ni uno con llaves o asteriscos deben interpretarse.
  const fill: Record<string, string> = { '{n}': MARK + name + MARK, '{a}': MARK + arcana.name + MARK, '{m}': meaning };
  return [[VOW, open], [one, two], [close.replace('{g}', gift)]].map((v) => v.map((l) => marked(l).replace(/\{[nam]\}/g, (k) => fill[k])));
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
