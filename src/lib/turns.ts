import { linkView } from './game.ts';
import { allSuits, cardId, cardMeaning, cardName, CARDS, freeCards, minorView, readCard, type Minor } from './minor.ts';
import { freeArcana, LINK_RANK, type AppData, type Link, type LogEntry, type Turn } from './model.ts';
import { DECK, type Arcana } from './tarot.ts';

/** La carta de una persona: un arcano mayor o una carta menor («copas-3»). */
export type Side = { arcana: string } | { card: string };
/** Lo que hay que enseñar al girar o cambiar una carta, y cómo quedan los datos. */
export type Turned = { entry: LogEntry; next: AppData; name: string; photo?: string; from: Side; to: Side; fromRank: string; toRank: string };

// Boca abajo no es «lo mismo, pero en malo»: es la carta vivida hacia dentro, a destiempo, de más o soltándose.
const MAJOR = ['Dudar antes de saltar', 'Talento que aún se esconde', 'Secretos que piden salir', 'Aprender a cuidar sin agobiar', 'Soltar el control', 'Encontrar un camino propio', 'Quererse entre desencuentros', 'Perder el rumbo y seguir', 'Fuerza que duda de sí', 'Salir de la soledad', 'Aguantar la mala racha', 'Cuentas que no cuadran', 'Una espera que se rompe', 'Un cambio que se resiste', 'Vivir entre extremos', 'Soltar lo que ata', 'Reparar antes de que caiga', 'Esperanza en voz baja', 'Confusión que se aclara', 'Alegría que se vive por dentro', 'Aprender a perdonarse', 'Una historia sin cerrar'];
const MINOR: Record<string, string[]> = {
  bastos: ['Una chispa que tarda en prender', 'Miedo a elegir', 'Planes que llegan tarde', 'Una alegría en privado', 'Dejar de competir', 'Vencer sin que se note', 'Bajar la guardia', 'Ir más despacio', 'Un cansancio que no se cuenta', 'Soltar peso', 'Ideas que buscan su forma', 'Fuego sin dirección', 'Confianza que se recupera', 'Exigirse demasiado'],
  copas: ['Cariño que se guarda', 'Quererse a distancia', 'Preferir la calma a la fiesta', 'Volver a ilusionarse', 'Aceptar y seguir', 'Dejar de mirar atrás', 'Ver las cosas claras', 'Quedarse una vez más', 'Pedirle algo más a la vida', 'Una familia imperfecta', 'Sensibilidad escondida', 'Un amor con los pies en la tierra', 'Cuidar también de sí', 'Emociones que se desbordan'],
  espadas: ['Ideas que se enredan', 'Decidir por fin', 'Empezar a perdonar', 'Volver después de parar', 'Hacer las paces', 'Un adiós pendiente', 'Decir la verdad', 'Encontrar la salida', 'Una mala noche que se acaba', 'Lo peor ya pasó', 'Hablar antes de pensar', 'Frenar a tiempo', 'Un corazón tras la coraza', 'Un poder que hay que medir'],
  oros: ['Una puerta que no se abrió', 'Demasiado entre manos', 'Cada cual a su ritmo', 'Aprender a soltar', 'Empezar a recuperarse', 'Favores que pesan', 'Prisa por ver el fruto', 'Buscarle sentido al esfuerzo', 'Valer más que lo que se tiene', 'Tradiciones que se cuestionan', 'Aprender a base de tropiezos', 'Salir de la rutina', 'Dejarse para después', 'Ambición que pide freno'],
};
const ANY = ['Un comienzo que se toma su tiempo', 'Un encuentro a destiempo', 'Crecer hacia dentro', 'Moverse para encontrar el sitio', 'Calma tras el conflicto', 'Una armonía distinta', 'Dar vueltas hasta entender', 'Fuerza contenida', 'Descansar antes de llegar', 'Cerrar sin prisa', 'Preguntas que se guardan', 'Pensar antes de actuar', 'Dejarse cuidar', 'Maestría que sigue aprendiendo'];

