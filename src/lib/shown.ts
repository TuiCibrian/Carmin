import { useRef, useState } from 'react';

/**
 * Lo que se está celebrando, de una en una. En Android, un segundo toque rápido llega antes de que la celebración
 * tape la pantalla: `show` responde false y ese registro no se guarda.
 */
export function useShown<T>() {
  const [shown, setShown] = useState<T | null>(null);
  const busy = useRef(false);
  const show = (value: T) => {
    if (busy.current) return false;
    busy.current = true;
    setShown(value);
    return true;
  };
  const clear = () => { busy.current = false; setShown(null); };
  return [shown, show, clear] as const;
}
