import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBattingImpactPoints,
  calculateBowlingImpactPoints,
  computePlayerOfTheMatch,
  computePlayerOfTheTournament,
  computePostMatchAwards,
  computeWtcSquadVictorySummary,
  isWtcFinalVictoryContext,
} from './awards';
import { applyDeliveryToMatch, createInitialMatchState, startSecondInnings } from './cricketEngine';
import { createTournament, simulateNextMatches, simulateTournamentFixture } from './tournaments';

test('computePlayerOfTheMatch selects standout performer with structured runs, wickets, strike rate, and honors', () => {
  let match = createInitialMatchState({
    mode: 'ai',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 1,
    homeBatsFirst: true,
  });

  // Striker hits 36 off 6 balls in innings 1 (SR = 600.0)
  for (let i = 0; i < 6; i++) {
    match = applyDeliveryToMatch(match, {
      runs: 6,
      isWicket: false,
      isBoundaryFour: false,
      isBoundarySix: true,
      outcomeLabel: 'SIX! 6',
      ballSymbol: '6',
      commentary: 'Six!',
      hitAngleRad: 0,
      hitDistanceFactor: 1,
      shotUsed: 'loft',
      deliveryUsed: 'fast',
      lengthUsed: 'full',
    }).nextState;
  }

  match = startSecondInnings(match);

  // Bowling team takes 6 wickets in 6 balls (first bowler gets 6-0) -> India wins defending 36
  for (let i = 0; i < 6; i++) {
    match = applyDeliveryToMatch(match, {
      runs: 0,
      isWicket: true,
      wicketKind: 'Bowled',
      isBoundaryFour: false,
      isBoundarySix: false,
      outcomeLabel: 'OUT! BOWLED',
      ballSymbol: 'W',
      commentary: 'Bowled!',
      hitAngleRad: 0,
      hitDistanceFactor: 0.1,
      shotUsed: 'drive',
      deliveryUsed: 'yorker',
      lengthUsed: 'full',
    }).nextState;
    if (match.matchComplete) break;
  }

  assert.equal(match.winnerTeamId, 'ind');
  const potm = computePlayerOfTheMatch(match);
  assert.ok(potm);
  assert.equal(potm.teamId, 'ind');
  assert.ok(potm.summary.length > 0);
  assert.equal(typeof potm.runs, 'number');
  assert.equal(typeof potm.wickets, 'number');
  assert.equal(typeof potm.strikeRate, 'number');

  const awards = computePostMatchAwards(match);
  assert.ok(awards);
  assert.equal(awards.bestBatter?.runs, 36);
  assert.equal(awards.bestBatter?.strikeRate, 600);
  assert.equal(awards.bestBowler?.wickets, 6);
  assert.equal(awards.bestBowler?.economy, 0);
  assert.ok(awards.topPerformers.length >= 2);
});

test('computePlayerOfTheTournament returns Player of the Series / Tournament for completed BGT and IPL', () => {
  let bgt = createTournament({
    type: 'bgt',
    userTeamId: 'ind',
    difficulty: 'medium',
    oversPerDay: 90,
    testCount: 3,
  });
  bgt = simulateNextMatches(bgt, false);
  assert.equal(bgt.stage, 'complete');

  const pottBgt = computePlayerOfTheTournament(bgt);
  assert.ok(pottBgt);
  assert.ok(pottBgt.playerName.length > 0);
  assert.ok(['ind', 'aus'].includes(pottBgt.teamId));
  assert.ok(pottBgt.points > 0);

  let ipl = createTournament({
    type: 'ipl',
    userTeamId: 'mi',
    difficulty: 'medium',
  });
  ipl = simulateNextMatches(ipl, false);
  assert.equal(ipl.stage, 'complete');

  const pottIpl = computePlayerOfTheTournament(ipl);
  assert.ok(pottIpl);
  assert.ok(pottIpl.playerName.length > 0);
  assert.ok(pottIpl.matches >= 1);
});

test('computeWtcSquadVictorySummary and isWtcFinalVictoryContext summarize WTC 2027 champion squad stats', () => {
  let wtc = createTournament({
    type: 'wtc',
    userTeamId: 'ind',
    difficulty: 'medium',
    oversPerDay: 90,
  });

  // Simulate league stage
  for (const fix of wtc.fixtures) {
    wtc = simulateTournamentFixture(wtc, fix.id);
  }
  assert.equal(wtc.stage, 'knockouts');
  const wtcFinal = wtc.fixtures.find((f) => f.id === 'wtc-final');
  assert.ok(wtcFinal);

  // Simulate WTC Final
  wtc = simulateTournamentFixture(wtc, wtcFinal.id);
  assert.equal(wtc.stage, 'complete');
  assert.ok(wtc.championTeamId);

  const syntheticFinalMatch = createInitialMatchState({
    mode: 'ai',
    format: 'test',
    difficulty: 'medium',
    homeTeamId: wtcFinal.homeTeamId,
    awayTeamId: wtcFinal.awayTeamId,
    totalOvers: 90,
    oversPerDay: 90,
    homeBatsFirst: true,
    activeTournamentMatchId: 'wtc-final',
  });
  syntheticFinalMatch.matchComplete = true;
  syntheticFinalMatch.winnerTeamId = wtc.championTeamId;
  syntheticFinalMatch.resultSummary = 'WTC 2027 Final Complete';

  assert.equal(isWtcFinalVictoryContext(syntheticFinalMatch, wtc), true);
  assert.equal(isWtcFinalVictoryContext({ ...syntheticFinalMatch, format: 'limited', activeTournamentMatchId: 'odi-final' }, wtc), false);

  const summary = computeWtcSquadVictorySummary({ tournament: wtc, match: syntheticFinalMatch });
  assert.ok(summary);
  assert.equal(summary.finalVenue, 'The Oval, London');
  assert.equal(summary.championTeamId, wtc.championTeamId);
  assert.ok(summary.squadMembers.length >= 11);
  assert.ok(summary.squadTotals.totalRuns > 0);
  assert.ok(summary.squadTotals.totalWickets > 0);
  assert.ok(summary.topRunScorer);
  assert.ok(summary.topWicketTaker);
  assert.ok(summary.leagueRecord);
  assert.equal(summary.leagueRecord.played, 8);
});