/** Lo que significa un arcano mayor boca abajo: lo que hayas escrito, lo tradicional o, si es inventado, el suyo a otra manera. */
export function reversedOf(arcana: Arcana): string {
  if (arcana.reversed?.trim()) return arcana.reversed.trim();
  const i = DECK.findIndex((o) => o.id === arcana.id && o.meaning === arcana.meaning);
  if (i >= 0) return MAJOR[i];
  const meaning = arcana.meaning.trim();
  return meaning ? `A su manera: ${meaning[0].toLowerCase()}${meaning.slice(1)}` : 'Su otra cara';
}
/** El nombre como sale en la lista de Social Links: boca abajo lo dice, con el género y el número de la carta. */
export function listName(name: string, reversed?: boolean): string {
  if (!reversed) return name;
  const first = name.trim().split(/\s+/)[0].toLowerCase();
  const end = first === 'los' ? 'os' : first === 'las' ? 'as' : ['la', 'una', 'reina'].includes(first) ? 'a' : 'o';
  return `${name} Invertid${end}`;
}
export function sideName(data: AppData, side: Side): string {
  return 'card' in side ? cardName(data, side.card) : data.arcana.find((a) => a.id === side.arcana)?.name ?? 'Arcano';
}
export function sideMeaning(data: AppData, side: Side, reversed?: boolean): string {
  if ('arcana' in side) { const a = data.arcana.find((x) => x.id === side.arcana); return !a ? '' : reversed ? reversedOf(a) : a.meaning; }
  if (!reversed) return cardMeaning(data, side.card);
  const read = readCard(allSuits(data), side.card);
  return read ? (MINOR[read.suit.id] ?? ANY)[read.n - 1] : '';
}

const find = (data: AppData, id: string): { link?: Link; minor?: Minor } => ({ link: data.links.find((k) => k.id === id), minor: data.minors.find((k) => k.id === id) });
const sideOf = ({ link, minor }: { link?: Link; minor?: Minor }): Side => (link ? { arcana: link.arcana } : { card: minor!.card });
const rankText = (major: boolean, rank: number) => `${major ? 'Rango' : 'Nivel'} ${rank}`;
const same = (a: Side, b: Side) => ('card' in a ? 'card' in b && a.card === b.card : 'arcana' in b && a.arcana === b.arcana);

/** Rango o nivel con el que queda alguien al pasar a esa carta. */
export function rankAfter(data: AppData, id: string, to: Side): { before: number; after: number; major: boolean; wasMajor: boolean; /** Vuelve a un rango que ya tuvo. */ back: boolean } {
  const { link, minor } = find(data, id);
  const major = 'arcana' in to;
  if (link) {
    const { rank } = linkView(data, link, 0);
    return { before: rank, after: major ? rank : Math.ceil(rank / 2), major, wasMajor: true, back: false };
  }
  const { level } = minorView(data, id);
  const past = minor!.past?.rank ?? 0;
  return { before: level, after: major ? Math.max(level, past) : level, major, wasMajor: false, back: major && past > level };
}

/** Pone la carta boca abajo o la endereza. No toca rangos, momentos ni brillo. */
export function flipCard(data: AppData, id: string, story: string, entryId: string, at = Date.now()): Turned {
  const who = find(data, id), person = (who.link ?? who.minor)!, side = sideOf(who), card = sideName(data, side);
  const kind = person.reversed ? 'restore' : 'invert';
  const entry = record({ who: id, kind, from: card, to: card }, `${person.name}: ${card} ${kind === 'invert' ? 'se invierte' : 'vuelve a estar derecha'}`, story, entryId, at);
  const turn = <T extends { id: string; reversed?: true }>(k: T): T => (k.id === id ? { ...k, reversed: kind === 'invert' ? true : undefined } : k);
  const rank = who.link ? rankText(true, linkView(data, who.link, at).rank) : rankText(false, minorView(data, id).level);
  return { entry, next: { ...data, links: data.links.map(turn), minors: data.minors.map(turn), log: [entry, ...data.log] }, name: person.name, photo: person.photo, from: side, to: side, fromRank: rank, toRank: rank };
}
const record = (turn: Turn, name: string, story: string, id: string, at: number): LogEntry => ({ id, at, name, points: {}, turn, ...(story.trim() && { memory: story.trim() }) });

