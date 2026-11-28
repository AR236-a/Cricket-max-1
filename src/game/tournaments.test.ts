import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeliveryToMatch,
  createInitialMatchState,
  declareTestInnings,
  getTestLeadText,
  startNextInnings,
} from './cricketEngine';
import { getTeamById } from './teams';
import {
  combinePlayerStatRecords,
  computeWtcPct,
  createTournament,
  formatBattingAverage,
  formatStrikeRate,
  simulateNextMatches,
  simulateStage,
  simulateTournamentFixture,
} from './tournaments';

test('Test Mode supports 30, 60, and 90 overs/day, 4 innings, declaration, and innings victory', () => {
  for (const opd of [30, 60, 90] as const) {
    const state = createInitialMatchState({
      mode: 'ai',
      format: 'test',
      difficulty: 'medium',
      homeTeamId: 'ind',
      awayTeamId: 'aus',
      totalOvers: opd,
      oversPerDay: opd,
      homeBatsFirst: true,
    });
    assert.equal(state.format, 'test');
    assert.equal(state.oversPerDay, opd);
    assert.equal(state.currentDay, 1);
  }

  let match = createInitialMatchState({
    mode: 'ai',
    format: 'test',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 30,
    oversPerDay: 30,
    homeBatsFirst: true,
  });

  // Score 60 runs in Innings 1 and declare
  for (let i = 0; i < 10; i++) {
    const res = applyDeliveryToMatch(match, {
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
    });
    match = res.nextState;
  }
  assert.equal(match.innings1.runs, 60);

  const dec1 = declareTestInnings(match);
  assert.equal(dec1.enteredInningsBreak, true);
  match = startNextInnings(dec1.nextState);
  assert.equal(match.inningsNumber, 2);

  // Team 2 scores 20 and declares -> Team 1 leads by 40
  for (let i = 0; i < 5; i++) {
    match = applyDeliveryToMatch(match, {
      runs: 4,
      isWicket: false,
      isBoundaryFour: true,
      isBoundarySix: false,
      outcomeLabel: 'FOUR! 4',
      ballSymbol: '4',
      commentary: 'Four!',
      hitAngleRad: 0,
      hitDistanceFactor: 0.9,
      shotUsed: 'drive',
      deliveryUsed: 'fast',
      lengthUsed: 'full',
    }).nextState;
  }
  assert.match(getTestLeadText(match) ?? '', /trail by 40/);

  const dec2 = declareTestInnings(match);
  match = startNextInnings(dec2.nextState);
  assert.equal(match.inningsNumber, 3);
  assert.match(getTestLeadText(match) ?? '', /lead by 40/);

  // Team 1 declares immediately in 3rd innings setting target 41
  const dec3 = declareTestInnings(match);
  assert.equal(dec3.enteredInningsBreak, true);
  match = startNextInnings(dec3.nextState);
  assert.equal(match.inningsNumber, 4);
  assert.equal(match.target, 41);
});

test('T20 World Cup creates 2 groups of 6, 30 group matches, and completes through Semi-Finals & Final', () => {
  let wc = createTournament({
    type: 't20_wc',
    userTeamId: 'ind',
    difficulty: 'medium',
  });
  assert.equal(wc.standings.length, 12);
  assert.equal(wc.standings.filter((s) => s.group === 'A').length, 6);
  assert.equal(wc.standings.filter((s) => s.group === 'B').length, 6);
  assert.equal(wc.fixtures.length, 30);

  // Sim entire tournament
  wc = simulateNextMatches(wc, false);
  assert.equal(wc.stage, 'complete');
  assert.ok(wc.championTeamId);
  assert.equal(wc.fixtures.some((f) => f.round === 'sf1'), true);
  assert.equal(wc.fixtures.some((f) => f.round === 'sf2'), true);
  assert.equal(wc.fixtures.some((f) => f.round === 'final'), true);
});

