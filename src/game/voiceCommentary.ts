import { CommentaryLanguage, ScreenId } from './types';

export const VOICE_COMMENTARY_STORAGE_KEY = 'cricket_max_voice_commentary_v1';
export const COMMENTARY_LANGUAGE_STORAGE_KEY = 'cricket_max_commentary_lang_v1';

export type CommentaryCuePriority = 'high' | 'normal';
export type CommentaryExcitement =
  | 'wicket'
  | 'six'
  | 'four'
  | 'milestone'
  | 'drs'
  | 'result'
  | 'normal';

export interface CommentaryVoiceCue {
  speechText: string;
  fallbackSpeechText?: string;
  language: CommentaryLanguage;
  pitch: number;
  rate: number;
  volume: number;
  priority: CommentaryCuePriority;
  excitement: CommentaryExcitement;
}

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
}

export function formatSpokenCommentary(
  rawText: string,
  language: CommentaryLanguage = 'en'
): string {
  if (!rawText) return '';
  if (language === 'hi') {
    return rawText
      .replace(/(\d+)\s*°\s*(?:स्पिन|spin)/gi, '$1 डिग्री स्पिन')
      .replace(/(\d+)\s*°/g, '$1 डिग्री')
      .replace(/(\d+)\s*(?:किमी\/घंटा|kph)/gi, '$1 किलोमीटर प्रति घंटा')
      .replace(/\bLBW\b/g, 'एल बी डब्ल्यू')
      .replace(/\bDRS\b/g, 'डी आर एस')
      .replace(/\bDLS\b/g, 'डी एल एस')
      .replace(/\bWTC\b/g, 'डब्ल्यू टी सी')
      .replace(/\s*[·•—–]\s*/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return rawText
    .replace(/(\d+)\s*°\s*spin/gi, '$1 degrees of spin')
    .replace(/(\d+)\s*°/g, '$1 degrees')
    .replace(/(\d+)\s*kph/gi, '$1 k p h')
    .replace(/\bLBW\b/g, 'L B W')
    .replace(/\bDRS\b/g, 'D R S')
    .replace(/\bDLS\b/g, 'D L S')
    .replace(/\bWTC\b/g, 'W T C')
    .replace(/\bPvP\b/g, 'player versus player')
    .replace(/\b(\d+)st\s+Inn\b/gi, '$1st innings')
    .replace(/\b(\d+)nd\s+Inn\b/gi, '$1nd innings')
    .replace(/\b(\d+)rd\s+Inn\b/gi, '$1rd innings')
    .replace(/\b(\d+)th\s+Inn\b/gi, '$1th innings')
    .replace(/\bov\/day\b/gi, 'overs per day')
    .replace(/\bov\b/gi, 'overs')
    .replace(/\s*[·•—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildCommentaryCue(params: {
  text: string;
  textHi?: string;
  textHinglish?: string;
  language?: CommentaryLanguage;
  isWicket?: boolean;
  isBoundary?: boolean;
  outcomeSymbol?: string;
  eventKind?: 'delivery' | 'milestone' | 'drs' | 'result' | 'innings' | 'rain' | 'normal';
}): CommentaryVoiceCue {
  const language: CommentaryLanguage = params.language ?? 'en';
  const rawDisplayText =
    language === 'hi' && params.textHi && params.textHi.trim().length > 0
      ? params.textHi
      : params.text;
  const speechText = formatSpokenCommentary(rawDisplayText, language);
  const fallbackSpeechText =
    language === 'hi' && params.textHinglish && params.textHinglish.trim().length > 0
      ? formatSpokenCommentary(params.textHinglish, 'en')
      : undefined;

  const upper = params.text.toUpperCase();
  const sym = (params.outcomeSymbol ?? '').toUpperCase();

  if (
    params.isWicket ||
    sym === 'W' ||
    upper.includes('CLEAN BOWLED') ||
    upper.includes('OUT! CAUGHT') ||
    upper.includes('PLUMB LBW') ||
    upper.includes('STUMPED IN A FLASH')
  ) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.14,
      rate: 1.08,
      volume: 1.0,
      priority: 'high',
      excitement: 'wicket',
    };
  }

  if (sym === '6' || upper.includes('FOR SIX') || upper.includes('SIX!')) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.16,
      rate: 1.09,
      volume: 1.0,
      priority: 'high',
      excitement: 'six',
    };
  }

  if (params.eventKind === 'milestone' || upper.includes('CENTURY') || upper.includes('5-WICKET HAUL')) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.12,
      rate: 1.04,
      volume: 1.0,
      priority: 'high',
      excitement: 'milestone',
    };
  }

  if (params.eventKind === 'result' || upper.includes('WON BY') || upper.includes('MATCH TIED')) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.1,
      rate: 1.03,
      volume: 1.0,
      priority: 'high',
      excitement: 'result',
    };
  }

  if (params.isBoundary || sym === '4' || upper.includes('FOR FOUR') || upper.includes('FOUR!')) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.1,
      rate: 1.06,
      volume: 0.96,
      priority: 'high',
      excitement: 'four',
    };
  }

  if (
    params.eventKind === 'drs' ||
    sym === 'DRS' ||
    upper.includes('THIRD UMPIRE') ||
    upper.includes('OVERTURNED') ||
    upper.includes('REVIEWS')
  ) {
    return {
      speechText,
      fallbackSpeechText,
      language,
      pitch: 1.05,
      rate: 1.03,
      volume: 0.96,
      priority: 'high',
      excitement: 'drs',
    };
  }

  return {
    speechText,
    fallbackSpeechText,
    language,
    pitch: 1.0,
    rate: 1.03,
    volume: 0.92,
    priority: 'normal',
    excitement: 'normal',
  };
}

