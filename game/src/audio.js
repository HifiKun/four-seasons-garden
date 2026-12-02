// Tiny WebAudio sound effects, synthesized — no audio files to load.
// The context is created on the first user gesture, so it never blocks loading.
export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume, when = 0, lowpass = 1200) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(t0);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.06, 'triangle', 0.08);
    },
    plant() {
      tone(300, 0.09, 'sine', 0.12, 0, 520);
      noise(0.08, 0.05, 0, 900);
    },
    dig() {
      noise(0.12, 0.12, 0, 500);
      tone(140, 0.08, 'triangle', 0.08, 0.02, 90);
    },
    water() {
      noise(0.35, 0.1, 0, 1600);
      noise(0.3, 0.07, 0.08, 2400);
    },
    harvest() {
      tone(523, 0.1, 'triangle', 0.12);
      tone(659, 0.1, 'triangle', 0.12, 0.08);
      tone(784, 0.16, 'triangle', 0.12, 0.16);
    },
    coin() {
      tone(988, 0.07, 'square', 0.05);
      tone(1319, 0.12, 'square', 0.05, 0.06);
    },
    error() {
      tone(180, 0.12, 'sawtooth', 0.06, 0, 120);
    },
    day() {
      tone(392, 0.12, 'sine', 0.1);
      tone(523, 0.12, 'sine', 0.1, 0.1);
      tone(659, 0.2, 'sine', 0.1, 0.2);
    },
    rain() {
      noise(0.8, 0.05, 0, 2000);
    },
  };
}
