export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: {
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
    length: number;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionConstructor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function playChime(kind: 'ack' | 'timer' | 'alarm'): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      kind === 'ack'
        ? [660, 880]
        : kind === 'timer'
          ? [587.33, 783.99, 1046.5]
          : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.32);
    });
  } catch {
    // Ignore audio context errors when autoplay is restricted
  }
}

const FEMALE_VOICE_HINTS =
  /(female|woman|zira|samantha|victoria|karen|veena|lekha|priya|aditi|neerja|swara|heera|kalpana|aria|jenny|sonia|natasha|ava|emma|cortana)/i;
const MALE_VOICE_HINTS =
  /(male|man|david|mark|george|daniel|rishi|prabhat|madhur|hemant|ravi|guy|andrew|ryan|brian|jarvis|thomas|james|arjun|kabir|amit|rehan|rohan|suresh|vijay|aaron|oliver|william|alex|fred|bruce)/i;

// Warm up voices list immediately so first reply speaks with zero lookup lag
let cachedVoices: SpeechSynthesisVoice[] = [];
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const refresh = () => {
    try {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) cachedVoices = list;
    } catch {
      // Ignore synthesis warmup failures
    }
  };
  refresh();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
  } catch {
    // Older browsers use onvoiceschanged property
  }
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const live = window.speechSynthesis.getVoices();
  if (live.length > 0) {
    cachedVoices = live;
    return live;
  }
  return cachedVoices;
}

function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  language: 'en' | 'hi',
  gender: 'auto' | 'female' | 'male'
): { voice?: SpeechSynthesisVoice; pitch: number } {
  const targetLang = language === 'hi' ? 'hi-in' : 'en-in';
  const prefix = language === 'hi' ? 'hi' : 'en';
  const exactPool = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetLang)
  );
  const langPool =
    exactPool.length > 0
      ? exactPool
      : voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));

  // If no exact Hindi voice exists, still let male/female preference choose a matching voice
  const broadEnglishMale = voices.find(
    (v) => v.lang.toLowerCase().startsWith('en') && MALE_VOICE_HINTS.test(v.name)
  );

  if (langPool.length === 0) {
    if (gender === 'male') {
      return { voice: broadEnglishMale, pitch: broadEnglishMale ? 0.92 : 0.8 };
    }
    return { pitch: gender === 'female' ? 1.12 : 1.0 };
  }

  if (gender === 'female') {
    const female =
      langPool.find((v) => FEMALE_VOICE_HINTS.test(v.name)) ||
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(prefix) &&
          FEMALE_VOICE_HINTS.test(v.name)
      );
    if (female) return { voice: female, pitch: 1.02 };
    return { voice: langPool[0], pitch: 1.12 };
  }

  if (gender === 'male') {
    const male =
      langPool.find((v) => MALE_VOICE_HINTS.test(v.name)) ||
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(prefix) &&
          MALE_VOICE_HINTS.test(v.name)
      );
    if (male) return { voice: male, pitch: 0.93 };

    // Avoid picking obviously female-named voice if another voice exists in the same language
    const neutralInLang = voices.find(
      (v) =>
        v.lang.toLowerCase().startsWith(prefix) &&
        !FEMALE_VOICE_HINTS.test(v.name)
    );
    if (neutralInLang) return { voice: neutralInLang, pitch: 0.82 };

    // Deep pitch tuning fallback when browser only ships a single voice
    return { voice: langPool[0], pitch: 0.78 };
  }

  return { voice: langPool[0], pitch: 1.0 };
}

export interface MaleVoiceOption {
  id: 'Charon' | 'Fenrir' | 'Puck';
  label: string;
  labelHi: string;
  hint: string;
}

export const MALE_VOICE_OPTIONS: MaleVoiceOption[] = [
  { id: 'Charon', label: 'Charon · Deep', labelHi: 'चैरन · डीप', hint: 'Calm Jarvis' },
  { id: 'Fenrir', label: 'Fenrir · Bold', labelHi: 'फेनिर · बोल्ड', hint: 'Heavy Male' },
  { id: 'Puck', label: 'Puck · Crisp', labelHi: 'पक · क्रिस्प', hint: 'Fast Natural' },
];

const CLIENT_TTS_CACHE_MAX = 40;
const clientTtsCache = new Map<string, { base64: string; mimeType: string }>();

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeAbort: AbortController | null = null;
let speakSeq = 0;
let neuralCooldownUntil = 0;

function cleanupActiveAudio(): void {
  if (activeAbort) {
    try {
      activeAbort.abort();
    } catch {
      // Ignore abort errors
    }
    activeAbort = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onplay = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = '';
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {
      // Ignore revoke errors
    }
    activeObjectUrl = null;
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType || 'audio/wav' });
}

