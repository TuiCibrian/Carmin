import { useState } from 'react';
import { View } from 'react-native';
import { pickPhoto } from '../lib/photos';
import { useTheme } from './theme';
import { Button, Txt } from './ui';

/** Elige una foto propia de la galería, o quita la que hay. */
export function PhotoButton({ photo, aspect, clearLabel = 'Quitar foto', onChange }: { photo?: string; aspect: [number, number]; clearLabel?: string; onChange: (photo?: string) => void }) {
  const { ui } = useTheme();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const pick = async () => {
    setState('busy');
    try {
      const id = await pickPhoto(aspect);
      if (id) onChange(id);
      setState('idle');
    } catch (e) {
      console.warn(e);
      setState('failed');
    }
  };
  return (
    <>
      <View style={ui.row}>
        <Button quiet label={photo ? 'Cambiar foto' : 'Elegir foto'} disabled={state === 'busy'} onPress={pick} />
        {photo && <Button quiet label={clearLabel} onPress={() => onChange(undefined)} />}
      </View>
      {state === 'failed' && <Txt accessibilityLiveRegion="polite" >No se pudo guardar esa foto. Prueba con otra o quita alguna que ya no uses.</Txt>}
    </>
  );
}