/** Las cartas a las que puede pasar: las que no tiene nadie. */
export function freeSides(data: AppData, id: string): { major: Side[]; minor: Record<string, Side[]> } {
  const mine = sideOf(find(data, id));
  return {
    major: freeArcana(data, id).map((a): Side => ({ arcana: a.id })).filter((s) => !same(s, mine)),
    minor: Object.fromEntries(allSuits(data).map((s) => [s.id, freeCards(data, s.id, id).map((n): Side => ({ card: cardId(s.id, n) })).filter((c) => !same(c, mine))])),
  };
}

/** Cambia la carta de alguien, que sale siempre derecha. Entre mayores y menores convierte el rango y guarda el que tenía. */
export function changeCard(data: AppData, id: string, to: Side, entryId: string, at = Date.now()): Turned {
  const who = find(data, id), { link, minor } = who, person = (link ?? minor)!, from = sideOf(who);
  const { before, after, major, wasMajor } = rankAfter(data, id, to);
  const entry = record({ who: id, kind: 'change', from: sideName(data, from), to: sideName(data, to), rank: after, major }, `${person.name}: ${sideName(data, from)} → ${sideName(data, to)}`, '', entryId, at);
  const { name, photo } = person;
  let links = data.links, minors = data.minors;
  if ('arcana' in to) {
    if (link) links = links.map((k) => (k.id === id ? { ...k, arcana: to.arcana, reversed: undefined } : k));
    else {
      const { base = 1, stat } = minor!.past ?? {};
      const ups = data.log.filter((l) => l.link === id && l.up).length;
      minors = minors.filter((k) => k.id !== id);
      // Con carta nueva vuelve a brillar desde hoy.
      links = [...links, { id, name, photo, arcana: to.arcana, base, shift: after - base - ups, stat: data.stats.some((s) => s.id === stat) ? stat : undefined, createdAt: at }];
    }
  } else if (minor) minors = minors.map((k) => (k.id === id ? { ...k, card: to.card, reversed: undefined } : k));
  else {
    const ups = data.log.filter((l) => l.minor === id).length;
    links = links.filter((k) => k.id !== id);
    minors = [...minors, { id, name, photo, card: to.card, createdAt: at, shift: after - 1 - ups, past: { rank: before, base: link!.base, stat: link!.stat } }];
  }
  return { entry, next: { ...data, links, minors, log: [entry, ...data.log] }, name, photo, from, to, fromRank: rankText(wasMajor, before), toRank: rankText(major, after) };
}

/** Todo lo vivido con alguien, del principio a hoy: avances, giros y cambios de carta, con el rango de cada momento. */
export function storyOf(data: AppData, id: string): { entry: LogEntry; title: string; /** Para leerlo en voz alta: «recuerdo del rango 3». */ of: string }[] {
  const { link, minor } = find(data, id);
  let rank = link?.base ?? minor?.past?.base ?? 1, level = 1;
  return data.log.filter((l) => (l.link === id && l.up) || l.minor === id || l.turn?.who === id).reverse().sort((a, b) => a.at - b.at).map((entry) => {
    const { turn } = entry;
    if (turn?.kind === 'invert') return { entry, title: 'Carta invertida', of: 'de la carta invertida' };
    if (turn?.kind === 'restore') return { entry, title: 'Carta derecha', of: 'de la carta derecha' };
    if (turn) {
      if (turn.rank) { if (turn.major) rank = turn.rank; else level = turn.rank; }
      return { entry, title: 'Nuevo arcano', of: 'del nuevo arcano' };
    }
    const title = entry.minor ? `Nivel ${(level = Math.min(5, level + 1))}` : `Rango ${(rank = Math.min(LINK_RANK, rank + 1))}`;
    return { entry, title, of: `del ${title.toLowerCase()}` };
  });
}
/** Solo para las pruebas: las tablas están completas. */
export const TABLES = { MAJOR, MINOR, ANY, size: CARDS.length };
