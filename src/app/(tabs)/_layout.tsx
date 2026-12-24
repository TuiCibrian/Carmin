import { Tabs } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../components/theme';
import { fitSize } from '../../lib/fit';

const TABS = [
  { name: 'index', title: 'Perfil', d: 'M12 2.5l2.8 6.2 6.7.7-5 4.5 1.4 6.6-5.9-3.4-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z' },
  { name: 'registrar', title: 'Registrar', d: 'M12 4v16M4 12h16' },
  { name: 'links', title: 'Social Links', d: 'M12 20.5C5 15.5 3 12 3 8.8 3 6 5 4 7.5 4 9.500 4 11.200 5.200 12 7c.8-1.800 2.500-3 4.500-3C19 4 21 6 21 8.800c0 3.200-2 6.700-9 11.700z' },
  { name: 'historial', title: 'Historial', d: 'M4 6h16M4 12h16M4 18h10' },
  { name: 'editar', title: 'Editar', d: 'M4 20l1-5L16 4l4 4L9 19z' },
];

export default function TabLayout() {
  const { theme: { tab, wide }, type } = useTheme();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const label = type(12);
  // Cada pestaña tiene un quinto del ancho, menos 10 de margen propio y algo de holgura: el nombre más largo debe caber entero, y todos van al mismo tamaño.
  const fontSize = Math.min(...TABS.map((t) => fitSize(t.title, (width / TABS.length - 14) / wide, label.fontSize)));
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tab.onText,
        tabBarInactiveTintColor: tab.off,
        tabBarActiveBackgroundColor: tab.on,
        // El tamaño ya está medido: si el sistema lo agranda, sale «Social Lin…».
        tabBarAllowFontScaling: false,
        tabBarIconStyle: { height: 24 },
        // Aquí el texto se recorta a su línea: sin holgura se corta el rabo de la «g».
        tabBarLabelStyle: { ...label, fontSize, lineHeight: Math.ceil(label.fontSize * 1.5) },
        tabBarStyle: { height: 56 + bottom, paddingBottom: bottom, backgroundColor: tab.bg, borderTopColor: tab.line },
      }}>
      {TABS.map(({ name, title, d }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color }) => (
              <Svg width={22} height={22} viewBox="0 0 24 24">
                <Path d={d} stroke={color} strokeWidth={2.5} fill="none" />
              </Svg>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
