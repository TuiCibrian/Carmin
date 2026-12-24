import { NameAllRanks } from '../components/rank-names';
import { goBack, Screen, Txt } from '../components/ui';
import { useStore } from '../lib/store';

export default function Rangos() {
  const { game } = useStore();
  return (
    <Screen back title="Rangos">
      {game.unlocked ? <NameAllRanks onDone={goBack} /> : <Txt>Los nombres de los rangos se cambian en Ajustes.</Txt>}
    </Screen>
  );
}
