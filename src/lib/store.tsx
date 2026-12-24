import 'expo-sqlite/localStorage/install';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { BACKUP_DATE } from './backup-date';
import { play, type Game } from './game';
import { sweepPhotos } from './photos';
import { DEFAULT_DATA, parseData, type AppData } from './model';

const KEY = 'carmin.data';

function load(): AppData {
  if (typeof localStorage === 'undefined') return DEFAULT_DATA;
  const raw = localStorage.getItem(KEY);
  try {
    const data = parseData(raw);
    // Solo con los datos bien leídos: si fallan, las fotos aún pueden hacer falta.
    if (raw) sweepPhotos(data);
    return data;
  } catch (e) {
    // Conserva los datos ilegibles antes de que un guardado los sobrescriba.
    if (raw) localStorage.setItem(`${KEY}.backup.${Date.now()}`, raw);
    console.warn('No se pudieron leer los datos guardados', e);
    return DEFAULT_DATA;
  }
}

/** Copias ilegibles y fecha de la última copia: no forman parte de los datos, pero también son tuyas. */
function clearLeftovers(): void {
  const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
  for (const key of keys) if (key?.startsWith(`${KEY}.backup.`) || key === BACKUP_DATE) localStorage.removeItem(key);
}

type Store = { data: AppData; game: Game; now: number; update: (fn: (d: AppData) => AppData) => void; /** Lo que había antes de reiniciar todo, hasta que se cierre la app. */ wiped: AppData | null; wipe: () => void; unwipe: () => void };
const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(load);
  const [now, setNow] = useState(() => Date.now());
  // El brillo y la estadística de la semana cambian con el tiempo, aunque no registres nada.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') setNow(Date.now()); });
    return () => sub.remove();
  }, []);
  const game = useMemo(() => play(data, now), [data, now]);
  const update: Store['update'] = (fn) => {
    setNow(Date.now());
    setData((prev) => {
      const next = fn(prev);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };
  const [wiped, setWiped] = useState<AppData | null>(null);
  const wipe = () => { setWiped(data); clearLeftovers(); update(() => DEFAULT_DATA); };
  const unwipe = () => { if (wiped) update(() => wiped); setWiped(null); };
  return <Context value={{ data, game, now, update, wiped, wipe, unwipe }}>{children}</Context>;
}

export function useStore(): Store {
  const store = use(Context);
  if (!store) throw new Error('useStore necesita StoreProvider');
  return store;
}
