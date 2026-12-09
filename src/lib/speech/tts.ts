"use client";

export type AccentMode = "en-GB" | "en-US";

let pendingSpeakTimer: number | null = null;

/**
 * Ensures browser voices are pre-loaded (Chrome loads voices asynchronously).
 */
export function warmupVoices(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.getVoices();
}

/**
 * Web Speech API wrapper tuned for English Math vocabulary & sentences.
 * Fixes two Chrome/Edge bugs:
 *  1. Calling cancel() + speak() in the same tick can drop utterances or ignore rate.
 *  2. Cloud "Google ..." voices often ignore subtle rates (0.7) -> for slow mode,
 *     prefer local OS voices (which honor playback rate accurately) + use rate 0.5
 *     + insert slight natural pauses between multi-word terms.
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
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }

  const synth = window.speechSynthesis;
  if (pendingSpeakTimer !== null) {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }

  synth.cancel();

  const accent = options?.accent ?? "en-GB";
  const isSlow = Boolean(options?.slow) || (options?.rate !== undefined && options.rate <= 0.75);
  const rate = isSlow ? 0.5 : (options?.rate ?? 0.95);

  // Add subtle pause between words in slow mode so multi-word math terms sound crisp
  const spokenText = isSlow
    ? text.trim().replace(/\s+/g, ", ")
    : text.trim();

  const runSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = accent;
    utterance.rate = rate;
    utterance.pitch = 1;

    const voices = synth.getVoices();
    if (voices.length > 0) {
      const targetLang = accent.toLowerCase();
      const matchingLang = voices.filter(
        (v) => v.lang.toLowerCase().replace("_", "-") === targetLang
      );

      let chosen: SpeechSynthesisVoice | undefined;
      if (isSlow) {
        // Local OS voices (Microsoft / Apple) obey slow rate=0.5 far more reliably than cloud Google voices
        chosen =
          matchingLang.find((v) => v.localService) ??
          voices.find(
            (v) => v.localService && v.lang.toLowerCase().startsWith("en")
          ) ??
          matchingLang[0];
      } else {
        chosen =
          matchingLang.find(
            (v) =>
              v.name.includes("Natural") ||
              v.name.includes("Google") ||
              v.name.includes("Daniel") ||
              v.name.includes("Samantha")
          ) ??
          matchingLang[0] ??
          voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      }

      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      }
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();

    synth.speak(utterance);
  };

  // Small 40ms gap after cancel() prevents Chrome from swallowing the utterance or ignoring rate
  pendingSpeakTimer = window.setTimeout(runSpeak, 40);
  return true;
}
