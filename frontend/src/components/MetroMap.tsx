import { memo } from 'react';
import type { EventCategory, TicketEvent } from '../api/types';
import { boardDate, categoryName } from '../utils/format';

/** Category colours as CSS variables, so the SVG strokes follow the ticket palette. */
const LINE_COLOUR: Record<EventCategory, string> = {
  CONCERT: 'var(--ticket-concert)',
  CONFERENCE: 'var(--ticket-conference)',
  SPORTS: 'var(--ticket-sports)',
  THEATRE: 'var(--ticket-theatre)',
};
const LINES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

// Geometry, in viewBox units (1000 × 150).
const TRUNK_Y = 104;
const HUB_X = 420;
const STOP_XS = [560, 680, 800, 920];
const TRAIN_FRONT = 350;

function fit(text: string, width: number): string {
  const upper = text.toUpperCase();
  return upper.length > width ? upper.slice(0, width - 1) + '…' : upper;
}

/** Where each category line starts: a terminus station, staggered like a real map. */
function terminus(index: number) {
  return { x: 70 + index * 40, y: 18 + index * 16 };
}

/**
 * Each category line runs right from its terminus and makes one smooth 45° bend down into
 * the Departures interchange. The lines stay 16 units apart all the way, as on a metro map.
 */
function linePath(index: number): string {
  const { x, y } = terminus(index);
  const endX = HUB_X - 30 + index * 16;
  const turnX = endX - (TRUNK_Y - y);
  const r = 9; // corner rounding
  return `M ${x} ${y} H ${turnX - r} Q ${turnX} ${y} ${turnX + r * 0.7} ${y + r * 0.7} L ${endX} ${TRUNK_Y}`;
}

function Train() {
  const car = (x: number, stripe: string, key: string) => (
    <g key={key}>
      <rect x={x} y={78} width={62} height={22} rx={5} fill="var(--ticket-ink)" />
      {[8, 22, 36].map((dx) => (
        <rect key={dx} x={x + dx} y={83} width={10} height={7} rx={1.5} fill="#fff" />
      ))}
      <rect x={x + 4} y={93} width={54} height={3} rx={1.5} fill={stripe} />
      <circle cx={x + 12} cy={101} r={3} fill="#9aa0a8" />
      <circle cx={x + 50} cy={101} r={3} fill="#9aa0a8" />
    </g>
  );
  const engineX = TRAIN_FRONT - 72;

  return (
    <g className="metro-train">
      {LINES.slice(0, 3).map((category, i) => car(engineX - (3 - i) * 66, LINE_COLOUR[category], category))}
      <path
        d={`M ${engineX} 83 a 5 5 0 0 1 5 -5 H ${TRAIN_FRONT - 18} q 18 0 18 16 v 6 H ${engineX} Z`}
        fill="var(--ticket-action)"
      />
      <rect x={TRAIN_FRONT - 26} y={83} width={14} height={8} rx={2} fill="#fff" />
      <rect x={engineX + 8} y={83} width={10} height={7} rx={1.5} fill="#fff" />
      <rect x={engineX + 22} y={83} width={10} height={7} rx={1.5} fill="#fff" />
      <circle cx={engineX + 12} cy={101} r={3} fill="#9aa0a8" />
      <circle cx={TRAIN_FRONT - 14} cy={101} r={3} fill="#9aa0a8" />
      <circle cx={TRAIN_FRONT - 2} cy={96} r={2.5} fill="#fff8c4" />
    </g>
  );
}

/**
 * A metro map of the next few events: the four category lines run into Departures
 * station, a train pulls in when the page opens, and the line carries on through a stop
 * for each upcoming event. It repeats what the tickets below say, so screen readers skip it.
 */
export const MetroMap = memo(function MetroMap({ events }: { events: TicketEvent[] }) {
  const stops = events.slice(0, STOP_XS.length);

  return (
    <svg viewBox="0 0 1000 150" className="block h-auto w-full" aria-hidden="true" focusable="false">
      {LINES.map((category, i) => {
        const start = terminus(i);
        return (
          <g key={category}>
            <path d={linePath(i)} fill="none" stroke={LINE_COLOUR[category]} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={start.x} cy={start.y} r={6} fill="#fff" stroke={LINE_COLOUR[category]} strokeWidth={4} />
            <text
              x={start.x - 13}
              y={start.y}
              dominantBaseline="central"
              textAnchor="end"
              fontFamily="var(--font-board)"
              fontSize={10}
              fontWeight={700}
              fill="var(--ticket-ink)"
            >
              {categoryName(category).toUpperCase()}
            </text>
          </g>
        );
      })}

      {/* The trunk line: track in, through the station, out past each event stop. */}
      <line x1={-10} y1={TRUNK_Y} x2={1010} y2={TRUNK_Y} stroke="var(--ticket-ink)" strokeWidth={5} />

      {stops.map((event, i) => {
        const x = STOP_XS[i];
        const date = boardDate(event.startsAt);
        return (
          <g key={event.id} fontFamily="var(--font-board)" textAnchor="middle" fill="var(--ticket-ink)">
            <circle cx={x} cy={TRUNK_Y} r={8} fill="#fff" stroke={LINE_COLOUR[event.category]} strokeWidth={5} />
            <text x={x} y={TRUNK_Y - 18} fontSize={11} fontWeight={600} opacity={0.7}>
              {date.day} {date.month}
            </text>
            <text x={x} y={TRUNK_Y + 28} fontSize={12} fontWeight={700}>
              {fit(event.name, 13)}
            </text>
          </g>
        );
      })}

      <Train />

      {/* Departures interchange */}
      <g fontFamily="var(--font-board)" textAnchor="middle">
        <rect x={HUB_X - 46} y={TRUNK_Y - 13} width={92} height={26} rx={13} fill="#fff" stroke="var(--ticket-ink)" strokeWidth={4} />
        <circle cx={HUB_X - 24} cy={TRUNK_Y} r={4} fill="var(--ticket-ink)" />
        <circle cx={HUB_X} cy={TRUNK_Y} r={4} fill="var(--ticket-ink)" />
        <circle cx={HUB_X + 24} cy={TRUNK_Y} r={4} fill="var(--ticket-ink)" />
        <text x={HUB_X} y={TRUNK_Y + 32} fontSize={12} fontWeight={700} fill="var(--ticket-ink)">
          DEPARTURES
        </text>
      </g>
    </svg>
  );
});
