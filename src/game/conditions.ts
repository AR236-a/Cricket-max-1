import {
  DeliveryType,
  MatchFormat,
  PitchCondition,
  TestBallMode,
  WeatherCondition,
} from './types';

export const TEST_BALL_MODES: TestBallMode[] = ['day', 'night', 'pink_ball'];

export const TEST_BALL_META: Record<
  TestBallMode,
  {
    label: string;
    shortLabel: string;
    ballName: string;
    ballHex: string;
    seamHex: string;
    badgeColor: string;
    description: string;
  }
> = {
  day: {
    label: 'DAY TEST',
    shortLabel: 'Red Ball',
    ballName: 'Red Ball',
    ballHex: '#dc2626',
    seamHex: '#fef2f2',
    badgeColor: 'text-rose-300 border-rose-400/60',
    description: 'Traditional sunlit Day Test with classic Red leather ball — balanced pace & turn.',
  },
  night: {
    label: 'NIGHT TEST',
    shortLabel: 'Night · Pink Ball',
    ballName: 'Pink Ball',
    ballHex: '#ec4899',
    seamHex: '#fdf2f8',
    badgeColor: 'text-pink-300 border-pink-400/65',
    description: 'Full floodlit Night Test with high-vis Pink ball — dew skid & brisk swing under lights.',
  },
  pink_ball: {
    label: 'PINK BALL D/N',
    shortLabel: 'D/N · Pink Ball',
    ballName: 'Pink Ball',
    ballHex: '#f43f8e',
    seamHex: '#ffffff',
    badgeColor: 'text-pink-200 border-pink-400/75',
    description: 'Day-Night Pink-Ball Test — twilight transition & lacquer shine give peak seam & swing.',
  },
};

export interface TestBallModifiers {
  wicketMod: number;
  boundaryMod: number;
  dotMod: number;
  swingVisualScale: number;
  isTwilightOrLights: boolean;
}

/**
 * Calculates live gameplay physics modifiers for Day (Red Ball), Night (Pink Ball under lights),
 * and Day-Night Pink-Ball Tests (with dusk/twilight progression across the day's overs).
 */
export function computeTestBallModifiers(params: {
  format: MatchFormat;
  testBallMode?: TestBallMode;
  deliveryType: DeliveryType;
  ballsToday?: number;
  oversPerDay?: number;
}): TestBallModifiers {
  const { format, testBallMode = 'day', deliveryType, ballsToday = 0, oversPerDay = 90 } = params;
  if (format !== 'test' || testBallMode === 'day') {
    return {
      wicketMod: 0,
      boundaryMod: 0,
      dotMod: 0,
      swingVisualScale: 1.0,
      isTwilightOrLights: false,
    };
  }

  const isSwingOrSeam =
    deliveryType === 'swing' || deliveryType === 'seam' || deliveryType === 'fast' || deliveryType === 'yorker';
  const isSpin =
    deliveryType === 'spin' ||
    deliveryType === 'off_spin' ||
    deliveryType === 'leg_spin' ||
    deliveryType === 'googly' ||
    deliveryType === 'doosra' ||
    deliveryType === 'arm_ball' ||
    deliveryType === 'carrom';

  if (testBallMode === 'night') {
    return {
      wicketMod: isSwingOrSeam ? 0.026 : isSpin ? -0.01 : 0.006,
      boundaryMod: 0.008,
      dotMod: isSwingOrSeam ? 0.018 : 0,
      swingVisualScale: 1.28,
      isTwilightOrLights: true,
    };
  }

  // Day-Night Pink Ball Test: intensifies from afternoon into twilight/floodlit final session
  const totalDayBalls = Math.max(60, oversPerDay * 6);
  const progress = Math.min(1, Math.max(0, ballsToday / totalDayBalls));
  const twilightPhase = progress >= 0.38;

  if (twilightPhase) {
    return {
      wicketMod: isSwingOrSeam ? 0.036 : isSpin ? -0.008 : 0.01,
      boundaryMod: -0.012,
      dotMod: isSwingOrSeam ? 0.025 : 0.01,
      swingVisualScale: 1.42,
      isTwilightOrLights: true,
    };
  }

  return {
    wicketMod: isSwingOrSeam ? 0.016 : 0.004,
    boundaryMod: 0.004,
    dotMod: 0.008,
    swingVisualScale: 1.18,
    isTwilightOrLights: false,
  };
}

