export interface AndroidAppDefinition {
  key: string;
  label: string;
  packageName: string;
  intentUri: string;
  webUrl: string;
  nativeOnly?: boolean;
}

export const ANDROID_APPS: Record<string, AndroidAppDefinition> = {
  youtube: {
    key: 'youtube',
    label: 'YouTube',
    packageName: 'com.google.android.youtube',
    intentUri:
      'intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;end',
    webUrl: 'https://www.youtube.com/',
  },
  whatsapp: {
    key: 'whatsapp',
    label: 'WhatsApp',
    packageName: 'com.whatsapp',
    intentUri:
      'intent://#Intent;package=com.whatsapp;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: 'whatsapp://app',
    nativeOnly: true,
  },
  whatsapp_business: {
    key: 'whatsapp_business',
    label: 'WhatsApp Business',
    packageName: 'com.whatsapp.w4b',
    intentUri:
      'intent://#Intent;package=com.whatsapp.w4b;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: 'whatsapp://app',
    nativeOnly: true,
  },
  instagram: {
    key: 'instagram',
    label: 'Instagram',
    packageName: 'com.instagram.android',
    intentUri:
      'intent://instagram.com/#Intent;scheme=https;package=com.instagram.android;end',
    webUrl: 'https://www.instagram.com/',
  },
  facebook: {
    key: 'facebook',
    label: 'Facebook',
    packageName: 'com.facebook.katana',
    intentUri:
      'intent://facebook.com/#Intent;scheme=https;package=com.facebook.katana;end',
    webUrl: 'https://www.facebook.com/',
  },
  telegram: {
    key: 'telegram',
    label: 'Telegram',
    packageName: 'org.telegram.messenger',
    intentUri:
      'intent://resolve#Intent;scheme=tg;package=org.telegram.messenger;end',
    webUrl: 'https://t.me/',
  },
  spotify: {
    key: 'spotify',
    label: 'Spotify',
    packageName: 'com.spotify.music',
    intentUri:
      'intent://open.spotify.com/#Intent;scheme=https;package=com.spotify.music;end',
    webUrl: 'https://open.spotify.com/',
  },
  'google maps': {
    key: 'google maps',
    label: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    intentUri:
      'intent://maps.google.com/#Intent;scheme=https;package=com.google.android.apps.maps;end',
    webUrl: 'https://maps.google.com/',
  },
  gmail: {
    key: 'gmail',
    label: 'Gmail',
    packageName: 'com.google.android.gm',
    intentUri:
      'intent://#Intent;package=com.google.android.gm;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: 'https://mail.google.com/',
  },
  calendar: {
    key: 'calendar',
    label: 'Calendar',
    packageName: 'com.google.android.calendar',
    intentUri:
      'intent://#Intent;package=com.google.android.calendar;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: 'https://calendar.google.com/',
  },
  phone: {
    key: 'phone',
    label: 'Phone Dialer',
    packageName: 'com.android.dialer',
    intentUri: 'tel:',
    webUrl: 'tel:',
  },
  messages: {
    key: 'messages',
    label: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    intentUri: 'sms:',
    webUrl: 'sms:',
  },
  settings: {
    key: 'settings',
    label: 'Phone Settings',
    packageName: 'com.android.settings',
    intentUri: 'intent:#Intent;action=android.settings.SETTINGS;end',
    webUrl: '',
    nativeOnly: true,
  },
  contacts: {
    key: 'contacts',
    label: 'Contacts',
    packageName: 'com.google.android.contacts',
    intentUri: 'intent://contacts/people/#Intent;scheme=content;end',
    webUrl: '',
    nativeOnly: true,
  },
  clock: {
    key: 'clock',
    label: 'Clock / Alarms',
    packageName: 'com.google.android.deskclock',
    intentUri: 'intent:#Intent;action=android.intent.action.SHOW_ALARMS;end',
    webUrl: '',
    nativeOnly: true,
  },
  photos: {
    key: 'photos',
    label: 'Photos / Gallery',
    packageName: 'com.google.android.apps.photos',
    intentUri:
      'intent://#Intent;package=com.google.android.apps.photos;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: 'https://photos.google.com/',
  },
  playstore: {
    key: 'playstore',
    label: 'Play Store',
    packageName: 'com.android.vending',
    intentUri:
      'intent://details#Intent;scheme=market;package=com.android.vending;end',
    webUrl: 'https://play.google.com/store',
  },
  chrome: {
    key: 'chrome',
    label: 'Chrome',
    packageName: 'com.android.chrome',
    intentUri:
      'intent://www.google.com/#Intent;scheme=https;package=com.android.chrome;end',
    webUrl: 'https://www.google.com/',
  },
  phonepe: {
    key: 'phonepe',
    label: 'PhonePe',
    packageName: 'com.phonepe.app',
    intentUri: 'intent://#Intent;package=com.phonepe.app;end',
    webUrl: '',
    nativeOnly: true,
  },
  gpay: {
    key: 'gpay',
    label: 'Google Pay',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    intentUri: 'intent://#Intent;package=com.google.android.apps.nbu.paisa.user;end',
    webUrl: '',
    nativeOnly: true,
  },
  paytm: {
    key: 'paytm',
    label: 'Paytm',
    packageName: 'net.one97.paytm',
    intentUri: 'intent://#Intent;package=net.one97.paytm;end',
    webUrl: '',
    nativeOnly: true,
  },
  calculator: {
    key: 'calculator',
    label: 'Calculator',
    packageName: 'com.google.android.calculator',
    intentUri:
      'intent://#Intent;package=com.google.android.calculator;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
    webUrl: '',
    nativeOnly: true,
  },
  zeppoto: {
    key: 'zeppoto',
    label: 'Zeppoto',
    packageName: 'me.zepeto.main',
    intentUri: 'intent://#Intent;package=me.zepeto.main;end',
    webUrl: '',
    nativeOnly: true,
  },
  zepto: {
    key: 'zepto',
    label: 'Zepto',
    packageName: 'com.zeptoconsumerapp',
    intentUri: 'intent://#Intent;package=com.zeptoconsumerapp;end',
    webUrl: '',
    nativeOnly: true,
  },
};

