import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { backupAge } from '../lib/backup-date';
import { useStore } from '../lib/store';
import { useTheme } from './theme';
import { Button, Slab, Txt } from './ui';

// Solo existe en Safari de iPhone y iPad: true si se abrió desde la pantalla de inicio.
const standalone = (navigator as { standalone?: boolean }).standalone;
const REMIND = 30; // días

/** Una versión nueva ya descargada que espera para activarse. */
function useWaiting() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    let alive = true;
    const watch = (r: ServiceWorkerRegistration) => {
      const check = () => { if (alive && r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting); };
      check();
      r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', check));
    };
    navigator.serviceWorker?.ready.then(watch);
    return () => { alive = false; };
  }, []);
  return waiting;
}

function activate(worker: ServiceWorker) {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  worker.postMessage('activate');
}

export function WebNotices() {
  const { C, ui } = useTheme();
  const { data, now } = useStore();
  const waiting = useWaiting();
  // Pide al navegador que no borre los datos si le falta espacio.
  useEffect(() => { navigator.storage?.persist?.().catch(() => false); }, []);
  const age = data.log.length > 0 ? backupAge(now) : 0;
  return (
    <>
      {standalone === false && (
        <Slab edge={C.gold} style={ui.card}>
          <Txt kind="name">Instala Carmin antes de empezar</Txt>
          <Txt>En Safari, pulsa Compartir y «Añadir a pantalla de inicio». Después ábrela desde su icono.</Txt>
          <Txt kind="dim">Lo que registres aquí no pasa solo a la app instalada.</Txt>
        </Slab>
      )}
      {waiting && (
        <Slab style={ui.card}>
          <Txt kind="name">Hay una versión nueva</Txt>
          <Txt kind="dim">Tus datos se quedan como están.</Txt>
          <View style={ui.row}><Button label="Actualizar" onPress={() => activate(waiting)} /></View>
        </Slab>
      )}
      {age >= REMIND && (
        <Slab edge={C.gold} style={ui.card}>
          <Txt kind="name">Guarda una copia</Txt>
          <Txt>Tu progreso vive solo en este dispositivo y llevas {age} días sin guardar una copia.</Txt>
          <View style={ui.row}><Button quiet label="Ir a Ajustes" onPress={() => router.navigate('/editar')} /></View>
        </Slab>
      )}
    </>
  );
}

export function WebUpdates() {
  const { ui } = useTheme();
  const waiting = useWaiting();
  const [state, setState] = useState<'idle' | 'busy' | 'current' | 'offline' | 'login'>('idle');
  if (!('serviceWorker' in navigator)) return null;
  const check = async () => {
    setState('busy');
    try {
      const r = await navigator.serviceWorker.getRegistration();
      if (!r) throw new Error('Sin instalar');
      await r.update();
      setState(r.installing || r.waiting ? 'idle' : 'current');
    } catch (e) {
      console.info('No se pudo buscar la actualización', e);
      setState(navigator.onLine ? 'login' : 'offline');
    }
  };
  return (
    <>
      <Txt kind="heading">Actualizaciones</Txt>
      <Slab style={ui.card}>
        <Txt kind="dim">Carmin se actualiza sola al abrirla con conexión.</Txt>
        {state === 'current' && <Txt accessibilityLiveRegion="polite" >Tienes la última versión.</Txt>}
        {state === 'offline' && <Txt accessibilityLiveRegion="polite" >Necesitas conexión para buscar actualizaciones.</Txt>}
        {state === 'login' && <Txt accessibilityLiveRegion="polite" >No se pudo comprobar. Puede que tengas que volver a entrar con tu código.</Txt>}
        <View style={ui.row}>
          {waiting ? <Button label="Actualizar" onPress={() => activate(waiting)} /> : <Button quiet label="Buscar actualización" disabled={state === 'busy'} onPress={check} />}
          {state === 'login' && <Button label="Volver a entrar" onPress={() => location.assign('/entrar')} />}
        </View>
      </Slab>
    </>
  );
}