test('ODI World Cup creates 10-team league (45 matches) and completes through Semi-Finals & Final', () => {
  let odi = createTournament({
    type: 'odi_wc',
    userTeamId: 'ind',
    difficulty: 'medium',
  });
  assert.equal(odi.standings.length, 10);
  assert.equal(odi.fixtures.length, 45);
  assert.equal(odi.oversPerInningsOrDay, 50);

  // Sim all 45 league matches + knockouts deterministically
  let guard = 0;
  while (odi.stage !== 'complete' && guard < 60) {
    guard += 1;
    const next = odi.fixtures.find((f) => !f.completed)!;
    odi = simulateTournamentFixture(odi, next.id);
  }
  assert.equal(odi.stage, 'complete');
  assert.ok(odi.championTeamId);
  assert.equal(odi.fixtures.some((f) => f.round === 'sf1'), true);
  assert.equal(odi.fixtures.some((f) => f.round === 'final'), true);

  // Verify India's ODI World Cup stats track Rohit Sharma / Virat Kohli and never Jaiswal / Suryakumar
  const indiaStats = Object.values(odi.playerStats).filter((s) => s.teamId === 'ind');
  const indiaNames = indiaStats.map((s) => s.playerName);
  assert.ok(indiaNames.includes('Rohit Sharma') || indiaNames.includes('Virat Kohli'));
  assert.equal(indiaNames.includes('Yashasvi Jaiswal'), false);
  assert.equal(indiaNames.includes('Suryakumar Yadav'), false);
});

test('IPL Tournament runs 14 league matches per team (70 matches) and 4-match Playoff Bracket (Q1, Eliminator, Q2, Final)', () => {
  let ipl = createTournament({
    type: 'ipl',
    userTeamId: 'mi',
    difficulty: 'medium',
  });
  assert.equal(ipl.standings.length, 10);
  assert.equal(ipl.fixtures.length, 70);

  // Every IPL franchise is scheduled for exact 14 league matches
  for (const row of ipl.standings) {
    const count = ipl.fixtures.filter(
      (f) => f.homeTeamId === row.teamId || f.awayTeamId === row.teamId
    ).length;
    assert.equal(count, 14, `${row.teamId} should have 14 league fixtures`);
  }

  ipl = simulateStage(ipl);
  assert.equal(ipl.stage, 'knockouts');
  for (const row of ipl.standings) {
    assert.equal(row.played, 14, `${row.teamId} should have played 14 league matches`);
  }
  assert.equal(ipl.fixtures.some((f) => f.round === 'q1'), true);
  assert.equal(ipl.fixtures.some((f) => f.round === 'eliminator'), true);

  ipl = simulateStage(ipl);
  assert.equal(ipl.stage, 'complete');
  assert.ok(ipl.championTeamId);
  assert.equal(ipl.fixtures.some((f) => f.round === 'q2'), true);
  assert.equal(ipl.fixtures.some((f) => f.round === 'final'), true);
  assert.equal(ipl.fixtures.length, 74);
});

test('Ashes Cup and Border-Gavaskar Trophy run 5-Test series with 30/60/90 overs/day', () => {
  let ashes = createTournament({
    type: 'ashes',
    userTeamId: 'eng',
    difficulty: 'medium',
    oversPerDay: 60,
  });
  assert.equal(ashes.format, 'test');
  assert.equal(ashes.oversPerInningsOrDay, 60);
  assert.equal(ashes.fixtures.length, 5);
  assert.ok(ashes.fixtures[0].venue?.includes("Lord's"));

  ashes = simulateNextMatches(ashes, false);
  assert.equal(ashes.stage, 'complete');
  assert.ok(ashes.championTeamId);

  let bgt = createTournament({
    type: 'bgt',
    userTeamId: 'ind',
    difficulty: 'hard',
    oversPerDay: 90,
  });
  assert.equal(bgt.format, 'test');
  assert.equal(bgt.oversPerInningsOrDay, 90);
  assert.equal(bgt.fixtures.length, 5);
  assert.ok(bgt.fixtures[3].venue?.includes('MCG'));

  bgt = simulateNextMatches(bgt, false);
  assert.equal(bgt.stage, 'complete');
  assert.ok(bgt.championTeamId);
});

