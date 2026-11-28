import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCommentaryCue,
  formatSpokenCommentary,
  selectPreferredEnglishVoice,
  shouldSpeakCommentaryEntry,
} from './voiceCommentary';

test('formatSpokenCommentary normalizes cricket symbols, speeds, spin degrees, and acronyms', () => {
  const formatted = formatSpokenCommentary(
    'Jasprit Bumrah bowls a rapid fast ball (146 kph) · LBW shout reviewed via DRS — 1st Inn!'
  );
  assert.equal(
    formatted,
    'Jasprit Bumrah bowls a rapid fast ball (146 k p h), L B W shout reviewed via D R S, 1st innings!'
  );

  const spinFormatted = formatSpokenCommentary('Ravichandran Ashwin fires carrom ball (9° spin)');
  assert.equal(spinFormatted, 'Ravichandran Ashwin fires carrom ball (9 degrees of spin)');
});

test('buildCommentaryCue assigns high urgency and broadcast excitement for wickets, sixes, fours, and milestones', () => {
  const wicketCue = buildCommentaryCue({
    text: 'CLEAN BOWLED! Bumrah shatters the stumps!',
    isWicket: true,
    outcomeSymbol: 'W',
  });
  assert.equal(wicketCue.priority, 'high');
  assert.equal(wicketCue.excitement, 'wicket');
  assert.ok(wicketCue.pitch > 1.05);

  const sixCue = buildCommentaryCue({
    text: 'Rohit Sharma launches it into orbit for SIX!',
    isBoundary: true,
    outcomeSymbol: '6',
  });
  assert.equal(sixCue.priority, 'high');
  assert.equal(sixCue.excitement, 'six');
  assert.ok(sixCue.rate > 1.05);

  const fourCue = buildCommentaryCue({
    text: 'Silky cover drive for FOUR!',
    isBoundary: true,
    outcomeSymbol: '4',
  });
  assert.equal(fourCue.priority, 'high');
  assert.equal(fourCue.excitement, 'four');

  const dotCue = buildCommentaryCue({
    text: 'Solid forward defence — dot ball.',
    isWicket: false,
    isBoundary: false,
    outcomeSymbol: '0',
  });
  assert.equal(dotCue.priority, 'normal');
  assert.equal(dotCue.excitement, 'normal');
});

test('selectPreferredEnglishVoice prefers natural cricket-broadcast English voices', () => {
  const voices = [
    { name: 'French Default', lang: 'fr-FR', default: true },
    { name: 'English US Standard', lang: 'en-US', default: false },
    { name: 'Google UK English Male', lang: 'en-GB', default: false },
    { name: 'Microsoft Libby Online (Natural) - English (United Kingdom)', lang: 'en-GB', default: false },
  ];

  const chosen = selectPreferredEnglishVoice(voices);
  assert.ok(chosen);
  assert.equal(chosen.lang, 'en-GB');
  assert.ok(chosen.name.includes('Natural'));

  assert.equal(selectPreferredEnglishVoice([]), null);
});

test('shouldSpeakCommentaryEntry guards mute, disabled voice, pause, menu screens, and duplicate IDs', () => {
  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: true,
      muted: false,
      isPaused: false,
      screen: 'playing',
      entryId: 5,
      lastSpokenEntryId: 4,
    }),
    true
  );

  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: false,
      muted: false,
      isPaused: false,
      screen: 'playing',
      entryId: 5,
      lastSpokenEntryId: 4,
    }),
    false
  );

  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: true,
      muted: true,
      isPaused: false,
      screen: 'playing',
      entryId: 5,
      lastSpokenEntryId: 4,
    }),
    false
  );

  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: true,
      muted: false,
      isPaused: true,
      screen: 'playing',
      entryId: 5,
      lastSpokenEntryId: 4,
    }),
    false
  );

  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: true,
      muted: false,
      isPaused: false,
      screen: 'menu',
      entryId: 5,
      lastSpokenEntryId: 4,
    }),
    false
  );

  assert.equal(
    shouldSpeakCommentaryEntry({
      enabled: true,
      muted: false,
      isPaused: false,
      screen: 'playing',
      entryId: 5,
      lastSpokenEntryId: 5,
    }),
    false
  );
});
