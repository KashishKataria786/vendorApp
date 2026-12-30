let audioCtx = null;
let loopingAudioEl = null;
let activeLoopSoundId = null;
let activeLoopStopCb = null;
let vibrateIntervalId = null;
const wavUrlCache = new Map();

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
  let ok = false;
  if (ctx) {
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }
    ok = ctx.state === 'running';
  }
  // Ensure the shared HTMLAudioElement exists so user gestures warm it up too
  ensureAudioEl();
  return ok;
}

export function isAudioUnlocked() {
  const ctx = getCtx();
  return Boolean(ctx && ctx.state === 'running');
}

export const SOUND_OPTIONS = [
  { id: 'chime', label: 'Classic Chime', desc: 'Warm two-note chime' },
  { id: 'bell', label: 'Counter Bell', desc: 'Bright service desk ding' },
  { id: 'ascending', label: 'Happy Rise', desc: 'Upbeat four-note melody' },
  { id: 'alert', label: 'Loud Alert', desc: 'Sharp triple beep for noisy streets' },
  { id: 'pulse', label: 'Soft Ping', desc: 'Gentle modern double ping' },
];

function getToneSpec(soundId = 'chime') {
  switch (soundId) {
    case 'bell':
      return {
        gapAfter: 1.4,
        tones: [
          { freq: 1567.98, start: 0, dur: 0.45, type: 'sine', peak: 0.5 },
          { freq: 3135.96, start: 0, dur: 0.25, type: 'sine', peak: 0.16 },
          { freq: 2349.32, start: 0.01, dur: 0.35, type: 'sine', peak: 0.11 },
        ],
      };

    case 'ascending':
      return {
        gapAfter: 1.3,
        tones: [
          { freq: 523.25, start: 0, dur: 0.16, type: 'sine', peak: 0.45 },
          { freq: 659.25, start: 0.14, dur: 0.16, type: 'sine', peak: 0.48 },
          { freq: 783.99, start: 0.28, dur: 0.18, type: 'sine', peak: 0.5 },
          { freq: 1046.5, start: 0.42, dur: 0.42, type: 'sine', peak: 0.55 },
        ],
      };

    case 'alert':
      return {
        gapAfter: 1.1,
        tones: [
          { freq: 1046.5, start: 0, dur: 0.12, type: 'square', peak: 0.28 },
          { freq: 1046.5, start: 0.16, dur: 0.12, type: 'square', peak: 0.28 },
          { freq: 1318.5, start: 0.32, dur: 0.22, type: 'square', peak: 0.32 },
        ],
      };

    case 'pulse':
      return {
        gapAfter: 1.4,
        tones: [
          { freq: 698.46, start: 0, dur: 0.18, type: 'sine', peak: 0.38 },
          { freq: 880, start: 0.22, dur: 0.24, type: 'sine', peak: 0.38 },
        ],
      };

    case 'chime':
    default:
      return {
        gapAfter: 1.4,
        tones: [
          { freq: 880, start: 0, dur: 0.14, type: 'triangle', peak: 0.45 },
          { freq: 1174.66, start: 0.16, dur: 0.24, type: 'triangle', peak: 0.45 },
        ],
      };
  }
}

function sampleOscillator(type, phase) {
  const p = phase - Math.floor(phase);
  if (type === 'square') {
    return p < 0.5 ? 1 : -1;
  }
  if (type === 'triangle') {
    return p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
  }
  return Math.sin(2 * Math.PI * p);
}