test('tournament tracks persistent batting averages, strike rates, and total wickets across matches and events', () => {
  let ipl = createTournament({
    type: 'ipl',
    userTeamId: 'mi',
    difficulty: 'medium',
    pitchCondition: 'dry',
  });
  assert.equal(ipl.pitchCondition, 'dry');
  assert.ok(ipl.id.startsWith('ipl-'));

  // Sim first 6 fixtures
  for (let i = 0; i < 6; i++) {
    const next = ipl.fixtures.find((f) => !f.completed)!;
    ipl = simulateTournamentFixture(ipl, next.id);
  }

  const statsValues = Object.values(ipl.playerStats);
  assert.ok(statsValues.length > 0, 'Should accumulate player stats across tournament fixtures');

  const batters = statsValues.filter((s) => s.inningsBatted > 0 && s.ballsFaced > 0);
  const bowlersWithWickets = statsValues.filter((s) => s.ballsBowled > 0 && s.wickets > 0);
  assert.ok(batters.length > 0, 'Should record batting innings and balls faced');
  assert.ok(bowlersWithWickets.length > 0, 'Should record bowler wickets taken');

  const sampleBatter = batters[0];
  assert.match(formatBattingAverage(sampleBatter), /^\d+\.\d{2}\*?$/);
  assert.match(formatStrikeRate(sampleBatter), /^\d+\.\d$/);

  // Career aggregation combines across two separate tournaments cleanly
  let t20 = createTournament({
    type: 't20_wc',
    userTeamId: 'ind',
    difficulty: 'medium',
    pitchCondition: 'green',
  });
  for (let i = 0; i < 4; i++) {
    const next = t20.fixtures.find((f) => !f.completed)!;
    t20 = simulateTournamentFixture(t20, next.id);
  }
  const combined = combinePlayerStatRecords([ipl.playerStats, t20.playerStats]);
  assert.ok(
    Object.keys(combined).length >= Math.max(Object.keys(ipl.playerStats).length, Object.keys(t20.playerStats).length)
  );
});

test('BGT and Ashes support 3-Test series option, record POTM on fixtures, and accumulate playerStats', () => {
  let bgt3 = createTournament({
    type: 'bgt',
    userTeamId: 'ind',
    difficulty: 'medium',
    oversPerDay: 90,
    testCount: 3,
  });
  assert.equal(bgt3.testMatchCount, 3);
  assert.equal(bgt3.fixtures.length, 3);
  assert.equal(bgt3.fixtures[0].venue, 'Perth Stadium, Perth');
  assert.equal(bgt3.fixtures[2].venue, 'SCG, Sydney');

  bgt3 = simulateNextMatches(bgt3, false);
  assert.equal(bgt3.stage, 'complete');
  assert.ok(bgt3.championTeamId);
  assert.ok(Object.keys(bgt3.playerStats).length > 10);
  for (const fix of bgt3.fixtures) {
    assert.equal(fix.completed, true);
    assert.ok(fix.potm?.playerName);
  }

  const ashes3 = createTournament({
    type: 'ashes',
    userTeamId: 'eng',
    difficulty: 'medium',
    oversPerDay: 60,
    testCount: 3,
  });
  assert.equal(ashes3.testMatchCount, 3);
  assert.equal(ashes3.fixtures.length, 3);
  assert.equal(ashes3.fixtures[0].venue, "Lord's, London");
  assert.equal(ashes3.fixtures[2].venue, 'The Oval, London');
});

