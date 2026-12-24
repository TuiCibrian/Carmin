import { Pressable, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { burst } from '../lib/shapes';
import { useStore } from '../lib/store';
import { THEMES } from '../lib/themes';
import { lookOf, useTheme } from './theme';
import { Txt } from './ui';

const STAR = burst(20, 21, 5, 8, 19);

/** Los cinco temas, cada uno pintado con sus propios colores y su letra. */
export function ThemePicker() {
  const { update } = useStore();
  const { theme: current } = useTheme();
  return (
    <>
      <Txt kind="heading">Tema</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tema" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {THEMES.map((t) => {
          const on = t.id === current.id;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="radio"
              accessibilityLabel={`${t.name}, ${t.game}`}
              accessibilityState={{ checked: on }}
              onPress={() => update((d) => ({ ...d, theme: t.id }))}
              style={({ pressed }) => ({ flexGrow: 1, flexBasis: '30%', minWidth: 100, padding: 3, backgroundColor: on ? current.onGround : 'transparent', opacity: pressed ? 0.6 : 1 })}>
              <View style={{ flex: 1, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4, backgroundColor: t.ground, borderWidth: 2, borderColor: t.C.line }}>
                <Svg width={40} height={40}><Polygon points={STAR} fill={t.id === 'sintonia' ? t.C.ink : t.star.fill} /></Svg>
                <Text style={[lookOf(t).type(17), { color: t.onGround }]}>{t.name}</Text>
                <Text style={{ fontSize: 12, color: t.onGroundDim }}>{t.game}{on ? ' ✓' : ''}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