function speakWithBrowserSynthesis(options: {
  text: string;
  language: 'en' | 'hi';
  rate: number;
  gender?: 'auto' | 'female' | 'male';
  voiceURI?: string;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    synth.cancel();
  }
  if (synth.paused) {
    try {
      synth.resume();
    } catch {
      // Ignore resume error
    }
  }

  const utterance = new SpeechSynthesisUtterance(options.text);
  const targetLang = options.language === 'hi' ? 'hi-IN' : 'en-IN';
  utterance.lang = targetLang;
  utterance.rate = Math.max(0.85, Math.min(1.5, options.rate));

  const voices = getAvailableVoices();
  const gender = options.gender ?? 'male';
  if (options.voiceURI) {
    const chosen = voices.find((v) => v.voiceURI === options.voiceURI);
    if (chosen) utterance.voice = chosen;
    utterance.pitch = gender === 'female' ? 1.05 : gender === 'male' ? 0.88 : 1.0;
  } else {
    const picked = pickPreferredVoice(voices, options.language, gender);
    if (picked.voice) utterance.voice = picked.voice;
    utterance.pitch = picked.pitch;
  }

  let finished = false;
  const finishOnce = () => {
    if (finished) return;
    finished = true;
    options.onEnd?.();
  };

  utterance.onstart = () => options.onStart?.();
  utterance.onend = finishOnce;
  utterance.onerror = finishOnce;

  synth.speak(utterance);
}

function playWavPayload(
  payload: { base64: string; mimeType: string },
  seq: number,
  rate: number,
  callbacks: { onStart?: () => void; onEnd?: () => void; onPlayError: () => void }
): void {
  if (seq !== speakSeq) return;
  try {
    const blob = base64ToBlob(payload.base64, payload.mimeType);
    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    audio.preload = 'auto';
    audio.playbackRate = Math.max(0.85, Math.min(1.4, rate));

    activeObjectUrl = objectUrl;
    activeAudio = audio;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (seq === speakSeq) {
        cleanupActiveAudio();
      }
      callbacks.onEnd?.();
    };

    audio.onplay = () => {
      if (seq === speakSeq) callbacks.onStart?.();
    };
    audio.onended = finishOnce;
    audio.onerror = () => {
      if (finished) return;
      finished = true;
      if (seq === speakSeq) cleanupActiveAudio();
      callbacks.onPlayError();
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (finished || seq !== speakSeq) return;
        finished = true;
        cleanupActiveAudio();
        callbacks.onPlayError();
      });
    }
  } catch {
    if (seq === speakSeq) {
      cleanupActiveAudio();
      callbacks.onPlayError();
    }
  }
}

export function speakBilingualText(options: {
  text: string;
  language: 'en' | 'hi';
  rate: number;
  gender?: 'auto' | 'female' | 'male';
  maleVoice?: 'Charon' | 'Fenrir' | 'Puck';
  voiceURI?: string;
  useNeuralTts?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  if (typeof window === 'undefined') {
    options.onEnd?.();
    return;
  }

  const seq = ++speakSeq;
  cleanupActiveAudio();
  if ('speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
  }

  const cleanText = options.text.replace(/\s+/g, ' ').trim();
  if (!cleanText) {
    options.onEnd?.();
    return;
  }

  const gender = options.gender ?? 'male';
  const maleVoice = options.maleVoice ?? 'Charon';
  const shouldUseNeural =
    options.useNeuralTts !== false &&
    !options.voiceURI &&
    Date.now() >= neuralCooldownUntil;

  if (!shouldUseNeural) {
    speakWithBrowserSynthesis({ ...options, text: cleanText, gender });
    return;
  }

  const voiceKey = gender === 'female' ? 'Kore' : maleVoice;
  const cacheKey = `${voiceKey}:${options.language}:${cleanText}`;
  const cached = clientTtsCache.get(cacheKey);
  if (cached) {
    playWavPayload(cached, seq, options.rate, {
      onStart: options.onStart,
      onEnd: options.onEnd,
      onPlayError: () =>
        speakWithBrowserSynthesis({ ...options, text: cleanText, gender }),
    });
    return;
  }

  const controller = new AbortController();
  activeAbort = controller;

  void fetch('/api/jarvis/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: controller.signal,
    body: JSON.stringify({
      text: cleanText,
      language: options.language,
      gender,
      voiceName: voiceKey,
    }),
  })
    .then(async (resp) => {
      if (seq !== speakSeq) return;
      if (!resp.ok) {
        if (resp.status === 429) {
          neuralCooldownUntil = Date.now() + 30_000;
        } else if (resp.status === 503 || resp.status === 404) {
          neuralCooldownUntil = Date.now() + 60_000;
        }
        throw new Error(`TTS HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        audioBase64?: string;
        mimeType?: string;
      };
      if (!data.audioBase64) {
        throw new Error('Empty TTS audio');
      }
      const payload = {
        base64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
      };
      if (cleanText.length <= 180) {
        if (clientTtsCache.size >= CLIENT_TTS_CACHE_MAX) {
          const oldestKey = clientTtsCache.keys().next().value;
          if (oldestKey) clientTtsCache.delete(oldestKey);
        }
        clientTtsCache.set(cacheKey, payload);
      }
      if (seq !== speakSeq) return;
      playWavPayload(payload, seq, options.rate, {
        onStart: options.onStart,
        onEnd: options.onEnd,
        onPlayError: () =>
          speakWithBrowserSynthesis({ ...options, text: cleanText, gender }),
      });
    })
    .catch((err) => {
      if (seq !== speakSeq) return;
      if ((err as { name?: string })?.name === 'AbortError') return;
      speakWithBrowserSynthesis({ ...options, text: cleanText, gender });
    });
}

export function stopSpeaking(): void {
  speakSeq++;
  cleanupActiveAudio();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
