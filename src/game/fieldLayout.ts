export interface FieldGeometryInput {
  width: number;
  height: number;
  headerBottom: number;
  footerTop: number;
}

export interface FieldGeometry {
  isShortLandscape: boolean;
  isPortrait: boolean;
  isMobile: boolean;
  topSafe: number;
  bottomSafe: number;
  availH: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  pitchW: number;
  pitchH: number;
  pitchX: number;
  pitchY: number;
  topCreaseY: number;
  botCreaseY: number;
  bowlerRunupMaxOffset: number;
  keeperOffset: number;
  playerScale: number;
}

export function computeFieldGeometry({
  width,
  height,
  headerBottom,
  footerTop,
}: FieldGeometryInput): FieldGeometry {
  const safeWidth = Math.max(240, width);
  const safeHeight = Math.max(240, height);
  const isShortLandscape = safeHeight <= 520 && safeWidth > safeHeight;
  const isPortrait = safeHeight > safeWidth;
  const isMobile = safeWidth < 640 && !isShortLandscape;
  const isTabletOrSmallerPortrait = isPortrait && safeWidth < 768;

  // Keep enough top margin for the single-line over-tracker row.
  // On < md portrait, batter/partnership cards are docked inside the footer (not floating over the field),
  // so bottomPad stays sleek and gives maximum clear room to the pitch and wicketkeeper.
  const topPad = isShortLandscape ? 24 : isTabletOrSmallerPortrait ? 34 : 36;
  const bottomPad = isShortLandscape ? 22 : isTabletOrSmallerPortrait ? 12 : 36;

  const clampedHeader = Math.max(0, Math.min(safeHeight * 0.45, headerBottom));
  const clampedFooter = Math.max(clampedHeader + 96, Math.min(safeHeight, footerTop));

  const topSafe = clampedHeader + topPad;
  const bottomSafe = Math.max(0, safeHeight - clampedFooter) + bottomPad;

  // Never clamp availH larger than the real gap between topSafe and footer - bottomPad!
  const availH = Math.max(88, safeHeight - topSafe - bottomSafe);
  const cx = safeWidth * 0.5;
  const cy = topSafe + availH * 0.5;

  const rx = isShortLandscape
    ? Math.min(safeWidth * 0.42, availH * 1.48)
    : isPortrait
    ? Math.min(safeWidth * 0.46, availH * 0.88)
    : Math.min(safeWidth * 0.43, availH * 0.92);

  const ry = isShortLandscape
    ? Math.min(availH * 0.44, rx * 0.52)
    : isPortrait
    ? Math.min(availH * 0.46, rx * (isMobile ? 0.94 : 0.86))
    : Math.min(availH * 0.46, rx * 0.58);

  const pitchW = Math.max(isShortLandscape ? 18 : 24, rx * 0.14);
  const pitchH = isShortLandscape
    ? Math.max(66, Math.min(ry * 1.05, availH * 0.6))
    : Math.max(88, Math.min(ry * 1.12, availH * 0.62));

  const pitchX = cx - pitchW / 2;
  const pitchY = cy - pitchH / 2;
  const topCreaseY = pitchY + pitchH * 0.14;
  const botCreaseY = pitchY + pitchH * 0.86;

  // Scale bowler run-up & wicketkeeper offsets proportionally to pitch height so players
  // always remain strictly inside the clear stadium viewport without slipping under HUD bars.
  const bowlerRunupMaxOffset = Math.min(26, Math.max(14, pitchH * 0.18));
  const keeperOffset = Math.min(32, Math.max(16, pitchH * 0.21));

  // Crisp player scale tuned for readability on mobile while staying balanced on laptop/desktop
  const rawScale = isShortLandscape
    ? Math.max(0.86, Math.min(1.05, availH / 165))
    : isMobile
    ? Math.max(1.02, Math.min(1.22, availH / 205))
    : Math.max(1.05, Math.min(1.3, availH / 340));

  return {
    isShortLandscape,
    isPortrait,
    isMobile,
    topSafe,
    bottomSafe,
    availH,
    cx,
    cy,
    rx,
    ry,
    pitchW,
    pitchH,
    pitchX,
    pitchY,
    topCreaseY,
    botCreaseY,
    bowlerRunupMaxOffset,
    keeperOffset,
    playerScale: Number(rawScale.toFixed(3)),
  };
}