interface NativeAppLauncherPlugin {
  isAppInstalled: (opts: { packageName: string }) => Promise<{ installed: boolean }>;
  openApp: (opts: {
    packageName: string;
    intentUri?: string;
  }) => Promise<{ launched: boolean; installed: boolean; reason?: string }>;
  startWakeService?: () => Promise<{ started: boolean }>;
  stopWakeService?: () => Promise<{ stopped: boolean }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    JarvisAppLauncher?: NativeAppLauncherPlugin;
  };
}

function getNativeLauncher(): NativeAppLauncherPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.JarvisAppLauncher) {
    return cap.Plugins.JarvisAppLauncher;
  }
  return null;
}

export async function syncNativeWakeService(enabled: boolean): Promise<boolean> {
  const nativePlugin = getNativeLauncher();
  if (!nativePlugin) return false;
  try {
    if (enabled && nativePlugin.startWakeService) {
      const res = await nativePlugin.startWakeService();
      return Boolean(res.started);
    }
    if (!enabled && nativePlugin.stopWakeService) {
      await nativePlugin.stopWakeService();
      return false;
    }
  } catch {
    // Ignore native wake service errors outside Android runtime
  }
  return false;
}

export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

export interface LaunchAppResult {
  mode: 'native-android' | 'android-intent-web' | 'browser-fallback';
  installed: boolean | null;
  launched: boolean;
  popupBlocked?: boolean;
  unavailableReason?: 'offline' | 'not_installed' | 'popup_blocked' | 'unknown';
  messageEn: string;
  messageHi: string;
  fallbackUrl: string;
  intentUri: string;
}

export interface LaunchAppOptions {
  searchQuery?: string;
  customWebUrl?: string;
  customIntentUri?: string;
}

