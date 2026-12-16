import { summarizeGame } from '../lib/gameSummary.js';
import { BigNumber, Cascade, CascadeCard } from './Cascade.jsx';

// Everyone best first, with how far back they are.
export default function FinalTable({ game, colors }) {
  const { ranked } = summarizeGame(game);
  return (
    <Cascade label="Standings">
      {ranked.map(({ player, total, place }) => (
        <CascadeCard key={player.id} name={player.name} color={colors[player.id]} compact place={place} note={place > 1 && `${total - ranked[0].total} behind`}>
          <BigNumber>{total}</BigNumber>
        </CascadeCard>
      ))}
    </Cascade>
  );
}
