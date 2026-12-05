import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampShotPowerPct,
  createInitialMatchState,
  DEFAULT_SHOT_POWER_PCT,
  getShotPowerLabel,
  resolveDelivery,
  SHOT_POWER_MAX,
  SHOT_POWER_MIN,
} from './cricketEngine';
import { parseMatchSession, SavedMatchSession, serializeMatchSession } from './matchStorage';
import { DeliveryType, ShotType } from './types';

function makeDeterministicRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('clampShotPowerPct and getShotPowerLabel handle bounds, NaN, and tiers cleanly', () => {
  assert.equal(SHOT_POWER_MIN, 10);
  assert.equal(SHOT_POWER_MAX, 100);
  assert.equal(DEFAULT_SHOT_POWER_PCT, 75);

  assert.equal(clampShotPowerPct(0), 10);
  assert.equal(clampShotPowerPct(-25), 10);
  assert.equal(clampShotPowerPct(150), 100);
  assert.equal(clampShotPowerPct(62.6), 63);
  assert.equal(clampShotPowerPct(Number.NaN), 75);

  assert.equal(getShotPowerLabel(10), 'Soft Touch');
  assert.equal(getShotPowerLabel(30), 'Soft Touch');
  assert.equal(getShotPowerLabel(40), 'Controlled');
  assert.equal(getShotPowerLabel(60), 'Controlled');
  assert.equal(getShotPowerLabel(75), 'Firm');
  assert.equal(getShotPowerLabel(85), 'Firm');
  assert.equal(getShotPowerLabel(95), 'Maximum');
  assert.equal(getShotPowerLabel(100), 'Maximum');
});

test('grounded shot elevation eliminates sixes and stays lower-risk even for attacking shots', () => {
  const attackingShots: ShotType[] = ['drive', 'pull', 'loft', 'cut'];

  for (const shot of attackingShots) {
    const rng = makeDeterministicRng(1337 + shot.length * 19);
    let sixes = 0;
    let fours = 0;
    let carpetFourCommentary = 0;

    for (let i = 0; i < 400; i += 1) {
      const res = resolveDelivery({
        shot,
        deliveryType: 'fast',
        deliveryLength: 'good',
        difficulty: 'medium',
        playerIsBatting: true,
        strikerName: 'Virat Kohli',
        bowlerName: 'Pat Cummins',
        format: 'limited',
        pitchCondition: 'hard',
        shotPowerPct: 95,
        shotElevation: 'grounded',
        rng,
      });
      assert.equal(res.shotElevation, 'grounded');
      assert.equal(res.shotPowerPct, 95);
      if (!res.isWicket && res.runs === 6) sixes += 1;
      if (!res.isWicket && res.runs === 4) {
        fours += 1;
        if (/carpet|along the ground|pierces the gap/i.test(res.commentary)) {
          carpetFourCommentary += 1;
        }
      }
    }

    assert.equal(sixes, 0, `${shot} played grounded must produce 0 sixes`);
    assert.ok(fours > 0, `${shot} played grounded at 95% power should still find fours`);
    assert.ok(
      carpetFourCommentary > 0,
      `${shot} grounded fours should reflect carpet/along-the-ground commentary`
    );
  }
});

test('lofted shot elevation at high power unlocks sixes on drive/cut and carries higher risk & reward than soft grounded', () => {
  const shots: ShotType[] = ['drive', 'cut'];

  for (const shot of shots) {
    const loftRng = makeDeterministicRng(9001 + shot.length);
    const groundRng = makeDeterministicRng(9001 + shot.length);

    let loftSixes = 0;
    let loftBoundaries = 0;
    let loftWickets = 0;
    let softGroundBoundaries = 0;
    let softGroundWickets = 0;

    for (let i = 0; i < 600; i += 1) {
      const loftRes = resolveDelivery({
        shot,
        deliveryType: 'fast',
        deliveryLength: 'good',
        difficulty: 'medium',
        playerIsBatting: true,
        strikerName: 'Rohit Sharma',
        bowlerName: 'Mitchell Starc',
        format: 'limited',
        pitchCondition: 'hard',
        shotPowerPct: 100,
        shotElevation: 'lofted',
        rng: loftRng,
      });
      assert.equal(loftRes.shotElevation, 'lofted');
      assert.equal(loftRes.shotPowerPct, 100);
      if (loftRes.isWicket) loftWickets += 1;
      else if (loftRes.runs === 6) {
        loftSixes += 1;
        loftBoundaries += 1;
      } else if (loftRes.runs === 4) {
        loftBoundaries += 1;
      }

      const groundRes = resolveDelivery({
        shot,
        deliveryType: 'fast',
        deliveryLength: 'good',
        difficulty: 'medium',
        playerIsBatting: true,
        strikerName: 'Rohit Sharma',
        bowlerName: 'Mitchell Starc',
        format: 'limited',
        pitchCondition: 'hard',
        shotPowerPct: 20,
        shotElevation: 'grounded',
        rng: groundRng,
      });
      if (groundRes.isWicket) softGroundWickets += 1;
      else if (groundRes.runs === 4 || groundRes.runs === 6) {
        softGroundBoundaries += 1;
      }
    }

    assert.ok(loftSixes > 15, `${shot} lofted at 100% power should hit sixes`);
    assert.ok(
      loftBoundaries > softGroundBoundaries,
      `${shot} lofted 100% should produce more boundaries than 20% grounded`
    );
    assert.ok(
      loftWickets > softGroundWickets,
      `${shot} lofted 100% should carry higher dismissal risk than 20% grounded`
    );
  }
});

