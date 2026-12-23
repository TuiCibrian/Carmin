import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { C, DISPLAY } from '../components/ui';
import { StoreProvider } from '../lib/store';

export default function RootLayout() {
  const [loaded, error] = useFonts({ [DISPLAY]: Anton_400Regular });
  if (!loaded && !error) return null;
  return (
    <StoreProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} />
    </StoreProvider>
  );
}
