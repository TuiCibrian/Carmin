import { router } from 'expo-router';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { fitSize } from '../lib/fit';
import type { ButtonKind } from '../lib/themes';
import { Glow } from './effects';
import { BADGE, BAR, FACE, GROUND, Shape, SLAB, TV_BARS } from './skin';
import { OnSurface, ScrollerContext, useSurface, useTheme, type Scroller } from './theme';

/** Un texto del tema. Su color depende de si va sobre la pantalla o dentro de una tarjeta. */
export function Txt({ kind = 'text', style, ...rest }: TextProps & { kind?: 'text' | 'dim' | 'name' | 'heading' }) {
  const { theme, C, ui } = useTheme();
  const card = useSurface() === 'card';
  const color = kind === 'dim' ? (card ? C.dim : theme.onGroundDim) : card ? C.text : theme.onGround;
  return <Text {...rest} style={[ui[kind], { color }, style]} />;
}

/** Tarjeta: el fondo tiene la forma del tema y el contenido queda recto. */
export function Slab({ children, edge, style, pressed }: { children: ReactNode; edge?: string; style?: StyleProp<ViewStyle>; pressed?: boolean }) {
  const { theme } = useTheme();
  const id = useId();
  // Cada tarjeta conserva siempre el mismo recorte.
  const variant = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const { bleed, draw } = SLAB[theme.id];
  return (
    <View style={[{ marginHorizontal: 4 }, style]}>
      <Shape bleed={bleed} draw={draw(theme, { edge, pressed, variant })} />
      <OnSurface surface="card">{children}</OnSurface>
    </View>
  );
}

