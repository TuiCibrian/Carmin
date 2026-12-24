import { Almendra_700Bold } from '@expo-google-fonts/almendra/700Bold';
import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { BarlowCondensed_700Bold_Italic } from '@expo-google-fonts/barlow-condensed/700Bold_Italic';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { MetalMania_400Regular } from '@expo-google-fonts/metal-mania/400Regular';
import { Overlock_900Black } from '@expo-google-fonts/overlock/900Black';
import { PassionOne_400Regular } from '@expo-google-fonts/passion-one/400Regular';
import { PassionOne_700Bold } from '@expo-google-fonts/passion-one/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '../components/theme';
import { StoreProvider } from '../lib/store';

const FONTS = { Almendra: Almendra_700Bold, Anton: Anton_400Regular, BarlowItalic: BarlowCondensed_700Bold_Italic, InstrumentSerif: InstrumentSerif_400Regular, MetalMania: MetalMania_400Regular, Overlock: Overlock_900Black, Passion: PassionOne_400Regular, PassionBold: PassionOne_700Bold };

function Screens() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar style={theme.statusBar} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.ground } }} />
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(FONTS);
  if (!loaded && !error) return null;
  return (
    <StoreProvider>
      <ThemeProvider><Screens /></ThemeProvider>
    </StoreProvider>
  );
}
