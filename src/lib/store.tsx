import 'expo-sqlite/localStorage/install';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { play, type Game } from './game';
import { DEFAULT_DATA, parseData, type AppData } from './model';

const KEY = 'carmin.data';

function load(): AppData {
  if (typeof localStorage === 'undefined') return DEFAULT_DATA;
  const raw = localStorage.getItem(KEY);
  try {
    return parseData(raw);
  } catch (e) {
    // Conserva los datos ilegibles antes de que un guardado los sobrescriba.
    if (raw) localStorage.setItem(`${KEY}.backup.${Date.now()}`, raw);
    console.warn('No se pudieron leer los datos guardados', e);
    return DEFAULT_DATA;
  }
}

type Store = { data: AppData; game: Game; update: (fn: (d: AppData) => AppData) => void };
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
  return <Context value={{ data, game, update }}>{children}</Context>;
}

export function useStore(): Store {
  const store = use(Context);
  if (!store) throw new Error('useStore necesita StoreProvider');
  return store;
}
