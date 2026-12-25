import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArcanaCard, Portrait, RATIO, UniverseCard } from '../../components/card-art';
import { Beginning } from '../../components/celebration';
import { LinkForm } from '../../components/link-form';
import { DeckTabs } from '../../components/minor-deck';
import { MinorList } from '../../components/minor-list';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Glow } from '../../components/effects';
import { Bar, Button, GLOW_WORD, Screen, Slab, Txt } from '../../components/ui';
import { linkView } from '../../lib/game';
import { SELF, UNIVERSE, WORLD } from '../../lib/dialogues';
import { arcanaOrder, LINK_RANK, linksByArcana, newId, ownCards, type Link } from '../../lib/model';
import { useStore } from '../../lib/store';
import { DECK } from '../../lib/tarot';
import { listName } from '../../lib/turns';

export default function Links() {
  const { C, type, ui } = useTheme();
  const { data, now, update } = useStore();
  const [creating, setCreating] = useState(false);
  const [minor, setMinor] = useState(false);
  const [born, setBorn] = useState<Link>();
  const mine = ownCards(data).map((card) => {
    const arcana = card === 'universe' ? UNIVERSE : data.arcana.find((a) => a.id === WORLD) ?? DECK[21];
    return { order: card === 'universe' ? Infinity : arcanaOrder(arcana), view: (
      <Slab key={card} edge={C.gold} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
        <Glow level="on" color={C.gold} width={104} height={122} card={{ width: 70, height: 70 / RATIO }}>
          {card === 'universe' ? <UniverseCard width={70} /> : <ArcanaCard arcana={arcana} width={70} color={C.gold} />}
          <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={data.profile?.name ?? SELF} photo={data.profile?.photo} size={62} color={C.gold} /></View>
        </Glow>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt kind="name">{SELF}</Txt>
          <Txt kind="dim">{arcana.number} · {arcana.name}</Txt>
          <Txt style={{ ...type(24), color: C.gold }}>Rango {LINK_RANK}</Txt>
          <Bar value={1} color={C.gold} height={8} />
          <Txt kind="dim">Vínculo completo</Txt>
        </View>
      </Slab>
    ) };
  });
  const others = linksByArcana(data).map((link) => {
    const { rank, glow } = linkView(data, link, now);
    const arcana = data.arcana.find((a) => a.id === link.arcana)!;
    const color = rank === LINK_RANK ? C.gold : data.stats.find((s) => s.id === link.stat)?.color ?? C.text;
    return { order: arcanaOrder(arcana), view: (
      <Pressable key={link.id} accessibilityRole="button" accessibilityLabel={`${link.name}, ${listName(arcana.name, link.reversed)}, rango ${rank}, ${GLOW_WORD[glow]}`} onPress={() => router.push({ pathname: '/link/[id]', params: { id: link.id } })}>
        {({ pressed }) => (
          <Slab pressed={pressed} edge={color} style={[ui.card, { flexDirection: 'row', alignItems: 'center', gap: 16 }]}>
            <Glow level={glow} color={color} width={104} height={122} card={{ width: 70, height: 70 / RATIO }}>
              <ArcanaCard arcana={arcana} width={70} color={color} reversed={link.reversed} />
              <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Portrait name={link.name} photo={link.photo} size={62} color={color} /></View>
            </Glow>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt kind="name">{link.name}</Txt>
              <Txt kind="dim">{[arcana.number, listName(arcana.name, link.reversed)].filter(Boolean).join(' · ')}</Txt>
              <Txt style={{ ...type(24), color }}>Rango {rank}</Txt>
              <Bar value={rank / LINK_RANK} color={color} height={8} />
              {rank === LINK_RANK && <Txt kind="dim">Vínculo completo</Txt>}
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
      {creating && (
        <LinkForm
          onCancel={() => setCreating(false)}
          onSave={(draft) => {
            const link = { ...draft, id: newId(), createdAt: Date.now() };
            update((d) => ({ ...d, links: [...d.links, link] }));
            setCreating(false);
            setBorn(link);
          }}
        />
      )}
      <Spot id="link-new" style={ui.row}>
        <Button label="Nuevo Social Link" onPress={() => setCreating(true)} />
        <Button quiet label="Arcanos" onPress={() => router.push('/arcanos')} />
      </Spot>
      {data.links.length === 0 && (
        <Txt>Un Social Link es alguien que te importa: un amigo, tu familia, un grupo. Los momentos juntos hacen que brille; sube de rango cuando cuentas algo que hizo avanzar la relación.</Txt>
      )}
      {[...others, ...mine].sort((a, b) => (a.order === b.order ? 0 : a.order - b.order)).map((row, i) => (i === 0 ? <Spot key="first" id="link-row">{row.view}</Spot> : row.view))}
      {born && <Beginning link={born} onClose={() => setBorn(undefined)} />}
      <Tour id="links" />
    </Screen>
  );
}
