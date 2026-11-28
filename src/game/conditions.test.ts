import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTestBallModifiers,
  createInitialMatchState,
  getConditionsForecast,
  getTestSessionVisuals,
} from './cricketEngine';

test('computeTestBallModifiers differentiates Day Test, Night Test, and Pink Ball D/N twilight progression', () => {
  const dayMods = computeTestBallModifiers({
    format: 'test',
    testBallMode: 'day',
    deliveryType: 'swing',
    ballsToday: 300,
    oversPerDay: 90,
  });
  assert.equal(dayMods.wicketMod, 0);
  assert.equal(dayMods.swingVisualScale, 1);
  assert.equal(dayMods.isTwilightOrLights, false);

  const nightMods = computeTestBallModifiers({
    format: 'test',
    testBallMode: 'night',
    deliveryType: 'swing',
    ballsToday: 0,
    oversPerDay: 90,
  });
  assert.ok(nightMods.wicketMod > 0.02);
  assert.ok(nightMods.swingVisualScale > 1.2);
  assert.equal(nightMods.isTwilightOrLights, true);

  const dnEarly = computeTestBallModifiers({
    format: 'test',
    testBallMode: 'pink_ball',
    deliveryType: 'seam',
    ballsToday: 20,
    oversPerDay: 90,
  });
  const dnTwilight = computeTestBallModifiers({
    format: 'test',
    testBallMode: 'pink_ball',
    deliveryType: 'seam',
    ballsToday: 260,
    oversPerDay: 90,
  });
  assert.equal(dnEarly.isTwilightOrLights, false);
  assert.equal(dnTwilight.isTwilightOrLights, true);
  assert.ok(dnTwilight.wicketMod > dnEarly.wicketMod);
  assert.ok(dnTwilight.swingVisualScale > dnEarly.swingVisualScale);
});

test('getTestSessionVisuals returns Day Red Ball, Night Pink Ball, and Pink Ball D/N progression', () => {
  const day = getTestSessionVisuals({ format: 'test', testBallMode: 'day', ballsToday: 0, oversPerDay: 90 });
  assert.equal(day.skyTheme, 'day');
  assert.equal(day.floodlightsOn, false);
  assert.equal(day.showStars, false);
  assert.equal(day.ballLabel, 'Red Ball');
  assert.equal(day.ballFillHex, '#dc2626');

  const night = getTestSessionVisuals({ format: 'test', testBallMode: 'night', ballsToday: 0, oversPerDay: 90 });
  assert.equal(night.skyTheme, 'night');
  assert.equal(night.floodlightsOn, true);
  assert.equal(night.showStars, true);
  assert.equal(night.ballLabel, 'Pink Ball');
  assert.ok(night.ballGlowHex);

  const dnAfternoon = getTestSessionVisuals({
    format: 'test',
    testBallMode: 'pink_ball',
    ballsToday: 10,
    oversPerDay: 90,
  });
  const dnDusk = getTestSessionVisuals({
    format: 'test',
    testBallMode: 'pink_ball',
    ballsToday: 240,
    oversPerDay: 90,
  });
  const dnNight = getTestSessionVisuals({
    format: 'test',
    testBallMode: 'pink_ball',
    ballsToday: 420,
    oversPerDay: 90,
  });
  assert.equal(dnAfternoon.skyTheme, 'day');
  assert.equal(dnDusk.skyTheme, 'twilight');
  assert.equal(dnDusk.floodlightsOn, true);
  assert.equal(dnNight.skyTheme, 'night');
  assert.equal(dnNight.showStars, true);
});

test('getConditionsForecast maps pitch conditions (Hard, Green, Dusty) and weather icons/tips', () => {
  const dustyOvercast = getConditionsForecast({
    pitchCondition: 'dry',
    weatherCondition: 'overcast',
    format: 'test',
    testBallMode: 'pink_ball',
    ballsToday: 250,
    oversPerDay: 90,
  });
  assert.equal(dustyOvercast.pitchLabel, 'Dusty');
  assert.equal(dustyOvercast.pitchBehaviorTag, 'Spin & Turn');
  assert.equal(dustyOvercast.weatherLabel, 'Cloudy');
  assert.equal(dustyOvercast.weatherImpactTag, 'Swing ↑ +38%');
  assert.equal(dustyOvercast.visibilityPct, 82);
  assert.match(dustyOvercast.ballBehaviorHeadline, /Pink Ball Swing/);

  const greenClear = getConditionsForecast({
    pitchCondition: 'green',
    weatherCondition: 'clear',
    format: 'limited',
  });
  assert.equal(greenClear.pitchLabel, 'Green');
  assert.equal(greenClear.pitchBehaviorTag, 'Seam & Swing');
  assert.equal(greenClear.weatherLabel, 'Sunny');
  assert.equal(greenClear.visibilityPct, 100);

  const hardWindy = getConditionsForecast({
    pitchCondition: 'hard',
    weatherCondition: 'windy',
    format: 'test',
    testBallMode: 'day',
  });
  assert.equal(hardWindy.pitchLabel, 'Hard');
  assert.equal(hardWindy.pitchBehaviorTag, 'True Bounce');
  assert.equal(hardWindy.weatherLabel, 'Windy');
  assert.equal(hardWindy.sessionVisuals.ballLabel, 'Red Ball');
});

test('createInitialMatchState stores testBallMode for Test matches and omits it for limited overs', () => {
  const testMatch = createInitialMatchState({
    mode: 'ai',
    format: 'test',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'eng',
    totalOvers: 90,
    oversPerDay: 90,
    homeBatsFirst: true,
    testBallMode: 'pink_ball',
  });
  assert.equal(testMatch.testBallMode, 'pink_ball');

  const limitedMatch = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
    testBallMode: 'pink_ball',
  });
  assert.equal(limitedMatch.testBallMode, undefined);
});
