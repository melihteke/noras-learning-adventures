import { textFor } from './content/lines.ts';

/**
 * Audio playback that also works on iPad/iPhone Safari.
 *
 * iOS only allows playback started from a user gesture. A media element that was played once inside a tap stays
 * "unlocked", so we use ONE shared <audio> element: it is unlocked on the first tap and then only its `src` changes.
 * If iOS still blocks a line (e.g. after the app was in the background), it is replayed on the next tap.
 */
const base = import.meta.env.BASE_URL;
let available = new Set<string>();
let token = 0;
let unlocked = false;
let blockedKey: string | null = null;
/** Resolves the promise of the line that is playing now, so callers never wait on an interrupted line. */
let finishCurrent: (() => void) | null = null;
const player = new Audio();
player.preload = 'auto';
player.setAttribute('playsinline', '');

const manifest = fetch(`${base}audio/manifest.json`, { cache: 'no-cache' })
  .then((r) => (r.ok ? r.json() : []))
  .then((keys: string[]) => (available = new Set(keys)))
  .catch(() => undefined);

/** Tiny silent WAV, used to unlock the shared element inside the first tap. */
function silentWav(): string {
  const samples = 800;
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + samples * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, samples * 2, true);
  let bin = '';
  new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}
const SILENT = silentWav();

/** Must run synchronously inside a user gesture (tap). Safe to call on every tap. */
function onGesture(): void {
  if (blockedKey) {
    const k = blockedKey;
    blockedKey = null;
    void say(k);
    return;
  }
  if (unlocked) return;
  unlocked = true;
  player.src = SILENT;
  player.play().catch((e: DOMException) => {
    if (e?.name === 'NotAllowedError') unlocked = false;
  });
  if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
}
document.addEventListener('pointerdown', onGesture, true);
document.addEventListener('touchend', onGesture, true);

export async function initAudio(): Promise<void> {
  await manifest;
}

export function stopSpeaking(): void {
  token++;
  player.pause();
  player.onended = player.onerror = null;
  const f = finishCurrent;
  finishCurrent = null;
  f?.();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

/** Speak a line by key. Resolves when playback ends (or is interrupted). */
export function say(key: string): Promise<void> {
  stopSpeaking();
  const my = token;
  if (available.has(key)) {
    return new Promise((resolve) => {
      finishCurrent = resolve;
      player.onended = player.onerror = () => resolve();
      player.src = `${base}audio/${key}.mp3`;
      player.play().then(
        () => (unlocked = true),
        (err: DOMException) => {
          // iOS blocked it: remember it and play it on the next tap.
          if (err?.name === 'NotAllowedError' && token === my) blockedKey = key;
          resolve();
        },
      );
    });
  }
  return browserSpeak(textFor(key) ?? '', my);
}

/** Speak several lines in a row; stops if something else starts speaking. */
export async function sayAll(...lineKeys: string[]): Promise<void> {
  for (const k of lineKeys) {
    const my = token + 1;
    await say(k);
    if (token !== my) return;
  }
}

function browserSpeak(text: string, my: number): Promise<void> {
  if (!text || !('speechSynthesis' in window)) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'nl-NL';
    u.rate = 0.85;
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('nl'));
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => resolve();
    if (token === my) speechSynthesis.speak(u);
    else resolve();
  });
}
