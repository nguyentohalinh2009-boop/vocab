let currentAudio: HTMLAudioElement | null = null;
const audioUrlCache = new Map<string, string | null>();

export function stopPronunciation(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

async function fetchDictionaryAudioUrl(word: string): Promise<string | null> {
  const normalized = word.trim().toLowerCase();
  if (!normalized || normalized.includes(' ')) return null;
  if (audioUrlCache.has(normalized)) {
    return audioUrlCache.get(normalized) ?? null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalized)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) {
      audioUrlCache.set(normalized, null);
      return null;
    }
    const data = (await res.json()) as Array<{
      phonetics?: Array<{ audio?: string }>;
    }>;
    const audioUrl =
      data?.[0]?.phonetics?.find((p) => typeof p.audio === 'string' && p.audio.startsWith('http'))
        ?.audio ?? null;
    audioUrlCache.set(normalized, audioUrl);
    return audioUrl;
  } catch {
    audioUrlCache.set(normalized, null);
    return null;
  }
}

function speakWithWebSpeech(text: string, accent: 'en-US' | 'en-GB'): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = 0.92;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang === accent) ||
      voices.find((v) => v.lang.startsWith(accent.split('-')[0])) ||
      voices.find((v) => v.lang.startsWith('en'));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export async function playPronunciation(
  text: string,
  accent: 'en-US' | 'en-GB' = 'en-US',
  preferNativeAudio = true
): Promise<void> {
  stopPronunciation();
  const clean = text.trim();
  if (!clean) return;

  // For single words, try real dictionary audio first if enabled, then seamless TTS fallback
  if (preferNativeAudio && !clean.includes(' ')) {
    const url = await fetchDictionaryAudioUrl(clean);
    if (url) {
      try {
        const audio = new Audio(url);
        currentAudio = audio;
        await audio.play();
        return;
      } catch {
        // Fallback to Web Speech API
      }
    }
  }

  await speakWithWebSpeech(clean, accent);
}
