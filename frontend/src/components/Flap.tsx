type FlapSize = 'sm' | 'md' | 'xl';
type FlapTone = 'default' | 'signal' | 'go' | 'hot' | 'stop';

const tones: Record<FlapTone, string> = {
  default: 'text-flap-text',
  signal: 'text-signal',
  go: 'text-go',
  hot: 'text-[#ff6b4a]',
  stop: 'text-[#ff5a6e]',
};

const sizes: Record<FlapSize, string> = {
  sm: 'h-6 min-w-[1.1rem] text-[13px]',
  md: 'h-8 min-w-[1.45rem] text-[17px]',
  xl: 'h-14 min-w-[2.4rem] text-[34px]',
};

interface FlapWordProps {
  text: string;
  /** What a screen reader should hear, e.g. "Tickets: 2". Defaults to the text. Pass "" for purely decorative flaps. */
  label?: string;
  size?: FlapSize;
  /** Character colour: the default flap text, or the signal accent for headline boards. */
  tone?: FlapTone;
  className?: string;
}

/**
 * Text printed on split-flap tiles, one character per flap.
 * Each flap is keyed by its character, so a changed value remounts the flap and plays the flip.
 */
export function FlapWord({ text, label, size = 'md', tone = 'default', className = '' }: FlapWordProps) {
  return (
    <span
      {...(label === '' ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? text })}
      className={`inline-flex gap-[2px] ${className}`}
    >
      {Array.from(text).map((char, index) => (
        <span
          key={`${index}-${char}`}
          aria-hidden="true"
          className={`flap-flip relative inline-grid place-items-center rounded-flap bg-flap px-[3px] font-board font-semibold ${tones[tone]} ${sizes[size]}`}
        >
          {char === ' ' ? ' ' : char}
          <span className="absolute inset-x-0 top-1/2 h-px bg-flap-seam" />
        </span>
      ))}
    </span>
  );
}
