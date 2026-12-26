import { useState } from 'react';
import { TextInput } from 'react-native';
import { FormModal } from './form-modal';
import { useTheme } from './theme';
import { Txt } from './ui';

/** Lo único que sube el rango: contar qué pasó. Con `asked`, lo pregunta la app porque ya se han visto bastante. */
export function AdvanceForm({ name, rank, asked, onSave, onCancel }: { name: string; rank: number; asked?: boolean; onSave: (story: string) => void; onCancel: () => void }) {
  const { C, ui } = useTheme();
  const [story, setStory] = useState('');
  return (
    <FormModal
      title={asked ? '¿La relación avanzó?' : 'La relación avanzó'} draft={story} hint={story.trim() || asked ? undefined : 'Cuenta qué pasó.'}
      save={`Subir al rango ${rank + 1}`} cancel={asked ? 'Todavía no' : undefined} disabled={!story.trim()} onSave={() => onSave(story)} onClose={onCancel}>
      {asked && <Txt>Han compartido varios momentos. ¿Sientes que tu relación con {name} ha mejorado?</Txt>}
      <Txt>{asked ? 'Si es así, cuenta por qué.' : `¿Qué pasó que te hizo sentir que tu relación con ${name} avanzó?`}</Txt>
      <TextInput multiline style={[ui.input, ui.area]} accessibilityLabel="Qué pasó" placeholder="Cuéntalo con tus palabras" placeholderTextColor={C.dim} value={story} onChangeText={setStory} />
    </FormModal>
  );
}