export function selectPreferredEnglishVoice<T extends SpeechVoiceLike>(
  voices: readonly T[]
): T | null {
  if (!voices || voices.length === 0) return null;

  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (english.length === 0) return voices[0];

  const scoreVoice = (v: T): number => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;

    if (lang.includes('en-gb') || lang.includes('en_gb')) score += 28;
    else if (lang.includes('en-au') || lang.includes('en_au')) score += 24;
    else if (lang.includes('en-in') || lang.includes('en_in')) score += 22;
    else if (lang.includes('en-us') || lang.includes('en_us')) score += 16;

    if (name.includes('natural') || name.includes('neural')) score += 30;
    if (name.includes('google')) score += 20;
    if (
      name.includes('daniel') ||
      name.includes('arthur') ||
      name.includes('oliver') ||
      name.includes('rishi') ||
      name.includes('karen') ||
      name.includes('samantha') ||
      name.includes('serena')
    ) {
      score += 18;
    }
    if (v.default) score += 4;
    if (v.localService) score += 2;

    return score;
  };

  return [...english].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
}

export function selectPreferredHindiVoice<T extends SpeechVoiceLike>(
  voices: readonly T[]
): T | null {
  if (!voices || voices.length === 0) return null;

  const hindi = voices.filter((v) => v.lang.toLowerCase().startsWith('hi'));
  if (hindi.length === 0) return null;

  const scoreHindi = (v: T): number => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;

    if (lang.includes('hi-in') || lang.includes('hi_in')) score += 30;
    if (name.includes('natural') || name.includes('neural')) score += 30;
    if (name.includes('google')) score += 22;
    if (
      name.includes('madhur') ||
      name.includes('swara') ||
      name.includes('lekha') ||
      name.includes('neel') ||
      name.includes('kalpana') ||
      name.includes('hemant')
    ) {
      score += 18;
    }
    if (v.default) score += 4;
    if (v.localService) score += 2;
    return score;
  };

  return [...hindi].sort((a, b) => scoreHindi(b) - scoreHindi(a))[0];
}

export function selectPreferredVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
  language: CommentaryLanguage
): T | null {
  if (language === 'hi') {
    const hindi = selectPreferredHindiVoice(voices);
    if (hindi) return hindi;
    // Prefer Indian English voice when speaking Hinglish fallback if no Hindi voice exists
    const enIn = voices.find((v) => v.lang.toLowerCase().includes('en-in') || v.lang.toLowerCase().includes('en_in'));
    if (enIn) return enIn;
    return selectPreferredEnglishVoice(voices);
  }
  return selectPreferredEnglishVoice(voices);
}

export function resolveSpeechPayload<T extends SpeechVoiceLike>(
  cue: CommentaryVoiceCue,
  voices: readonly T[]
): { text: string; lang: string; voice: T | null } {
  if (cue.language === 'hi') {
    const hindiVoice = selectPreferredHindiVoice(voices);
    if (hindiVoice) {
      return {
        text: cue.speechText,
        lang: hindiVoice.lang,
        voice: hindiVoice,
      };
    }
    // If browser has voices loaded and none support Hindi, use Romanized Hinglish + Indian/English voice
    if (voices.length > 0 && cue.fallbackSpeechText) {
      const fallbackVoice = selectPreferredVoice(voices, 'hi');
      return {
        text: cue.fallbackSpeechText,
        lang: fallbackVoice?.lang ?? 'en-IN',
        voice: fallbackVoice,
      };
    }
    return {
      text: cue.speechText,
      lang: 'hi-IN',
      voice: null,
    };
  }

  const enVoice = selectPreferredEnglishVoice(voices);
  return {
    text: cue.speechText,
    lang: enVoice?.lang ?? 'en-GB',
    voice: enVoice,
  };
}

export function shouldSpeakCommentaryEntry(params: {
  enabled: boolean;
  muted: boolean;
  isPaused: boolean;
  screen: ScreenId;
  entryId: number;
  lastSpokenEntryId: number | null;
}): boolean {
  if (!params.enabled || params.muted || params.isPaused) return false;
  if (
    params.screen !== 'playing' &&
    params.screen !== 'inningsBreak' &&
    params.screen !== 'result'
  ) {
    return false;
  }
  if (!Number.isFinite(params.entryId) || params.entryId <= 0) return false;
  return params.entryId !== params.lastSpokenEntryId;
}

export function loadVoiceCommentaryEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem(VOICE_COMMENTARY_STORAGE_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveVoiceCommentaryEnabled(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VOICE_COMMENTARY_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function loadCommentaryLanguage(): CommentaryLanguage {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'en';
    const raw = window.localStorage.getItem(COMMENTARY_LANGUAGE_STORAGE_KEY);
    return raw === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveCommentaryLanguage(language: CommentaryLanguage): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(COMMENTARY_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors
  }
}
