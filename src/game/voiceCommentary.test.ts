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

test('Hindi commentary cue formatting, voice selection, and Hinglish fallback work reliably', async () => {
  const {
    resolveSpeechPayload,
    selectPreferredHindiVoice,
    selectPreferredVoice,
  } = await import('./voiceCommentary');

  const formattedHi = formatSpokenCommentary('145 किमी/घंटा · LBW पर DRS रिव्यू (8° स्पिन)', 'hi');
  assert.ok(formattedHi.includes('किलोमीटर प्रति घंटा'));
  assert.ok(formattedHi.includes('एल बी डब्ल्यू'));
  assert.ok(formattedHi.includes('डी आर एस'));
  assert.ok(formattedHi.includes('8 डिग्री स्पिन'));

  const voicesWithHindi = [
    { name: 'Google US English', lang: 'en-US', default: true },
    { name: 'Google हिन्दी', lang: 'hi-IN', default: false },
    { name: 'Microsoft Swara Online (Natural) - Hindi (India)', lang: 'hi-IN', default: false },
  ];
  const hiVoice = selectPreferredHindiVoice(voicesWithHindi);
  assert.ok(hiVoice);
  assert.equal(hiVoice.lang, 'hi-IN');
  assert.ok(hiVoice.name.includes('Natural'));
  assert.equal(selectPreferredVoice(voicesWithHindi, 'hi')?.lang, 'hi-IN');

  const hiCue = buildCommentaryCue({
    text: 'Rohit Sharma hits SIX!',
    textHi: 'रोहित शर्मा ने शानदार छक्का जड़ दिया!',
    textHinglish: 'Rohit Sharma ne shaandaar chhakka jad diya!',
    language: 'hi',
    isBoundary: true,
    outcomeSymbol: '6',
  });

  const payloadNative = resolveSpeechPayload(hiCue, voicesWithHindi);
  assert.equal(payloadNative.lang, 'hi-IN');
  assert.ok(payloadNative.text.includes('छक्का'));

  const englishOnlyVoices = [
    { name: 'English India', lang: 'en-IN', default: false },
    { name: 'English US', lang: 'en-US', default: true },
  ];
  const payloadFallback = resolveSpeechPayload(hiCue, englishOnlyVoices);
  assert.equal(payloadFallback.lang, 'en-IN');
  assert.ok(payloadFallback.text.includes('chhakka'));
});
