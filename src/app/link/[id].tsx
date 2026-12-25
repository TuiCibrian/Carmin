import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ArcanaCard, Portrait, RATIO } from '../../components/card-art';
import { Glow } from '../../components/effects';
import { CardActions, useTurning } from '../../components/card-actions';
import { Celebration } from '../../components/celebration';
import { LinkForm } from '../../components/link-form';
import { Memory } from '../../components/memory';
import { EventForm } from '../../components/points-form';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Bar, Button, ConfirmButton, goBack, Screen, Slab, Txt } from '../../components/ui';
import { advance, linkView, meet, MOMENTS, type LinkEvent, type LinkView, type Outcome } from '../../lib/game';
import { addMoment, LINK_RANK, metToday, newId, removeLink, setMemory } from '../../lib/model';
import { useShown } from '../../lib/shown';
import { useStore } from '../../lib/store';
import { sideMeaning, storyOf } from '../../lib/turns';

function status({ glow, idle, link }: LinkView): string {
  if (idle === null) return glow === 'on' ? 'Registra el primer momento juntos.' : `Aún no hay momentos. ¿Y si le escribes a ${link.name}?`;
  const ago = idle === 0 ? 'Último momento: hace menos de un día' : `Último momento: hace ${idle === 1 ? '1 día' : `${idle} días`}`;
  return glow === 'on' ? `${ago}.` : `${ago}. ¿Y si le escribes a ${link.name}?`;
}

/** Lo único que sube el rango: contar qué pasó. */
function Advance({ link, rank, onSave }: { link: string; rank: number; onSave: (story: string) => void }) {
  const { C, ui } = useTheme();
  const [story, setStory] = useState('');
  return (
    <Slab edge={C.gold} style={ui.card}>
      <Txt>¿Qué pasó que te hizo sentir que tu relación con {link} avanzó?</Txt>
      <TextInput multiline style={[ui.input, ui.area]} accessibilityLabel="Qué pasó" placeholder="Cuéntalo con tus palabras" placeholderTextColor={C.dim} value={story} onChangeText={setStory} />
      <View style={ui.row}><Button label={`Subir al rango ${rank + 1}`} disabled={!story.trim()} onPress={() => { onSave(story); setStory(''); }} /></View>
      <Txt kind="dim">Es lo único que sube el rango. Tú decides cuándo.</Txt>
    </Slab>
  );
}

