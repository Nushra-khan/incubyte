import type { EventCategory } from '../api/types';
import { routeLetter, ticketColour } from '../utils/categoryStyle';
import { categoryName } from '../utils/format';

/** A transit-style line bullet for a category: a coloured circle with one letter. */
export function RouteBullet({ category, className = '' }: { category: EventCategory; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Category: ${categoryName(category)}`}
      className={`inline-grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ticket-ink font-board text-sm font-semibold text-ticket-ink ${ticketColour[category]} ${className}`}
    >
      {routeLetter[category]}
    </span>
  );
}
