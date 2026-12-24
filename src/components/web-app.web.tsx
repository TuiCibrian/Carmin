import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { backupAge } from '../lib/backup-date';
import { useStore } from '../lib/store';
import { Button, C, Slab, ui } from './ui';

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
  const { data, now } = useStore();
  const waiting = useWaiting();
  // Pide al navegador que no borre los datos si le falta espacio.
  useEffect(() => { navigator.storage?.persist?.().catch(() => false); }, []);
  const age = data.log.length > 0 ? backupAge(now) : 0;
  return (
    <>
      {standalone === false && (
        <Slab edge={C.gold} style={ui.card}>
          <Text style={ui.name}>Instala Carmin antes de empezar</Text>
          <Text style={ui.text}>En Safari, pulsa Compartir y «Añadir a pantalla de inicio». Después ábrela desde su icono.</Text>
          <Text style={ui.dim}>Lo que registres aquí no pasa solo a la app instalada.</Text>
        </Slab>
      )}
      {waiting && (
        <Slab edge={C.accent} style={ui.card}>
          <Text style={ui.name}>Hay una versión nueva</Text>
          <Text style={ui.dim}>Tus datos se quedan como están.</Text>
          <View style={ui.row}><Button label="Actualizar" onPress={() => activate(waiting)} /></View>
        </Slab>
      )}
      {age >= REMIND && (
        <Slab edge={C.gold} style={ui.card}>
          <Text style={ui.name}>Guarda una copia</Text>
          <Text style={ui.text}>Tu progreso vive solo en este dispositivo y llevas {age} días sin guardar una copia.</Text>
          <View style={ui.row}><Button quiet label="Ir a Editar" onPress={() => router.navigate('/editar')} /></View>
        </Slab>
      )}
    </>
  );
}

export function WebUpdates() {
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
      <Text style={ui.heading}>Actualizaciones</Text>
      <Slab edge={C.accent} style={ui.card}>
        <Text style={ui.dim}>Carmin se actualiza sola al abrirla con conexión.</Text>
        {state === 'current' && <Text accessibilityLiveRegion="polite" style={ui.text}>Tienes la última versión.</Text>}
        {state === 'offline' && <Text accessibilityLiveRegion="polite" style={ui.text}>Necesitas conexión para buscar actualizaciones.</Text>}
        {state === 'login' && <Text accessibilityLiveRegion="polite" style={ui.text}>No se pudo comprobar. Puede que tengas que volver a entrar con tu código.</Text>}
        <View style={ui.row}>
          {waiting ? <Button label="Actualizar" onPress={() => activate(waiting)} /> : <Button quiet label="Buscar actualización" disabled={state === 'busy'} onPress={check} />}
          {state === 'login' && <Button label="Volver a entrar" onPress={() => location.assign('/entrar')} />}
        </View>
      </Slab>
    </>
  );
}
