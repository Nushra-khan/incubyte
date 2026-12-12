/**
 * Button sounds: a short split-flap "clack", made with the Web Audio API so there are no audio files to load.
 * Sounds are on by default and can be turned off from the header; the choice is saved in this browser.
 */
const KEY = 'sound';
let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function soundEnabled(): boolean {
  return localStorage.getItem(KEY) !== 'off';
}

export function setSoundEnabled(on: boolean): void {
  if (on) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, 'off');
}

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null;
  context ??= new window.AudioContext();
  if (context.state === 'suspended') void context.resume();
  if (!noise) {
    // 60 ms of white noise, reused for every flap.
    noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.06), context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return context;
}

/** One flap hitting the stop: a filtered noise burst with a fast decay, plus a soft low knock. */
function flap(ctx: AudioContext, at: number, pitch: number, volume: number): void {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = pitch;
  band.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.045);
  source.connect(band).connect(gain).connect(ctx.destination);
  source.start(at);
  source.stop(at + 0.06);

  const knock = ctx.createOscillator();
  knock.frequency.setValueAtTime(pitch / 18, at);
  const knockGain = ctx.createGain();
  knockGain.gain.setValueAtTime(volume * 0.5, at);
  knockGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
  knock.connect(knockGain).connect(ctx.destination);
  knock.start(at);
  knock.stop(at + 0.04);
}

export type SoundKind = 'tap' | 'confirm' | 'danger';

/** tap: one flap. confirm: two quick flaps, for submit buttons. danger: one lower flap, for destructive actions. */
export function playSound(kind: SoundKind = 'tap'): void {
  if (!soundEnabled()) return;
  const ctx = audio();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (kind === 'confirm') {
    flap(ctx, now, 2600, 0.22);
    flap(ctx, now + 0.07, 3200, 0.2);
  } else if (kind === 'danger') {
    flap(ctx, now, 1300, 0.25);
  } else {
    flap(ctx, now, 2400, 0.18);
  }
}

/** Which sound a clicked element should make, or null for none (disabled buttons, plain text). */
export function soundFor(target: EventTarget | null): SoundKind | null {
  if (!(target instanceof Element)) return null;
  const control = target.closest<HTMLElement>('button, a, [role="button"], label[for], input[type="checkbox"], input[type="radio"]');
  if (!control || control.matches(':disabled, [aria-disabled="true"]')) return null;
  if (control.matches('.btn-danger, [data-sound="danger"]')) return 'danger';
  if (control.matches('button[type="submit"], [data-sound="confirm"]')) return 'confirm';
  return 'tap';
}
