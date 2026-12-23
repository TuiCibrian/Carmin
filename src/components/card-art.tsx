import { Image, Text, View, type ImageSourcePropType } from 'react-native';
import { photoUri } from '../lib/photos';
import type { Arcana } from '../lib/tarot';
import { C, DISPLAY } from './ui';

// El tamaño va explícito: si no, la imagen usa el suyo natural y se sale del marco.
const FILL = { position: 'absolute', width: '100%', height: '100%' } as const;
const RATIO = 0.58; // ancho entre alto de una carta Rider-Waite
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

/** La carta de un arcano: tu imagen, la original del Rider-Waite o, si es inventado, su número. */
export function ArcanaCard({ arcana, width, color = C.text }: { arcana: Arcana; width: number; color?: string }) {
  const own = arcana.photo ? photoUri(arcana.photo) : null;
  const source = own ? { uri: own } : ART[arcana.id];
  return (
    <View accessible accessibilityLabel={`Carta ${arcana.name}`} style={{ width, height: width / RATIO, borderWidth: 3, borderColor: color, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
      {source ? (
        <Image source={source} resizeMode="cover" style={FILL} />
      ) : (
        <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: C.text, fontFamily: DISPLAY, fontSize: width * 0.4, lineHeight: width * 0.62 }}>{arcana.number || '★'}</Text>
      )}
    </View>
  );
}

/** La foto de una persona, o su inicial si no tiene. */
export function Portrait({ name, photo, size, color = C.text }: { name: string; photo?: string; size: number; color?: string }) {
  const uri = photo ? photoUri(photo) : null;
  return (
    <View accessible accessibilityLabel={uri ? `Foto de ${name}` : `${name}, sin foto`} style={{ width: size, height: size, borderWidth: 3, borderColor: color, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      {uri ? (
        <Image source={{ uri }} resizeMode="cover" style={FILL} />
      ) : (
        <Text style={{ color, fontFamily: DISPLAY, fontSize: size * 0.45, lineHeight: size * 0.7 }}>{[...name.trim()][0]?.toUpperCase() ?? '?'}</Text>
      )}
    </View>
  );
}
