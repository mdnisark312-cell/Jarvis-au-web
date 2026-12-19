export type MicPermissionStatus =
  | 'checking'
  | 'granted'
  | 'prompt'
  | 'denied'
  | 'blocked_iframe'
  | 'no_device'
  | 'busy'
  | 'insecure'
  | 'unsupported';

export interface MicPermissionCheckResult {
  status: MicPermissionStatus;
  granted: boolean;
  reason?: string;
  instructions?: string;
}

export function isMicrophoneAllowedByPolicy(): boolean {
  if (typeof document === 'undefined') return true;
  const doc = document as Document & {
    permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  };
  try {
    if (doc.permissionsPolicy?.allowsFeature) {
      return doc.permissionsPolicy.allowsFeature('microphone');
    }
    if (doc.featurePolicy?.allowsFeature) {
      return doc.featurePolicy.allowsFeature('microphone');
    }
  } catch {
    // Ignore feature-policy inspection errors
  }
  return true;
}

export async function queryMicrophonePermissionState(): Promise<MicPermissionStatus> {
  if (typeof window === 'undefined') return 'unsupported';
  if (!window.isSecureContext && window.location.hostname !== 'localhost') {
    return 'insecure';
  }
  if (!isMicrophoneAllowedByPolicy()) {
    return 'blocked_iframe';
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  if (!navigator.permissions?.query) {
    return 'prompt';
  }
  try {
    const result = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    if (result.state === 'granted') return 'granted';
    if (result.state === 'denied') return 'denied';
    return 'prompt';
  } catch {
    return 'prompt';
  }
}

export function describeMicIssue(status: MicPermissionStatus): {
  title: string;
  instructions: string;
} {
  switch (status) {
    case 'blocked_iframe':
      return {
        title: 'Microphone blocked inside embedded preview frame.',
        instructions:
          'This embedded frame lacks microphone permission policy. Open the Jarvis AI URL in a full browser tab, allow Microphone access, then tap Retry Microphone.',
      };
    case 'denied':
      return {
        title: 'Microphone permission is blocked in your browser or device settings.',
        instructions:
          'Click the lock/settings icon next to the browser address bar → set Microphone to "Allow" (or on Android: Settings → Apps → Browser/Jarvis → Permissions → Microphone → Allow), then click Retry Microphone.',
      };
    case 'no_device':
      return {
        title: 'No microphone hardware was detected.',
        instructions:
          'Connect or enable a working microphone in your system sound settings, then click Retry Microphone.',
      };
    case 'busy':
      return {
        title: 'Microphone is busy or used by another app.',
        instructions:
          'Close any other app or browser tab recording audio, then click Retry Microphone.',
      };
    case 'insecure':
      return {
        title: 'Microphone requires HTTPS or localhost.',
        instructions:
          'Open Jarvis AI over HTTPS to grant microphone access for hands-free wake word.',
      };
    case 'unsupported':
      return {
        title: 'Microphone API is unavailable in this browser.',
        instructions:
          'Use Chrome, Edge, or Android WebView with microphone support, or type commands below.',
      };
    default:
      return {
        title: 'Microphone permission is needed for hands-free wake word.',
        instructions:
          'Click Allow Microphone / Retry Microphone and accept the browser prompt to start listening for "Hey Jarvis AI" automatically.',
      };
  }
}

export async function requestMicrophoneAccess(): Promise<MicPermissionCheckResult> {
  if (typeof window === 'undefined') {
    return { status: 'unsupported', granted: false };
  }
  if (!window.isSecureContext && window.location.hostname !== 'localhost') {
    const info = describeMicIssue('insecure');
    return {
      status: 'insecure',
      granted: false,
      reason: info.title,
      instructions: info.instructions,
    };
  }
  if (!isMicrophoneAllowedByPolicy()) {
    const info = describeMicIssue('blocked_iframe');
    return {
      status: 'blocked_iframe',
      granted: false,
      reason: info.title,
      instructions: info.instructions,
    };
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    const info = describeMicIssue('unsupported');
    return {
      status: 'unsupported',
      granted: false,
      reason: info.title,
      instructions: info.instructions,
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    // Brief release delay prevents SpeechRecognition audio-capture conflict
    await new Promise((resolve) => window.setTimeout(resolve, 140));
    return { status: 'granted', granted: true };
  } catch (err) {
    const domErr = err as { name?: string; message?: string };
    const name = String(domErr?.name || '');
    const message = String(domErr?.message || '').toLowerCase();

    let status: MicPermissionStatus = 'denied';
    if (!isMicrophoneAllowedByPolicy() || message.includes('permissions policy')) {
      status = 'blocked_iframe';
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      status = 'no_device';
    } else if (name === 'NotReadableError' || name === 'AbortError') {
      status = 'busy';
    } else if (name === 'SecurityError') {
      status = 'blocked_iframe';
    }

    const info = describeMicIssue(status);
    return {
      status,
      granted: false,
      reason: info.title,
      instructions: info.instructions,
    };
  }
}