test('hitDistanceFactor scales upward with higher shotPowerPct on non-boundary strokes', () => {
  let lowRunsDistSum = 0;
  let lowCount = 0;
  let highRunsDistSum = 0;
  let highCount = 0;

  for (let i = 0; i < 400; i += 1) {
    const low = resolveDelivery({
      shot: 'drive',
      deliveryType: 'fast',
      deliveryLength: 'good',
      difficulty: 'medium',
      playerIsBatting: true,
      strikerName: 'Shubman Gill',
      bowlerName: 'Josh Hazlewood',
      format: 'limited',
      pitchCondition: 'hard',
      shotPowerPct: 15,
      shotElevation: 'grounded',
      rng: () => 0.55, // lands cleanly in 1-2 run band
    });
    if (!low.isWicket && low.runs >= 1 && low.runs <= 2) {
      lowRunsDistSum += low.hitDistanceFactor;
      lowCount += 1;
    }

    const high = resolveDelivery({
      shot: 'drive',
      deliveryType: 'fast',
      deliveryLength: 'good',
      difficulty: 'medium',
      playerIsBatting: true,
      strikerName: 'Shubman Gill',
      bowlerName: 'Josh Hazlewood',
      format: 'limited',
      pitchCondition: 'hard',
      shotPowerPct: 100,
      shotElevation: 'grounded',
      rng: () => 0.55,
    });
    if (!high.isWicket && high.runs >= 1 && high.runs <= 2) {
      highRunsDistSum += high.hitDistanceFactor;
      highCount += 1;
    }
  }

  assert.ok(lowCount > 0 && highCount > 0);
  assert.ok(highRunsDistSum / highCount > lowRunsDistSum / lowCount);
});

test('playing a grounded shot eliminates Caught dismissals across all shots and delivery types', () => {
  const deliveries: DeliveryType[] = [
    'fast',
    'swing',
    'seam',
    'yorker',
    'bouncer',
    'off_spin',
    'leg_spin',
    'googly',
    'doosra',
    'arm_ball',
    'carrom',
  ];
  const shots: ShotType[] = ['drive', 'pull', 'sweep', 'cut', 'loft', 'defend', 'flick', 'hook'];
  const rng = makeDeterministicRng(20261205);

  let groundedWickets = 0;
  let groundedCaught = 0;

  for (const deliveryType of deliveries) {
    for (const shot of shots) {
      for (let i = 0; i < 40; i += 1) {
        const res = resolveDelivery({
          shot,
          deliveryType,
          deliveryLength: deliveryType === 'yorker' ? 'full' : deliveryType === 'bouncer' ? 'short' : 'good',
          difficulty: 'hard',
          playerIsBatting: true,
          strikerName: 'Virat Kohli',
          bowlerName: 'Pat Cummins',
          format: 'limited',
          pitchCondition: 'green',
          shotPowerPct: 100,
          shotElevation: 'grounded',
          rng,
        });
        if (res.isWicket) {
          groundedWickets += 1;
          if (res.wicketKind === 'Caught') groundedCaught += 1;
        }
      }
    }
  }

  assert.ok(groundedWickets > 50, 'Expected non-caught dismissals (Bowled/LBW/Stumped) to still occur');
  assert.equal(groundedCaught, 0, 'Grounded shots must have 0% chance of Caught dismissal');

  // Verify lofted shots still allow Caught dismissals
  const loftRng = makeDeterministicRng(7777);
  let loftedCaught = 0;
  for (let i = 0; i < 200; i += 1) {
    const res = resolveDelivery({
      shot: 'drive',
      deliveryType: 'swing',
      deliveryLength: 'good',
      difficulty: 'hard',
      playerIsBatting: true,
      strikerName: 'Virat Kohli',
      bowlerName: 'Pat Cummins',
      format: 'limited',
      pitchCondition: 'green',
      shotPowerPct: 100,
      shotElevation: 'lofted',
      rng: loftRng,
    });
    if (res.isWicket && res.wicketKind === 'Caught') loftedCaught += 1;
  }
  assert.ok(loftedCaught > 0, 'Lofted shots should still have Caught dismissal risk');
});

test('matchStorage preserves selectedShotPowerPct and selectedShotElevation across serialization', () => {
  const match = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    pitchCondition: 'hard',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
  });

  const session: SavedMatchSession = {
    version: 1,
    screen: 'playing',
    autoResumeOnLoad: true,
    savedAt: 1700000001000,
    selectedDeliveryType: 'fast',
    selectedDeliveryLength: 'good',
    selectedPaceSpeedKph: 144,
    selectedSpinDegree: 6,
    selectedShotPowerPct: 90,
    selectedShotElevation: 'lofted',
    match,
  };

  const parsed = parseMatchSession(serializeMatchSession(session));
  assert.ok(parsed);
  assert.equal(parsed.selectedShotPowerPct, 90);
  assert.equal(parsed.selectedShotElevation, 'lofted');

  // Legacy sessions without batting controls fall back to 75% and grounded
  const legacyRaw = JSON.stringify({
    ...session,
    selectedShotPowerPct: undefined,
    selectedShotElevation: undefined,
  });
  const parsedLegacy = parseMatchSession(legacyRaw);
  assert.ok(parsedLegacy);
  assert.equal(parsedLegacy.selectedShotPowerPct, 75);
  assert.equal(parsedLegacy.selectedShotElevation, 'grounded');
});