function writeAscii(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function getWavUrl(soundId = 'chime') {
  if (typeof window === 'undefined' || typeof URL === 'undefined') return '';
  if (wavUrlCache.has(soundId)) return wavUrlCache.get(soundId);

  const spec = getToneSpec(soundId);
  const sampleRate = 22050;
  const maxEnd = Math.max(...spec.tones.map((t) => t.start + t.dur));
  const totalDuration = maxEnd + (spec.gapAfter ?? 1.2);
  const numSamples = Math.ceil(totalDuration * sampleRate);

  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    for (const tone of spec.tones) {
      if (t >= tone.start && t <= tone.start + tone.dur) {
        const local = t - tone.start;
        const attack = Math.min(1, local / 0.015);
        const release = Math.max(0, 1 - local / tone.dur);
        const env = attack * Math.pow(release, 1.4);
        sample += sampleOscillator(tone.type || 'triangle', tone.freq * local) * (tone.peak || 0.4) * env;
      }
    }

    const clamped = Math.max(-0.98, Math.min(0.98, sample));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  wavUrlCache.set(soundId, url);
  return url;
}

function ensureAudioEl() {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!loopingAudioEl) {
    loopingAudioEl = new Audio();
    loopingAudioEl.loop = true;
    loopingAudioEl.preload = 'auto';
    loopingAudioEl.setAttribute('playsinline', 'true');
  }
  return loopingAudioEl;
}

function setupMediaSession(title, artist) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    if (typeof window !== 'undefined' && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: title || 'Order Alert',
        artist: artist || 'Nukkad',
      });
    }
    const handleStop = () => {
      const cb = activeLoopStopCb;
      stopLoopingAlert();
      if (typeof cb === 'function') cb();
    };
    navigator.mediaSession.setActionHandler('pause', handleStop);
    navigator.mediaSession.setActionHandler('stop', handleStop);
  } catch {
    // ignore unsupported mediaSession actions
  }
}

function clearMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.setActionHandler('pause', null);
    navigator.mediaSession.setActionHandler('stop', null);
    navigator.mediaSession.metadata = null;
  } catch {
    // ignore
  }
}

export function playSoundEffect(soundId = 'chime') {
  const ctx = getCtx();
  if (ctx && ctx.state === 'running') {
    const spec = getToneSpec(soundId);
    const now = ctx.currentTime;
    for (const tone of spec.tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type || 'triangle';
      osc.frequency.setValueAtTime(tone.freq, now + tone.start);

      gain.gain.setValueAtTime(0.001, now + tone.start);
      gain.gain.exponentialRampToValueAtTime(tone.peak || 0.35, now + tone.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + tone.start + tone.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + tone.start);
      osc.stop(now + tone.start + tone.dur + 0.02);
    }
    return true;
  }
  return false;
}

/**
 * Starts a continuous looping HTML5 audio alert backed by an in-memory WAV
 * + MediaSession metadata so browsers keep ringing even after the phone
 * screen locks. It never auto-stops on a timeout; call stopLoopingAlert().
 */
export async function startLoopingAlert(soundId = 'chime', { title, artist, onStop } = {}) {
  const el = ensureAudioEl();
  if (!el) return false;

  activeLoopStopCb = onStop || null;

  if (activeLoopSoundId !== soundId || !el.src) {
    activeLoopSoundId = soundId;
    el.src = getWavUrl(soundId);
    el.load();
  }

  el.loop = true;
  el.volume = 1;
  setupMediaSession(title, artist);

  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([250, 120, 250]);
  }
  if (!vibrateIntervalId) {
    vibrateIntervalId = setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([250, 120, 250]);
      }
    }, 3000);
  }

  try {
    el.currentTime = 0;
  } catch {
    // ignore seek before ready
  }

  try {
    await el.play();
    return true;
  } catch {
    return false;
  }
}

export function stopLoopingAlert() {
  if (vibrateIntervalId) {
    clearInterval(vibrateIntervalId);
    vibrateIntervalId = null;
  }
  if (loopingAudioEl) {
    try {
      loopingAudioEl.pause();
      loopingAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
  activeLoopStopCb = null;
  clearMediaSession();
}

export function isLoopingAlertPlaying() {
  return Boolean(loopingAudioEl && !loopingAudioEl.paused);
}

export function playOrderChime(soundId = 'chime') {
  return playSoundEffect(soundId);
}

export function playReadyChime(soundId = 'ascending') {
  return playSoundEffect(soundId);
}
