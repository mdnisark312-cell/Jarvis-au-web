import type { WakeSensitivity } from '../types/jarvis';

export interface WakeWordMatch {
  detected: boolean;
  wakePhrase: string;
  trailingCommand: string;
  isHindiWake: boolean;
}

const STRICT_ENGLISH_WAKE_REGEX =
  /\b(?:hey|ok|okay|hi)\s+(?:jarvis|jarvish)(?:\s+(?:a\.?\s*i\.?|ai))?\b[,.:!?\s-]*/i;
const BALANCED_ENGLISH_WAKE_REGEX =
  /\b(?:(?:hey|ok|okay|hi)\s+)?(?:jarvis|jarvish)(?:\s+(?:a\.?\s*i\.?|ai))?\b[,.:!?\s-]*/i;

const STRICT_HINDI_WAKE_REGEX =
  /(?:हे|ओके|हाय)\s*(?:जार्विस|जर्विस|जार्विश)(?:\s*(?:एआई|ए\.?\s*आई\.?|ai))?[,।.:!?\s-]*/i;
const BALANCED_HINDI_WAKE_REGEX =
  /(?:(?:हे|ओके|हाय)\s*)?(?:जार्विस|जर्विस|जार्विश)(?:\s*(?:एआई|ए\.?\s*आई\.?|ai))?[,।.:!?\s-]*/i;

const SELF_ECHO_PHRASES = [
  'yes sir i am listening',
  'how can i help you',
  'i am listening',
  'jarvis voice systems nominal',
  'opening youtube',
  'opening whatsapp',
  'opening instagram',
  'opening zepto',
  'opening zeppoto',
  'running in a web browser',
  'sent android intent',
  'who would you like to send the whatsapp message to',
  'what message would you like to send to',
  'please confirm recipient',
  'मैं सुन रहा हूँ',
  'बताइए मैं आपकी क्या मदद',
  'खोला जा रहा है',
  'आप whatsapp पर किसे मैसेज भेजना चाहते हैं',
  'को whatsapp पर क्या मैसेज भेजना है',
  'कृपया कन्फर्म करें',
];

export function isSelfEchoTranscript(transcript: string): boolean {
  const normalized = transcript
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim();
  if (!normalized) return false;
  return SELF_ECHO_PHRASES.some((phrase) => normalized.includes(phrase));
}

export function parseWakeWord(
  transcript: string,
  sensitivity: WakeSensitivity = 'balanced'
): WakeWordMatch {
  const clean = transcript.trim();
  if (!clean || isSelfEchoTranscript(clean)) {
    return { detected: false, wakePhrase: '', trailingCommand: '', isHindiWake: false };
  }

  const hiRegex =
    sensitivity === 'strict' ? STRICT_HINDI_WAKE_REGEX : BALANCED_HINDI_WAKE_REGEX;
  const enRegex =
    sensitivity === 'strict' ? STRICT_ENGLISH_WAKE_REGEX : BALANCED_ENGLISH_WAKE_REGEX;

  const hiMatch = clean.match(hiRegex);
  if (hiMatch && hiMatch.index !== undefined) {
    const after = clean.slice(hiMatch.index + hiMatch[0].length).trim();
    return {
      detected: true,
      wakePhrase: hiMatch[0].trim(),
      trailingCommand: after,
      isHindiWake: true,
    };
  }

  const enMatch = clean.match(enRegex);
  if (enMatch && enMatch.index !== undefined) {
    const after = clean.slice(enMatch.index + enMatch[0].length).trim();
    return {
      detected: true,
      wakePhrase: enMatch[0].trim(),
      trailingCommand: after,
      isHindiWake: false,
    };
  }

  return { detected: false, wakePhrase: '', trailingCommand: '', isHindiWake: false };
}