test('economy rate differentiates bowling impact from 1-over spells through full spells', () => {
  // 1-over spells (6 balls): stingy 1-0-4-1 beats expensive 1-0-14-1
  const stingyOneOver = calculateBowlingImpactPoints({
    wickets: 1,
    balls: 6,
    runsConceded: 4,
    format: 'limited',
  });
  const expensiveOneOver = calculateBowlingImpactPoints({
    wickets: 1,
    balls: 6,
    runsConceded: 14,
    format: 'limited',
  });
  assert.ok(stingyOneOver > expensiveOneOver);

  // Full 3-over spells (18 balls): equal 2 wickets, economical 3.33 vs expensive 11.33
  const economicalSpell = calculateBowlingImpactPoints({
    wickets: 2,
    balls: 18,
    runsConceded: 10,
    format: 'limited',
  });
  const expensiveSpell = calculateBowlingImpactPoints({
    wickets: 2,
    balls: 18,
    runsConceded: 34,
    format: 'limited',
  });
  assert.ok(economicalSpell - expensiveSpell >= 30);

  // Test format economy tiers reward < 2.50 econ over >= 6.00 econ
  const tightTestSpell = calculateBowlingImpactPoints({
    wickets: 2,
    balls: 24,
    runsConceded: 8,
    format: 'test',
  });
  const looseTestSpell = calculateBowlingImpactPoints({
    wickets: 2,
    balls: 24,
    runsConceded: 28,
    format: 'test',
  });
  assert.ok(tightTestSpell > looseTestSpell);

  // High strike-rate half-century outscores slow fifty
  const explosiveFifty = calculateBattingImpactPoints({
    runs: 54,
    balls: 26,
    fours: 5,
    sixes: 3,
    format: 'limited',
  });
  const anchorFifty = calculateBattingImpactPoints({
    runs: 54,
    balls: 52,
    fours: 4,
    sixes: 0,
    format: 'limited',
  });
  assert.ok(explosiveFifty > anchorFifty);
});

test('computePlayerOfTheMatch weighs runs, wickets, and economy rate together cleanly', () => {
  let match = createInitialMatchState({
    mode: 'ai',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
  });

  // Home team batters: All-rounder scores 38(20), Opener scores 44(28)
  match.innings1.runs = 92;
  match.innings1.wickets = 3;
  match.innings1.ballsBowled = 30;
  match.innings1.batters = [
    { name: 'R. Sharma', runs: 44, balls: 28, fours: 5, sixes: 1, out: true, dismissal: 'b Starc' },
    { name: 'H. Pandya', runs: 38, balls: 20, fours: 3, sixes: 3, out: false },
  ];
  match.innings1.bowlerSpells = {
    'M. Starc': { balls: 18, runs: 36, wickets: 2 }, // econ 12.00
    'J. Hazlewood': { balls: 12, runs: 10, wickets: 1 }, // econ 5.00
  };

  // Second innings: India defends 92. Pandya bowls 2-0-7-2 (econ 3.50), Bumrah bowls 2-0-26-2 (econ 13.00)
  match = startSecondInnings(match);
  assert.ok(match.innings2);
  match.innings2.runs = 80;
  match.innings2.wickets = 5;
  match.innings2.ballsBowled = 30;
  match.innings2.batters = [
    { name: 'T. Head', runs: 34, balls: 20, fours: 4, sixes: 1, out: true, dismissal: 'b Pandya' },
  ];
  match.innings2.bowlerSpells = {
    'H. Pandya': { balls: 12, runs: 7, wickets: 2 }, // econ 3.50
    'J. Bumrah': { balls: 12, runs: 26, wickets: 2 }, // econ 13.00
    'K. Yadav': { balls: 6, runs: 15, wickets: 1 }, // econ 15.00
  };
  match.matchComplete = true;
  match.winnerTeamId = 'ind';
  match.resultSummary = 'India won by 12 runs';

  const awards = computePostMatchAwards(match);
  assert.ok(awards);
  assert.equal(awards.playerOfTheMatch.playerName, 'H. Pandya');
  assert.equal(awards.playerOfTheMatch.roleTag, 'All-Rounder');
  assert.equal(awards.playerOfTheMatch.runs, 38);
  assert.equal(awards.playerOfTheMatch.wickets, 2);
  assert.equal(awards.playerOfTheMatch.economy, 3.5);
  assert.ok(awards.playerOfTheMatch.points > 120);
  // Best bowler tiebreak: Pandya (2 wkts, econ 3.50) beats Bumrah (2 wkts, econ 13.00)
  assert.equal(awards.bestBowler?.playerName, 'H. Pandya');
});
