import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeliveryToMatch,
  createInitialMatchState,
  simulateFullMatch,
} from './cricketEngine';
import { parseMatchSession, serializeMatchSession } from './matchStorage';
import { DeliveryResolution } from './types';
import {
  filterWagonWheelShots,
  getBatterWagonWheelOptions,
  getWagonWheelSectorArcs,
  projectWagonWheelPoint,
  resolveWagonWheelZone,
  summarizeWagonWheelShots,
} from './wagonWheel';

function makeDeterministicRng(seed = 42): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('resolveWagonWheelZone classifies all 8 cricket sectors on Off and Leg sides', () => {
  assert.equal(resolveWagonWheelZone(-0.35).zoneId, 'long_off');
  assert.equal(resolveWagonWheelZone(-1.15).zoneId, 'cover');
  assert.equal(resolveWagonWheelZone(-1.9).zoneId, 'point');
  assert.equal(resolveWagonWheelZone(-2.7).zoneId, 'third_man');

  assert.equal(resolveWagonWheelZone(0.35).zoneId, 'long_on');
  assert.equal(resolveWagonWheelZone(1.15).zoneId, 'mid_wicket');
  assert.equal(resolveWagonWheelZone(1.9).zoneId, 'square_leg');
  assert.equal(resolveWagonWheelZone(2.7).zoneId, 'fine_leg');

  assert.equal(resolveWagonWheelZone(-1.15).side, 'off');
  assert.equal(resolveWagonWheelZone(1.15).side, 'leg');
});

test('projectWagonWheelPoint mirrors Off/Leg horizontally for RHB vs LHB and places 6s past boundary', () => {
  const straight = projectWagonWheelPoint({
    hitAngleRad: 0,
    hitDistanceFactor: 0.96,
    runs: 4,
    isBoundaryFour: true,
    isBoundarySix: false,
    battingHand: 'right',
    boundaryRadiusPx: 100,
  });
  assert.equal(Math.round(straight.x), 0);
  assert.ok(straight.y < -90 && straight.y > -100);

  const rhbCover = projectWagonWheelPoint({
    hitAngleRad: -1.1,
    hitDistanceFactor: 0.96,
    runs: 4,
    isBoundaryFour: true,
    isBoundarySix: false,
    battingHand: 'right',
    boundaryRadiusPx: 100,
  });
  const lhbCover = projectWagonWheelPoint({
    hitAngleRad: -1.1,
    hitDistanceFactor: 0.96,
    runs: 4,
    isBoundaryFour: true,
    isBoundarySix: false,
    battingHand: 'left',
    boundaryRadiusPx: 100,
  });
  assert.ok(rhbCover.x < 0, 'RHB off-side shots appear on left');
  assert.ok(lhbCover.x > 0, 'LHB off-side shots appear on right');
  assert.equal(rhbCover.y, lhbCover.y);

  const sixPoint = projectWagonWheelPoint({
    hitAngleRad: 1.0,
    hitDistanceFactor: 1.12,
    runs: 6,
    isBoundaryFour: false,
    isBoundarySix: true,
    battingHand: 'right',
    boundaryRadiusPx: 100,
  });
  assert.ok(sixPoint.pixelRadius > 100, 'Sixes clear the boundary rope radius');

  const rhbSectors = getWagonWheelSectorArcs('right');
  const lhbSectors = getWagonWheelSectorArcs('left');
  assert.equal(rhbSectors.length, 8);
  assert.equal(lhbSectors.length, 8);
  const rhbCoverArc = rhbSectors.find((s) => s.id === 'cover')!;
  const lhbCoverArc = lhbSectors.find((s) => s.id === 'cover')!;
  assert.ok(rhbCoverArc.midAngle < 0);
  assert.ok(lhbCoverArc.midAngle > 0);
});

