import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDeliveryToMatch,
  createInitialMatchState,
  declareTestInnings,
  evaluateFollowOnEligibility,
  getActiveInnings,
  getFollowOnMinimumLead,
  getTeamTestTotals,
  getTestLeadText,
  shouldAiEnforceFollowOn,
  simulateFullMatch,
  startNextInnings,
  TEST_FOLLOW_ON_LEAD_THRESHOLD,
} from './cricketEngine';
import { parseMatchSession, serializeMatchSession } from './matchStorage';
import { DeliveryResolution, MatchState } from './types';

function makeResolution(overrides: Partial<DeliveryResolution> = {}): DeliveryResolution {
  return {
    runs: 0,
    isWicket: false,
    isBoundaryFour: false,
    isBoundarySix: false,
    outcomeLabel: '0 RUNS',
    ballSymbol: '0',
    commentary: 'Dot ball.',
    hitAngleRad: 0.4,
    hitDistanceFactor: 0.3,
    shotUsed: 'defend',
    deliveryUsed: 'fast',
    lengthUsed: 'good',
    ...overrides,
  };
}

function setupTwoInningsTestState(params: {
  inn1Runs: number;
  inn2Runs: number;
  homeBatsFirst?: boolean;
  mode?: 'ai' | 'pvp';
  inn2Wickets?: number;
}): MatchState {
  let state = createInitialMatchState({
    mode: params.mode ?? 'ai',
    format: 'test',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 90,
    oversPerDay: 90,
    homeBatsFirst: params.homeBatsFirst ?? true,
  });
  state = {
    ...state,
    innings1: {
      ...state.innings1,
      runs: params.inn1Runs,
      wickets: 10,
      ballsBowled: 540,
    },
  };
  state = startNextInnings(state);
  state = {
    ...state,
    innings2: {
      ...state.innings2!,
      runs: params.inn2Runs,
      wickets: params.inn2Wickets ?? 9,
      ballsBowled: 300,
    },
  };
  return state;
}

test('Follow-on minimum lead threshold is 100 runs for multi-day Tests and 75 for 1-day matches', () => {
  assert.equal(TEST_FOLLOW_ON_LEAD_THRESHOLD, 100);
  assert.equal(getFollowOnMinimumLead(5), 100);
  assert.equal(getFollowOnMinimumLead(6), 100);
  assert.equal(getFollowOnMinimumLead(4), 100);
  assert.equal(getFollowOnMinimumLead(3), 100);
  assert.equal(getFollowOnMinimumLead(2), 100);
  assert.equal(getFollowOnMinimumLead(1), 75);
});

test('5-day Test follow-on requires >= 100 run lead: 99 ineligible, 100 eligible', () => {
  // 99 run lead -> NOT eligible
  const state99 = setupTwoInningsTestState({ inn1Runs: 350, inn2Runs: 251 });
  const eval99 = evaluateFollowOnEligibility(state99);
  assert.equal(eval99.eligible, false);
  assert.equal(eval99.minimumLead, 100);

  const after10th99 = applyDeliveryToMatch(
    state99,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  );
  assert.equal(after10th99.enteredInningsBreak, true);
  assert.equal(after10th99.nextState.followOnEligible, false);
  assert.equal(after10th99.nextState.followOnDecision, undefined);

  // 100 run lead -> ELIGIBLE (exact boundary)
  const state100 = setupTwoInningsTestState({ inn1Runs: 350, inn2Runs: 250 });
  const eval100 = evaluateFollowOnEligibility(state100);
  assert.equal(eval100.eligible, true);
  assert.equal(eval100.deficit, 100);
  assert.equal(eval100.enforcingTeamId, 'ind');
  assert.equal(eval100.followingOnTeamId, 'aus');

  const after10th100 = applyDeliveryToMatch(
    state100,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  );
  assert.equal(after10th100.enteredInningsBreak, true);
  assert.equal(after10th100.nextState.followOnEligible, true);
  assert.equal(after10th100.nextState.followOnDeficit, 100);
  assert.equal(after10th100.nextState.followOnDecision, 'pending');
});

test('Team 2 leading after Innings 2 never triggers follow-on', () => {
  const stateLead = setupTwoInningsTestState({ inn1Runs: 200, inn2Runs: 450 });
  const evalLead = evaluateFollowOnEligibility(stateLead);
  assert.equal(evalLead.eligible, false);

  const endInn2 = applyDeliveryToMatch(
    stateLead,
    makeResolution({ isWicket: true, wicketKind: 'Caught', ballSymbol: 'W' })
  );
  assert.equal(endInn2.nextState.followOnEligible, false);
  const inn3 = startNextInnings(endInn2.nextState, { enforceFollowOn: true });
  // Cannot enforce when ineligible -> Team 1 bats 3rd normally
  assert.equal(inn3.innings3?.battingTeamId, 'ind');
  assert.equal(inn3.followOnEnforced, false);
});

