'use client';

let sharedAudioCtx: AudioContext | null = null;
let audioUnlocked = false;
let ringingIntervalId: number | null = null;
const listeners = new Set<() => void>();

function notifyAudioListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeAudioState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAudioUnlocked(): boolean {
  return audioUnlocked;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }

  const AudioContextClass =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioContextClass) {
    return null;
  }

  sharedAudioCtx = new AudioContextClass();
  return sharedAudioCtx;
}

function scheduleBellStrike(
  ctx: AudioContext,
  baseFreq: number,
  startOffset: number,
  duration: number,
  peakGain: number
) {
  const startTime = ctx.currentTime + startOffset;

  // Fundamental (sine) + harmônico metálico de campainha (triangle 2x + sine 3x suave)
  const partials: { freq: number; type: OscillatorType; gainRatio: number; decay: number }[] = [
    { freq: baseFreq, type: 'sine', gainRatio: 1, decay: duration },
    { freq: baseFreq * 2, type: 'triangle', gainRatio: 0.35, decay: duration * 0.65 },
    { freq: baseFreq * 3, type: 'sine', gainRatio: 0.12, decay: duration * 0.4 },
  ];

  for (const partial of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = partial.type;
    osc.frequency.setValueAtTime(partial.freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(
      peakGain * partial.gainRatio,
      startTime + 0.01
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + partial.decay
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + partial.decay + 0.03);
  }
}

/**
 * Toca uma campainha de recepção (ding-dong harmônico) via Web Audio API.
 * Retorna true se o navegador permitiu a reprodução, ou false se o autoplay ainda estiver bloqueado.
 */
export async function playNotificationChime(): Promise<boolean> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    return false;
  }

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  if (ctx.state !== 'running') {
    return false;
  }

  // Campainha dupla "ding-dong" (E5 -> C5/A5 suave com ressonância de sino)
  scheduleBellStrike(ctx, 783.99, 0, 0.55, 0.24); // Sol5
  scheduleBellStrike(ctx, 659.25, 0.24, 0.75, 0.24); // Mi5

  if (!audioUnlocked) {
    audioUnlocked = true;
    notifyAudioListeners();
  }

  return true;
}

/**
 * Inicia toque contínuo da campainha a cada 2,6s até `stopRingingBell()` ser chamado.
 */
export function startRingingBell(onStatus?: (played: boolean) => void): void {
  if (typeof window === 'undefined') {
    return;
  }

  const ringOnce = () => {
    void playNotificationChime().then((played) => {
      onStatus?.(played);
    });
  };

  if (ringingIntervalId !== null) {
    return;
  }

  ringOnce();
  ringingIntervalId = window.setInterval(ringOnce, 2600);
}

export function stopRingingBell(): void {
  if (typeof window === 'undefined') {
    return;
  }

  if (ringingIntervalId !== null) {
    window.clearInterval(ringingIntervalId);
    ringingIntervalId = null;
  }
}
