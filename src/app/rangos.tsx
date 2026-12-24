import { Text } from 'react-native';
import { NameAllRanks } from '../components/rank-names';
import { goBack, Screen, ui } from '../components/ui';
import { useStore } from '../lib/store';

export default function Rangos() {
  const { game } = useStore();
  return (
    <Screen back title="Rangos">
      {game.unlocked ? <NameAllRanks onDone={goBack} /> : <Text style={ui.text}>Los nombres de los rangos se cambian en Editar.</Text>}
    </Screen>
  );
}
