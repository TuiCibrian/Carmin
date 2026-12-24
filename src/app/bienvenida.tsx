import { useState } from 'react';
import { View } from 'react-native';
import { BackupPanel } from '../components/backup-panel';
import { ArcanaCard, Portrait } from '../components/card-art';
import { Rise, Spark } from '../components/effects';
import { AboutFields, applyDraft, BirthFields, birthFine, birthOf, draftOf, NameFields } from '../components/profile-form';
import { useTheme } from '../components/theme';
import { Button, Screen, Slab, Txt } from '../components/ui';
import { arcanaById, birthNumber, isBirthday } from '../lib/profile';
import { useStore } from '../lib/store';

const TITLES = ['Hola', 'Tu fecha', 'Sobre ti', 'Todo listo'];

/** Primera pantalla de la app, o de la actualización que trajo el perfil. Solo el nombre es obligatorio. */
export default function Bienvenida() {
  const { C, ui } = useTheme();
  const { data, now, update, wiped, unwipe } = useStore();
  const [draft, setDraft] = useState(() => draftOf());
  const [step, setStep] = useState(0);
  const fields = { draft, onChange: (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch })) };
  const birth = birthOf(draft);
  const card = birth ? arcanaById(data, `rw${birthNumber(birth).card}`) : undefined;
  const name = draft.name.trim();
  const move = (by: number) => setStep((s) => s + by);
  const back = <Button quiet label="Atrás" onPress={() => move(-1)} />;
  return (
    <Screen key={step} title={TITLES[step]}>
      <Txt accessibilityLabel={`Paso ${step + 1} de ${TITLES.length}`} style={{ letterSpacing: 6 }}>{TITLES.map((_, i) => (i <= step ? '◆' : '◇')).join('')}</Txt>
      {step === 0 && (
        <>
          <Slab style={ui.card}>
            <Txt>{data.log.length > 0 ? 'Carmin estrena tu perfil. Tu progreso sigue como estaba; solo falta saber quién eres.' : 'Antes de empezar, cuéntame quién eres.'}</Txt>
            <NameFields {...fields} />
            <Txt kind="dim">La foto es opcional. Todo se queda en este dispositivo.</Txt>
            <View style={ui.row}><Button label="Siguiente" disabled={!name} onPress={() => move(1)} /></View>
          </Slab>
          {wiped && <Slab style={ui.card}><Txt>Todo borrado. Puedes deshacerlo hasta que cierres la app.</Txt><View style={ui.row}><Button quiet label="Deshacer borrado" onPress={unwipe} /></View></Slab>}
          <BackupPanel restoreOnly />
        </>
      )}
      {step === 1 && (
        <Slab style={ui.card}>
          <Txt>¿Cuándo naciste, {name}? Cada fecha tiene su arcano.</Txt>
          <BirthFields {...fields} />
          {card && (
            <View key={birth} accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 4 }}>
              <Spark width={230} height={250} colors={[C.gold, C.text]}><ArcanaCard arcana={card} width={116} color={C.gold} /></Spark>
              <Txt kind="name">{card.name}</Txt>
              <Txt kind="dim">{isBirthday(birth!, now) ? '¡Y hoy es tu cumpleaños!' : card.meaning}</Txt>
            </View>
          )}
          <View style={ui.row}>
            {birth ? <Button label="Siguiente" onPress={() => move(1)} /> : <Button label="Saltar" onPress={() => { fields.onChange({ day: '', month: '', year: '' }); move(1); }} />}
            {back}
          </View>
        </Slab>
      )}
      {step === 2 && (
        <Slab style={ui.card}>
          <Txt>Contesta solo lo que quieras. Podrás cambiarlo en tu perfil.</Txt>
          <AboutFields {...fields} />
          <View style={ui.row}>
            <Button label={[draft.motto, draft.job, draft.goal, draft.likes].some((t) => t.trim()) ? 'Siguiente' : 'Saltar'} onPress={() => move(1)} />
            {back}
          </View>
        </Slab>
      )}
      {step === 3 && (
        <Rise>
          <Slab edge={C.gold} style={[ui.card, { alignItems: 'center', gap: 14 }]}>
            <Portrait name={name} photo={draft.photo} size={150} color={C.gold} />
            <Txt kind="name">{name}</Txt>
            <Txt style={{ textAlign: 'center' }}>En la pestaña Perfil tienes tus cartas, tus gráficas y un test para descubrir qué arcano se parece más a ti.</Txt>
            <View style={ui.row}>
              <Button label="Empezar" disabled={!name || !birthFine(draft)} onPress={() => update((d) => ({ ...d, profile: applyDraft(draft, d.profile) }))} />
              {back}
            </View>
          </Slab>
        </Rise>
      )}
    </Screen>
  );
}
