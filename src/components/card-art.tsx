import { Image, Text, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { photoUri } from '../lib/photos';
import type { Arcana } from '../lib/tarot';
import { PORTRAIT, Shape } from './skin';
import { useTheme } from './theme';

// El tamaño va explícito: si no, la imagen usa el suyo natural y se sale del marco.
export const FILL = { position: 'absolute', width: '100%', height: '100%' } as const;
export const RATIO = 0.58; // ancho entre alto de una carta Rider-Waite
const ART: Record<string, ImageSourcePropType> = {
  rw0: require('../../assets/tarot/00.jpg'), rw1: require('../../assets/tarot/01.jpg'), rw2: require('../../assets/tarot/02.jpg'),
  rw3: require('../../assets/tarot/03.jpg'), rw4: require('../../assets/tarot/04.jpg'), rw5: require('../../assets/tarot/05.jpg'),
  rw6: require('../../assets/tarot/06.jpg'), rw7: require('../../assets/tarot/07.jpg'), rw8: require('../../assets/tarot/08.jpg'),
  rw9: require('../../assets/tarot/09.jpg'), rw10: require('../../assets/tarot/10.jpg'), rw11: require('../../assets/tarot/11.jpg'),
  rw12: require('../../assets/tarot/12.jpg'), rw13: require('../../assets/tarot/13.jpg'), rw14: require('../../assets/tarot/14.jpg'),
  rw15: require('../../assets/tarot/15.jpg'), rw16: require('../../assets/tarot/16.jpg'), rw17: require('../../assets/tarot/17.jpg'),
  rw18: require('../../assets/tarot/18.jpg'), rw19: require('../../assets/tarot/19.jpg'), rw20: require('../../assets/tarot/20.jpg'),
  rw21: require('../../assets/tarot/21.jpg'),
};

/** La imagen de un arcano, si la tiene: la tuya o la original. */
function arcanaImage(arcana: Arcana): ImageSourcePropType | undefined {
  const own = arcana.photo ? photoUri(arcana.photo) : null;
  return own ? { uri: own } : ART[arcana.id];
}

/** La carta de un arcano: tu imagen, la original del Rider-Waite o, si es inventado, su número. */
export function ArcanaCard({ arcana, width, color, reversed }: { arcana: Arcana; width: number; color?: string; reversed?: boolean }) {
  const { theme, C, type } = useTheme();
  const source = arcanaImage(arcana);
  return (
    <View accessible accessibilityLabel={`Carta ${arcana.name}${reversed ? ', invertida' : ''}`} style={{ transform: [{ rotate: reversed ? '180deg' : '0deg' }], width, height: width / RATIO, borderWidth: 3, borderColor: color ?? C.text, borderRadius: theme.id === 'sintonia' ? width * 0.12 : 0, overflow: 'hidden', backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
      {source ? (
        <Image source={source} resizeMode="cover" style={FILL} />
      ) : (
        <Text adjustsFontSizeToFit numberOfLines={1} style={[type((width * 0.4) / theme.scale), { color: theme.buttons.card.main.text }]}>{arcana.number || '★'}</Text>
      )}
    </View>
  );
}

/** El Universo: sin dibujo, solo la luz que sale de donde estaría. */
export function UniverseCard({ width }: { width: number }) {
  const { theme, C, type } = useTheme();
  const height = width / RATIO;
  return (
    <View accessible accessibilityLabel="Carta El Universo" style={{ width, height, borderWidth: 3, borderColor: C.gold, borderRadius: theme.id === 'sintonia' ? width * 0.12 : 0, backgroundColor: '#FBF3DC', alignItems: 'center', justifyContent: 'space-between', paddingVertical: width * 0.02 }}>
      <Text style={[type((width * 0.2) / theme.scale), { color: '#1A1206' }]}>∞</Text>
      <View style={{ flex: 1, alignSelf: 'stretch', marginHorizontal: width * 0.07, borderWidth: 1.5, borderColor: '#1A1206' }}>
        <Svg width="100%" height="100%" viewBox="0 0 100 150" preserveAspectRatio="none">
          <Defs><RadialGradient id="luz" cx="50%" cy="50%" r="75%"><Stop offset="0" stopColor="#FFFFFF" /><Stop offset="0.45" stopColor="#FFF9DF" /><Stop offset="1" stopColor="#FFD75E" /></RadialGradient></Defs>
          <Rect width={100} height={150} fill="url(#luz)" />
        </Svg>
      </View>
      <Text numberOfLines={1} style={[type((width * 0.095) / theme.scale), { color: '#1A1206' }]}>EL UNIVERSO</Text>
    </View>
  );
}

/** La foto de una persona, o su inicial si no tiene. */
export function Portrait({ name, photo, size, color }: { name: string; photo?: string; size: number; color?: string }) {
  const { theme, C, type } = useTheme();
  const uri = photo ? photoUri(photo) : null;
  const tint = color ?? C.text;
  const { round, inset, turn, draw } = PORTRAIT[theme.id];
  const inner = size * (1 - 2 * inset);
  return (
    <View accessible accessibilityLabel={!name.trim() ? (uri ? 'Tu foto' : 'Sin foto') : uri ? `Foto de ${name}` : `${name}, sin foto`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${turn}deg` }] }}>
      <Shape draw={draw(tint)} />
      <View style={{ width: inner, height: inner, borderRadius: inner * round, overflow: 'hidden', backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        {uri ? (
          <Image source={{ uri }} resizeMode="cover" style={FILL} />
        ) : (
          <Text style={[type((size * 0.42) / theme.scale), { color: tint }]}>{[...name.trim()][0]?.toUpperCase() ?? '?'}</Text>
        )}
      </View>
    </View>
  );
}
