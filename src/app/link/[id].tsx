import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ArcanaCard, Portrait } from '../../components/card-art';
import { Celebration } from '../../components/celebration';
import { LinkForm } from '../../components/link-form';
import { Button, C, ConfirmButton, DISPLAY, goBack, Screen, Slab, ui } from '../../components/ui';
import { advance, linkView, meet, MOMENTS, type LinkView, type Outcome } from '../../lib/game';
import { addMoment, LINK_RANK, metToday, newId, removeLink, setMemory, type LogEntry } from '../../lib/model';
import { useStore } from '../../lib/store';

function status({ glow, idle, link }: LinkView): string {
  if (idle === null) return glow === 'on' ? 'Registra el primer momento juntos.' : `Aún no hay momentos. ¿Y si le escribes a ${link.name}?`;
  const ago = idle === 0 ? 'Último momento: hace menos de un día' : `Último momento: hace ${idle === 1 ? '1 día' : `${idle} días`}`;
  return glow === 'on' ? `✦ Brilla. ${ago}.` : `${glow === 'fading' ? '✧ Se está apagando' : 'Apagado'}. ${ago}. ¿Y si le escribes a ${link.name}?`;
}

const area = [ui.input, { minHeight: 80, paddingVertical: 10, textAlignVertical: 'top' as const }];

/** Lo único que sube el rango: contar qué pasó. */
function Advance({ link, rank, onSave }: { link: string; rank: number; onSave: (story: string) => void }) {
  const [story, setStory] = useState('');
  return (
    <Slab edge={C.gold} style={ui.card}>
      <Text style={ui.text}>¿Qué pasó que te hizo sentir que tu relación con {link} avanzó?</Text>
      <TextInput multiline style={area} accessibilityLabel="Qué pasó" placeholder="Cuéntalo con tus palabras" placeholderTextColor={C.dim} value={story} onChangeText={setStory} />
      <View style={ui.row}><Button label={`Subir al rango ${rank + 1}`} disabled={!story.trim()} onPress={() => { onSave(story); setStory(''); }} /></View>
      <Text style={ui.dim}>Es lo único que sube el rango. Tú decides cuándo.</Text>
    </Slab>
  );
}

function Memory({ rank, entry, onSave }: { rank: number; entry: LogEntry; onSave: (text: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Slab edge={C.gold} style={ui.card}>
      <Text style={ui.name}>Rango {rank}</Text>
      <Text style={ui.dim}>{new Date(entry.at).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })} · {entry.name}</Text>
      {draft === null ? (
        <>
          {entry.memory && <Text style={ui.text}>«{entry.memory}»</Text>}
          <View style={ui.row}><Button quiet label={entry.memory ? 'Editar recuerdo' : 'Escribir recuerdo'} accessibilityLabel={`${entry.memory ? 'Editar' : 'Escribir'} recuerdo del rango ${rank}`} onPress={() => setDraft(entry.memory ?? '')} /></View>
        </>
      ) : (
        <>
          <TextInput multiline style={area} accessibilityLabel={`Recuerdo del rango ${rank}`} value={draft} onChangeText={setDraft} />
          <View style={ui.row}>
            <Button label="Guardar" disabled={!draft.trim()} onPress={() => { onSave(draft); setDraft(null); }} />
            <Button quiet label="Cancelar" onPress={() => setDraft(null)} />
          </View>
        </>
      )}
    </Slab>
  );
}

