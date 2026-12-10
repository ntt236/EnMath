"use client";

export type AccentMode = "en-GB";

let activeAudio: HTMLAudioElement | null = null;
let playbackToken = 0;
let pendingFallbackTimer: number | null = null;

// In-memory Blob URL cache so replaying any word/phrase is 0ms instant
const audioUrlCache = new Map<string, string>();

/**
 * Stops any ongoing UK audio or fallback browser speech cleanly.
 */
export function stopSpeech(): void {
  playbackToken += 1;
  if (pendingFallbackTimer !== null) {
    window.clearTimeout(pendingFallbackTimer);
    pendingFallbackTimer = null;
  }
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Keeps API compatibility; pre-warms fallback voices only if ever needed offline.
 */
export function warmupVoices(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.getVoices();
}

function splitIntoChunks(text: string, maxLen = 175): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[.!?])\s+/);
  let buf = "";

  for (const s of sentences) {
    if (s.length > maxLen) {
      if (buf) {
        chunks.push(buf.trim());
        buf = "";
      }
      const words = s.split(" ");
      for (const w of words) {
        if ((buf + " " + w).trim().length > maxLen) {
          if (buf) chunks.push(buf.trim());
          buf = w;
        } else {
          buf = (buf + " " + w).trim();
        }
      }
    } else if ((buf + " " + s).trim().length > maxLen) {
      if (buf) chunks.push(buf.trim());
      buf = s;
    } else {
      buf = (buf + " " + s).trim();
    }
  }
  if (buf) chunks.push(buf.trim());
  return chunks;
}

async function fetchBritishAudioUrl(
  chunk: string,
  slow: boolean
): Promise<string> {
  const cacheKey = `${slow ? "1" : "0"}|${chunk.toLowerCase()}`;
  const cached = audioUrlCache.get(cacheKey);
  if (cached) return cached;

  const url = `/api/tts?text=${encodeURIComponent(chunk)}&slow=${slow ? "1" : "0"}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TTS HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  audioUrlCache.set(cacheKey, objectUrl);
  return objectUrl;
}

function speakWithBrowserFallback(
  text: string,
  slow: boolean,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const spokenText = slow ? text.trim().replace(/\s+/g, ", ") : text.trim();
  pendingFallbackTimer = window.setTimeout(() => {
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = "en-GB";
    utterance.rate = slow ? 0.6 : 0.95;
    utterance.pitch = 1;

    const voices = synth.getVoices();
    const gbVoices = voices.filter(
      (v) => v.lang.toLowerCase().replace("_", "-") === "en-gb"
    );
    const chosen =
      (slow ? gbVoices.find((v) => v.localService) : undefined) ??
      gbVoices.find(
        (v) =>
          v.name.includes("Natural") ||
          v.name.includes("Google") ||
          v.name.includes("Daniel")
      ) ??
      gbVoices[0] ??
      voices.find((v) => v.lang.toLowerCase().startsWith("en"));

    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    synth.speak(utterance);
  }, 40);
}

/**
 * Plays consistent British English (UK / en-GB) pronunciation across all browsers & phones
 * using server-cached UK MP3 audio, with automatic slow mode and offline fallback.
 */
export function speakEnglish(
  text: string,
  options?: {
    accent?: AccentMode;
    slow?: boolean;
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (typeof window === "undefined") return false;
  const trimmed = text.trim();
  if (!trimmed) return false;

  stopSpeech();
  const currentToken = playbackToken;
  const isSlow =
    Boolean(options?.slow) ||
    (options?.rate !== undefined && options.rate <= 0.75);

  const chunks = splitIntoChunks(trimmed);
  if (chunks.length === 0) return false;

  void (async () => {
    let started = false;
    try {
      for (const chunk of chunks) {
        if (currentToken !== playbackToken) return;
        const objectUrl = await fetchBritishAudioUrl(chunk, isSlow);
        if (currentToken !== playbackToken) return;

        await new Promise<void>((resolve, reject) => {
          const audio = new Audio(objectUrl);
          audio.playbackRate = isSlow ? 0.78 : 1.0;
          // Preserve natural British pitch when slowed down
          const audioWithPitch = audio as HTMLAudioElement & {
            preservesPitch?: boolean;
            webkitPreservesPitch?: boolean;
          };
          audioWithPitch.preservesPitch = true;
          audioWithPitch.webkitPreservesPitch = true;

          activeAudio = audio;
          audio.onplay = () => {
            if (!started && currentToken === playbackToken) {
              started = true;
              options?.onStart?.();
            }
          };
          audio.onended = () => {
            if (activeAudio === audio) activeAudio = null;
            resolve();
          };
          audio.onerror = () => {
            if (activeAudio === audio) activeAudio = null;
            reject(new Error("Audio playback failed"));
          };

          const playPromise = audio.play();
          if (playPromise) {
            playPromise.catch(reject);
          }
        });
      }

      if (currentToken === playbackToken) {
        options?.onEnd?.();
      }
    } catch {
      if (currentToken !== playbackToken) return;
      // Offline / blocked audio fallback -> British English Web Speech API
      speakWithBrowserFallback(trimmed, isSlow, options?.onStart, options?.onEnd);
    }
  })();

  return true;
}