test('Innings 2 declaration with >= 100 run deficit also triggers follow-on eligibility', () => {
  const stateDecl = setupTwoInningsTestState({
    inn1Runs: 400,
    inn2Runs: 280,
    inn2Wickets: 7,
  });
  const dec = declareTestInnings(stateDecl);
  assert.equal(dec.enteredInningsBreak, true);
  assert.equal(dec.nextState.followOnEligible, true);
  assert.equal(dec.nextState.followOnDeficit, 120);
  assert.equal(dec.nextState.followOnDecision, 'pending');
});

test('Enforcing follow-on makes Team 2 bat Innings 3 and supports innings victory, level (target 1), and comeback chase', () => {
  const base = setupTwoInningsTestState({ inn1Runs: 520, inn2Runs: 240 });
  const endInn2 = applyDeliveryToMatch(
    base,
    makeResolution({ isWicket: true, wicketKind: 'LBW', ballSymbol: 'W' })
  ).nextState;

  const inn3Enforced = startNextInnings(endInn2, { enforceFollowOn: true });
  assert.equal(inn3Enforced.inningsNumber, 3);
  assert.equal(inn3Enforced.followOnEnforced, true);
  assert.equal(inn3Enforced.followOnEligible, false);
  assert.equal(inn3Enforced.innings3?.battingTeamId, 'aus');
  assert.equal(inn3Enforced.innings3?.bowlingTeamId, 'ind');
  assert.equal(inn3Enforced.commentaryLog[0]?.outcomeSymbol, 'F/O');
  assert.ok(inn3Enforced.commentaryLog[0]?.textHi?.includes('फॉलो-ऑन लागू'));
  assert.equal(getTestLeadText(inn3Enforced), 'AUS trail by 280');

  // Case A: Team 2 bowled out in Innings 3 for 210 (total 450 < 520) -> Team 1 wins by an innings & 70 runs
  const caseAState: MatchState = {
    ...inn3Enforced,
    innings3: { ...inn3Enforced.innings3!, runs: 210, wickets: 9, ballsBowled: 300 },
  };
  const winByInnings = applyDeliveryToMatch(
    caseAState,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  );
  assert.equal(winByInnings.matchFinished, true);
  assert.equal(winByInnings.nextState.winnerTeamId, 'ind');
  assert.equal(winByInnings.nextState.resultSummary, 'India won by an innings & 70 runs!');

  // Case B: Team 2 finishes Innings 3 level (280 runs -> total 520 === 520) -> Team 1 bats Innings 4 chasing 1
  const caseBState: MatchState = {
    ...inn3Enforced,
    innings3: { ...inn3Enforced.innings3!, runs: 280, wickets: 9, ballsBowled: 400 },
  };
  const levelAfter3 = applyDeliveryToMatch(
    caseBState,
    makeResolution({ isWicket: true, wicketKind: 'Caught', ballSymbol: 'W' })
  );
  assert.equal(levelAfter3.matchFinished, false);
  assert.equal(levelAfter3.enteredInningsBreak, true);
  assert.equal(levelAfter3.nextState.target, 1);

  const inn4Target1 = startNextInnings(levelAfter3.nextState);
  assert.equal(inn4Target1.inningsNumber, 4);
  assert.equal(inn4Target1.innings4?.battingTeamId, 'ind');
  assert.equal(inn4Target1.target, 1);

  // Case C: Team 2 scores 390 in Innings 3 (total 630 > 520, lead 110) -> Team 1 chases 111 and can lose if bowled out for 100
  const caseCState: MatchState = {
    ...inn3Enforced,
    innings3: { ...inn3Enforced.innings3!, runs: 390, wickets: 9, ballsBowled: 500 },
  };
  const aheadAfter3 = applyDeliveryToMatch(
    caseCState,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  );
  assert.equal(aheadAfter3.enteredInningsBreak, true);
  assert.equal(aheadAfter3.nextState.target, 111);

  const inn4Chase = startNextInnings(aheadAfter3.nextState);
  assert.equal(inn4Chase.innings4?.battingTeamId, 'ind');
  assert.equal(getTeamTestTotals(inn4Chase).team2Total, 630);
  const inn4FailState: MatchState = {
    ...inn4Chase,
    innings4: { ...inn4Chase.innings4!, runs: 100, wickets: 9, ballsBowled: 180 },
  };
  const team2ComebackWin = applyDeliveryToMatch(
    inn4FailState,
    makeResolution({ isWicket: true, wicketKind: 'LBW', ballSymbol: 'W' })
  );
  assert.equal(team2ComebackWin.matchFinished, true);
  assert.equal(team2ComebackWin.nextState.winnerTeamId, 'aus');
  assert.equal(team2ComebackWin.nextState.resultSummary, 'Australia won by 10 runs!');
});

