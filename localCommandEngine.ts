import type {
  AssistantAction,
  ContactItem,
  LanguageMode,
  WhatsAppAppVariant,
} from '../types/jarvis';

export interface LocalExecutionResult {
  handled: true;
  reply: string;
  language: 'en' | 'hi';
  actions: AssistantAction[];
}

export interface LocalNotHandled {
  handled: false;
}

export type LocalCommandOutcome = LocalExecutionResult | LocalNotHandled;

function detectLang(text: string, mode: LanguageMode): 'en' | 'hi' {
  if (mode === 'hi-IN') return 'hi';
  if (mode === 'en-IN') return 'en';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (
    /\b(karo|kijiye|lagao|batao|baje|kya|kaise|namaste|namaskar|salam|samay|chalu|band|kholo|bhejo|kitna|kitni|meri|mera|abhi|tum|aap|kaun|ho|haal|hal|naam|shukriya|dhanyawad|rahe|sun|nikalo|nikal|door|rasta|kahan|jaane|dee|do)\b/i.test(
      text
    )
  ) {
    return 'hi';
  }
  return 'en';
}

function normalizeHindiDigits(input: string): string {
  const devDigits = '०१२३४५६७८९';
  return input.replace(/[०-९]/g, (d) => String(devDigits.indexOf(d)));
}

function isInformationalQuestion(text: string): boolean {
  return /^(?:what(?:'s|\s+is|\s+are|\s+do|\s+does|\s+did)|why(?:\s+is|\s+are|\s+do|\s+does|\s+did)?|who(?:\s+is|\s+owns|\s+founded|\s+created|\s+invented)|when(?:\s+is|\s+was|\s+did)|how\s+(?:to|do|does|did|can|is|are|much|many)|explain|define|tell\s+me\s+about|write\s+(?:a|an|me)|by\s+the\s+way)/i.test(
    text
  ) ||
    /(?:\b(?:kaise|kyu|kyun|kya\s+hai|kya\s+hota\s+hai|matlab\s+kya|history\s+of|formula\s+of|definition\s+of)\b|कैसे|क्यों|क्या\s+है|क्या\s+होता\s+है)/i.test(
      text
    );
}

function evaluateSimpleMath(rawText: string, expr: string): number | null {
  // Never run math on phone numbers or general sentences that just happen to contain digits/hyphens
  if (/\d{3,}[-\s]\d{3,}/.test(rawText)) return null;
  const hasMathPrompt =
    /^(?:calculate|calc|solve|math|compute|हिसाब\s*करो)\b/i.test(rawText) ||
    /\b(?:plus|minus|times|multiplied\s+by|divided\s+by|kitna\s+hota\s+hai|जोड़|घटा|गुना|भाग)\b/i.test(
      rawText
    );
  const isPureFormula = /^[0-9+\-*/().%\s]+$/.test(rawText.trim());
  if (!hasMathPrompt && !isPureFormula) return null;

  const cleaned = expr.replace(/[^0-9+\-*/().%\s]/g, '').trim();
  if (!cleaned || !/\d/.test(cleaned)) return null;
  if (!/[+\-*/%]/.test(cleaned)) return null;
  try {
    // Safe arithmetic evaluator for basic operators only
    const normalized = cleaned.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
    const fn = new Function(`"use strict"; return (${normalized});`);
    const result = fn();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return Math.round(result * 10000) / 10000;
    }
    return null;
  } catch {
    return null;
  }
}

export interface YouTubeCommandMatch {
  isYouTubeCommand: boolean;
  mode: 'home' | 'search';
  query: string;
}

const GENERIC_YOUTUBE_QUERY_WORDS =
  /^(?:a\s+|some\s+|any\s+|new\s+|latest\s+|koi\s+|कोई\s+)?(?:videos?|video|clips?|channel|app|website|site|वीडियो|विडिओ)$/i;

function cleanExtractedYouTubeQuery(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:for|about|on|to)\s+/i, '')
    .replace(/\s+(?:on\s+youtube|in\s+youtube|please|karo|kijiye|करो|कीजिए)$/i, '')
    .replace(/[.?!।]+$/g, '')
    .trim();
}

export function parseYouTubeCommand(rawText: string): YouTubeCommandMatch {
  const cleaned = rawText
    .trim()
    .replace(/^(?:(?:hey|ok|okay|hi|hello)\s+)?jarvis(?:\s+a\.?i\.?)?[,.:!?\s-]*/i, '')
    .replace(
      /^(?:(?:हे|ओके|हाय)\s*)?(?:जार्विस|जर्विस)(?:\s*(?:एआई|ए\.?\s*आई\.?|ai))?[,।.:!?\s-]*/i,
      ''
    )
    .replace(/^(?:please|pls|kindly|जरा|कृपया)\s+/i, '')
    .replace(/[.?!।]+$/g, '')
    .trim();

  if (!/(?:\byoutube\b|यूट्यूब|यू\s*ट्यूब)/i.test(cleaned)) {
    return { isYouTubeCommand: false, mode: 'home', query: '' };
  }

  // Ignore purely informational or how-to questions (e.g. "What is YouTube?", "YouTube par channel kaise banaye")
  if (isInformationalQuestion(cleaned)) {
    return { isYouTubeCommand: false, mode: 'home', query: '' };
  }

  const ytToken = '(?:youtube|यूट्यूब|यू\\s*ट्यूब)';
  const actionVerbRegex =
    /(?:\b(?:open|launch|start|go\s+to|run|play|watch|search|find|look\s+up|show|stream|kholo|khol|chalao|chalu|lagao|dikhao|dekho|dhundo)\b|खोलो|खोल|चलाओ|चालू|लगाओ|दिखाओ|देखो|सर्च|खोजो)/i;

  if (!actionVerbRegex.test(cleaned)) {
    return { isYouTubeCommand: false, mode: 'home', query: '' };
  }

  const patterns: RegExp[] = [
    // 1. "Open YouTube and search for cricket videos" / "Open YouTube and play lofi"
    new RegExp(
      `^(?:open|launch|start|go\\s+to|kholo|khol|खोलो|खोल)\\s+${ytToken}(?:\\s+(?:app|website))?(?:\\s+(?:and|&|aur|और))?\\s+(?:search(?:\\s+for)?|find|play|watch|look\\s+up|show|सर्च(?:\\s+करो)?|खोजो|चलाओ|दिखाओ)\\s+(.+)$`,
      'i'
    ),
    // 2. "YouTube par Free Fire gameplay search karo" / "YouTube par video chalao"
    new RegExp(
      `^${ytToken}\\s+(?:par|pe|me|mein|पर|पे|में)\\s+(.+?)\\s+(?:search\\s+karo|search\\s+kijiye|search|खोजो|सर्च\\s+करो|सर्च|chalao|chalu\\s+karo|play|watch|lagao|dikhao|dekho|dhundo|चलाओ|लगाओ|दिखाओ|देखो)$`,
      'i'
    ),
    // 3. "YouTube par search karo Free Fire gameplay" / "YouTube par chalao cricket"
    new RegExp(
      `^${ytToken}\\s+(?:par|pe|me|mein|पर|पे|में)\\s+(?:search(?:\\s+karo|\\s+for)?|play|watch|chalao|lagao|dikhao|सर्च(?:\\s+करो)?|चलाओ|लगाओ|दिखाओ)\\s+(.+)$`,
      'i'
    ),
    // 4. "Search cricket videos on YouTube" / "Play Free Fire gameplay on YouTube"
    new RegExp(
      `^(?:search(?:\\s+for)?|find|play|watch|look\\s+up|show|stream)\\s+(.+?)\\s+(?:on|in|via|from|par|pe|पर|में)\\s+${ytToken}$`,
      'i'
    ),
    // 5. "Search YouTube for cricket videos" / "Play YouTube video Free Fire"
    new RegExp(
      `^(?:search|find|look\\s+up|play|watch)\\s+(?:on\\s+)?${ytToken}(?:\\s+(?:for|about|videos?|clips?))?\\s+(.+)$`,
      'i'
    ),
  ];

  for (const rx of patterns) {
    const m = cleaned.match(rx);
    if (m && m[1]) {
      const candidate = cleanExtractedYouTubeQuery(m[1]);
      if (candidate && !GENERIC_YOUTUBE_QUERY_WORDS.test(candidate)) {
        return { isYouTubeCommand: true, mode: 'search', query: candidate };
      }
      return { isYouTubeCommand: true, mode: 'home', query: '' };
    }
  }

  // Fallback for pure open/play commands like "open YouTube", "play YouTube", "YouTube kholo"
  return { isYouTubeCommand: true, mode: 'home', query: '' };
}

