import type { CSSProperties } from 'react';
import type { EventCategory } from '../api/types';
import { routeLetter, ticketColour } from '../utils/categoryStyle';

const CARS: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

/** A category bullet drawn as a glossy pool ball: coloured sphere, white disc, letter. */
export function PoolBall({
  category,
  className = '',
  style,
}: {
  category: EventCategory;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span style={style} className={`pool-ball h-7 w-7 ${ticketColour[category]} ${className}`}>
      <span className="pool-ball-disc">{routeLetter[category]}</span>
    </span>
  );
}

function Wheels() {
  return (
    <span className="absolute -bottom-2 inset-x-2 flex justify-between">
      <span className="rail-wheel" />
      <span className="rail-wheel" />
    </span>
  );
}

/**
 * The bottom strip of the departures board: a metro track with a train running along it.
 * Each carriage carries one category's line bullet as a pool ball. Purely decorative.
 * With reduced motion the train stays parked in the middle of the track.
 */
export function RailLine() {
  return (
    <div aria-hidden="true" className="relative h-[5.5rem] overflow-hidden border-t-2 border-[#2a2d33] bg-[#0b0c0e]">
      <div className="rail-track absolute inset-x-0 bottom-3 h-4" />
      <div className="rail-train absolute bottom-[2.2rem] flex items-end gap-1.5">
        {CARS.map((category) => (
          <span key={category} className={`relative grid h-10 w-20 place-items-center rounded-md border-2 border-ticket-ink ${ticketColour[category]}`}>
            <span className="absolute inset-x-2 top-1.5 h-1 rounded-full bg-ticket-ink/25" />
            <PoolBall category={category} className="rail-ball" />
            <Wheels />
          </span>
        ))}
        <span className="relative grid h-10 w-24 place-items-center rounded-l-md rounded-r-[1.75rem] border-2 border-ticket-ink bg-signal">
          <span className="absolute right-3 top-1.5 h-4 w-6 rounded-r-xl rounded-l-sm bg-ticket-ink/80" />
          <span className="absolute left-2 top-2 font-board text-[10px] font-bold text-ticket-ink">DEP</span>
          <span className="rail-headlight absolute -right-1 bottom-2 h-2 w-2 rounded-full bg-white" />
          <Wheels />
        </span>
      </div>
    </div>
  );
}
