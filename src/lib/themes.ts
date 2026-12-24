/** Lo que cambia de un tema a otro. Las formas de cada uno se dibujan en components/skin.tsx. */
type Face = { face: string; text: string; line?: string; /** Color del recorte que asoma detrás. */ shadow?: string };
export type ButtonKind = 'main' | 'quiet' | 'light';
/** Dónde está un texto o un botón: directamente sobre la pantalla o dentro de una tarjeta. */
export type Surface = 'ground' | 'card';
export type ThemeId = 'mariposa' | 'espinas' | 'marea' | 'sintonia' | 'golpe';
export type Theme = {
  id: ThemeId;
  name: string;
  game: string;
  /** Letra de los títulos y nombres. `heavy` es la de los títulos de pantalla. */
  font: string;
  heavy: string;
  /** Para que se vea del tamaño de Anton, la letra original de Carmin. */
  scale: number;
  /** Alto de línea entre tamaño de letra. */
  lead: number;
  /** Ancho frente a Anton, medido en la propia letra; tira a lo alto para no cortar nombres. */
  wide: number;
  ground: string;
  onGround: string;
  onGroundDim: string;
  C: { bg: string; card: string; line: string; text: string; dim: string; accent: string; ink: string; gold: string; press: string };
  star: { fill: string; sun: string; base: string };
  tab: { bg: string; line: string; on: string; onText: string; off: string };
  statusBar: 'light' | 'dark';
  buttons: Record<Surface, Record<ButtonKind, Face>>;
};

const both = (set: Record<ButtonKind, Face>) => ({ ground: set, card: set });
const GOLD = '#FFC933';

export const THEMES: Theme[] = [
  {
    id: 'mariposa', name: 'Mariposa', game: 'Persona 1',
    font: 'Almendra', heavy: 'Almendra', scale: 1.1, lead: 1.32, wide: 1.16,
    ground: '#191621', onGround: '#F3F0F8', onGroundDim: '#BDB5CC',
    C: { bg: '#191621', card: '#282334', line: '#6A6180', text: '#F3F0F8', dim: '#BDB5CC', accent: '#6D4CB3', ink: '#191621', gold: GOLD, press: '#6D4CB3' },
    star: { fill: '#B79BF0', sun: '#F28C00', base: '#221D2E' },
    tab: { bg: '#282334', line: '#6A6180', on: '#6D4CB3', onText: '#F3F0F8', off: '#BDB5CC' },
    statusBar: 'light',
    buttons: both({ main: { face: '#6D4CB3', text: '#F3F0F8' }, quiet: { face: '#191621', text: '#F3F0F8', line: '#8A80A3' }, light: { face: '#F3F0F8', text: '#191621' } }),
  },
  {
    id: 'espinas', name: 'Espinas', game: 'Persona 2',
    font: 'MetalMania', heavy: 'MetalMania', scale: 1.2, lead: 1.26, wide: 0.94,
    ground: '#120805', onGround: '#F7E6D0', onGroundDim: '#D6BDA6',
    C: { bg: '#120805', card: '#1C0C06', line: '#7A3512', text: '#F7E6D0', dim: '#CDB199', accent: '#D9560F', ink: '#120805', gold: GOLD, press: '#7A3512' },
    star: { fill: '#E8640F', sun: GOLD, base: '#1C0C06' },
    tab: { bg: '#1C0C06', line: '#A8460F', on: '#D9560F', onText: '#120805', off: '#CDB199' },
    statusBar: 'light',
    buttons: both({ main: { face: '#D9560F', text: '#120805' }, quiet: { face: '#120805', text: '#F7E6D0', line: '#D9560F' }, light: { face: '#F7E6D0', text: '#120805' } }),
  },
  {
    id: 'marea', name: 'Marea', game: 'Persona 3',
    font: 'BarlowItalic', heavy: 'BarlowItalic', scale: 1.22, lead: 1.24, wide: 0.9,
    ground: '#051440', onGround: '#FFFFFF', onGroundDim: '#C6D9F8',
    C: { bg: '#051440', card: '#071B54', line: '#3563B8', text: '#FFFFFF', dim: '#B5CDF5', accent: '#38D3F5', ink: '#051440', gold: GOLD, press: '#0F4FC0' },
    star: { fill: '#38D3F5', sun: '#F28C00', base: '#071B54' },
    tab: { bg: '#051440', line: '#3563B8', on: '#38D3F5', onText: '#051440', off: '#B5CDF5' },
    statusBar: 'light',
    buttons: both({ main: { face: '#38D3F5', text: '#051440' }, quiet: { face: '#051440', text: '#FFFFFF', line: '#8FB4F0' }, light: { face: '#FFFFFF', text: '#051440' } }),
  },
  {
    id: 'sintonia', name: 'Sintonía', game: 'Persona 4',
    font: 'Passion', heavy: 'PassionBold', scale: 1.22, lead: 1.16, wide: 0.94,
    ground: '#FFCC00', onGround: '#241804', onGroundDim: '#4A3208',
    C: { bg: '#120B02', card: '#241804', line: '#6B5320', text: '#FFF8E1', dim: '#DCCB9F', accent: '#FFCC00', ink: '#241804', gold: GOLD, press: '#6B5320' },
    star: { fill: '#FFCC00', sun: '#F28C00', base: '#2F210A' },
    tab: { bg: '#241804', line: '#241804', on: '#FFCC00', onText: '#241804', off: '#DCCB9F' },
    statusBar: 'dark',
    buttons: {
      ground: { main: { face: '#241804', text: '#FFCC00' }, quiet: { face: '#FFCC00', text: '#241804', line: '#241804' }, light: { face: '#FFF8E1', text: '#241804' } },
      card: { main: { face: '#FFCC00', text: '#241804' }, quiet: { face: '#241804', text: '#FFF8E1', line: '#DCCB9F' }, light: { face: '#FFF8E1', text: '#241804' } },
    },
  },
  {
    id: 'golpe', name: 'Golpe', game: 'Persona 5',
    font: 'Anton', heavy: 'Anton', scale: 1, lead: 1.52, wide: 1.02,
    ground: '#120A0C', onGround: '#FFF6F2', onGroundDim: '#FFF6F2',
    C: { bg: '#120A0C', card: '#241418', line: '#5A303A', text: '#FFF6F2', dim: '#C9ACB0', accent: '#E0123A', ink: '#120A0C', gold: GOLD, press: '#B00D2D' },
    star: { fill: GOLD, sun: '#F28C00', base: '#241418' },
    tab: { bg: '#241418', line: '#5A303A', on: '#E0123A', onText: '#FFF6F2', off: '#C9ACB0' },
    statusBar: 'light',
    buttons: {
      ground: { main: { face: '#120A0C', text: '#FFF6F2', shadow: '#FFF6F2' }, quiet: { face: '#8E0822', text: '#FFF6F2' }, light: { face: '#FFF6F2', text: '#120A0C', shadow: '#120A0C' } },
      card: { main: { face: '#E0123A', text: '#FFF6F2', shadow: '#120A0C' }, quiet: { face: '#120A0C', text: '#FFF6F2', line: '#8C5560' }, light: { face: '#FFF6F2', text: '#120A0C', shadow: '#120A0C' } },
    },
  },
];

export const DEFAULT_THEME: ThemeId = 'golpe';
/** Sin tema guardado, o con uno que esta versión no conoce, el de siempre. */
export function themeFor(id?: string): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!;
}
