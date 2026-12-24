import { createContext, use, useEffect, type ReactNode, type RefObject } from 'react';
import { Platform, StyleSheet, type ScrollViewInstance } from 'react-native';
import { useAppIcon } from '../lib/app-icon';
import { useStore } from '../lib/store';
import { themeFor, type Surface, type Theme } from '../lib/themes';

/** Letra de título al tamaño pedido, en unidades de Anton: cada tema la ajusta a la suya. */
const display = (t: Theme, size: number, heavy = false) => {
  const fontSize = Math.round(size * t.scale);
  return { fontFamily: heavy ? t.heavy : t.font, fontSize, lineHeight: Math.ceil(fontSize * t.lead) };
};

const styles = (t: Theme) =>
  StyleSheet.create({
    screen: { padding: 20, paddingBottom: 40, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
    card: { paddingVertical: 14, paddingHorizontal: 20, gap: 8 },
    row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    text: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
    dim: { fontSize: 14 },
    name: { ...display(t, 20), flexShrink: 1 },
    heading: { ...display(t, 24), marginTop: 10, textTransform: 'uppercase' },
    // «relative» evita que en web el fondo de la tarjeta tape el campo.
    input: { position: 'relative', color: t.C.text, fontSize: 16, backgroundColor: t.C.bg, borderWidth: 1, borderColor: t.C.line, paddingHorizontal: 12, minHeight: 46, flexGrow: 1, flexShrink: 1, minWidth: 0 },
    area: { minHeight: 80, paddingVertical: 10, textAlignVertical: 'top' },
  });

const make = (theme: Theme) => ({ theme, C: theme.C, ui: styles(theme), type: (size: number, heavy?: boolean) => display(theme, size, heavy) });
type Look = ReturnType<typeof make>;
const cache = new Map<string, Look>();
/** Los estilos de cada tema se crean una sola vez. */
export function lookOf(theme: Theme): Look {
  const known = cache.get(theme.id) ?? make(theme);
  cache.set(theme.id, known);
  return known;
}

const ThemeContext = createContext<Look>(lookOf(themeFor()));
export const useTheme = () => use(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { data } = useStore();
  const theme = themeFor(data.theme);
  useAppIcon(theme.id);
  // En la web, lo que asoma al estirar la página y la barra del navegador también son del tema.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.backgroundColor = theme.ground;
    document.body.style.backgroundColor = theme.ground;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.ground);
  }, [theme]);
  return <ThemeContext value={lookOf(theme)}>{children}</ThemeContext>;
}

/** La lista desplazable de una pantalla y por dónde va: el tutorial la mueve para señalar lo que no se ve. */
export type Scroller = { list: ScrollViewInstance | null; y: number };
export const ScrollerContext = createContext<RefObject<Scroller> | null>(null);

const SurfaceContext = createContext<Surface>('ground');
export const useSurface = () => use(SurfaceContext);
export const OnSurface = ({ surface, children }: { surface: Surface; children: ReactNode }) => <SurfaceContext value={surface}>{children}</SurfaceContext>;
