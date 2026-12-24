import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Stat } from '../lib/model';
import { useTheme } from './theme';
import { Bar, Slab, Txt } from './ui';

const TALL = 120;
export type Column = { label: string; value: number; /** Lo que se lee al tocarla. */ detail: string };

/** Columnas de una sola serie. Al tocar una se lee su valor; de entrada, la que indique `start`. */
export function Columns({ title, columns, start }: { title: string; columns: Column[]; start: number }) {
  const { theme, C, ui } = useTheme();
  const [at, setAt] = useState(start);
  const max = Math.max(1, ...columns.map((c) => c.value));
  return (
    <Slab style={ui.card}>
      <Txt kind="name">{title}</Txt>
      <Txt kind="dim" accessibilityLiveRegion="polite">{columns[at].detail}</Txt>
      <View style={{ flexDirection: 'row' }}>
        {columns.map((c, i) => (
          <Pressable key={c.label + i} accessibilityRole="button" accessibilityLabel={c.detail} accessibilityState={{ selected: i === at }} onPress={() => setAt(i)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingTop: 6 }}>
            <View style={{ height: TALL, alignSelf: 'stretch', justifyContent: 'flex-end', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line }}>
              {c.value > 0 && <View style={{ width: '58%', maxWidth: 24, height: Math.max(4, (TALL * c.value) / max), borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: theme.star.fill, opacity: i === at ? 1 : 0.5 }} />}
            </View>
            <Txt numberOfLines={1} style={{ fontSize: 12, color: i === at ? C.text : C.dim }}>{c.label}</Txt>
          </Pressable>
        ))}
      </View>
    </Slab>
  );
}

/** Puntos de siempre en cada estadística, de más a menos. */
export function StatBars({ title, rows }: { title: string; rows: { stat: Stat; value: number }[] }) {
  const { ui } = useTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Slab style={ui.card}>
      <Txt kind="name">{title}</Txt>
      {[...rows].sort((a, b) => b.value - a.value).map(({ stat, value }) => (
        <View key={stat.id} accessible accessibilityLabel={`${stat.name}: ${value} puntos`} style={{ gap: 4 }}>
          <View style={ui.between}><Txt style={{ fontSize: 14 }}>{stat.name}</Txt><Txt style={{ fontSize: 14 }}>{value}</Txt></View>
          <Bar value={value / max} color={stat.color} />
        </View>
      ))}
    </Slab>
  );
}