export interface WhatsAppCommandMatch {
  isWhatsAppCommand: boolean;
  kind: 'open_app' | 'compose';
  variant: WhatsAppAppVariant;
  recipientQuery: string;
  message: string;
}

function stripLeadingWakeAndPolite(rawText: string): string {
  return rawText
    .trim()
    .replace(/^(?:(?:hey|ok|okay|hi|hello)\s+)?jarvis(?:\s+a\.?i\.?)?[,.:!?\s-]*/i, '')
    .replace(
      /^(?:(?:हे|ओके|हाय)\s*)?(?:जार्विस|जर्विस|जार्विश)(?:\s*(?:एआई|ए\.?\s*आई\.?|ai))?[,।.:!?\s-]*/i,
      ''
    )
    .replace(/^(?:please|pls|kindly|जरा|कृपया)\s+/i, '')
    .replace(/[.?!।]+$/g, '')
    .trim();
}

function cleanRecipientToken(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:to|ko|को|for|on|par|pe|पर)\s+/i, '')
    .replace(/\s+(?:ko|को|on\s+whatsapp(?:\s+business)?|via\s+whatsapp(?:\s+business)?|par|pe|पर|पे)$/i, '')
    .replace(/^['"]|['"]$/g, '')
    .trim();
}

function cleanMessageToken(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:that|ki|कि|saying|with\s+message|with\s+text|message\s*:?|text\s*:?)\s+/i, '')
    .replace(/^['"]|['"]$/g, '')
    .trim();
}

export function findMatchingContact(
  recipientQuery: string,
  contacts: ContactItem[]
): ContactItem | null {
  const q = recipientQuery.trim().toLowerCase();
  if (!q || !contacts.length) return null;

  const exact = contacts.find((c) => c.name.trim().toLowerCase() === q);
  if (exact) return exact;

  const starts = contacts.find((c) => c.name.trim().toLowerCase().startsWith(q));
  if (starts) return starts;

  const contains = contacts.find(
    (c) =>
      c.name.trim().toLowerCase().includes(q) ||
      q.includes(c.name.trim().toLowerCase())
  );
  return contains || null;
}

export function parseWhatsAppCommand(rawText: string): WhatsAppCommandMatch {
  const cleaned = stripLeadingWakeAndPolite(rawText);
  if (!cleaned) {
    return {
      isWhatsAppCommand: false,
      kind: 'compose',
      variant: 'whatsapp',
      recipientQuery: '',
      message: '',
    };
  }

  // Do not intercept explicit SMS / Email / Phone Call commands
  if (/\b(?:sms|e-?mail|gmail|text\s+sms)\b|एसएमएस|ईमेल/i.test(cleaned)) {
    return {
      isWhatsAppCommand: false,
      kind: 'compose',
      variant: 'whatsapp',
      recipientQuery: '',
      message: '',
    };
  }

  // Ignore purely informational or how-to questions (e.g. "WhatsApp par status kaise lagaye")
  if (isInformationalQuestion(cleaned)) {
    return {
      isWhatsAppCommand: false,
      kind: 'compose',
      variant: 'whatsapp',
      recipientQuery: '',
      message: '',
    };
  }

  const hasBusiness =
    /\b(?:whatsapp\s+business|wa\s+business)\b|व्हाट्सएप\s*बिजनेस|व्हाट्सएप\s*बिज़नेस/i.test(
      cleaned
    );
  const variant: WhatsAppAppVariant = hasBusiness ? 'whatsapp_business' : 'whatsapp';
  const waToken =
    '(?:whatsapp(?:\\s+business)?|wa\\s+business|व्हाट्सएप(?:\\s*(?:बिजनेस|बिज़नेस))?|वाट्सएप)';
  const hasWhatsAppWord = new RegExp(waToken, 'i').test(cleaned);
  const msgVerbRx =
    /(?:\b(?:message|msg|send|text|bhejo|bhej|likho|karo|kijiye)\b|मैसेज|संदेश|भेजो|भेज|करो|लिखो)/i;

  // 1. Pure open app command ("WhatsApp kholo", "open WhatsApp", "WhatsApp Business kholo", "व्हाट्सएप खोलो")
  const pureOpenPatterns: RegExp[] = [
    new RegExp(
      `^(?:open|launch|start|run|kholo|khol|chalu\\s*karo|खोलो|खोल|चालू\\s*करो)\\s+${waToken}(?:\\s+app|ऐप)?$`,
      'i'
    ),
    new RegExp(
      `^${waToken}(?:\\s+app|ऐप)?\\s+(?:open(?:\\s+karo|\\s+kijiye)?|kholo|khol|chalu\\s*karo|khulwa|खोलो|खोल|चालू\\s*करो)$`,
      'i'
    ),
    new RegExp(`^${waToken}$`, 'i'),
  ];

  for (const rx of pureOpenPatterns) {
    if (rx.test(cleaned)) {
      return {
        isWhatsAppCommand: true,
        kind: 'open_app',
        variant,
        recipientQuery: '',
        message: '',
      };
    }
  }

  // Must mention WhatsApp or message send intent
  const genericMessageIntent =
    /(?:\bsend\s+(?:a\s+)?message\b|\bmessage\s+(?:bhejo|karo|kijiye|send)\b|^(?:message|msg|मैसेज|संदेश)\s+(?:bhejo|भेजो|करो|likho|लिखो)|मैसेज\s*(?:भेजो|भेजना|करो|करना)|संदेश\s*(?:भेजो|करो))/i;

  if (!hasWhatsAppWord && !genericMessageIntent.test(cleaned)) {
    return {
      isWhatsAppCommand: false,
      kind: 'compose',
      variant,
      recipientQuery: '',
      message: '',
    };
  }

  // If it mentions WhatsApp but only has an open verb without messaging intent, open app
  if (
    hasWhatsAppWord &&
    !msgVerbRx.test(cleaned) &&
    /(?:\b(?:open|launch|start|kholo|khol|chalu)\b|खोलो|खोल|चालू)/i.test(cleaned)
  ) {
    return {
      isWhatsAppCommand: true,
      kind: 'open_app',
      variant,
      recipientQuery: '',
      message: '',
    };
  }

  // 2. Compose WhatsApp message patterns (English, Hinglish, Hindi Devanagari)
  // A: "WhatsApp par Papa ko message karo [ki <msg>]"
  const hindiParKoMatch = cleaned.match(
    new RegExp(
      `^(?:${waToken}\\s+(?:par|pe|pein|me|mein|पर|पे|में)\\s+)?(.+?)\\s+(?:ko|को)\\s+(?:${waToken}\\s+)?(?:message|msg|sandesh|मैसेज|संदेश)?\\s*(?:bhejo|bhej|karo|kar|kijiye|send|likho|भेजो|करो|लिखो|भेजना\\s*है|करना\\s*है)(?:\\s+(?:ki|that|saying|कि)\\s+(.+))?$`,
      'i'
    )
  );
  if (hindiParKoMatch && hindiParKoMatch[1]) {
    const rec = cleanRecipientToken(hindiParKoMatch[1]);
    const msg = cleanMessageToken(hindiParKoMatch[2] || '');
    return {
      isWhatsAppCommand: true,
      kind: 'compose',
      variant,
      recipientQuery: rec,
      message: msg,
    };
  }

  // B: "send WhatsApp message to Rahul [saying/that <msg>]" / "send message to Rahul on WhatsApp"
  const sendToMatch = cleaned.match(
    new RegExp(
      `^(?:send|write|compose)?\\s*(?:a\\s+|an\\s+)?(?:${waToken}\\s+)?(?:message|msg|text)\\s+(?:on\\s+${waToken}\\s+)?to\\s+(.+?)(?:\\s+(?:on|via)\\s+${waToken})?(?:\\s+(?:saying|that|:|-|with\\s+(?:message|text))\\s+(.+))?$`,
      'i'
    )
  );
  if (sendToMatch && sendToMatch[1]) {
    const rawRecAndMaybeMsg = sendToMatch[1].trim();
    const trailingMsg = cleanMessageToken(sendToMatch[2] || '');
    return {
      isWhatsAppCommand: true,
      kind: 'compose',
      variant,
      recipientQuery: cleanRecipientToken(rawRecAndMaybeMsg),
      message: trailingMsg,
    };
  }

  // C: "WhatsApp message to Rahul [saying <msg>]" / "WhatsApp to Rahul <msg>" / "WhatsApp +91... Hello"
  const directWaMatch = cleaned.match(
    new RegExp(
      `^${waToken}(?:\\s+(?:message|msg|send|bhejo|karo|par|pe|पर))?\\s+(?:to\\s+)?(.+)$`,
      'i'
    )
  );
  if (directWaMatch && directWaMatch[1]) {
    const rest = directWaMatch[1].trim();

    // If just generic words like "message bhejo", "send message", "message karo"
    if (/^(?:message|msg|मैसेज|संदेश)?\s*(?:bhejo|karo|kijiye|send|भेजो|करो)$/i.test(rest)) {
      return {
        isWhatsAppCommand: true,
        kind: 'compose',
        variant,
        recipientQuery: '',
        message: '',
      };
    }

    // Check if phone number is embedded directly (e.g. "WhatsApp +91 98765 43210 Hello")
    const phoneMatch = rest.match(/(\+?\d[\d\s-]{6,15}\d)/);
    if (phoneMatch) {
      const phoneStr = phoneMatch[1].replace(/\s+/g, '');
      const bodyStr = cleanMessageToken(rest.replace(phoneMatch[1], ''));
      return {
        isWhatsAppCommand: true,
        kind: 'compose',
        variant,
        recipientQuery: phoneStr,
        message: bodyStr,
      };
    }

    // Check "Rahul saying Hello" / "Rahul ko Hello"
    const splitSaying = rest.match(/^(.+?)\s+(?:saying|that|ki|कि|:)\s+(.+)$/i);
    if (splitSaying) {
      return {
        isWhatsAppCommand: true,
        kind: 'compose',
        variant,
        recipientQuery: cleanRecipientToken(splitSaying[1]),
        message: cleanMessageToken(splitSaying[2]),
      };
    }

    return {
      isWhatsAppCommand: true,
      kind: 'compose',
      variant,
      recipientQuery: cleanRecipientToken(rest),
      message: '',
    };
  }

  // D: Bare prompt without recipient ("message bhejo", "send WhatsApp message", "WhatsApp message bhejo")
  return {
    isWhatsAppCommand: true,
    kind: 'compose',
    variant,
    recipientQuery: '',
    message: '',
  };
}

export interface LocationDistanceMatch {
  isLocationCommand: boolean;
  originPlace: string;
  destination: string;
  wantsDirections: boolean;
}

function cleanPlaceName(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:to|for|of|at|in|from|ki|ke|ka|se|को|की|के|का|से)\s+/i, '')
    .replace(
      /\s+(?:ki|ke|ka|की|के|का|location|loction|loc|distance|destation|dist|rasta|route|directions?|map|maps|navigate|navigation|nikalo|nikale|nikalna|nikal(?:\s+kar(?:\s+do|\s+dee|\s+de)?)?|batao|bata|bataiye|dikhado|dikhao|de|do|dee|please|pls|hai|kitni\s+door|kitna\s+door|kahan\s+hai|लोकेशन|डिस्टेंस|दूरी|रास्ता|निकालो|निकाले|निकाल|कर|बताओ|दिखाओ|दो|है|कितनी|दूर|कहाँ)+$/gi,
      ''
    )
    .replace(/[.?!।,]+$/g, '')
    .trim();
}

