import { useEffect } from 'react';
import { DEFAULT_THEME, type ThemeId } from './themes';

/** iOS copia el icono al añadir la web a la pantalla de inicio y ya no lo cambia: se le ofrece el del tema puesto. */
export function useAppIcon(theme: ThemeId) {
  useEffect(() => {
    const href = theme === DEFAULT_THEME ? '/apple-touch-icon.png' : `/icon-${theme}.png`;
    document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', href);
  }, [theme]);
}
