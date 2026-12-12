import type { EventCategory } from '../api/types';
import { routeLetter, ticketColour } from '../utils/categoryStyle';
import { categoryName } from '../utils/format';

/**
 * A transit-style line bullet for a category, drawn as a pool ball: a glossy circle in the
 * category colour with the line letter on a white disc. It spins when its ticket is hovered.
 */
export function RouteBullet({ category, className = '' }: { category: EventCategory; className?: string }) {
  return (
    <span role="img" aria-label={`Category: ${categoryName(category)}`} className={`pool-ball ball-spin h-8 w-8 ${ticketColour[category]} ${className}`}>
      <span className="pool-ball-disc text-[0.7rem]">{routeLetter[category]}</span>
    </span>
  );
}