export default function LinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, now, update } = useStore();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [editing, setEditing] = useState(false);
  const link = data.links.find((k) => k.id === id);
  if (!link) return <Screen back title="Social Link"><Text style={ui.text}>Este Social Link ya no existe.</Text></Screen>;

  const view = linkView(data, link, now);
  const { rank, warmth, ups } = view;
  const arcana = data.arcana.find((a) => a.id === link.arcana)!;
  const stat = data.stats.find((s) => s.id === link.stat);
  const color = rank === LINK_RANK ? C.gold : stat?.color ?? C.text;
  const done = metToday(data, link.id, now);
  const add = (moment: (typeof MOMENTS)[number]) => {
    const next = meet(data, link, moment, newId());
    // Pasada la medianoche con la app abierta, el botón podría estar desfasado.
    if (metToday(data, link.id, next.entry.at)) return update((d) => d);
    setOutcome(next);
    update((d) => addMoment(d, next.entry));
  };
  const grow = (story: string) => {
    const next = advance(data, link, story, newId());
    setOutcome(next);
    update((d) => addMoment(d, next.entry));
  };

  return (
    <Screen back title={link.name}>
      {editing ? (
        <LinkForm link={link} onCancel={() => setEditing(false)} onSave={(draft) => { update((d) => ({ ...d, links: d.links.map((k) => (k.id === link.id ? { ...k, ...draft } : k)) })); setEditing(false); }} />
      ) : (
        <Slab edge={color} style={[ui.card, { flexDirection: 'row', gap: 18 }]}>
          <ArcanaCard arcana={arcana} width={124} color={color} />
          <View style={{ flex: 1, gap: 6 }}>
            <Portrait name={link.name} photo={link.photo} size={92} color={color} />
            <Text style={ui.name}>{[arcana.number, arcana.name].filter(Boolean).join(' · ')}</Text>
            {!!arcana.meaning && <Text style={ui.dim}>{arcana.meaning}</Text>}
            <Text style={{ color: stat?.color ?? C.dim, fontWeight: '700' }}>{stat ? `Sube ${stat.name}` : 'No sube ninguna estadística'}</Text>
          </View>
        </Slab>
      )}
      <Text style={{ color, fontFamily: DISPLAY, fontSize: 40, lineHeight: 60 }}>Rango {rank}</Text>
      {rank === LINK_RANK && <Text style={ui.text}>Vínculo completo</Text>}
      <View style={[ui.skewMore, { height: 12, marginHorizontal: 4, backgroundColor: C.card }]}><View style={{ height: 12, width: `${warmth * 100}%`, backgroundColor: color }} /></View>
      <Text style={ui.dim}>{status(view)}</Text>

      {rank < LINK_RANK && <Text style={ui.heading}>La relación avanzó</Text>}
      {rank < LINK_RANK && <Advance link={link.name} rank={rank} onSave={grow} />}

      <Text style={ui.heading}>Registrar un momento</Text>
      <Text style={ui.dim}>Hace que brille{stat ? ` y da un punto de ${stat.name}` : ''}. No cambia el rango.</Text>
      {done && <Text style={ui.text}>El momento de hoy ya está registrado. Mañana podrás añadir otro.</Text>}
      {!done && MOMENTS.map((m) => (
        <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.name} onPress={() => add(m)}>
          {({ pressed }) => (
            <Slab pressed={pressed} edge={color} style={[ui.card, ui.between]}>
              <View style={{ flexShrink: 1 }}><Text style={ui.name}>{m.name}</Text><Text style={ui.dim}>{m.hint}</Text></View>
              <Text accessibilityLabel={m.affinity === 1 ? '1 estrella' : `${m.affinity} estrellas`} style={[ui.name, { color: C.gold, flexShrink: 0 }]}>{'★'.repeat(m.affinity)}</Text>
            </Slab>
          )}
        </Pressable>
      ))}

      {ups.length > 0 && <Text style={ui.heading}>Historia juntos</Text>}
      {[...ups].reverse().map((u) => <Memory key={u.entry.id} rank={u.rank} entry={u.entry} onSave={(text) => update((d) => setMemory(d, u.entry.id, text))} />)}

      {!editing && (
        <View style={{ gap: 10, marginTop: 14 }}>
          <View style={ui.row}><Button quiet label="Editar Social Link" onPress={() => setEditing(true)} /></View>
          <Text style={ui.dim}>Al borrarlo se pierden su foto y los recuerdos. Los puntos que ganaste se quedan.</Text>
          <ConfirmButton label="Borrar Social Link" onConfirm={() => { goBack(); update((d) => removeLink(d, link.id)); }} />
        </View>
      )}

      {outcome && (
        <Celebration
          key={outcome.entry.id}
          outcome={outcome}
          log={data.log}
          onUndo={() => { update((d) => ({ ...d, log: d.log.filter((l) => l.id !== outcome.entry.id) })); setOutcome(null); }}
          onClose={() => setOutcome(null)}
        />
      )}
    </Screen>
  );
}