export async function launchInstalledAndroidApp(
  appKey: string,
  options?: LaunchAppOptions
): Promise<LaunchAppResult> {
  const app = ANDROID_APPS[appKey];
  if (!app) {
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: false,
      unavailableReason: 'unknown',
      messageEn: `Unknown app: ${appKey}.`,
      messageHi: `अज्ञात ऐप: ${appKey}।`,
      fallbackUrl: 'https://www.google.com/',
      intentUri: 'https://www.google.com/',
    };
  }

  const query = String(options?.searchQuery || '').trim();
  let effectiveWebUrl = options?.customWebUrl || app.webUrl;
  let effectiveIntentUri = options?.customIntentUri || app.intentUri;

  if (appKey === 'youtube') {
    effectiveWebUrl = query
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
      : options?.customWebUrl || 'https://www.youtube.com/';
    const intentPath = query
      ? `www.youtube.com/results?search_query=${encodeURIComponent(query)}`
      : 'www.youtube.com/';
    effectiveIntentUri =
      options?.customIntentUri ||
      `intent://${intentPath}#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${encodeURIComponent(effectiveWebUrl)};end`;
  }

  const actionLabelEn =
    appKey === 'youtube' && query ? `YouTube search for "${query}"` : app.label;
  const actionLabelHi =
    appKey === 'youtube' && query ? `YouTube पर "${query}"` : app.label;

  if (typeof navigator !== 'undefined' && navigator.onLine === false && !app.nativeOnly) {
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: false,
      unavailableReason: 'offline',
      messageEn: `${actionLabelEn} is unavailable right now because your device appears offline. Check your internet connection and tap the link below to retry.`,
      messageHi: `इंटरनेट बंद होने के कारण ${actionLabelHi} अभी उपलब्ध नहीं है। नेटवर्क जाँचकर नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: effectiveWebUrl,
      intentUri: effectiveIntentUri,
    };
  }

  const nativePlugin = getNativeLauncher();
  if (nativePlugin) {
    try {
      const check = await nativePlugin.isAppInstalled({
        packageName: app.packageName,
      });
      if (!check.installed) {
        return {
          mode: 'native-android',
          installed: false,
          launched: false,
          unavailableReason: 'not_installed',
          messageEn: effectiveWebUrl
            ? `${app.label} app is not installed on this device. Tap the browser link below to open ${actionLabelEn} on the web.`
            : `${app.label} app is not installed on this device.`,
          messageHi: effectiveWebUrl
            ? `आपके फ़ोन में ${app.label} ऐप इंस्टॉल नहीं है। नीचे दिए लिंक से ब्राउज़र में ${actionLabelHi} खोलें।`
            : `${app.label} ऐप आपके फ़ोन में इंस्टॉल नहीं है।`,
          fallbackUrl: effectiveWebUrl,
          intentUri: effectiveIntentUri,
        };
      }

      const openRes = await nativePlugin.openApp({
        packageName: app.packageName,
        intentUri: effectiveIntentUri,
      });
      return {
        mode: 'native-android',
        installed: true,
        launched: openRes.launched,
        unavailableReason: openRes.launched ? undefined : 'unknown',
        messageEn: openRes.launched
          ? `Opened ${actionLabelEn} in the ${app.label} Android app.`
          : `Found ${app.label}, but Android could not launch it (${openRes.reason || 'unavailable'}). Tap the link below to open in browser.`,
        messageHi: openRes.launched
          ? `${app.label} Android ऐप में ${actionLabelHi} खोल दिया गया है।`
          : `${app.label} ऐप खुल नहीं सका। ब्राउज़र में खोलने के लिए नीचे दिए लिंक पर टैप करें।`,
        fallbackUrl: effectiveWebUrl,
        intentUri: effectiveIntentUri,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Native bridge error';
      return {
        mode: 'native-android',
        installed: null,
        launched: false,
        unavailableReason: 'unknown',
        messageEn: `${app.label} is unavailable via Android native bridge (${detail}). Tap the browser link below.`,
        messageHi: `${app.label} खोलते समय Android त्रुटि आई। नीचे दिए ब्राउज़र लिंक का उपयोग करें।`,
        fallbackUrl: effectiveWebUrl,
        intentUri: effectiveIntentUri,
      };
    }
  }

  const isAndroid = isAndroidBrowser();

  // Direct tel:/sms:/whatsapp: scheme handling never uses web popup fallback
  if (
    appKey === 'whatsapp' ||
    appKey === 'whatsapp_business' ||
    appKey === 'phone' ||
    appKey === 'messages'
  ) {
    const schemeUrl =
      appKey === 'phone'
        ? effectiveWebUrl.startsWith('tel:')
          ? effectiveWebUrl
          : 'tel:'
        : appKey === 'messages'
          ? effectiveWebUrl.startsWith('sms:')
            ? effectiveWebUrl
            : 'sms:'
          : isAndroid
            ? effectiveIntentUri
            : 'whatsapp://app';

    let triggered = false;
    if (typeof document !== 'undefined') {
      try {
        const anchor = document.createElement('a');
        anchor.href = schemeUrl;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        triggered = true;
      } catch {
        triggered = false;
      }
    }

    const isWhatsApp = appKey === 'whatsapp' || appKey === 'whatsapp_business';
    return {
      mode: isAndroid ? 'android-intent-web' : 'browser-fallback',
      installed: null,
      launched: triggered,
      unavailableReason: triggered ? undefined : 'unknown',
      messageEn: isWhatsApp
        ? triggered
          ? `Opening native ${app.label} app (WhatsApp Web disabled). Tap the app link below if it does not switch automatically.`
          : `Could not auto-launch the ${app.label} app. Make sure ${app.label} is installed and tap the link below.`
        : triggered
          ? `Opening ${app.label}.`
          : `Could not auto-open ${app.label}. Tap the link below.`,
      messageHi: isWhatsApp
        ? triggered
          ? `${app.label} ऐप खोला जा रहा है (वेब वर्ज़न नहीं)। यदि न खुले तो नीचे दिए ऐप लिंक पर टैप करें।`
          : `${app.label} ऐप अपने आप नहीं खुल सका। कृपया नीचे दिए लिंक पर टैप करें।`
        : triggered
          ? `${app.label} खोला जा रहा है।`
          : `${app.label} अपने आप नहीं खुल सका। नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: schemeUrl,
      intentUri: effectiveIntentUri,
    };
  }

  if (app.nativeOnly && !isAndroid) {
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: false,
      unavailableReason: 'not_installed',
      messageEn: `Running in a web browser, not native Android. Cannot launch ${app.label} (${app.packageName}) directly here. Open Jarvis on Android to launch ${app.label} natively.`,
      messageHi: `अभी यह वेब ब्राउज़र में चल रहा है, इसलिए ${app.label} ऐप सीधे लॉन्च नहीं हो सकता। इसे Android फ़ोन पर खोलें।`,
      fallbackUrl: '',
      intentUri: effectiveIntentUri,
    };
  }

  if (isAndroid) {
    let triggeredIntent = false;
    if (effectiveIntentUri && typeof document !== 'undefined') {
      try {
        const anchor = document.createElement('a');
        anchor.href = effectiveIntentUri;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        triggeredIntent = true;
      } catch {
        triggeredIntent = false;
      }
    }
    return {
      mode: 'android-intent-web',
      installed: null,
      launched: triggeredIntent,
      unavailableReason: triggeredIntent ? undefined : 'unknown',
      messageEn: triggeredIntent
        ? `Opening ${actionLabelEn} via Android Intent (with automatic browser fallback if the ${app.label} app is unavailable). Tap the links below if needed.`
        : `${app.label} could not auto-launch. Tap the ${app.label} link below to open ${actionLabelEn}.`,
      messageHi: triggeredIntent
        ? `Android Intent द्वारा ${actionLabelHi} खोला जा रहा है (यदि ${app.label} ऐप उपलब्ध न हो तो ब्राउज़र में खुलेगा)।`
        : `${app.label} अपने आप नहीं खुल सका। खोलने के लिए नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: effectiveWebUrl,
      intentUri: effectiveIntentUri,
    };
  }

  // Desktop Chrome / web browser: synchronous window.open detects popup blockers accurately
  if (effectiveWebUrl && typeof window !== 'undefined') {
    try {
      const openedWin = window.open(effectiveWebUrl, '_blank', 'noopener,noreferrer');
      if (openedWin) {
        return {
          mode: 'browser-fallback',
          installed: null,
          launched: true,
          messageEn:
            appKey === 'youtube' && query
              ? `Opened YouTube search for "${query}" in a new browser tab.`
              : `Opened ${app.label} in a new browser tab.`,
          messageHi:
            appKey === 'youtube' && query
              ? `नए ब्राउज़र टैब में YouTube पर "${query}" खोजा गया है।`
              : `नए ब्राउज़र टैब में ${app.label} खोल दिया गया है।`,
          fallbackUrl: effectiveWebUrl,
          intentUri: effectiveIntentUri,
        };
      }
      return {
        mode: 'browser-fallback',
        installed: null,
        launched: false,
        popupBlocked: true,
        unavailableReason: 'popup_blocked',
        messageEn: `Chrome blocked auto-opening ${actionLabelEn} because popups are restricted for voice actions. Allow popups for Jarvis AI or tap the link below to open ${actionLabelEn}.`,
        messageHi: `ब्राउज़र ने ${actionLabelHi} को अपने आप खुलने से रोका (Popup Blocked)। कृपया नीचे दिए लिंक पर क्लिक करें या पॉपअप की अनुमति दें।`,
        fallbackUrl: effectiveWebUrl,
        intentUri: effectiveIntentUri,
      };
    } catch {
      return {
        mode: 'browser-fallback',
        installed: null,
        launched: false,
        unavailableReason: 'unknown',
        messageEn: `Unable to open ${actionLabelEn} automatically. Use the direct link below.`,
        messageHi: `${actionLabelHi} अपने आप नहीं खुल सका। नीचे दिए सीधे लिंक का उपयोग करें।`,
        fallbackUrl: effectiveWebUrl,
        intentUri: effectiveIntentUri,
      };
    }
  }

  return {
    mode: 'browser-fallback',
    installed: null,
    launched: false,
    unavailableReason: 'unknown',
    messageEn: `${app.label} link is ready below.`,
    messageHi: `${app.label} लिंक नीचे तैयार है।`,
    fallbackUrl: effectiveWebUrl,
    intentUri: effectiveIntentUri,
  };
}

export type WhatsAppLaunchVariant = 'whatsapp' | 'whatsapp_business';

/**
 * Normalizes a phone number into digits suitable for wa.me links and Android WhatsApp Intents.
 * Assumes India (+91) when a standard 10-digit mobile number starting with 6-9 is entered without country code.
 */
export function normalizeWhatsAppPhone(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  let digits = trimmed.replace(/[^\d]/g, '');
  if (!digits) return '';

  // Strip international "00" prefix if used
  if (digits.startsWith('00') && digits.length > 10) {
    digits = digits.slice(2);
  }
  // Strip leading trunk "0" on 11-digit Indian mobile numbers (e.g. 09876543210)
  if (digits.length === 11 && digits.startsWith('0') && /^[6-9]/.test(digits.slice(1))) {
    digits = `91${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrls(
  phoneDigits: string,
  message: string,
  variant: WhatsAppLaunchVariant = 'whatsapp'
): { waUrl: string; intentUri: string; packageName: string; appLabel: string } {
  const pkg = variant === 'whatsapp_business' ? 'com.whatsapp.w4b' : 'com.whatsapp';
  const appLabel = variant === 'whatsapp_business' ? 'WhatsApp Business' : 'WhatsApp';
  const encodedMsg = message ? encodeURIComponent(message) : '';
  const queryPart = phoneDigits
    ? `phone=${encodeURIComponent(phoneDigits)}${encodedMsg ? `&text=${encodedMsg}` : ''}`
    : encodedMsg
      ? `text=${encodedMsg}`
      : '';

  // Native deep link only — NEVER opens WhatsApp Web (web.whatsapp.com / wa.me)
  const waUrl = `whatsapp://send${queryPart ? `?${queryPart}` : ''}`;

  // Android Intent targeting the native package directly with NO browser fallback URL
  const intentUri = `intent://send${queryPart ? `?${queryPart}` : ''}#Intent;scheme=whatsapp;package=${pkg};end`;

  return { waUrl, intentUri, packageName: pkg, appLabel };
}

export function launchPhoneDialer(rawPhone: string): {
  launched: boolean;
  telUri: string;
  cleanedPhone: string;
} {
  const cleanedPhone = String(rawPhone || '').replace(/[^\d+]/g, '');
  const telUri = cleanedPhone ? `tel:${cleanedPhone}` : 'tel:';
  let launched = false;
  if (typeof document !== 'undefined') {
    try {
      const anchor = document.createElement('a');
      anchor.href = telUri;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      launched = true;
    } catch {
      launched = false;
    }
  }
  return { launched, telUri, cleanedPhone };
}

export function launchSmsComposer(
  rawPhone: string,
  message?: string
): { launched: boolean; smsUri: string } {
  const cleanedPhone = String(rawPhone || '').replace(/[^\d+]/g, '');
  const body = String(message || '').trim();
  const smsUri = `sms:${cleanedPhone}${body ? `?body=${encodeURIComponent(body)}` : ''}`;
  let launched = false;
  if (typeof document !== 'undefined') {
    try {
      const anchor = document.createElement('a');
      anchor.href = smsUri;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      launched = true;
    } catch {
      launched = false;
    }
  }
  return { launched, smsUri };
}

export async function launchWhatsAppMessage(options: {
  recipientName: string;
  phone: string;
  message: string;
  variant?: WhatsAppLaunchVariant;
}): Promise<LaunchAppResult & { resolvedVariant: WhatsAppLaunchVariant }> {
  const variant: WhatsAppLaunchVariant =
    options.variant === 'whatsapp_business' ? 'whatsapp_business' : 'whatsapp';
  const phoneDigits = normalizeWhatsAppPhone(options.phone);
  const message = String(options.message || '').trim();
  const recipientLabel = String(options.recipientName || '').trim() || options.phone;

  if (!phoneDigits || phoneDigits.length < 8) {
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: false,
      unavailableReason: 'unknown',
      resolvedVariant: variant,
      messageEn:
        'A valid phone number (at least 8 digits with country code) is required before opening WhatsApp.',
      messageHi:
        'WhatsApp खोलने से पहले एक मान्य फ़ोन नंबर (कम से कम 8 अंक) आवश्यक है।',
      fallbackUrl: '',
      intentUri: '',
    };
  }

  const primary = buildWhatsAppUrls(phoneDigits, message, variant);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: false,
      unavailableReason: 'offline',
      resolvedVariant: variant,
      messageEn: `You appear offline, so ${primary.appLabel} chat for ${recipientLabel} could not open automatically. Tap the link below once connected.`,
      messageHi: `इंटरनेट बंद है, इसलिए ${recipientLabel} के लिए ${primary.appLabel} अभी नहीं खुल सका। नेटवर्क आने पर नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: primary.waUrl,
      intentUri: primary.intentUri,
    };
  }

  const nativePlugin = getNativeLauncher();
  if (nativePlugin) {
    try {
      let targetVariant: WhatsAppLaunchVariant = variant;
      let urls = primary;
      const primaryCheck = await nativePlugin.isAppInstalled({
        packageName: urls.packageName,
      });

      if (!primaryCheck.installed) {
        const alternateVariant: WhatsAppLaunchVariant =
          variant === 'whatsapp_business' ? 'whatsapp' : 'whatsapp_business';
        const altUrls = buildWhatsAppUrls(phoneDigits, message, alternateVariant);
        const altCheck = await nativePlugin.isAppInstalled({
          packageName: altUrls.packageName,
        });
        if (altCheck.installed) {
          targetVariant = alternateVariant;
          urls = altUrls;
        } else {
          return {
            mode: 'native-android',
            installed: false,
            launched: false,
            unavailableReason: 'not_installed',
            resolvedVariant: variant,
            messageEn:
              'Neither WhatsApp nor WhatsApp Business is installed on this Android device. Tap the link below to open WhatsApp Web/browser fallback.',
            messageHi:
              'इस फ़ोन में WhatsApp या WhatsApp Business इंस्टॉल नहीं है। नीचे दिए लिंक से ब्राउज़र में खोलें।',
            fallbackUrl: primary.waUrl,
            intentUri: primary.intentUri,
          };
        }
      }

      const openRes = await nativePlugin.openApp({
        packageName: urls.packageName,
        intentUri: urls.intentUri,
      });

      return {
        mode: 'native-android',
        installed: true,
        launched: openRes.launched,
        unavailableReason: openRes.launched ? undefined : 'unknown',
        resolvedVariant: targetVariant,
        messageEn: openRes.launched
          ? `Opened ${urls.appLabel} chat for ${recipientLabel} with your prefilled message. Press Send in ${urls.appLabel} when ready.`
          : `Found ${urls.appLabel}, but Android could not launch it (${openRes.reason || 'unavailable'}). Tap the link below to open.`,
        messageHi: openRes.launched
          ? `${recipientLabel} के लिए ${urls.appLabel} में आपका मैसेज तैयार कर दिया गया है। अब ${urls.appLabel} में Send बटन दबाएं।`
          : `${urls.appLabel} खुल नहीं सका। नीचे दिए लिंक पर टैप करें।`,
        fallbackUrl: urls.waUrl,
        intentUri: urls.intentUri,
      };
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Native bridge error';
      return {
        mode: 'native-android',
        installed: null,
        launched: false,
        unavailableReason: 'unknown',
        resolvedVariant: variant,
        messageEn: `${primary.appLabel} native launch failed (${detail}). Tap the WhatsApp link below.`,
        messageHi: `${primary.appLabel} खोलते समय त्रुटि आई। नीचे दिए WhatsApp लिंक पर टैप करें।`,
        fallbackUrl: primary.waUrl,
        intentUri: primary.intentUri,
      };
    }
  }

  const isAndroid = isAndroidBrowser();
  if (isAndroid) {
    let triggered = false;
    if (typeof document !== 'undefined') {
      try {
        const anchor = document.createElement('a');
        anchor.href = primary.intentUri;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        triggered = true;
      } catch {
        triggered = false;
      }
    }
    return {
      mode: 'android-intent-web',
      installed: null,
      launched: triggered,
      unavailableReason: triggered ? undefined : 'unknown',
      resolvedVariant: variant,
      messageEn: triggered
        ? `Opening native ${primary.appLabel} app for ${recipientLabel} with your prefilled message (WhatsApp Web disabled). Press Send manually inside ${primary.appLabel}.`
        : `${primary.appLabel} app could not auto-open. Make sure ${primary.appLabel} is installed and tap the link below.`,
      messageHi: triggered
        ? `${recipientLabel} के लिए ${primary.appLabel} ऐप में तैयार मैसेज खोला जा रहा है (वेब नहीं)। WhatsApp खुलने पर Send दबाएं।`
        : `${primary.appLabel} ऐप अपने आप नहीं खुल सका। नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: primary.waUrl,
      intentUri: primary.intentUri,
    };
  }

  // Non-Android / desktop: trigger native whatsapp:// protocol directly (NO web.whatsapp.com / wa.me!)
  if (typeof document !== 'undefined') {
    let triggered = false;
    try {
      const anchor = document.createElement('a');
      anchor.href = primary.waUrl;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      triggered = true;
    } catch {
      triggered = false;
    }
    return {
      mode: 'browser-fallback',
      installed: null,
      launched: triggered,
      unavailableReason: triggered ? undefined : 'unknown',
      resolvedVariant: variant,
      messageEn: triggered
        ? `Opening native ${primary.appLabel} app for ${recipientLabel} (WhatsApp Web disabled). Press Send manually inside the app.`
        : `Could not auto-launch native ${primary.appLabel} app. Tap the direct app link below.`,
      messageHi: triggered
        ? `${recipientLabel} के लिए ${primary.appLabel} ऐप खोला जा रहा है (वेब नहीं)। कृपया ऐप में Send दबाएं।`
        : `${primary.appLabel} ऐप अपने आप नहीं खुल सका। नीचे दिए लिंक पर टैप करें।`,
      fallbackUrl: primary.waUrl,
      intentUri: primary.intentUri,
    };
  }

  return {
    mode: 'browser-fallback',
    installed: null,
    launched: false,
    unavailableReason: 'unknown',
    resolvedVariant: variant,
    messageEn: `WhatsApp link ready for ${recipientLabel}.`,
    messageHi: `${recipientLabel} के लिए WhatsApp लिंक तैयार है।`,
    fallbackUrl: primary.waUrl,
    intentUri: primary.intentUri,
  };
}

