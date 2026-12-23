import { Tabs } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { C, DISPLAY } from '../../components/ui';

const TABS = [
  { name: 'index', title: 'Perfil', d: 'M12 2l10 7.5-4 12H6l-4-12z' },
  { name: 'registrar', title: 'Registrar', d: 'M12 4v16M4 12h16' },
  { name: 'historial', title: 'Historial', d: 'M4 6h16M4 12h16M4 18h10' },
  { name: 'editar', title: 'Editar', d: 'M4 20l1-5L16 4l4 4L9 19z' },
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.dim,
        tabBarActiveBackgroundColor: C.accent,
        tabBarIconStyle: { height: 24 },
        tabBarLabelStyle: { fontFamily: DISPLAY, fontSize: 12, lineHeight: 18 },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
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
