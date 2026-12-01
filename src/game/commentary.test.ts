import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBilingualDeliveryCommentary,
  getCommentaryEntryText,
  translateEventCommentaryToHindi,
} from './commentary';
import { applyDeliveryToMatch, createInitialMatchState, resolveDelivery } from './cricketEngine';

test('buildBilingualDeliveryCommentary generates English, Devanagari Hindi, and Hinglish across outcomes', () => {
  const six = buildBilingualDeliveryCommentary({
    bowlerName: 'Mitchell Starc',
    strikerName: 'Rohit Sharma',
    deliveryType: 'fast',
    deliveryLength: 'short',
    shot: 'pull',
    runs: 6,
    isWicket: false,
    paceSpeedKph: 148,
    pitchCondition: 'hard',
  });
  assert.ok(six.en.includes('SIX!'));
  assert.ok(six.hi.includes('छक्का') || six.hi.includes('छह रन'));
  assert.ok(six.hinglish.includes('chhakka') || six.hinglish.includes('chheh run'));

  const wicket = buildBilingualDeliveryCommentary({
    bowlerName: 'Jasprit Bumrah',
    strikerName: 'Steve Smith',
    deliveryType: 'yorker',
    deliveryLength: 'full',
    shot: 'drive',
    runs: 0,
    isWicket: true,
    wicketKind: 'Bowled',
    paceSpeedKph: 145,
  });
  assert.ok(wicket.en.includes('CLEAN BOWLED!'));
  assert.ok(wicket.hi.includes('क्लीन बोल्ड'));
  assert.ok(wicket.hinglish.includes('Clean bowled'));
});

test('applyDeliveryToMatch stores bilingual commentary and getCommentaryEntryText switches language cleanly', () => {
  const match = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    stadiumId: 'eden_gardens',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    totalOvers: 5,
    homeBatsFirst: true,
  });

  const res = resolveDelivery({
    shot: 'drive',
    deliveryType: 'fast',
    deliveryLength: 'full',
    difficulty: 'medium',
    playerIsBatting: true,
    bowlerName: match.innings1.bowlerName,
    strikerName: match.innings1.batters[0].name,
    pitchCondition: match.pitchCondition,
    rng: () => 0.5,
  });
  assert.ok(res.commentaryHi && res.commentaryHi.length > 0);
  assert.ok(res.commentaryHinglish && res.commentaryHinglish.length > 0);

  const { nextState } = applyDeliveryToMatch(match, res);
  const latest = nextState.commentaryLog[0];
  assert.equal(getCommentaryEntryText(latest, 'en'), latest.text);
  assert.equal(getCommentaryEntryText(latest, 'hi'), latest.textHi);

  const drsHi = translateEventCommentaryToHindi('DRS VERDICT: Steve Smith survives — NOT OUT!');
  assert.ok(drsHi.hi.includes('डीआरएस फैसला'));
});