export interface PickContactResult {
  supported: boolean;
  permissionDenied?: boolean;
  cancelled?: boolean;
  contact?: { name: string; phone: string };
  errorEn?: string;
  errorHi?: string;
}

export async function pickPhoneContact(): Promise<PickContactResult> {
  if (typeof navigator === 'undefined') {
    return {
      supported: false,
      errorEn: 'Phone Contact Picker is only available in a browser.',
      errorHi: 'फ़ोन कॉन्टैक्ट पिकर केवल ब्राउज़र में उपलब्ध है।',
    };
  }

  const nav = navigator as Navigator & {
    contacts?: {
      select?: (
        props: Array<'name' | 'tel' | 'email'>,
        options?: { multiple?: boolean }
      ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
    };
  };

  if (!nav.contacts?.select) {
    return {
      supported: false,
      errorEn:
        'Your current browser does not support the Phone Contact Picker API (supported on Android Chrome). Please say or type the phone number instead, or save contacts in Command Center.',
      errorHi:
        'यह ब्राउज़र फ़ोन कॉन्टैक्ट पिकर का समर्थन नहीं करता (यह Android Chrome में उपलब्ध है)। कृपया नंबर बोलें या लिखें।',
    };
  }

  try {
    const selected = await nav.contacts.select(['name', 'tel'], { multiple: false });
    if (!selected || selected.length === 0) {
      return {
        supported: true,
        cancelled: true,
        errorEn: 'No contact was selected.',
        errorHi: 'कोई कॉन्टैक्ट नहीं चुना गया।',
      };
    }
    const first = selected[0];
    const name = String(first?.name?.[0] || '').trim();
    const rawPhone = String(first?.tel?.[0] || '').trim();
    if (!rawPhone) {
      return {
        supported: true,
        errorEn: `Selected contact${name ? ` (${name})` : ''} does not have a phone number.`,
        errorHi: `चुने गए कॉन्टैक्ट${name ? ` (${name})` : ''} में फ़ोन नंबर नहीं मिला।`,
      };
    }
    return {
      supported: true,
      contact: {
        name: name || rawPhone,
        phone: rawPhone,
      },
    };
  } catch (err) {
    const domErr = err as { name?: string; message?: string };
    const isPermission =
      domErr?.name === 'SecurityError' ||
      domErr?.name === 'NotAllowedError' ||
      /permission|denied|gesture|security/i.test(String(domErr?.message || ''));
    if (isPermission) {
      return {
        supported: true,
        permissionDenied: true,
        errorEn:
          'Contacts access permission was denied or blocked in this view. Please grant Contacts permission or enter the phone number directly.',
        errorHi:
          'कॉन्टैक्ट्स एक्सेस की अनुमति अस्वीकार कर दी गई है। कृपया अनुमति दें या सीधे फ़ोन नंबर दर्ज करें।',
      };
    }
    return {
      supported: true,
      errorEn: domErr?.message || 'Could not read contact from device.',
      errorHi: 'फ़ोन से कॉन्टैक्ट नहीं पढ़ा जा सका।',
    };
  }
}
