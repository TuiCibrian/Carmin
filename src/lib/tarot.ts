/** Un arcano de la baraja. Los de fábrica son editables y se pueden inventar otros. */
export type Arcana = { id: string; number: string; name: string; meaning: string; /** Lo que significa boca abajo, si lo has escrito tú. */ reversed?: string; /** Imagen propia; sin ella, los de fábrica muestran su carta. */ photo?: string };

const MAJOR: [string, string, string][] = [
  ['0', 'El Loco', 'Comienzos y libertad'],
  ['I', 'El Mago', 'Voluntad y talento'],
  ['II', 'La Sacerdotisa', 'Intuición y secretos'],
  ['III', 'La Emperatriz', 'Cuidado y abundancia'],
  ['IV', 'El Emperador', 'Orden y protección'],
  ['V', 'El Hierofante', 'Consejo y tradición'],
  ['VI', 'Los Enamorados', 'Amor y elecciones'],
  ['VII', 'El Carro', 'Impulso y victoria'],
  ['VIII', 'La Fuerza', 'Valor y paciencia'],
  ['IX', 'El Ermitaño', 'Búsqueda interior'],
  ['X', 'La Rueda de la Fortuna', 'Azar y cambios'],
  ['XI', 'La Justicia', 'Verdad y equilibrio'],
  ['XII', 'El Colgado', 'Pausa y otra mirada'],
  ['XIII', 'La Muerte', 'Finales que transforman'],
  ['XIV', 'La Templanza', 'Calma y armonía'],
  ['XV', 'El Diablo', 'Deseo y tentación'],
  ['XVI', 'La Torre', 'Ruptura y revelación'],
  ['XVII', 'La Estrella', 'Esperanza'],
  ['XVIII', 'La Luna', 'Sueños y miedos'],
  ['XIX', 'El Sol', 'Alegría y éxito'],
  ['XX', 'El Juicio', 'Despertar y perdón'],
  ['XXI', 'El Mundo', 'Plenitud'],
];

/** Los 22 arcanos mayores del Rider-Waite. */
export const DECK: Arcana[] = MAJOR.map(([number, name, meaning], i) => ({ id: `rw${i}`, number, name, meaning }));
