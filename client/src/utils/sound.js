// A soft two-note "pop" for incoming messages, generated with the Web Audio API
// so no audio file has to be downloaded.

let context = null;
let lastPlayedAt = 0;

/** Several messages arriving together play the sound only once. */
const MIN_GAP_MS = 400;

/**
 * Browsers only allow audio after the user has interacted with the page,
 * so this is called from the first taps and key presses (see ChatContext).
 */
export function unlockSound() {
  if (!context) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    context = new AudioContextClass();
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
}

export function playMessageSound() {
  if (!context || context.state !== 'running') return;

  const nowMs = performance.now();
  if (nowMs - lastPlayedAt < MIN_GAP_MS) return;
  lastPlayedAt = nowMs;

  const start = context.currentTime;
  const volume = context.createGain();
  volume.gain.value = 0.12;
  volume.connect(context.destination);

  // Two short sine notes, the second a fifth higher, each fading out quickly.
  for (const [frequency, delay] of [
    [880, 0],
    [1320, 0.085],
  ]) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const at = start + delay;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, at);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(1, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);

    oscillator.connect(envelope).connect(volume);
    oscillator.start(at);
    oscillator.stop(at + 0.25);
  }
}
