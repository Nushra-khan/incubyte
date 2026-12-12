/**
 * A small side-on metro train: one carriage and a violet engine with a windscreen,
 * headlight and four wheels. Decorative only. The same drawing is inlined in index.html
 * for the loading splash, so keep the two in step.
 */
export function TrainIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 104 36" className={className} aria-hidden="true" focusable="false">
      {/* Carriage */}
      <rect x="2" y="7" width="44" height="21" rx="4" fill="#1b1b1f" />
      <rect x="7" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <rect x="19" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <rect x="31" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <rect x="5" y="21" width="38" height="2.5" rx="1.25" fill="#86e05a" />
      {/* Coupler */}
      <rect x="45" y="20" width="6" height="3" fill="#1b1b1f" />
      {/* Engine */}
      <path d="M50 11a4 4 0 0 1 4-4h28c11 0 18 8 18 17v4H50z" fill="#6a45f5" stroke="#1b1b1f" strokeWidth="2" />
      <path d="M83 10c7 1 11 5 13 10H83z" fill="#fff" />
      <rect x="56" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <rect x="68" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <circle cx="98" cy="24" r="1.8" fill="#fff3a0" />
      {/* Wheels */}
      {[12, 36, 60, 88].map((cx) => (
        <circle key={cx} cx={cx} cy="30" r="4" fill="#1b1b1f" stroke="#9aa0a8" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

const CARRIAGE_COLOURS = ['#ff9466', '#86e05a', '#62c6f2', '#c9a2ff'];

/** A long train for the landing page: one carriage per line, pulled by the engine. */
export function LongTrainIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 254 36" className={className} aria-hidden="true" focusable="false">
      {CARRIAGE_COLOURS.map((colour, i) => {
        const x = 2 + i * 50;
        return (
          <g key={colour}>
            <rect x={x} y="7" width="44" height="21" rx="4" fill={colour} stroke="#1b1b1f" strokeWidth="2" />
            <rect x={x + 5} y="11" width="9" height="7" rx="1.5" fill="#fff" stroke="#1b1b1f" strokeWidth="1" />
            <rect x={x + 17.5} y="11" width="9" height="7" rx="1.5" fill="#fff" stroke="#1b1b1f" strokeWidth="1" />
            <rect x={x + 30} y="11" width="9" height="7" rx="1.5" fill="#fff" stroke="#1b1b1f" strokeWidth="1" />
            <rect x={x + 3} y="21" width="38" height="2.5" rx="1.25" fill="#1b1b1f" opacity="0.35" />
            <rect x={x + 44} y="20" width="6" height="3" fill="#1b1b1f" />
            {[x + 10, x + 34].map((cx) => (
              <circle key={cx} cx={cx} cy="30" r="4" fill="#1b1b1f" stroke="#9aa0a8" strokeWidth="1.5" />
            ))}
          </g>
        );
      })}
      {/* Engine */}
      <path d="M200 11a4 4 0 0 1 4-4h28c11 0 18 8 18 17v4h-50z" fill="#6a45f5" stroke="#1b1b1f" strokeWidth="2" />
      <path d="M233 10c7 1 11 5 13 10h-13z" fill="#fff" />
      <rect x="206" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <rect x="218" y="11" width="9" height="7" rx="1.5" fill="#fff" />
      <circle cx="248" cy="24" r="1.8" fill="#fff3a0" />
      {[210, 238].map((cx) => (
        <circle key={cx} cx={cx} cy="30" r="4" fill="#1b1b1f" stroke="#9aa0a8" strokeWidth="1.5" />
      ))}
    </svg>
  );
}