export type SkyLightingTheme = 'day' | 'twilight' | 'night';

export interface TestSessionVisuals {
  skyTheme: SkyLightingTheme;
  floodlightsOn: boolean;
  showStars: boolean;
  ballFillHex: string;
  ballSeamHex: string;
  ballGlowHex: string | null;
  ballLabel: string;
  sessionLabel: string;
}

export function getTestSessionVisuals(params: {
  format: MatchFormat;
  testBallMode?: TestBallMode;
  ballsToday?: number;
  oversPerDay?: number;
}): TestSessionVisuals {
  const { format, testBallMode = 'day', ballsToday = 0, oversPerDay = 90 } = params;

  if (format !== 'test') {
    return {
      skyTheme: 'night',
      floodlightsOn: true,
      showStars: true,
      ballFillHex: '#f8fafc',
      ballSeamHex: '#dc2626',
      ballGlowHex: null,
      ballLabel: 'White Ball',
      sessionLabel: 'Floodlit',
    };
  }

  if (testBallMode === 'day') {
    return {
      skyTheme: 'day',
      floodlightsOn: false,
      showStars: false,
      ballFillHex: '#dc2626',
      ballSeamHex: '#fef2f2',
      ballGlowHex: null,
      ballLabel: 'Red Ball',
      sessionLabel: 'Day Test',
    };
  }

  if (testBallMode === 'night') {
    return {
      skyTheme: 'night',
      floodlightsOn: true,
      showStars: true,
      ballFillHex: '#ec4899',
      ballSeamHex: '#fdf2f8',
      ballGlowHex: 'rgba(236, 72, 153, 0.45)',
      ballLabel: 'Pink Ball',
      sessionLabel: 'Night Test',
    };
  }

  // pink_ball Day-Night Test transitions afternoon -> twilight -> night lights
  const totalDayBalls = Math.max(60, oversPerDay * 6);
  const progress = Math.min(1, Math.max(0, ballsToday / totalDayBalls));
  const skyTheme: SkyLightingTheme =
    progress < 0.35 ? 'day' : progress < 0.68 ? 'twilight' : 'night';

  return {
    skyTheme,
    floodlightsOn: skyTheme !== 'day',
    showStars: skyTheme === 'night',
    ballFillHex: '#f43f8e',
    ballSeamHex: '#ffffff',
    ballGlowHex: skyTheme !== 'day' ? 'rgba(244, 63, 142, 0.5)' : 'rgba(244, 63, 142, 0.25)',
    ballLabel: 'Pink Ball',
    sessionLabel:
      skyTheme === 'day'
        ? 'D/N Session 1'
        : skyTheme === 'twilight'
        ? 'Twilight · Pink Ball'
        : 'Lights · Pink Ball',
  };
}

export interface ConditionsForecast {
  pitchCondition: PitchCondition;
  pitchLabel: string;
  pitchBehaviorTag: string;
  pitchSummary: string;
  weatherCondition: WeatherCondition;
  weatherLabel: string;
  weatherImpactTag: string;
  weatherSummary: string;
  visibilityPct: number;
  ballBehaviorHeadline: string;
  battingTip: string;
  bowlingTip: string;
  sessionVisuals: TestSessionVisuals;
}

const PITCH_DISPLAY: Record<
  PitchCondition,
  { label: string; behaviorTag: string; summary: string; batTip: string; bowlTip: string }
> = {
  hard: {
    label: 'Hard',
    behaviorTag: 'True Bounce',
    summary: 'Firm, true surface with consistent carry and minimal lateral deviation.',
    batTip: 'Trust the true bounce — Drive & Loft cleanly through the line.',
    bowlTip: 'Hit top-of-off hard or surprise with sharp bouncers & yorkers.',
  },
  green: {
    label: 'Green',
    behaviorTag: 'Seam & Swing',
    summary: 'Fresh grass cover produces lively seam nibbles and early swing movement.',
    batTip: 'Watch the seam early — Defend tight balls before attacking.',
    bowlTip: 'Pitch full or good length with Swing & Seam to exploit movement.',
  },
  dry: {
    label: 'Dusty',
    behaviorTag: 'Spin & Turn',
    summary: 'Dry, abrasive surface grips sharply for big spin, googlies & variable bounce.',
    batTip: 'Use Sweep & Flick early against sharp turn; avoid careless lofts.',
    bowlTip: 'Unleash Off-Spin, Leg-Spin, Googly & Carrom on a good length.',
  },
};

