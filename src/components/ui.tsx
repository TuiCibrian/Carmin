import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';

export const C = { bg: '#120A0C', card: '#241418', line: '#5A303A', text: '#FFF6F2', dim: '#C9ACB0', accent: '#E0123A', ink: '#120A0C', gold: '#FFC933' };
export const DISPLAY = 'Anton';

/** Panel inclinado: el fondo se tuerce, el contenido queda recto. */
export function Slab({ children, color = C.card, edge, style, pressed, tall }: { children: ReactNode; color?: string; edge?: string; /** Formularios largos: casi recto, para que el borde no pise el texto. */ tall?: boolean; style?: StyleProp<ViewStyle>; pressed?: boolean }) {
  return (
    <View style={[{ marginHorizontal: 4 }, style]}>
      <View style={[StyleSheet.absoluteFill, tall ? ui.skewLess : ui.skew, { backgroundColor: pressed ? C.accent : color, borderLeftWidth: edge ? 7 : 0, borderLeftColor: edge }]} />
      {children}
    </View>
  );
}

/** Vuelve atrás; si la pantalla se abrió directamente, va al inicio. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Screen({ title, back, children }: { title: string; back?: boolean | (() => void); children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 200" preserveAspectRatio="none" pointerEvents="none">
        <Polygon points="62,0 100,0 100,46" fill="#3A0A17" />
        <Polygon points="0,128 0,200 58,200" fill="#1D0F13" />
      </Svg>
      <ScrollView contentContainerStyle={[ui.screen, { paddingTop: top + 18 }]} keyboardShouldPersistTaps="handled">
        {back && <View style={ui.row}><Button quiet label="‹ Volver" accessibilityLabel="Volver" onPress={back === true ? goBack : back} /></View>}
        <View style={ui.banner}>
          <View style={ui.bannerShadow} />
          <View style={ui.bannerFace} />
          <Text accessibilityRole="header" style={ui.title}>{title}</Text>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

export function Button({ label, accessibilityLabel, onPress, disabled, quiet, light, selected }: { label: string; accessibilityLabel?: string; onPress: () => void; disabled?: boolean; quiet?: boolean; light?: boolean; selected?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [ui.button, (pressed || disabled) && { opacity: 0.45 }]}>
      <View style={[StyleSheet.absoluteFill, ui.skewMore, quiet ? ui.quiet : { backgroundColor: light ? C.text : C.accent }]} />
      <Text style={[ui.buttonText, light && { color: C.ink }]}>{label}</Text>
    </Pressable>
  );
}

/** Pide un segundo toque antes de ejecutar algo que borra datos. */
export function ConfirmButton({ label, confirm = 'Sí, borrar', onConfirm }: { label: string; confirm?: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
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

export const ui = StyleSheet.create({
  screen: { padding: 20, paddingBottom: 40, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  skew: { transform: [{ skewX: '-4deg' }] },
  skewLess: { transform: [{ skewX: '-0.8deg' }] },
  skewMore: { transform: [{ skewX: '-12deg' }] },
  banner: { alignSelf: 'flex-start', paddingHorizontal: 22, paddingVertical: 4, marginLeft: 6, marginBottom: 12, transform: [{ rotate: '-3deg' }] },
  bannerFace: { ...StyleSheet.absoluteFill, backgroundColor: C.accent, transform: [{ skewX: '-14deg' }] },
  bannerShadow: { ...StyleSheet.absoluteFill, left: 7, top: 7, right: -7, bottom: -7, backgroundColor: C.text, transform: [{ skewX: '-14deg' }] },
  title: { color: C.text, fontFamily: DISPLAY, fontSize: 38, lineHeight: 56, textTransform: 'uppercase' },
  heading: { color: C.text, fontFamily: DISPLAY, fontSize: 24, lineHeight: 36, marginTop: 10, textTransform: 'uppercase' },
  card: { paddingVertical: 14, paddingHorizontal: 20, gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  text: { color: C.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  name: { color: C.text, fontFamily: DISPLAY, fontSize: 20, lineHeight: 30, flexShrink: 1 },
  dim: { color: C.dim, fontSize: 14 },
  // «relative» evita que en web el fondo inclinado tape el campo.
  input: { position: 'relative', color: C.text, fontSize: 16, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, minHeight: 46, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  button: { minHeight: 46, minWidth: 46, paddingHorizontal: 18, marginHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  quiet: { borderWidth: 1.5, borderColor: C.line },
  buttonText: { color: C.text, fontFamily: DISPLAY, fontSize: 16, lineHeight: 24 },
});