export function parseLocationDistanceCommand(
  rawText: string
): LocationDistanceMatch {
  const cleaned = stripLeadingWakeAndPolite(rawText);
  if (!cleaned) {
    return {
      isLocationCommand: false,
      originPlace: '',
      destination: '',
      wantsDirections: false,
    };
  }

  // Never intercept pure "my location", weather, or generic how-to/definition questions
  if (
    /^(?:my\s+location|where\s+am\s+i|current\s+location|gps|meri\s+location|meri\s+loction|मेरी\s+लोकेशन|मैं\s+कहाँ\s+हूँ|लोकेशन\s+बताओ)$/i.test(
      cleaned
    ) ||
    /(?:weather|temperature|forecast|मौसम|तापमान)/i.test(cleaned) ||
    /^(?:how\s+(?:to|do|does|did|can)|what\s+is\s+(?:a|an|the)?\s*(?:distance|location|route|way)|why\s+|explain|define)/i.test(
      cleaned
    ) ||
    /\b(?:kaise|kya\s+hota\s+hai|formula)\b|कैसे|क्या\s+होता/i.test(cleaned)
  ) {
    return {
      isLocationCommand: false,
      originPlace: '',
      destination: '',
      wantsDirections: false,
    };
  }

  const wantsDirections =
    /(?:distance|destation|dist|route|direction|directions|navigate|rasta|door|दूरी|डिस्टेंस|रास्ता|कितनी\s*दूर|कितना\s*दूर|नेविगेट)/i.test(
      cleaned
    );

  // 1. Origin-to-Destination ("Mumbai se Delhi ka distance", "distance from Agra to Delhi")
  const fromToEn = cleaned.match(
    /(?:distance|route|directions?|travel\s+time|way)?\s*(?:from)\s+(.+?)\s+(?:to)\s+(.+)/i
  );
  if (fromToEn && fromToEn[1] && fromToEn[2]) {
    const originPlace = cleanPlaceName(fromToEn[1]);
    const destination = cleanPlaceName(fromToEn[2]);
    if (originPlace && destination) {
      return {
        isLocationCommand: true,
        originPlace,
        destination,
        wantsDirections: true,
      };
    }
  }

  const fromToHi = cleaned.match(
    /^(.+?)\s+(?:se|से)\s+(.+?)\s+(?:ka|ki|ke|का|की|के|tak|तक)?\s*(?:distance|destation|dist|route|rasta|doori|kitni\s+door|kitna\s+door|location|loction|दूरी|डिस्टेंस|रास्ता|लोकेशन)/i
  );
  if (fromToHi && fromToHi[1] && fromToHi[2]) {
    const originPlace = cleanPlaceName(fromToHi[1]);
    const destination = cleanPlaceName(fromToHi[2]);
    if (originPlace && destination) {
      return {
        isLocationCommand: true,
        originPlace,
        destination,
        wantsDirections: true,
      };
    }
  }

  // 2. Hindi/Hinglish single destination ("Delhi ki location nikalo", "Delhi ka distance nikal kar de", "Delhi kitni door hai", "Delhi kahan hai")
  const hiSingle = cleaned.match(
    /^(.+?)\s+(?:ki|ke|ka|की|के|का)\s+(?:location|loction|loc|distance|destation|dist|rasta|route|directions?|map|pin|address|लोकेशन|डिस्टेंस|दूरी|रास्ता|मैप|पता)(?:\s|$)/i
  );
  if (hiSingle && hiSingle[1]) {
    const destination = cleanPlaceName(hiSingle[1]);
    if (destination && !/^(?:my|meri|mera|hamari|मेरी|मेरा|your|phone|app|is|this)$/i.test(destination)) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections,
      };
    }
  }

  const hiDoorMatch = cleaned.match(
    /^(.+?)\s+(?:kitni|kitna|कितनी|कितना)\s+(?:door|dur|दूर)(?:\s|$)/i
  );
  if (hiDoorMatch && hiDoorMatch[1]) {
    const destination = cleanPlaceName(hiDoorMatch[1]);
    if (destination) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections: true,
      };
    }
  }

  const hiKahanMatch = cleaned.match(
    /^(.+?)\s+(?:kahan|kaha|kidhar|कहाँ|कहां|किधर)\s+(?:hai|he|हैं|है)(?:\s|$)/i
  );
  if (hiKahanMatch && hiKahanMatch[1]) {
    const destination = cleanPlaceName(hiKahanMatch[1]);
    if (destination && !/^(?:main|me|mein|mera|meri|tu|tum|aap|मैं|मेरा|मेरी|phone|mobile)$/i.test(destination)) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections: false,
      };
    }
  }

  // 3. English single destination ("location of Delhi", "distance to Delhi", "directions to Jaipur", "navigate to Agra", "where is Delhi")
  const enSingle = cleaned.match(
    /(?:location|loction|distance|destation|directions?|route|navigate|find\s+location|get\s+directions?|the\s+way)\s+(?:of|to|for|from\s+here\s+to)\s+(.+)$/i
  );
  if (enSingle && enSingle[1]) {
    const destination = cleanPlaceName(enSingle[1]);
    if (
      destination &&
      !/^(?:my|me|here|current|gps|home|this|a|the|how|what|why|learn|make|do|get|be)$/i.test(
        destination.split(/\s+/)[0] || ''
      )
    ) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections,
      };
    }
  }

  const whereIs = cleaned.match(/^(?:where\s+is|find\s+place|show\s+map\s+(?:of|for))\s+(.+)$/i);
  if (whereIs && whereIs[1]) {
    const destination = cleanPlaceName(whereIs[1]);
    if (destination && !/^(?:my\s+phone|my\s+location|it)$/i.test(destination)) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections: false,
      };
    }
  }

  // 4. Bare "<place> distance" / "<place> location" / "<place> loction" / "<place> rasta"
  const trailingPlace = cleaned.match(
    /^([a-zA-Z\u0900-\u097F\s]{2,40}?)\s+(?:location|loction|distance|destation|directions?|rasta|लोकेशन|डिस्टेंस|दूरी|रास्ता)(?:\s+(?:nikalo|batao|dikhao|de|do|dee|निकालो|बताओ))?$/i
  );
  if (trailingPlace && trailingPlace[1]) {
    const destination = cleanPlaceName(trailingPlace[1]);
    if (
      destination &&
      !/^(?:my|meri|mera|current|live|gps|show|get|find|open|tell|check|me|mera|मेरी|मेरा)$/i.test(
        destination
      )
    ) {
      return {
        isLocationCommand: true,
        originPlace: '',
        destination,
        wantsDirections,
      };
    }
  }

  return {
    isLocationCommand: false,
    originPlace: '',
    destination: '',
    wantsDirections: false,
  };
}