/** Rótulo con la forma de los botones del tema. */
export function Plate({ face, children, style }: { face: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  const { bleed, draw } = FACE[theme.id];
  return (
    <View style={[{ paddingHorizontal: 26, paddingVertical: 6 }, style]}>
      <Shape bleed={bleed} draw={draw({ face })} />
      {children}
    </View>
  );
}

export function Bar({ value, color, height = 10, track }: { value: number; color: string; height?: number; track?: string }) {
  const { theme, C } = useTheme();
  return <View style={{ height }}><Shape draw={BAR[theme.id](Math.min(1, Math.max(0, value)), color, track ?? C.bg)} /></View>;
}

/** El brillo se ve; esto es para quien usa lector de pantalla. */
export const GLOW_WORD = { on: 'brilla', fading: 'se está apagando', off: 'sin brillo' } as const;
/** El número de un rango dentro del marco del tema. */
export function Badge({ rank, color, label, glow }: { rank: number; color: string; label: string; glow?: 'on' | 'fading' | 'off' | null }) {
  const { theme, type } = useTheme();
  const { ink, size, draw } = BADGE[theme.id];
  const text = type(Math.round((rank > 9 ? size * 0.8 : size) / theme.scale), true);
  return (
    <View accessible accessibilityLabel={`${label}${glow ? `, ${GLOW_WORD[glow]}` : ''}`}>
      <Glow level={glow} color={color} width={64} height={64}>
        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={64} height={64} viewBox="0 0 64 64" style={{ position: 'absolute' }}>{draw(color)}</Svg>
          <Text style={[text, { color: ink ? theme.C.ink : color }]}>{rank}</Text>
        </View>
      </Glow>
    </View>
  );
}

/** Vuelve atrás; si la pantalla se abrió directamente, va al inicio. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

const TILES = [['#FFF6F2', '#120A0C', -5, 0], ['#120A0C', '#FFF6F2', 4, 3], ['#FFF6F2', '#E0123A', -2, -2], ['#120A0C', '#FFF6F2', -5, 2], ['#FFF6F2', '#120A0C', 5, -1], ['#120A0C', '#FFC933', -3, 2]] as const;
/** Letras recortadas de revista, cada una con su papel. Solo para palabras cortas de la propia app. */
export function Collage({ text, size }: { text: string; size: number }) {
  const { type } = useTheme();
  const letters = [...text];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {letters.map((c, i) => {
        if (c === ' ') return <View key={i} style={{ width: size * 0.22 }} />;
        const k = letters.slice(0, i).filter((x) => x !== ' ').length;
        const [paper, ink, turn, down] = TILES[k % TILES.length];
        return (
          <View key={i} style={{ backgroundColor: paper, paddingHorizontal: size * 0.12, transform: [{ translateY: down }, { rotate: `${turn}deg` }] }}>
            <Text style={[type(k % 3 === 2 ? size * 1.14 : size), { color: ink }]}>{k % 4 === 3 ? c.toLowerCase() : c.toUpperCase()}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Título de pantalla. `own`: lo has escrito tú, así que puede ser largo y va siempre legible. */
function Title({ text, own }: { text: string; own?: boolean }) {
  const { theme, C, type } = useTheme();
  const long = text.length > 14;
  const words = (size: number, color: string) => <Text accessibilityRole="header" style={[type(long ? size * 0.72 : size, true), { color }]}>{text}</Text>;
  switch (theme.id) {
    case 'mariposa':
      return <Plate face="#CFCAD9" style={{ alignSelf: 'center', paddingHorizontal: 32, marginBottom: 6 }}>{words(30, C.ink)}</Plate>;
    case 'espinas':
      return <Plate face={C.accent} style={{ alignSelf: 'flex-start', paddingHorizontal: 32, paddingVertical: 10, marginLeft: -2, marginBottom: 6 }}>{words(34, C.ink)}</Plate>;
    case 'marea':
      return (
        <View style={{ alignSelf: 'flex-start', paddingRight: 28, marginBottom: 4 }}>
          <View style={{ position: 'absolute', left: -40, right: 0, bottom: 9, height: 20, backgroundColor: '#0F6FE0', transform: [{ skewX: '-18deg' }] }} />
          {words(44, theme.onGround)}
        </View>
      );
    case 'sintonia':
      return (
        <View style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
          {words(44, theme.onGround)}
          <View style={{ flexDirection: 'row', height: 8 }}>{TV_BARS.map((c) => <View key={c} style={{ flex: 1, backgroundColor: c }} />)}</View>
        </View>
      );
    case 'golpe':
      return own || long ? (
        <Plate face={C.ink} style={{ alignSelf: 'flex-start', paddingVertical: 2, marginBottom: 8, transform: [{ rotate: '-2deg' }] }}>{words(36, C.text)}</Plate>
      ) : (
        <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ alignSelf: 'flex-start', marginBottom: 10, transform: [{ rotate: '-3deg' }] }}><Collage text={text} size={text.length > 8 ? 30 : 44} /></View>
      );
  }
}

export function Screen({ title, own, back, action, onNearEnd, children }: { title: string; own?: boolean; back?: boolean | (() => void); /** Botón de la esquina superior derecha. */ action?: ReactNode; /** Se acerca el final de la página: hora de añadir más, si hay. */ onNearEnd?: () => void; children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  const { theme, ui } = useTheme();
  const Ground = GROUND[theme.id];
  const scroller = useRef<Scroller>({ list: null, y: 0 });
  // Con dos pantallas de margen, lo nuevo ya está dibujado al llegar.
  const { height } = useWindowDimensions();
  const reach = (content: number) => { if (content - scroller.current.y < height * 3) onNearEnd?.(); };
  return (
    <View style={{ flex: 1, backgroundColor: theme.ground }}>
      <Ground />
      <ScrollView ref={(list) => { scroller.current.list = list; }} onScroll={({ nativeEvent: e }) => { scroller.current.y = e.contentOffset.y; reach(e.contentSize.height); }} onContentSizeChange={(_, h) => reach(h)} scrollEventThrottle={64} contentContainerStyle={[ui.screen, { paddingTop: top + 18 }]} keyboardShouldPersistTaps="handled">
        {back && <View style={ui.row}><Button quiet label="‹ Volver" accessibilityLabel="Volver" onPress={back === true ? goBack : back} /></View>}
        <Title text={title} own={own} />
        {action && <View style={{ position: 'absolute', top: top + 18, right: 20 }}><ScrollerContext value={scroller}>{action}</ScrollerContext></View>}
        <ScrollerContext value={scroller}>{children}</ScrollerContext>
      </ScrollView>
    </View>
  );
}

export function Button({ label, accessibilityLabel, onPress, disabled, quiet, light, selected }: { label: string; accessibilityLabel?: string; onPress: () => void; disabled?: boolean; quiet?: boolean; light?: boolean; selected?: boolean }) {
  const { theme, type } = useTheme();
  const kind: ButtonKind = light ? 'light' : quiet ? 'quiet' : 'main';
  const look = theme.buttons[useSurface()][kind];
  const { bleed, draw } = FACE[theme.id];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [{ minHeight: 46, minWidth: 46, paddingHorizontal: 18, marginHorizontal: 4, alignItems: 'center', justifyContent: 'center' }, (pressed || disabled) && { opacity: 0.45 }]}>
      <Shape bleed={bleed} draw={draw(look)} />
      <Text style={[type(16), { color: look.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Pide un segundo toque antes de ejecutar algo que borra datos. */
export function ConfirmButton({ label, confirm = 'Sí, borrar', onConfirm }: { label: string; confirm?: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const { ui } = useTheme();
  return armed ? (
    <View style={ui.row}>
      <Button label={confirm} onPress={() => { setArmed(false); onConfirm(); }} />
      <Button quiet label="Cancelar" onPress={() => setArmed(false)} />
    </View>
  ) : (
    <View style={ui.row}>
      <Button quiet label={label} onPress={() => setArmed(true)} />
    </View>
  );
}

/** Una línea de título que encoge hasta caber en `width`, sea cual sea la letra del tema. */
export function FitText({ text, width, max, color, header }: { text: string; width: number; max: number; color: string; header?: boolean }) {
  const { theme, type } = useTheme();
  const size = fitSize(text, width / (theme.wide * theme.scale), max, 12);
  return <Text numberOfLines={1} accessibilityRole={header ? 'header' : undefined} style={[type(size), { color, textAlign: 'center' }]}>{text}</Text>;
}
