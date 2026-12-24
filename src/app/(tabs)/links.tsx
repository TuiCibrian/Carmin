import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArcanaCard, Portrait } from '../../components/card-art';
import { LinkForm } from '../../components/link-form';
import { Button, C, DISPLAY, Screen, Slab, ui } from '../../components/ui';
import { linkView, type Glow } from '../../lib/game';
import { LINK_RANK, newId } from '../../lib/model';
import { useStore } from '../../lib/store';

/** Una referencia de cómo va la relación, sin cifras: el rango no depende de esto. */
const LINK_GLOW: Record<Glow, string> = { on: '✦ Brilla', fading: '✧ Se está apagando', off: 'Apagado: hace tiempo sin un momento juntos' };

export default function Links() {
  const { data, now, update } = useStore();
  const [creating, setCreating] = useState(false);
  return (
    <Screen title="Social Links">
      {creating ? (
        <LinkForm
          onCancel={() => setCreating(false)}
          onSave={(draft) => {
            update((d) => ({ ...d, links: [...d.links, { ...draft, id: newId(), createdAt: Date.now() }] }));
            setCreating(false);
          }}
        />
      ) : (
        <View style={ui.row}>
          <Button label="Nuevo Social Link" onPress={() => setCreating(true)} />
          <Button quiet label="Arcanos" onPress={() => router.push('/arcanos')} />
        </View>
      )}
      {data.links.length === 0 && !creating && (
        <Text style={ui.text}>Un Social Link es alguien que te importa: un amigo, tu familia, un grupo. Los momentos juntos hacen que brille; sube de rango cuando cuentas algo que hizo avanzar la relación.</Text>
      )}
      {data.links.map((link) => {
        const { rank, warmth, glow } = linkView(data, link, now);
        const arcana = data.arcana.find((a) => a.id === link.arcana)!;
        const color = rank === LINK_RANK ? C.gold : data.stats.find((s) => s.id === link.stat)?.color ?? C.text;
        return (
          <Pressable key={link.id} accessibilityRole="button" accessibilityLabel={`${link.name}, ${arcana.name}, rango ${rank}`} onPress={() => router.push({ pathname: '/link/[id]', params: { id: link.id } })}>
            {({ pressed }) => (
              <Slab pressed={pressed} edge={color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
                <View style={{ width: 104, height: 122, opacity: glow === 'on' ? 1 : glow === 'fading' ? 0.75 : 0.45 }}>
                  <ArcanaCard arcana={arcana} width={70} color={color} />
                  <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={link.name} photo={link.photo} size={62} color={color} /></View>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={ui.name}>{link.name}</Text>
                  <Text style={ui.dim}>{[arcana.number, arcana.name].filter(Boolean).join(' · ')}</Text>
                  <Text style={{ color, fontFamily: DISPLAY, fontSize: 26, lineHeight: 40 }}>Rango {rank}</Text>
                  <View style={[ui.skewMore, { height: 8, backgroundColor: C.bg }]}><View style={{ height: 8, width: `${warmth * 100}%`, backgroundColor: color }} /></View>
                  <Text style={ui.dim}>{LINK_GLOW[glow]}{rank === LINK_RANK ? ' · Vínculo completo' : ''}</Text>
                </View>
              </Slab>
            )}
          </Pressable>
        );
      })}
    </Screen>
  );
}
