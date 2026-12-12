const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-28 w-28 text-3xl' } as const;
const COLOURS = ['bg-ticket-concert', 'bg-ticket-conference', 'bg-ticket-sports', 'bg-ticket-theatre'];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

/** Picks the same ticket colour for the same name every time. */
function colourFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return COLOURS[Math.abs(hash) % COLOURS.length];
}

/** A person's profile photo, or their initials on a ticket colour when they have none. */
export function Avatar({
  name,
  avatar,
  size = 'md',
  className = '',
}: {
  name: string;
  avatar?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const base = `inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-ticket-ink ${SIZES[size]} ${className}`;
  if (avatar) return <img src={avatar} alt={name} className={`${base} object-cover`} />;
  return (
    <span className={`${base} ${colourFor(name)} font-board font-semibold text-ticket-ink`} title={name}>
      {initials(name)}
    </span>
  );
}