export interface PhoneCallCommandMatch {
  isCallCommand: boolean;
  openDialerOnly: boolean;
  channel: 'call' | 'sms';
  recipient: string;
  body: string;
}

export function parsePhoneDialerCommand(
  rawText: string,
  contacts: ContactItem[]
): PhoneCallCommandMatch {
  const cleaned = stripLeadingWakeAndPolite(rawText);
  if (!cleaned) {
    return {
      isCallCommand: false,
      openDialerOnly: false,
      channel: 'call',
      recipient: '',
      body: '',
    };
  }

  // Never intercept WhatsApp commands or general questions here
  if (
    /\b(?:whatsapp|wa\s+business)\b|व्हाट्सएप|वाट्सएप/i.test(cleaned) ||
    isInformationalQuestion(cleaned)
  ) {
    return {
      isCallCommand: false,
      openDialerOnly: false,
      channel: 'call',
      recipient: '',
      body: '',
    };
  }

  // 1. Bare "open phone dialer" / "dialer kholo" / "phone dialer kholo" (no digits)
  const hasPhoneNumber = /(\+?\d[\d\s-]{5,15}\d)/.test(cleaned);
  if (
    !hasPhoneNumber &&
    /^(?:(?:open|launch|start|kholo|khol|खोलो|खोल)\s+(?:the\s+)?(?:phone\s+)?(?:dialer|dailer|keypad|phone\s+app)|(?:phone\s+)?(?:dialer|dailer|डायलर)\s+(?:open(?:\s+karo)?|kholo|khol|खोलो|खोल))$/i.test(
      cleaned
    )
  ) {
    return {
      isCallCommand: true,
      openDialerOnly: true,
      channel: 'call',
      recipient: '',
      body: '',
    };
  }

  // 2. "open phone dialer 9876543210 call" / "dialer 9876543210" / "9876543210 par call karo" / "call 9876543210"
  const dialerOrCallKeyword =
    /(?:\b(?:call|dial|dialer|dailer|ring|phone\s+lagao|phone\s+karo|sms)\b|कॉल|फ़ोन\s*(?:करो|लगाओ)|डायल|डायलर|एसएमएस)/i;

  if (!dialerOrCallKeyword.test(cleaned)) {
    return {
      isCallCommand: false,
      openDialerOnly: false,
      channel: 'call',
      recipient: '',
      body: '',
    };
  }

  const isSms = /^(?:sms|एसएमएस)/i.test(cleaned) || /\bsms\b|एसएमएस/i.test(cleaned);
  const phoneMatch = cleaned.match(/(\+?\d[\d\s-]{5,15}\d)/);

  if (phoneMatch) {
    const cleanDigits = phoneMatch[1].replace(/[^\d+]/g, '');
    const remainder = cleaned
      .replace(phoneMatch[1], ' ')
      .replace(
        /\b(?:open|launch|start|phone|dialer|dailer|keypad|call|dial|ring|sms|text|karo|kijiye|lagao|par|pe|ko|to|kholo|khol|number|no|please)\b|कॉल|फ़ोन|लगाओ|करो|डायल|डायलर|खोलो|पर|को|नंबर/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    return {
      isCallCommand: true,
      openDialerOnly: false,
      channel: isSms ? 'sms' : 'call',
      recipient: cleanDigits,
      body: isSms ? remainder : '',
    };
  }

  // 3. Contact-based Hindi/Hinglish: "Rahul ko call karo", "Papa ko phone lagao", "Mummy ko SMS bhejo Hello"
  const hiKoMatch = cleaned.match(
    /^(.+?)\s+(?:ko|को)\s+(?:(?:phone|call|dial|ring|sms|फ़ोन|कॉल|एसएमएस)\s*(?:karo|lagao|bhejo|kijiye|करो|लगाओ|भेजो)?)(?:\s+(.+))?$/i
  );
  if (hiKoMatch && hiKoMatch[1]) {
    const nameCandidate = hiKoMatch[1].trim();
    if (!/^(?:open|launch|kholo|phone|dialer|whatsapp)$/i.test(nameCandidate)) {
      const matchedContact = findMatchingContact(nameCandidate, contacts);
      return {
        isCallCommand: true,
        openDialerOnly: false,
        channel: isSms ? 'sms' : 'call',
        recipient: matchedContact?.phone || nameCandidate,
        body: isSms ? String(hiKoMatch[2] || '').trim() : '',
      };
    }
  }

  // 4. English: "call Rahul", "dial Papa", "sms Rahul hello"
  const enCallMatch = cleaned.match(
    /^(?:call|dial|ring|कॉल\s*करो|फ़ोन\s*(?:करो|लगाओ)|sms|text)\s+(.+)$/i
  );
  if (
    enCallMatch &&
    enCallMatch[1] &&
    !/^(?:(?:open|launch|start|kholo|khol|chalao|chalu|app)(?:\s|$)|खोलो|खोल|चलाओ|चालू|ऐप)/i.test(
      enCallMatch[1].trim()
    )
  ) {
    const rest = enCallMatch[1].trim();
    const matchedContact = contacts.find((c) =>
      rest.toLowerCase().includes(c.name.toLowerCase())
    );
    if (matchedContact) {
      return {
        isCallCommand: true,
        openDialerOnly: false,
        channel: isSms ? 'sms' : 'call',
        recipient: matchedContact.phone,
        body: isSms ? rest.replace(new RegExp(matchedContact.name, 'i'), '').trim() : '',
      };
    }
    const parts = rest.split(/\s+/);
    return {
      isCallCommand: true,
      openDialerOnly: false,
      channel: isSms ? 'sms' : 'call',
      recipient: isSms ? parts[0] || rest : rest,
      body: isSms ? parts.slice(1).join(' ') : '',
    };
  }

  return {
    isCallCommand: false,
    openDialerOnly: false,
    channel: 'call',
    recipient: '',
    body: '',
  };
}

export function isStopListeningCommand(rawText: string): boolean {
  const cleaned = stripLeadingWakeAndPolite(rawText);
  if (!cleaned) return false;
  return /^(?:stop\s+listening|pause\s+listening|stop\s+(?:the\s+)?mic(?:rophone)?|turn\s+off\s+(?:the\s+)?mic(?:rophone)?|mute\s+(?:the\s+)?mic(?:rophone)?|disable\s+(?:wake(?:\s+word)?|listening|mic(?:rophone)?)|go\s+to\s+sleep|sleep\s+now|sunna\s+band\s+karo|band\s+karo\s+sunna|listening\s+band\s+karo|mic\s+band\s+karo|maik\s+band\s+karo|mike\s+band\s+karo|awaz\s+band\s+karo|सुनना\s*बंद\s*करो|बंद\s*करो\s*सुनना|माइक\s*बंद\s*करो|लिसनिंग\s*बंद\s*करो|सो\s*जाओ)$/i.test(
    cleaned
  );
}

export function tryExecuteLocalCommand(
  rawText: string,
  languageMode: LanguageMode,
  contacts: ContactItem[]
): LocalCommandOutcome {
  // Strip optional leading wake word so typed/spoken "Hey Jarvis AI, open YouTube" works locally
  const stripped = rawText
    .trim()
    .replace(/^(?:(?:hey|ok|okay|hi)\s+)?jarvis(?:\s+a\.?i\.?)?[,.:!?\s-]+/i, '')
    .replace(/^(?:(?:हे|ओके|हाय)\s*)?(?:जार्विस|जर्विस)(?:\s*(?:एआई|ए\.?\s*आई\.?|ai))?[,।.:!?\s-]+/i, '')
    .trim();
  const text = normalizeHindiDigits(stripped || rawText.trim());
  const lower = text.toLowerCase();
  const lang = detectLang(text, languageMode);

  // 0a. Voice "Stop Listening" command (Hindi & English)
  if (isStopListeningCommand(rawText)) {
    const reply =
      lang === 'hi'
        ? 'सुनना बंद कर दिया गया है सर। दोबारा शुरू करने के लिए माइक बटन दबाएं।'
        : 'Listening stopped, Sir. Tap the microphone button whenever you need me again.';
    return {
      handled: true,
      reply,
      language: lang,
      actions: [{ type: 'stopListening', payload: {}, summary: 'Listening stopped' }],
    };
  }

  // 0. Ultra-fast 0ms instant replies for greetings & common quick speech
  const greetingClean = lower.replace(/[.?!।,]+$/g, '').trim();
  if (
    /^(?:hi|hii+|hlo|hello|hey|yo|sup|namaste|namaskar|salam|assalam\s*o\s*alaikum|हैलो|हेलो|हाय|नमस्ते|नमस्कार)$/.test(
      greetingClean
    )
  ) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'नमस्ते सर, मैं सुन रहा हूँ। बोलिए क्या मदद करूँ?'
          : 'Hello Sir, I am listening. How can I help you?',
      language: lang,
      actions: [],
    };
  }
  if (
    /^(?:how are you|how are u|kaise ho|kya haal hai|kya hal hai|aap kaise ho|तुम कैसे हो|आप कैसे हो|क्या हाल है)$/.test(
      greetingClean
    )
  ) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'मैं बिल्कुल ठीक हूँ सर! आप बताइए, अभी क्या काम करना है?'
          : 'I am doing great, Sir! What can I do for you?',
      language: lang,
      actions: [],
    };
  }
  if (
    /^(?:who are you|what is your name|tum kaun ho|aap kaun ho|tera naam kya hai|तुम कौन हो|आप कौन हो|तुम्हारा नाम क्या है)$/.test(
      greetingClean
    )
  ) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'मैं जार्विस हूँ, आपका तेज़ हिंदी और इंग्लिश वॉइस असिस्टेंट।'
          : 'I am Jarvis, your bilingual voice assistant.',
      language: lang,
      actions: [],
    };
  }
  if (/^(?:good morning|suprabhat|सुप्रभात)$/.test(greetingClean)) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'सुप्रभात सर! आपका दिन शानदार रहे। बोलिए क्या मदद करूँ?'
          : 'Good morning, Sir! Ready whenever you are.',
      language: lang,
      actions: [],
    };
  }
  if (/^(?:good afternoon|good evening|शुभ संध्या)$/.test(greetingClean)) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'नमस्कार सर! बताइए क्या काम है?'
          : 'Good to hear you, Sir! How can I assist?',
      language: lang,
      actions: [],
    };
  }
  if (/^(?:good night|shubh ratri|शुभ रात्रि)$/.test(greetingClean)) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'शुभ रात्रि सर, आराम कीजिए।'
          : 'Good night, Sir. Rest well.',
      language: lang,
      actions: [],
    };
  }
  if (
    /^(?:thanks|thank you|thx|shukriya|dhanyawad|धन्यवाद|शुक्रिया)$/.test(
      greetingClean
    )
  ) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'कोई बात नहीं सर, मैं हमेशा तैयार हूँ।'
          : 'Always ready to help, Sir.',
      language: lang,
      actions: [],
    };
  }
  if (
    /^(?:kya kar rahe ho|what are you doing|are you there|sun rahe ho|सुन रहे हो)$/.test(
      greetingClean
    )
  ) {
    return {
      handled: true,
      reply:
        lang === 'hi'
          ? 'जी सर, मैं सुन रहा हूँ और आपके आदेश का इंतज़ार कर रहा हूँ।'
          : 'Yes Sir, I am right here listening for your command.',
      language: lang,
      actions: [],
    };
  }

  // 1a. Automation: Scroll, Navigation, Back/Home/Recents, Tap/Click, Voice Typing, Read Back, Clear & Email Compose
  const cleanAuto = stripLeadingWakeAndPolite(text);
  if (cleanAuto && !isInformationalQuestion(cleanAuto)) {
    // Scroll down / up
    if (/^(?:scroll\s+down|page\s+down|swipe\s+up|neeche\s+scroll(?:\s+karo)?|niche\s+scroll(?:\s+karo)?|नीचे\s*स्क्रॉल(?:\s*करो)?)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'नीचे स्क्रॉल किया जा रहा है।' : 'Scrolling down.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'scroll_down' }, summary: 'Scroll down' }],
      };
    }
    if (/^(?:scroll\s+up|page\s+up|swipe\s+down|upar\s+scroll(?:\s+karo)?|ऊपर\s*स्क्रॉल(?:\s*करो)?)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'ऊपर स्क्रॉल किया जा रहा है।' : 'Scrolling up.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'scroll_up' }, summary: 'Scroll up' }],
      };
    }

    // Back / Home / Recents
    if (/^(?:go\s+back|press\s+back|back\s+button|peeche\s+jao|piche\s+jao|wapas\s+jao|पीछे\s*जाओ|वापस\s*जाओ|बैक)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'पीछे जा रहे हैं।' : 'Going back.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'press_back' }, summary: 'Press Back' }],
      };
    }
    if (/^(?:go\s+home|press\s+home|home\s+screen|home\s+button|होम\s*स्क्रीन|होम\s*पर\s*जाओ)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'होम स्क्रीन पर जा रहे हैं।' : 'Opening home screen.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'press_home' }, summary: 'Press Home' }],
      };
    }
    if (/^(?:open\s+recents?|recent\s+apps?|show\s+recents?|रीसेंट\s*ऐप्स|रीसेंट\s*खोलो)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'रीसेंट ऐप्स खोले जा रहे हैं।' : 'Opening recent apps.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'open_recents' }, summary: 'Open Recents' }],
      };
    }

    // Read back typed text
    if (/^(?:read\s+back|read\s+(?:my|the)\s+text|read\s+what\s+i\s+typed|jo\s+likha\s+hai\s+padho|text\s+padho|लिखा\s*हुआ\s*पढ़ो|टेक्स्ट\s*पढ़ो)$/i.test(cleanAuto)) {
      const reply = lang === 'hi' ? 'आपका लिखा हुआ टेक्स्ट पढ़ रहा हूँ।' : 'Reading back your text.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'read_back' }, summary: 'Read back text' }],
      };
    }

    // Clear typed text (requires confirmation before clearing on phone)
    if (/^(?:clear\s+(?:the\s+)?text|clear\s+typing|erase\s+(?:the\s+)?text|clear\s+input|text\s+saaf\s+karo|text\s+hatao|टेक्स्ट\s*साफ़\s*करो|टेक्स्ट\s*हटाओ)$/i.test(cleanAuto)) {
      const reply = lang === 'hi'
        ? 'कृपया कन्फर्म करें — क्या आप टेक्स्ट हटाना चाहते हैं?'
        : 'Please confirm before clearing the text.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [{ type: 'automation', payload: { kind: 'clear_text' }, summary: 'Clear text (confirm)' }],
      };
    }

    // Auto-type custom text ("type Hello world", "type text ...", "append ...", "टाइप करो ...")
    const typeMatch = cleanAuto.match(
      /^(?:auto\s+type|type\s+text|type|append|add\s+text|aage\s+likho|likho|टाइप\s*करो|लिखो)\s+(.+)$/i
    );
    if (typeMatch && typeMatch[1]?.trim()) {
      const typedValue = typeMatch[1].trim();
      const isAppend = /^(?:append|add\s+text|aage\s+likho)/i.test(cleanAuto);
      const reply =
        lang === 'hi'
          ? `टेक्स्ट टाइप कर दिया गया: "${typedValue}"। क्या मैं इसे पढ़कर सुनाऊँ?`
          : `Typed: "${typedValue}". Review it before submitting.`;
      return {
        handled: true,
        reply,
        language: lang,
        actions: [
          {
            type: 'automation',
            payload: { kind: 'type_text', text: typedValue, replace: !isAppend },
            summary: `Type: ${typedValue.slice(0, 40)}`,
          },
        ],
      };
    }

    // Tap / Click / Select named button
    const tapMatch = cleanAuto.match(
      /^(?:tap(?:\s+on)?|click(?:\s+on)?|press(?:\s+button)?|select(?:\s+button)?|दबाओ|टैप\s*करो|क्लिक\s*करो)\s+(.+)$/i
    );
    if (tapMatch && tapMatch[1]?.trim()) {
      const target = tapMatch[1].trim();
      const reply =
        lang === 'hi'
          ? `"${target}" पर टैप करने की कोशिश की जा रही है।`
          : `Attempting to tap "${target}".`;
      return {
        handled: true,
        reply,
        language: lang,
        actions: [
          {
            type: 'automation',
            payload: { kind: 'tap_text', target },
            summary: `Tap: ${target}`,
          },
        ],
      };
    }

    // In-web screen/tab navigation
    const tabMap: Array<{ tab: string; label: string; rx: RegExp }> = [
      { tab: 'automation', label: 'Automation', rx: /^(?:open|show|go\s+to)\s+(?:automation|phone\s+control|auto\s+control|companion)|ऑटोमेशन\s*खोलो$/i },
      { tab: 'commands', label: 'Command Center', rx: /^(?:open|show|go\s+to)\s+(?:command\s+center|commands|contacts)/i },
      { tab: 'timers', label: 'Timers & Alarms', rx: /^(?:open|show|go\s+to)\s+(?:timers?|alarms?|timers?\s*(?:&|and)\s*alarms?)|टाइमर\s*खोलो$/i },
      { tab: 'files', label: 'My Files', rx: /^(?:open|show|go\s+to)\s+(?:my\s+files|files|documents)/i },
      { tab: 'system', label: 'System & Privacy', rx: /^(?:open|show|go\s+to)\s+(?:privacy|system\s+settings|jarvis\s+settings)/i },
      { tab: 'hud', label: 'Voice HUD', rx: /^(?:open|show|go\s+to)\s+(?:hud|voice\s+hud|main\s+screen)/i },
    ];
    const matchedTab = tabMap.find((t) => t.rx.test(cleanAuto));
    if (matchedTab) {
      const reply =
        lang === 'hi'
          ? `${matchedTab.label} स्क्रीन खोली जा रही है।`
          : `Opening ${matchedTab.label}.`;
      return {
        handled: true,
        reply,
        language: lang,
        actions: [
          {
            type: 'automation',
            payload: { kind: 'navigate_tab', tab: matchedTab.tab, label: matchedTab.label },
            summary: `Open ${matchedTab.label}`,
          },
        ],
      };
    }

    // Email compose draft (never sends silently)
    const emailMatch = cleanAuto.match(
      /^(?:compose\s+(?:an?\s+)?email|write\s+(?:an?\s+)?email|send\s+(?:an?\s+)?email|draft\s+(?:an?\s+)?email|ईमेल\s*(?:लिखो|भेजो|बनाओ))(?:\s+to\s+([^\s]+@[^\s]+|[a-zA-Z\u0900-\u097F\s]{2,40}?))?(?:\s+(?:subject|विषय)\s+(.+?))?(?:\s+(?:saying|body|message|ki|कि)\s+(.+))?$/i
    );
    if (emailMatch) {
      const to = String(emailMatch[1] || '').trim();
      const subject = String(emailMatch[2] || '').trim();
      const body = String(emailMatch[3] || '').trim();
      const reply =
        lang === 'hi'
          ? 'ईमेल ड्राफ्ट तैयार कर दिया गया है। भेजने से पहले कृपया इसे जांच लें।'
          : 'Email draft prepared in Automation. Please review before opening your email app.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [
          {
            type: 'automation',
            payload: { kind: 'compose_email', to, subject, body },
            summary: to ? `Email draft: ${to}` : 'Email draft prepared',
          },
        ],
      };
    }

    // Safety gate: payments / deletions always require explicit user approval
    const payMatch = cleanAuto.match(
      /^(?:pay|send\s+money|transfer|upi\s+pay|पैसे\s*भेजो|पेमेंट\s*करो)\s+(.+)$/i
    );
    if (payMatch && payMatch[1]?.trim()) {
      const reply =
        lang === 'hi'
          ? 'सुरक्षा कारणों से पेमेंट ऑटोमैटिक नहीं होता। मैंने इसे आपकी मंजूरी के लिए Automation पैनल में रखा है।'
          : 'For your safety, payments always require explicit confirmation. I placed this request in Automation for your approval.';
      return {
        handled: true,
        reply,
        language: lang,
        actions: [
          {
            type: 'automation',
            payload: { kind: 'payment', detail: payMatch[1].trim() },
            summary: 'Payment requires confirmation',
          },
        ],
      };
    }
  }

  // 1. Flashlight / Torch ON / OFF
  if (/(flashlight|torch|beacon|फ्लैशलाइट|टॉर्च|लाइट)/i.test(text)) {
    const turnOff = /(off|disable|band|बंद|रुक)/i.test(text);
    const turnOn = /(on|enable|start|chalu|चालू|जलाओ|खोलो)/i.test(text);
    if (turnOff || turnOn) {
      const enabled = turnOn && !turnOff;
      const summary =
        lang === 'hi'
          ? `टॉर्च / स्क्रीन बीकन ${enabled ? 'चालू कर दिया गया है' : 'बंद कर दिया गया है'}`
          : `Torch / screen beacon turned ${enabled ? 'on' : 'off'}`;
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [
          {
            type: 'toggleFlashlight',
            payload: { enabled },
            summary,
          },
        ],
      };
    }
  }

  // 2. Camera Visor ON / OFF
  if (/(camera|cam|कैमरा)/i.test(text)) {
    const turnOff = /(close|off|stop|band|बंद)/i.test(text);
    const turnOn = /(open|on|start|kholo|chalu|चालू|खोलो)/i.test(text);
    if (turnOff || turnOn) {
      const enabled = turnOn && !turnOff;
      const summary =
        lang === 'hi'
          ? `कैमरा वाइज़र ${enabled ? 'खोल दिया गया है' : 'बंद कर दिया गया है'}`
          : `Camera visor ${enabled ? 'opened' : 'closed'}`;
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [{ type: 'openCamera', payload: { enabled }, summary }],
      };
    }
  }

  // 3. Countdown Timer
  if (/(timer|टाइमर|countdown)/i.test(text)) {
    const match = text.match(
      /(\d+)\s*(hour|hours|hr|hrs|घंटे|घंटा|minute|minutes|min|mins|मिनट|second|seconds|sec|secs|सेकंड)/i
    );
    if (match) {
      const value = Math.max(1, Number(match[1]));
      const unit = match[2].toLowerCase();
      let seconds = value * 60;
      if (/^(second|seconds|sec|secs|सेकंड)$/.test(unit)) {
        seconds = value;
      } else if (/^(hour|hours|hr|hrs|घंटे|घंटा)$/.test(unit)) {
        seconds = value * 3600;
      }
      const label =
        lang === 'hi' ? `${value} ${match[2]} टाइमर` : `${value} ${match[2]} Timer`;
      const summary =
        lang === 'hi'
          ? `टाइमर शुरू: ${label}`
          : `Timer started: ${label}`;
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [
          {
            type: 'setTimer',
            payload: { durationSeconds: seconds, label },
            summary,
          },
        ],
      };
    }
  }

  // 4. Alarm
  if (/(alarm|अलार्म)/i.test(text)) {
    const timeMatch = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i);
    if (timeMatch) {
      let hour = Number(timeMatch[1]);
      const minute = Number(timeMatch[2] || 0);
      const ampm = (timeMatch[3] || '').toLowerCase();
      if (ampm.startsWith('p') && hour < 12) hour += 12;
      if (ampm.startsWith('a') && hour === 12) hour = 0;
      if (/शाम|रात/.test(text) && hour < 12) hour += 12;
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        const time24h = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        const label = lang === 'hi' ? 'जार्विस अलार्म' : 'Jarvis Alarm';
        const summary =
          lang === 'hi'
            ? `अलार्म सेट किया गया: ${time24h}`
            : `Alarm set for ${time24h}`;
        return {
          handled: true,
          reply: summary,
          language: lang,
          actions: [
            { type: 'setAlarm', payload: { time24h, label }, summary },
          ],
        };
      }
    }
  }

  // 5. Quick Notes / Reminders
  const noteMatch = text.match(
    /^(?:add\s+(?:a\s+)?note(?:\s+to)?|save\s+(?:a\s+)?note(?:\s+to)?|remind\s+me\s+to|note(?:\s+that)?|नोट\s*(?:सेव\s*करो|बनाओ|लिखो)|याद\s*दिलाना)\s+(.+)$/i
  );
  if (noteMatch && noteMatch[1]?.trim()) {
    const content = noteMatch[1].trim();
    const summary =
      lang === 'hi' ? `नोट सेव किया गया: ${content}` : `Note saved: ${content}`;
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [{ type: 'addNote', payload: { content }, summary }],
    };
  }

  // 5b. WhatsApp Voice Messaging & App Launch (Hindi & English)
  const waOutcome = parseWhatsAppCommand(text);
  if (waOutcome.isWhatsAppCommand) {
    if (waOutcome.kind === 'open_app') {
      const appLabel =
        waOutcome.variant === 'whatsapp_business' ? 'WhatsApp Business' : 'WhatsApp';
      const summary =
        lang === 'hi'
          ? `${appLabel} खोला जा रहा है।`
          : `Opening ${appLabel}.`;
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [
          {
            type: 'openUrl',
            payload: {
              url: 'whatsapp://app',
              label: `Open ${appLabel} App`,
              autoOpen: true,
              appKey: waOutcome.variant,
            },
            summary,
          },
        ],
      };
    }

    const rawRec = waOutcome.recipientQuery.trim();
    const matchedContact = rawRec ? findMatchingContact(rawRec, contacts) : null;
    const phoneDigits = rawRec.replace(/[^\d]/g, '');
    const hasRawPhone = phoneDigits.length >= 8;

    const resolvedName = matchedContact?.name || (hasRawPhone ? rawRec : rawRec);
    const resolvedPhone = matchedContact?.phone || (hasRawPhone ? rawRec : '');
    const messageBody = waOutcome.message.trim();

    let nextPrompt = '';
    if (!resolvedName) {
      nextPrompt =
        lang === 'hi'
          ? 'आप WhatsApp पर किसे मैसेज भेजना चाहते हैं? कृपया नाम या फ़ोन नंबर बताएं।'
          : 'Who would you like to send the WhatsApp message to? Please say a contact name or phone number.';
    } else if (!resolvedPhone) {
      nextPrompt =
        lang === 'hi'
          ? `सेव किए गए कॉन्टैक्ट्स में ${resolvedName} का नंबर नहीं मिला। कृपया ${resolvedName} का फ़ोन नंबर बोलें, लिखें, या फोन कॉन्टैक्ट्स से चुनें।`
          : `I couldn't find a saved phone number for ${resolvedName}. Please say or enter ${resolvedName}'s phone number, or pick from contacts.`;
    } else if (!messageBody) {
      nextPrompt =
        lang === 'hi'
          ? `${resolvedName} को WhatsApp पर क्या मैसेज भेजना है?`
          : `What message would you like to send to ${resolvedName} on WhatsApp?`;
    } else {
      nextPrompt =
        lang === 'hi'
          ? `कृपया कन्फर्म करें — प्राप्तकर्ता: ${resolvedName} (${resolvedPhone}), मैसेज: "${messageBody}"। क्या मैं WhatsApp खोलूँ?`
          : `Please confirm — Recipient: ${resolvedName} (${resolvedPhone}), Message: "${messageBody}". Ready to open WhatsApp?`;
    }

    return {
      handled: true,
      reply: nextPrompt,
      language: lang,
      actions: [
        {
          type: 'startWhatsAppFlow',
          payload: {
            recipientName: resolvedName,
            phone: resolvedPhone,
            message: messageBody,
            variant: waOutcome.variant,
            contactMissing: Boolean(resolvedName && !resolvedPhone),
          },
          summary: resolvedName
            ? `WhatsApp draft for ${resolvedName}`
            : 'WhatsApp message flow started',
        },
      ],
    };
  }

  // 6. Phone Dialer, Direct Calling & SMS (number OR contact name, English/Hinglish/Hindi)
  const callParsed = parsePhoneDialerCommand(text, contacts);
  if (callParsed.isCallCommand) {
    if (callParsed.openDialerOnly) {
      const summary =
        lang === 'hi' ? 'फ़ोन डायलर खोला जा रहा है।' : 'Opening Phone Dialer.';
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [
          {
            type: 'openUrl',
            payload: {
              url: 'tel:',
              label: 'Open Phone Dialer',
              autoOpen: true,
              appKey: 'phone',
            },
            summary,
          },
        ],
      };
    }

    const isCall = callParsed.channel === 'call';
    const hasDigits = callParsed.recipient.replace(/[^\d]/g, '').length >= 3;
    const summary =
      lang === 'hi'
        ? isCall
          ? hasDigits
            ? `कृपया कन्फर्म करें — क्या ${callParsed.recipient} पर कॉल लगाने के लिए फोन डायलर खोलूँ?`
            : `${callParsed.recipient} का नंबर नहीं मिला। कृपया कन्फर्म कार्ड में नंबर लिखें या कॉन्टैक्ट चुनें।`
          : `SMS तैयार है: ${callParsed.recipient}`
        : isCall
          ? hasDigits
            ? `Please confirm — open your phone dialer to call ${callParsed.recipient}?`
            : `No saved phone number found for ${callParsed.recipient}. Please enter a number or pick a contact below to call.`
          : `SMS ready for ${callParsed.recipient}.`;
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [
        {
          type: 'composeMessage',
          payload: {
            channel: callParsed.channel,
            recipient: callParsed.recipient,
            body: callParsed.body,
            autoLaunch: false,
          },
          summary: isCall
            ? `Confirm call: ${callParsed.recipient}`
            : `SMS draft: ${callParsed.recipient}`,
        },
      ],
    };
  }

  // 7. Time & Date
  if (
    /^(what(?:'s| is) the time|current time|time now|tell me the time|अभी (?:कितना |क्या )?(?:टाइम|समय|बजा)|टाइम क्या हुआ|समय बताओ)/i.test(
      lower
    )
  ) {
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    return {
      handled: true,
      reply: lang === 'hi' ? `अभी ${now} बजे हैं।` : `The current time is ${now}.`,
      language: lang,
      actions: [],
    };
  }

  if (
    /^(what(?:'s| is) (?:today'?s |the )?date|today date|आज की तारीख|आज क्या तारीख है|आज कौन सा दिन है)/i.test(
      lower
    )
  ) {
    const today = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return {
      handled: true,
      reply: lang === 'hi' ? `आज ${today} है।` : `Today is ${today}.`,
      language: lang,
      actions: [],
    };
  }

  // 8. Battery status
  if (/(battery|बैटरी)/i.test(text) && /(status|level|percent|कितनी|क्या|check|बताओ)/i.test(text)) {
    const summary =
      lang === 'hi' ? 'बैटरी स्थिति जाँची जा रही है' : 'Checking device battery status';
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [{ type: 'checkBattery', payload: {}, summary }],
    };
  }

  // 9. GPS Location, Destination Lookup & Distance / Directions
  const locDist = parseLocationDistanceCommand(text);
  if (locDist.isLocationCommand) {
    const summary =
      lang === 'hi'
        ? locDist.originPlace
          ? `${locDist.originPlace} से ${locDist.destination} की दूरी और लोकेशन निकाली जा रही है...`
          : `${locDist.destination} की लोकेशन और दूरी निकाली जा रही है...`
        : locDist.originPlace
          ? `Finding distance from ${locDist.originPlace} to ${locDist.destination}...`
          : `Finding location and distance for ${locDist.destination}...`;
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [
        {
          type: 'checkLocation',
          payload: {
            destination: locDist.destination,
            originPlace: locDist.originPlace,
            wantsDirections: locDist.wantsDirections,
          },
          summary,
        },
      ],
    };
  }

  if (/(my location|where am i|gps|मेरी लोकेशन|मैं कहाँ हूँ|लोकेशन बताओ|meri loction|meri location)/i.test(text)) {
    const summary =
      lang === 'hi' ? 'GPS लोकेशन प्राप्त की जा रही है' : 'Fetching GPS location';
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [{ type: 'checkLocation', payload: {}, summary }],
    };
  }

  // 10. Vibrate phone
  if (/(vibrate|वाइब्रेट)/i.test(text)) {
    const summary =
      lang === 'hi' ? 'फ़ोन वाइब्रेट किया गया' : 'Device vibration triggered';
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [{ type: 'vibrate', payload: {}, summary }],
    };
  }

  // 10b. Live Weather (Free Open-Meteo API) — skip general science questions
  if (
    !isInformationalQuestion(text) &&
    /(weather|forecast|मौसम|तापमान\s*(?:क्या|बताओ|कितना))/i.test(text)
  ) {
    const summary =
      lang === 'hi' ? 'लाइव मौसम जाँचा जा रहा है' : 'Fetching live weather update';
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [{ type: 'checkWeather', payload: {}, summary }],
    };
  }

  // 10c. YouTube Voice & Chat Commands (English, Hinglish, Hindi Devanagari)
  const ytOutcome = parseYouTubeCommand(text);
  if (ytOutcome.isYouTubeCommand) {
    const isSearch = ytOutcome.mode === 'search' && Boolean(ytOutcome.query);
    const searchQuery = ytOutcome.query;
    const webUrl = isSearch
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`
      : 'https://www.youtube.com/';
    const intentUri = isSearch
      ? `intent://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
      : `intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;

    const summary = isSearch
      ? lang === 'hi'
        ? `YouTube पर "${searchQuery}" खोजा जा रहा है।`
        : `Searching YouTube for "${searchQuery}".`
      : lang === 'hi'
        ? 'YouTube खोला जा रहा है।'
        : 'Opening YouTube.';

    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [
        {
          type: 'openUrl',
          payload: {
            url: webUrl,
            intentUri,
            label: isSearch ? `YouTube Search: ${searchQuery}` : 'Open YouTube',
            autoOpen: true,
            appKey: 'youtube',
            searchQuery: isSearch ? searchQuery : '',
          },
          summary,
        },
      ],
    };
  }

  // 10d. Web Search Launcher (Google)
  const searchMatch = text.match(
    /^(?:search(?:\s+for|\s+on\s+google|\s+the\s+web\s+for)?|google\s+search|google|look\s+up|find\s+online|गूगल\s*पर\s*खोजो|खोजो|सर्च\s*करो)\s+(.+)$/i
  );
  if (searchMatch && searchMatch[1]?.trim()) {
    const query = searchMatch[1].trim();
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    const summary =
      lang === 'hi'
        ? `Google खोज तैयार है: ${query}`
        : `Google search ready for "${query}"`;
    return {
      handled: true,
      reply: summary,
      language: lang,
      actions: [
        {
          type: 'openUrl',
          payload: { url, label: `Search: ${query}` },
          summary,
        },
      ],
    };
  }

  // 11. Quick Android App / Web Launchers (supports "open WhatsApp", "WhatsApp kholo", etc.)
  const APP_TARGETS: Array<{
    key: string;
    label: string;
    url: string;
    pattern: RegExp;
  }> = [
    {
      key: 'youtube',
      label: 'YouTube',
      url: 'https://www.youtube.com/',
      pattern: /\byoutube\b|यूट्यूब|यू\s*ट्यूब/i,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      url: 'whatsapp://app',
      pattern: /\bwhatsapp\b|व्हाट्सएप|वाट्सएप/i,
    },
    {
      key: 'instagram',
      label: 'Instagram',
      url: 'https://www.instagram.com/',
      pattern: /\b(?:instagram|insta)\b|इंस्टाग्राम/i,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      url: 'https://www.facebook.com/',
      pattern: /\b(?:facebook|fb)\b|फ़ेसबुक|फेसबुक/i,
    },
    {
      key: 'telegram',
      label: 'Telegram',
      url: 'https://t.me/',
      pattern: /\btelegram\b|टेलीग्राम/i,
    },
    {
      key: 'spotify',
      label: 'Spotify',
      url: 'https://open.spotify.com/',
      pattern: /\bspotify\b|स्पॉटिफाई/i,
    },
    {
      key: 'google maps',
      label: 'Google Maps',
      url: 'https://maps.google.com/',
      pattern: /\b(?:google\s+maps|maps)\b|गूगल\s*मैप्स|मैप्स/i,
    },
    {
      key: 'gmail',
      label: 'Gmail',
      url: 'https://mail.google.com/',
      pattern: /\b(?:gmail|email)\b|जीमेल|ईमेल/i,
    },
    {
      key: 'calendar',
      label: 'Calendar',
      url: 'https://calendar.google.com/',
      pattern: /\bcalendar\b|कैलेंडर/i,
    },
    {
      key: 'twitter',
      label: 'X (Twitter)',
      url: 'https://x.com/',
      pattern: /\btwitter\b/i,
    },
    {
      key: 'google',
      label: 'Google',
      url: 'https://www.google.com/',
      pattern: /\b(?:google|chrome)\b|गूगल|क्रोम/i,
    },
    {
      key: 'phone',
      label: 'Phone Dialer',
      url: 'tel:',
      pattern: /\b(?:phone|dialer)\b|फ़ोन\s*डायलर/i,
    },
    {
      key: 'messages',
      label: 'Messages',
      url: 'sms:',
      pattern: /\b(?:messages|sms\s*app)\b/i,
    },
    {
      key: 'settings',
      label: 'Phone Settings',
      url: 'intent:#Intent;action=android.settings.SETTINGS;end',
      pattern: /\bsettings\b|सेटिंग्स|सेटिंग/i,
    },
    {
      key: 'contacts',
      label: 'Contacts',
      url: 'intent://contacts/people/#Intent;scheme=content;end',
      pattern: /\bcontacts?\b|कॉन्टैक्ट्स|कॉन्टैक्ट/i,
    },
    {
      key: 'clock',
      label: 'Clock / Alarms',
      url: 'intent:#Intent;action=android.intent.action.SHOW_ALARMS;end',
      pattern: /\b(?:clock|alarm\s*app)\b|घड़ी|क्लॉक/i,
    },
    {
      key: 'photos',
      label: 'Photos / Gallery',
      url: 'https://photos.google.com/',
      pattern: /\b(?:photos|gallery)\b|गैलरी|फोटो/i,
    },
    {
      key: 'playstore',
      label: 'Play Store',
      url: 'https://play.google.com/store',
      pattern: /\bplay\s*store\b|प्ले\s*स्टोर/i,
    },
    {
      key: 'phonepe',
      label: 'PhonePe',
      url: 'intent://#Intent;package=com.phonepe.app;end',
      pattern: /\bphone\s*pe\b|फ़ोनपे|फोनपे/i,
    },
    {
      key: 'gpay',
      label: 'Google Pay',
      url: 'intent://#Intent;package=com.google.android.apps.nbu.paisa.user;end',
      pattern: /\b(?:gpay|google\s*pay)\b|गूगल\s*पे/i,
    },
    {
      key: 'paytm',
      label: 'Paytm',
      url: 'intent://#Intent;package=net.one97.paytm;end',
      pattern: /\bpaytm\b|पेटीएम/i,
    },
    {
      key: 'calculator',
      label: 'Calculator',
      url: 'intent://#Intent;package=com.google.android.calculator;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end',
      pattern: /\bcalculator\b|कैलकुलेटर/i,
    },
    {
      key: 'zepto',
      label: 'Zepto',
      url: 'intent://#Intent;package=com.zeptoconsumerapp;end',
      pattern: /\bzepto\b|ज़ेप्टो|जेप्टो|ज़ेपटो|जेपटो/i,
    },
    {
      key: 'zeppoto',
      label: 'Zeppoto',
      url: 'intent://#Intent;package=me.zepeto.main;end',
      pattern: /\b(?:zeppoto|zepeto)\b|ज़ेप्पोटो|ज़ेपेटो|जेप्पोटो|जेपेटो/i,
    },
  ];

  const hasOpenIntent =
    !isInformationalQuestion(text) &&
    /(?:^|\s)(?:open|launch|kholo|khol|chalu\s*karo|chalao)(?:\s|$)|खोलो|खोल|चलाओ|चालू\s*करो/i.test(
      text
    );
  if (hasOpenIntent) {
    const matchedApp = APP_TARGETS.find((app) => app.pattern.test(text));
    if (matchedApp) {
      const summary =
        lang === 'hi'
          ? `${matchedApp.label} खोला जा रहा है।`
          : `Opening ${matchedApp.label}.`;
      return {
        handled: true,
        reply: summary,
        language: lang,
        actions: [
          {
            type: 'openUrl',
            payload: {
              url: matchedApp.url,
              label: `Open ${matchedApp.label}`,
              autoOpen: true,
              appKey: matchedApp.key,
            },
            summary,
          },
        ],
      };
    }
  }

  // 12. Instant Math / Calculator (only explicit math prompts or pure expressions)
  const mathExpr = text
    .replace(/^(?:calculate|calc|what is|solve|compute|हिसाब करो|बताओ)\s+/i, '')
    .replace(/\s+(?:plus|जोड़)\s+/gi, ' + ')
    .replace(/\s+(?:minus|घटा)\s+/gi, ' - ')
    .replace(/\s+(?:times|multiplied by|into|गुना|x)\s+/gi, ' * ')
    .replace(/\s+(?:divided by|by|भाग)\s+/gi, ' / ');
  const mathResult = evaluateSimpleMath(text, mathExpr);
  if (mathResult !== null) {
    const reply =
      lang === 'hi' ? `उत्तर ${mathResult} है।` : `The result is ${mathResult}.`;
    return {
      handled: true,
      reply,
      language: lang,
      actions: [
        {
          type: 'calculate',
          payload: { expression: mathExpr, result: mathResult },
          summary: `${mathExpr} = ${mathResult}`,
        },
      ],
    };
  }

  return { handled: false };
}