test('applyDeliveryToMatch records scoring shots in wagonWheelShots and skips dot/wicket balls', () => {
  let state = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
  });

  const fourRes: DeliveryResolution = {
    runs: 4,
    isWicket: false,
    isBoundaryFour: true,
    isBoundarySix: false,
    outcomeLabel: 'FOUR! 4',
    ballSymbol: '4',
    commentary: 'Cracking cover drive!',
    hitAngleRad: -1.12,
    hitDistanceFactor: 0.96,
    shotUsed: 'drive',
    deliveryUsed: 'fast',
    lengthUsed: 'full',
  };

  const dotRes: DeliveryResolution = {
    runs: 0,
    isWicket: false,
    isBoundaryFour: false,
    isBoundarySix: false,
    outcomeLabel: 'DOT BALL',
    ballSymbol: '0',
    commentary: 'Solid defence.',
    hitAngleRad: 0.1,
    hitDistanceFactor: 0.14,
    shotUsed: 'defend',
    deliveryUsed: 'seam',
    lengthUsed: 'good',
  };

  const sixRes: DeliveryResolution = {
    runs: 6,
    isWicket: false,
    isBoundaryFour: false,
    isBoundarySix: true,
    outcomeLabel: 'SIX! 6',
    ballSymbol: '6',
    commentary: 'Launched over mid-wicket!',
    hitAngleRad: 1.05,
    hitDistanceFactor: 1.12,
    shotUsed: 'pull',
    deliveryUsed: 'bouncer',
    lengthUsed: 'short',
  };

  state = applyDeliveryToMatch(state, fourRes, { skipBowlerChallenge: true }).nextState;
  state = applyDeliveryToMatch(state, dotRes, { skipBowlerChallenge: true }).nextState;
  state = applyDeliveryToMatch(state, sixRes, { skipBowlerChallenge: true }).nextState;

  const shots = state.innings1.wagonWheelShots ?? [];
  assert.equal(shots.length, 2);
  assert.equal(shots[0].runs, 4);
  assert.equal(shots[0].zoneId, 'cover');
  assert.equal(shots[0].side, 'off');
  assert.equal(shots[1].runs, 6);
  assert.equal(shots[1].zoneId, 'mid_wicket');
  assert.equal(shots[1].side, 'leg');
});

test('simulateFullMatch populates wagonWheelShots matching batter run totals across the match', () => {
  const match = simulateFullMatch({
    format: 'limited',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'eng',
    totalOvers: 5,
    rng: makeDeterministicRng(2027),
  });

  assert.equal(match.matchComplete, true);
  const options = getBatterWagonWheelOptions(match);
  assert.ok(options.length >= 2);

  for (const opt of options) {
    const plottedRuns = opt.shots.reduce((sum, s) => sum + s.runs, 0);
    assert.equal(
      plottedRuns,
      opt.runs,
      `Plotted Wagon Wheel runs should equal batter runs for ${opt.playerName}`
    );
  }

  const topBatter = options[0];
  const boundaries = filterWagonWheelShots(topBatter.shots, 'boundaries');
  const rotation = filterWagonWheelShots(topBatter.shots, 'rotation');
  assert.equal(boundaries.length + rotation.length, topBatter.shots.length);

  const summary = summarizeWagonWheelShots(topBatter.shots);
  assert.equal(summary.totalRuns, topBatter.runs);
  assert.equal(summary.offSideRuns + summary.legSideRuns, summary.totalRuns);
  if (summary.totalRuns > 0) {
    assert.ok(summary.topZone !== null && summary.topZone.runs > 0);
  }
});

test('matchStorage preserves wagonWheelShots across serialize and parse', () => {
  let state = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    difficulty: 'easy',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
  });

  state = applyDeliveryToMatch(
    state,
    {
      runs: 6,
      isWicket: false,
      isBoundaryFour: false,
      isBoundarySix: true,
      outcomeLabel: 'SIX! 6',
      ballSymbol: '6',
      commentary: 'Massive six!',
      hitAngleRad: 0.45,
      hitDistanceFactor: 1.12,
      shotUsed: 'loft',
      deliveryUsed: 'fast',
      lengthUsed: 'full',
    },
    { skipBowlerChallenge: true }
  ).nextState;

  const serialized = serializeMatchSession({
    version: 1,
    screen: 'playing',
    autoResumeOnLoad: true,
    savedAt: Date.now(),
    selectedDeliveryType: 'fast',
    selectedDeliveryLength: 'good',
    match: state,
  });
  const parsed = parseMatchSession(serialized);
  assert.ok(parsed);
  assert.equal(parsed.match.innings1.wagonWheelShots?.length, 1);
  assert.equal(parsed.match.innings1.wagonWheelShots?.[0].runs, 6);
});
