import { getAppIconName, setAlternateAppIcon, supportsAlternateIcons } from 'expo-alternate-app-icons';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { DEFAULT_THEME, type ThemeId } from './themes';

/** Pone el icono del tema. Se hace al salir de la app: algunos Android la cierran al cambiarlo. */
export function useAppIcon(theme: ThemeId) {
  useEffect(() => {
    if (!supportsAlternateIcons) return;
    const name = theme === DEFAULT_THEME ? null : theme[0].toUpperCase() + theme.slice(1);
    const { remove } = AppState.addEventListener('change', (state) => {
      if (state === 'background' && getAppIconName() !== name) setAlternateAppIcon(name).catch((e) => console.warn('Sin cambio de icono', e));
    });
    return remove;
  }, [theme]);
}
