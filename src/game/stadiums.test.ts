import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialMatchState } from './cricketEngine';
import { parseMatchSession, serializeMatchSession } from './matchStorage';
import {
  filterStadiumsByRegion,
  getDefaultStadiumIdForTeam,
  getStadiumById,
  resolveStadiumFromVenue,
  WORLD_STADIUMS,
} from './stadiums';

test('WORLD_STADIUMS includes iconic grounds across all 5 global regions', () => {
  const regions = new Set(WORLD_STADIUMS.map((s) => s.region));
  assert.ok(regions.has('asia'));
  assert.ok(regions.has('europe'));
  assert.ok(regions.has('oceania'));
  assert.ok(regions.has('africa'));
  assert.ok(regions.has('americas'));
  assert.ok(WORLD_STADIUMS.length >= 12);

  assert.equal(filterStadiumsByRegion('all').length, WORLD_STADIUMS.length);
  assert.ok(filterStadiumsByRegion('asia').some((s) => s.id === 'eden_gardens'));
  assert.ok(filterStadiumsByRegion('europe').some((s) => s.id === 'lords'));
  assert.ok(filterStadiumsByRegion('oceania').some((s) => s.id === 'mcg'));
  assert.ok(filterStadiumsByRegion('africa').some((s) => s.id === 'newlands'));
  assert.ok(filterStadiumsByRegion('americas').some((s) => s.id === 'kensington_oval'));
});

test('resolveStadiumFromVenue and getDefaultStadiumIdForTeam map venues accurately', () => {
  assert.equal(resolveStadiumFromVenue("Lord's, London"), 'lords');
  assert.equal(resolveStadiumFromVenue('MCG, Melbourne'), 'mcg');
  assert.equal(resolveStadiumFromVenue('Eden Gardens, Kolkata'), 'eden_gardens');
  assert.equal(resolveStadiumFromVenue('Newlands, Cape Town'), 'newlands');
  assert.equal(resolveStadiumFromVenue('Galle International Stadium'), 'galle');
  assert.equal(resolveStadiumFromVenue('The Oval, London'), 'the_oval');
  assert.equal(resolveStadiumFromVenue(undefined, 'nz'), 'basin_reserve');
  assert.equal(getDefaultStadiumIdForTeam('ind'), 'wankhede');
  assert.equal(getStadiumById('mcg').city, 'Melbourne');
});

test('createInitialMatchState and matchStorage persist selected stadiumId', () => {
  const match = createInitialMatchState({
    mode: 'ai',
    format: 'limited',
    stadiumId: 'newlands',
    pitchCondition: 'green',
    difficulty: 'medium',
    homeTeamId: 'ind',
    awayTeamId: 'sa',
    totalOvers: 10,
    homeBatsFirst: true,
  });

  assert.equal(match.stadiumId, 'newlands');
  assert.ok(match.commentaryLog[0]?.text.includes('Newlands Cricket Ground'));
  assert.ok(match.commentaryLog[0]?.textHi?.includes('Newlands Cricket Ground'));

  const serialized = serializeMatchSession({
    version: 1,
    screen: 'playing',
    autoResumeOnLoad: true,
    savedAt: Date.now(),
    selectedDeliveryType: 'fast',
    selectedDeliveryLength: 'good',
    match,
  });
  const parsed = parseMatchSession(serialized);
  assert.ok(parsed);
  assert.equal(parsed.match.stadiumId, 'newlands');
});
