let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  return audioCtx;
}

export async function unlockAudio() {
  const ctx = getCtx();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

export function isAudioUnlocked() {
  const ctx = getCtx();
  return Boolean(ctx && ctx.state === 'running');
}

function playTones(tones, type = 'triangle', peak = 0.35) {
  const ctx = getCtx();
  if (!ctx || ctx.state !== 'running') return false;

  const now = ctx.currentTime;
  for (const tone of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone.type || type;
    osc.frequency.setValueAtTime(tone.freq, now + tone.start);

    gain.gain.setValueAtTime(0.001, now + tone.start);
    gain.gain.exponentialRampToValueAtTime(tone.peak || peak, now + tone.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + tone.start + tone.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + tone.start);
    osc.stop(now + tone.start + tone.dur + 0.02);
  }
  return true;
}

export function playOrderChime() {
  return playTones([
    { freq: 880, start: 0, dur: 0.14 },
    { freq: 1174.66, start: 0.16, dur: 0.24 },
  ]);
}

export function playReadyChime() {
  return playTones(
    [
      { freq: 523.25, start: 0, dur: 0.16, peak: 0.35 },
      { freq: 659.25, start: 0.14, dur: 0.16, peak: 0.38 },
      { freq: 783.99, start: 0.28, dur: 0.18, peak: 0.4 },
      { freq: 1046.5, start: 0.42, dur: 0.42, peak: 0.45 },
    ],
    'sine',
    0.4
  );
}
