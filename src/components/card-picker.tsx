import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

/** Un recuadro centrado sobre la pantalla oscurecida, con su título. */
export function CardModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { C } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#000D', paddingHorizontal: 12, paddingTop: top + 16, paddingBottom: bottom + 16 }}>
        <Slab edge={C.gold} style={{ flexShrink: 1, width: '100%', maxWidth: 520, alignSelf: 'center', marginHorizontal: 0, paddingVertical: 18, paddingHorizontal: 16, gap: 12 }}>
          <Txt kind="name" accessibilityRole="header" style={{ flexShrink: 0, textAlign: 'center' }}>{title}</Txt>
          {children}
        </Slab>
      </View>
    </Modal>
  );
}

export type Choice = { id: string; name: string; card: (color: string) => ReactNode };
/** Elegir una carta con toda la baraja a la vista. Nada cambia hasta pulsar el botón. */
export function CardPicker({ title, choices, value, onChange, tabs, hint, notes, confirm, onConfirm, onClose }: {
  title: string; choices: Choice[]; value?: string; onChange: (id: string) => void; /** Para cambiar de baraja. */ tabs?: ReactNode;
  /** Lo que se lee sin nada elegido. */ hint: string; /** Lo que se cuenta de la elegida. */ notes: (string | undefined)[]; confirm: string; onConfirm: (id: string) => void; onClose: () => void;
}) {
  const { C } = useTheme();
  const chosen = choices.find((c) => c.id === value);
  return (
    <CardModal title={title} onClose={onClose}>
      {tabs}
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingVertical: 4 }}>
        {choices.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Elegir ${c.name}`} accessibilityState={{ selected: c.id === value }} onPress={() => onChange(c.id)} style={{ width: 84, gap: 2, opacity: !chosen || c.id === value ? 1 : 0.6 }}>
            {c.card(c.id === value ? C.gold : C.line)}
            <Txt kind="dim" style={{ textAlign: 'center', fontSize: 12, lineHeight: 16 }}>{c.name}</Txt>
          </Pressable>
        ))}
        {choices.length === 0 && <Txt kind="dim">No queda ninguna carta libre aquí.</Txt>}
      </ScrollView>
      <View style={{ minHeight: 48, justifyContent: 'center' }}>
        <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{chosen?.name ?? hint}</Txt>
        {chosen && notes.map((n, i) => n && <Txt key={i} kind="dim" style={{ textAlign: 'center' }}>{n}</Txt>)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1 }}><Button label={confirm} disabled={!chosen} onPress={() => chosen && onConfirm(chosen.id)} /></View>
        <View style={{ flex: 1 }}><Button quiet label="Cancelar" onPress={onClose} /></View>
      </View>
    </CardModal>
  );
}