test('WTC 2027 creates 9-nation Test league (36 matches), uses latest 2025-27 Test squads, and finishes at The Oval Final', () => {
  const wtcTeams = ['ind', 'aus', 'eng', 'sa', 'nz', 'pak', 'sl', 'wi', 'ban'];
  for (const tid of wtcTeams) {
    const squad = getTeamById(tid, { tournamentType: 'wtc', format: 'test', totalOvers: 90 });
    assert.equal(squad.batters.length, 11, `${tid} WTC Test squad should have 11 batters`);
    assert.equal(new Set(squad.batters).size, 11, `${tid} WTC Test squad batters should be unique`);
    assert.ok(squad.bowlers.length >= 5, `${tid} WTC Test squad should have at least 5 bowlers`);
  }

  // Spot check key 2025-2027 WTC Test players per nation
  const indWtc = getTeamById('ind', { tournamentType: 'wtc' });
  assert.ok(indWtc.batters.includes('Shubman Gill'));
  assert.ok(indWtc.batters.includes('Yashasvi Jaiswal'));
  assert.ok(indWtc.batters.includes('KL Rahul'));
  assert.ok(indWtc.batters.includes('Rishabh Pant'));
  assert.ok(indWtc.batters.includes('Jasprit Bumrah'));
  assert.equal(indWtc.batters.includes('Suryakumar Yadav'), false);

  assert.ok(getTeamById('aus', { tournamentType: 'wtc' }).batters.includes('Nathan Lyon'));
  assert.ok(getTeamById('eng', { tournamentType: 'wtc' }).batters.includes('Ben Stokes'));
  assert.ok(getTeamById('sa', { tournamentType: 'wtc' }).batters.includes('Temba Bavuma'));
  assert.ok(getTeamById('nz', { tournamentType: 'wtc' }).batters.includes('Kane Williamson'));
  assert.ok(getTeamById('pak', { tournamentType: 'wtc' }).batters.includes('Shan Masood'));
  assert.ok(getTeamById('sl', { tournamentType: 'wtc' }).batters.includes('Kamindu Mendis'));
  assert.ok(getTeamById('wi', { tournamentType: 'wtc' }).batters.includes('Shamar Joseph'));
  assert.ok(getTeamById('ban', { tournamentType: 'wtc' }).batters.includes('Taijul Islam'));

  let wtc = createTournament({
    type: 'wtc',
    userTeamId: 'ind',
    difficulty: 'medium',
    oversPerDay: 60,
  });
  assert.equal(wtc.title, 'ICC World Test Championship 2027');
  assert.equal(wtc.format, 'test');
  assert.equal(wtc.oversPerInningsOrDay, 60);
  assert.equal(wtc.standings.length, 9);
  assert.equal(wtc.fixtures.length, 36);

  // Each of the 9 nations plays 8 league Tests
  for (const row of wtc.standings) {
    const count = wtc.fixtures.filter(
      (f) => f.homeTeamId === row.teamId || f.awayTeamId === row.teamId
    ).length;
    assert.equal(count, 8, `${row.teamId} should have 8 WTC league matches`);
  }

  // Simulate league stage -> Top 2 advance to WTC 2027 Final at The Oval
  wtc = simulateStage(wtc);
  assert.equal(wtc.stage, 'knockouts');
  const wtcFinal = wtc.fixtures.find((f) => f.round === 'final');
  assert.ok(wtcFinal, 'WTC Final fixture should be generated');
  assert.equal(wtcFinal.venue, 'The Oval, London');

  for (const row of wtc.standings) {
    assert.equal(row.played, 8);
    assert.ok(computeWtcPct(row) >= 0 && computeWtcPct(row) <= 100);
  }

  // Verify India's accumulated WTC stats reflect Test squad (no T20-only Suryakumar Yadav)
  const indWtcStats = Object.values(wtc.playerStats).filter((s) => s.teamId === 'ind');
  assert.ok(indWtcStats.length > 0);
  assert.equal(
    indWtcStats.some((s) => s.playerName === 'Suryakumar Yadav'),
    false
  );

  // Simulate Final -> WTC 2027 Champion crowned
  wtc = simulateStage(wtc);
  assert.equal(wtc.stage, 'complete');
  assert.ok(wtc.championTeamId);
});

test('Bilateral Test Series supports any two Test nations, 3 or 5 Tests, and Day, Night & Pink Ball modes', () => {
  let pinkSeries = createTournament({
    type: 'test_series',
    userTeamId: 'sa',
    opponentTeamId: 'nz',
    difficulty: 'medium',
    pitchCondition: 'green',
    oversPerDay: 60,
    testCount: 3,
    testBallMode: 'pink_ball',
  });
  assert.equal(pinkSeries.type, 'test_series');
  assert.equal(pinkSeries.format, 'test');
  assert.equal(pinkSeries.testBallMode, 'pink_ball');
  assert.equal(pinkSeries.testMatchCount, 3);
  assert.equal(pinkSeries.standings.length, 2);
  assert.equal(pinkSeries.fixtures.length, 3);
  assert.match(pinkSeries.title, /SA vs NZ/i);
  assert.match(pinkSeries.title, /PINK BALL/i);
  for (const fix of pinkSeries.fixtures) {
    assert.equal(fix.testBallMode, 'pink_ball');
  }

  pinkSeries = simulateStage(pinkSeries);
  assert.equal(pinkSeries.stage, 'complete');
  assert.ok(pinkSeries.championTeamId);
  assert.ok(Object.keys(pinkSeries.playerStats).length > 5);

  const nightSeries = createTournament({
    type: 'test_series',
    userTeamId: 'ind',
    opponentTeamId: 'eng',
    difficulty: 'hard',
    oversPerDay: 90,
    testCount: 5,
    testBallMode: 'night',
  });
  assert.equal(nightSeries.testBallMode, 'night');
  assert.equal(nightSeries.fixtures.length, 5);
  assert.match(nightSeries.title, /NIGHT TEST/i);
});

