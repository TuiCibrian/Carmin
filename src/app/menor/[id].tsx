import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Portrait } from '../../components/card-art';
import { CardActions, useTurning } from '../../components/card-actions';
import { Celebration } from '../../components/celebration';
import { Memory } from '../../components/memory';
import { MinorCard } from '../../components/minor-card';
import { MinorForm } from '../../components/minor-form';
import { PointsPicker } from '../../components/points-form';
import { useTheme } from '../../components/theme';
import { Spot, Tour } from '../../components/tour';
import { Button, ConfirmButton, goBack, Screen, Slab, Txt } from '../../components/ui';
import { raise, type Outcome } from '../../lib/game';
import { addRaise, allSuits, cardName, MINOR_LEVEL, minorView, readCard } from '../../lib/minor';
import { EVENT_POINTS, EVENT_STATS, newId, removeMinor, setMemory, type Points } from '../../lib/model';
import { useShown } from '../../lib/shown';
import { useStore } from '../../lib/store';
import { sideMeaning, storyOf } from '../../lib/turns';

/** El único registro de un arcano menor: subirlo un nivel. Contarlo y dar puntos es opcional. */
function Raise({ name, level, onSave }: { name: string; level: number; onSave: (story: string, points: Points) => void }) {
  const { C, ui } = useTheme();
  const { data } = useStore();
  const [story, setStory] = useState('');
  const [points, setPoints] = useState<Points>({});
  return (
    <Slab edge={C.gold} style={ui.card}>
      <Txt>¿Qué pasó con {name}? Puedes contarlo o dejarlo en blanco.</Txt>
      <TextInput multiline style={[ui.input, ui.area]} accessibilityLabel="Qué pasó" placeholder="Opcional" placeholderTextColor={C.dim} value={story} onChangeText={setStory} />
      <Txt>¿Sube alguna estadística?</Txt>
      <Txt kind="dim">Hasta {EVENT_STATS} estadísticas, con {EVENT_POINTS} puntos como máximo en cada una.</Txt>
      <PointsPicker
        stats={data.stats}
        points={points}
        max={EVENT_POINTS}
        limit={EVENT_STATS}
        onStep={(id, by) => setPoints((p) => ({ ...p, [id]: Math.min(EVENT_POINTS, Math.max(0, (p[id] ?? 0) + by)) }))}
      />
      <View style={ui.row}><Button label={`Subir al nivel ${level + 1}`} onPress={() => onSave(story, Object.fromEntries(Object.entries(points).filter(([, n]) => n > 0)))} /></View>
    </Slab>
  );
}

export default function MinorScreen() {
  const { C, type, ui } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, update } = useStore();
  const [outcome, show, clear] = useShown<Outcome>();
  const [editing, setEditing] = useState(false);
  const turning = useTurning(id);
  const minor = data.minors.find((k) => k.id === id);
  if (!minor) return <Screen back title="Social Link">{turning.view ?? <Txt>Este Social Link ya no existe.</Txt>}</Screen>;

  const { level } = minorView(data, minor.id);
  const story = storyOf(data, minor.id);
  const full = level === MINOR_LEVEL;
  const color = full ? C.gold : readCard(allSuits(data), minor.card)?.suit.color ?? C.text;
  const grow = (story: string, points: Points) => {
    const next = raise(data, minor, { story, points }, newId());
    if (show(next)) update((d) => addRaise(d, next.entry));
  };
  return (
    <Screen back own title={minor.name}>
      {editing && <MinorForm minor={minor} onCancel={() => setEditing(false)} onSave={(draft) => { update((d) => ({ ...d, minors: d.minors.map((k) => (k.id === minor.id ? { ...k, ...draft } : k)) })); setEditing(false); }} />}
      <Slab edge={color} style={[ui.card, { flexDirection: 'row', gap: 18 }]}>
        <MinorCard card={minor.card} width={124} color={color} reversed={minor.reversed} />
        <View style={{ flex: 1, gap: 6 }}>
          <Portrait name={minor.name} photo={minor.photo} size={92} color={color} />
          <Txt kind="name">{cardName(data, minor.card)}</Txt>
          {minor.reversed && <Txt style={{ color: C.gold, fontWeight: '700' }}>Invertida</Txt>}
          <Txt kind="dim">{sideMeaning(data, { card: minor.card }, minor.reversed)}</Txt>
          <Txt kind="dim">Arcano menor</Txt>
        </View>
      </Slab>
      <Spot id="minor-level"><Slab style={ui.card}>
        <Txt style={{ ...type(36), color }}>Nivel {level}</Txt>
        <Txt accessibilityElementsHidden importantForAccessibility="no" style={{ color: C.gold, fontSize: 24, lineHeight: 32 }}>{'★'.repeat(level)}</Txt>
        {full && <Txt>Vínculo completo</Txt>}
      </Slab></Spot>

      {!full && <Txt kind="heading">Subir de nivel</Txt>}
      {!full && <Spot id="minor-raise"><Raise key={level} name={minor.name} level={level} onSave={grow} /></Spot>}

      <CardActions id={minor.id} onTurn={turning.show} />

      {story.length > 0 && <Txt kind="heading">Historia juntos</Txt>}
      {[...story].reverse().map((u, i) => {
        const row = <Memory key={u.entry.id} title={u.title} of={u.of} entry={u.entry} onSave={(text) => update((d) => setMemory(d, u.entry.id, text))} />;
        return i === 0 ? <Spot key={u.entry.id} id="link-story">{row}</Spot> : row;
      })}

      <View style={{ gap: 10, marginTop: 14 }}>
        <Spot id="link-edit" style={ui.row}><Button quiet label="Editar Social Link" onPress={() => setEditing(true)} /></Spot>
        <Txt kind="dim">Al borrarlo se pierden su foto y los recuerdos. Los puntos que ganaste se quedan.</Txt>
        <ConfirmButton label="Borrar Social Link" onConfirm={() => { goBack(); update((d) => removeMinor(d, minor.id)); }} />
      </View>

      <Tour id="menor" />
      {data.tour?.includes('menor') && <Tour id="carta" />}
      {data.tour?.includes('menor') && data.tour.includes('carta') && story.length > 0 && !outcome && !turning.view && <Tour id="historia" />}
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
