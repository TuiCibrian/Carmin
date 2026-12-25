import { Image, View, type ImageSourcePropType } from 'react-native';
import Svg, { G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { allSuits, cardName, CARDS, readCard, SYMBOLS, type Suit } from '../lib/minor';
import { photoUri } from '../lib/photos';
import { useStore } from '../lib/store';
import { FILL, RATIO } from './card-art';
import { useTheme } from './theme';

const ART: Record<string, ImageSourcePropType> = {
  'bastos-1': require('../../assets/tarot/bastos-01.jpg'), 'bastos-2': require('../../assets/tarot/bastos-02.jpg'), 'bastos-3': require('../../assets/tarot/bastos-03.jpg'),
  'bastos-4': require('../../assets/tarot/bastos-04.jpg'), 'bastos-5': require('../../assets/tarot/bastos-05.jpg'), 'bastos-6': require('../../assets/tarot/bastos-06.jpg'),
  'bastos-7': require('../../assets/tarot/bastos-07.jpg'), 'bastos-8': require('../../assets/tarot/bastos-08.jpg'), 'bastos-9': require('../../assets/tarot/bastos-09.jpg'),
  'bastos-10': require('../../assets/tarot/bastos-10.jpg'), 'bastos-11': require('../../assets/tarot/bastos-11.jpg'), 'bastos-12': require('../../assets/tarot/bastos-12.jpg'),
  'bastos-13': require('../../assets/tarot/bastos-13.jpg'), 'bastos-14': require('../../assets/tarot/bastos-14.jpg'),
  'copas-1': require('../../assets/tarot/copas-01.jpg'), 'copas-2': require('../../assets/tarot/copas-02.jpg'), 'copas-3': require('../../assets/tarot/copas-03.jpg'),
  'copas-4': require('../../assets/tarot/copas-04.jpg'), 'copas-5': require('../../assets/tarot/copas-05.jpg'), 'copas-6': require('../../assets/tarot/copas-06.jpg'),
  'copas-7': require('../../assets/tarot/copas-07.jpg'), 'copas-8': require('../../assets/tarot/copas-08.jpg'), 'copas-9': require('../../assets/tarot/copas-09.jpg'),
  'copas-10': require('../../assets/tarot/copas-10.jpg'), 'copas-11': require('../../assets/tarot/copas-11.jpg'), 'copas-12': require('../../assets/tarot/copas-12.jpg'),
  'copas-13': require('../../assets/tarot/copas-13.jpg'), 'copas-14': require('../../assets/tarot/copas-14.jpg'),
  'espadas-1': require('../../assets/tarot/espadas-01.jpg'), 'espadas-2': require('../../assets/tarot/espadas-02.jpg'), 'espadas-3': require('../../assets/tarot/espadas-03.jpg'),
  'espadas-4': require('../../assets/tarot/espadas-04.jpg'), 'espadas-5': require('../../assets/tarot/espadas-05.jpg'), 'espadas-6': require('../../assets/tarot/espadas-06.jpg'),
  'espadas-7': require('../../assets/tarot/espadas-07.jpg'), 'espadas-8': require('../../assets/tarot/espadas-08.jpg'), 'espadas-9': require('../../assets/tarot/espadas-09.jpg'),
  'espadas-10': require('../../assets/tarot/espadas-10.jpg'), 'espadas-11': require('../../assets/tarot/espadas-11.jpg'), 'espadas-12': require('../../assets/tarot/espadas-12.jpg'),
  'espadas-13': require('../../assets/tarot/espadas-13.jpg'), 'espadas-14': require('../../assets/tarot/espadas-14.jpg'),
  'oros-1': require('../../assets/tarot/oros-01.jpg'), 'oros-2': require('../../assets/tarot/oros-02.jpg'), 'oros-3': require('../../assets/tarot/oros-03.jpg'),
  'oros-4': require('../../assets/tarot/oros-04.jpg'), 'oros-5': require('../../assets/tarot/oros-05.jpg'), 'oros-6': require('../../assets/tarot/oros-06.jpg'),
  'oros-7': require('../../assets/tarot/oros-07.jpg'), 'oros-8': require('../../assets/tarot/oros-08.jpg'), 'oros-9': require('../../assets/tarot/oros-09.jpg'),
  'oros-10': require('../../assets/tarot/oros-10.jpg'), 'oros-11': require('../../assets/tarot/oros-11.jpg'), 'oros-12': require('../../assets/tarot/oros-12.jpg'),
  'oros-13': require('../../assets/tarot/oros-13.jpg'), 'oros-14': require('../../assets/tarot/oros-14.jpg'),
};

const INK = '#1A1206', PAPER = '#F1E6C9';
const ROMAN = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const L = 32, M = 50, R = 68;
/** Dónde va cada símbolo de la carta, del as al 10, en un lienzo de 100 × 172. */
const PIPS: [number, number][][] = [
  [[M, 84]],
  [[M, 58], [M, 114]],
  [[M, 48], [M, 86], [M, 124]],
  [[L, 60], [R, 60], [L, 112], [R, 112]],
  [[L, 56], [R, 56], [M, 86], [L, 116], [R, 116]],
  [[L, 50], [R, 50], [L, 86], [R, 86], [L, 122], [R, 122]],
  [[L, 50], [R, 50], [M, 68], [L, 86], [R, 86], [L, 122], [R, 122]],
  [[L, 50], [R, 50], [M, 68], [L, 86], [R, 86], [M, 104], [L, 122], [R, 122]],
  [[L, 44], [R, 44], [L, 72], [R, 72], [M, 86], [L, 100], [R, 100], [L, 128], [R, 128]],
  [[L, 44], [R, 44], [M, 58], [L, 72], [R, 72], [L, 100], [R, 100], [M, 114], [L, 128], [R, 128]],
];
const SIZES = [56, 34, 30, 28, 26, 25, 21, 21, 19, 19];
/** Lo que distingue a las cuatro figuras, por encima del símbolo. */
const COURT = [
  'M40 50Q50 36 62 46L78 38L66 54H40Z', // gorro con pluma
  'M50 30L56 44H70L59 53L63 66L50 58L37 66L41 53L30 44H44Z', // insignia
  'M32 60V44L41 52L50 38L59 52L68 44V60Z', // corona de tres puntas
  'M28 60V40L37 50L43 36L50 48L57 36L63 50L72 40V60Z M28 63H72V67H28Z', // corona de cinco, con aro
];

function Symbol({ suit, x, y, size }: { suit: Suit; x: number; y: number; size: number }) {
  return (
    <G transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 20})`}>
      <Path d={(SYMBOLS[suit.symbol] ?? SYMBOLS.estrella).d} fill={suit.color} fillRule="evenodd" stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
    </G>
  );
}

/** Carta de un palo inventado: su símbolo repetido o, en las figuras, uno grande con su insignia. */
function DrawnCard({ suit, n }: { suit: Suit; n: number }) {
  const court = n - 11;
  const foot = n === 1 || court >= 0;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 172" preserveAspectRatio="none">
      <Rect width={100} height={172} fill={PAPER} />
      <Rect x={6} y={6} width={88} height={160} fill={suit.color} fillOpacity={0.16} stroke={INK} strokeWidth={1.6} />
      {court === 3 && <Rect x={10} y={10} width={80} height={152} fill="none" stroke={INK} strokeWidth={0.8} />}
      {court >= 0 ? (
        <><Path d={COURT[court]} fill={PAPER} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" /><Symbol suit={suit} x={M} y={104} size={58} /></>
      ) : (
        PIPS[n - 1].map(([x, y]) => <Symbol key={`${x} ${y}`} suit={suit} x={x} y={y} size={SIZES[n - 1]} />)
      )}
      {foot ? <SvgText x={M} y={159} fill={INK} fontFamily="InstrumentSerif" fontSize={15} textAnchor="middle">{CARDS[n - 1].toUpperCase()}</SvgText>
        : <SvgText x={M} y={24} fill={INK} fontFamily="InstrumentSerif" fontSize={16} textAnchor="middle">{ROMAN[n - 1]}</SvgText>}
    </Svg>
  );
}

/** El símbolo de un palo, suelto. */
export function SuitSymbol({ symbol, color, size }: { symbol: string; color: string; size: number }) {
  return <Svg width={size} height={size} viewBox="-1 -1 22 22"><Path d={(SYMBOLS[symbol] ?? SYMBOLS.estrella).d} fill={color} fillRule="evenodd" /></Svg>;
}

/** La carta de un arcano menor: tu foto, la del Rider-Waite o la dibujada para un palo inventado. */
export function MinorCard({ card, width, color, reversed }: { card: string; width: number; color?: string; reversed?: boolean }) {
  const { theme, C } = useTheme();
  const { data } = useStore();
  const own = data.cardPhotos[card] ? photoUri(data.cardPhotos[card]) : null;
  const source = own ? { uri: own } : ART[card];
  const read = readCard(allSuits(data), card);
  return (
    <View accessible accessibilityLabel={`Carta ${cardName(data, card)}${reversed ? ', invertida' : ''}`} style={{ transform: [{ rotate: reversed ? '180deg' : '0deg' }], width, height: width / RATIO, borderWidth: 3, borderColor: color ?? C.text, borderRadius: theme.id === 'sintonia' ? width * 0.12 : 0, overflow: 'hidden', backgroundColor: PAPER }}>
      {source ? <Image source={source} resizeMode="cover" style={FILL} /> : read && <DrawnCard suit={read.suit} n={read.n} />}
    </View>
  );
}
