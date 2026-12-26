import { useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

/**
 * Todo lo que se crea o se edita en la app. Los botones quedan siempre a la vista y lo demás se desplaza.
 * Tocar fuera no lo cierra; al salir con cambios sin guardar, pregunta.
 */
export function FormModal({ title, edge, draft, hint, save, cancel = 'Cancelar', disabled, onSave, onClose, children }: {
  title: string; edge?: string; /** Lo que lleva escrito: si no es lo mismo que al abrir, hay algo que perder. */ draft: unknown;
  /** Qué falta para poder guardar. */ hint?: string; save: string; cancel?: string; disabled?: boolean; onSave: () => void; onClose: () => void; children: ReactNode;
}) {
  const { C, ui } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const now = JSON.stringify(draft);
  const [start] = useState(now);
  const [asking, setAsking] = useState(false);
  // Dos toques seguidos no deben crear dos cosas.
  const sent = useRef(false);
  const submit = () => { if (sent.current) return; sent.current = true; onSave(); };
  const leave = () => (asking ? setAsking(false) : now === start ? onClose() : setAsking(true));
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={leave}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: '#000D' }}>
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 12, paddingTop: top + 16, paddingBottom: bottom + 16 }}>
          <Slab edge={edge ?? C.gold} style={{ flexShrink: 1, width: '100%', maxWidth: 520, alignSelf: 'center', marginHorizontal: 0, paddingVertical: 18, paddingHorizontal: 16, gap: 12 }}>
            <Txt kind="name" accessibilityRole="header" style={{ flexShrink: 0, textAlign: 'center' }}>{title}</Txt>
            {/* El margen deja sitio a los bordes torcidos de los botones, que si no se cortarían. */}
            <ScrollView style={{ flexShrink: 1, marginHorizontal: -8 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 8, paddingVertical: 6 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
            {asking ? (
              <View style={{ gap: 8 }}>
                <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>¿Descartar los cambios?</Txt>
                <View style={[ui.row, { justifyContent: 'center' }]}><Button label="Descartar" onPress={onClose} /><Button quiet label="Seguir aquí" onPress={() => setAsking(false)} /></View>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {hint && <Txt kind="dim" style={{ textAlign: 'center' }}>{hint}</Txt>}
                <View style={[ui.row, { justifyContent: 'center' }]}><Button label={save} disabled={disabled} onPress={submit} /><Button quiet label={cancel} onPress={leave} /></View>
              </View>
            )}
          </Slab>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
