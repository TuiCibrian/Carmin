import 'expo-sqlite/localStorage/install';
import { createContext, use, useState, type ReactNode } from 'react';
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

type Store = { data: AppData; update: (fn: (d: AppData) => AppData) => void };
const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(load);
  const update: Store['update'] = (fn) =>
    setData((prev) => {
      const next = fn(prev);
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  return <Context value={{ data, update }}>{children}</Context>;
}

export function useStore(): Store {
  const store = use(Context);
  if (!store) throw new Error('useStore necesita StoreProvider');
  return store;
}