export default function LinkScreen() {
  const { C, type, ui } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, now, update } = useStore();
  const [outcome, show, clear] = useShown<Outcome>();
  const [editing, setEditing] = useState(false);
  const [custom, setCustom] = useState(false);
  const turning = useTurning(id);
  const link = data.links.find((k) => k.id === id);
  if (!link) return <Screen back title="Social Link">{turning.view ?? <Txt>Este Social Link ya no existe.</Txt>}</Screen>;

  const view = linkView(data, link, now);
  const { rank } = view;
  const story = storyOf(data, link.id);
  const meaning = sideMeaning(data, { arcana: link.arcana }, link.reversed);
  const arcana = data.arcana.find((a) => a.id === link.arcana)!;
  const stat = data.stats.find((s) => s.id === link.stat);
  const color = rank === LINK_RANK ? C.gold : stat?.color ?? C.text;
  const done = metToday(data, link.id, now);
  const add = (moment: LinkEvent) => {
    const next = meet(data, link, moment, newId());
    // Pasada la medianoche con la app abierta, el botón podría estar desfasado.
    if (metToday(data, link.id, next.entry.at)) return update((d) => d);
    if (show(next)) update((d) => addMoment(d, next.entry));
  };
  const grow = (story: string) => {
    const next = advance(data, link, story, newId());
    if (show(next)) update((d) => addMoment(d, next.entry));
  };

  return (
    <Screen back own title={link.name}>
      {editing && <LinkForm link={link} onCancel={() => setEditing(false)} onSave={(draft) => { update((d) => ({ ...d, links: d.links.map((k) => (k.id === link.id ? { ...k, ...draft } : k)) })); setEditing(false); }} />}
      <Slab edge={color} style={[ui.card, { flexDirection: 'row', gap: 18 }]}>
        <Glow level={view.glow} color={color} width={124} height={124 / RATIO} card={{ width: 124, height: 124 / RATIO }}><ArcanaCard arcana={arcana} width={124} color={color} reversed={link.reversed} /></Glow>
        <View style={{ flex: 1, gap: 6 }}>
          <Portrait name={link.name} photo={link.photo} size={92} color={color} />
          <Txt kind="name">{[arcana.number, arcana.name].filter(Boolean).join(' · ')}</Txt>
          {link.reversed && <Txt style={{ color: C.gold, fontWeight: '700' }}>Invertida</Txt>}
          {!!meaning && <Txt kind="dim">{meaning}</Txt>}
          <Txt style={{ color: stat?.color ?? C.dim, fontWeight: '700' }}>{stat ? `Sube ${stat.name}` : 'No sube ninguna estadística'}</Txt>
        </View>
      </Slab>
      <Spot id="link-rank"><Slab style={ui.card}>
        <Txt style={{ ...type(36), color }}>Rango {rank}</Txt>
        {rank === LINK_RANK && <Txt>Vínculo completo</Txt>}
        <Bar value={rank / LINK_RANK} color={color} height={12} />
        <Txt kind="dim">{status(view)}</Txt>
      </Slab></Spot>

      {rank < LINK_RANK && <Txt kind="heading">La relación avanzó</Txt>}
      {rank < LINK_RANK && <Spot id="link-advance"><Advance link={link.name} rank={rank} onSave={grow} /></Spot>}

      <Txt kind="heading">Registrar un momento</Txt>
      <Txt kind="dim">Hace que brille{stat ? ` y da un punto de ${stat.name}` : ''}. No cambia el rango.</Txt>
      {done && <Txt>El momento de hoy ya está registrado. Mañana podrás añadir otro.</Txt>}
      {!done && <Spot id="link-moment" style={{ gap: 14 }}>{MOMENTS.map((m) => (
        <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.name} onPress={() => add(m)}>
          {({ pressed }) => (
            <Slab pressed={pressed} edge={color} style={[ui.card, ui.between]}>
              <View style={{ flexShrink: 1 }}><Txt kind="name">{m.name}</Txt><Txt kind="dim">{m.hint}</Txt></View>
              <Txt accessibilityLabel={m.affinity === 1 ? '1 estrella' : `${m.affinity} estrellas`} kind="name" style={{ color: C.gold, flexShrink: 0 }}>{'★'.repeat(m.affinity)}</Txt>
            </Slab>
          )}
        </Pressable>
      ))}</Spot>}

      {!done && custom && <EventForm stats={data.stats} points={stat ? { [stat.id]: 1 } : {}} onSave={(event) => { setCustom(false); add(event); }} onCancel={() => setCustom(false)} />}
      {!done && (
        <Spot id="link-event"><Pressable accessibilityRole="button" accessibilityLabel="Evento personalizado" onPress={() => setCustom(true)}>
          {({ pressed }) => (
            <Slab pressed={pressed} edge={color} style={[ui.card, ui.between]}>
              <View style={{ flexShrink: 1 }}><Txt kind="name">Evento personalizado</Txt><Txt kind="dim">Tú eliges qué da, solo por esta vez</Txt></View>
              <Txt kind="name" style={{ color: C.gold, flexShrink: 0 }}>★?</Txt>
            </Slab>
          )}
        </Pressable></Spot>
      )}

      <CardActions id={link.id} onTurn={turning.show} />

      {story.length > 0 && <Txt kind="heading">Historia juntos</Txt>}
      {[...story].reverse().map((u, i) => {
        const row = <Memory key={u.entry.id} title={u.title} of={u.of} entry={u.entry} onSave={(text) => update((d) => setMemory(d, u.entry.id, text))} />;
        return i === 0 ? <Spot key={u.entry.id} id="link-story">{row}</Spot> : row;
      })}

      <View style={{ gap: 10, marginTop: 14 }}>
        <Spot id="link-edit" style={ui.row}><Button quiet label="Editar Social Link" onPress={() => setEditing(true)} /></Spot>
        <Txt kind="dim">Al borrarlo se pierden su foto y los recuerdos. Los puntos que ganaste se quedan.</Txt>
        <ConfirmButton label="Borrar Social Link" onConfirm={() => { goBack(); update((d) => removeLink(d, link.id)); }} />
      </View>

      <Tour id="link" />
      {data.tour?.includes('link') && <Tour id="carta" />}
      {/* Espera a que haya historia, y a que termine lo que se esté celebrando. */}
      {data.tour?.includes('carta') && story.length > 0 && !outcome && !turning.view && <Tour id="historia" />}
      {turning.view}
      {outcome && (
        <Celebration
          key={outcome.entry.id}
          outcome={outcome}
          log={data.log}
          onUndo={() => { update((d) => ({ ...d, log: d.log.filter((l) => l.id !== outcome.entry.id) })); clear(); }}
          onClose={clear}
        />
      )}
    </Screen>
  );
}
