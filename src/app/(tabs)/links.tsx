import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArcanaCard, Portrait, UniverseCard } from '../../components/card-art';
import { LinkForm } from '../../components/link-form';
import { DeckTabs } from '../../components/minor-deck';
import { MinorList } from '../../components/minor-list';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Bar, Button, Screen, Slab, Txt } from '../../components/ui';
import { linkView, type Glow } from '../../lib/game';
import { SELF, UNIVERSE, WORLD } from '../../lib/dialogues';
import { arcanaOrder, LINK_RANK, linksByArcana, newId, ownCards } from '../../lib/model';
import { useStore } from '../../lib/store';
import { DECK } from '../../lib/tarot';

/** Una referencia de cómo va la relación, sin cifras: el rango no depende de esto. */
const LINK_GLOW: Record<Glow, string> = { on: '✦ Brilla', fading: '✧ Se está apagando', off: 'Apagado: hace tiempo sin un momento juntos' };

export default function Links() {
  const { C, type, ui } = useTheme();
  const { data, now, update } = useStore();
  const [creating, setCreating] = useState(false);
  const [minor, setMinor] = useState(false);
  const mine = ownCards(data).map((card) => {
    const arcana = card === 'universe' ? UNIVERSE : data.arcana.find((a) => a.id === WORLD) ?? DECK[21];
    return { order: card === 'universe' ? Infinity : arcanaOrder(arcana), view: (
      <Slab key={card} edge={C.gold} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
        <View style={{ width: 104, height: 122 }}>
          {card === 'universe' ? <UniverseCard width={70} /> : <ArcanaCard arcana={arcana} width={70} color={C.gold} />}
          <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={data.profile?.name ?? SELF} photo={data.profile?.photo} size={62} color={C.gold} /></View>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="name">{SELF}</Txt>
          <Txt kind="dim">{arcana.number} · {arcana.name}</Txt>
          <Txt style={{ ...type(24), color: C.gold }}>Rango {LINK_RANK}</Txt>
          <Bar value={1} color={C.gold} height={8} />
          <Txt kind="dim">✦ Brilla · Vínculo completo</Txt>
        </View>
      </Slab>
    ) };
  });
  const others = linksByArcana(data).map((link) => {
    const { rank, warmth, glow } = linkView(data, link, now);
    const arcana = data.arcana.find((a) => a.id === link.arcana)!;
    const color = rank === LINK_RANK ? C.gold : data.stats.find((s) => s.id === link.stat)?.color ?? C.text;
    return { order: arcanaOrder(arcana), view: (
      <Pressable key={link.id} accessibilityRole="button" accessibilityLabel={`${link.name}, ${arcana.name}, rango ${rank}`} onPress={() => router.push({ pathname: '/link/[id]', params: { id: link.id } })}>
        {({ pressed }) => (
          <Slab pressed={pressed} edge={color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
            <View style={{ width: 104, height: 122, opacity: glow === 'on' ? 1 : glow === 'fading' ? 0.75 : 0.45 }}>
              <ArcanaCard arcana={arcana} width={70} color={color} />
              <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={link.name} photo={link.photo} size={62} color={color} /></View>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt kind="name">{link.name}</Txt>
              <Txt kind="dim">{[arcana.number, arcana.name].filter(Boolean).join(' · ')}</Txt>
              <Txt style={{ ...type(24), color }}>Rango {rank}</Txt>
              <Bar value={warmth} color={color} height={8} />
              <Txt kind="dim">{LINK_GLOW[glow]}{rank === LINK_RANK ? ' · Vínculo completo' : ''}</Txt>
            </View>
          </Slab>
        )}
      </Pressable>
    ) };
  });
  if (minor)
    return (
      <Screen title="Social Links">
        <DeckTabs minor onChange={setMinor} />
        <MinorList />
      </Screen>
    );
  return (
    <Screen title="Social Links">
      <Spot id="deck"><DeckTabs minor={false} onChange={setMinor} /></Spot>
      {creating ? (
        <LinkForm
          onCancel={() => setCreating(false)}
          onSave={(draft) => {
            update((d) => ({ ...d, links: [...d.links, { ...draft, id: newId(), createdAt: Date.now() }] }));
            setCreating(false);
          }}
        />
      ) : (
        <Spot id="link-new" style={ui.row}>
          <Button label="Nuevo Social Link" onPress={() => setCreating(true)} />
          <Button quiet label="Arcanos" onPress={() => router.push('/arcanos')} />
        </Spot>
      )}
      {data.links.length === 0 && !creating && (
        <Txt>Un Social Link es alguien que te importa: un amigo, tu familia, un grupo. Los momentos juntos hacen que brille; sube de rango cuando cuentas algo que hizo avanzar la relación.</Txt>
      )}
      {[...others, ...mine].sort((a, b) => (a.order === b.order ? 0 : a.order - b.order)).map((row, i) => (i === 0 ? <Spot key="first" id="link-row">{row.view}</Spot> : row.view))}
      <Tour id="links" />
    </Screen>
  );
}
