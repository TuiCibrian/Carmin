import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { birthDate, NAME_MAX, readLikes, TEXT_MAX, type Profile } from '../lib/profile';
import { Portrait } from './card-art';
import { PhotoButton } from './photo-button';
import { useTheme } from './theme';
import { Txt } from './ui';

/** Lo que se está escribiendo: los textos, tal cual; la fecha, en tres casillas. */
export type Draft = { name: string; photo?: string; day: string; month: string; year: string; motto: string; job: string; goal: string; likes: string };
export type FieldsProps = { draft: Draft; onChange: (patch: Partial<Draft>) => void };

export function draftOf(p?: Profile): Draft {
  const [year = '', month = '', day = ''] = p?.birth?.split('-') ?? [];
  return { name: p?.name ?? '', photo: p?.photo, day: day.replace(/^0/, ''), month: month.replace(/^0/, ''), year, motto: p?.motto ?? '', job: p?.job ?? '', goal: p?.goal ?? '', likes: p?.likes.join(', ') ?? '' };
}
const blank = (d: Draft) => !d.day.trim() && !d.month.trim() && !d.year.trim();
export const birthOf = (d: Draft) => birthDate(d.day, d.month, d.year);
/** La fecha está en blanco o es buena. */
export const birthFine = (d: Draft) => blank(d) || birthOf(d) !== null;
/** Aplica lo escrito sobre el perfil que ya había, sin tocar arcanos ni test. */
export function applyDraft(d: Draft, p?: Profile): Profile {
  const text = (v: string) => v.trim() || undefined;
  return { ...p, name: d.name.trim(), photo: d.photo, birth: birthOf(d) ?? undefined, motto: text(d.motto), job: text(d.job), goal: text(d.goal), likes: readLikes(d.likes) };
}

function Field({ label, hint, value, max = TEXT_MAX, onChange }: { label: string; hint: string; value: string; max?: number; onChange: (text: string) => void }) {
  const { C, ui } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt>{label}</Txt>
      <TextInput style={ui.input} accessibilityLabel={label} placeholder={hint} placeholderTextColor={C.dim} maxLength={max} value={value} onChangeText={onChange} />
    </View>
  );
}

export function NameFields({ draft, onChange }: FieldsProps) {
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Portrait name={draft.name} photo={draft.photo} size={104} />
        <View style={{ flex: 1, gap: 8 }}><PhotoButton photo={draft.photo} aspect={[1, 1]} onChange={(photo) => onChange({ photo })} /></View>
      </View>
      <Field label="Tu nombre" hint="Como quieras que te llame la app" max={NAME_MAX} value={draft.name} onChange={(name) => onChange({ name })} />
    </>
  );
}

const BIRTH = [{ key: 'day', label: 'Día', max: 2, flex: 1 }, { key: 'month', label: 'Mes', max: 2, flex: 1 }, { key: 'year', label: 'Año', max: 4, flex: 1.5 }] as const;
export function BirthFields({ draft, onChange }: FieldsProps) {
  const { C, ui } = useTheme();
  const [left, setLeft] = useState(false);
  // No se queja mientras escribes: solo con el año entero o al salir de la última casilla.
  const wrong = !birthFine(draft) && (draft.year.length === 4 || left);
  return (
    <View style={{ gap: 6 }}>
      <Txt>Fecha de nacimiento</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {BIRTH.map(({ key, label, max, flex }) => (
          <TextInput key={key} style={[ui.input, { flex, textAlign: 'center' }]} accessibilityLabel={`${label} de nacimiento`} placeholder={label} placeholderTextColor={C.dim} keyboardType="number-pad" inputMode="numeric" maxLength={max}
            value={draft[key]} onChangeText={(t) => onChange({ [key]: t.replace(/\D/g, '') })} onBlur={() => { if (key === 'year') setLeft(true); }} />
        ))}
      </View>
      {wrong && <Txt accessibilityLiveRegion="polite">Esa fecha no existe o está incompleta. Escríbela con números, como 24 · 9 · 1998.</Txt>}
    </View>
  );
}

export function AboutFields({ draft, onChange }: FieldsProps) {
  return (
    <>
      <Field label="Frase o lema" hint="Una línea que te defina" value={draft.motto} onChange={(motto) => onChange({ motto })} />
      <Field label="A qué te dedicas" hint="Estudios, trabajo o lo que quieras" value={draft.job} onChange={(job) => onChange({ job })} />
      <Field label="Gustos" hint="Cine, café, montaña…" value={draft.likes} onChange={(likes) => onChange({ likes })} />
      <Txt kind="dim">Sepáralos con comas. Caben diez.</Txt>
      <Field label="Tu meta" hint="Lo que quieres conseguir" value={draft.goal} onChange={(goal) => onChange({ goal })} />
    </>
  );
}
