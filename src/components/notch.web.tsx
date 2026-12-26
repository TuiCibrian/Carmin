import { useMemo, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { topInset } from '../lib/notch';

// Solo Safari tiene `standalone`, y solo es cierto en la app instalada.
const INSTALLED = typeof navigator !== 'undefined' && (navigator as { standalone?: boolean }).standalone === true;

/** Corrige el margen de arriba para toda la app, que lo lee de aquí. */
export function Notch({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const fixed = useMemo(() => (INSTALLED ? { ...insets, top: topInset(insets.top, window.screen, { width, height }) } : insets), [insets, width, height]);
  return <SafeAreaInsetsContext value={fixed}>{children}</SafeAreaInsetsContext>;
}