const WEATHER_DISPLAY: Record<
  WeatherCondition,
  { label: string; impactTag: string; visibilityPct: number; summary: string }
> = {
  clear: {
    label: 'Sunny',
    impactTag: 'Natural Pace',
    visibilityPct: 100,
    summary: 'Clear sunlit sky with 100% visibility; pitch behaves naturally.',
  },
  overcast: {
    label: 'Cloudy',
    impactTag: 'Swing ↑ +38%',
    visibilityPct: 82,
    summary: 'Heavy cloud cover lowers visibility (82%) and amplifies late swing & seam.',
  },
  windy: {
    label: 'Windy',
    impactTag: 'Drift & Seam',
    visibilityPct: 90,
    summary: 'Crosswinds bend deliveries in flight and carry risk on lofted strokes.',
  },
  humid: {
    label: 'Humid',
    impactTag: 'Skids · Spin ↓',
    visibilityPct: 80,
    summary: 'Moisture & dew help the ball skid onto the bat while reducing spin grip.',
  },
  drizzle: {
    label: 'Drizzle',
    impactTag: 'Damp Seam ↑',
    visibilityPct: 68,
    summary: 'Light mist (68% vis) slows the outfield and gives seamers extra bite.',
  },
};

export function getConditionsForecast(params: {
  pitchCondition?: PitchCondition;
  weatherCondition?: WeatherCondition;
  format: MatchFormat;
  testBallMode?: TestBallMode;
  ballsToday?: number;
  oversPerDay?: number;
}): ConditionsForecast {
  const pitchCondition = params.pitchCondition ?? 'hard';
  const weatherCondition = params.weatherCondition ?? 'clear';
  const pitchInfo = PITCH_DISPLAY[pitchCondition];
  const weatherInfo = WEATHER_DISPLAY[weatherCondition];
  const sessionVisuals = getTestSessionVisuals({
    format: params.format,
    testBallMode: params.testBallMode,
    ballsToday: params.ballsToday,
    oversPerDay: params.oversPerDay,
  });

  const isPinkBallBoost =
    params.format === 'test' &&
    (params.testBallMode === 'night' || params.testBallMode === 'pink_ball');

  const headlineParts = [pitchInfo.behaviorTag, weatherInfo.impactTag];
  if (isPinkBallBoost) {
    headlineParts.push('Pink Ball Swing ↑');
  }

  return {
    pitchCondition,
    pitchLabel: pitchInfo.label,
    pitchBehaviorTag: pitchInfo.behaviorTag,
    pitchSummary: pitchInfo.summary,
    weatherCondition,
    weatherLabel: weatherInfo.label,
    weatherImpactTag: weatherInfo.impactTag,
    weatherSummary: weatherInfo.summary,
    visibilityPct: weatherInfo.visibilityPct,
    ballBehaviorHeadline: headlineParts.join(' · '),
    battingTip:
      weatherCondition === 'overcast' || weatherCondition === 'drizzle'
        ? 'Cloudy/damp air moves the new ball — watch late swing before driving big.'
        : isPinkBallBoost && sessionVisuals.floodlightsOn
        ? 'Pink ball darts sharply under lights — play late under your eyes.'
        : pitchInfo.batTip,
    bowlingTip:
      weatherCondition === 'overcast'
        ? 'Cloud cover supercharges Swing & Seam — attack the stumps full!'
        : weatherCondition === 'humid' && pitchCondition === 'dry'
        ? 'Humidity softens Dusty spin slightly — mix arm balls & pace-off variations.'
        : isPinkBallBoost
        ? 'Extra pink-ball lacquer boosts Swing & Seam — target top of off!'
        : pitchInfo.bowlTip,
    sessionVisuals,
  };
}
