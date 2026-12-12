import type { EventCategory } from '../api/types';

/** Ticket paper colour for each category (literal class names so Tailwind keeps them). */
export const ticketColour: Record<EventCategory, string> = {
  CONCERT: 'bg-ticket-concert',
  CONFERENCE: 'bg-ticket-conference',
  SPORTS: 'bg-ticket-sports',
  THEATRE: 'bg-ticket-theatre',
};

/** One-letter route bullet for each category, like a transit line. */
export const routeLetter: Record<EventCategory, string> = {
  CONCERT: 'C',
  CONFERENCE: 'F',
  SPORTS: 'S',
  THEATRE: 'T',
};