test('Declining follow-on restores normal alternating order (Team 1 bats 3rd)', () => {
  const base = setupTwoInningsTestState({ inn1Runs: 500, inn2Runs: 240 });
  const endInn2 = applyDeliveryToMatch(
    base,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  ).nextState;

  const inn3Declined = startNextInnings(endInn2, { enforceFollowOn: false });
  assert.equal(inn3Declined.inningsNumber, 3);
  assert.equal(inn3Declined.followOnEnforced, false);
  assert.equal(inn3Declined.followOnDecision, 'declined');
  assert.equal(inn3Declined.innings3?.battingTeamId, 'ind');
  assert.equal(inn3Declined.innings3?.bowlingTeamId, 'aus');
  assert.ok(inn3Declined.commentaryLog[0]?.text.includes('FOLLOW-ON DECLINED'));
  assert.ok(inn3Declined.commentaryLog[0]?.textHi?.includes('फॉलो-ऑन अस्वीकार'));
});

test('AI captain automatically sets followOnDecision (enforced or declined) when away team batted first', () => {
  const aiBattedFirst = setupTwoInningsTestState({
    inn1Runs: 520,
    inn2Runs: 210,
    homeBatsFirst: false,
    mode: 'ai',
  });
  const endInn2 = applyDeliveryToMatch(
    aiBattedFirst,
    makeResolution({ isWicket: true, wicketKind: 'Caught', ballSymbol: 'W' })
  ).nextState;

  assert.equal(endInn2.followOnEligible, true);
  assert.equal(endInn2.followOnDecision, 'enforced');
  assert.equal(shouldAiEnforceFollowOn(aiBattedFirst), true);

  const started = startNextInnings(endInn2);
  assert.equal(started.inningsNumber, 3);
  assert.equal(started.followOnEnforced, true);
  // Home team (IND) batted 2nd and now must bat 3rd again!
  assert.equal(started.innings3?.battingTeamId, 'ind');
});

test('Day 5 last ball takes precedence as Match Drawn over follow-on break', () => {
  let state = setupTwoInningsTestState({ inn1Runs: 500, inn2Runs: 200 });
  state = {
    ...state,
    currentDay: 5,
    ballsToday: state.oversPerDay * 6 - 1,
  };
  const lastBall = applyDeliveryToMatch(
    state,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  );
  assert.equal(lastBall.matchFinished, true);
  assert.equal(lastBall.enteredInningsBreak, false);
  assert.equal(lastBall.nextState.winnerTeamId, 'draw');
});

test('matchStorage serialization preserves follow-on state across save/resume', () => {
  const base = setupTwoInningsTestState({ inn1Runs: 480, inn2Runs: 230 });
  const endInn2 = applyDeliveryToMatch(
    base,
    makeResolution({ isWicket: true, wicketKind: 'Bowled', ballSymbol: 'W' })
  ).nextState;

  const raw = serializeMatchSession({
    version: 1,
    screen: 'inningsBreak',
    autoResumeOnLoad: true,
    savedAt: Date.now(),
    selectedDeliveryType: 'fast',
    selectedDeliveryLength: 'good',
    match: endInn2,
  });
  const parsed = parseMatchSession(raw);
  assert.ok(parsed);
  assert.equal(parsed.match.followOnEligible, true);
  assert.equal(parsed.match.followOnDeficit, 250);
  assert.equal(parsed.match.followOnDecision, 'pending');
});

test('simulateFullMatch completes cleanly across seeded Test simulations including follow-on matches', () => {
  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let i = 0; i < 6; i++) {
    const sim = simulateFullMatch({
      format: 'test',
      pitchCondition: i % 2 === 0 ? 'green' : 'dry',
      difficulty: 'medium',
      homeTeamId: 'ind',
      awayTeamId: 'aus',
      totalOvers: 60,
      oversPerDay: 60,
      rng: deterministicRng,
    });
    assert.equal(sim.matchComplete, true);
    assert.ok(sim.winnerTeamId !== null);
    assert.ok(sim.resultSummary.length > 0);
  }
});
