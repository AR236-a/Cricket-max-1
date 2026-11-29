import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFieldGeometry } from './fieldLayout';

test('computeFieldGeometry keeps bowler, batters, and keeper strictly inside clear viewport gap on mobile portrait', () => {
  // Compact phone (360x780) while bowling controls are open
  const geom = computeFieldGeometry({
    width: 360,
    height: 780,
    headerBottom: 98,
    footerTop: 430,
  });

  const bowlerTopY = geom.topCreaseY - geom.bowlerRunupMaxOffset - 16 * geom.playerScale;
  const keeperBottomY = geom.botCreaseY + geom.keeperOffset + 12 * geom.playerScale;

  assert.ok(geom.isMobile);
  assert.ok(geom.isPortrait);
  assert.ok(geom.availH >= 260, `Expected spacious mobile playfield availH, got ${geom.availH}`);
  assert.ok(
    bowlerTopY >= geom.topSafe - 8,
    `Bowler (${bowlerTopY}) should stay below topSafe (${geom.topSafe})`
  );
  assert.ok(
    keeperBottomY <= 430 - 4,
    `Keeper (${keeperBottomY}) should stay above footerTop (430)`
  );
  assert.ok(geom.playerScale >= 1.0, `Expected crisp player scale >= 1.0 on mobile, got ${geom.playerScale}`);
});

test('computeFieldGeometry fits pitch and players cleanly on short mobile landscape and desktop', () => {
  const landscape = computeFieldGeometry({
    width: 844,
    height: 390,
    headerBottom: 40,
    footerTop: 235,
  });
  assert.ok(landscape.isShortLandscape);
  assert.ok(landscape.topCreaseY - landscape.bowlerRunupMaxOffset > 40);
  assert.ok(landscape.botCreaseY + landscape.keeperOffset < 235);

  const desktop = computeFieldGeometry({
    width: 1440,
    height: 900,
    headerBottom: 66,
    footerTop: 680,
  });
  assert.equal(desktop.isMobile, false);
  assert.ok(desktop.topCreaseY - desktop.bowlerRunupMaxOffset > 66);
  assert.ok(desktop.botCreaseY + desktop.keeperOffset < 680);
});
