import { computePlayerOfTheMatch } from './awards';
import { getBattingHand, getTeamById } from './teams';
import {
  BattingHand,
  InningsState,
  MatchState,
  WagonWheelFilter,
  WagonWheelShotRecord,
  WagonWheelSide,
  WagonWheelZoneId,
} from './types';

export interface WagonWheelZoneMeta {
  id: WagonWheelZoneId;
  label: string;
  shortLabel: string;
  side: WagonWheelSide;
  canonicalStartDeg: number;
  canonicalEndDeg: number;
}

export const WAGON_WHEEL_ZONES: WagonWheelZoneMeta[] = [
  {
    id: 'long_off',
    label: 'Long-Off',
    shortLabel: 'L-Off',
    side: 'off',
    canonicalStartDeg: -45,
    canonicalEndDeg: 0,
  },
  {
    id: 'cover',
    label: 'Cover',
    shortLabel: 'Cover',
    side: 'off',
    canonicalStartDeg: -90,
    canonicalEndDeg: -45,
  },
  {
    id: 'point',
    label: 'Point',
    shortLabel: 'Point',
    side: 'off',
    canonicalStartDeg: -135,
    canonicalEndDeg: -90,
  },
  {
    id: 'third_man',
    label: 'Third Man',
    shortLabel: '3rd Man',
    side: 'off',
    canonicalStartDeg: -180,
    canonicalEndDeg: -135,
  },
  {
    id: 'long_on',
    label: 'Long-On',
    shortLabel: 'L-On',
    side: 'leg',
    canonicalStartDeg: 0,
    canonicalEndDeg: 45,
  },
  {
    id: 'mid_wicket',
    label: 'Mid-Wicket',
    shortLabel: 'Mid-Wkt',
    side: 'leg',
    canonicalStartDeg: 45,
    canonicalEndDeg: 90,
  },
  {
    id: 'square_leg',
    label: 'Square Leg',
    shortLabel: 'Sq Leg',
    side: 'leg',
    canonicalStartDeg: 90,
    canonicalEndDeg: 135,
  },
  {
    id: 'fine_leg',
    label: 'Fine Leg',
    shortLabel: 'Fine Leg',
    side: 'leg',
    canonicalStartDeg: 135,
    canonicalEndDeg: 180,
  },
];

export interface WagonWheelZoneArc extends WagonWheelZoneMeta {
  startAngle: number; // d3.arc angle in radians (0 = 12 o'clock, clockwise positive)
  endAngle: number;
  midAngle: number;
}

export interface WagonWheelPoint {
  x: number;
  y: number;
  d3AngleRad: number;
  svgAngleRad: number;
  normalizedDistance: number;
  pixelRadius: number;
}

export interface WagonWheelBatterOption {
  key: string; // `${teamId}:${playerName}`
  playerName: string;
  teamId: string;
  teamCode: string;
  battingHand: BattingHand;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOut: boolean;
  isPotm: boolean;
  shots: WagonWheelShotRecord[];
}

export interface WagonWheelZoneTotal {
  zoneId: WagonWheelZoneId;
  zoneLabel: string;
  shortLabel: string;
  side: WagonWheelSide;
  runs: number;
  shotCount: number;
  fours: number;
  sixes: number;
  pct: number;
}

export interface WagonWheelSummary {
  totalRuns: number;
  shotCount: number;
  ones: number;
  twos: number;
  threes: number;
  fours: number;
  sixes: number;
  boundaryRuns: number;
  boundaryPct: number;
  offSideRuns: number;
  legSideRuns: number;
  offSidePct: number;
  legSidePct: number;
  avgDistancePct: number;
  maxDistancePct: number;
  topZone: WagonWheelZoneTotal | null;
  zoneTotals: WagonWheelZoneTotal[];
}

export function normalizeAngleRad(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

export function resolveWagonWheelZone(hitAngleRad: number): {
  zoneId: WagonWheelZoneId;
  zoneLabel: string;
  shortLabel: string;
  side: WagonWheelSide;
} {
  const norm = normalizeAngleRad(hitAngleRad);
  const deg = (norm * 180) / Math.PI;

  let zoneId: WagonWheelZoneId;
  if (deg >= -45 && deg < 0) zoneId = 'long_off';
  else if (deg >= -90 && deg < -45) zoneId = 'cover';
  else if (deg >= -135 && deg < -90) zoneId = 'point';
  else if (deg < -135) zoneId = 'third_man';
  else if (deg >= 0 && deg < 45) zoneId = 'long_on';
  else if (deg >= 45 && deg < 90) zoneId = 'mid_wicket';
  else if (deg >= 90 && deg < 135) zoneId = 'square_leg';
  else zoneId = 'fine_leg';

  const meta = WAGON_WHEEL_ZONES.find((z) => z.id === zoneId) ?? WAGON_WHEEL_ZONES[0];
  return {
    zoneId: meta.id,
    zoneLabel: meta.label,
    shortLabel: meta.shortLabel,
    side: meta.side,
  };
}

export function getDisplayAngleRad(hitAngleRad: number, battingHand: BattingHand): number {
  const norm = normalizeAngleRad(hitAngleRad);
  return battingHand === 'left' ? -norm : norm;
}

export function getWagonWheelSectorArcs(battingHand: BattingHand): WagonWheelZoneArc[] {
  const degToRad = Math.PI / 180;
  return WAGON_WHEEL_ZONES.map((z) => {
    if (battingHand === 'left') {
      const startAngle = -z.canonicalEndDeg * degToRad;
      const endAngle = -z.canonicalStartDeg * degToRad;
      return {
        ...z,
        startAngle,
        endAngle,
        midAngle: (startAngle + endAngle) / 2,
      };
    }
    const startAngle = z.canonicalStartDeg * degToRad;
    const endAngle = z.canonicalEndDeg * degToRad;
    return {
      ...z,
      startAngle,
      endAngle,
      midAngle: (startAngle + endAngle) / 2,
    };
  });
}

export function normalizeShotDistanceFactor(params: {
  hitDistanceFactor: number;
  runs: number;
  isBoundarySix: boolean;
  isBoundaryFour: boolean;
}): number {
  const raw = Number.isFinite(params.hitDistanceFactor) ? params.hitDistanceFactor : 0.4;
  if (params.isBoundarySix || params.runs >= 6) {
    return Math.max(1.04, Math.min(1.12, raw));
  }
  if (params.isBoundaryFour || params.runs === 4) {
    return Math.max(0.92, Math.min(0.99, raw));
  }
  if (params.runs === 3) {
    return Math.max(0.64, Math.min(0.84, raw));
  }
  if (params.runs === 2) {
    return Math.max(0.46, Math.min(0.66, raw));
  }
  return Math.max(0.28, Math.min(0.48, raw));
}

export function projectWagonWheelPoint(params: {
  hitAngleRad: number;
  hitDistanceFactor: number;
  runs: number;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  battingHand: BattingHand;
  boundaryRadiusPx: number;
  originX?: number;
  originY?: number;
}): WagonWheelPoint {
  const d3AngleRad = getDisplayAngleRad(params.hitAngleRad, params.battingHand);
  const svgAngleRad = -Math.PI / 2 + d3AngleRad;
  const normalizedDistance = normalizeShotDistanceFactor({
    hitDistanceFactor: params.hitDistanceFactor,
    runs: params.runs,
    isBoundarySix: params.isBoundarySix,
    isBoundaryFour: params.isBoundaryFour,
  });
  const pixelRadius = normalizedDistance * params.boundaryRadiusPx;
  const ox = params.originX ?? 0;
  const oy = params.originY ?? 0;
  return {
    x: Number((ox + Math.sin(d3AngleRad) * pixelRadius).toFixed(2)),
    y: Number((oy - Math.cos(d3AngleRad) * pixelRadius).toFixed(2)),
    d3AngleRad,
    svgAngleRad,
    normalizedDistance,
    pixelRadius,
  };
}

export function filterWagonWheelShots(
  shots: WagonWheelShotRecord[],
  filter: WagonWheelFilter
): WagonWheelShotRecord[] {
  if (filter === 'boundaries') {
    return shots.filter((s) => s.isBoundaryFour || s.isBoundarySix || s.runs === 4 || s.runs === 6);
  }
  if (filter === 'rotation') {
    return shots.filter((s) => s.runs > 0 && s.runs < 4 && !s.isBoundaryFour && !s.isBoundarySix);
  }
  return shots;
}

export function summarizeWagonWheelShots(shots: WagonWheelShotRecord[]): WagonWheelSummary {
  const zoneBuckets: Record<
    WagonWheelZoneId,
    { runs: number; shotCount: number; fours: number; sixes: number }
  > = {
    long_off: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    cover: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    point: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    third_man: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    long_on: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    mid_wicket: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    square_leg: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
    fine_leg: { runs: 0, shotCount: 0, fours: 0, sixes: 0 },
  };

  let totalRuns = 0;
  let ones = 0;
  let twos = 0;
  let threes = 0;
  let fours = 0;
  let sixes = 0;
  let boundaryRuns = 0;
  let offSideRuns = 0;
  let legSideRuns = 0;
  let distSum = 0;
  let maxDist = 0;

  for (const s of shots) {
    totalRuns += s.runs;
    if (s.runs === 1) ones += 1;
    else if (s.runs === 2) twos += 1;
    else if (s.runs === 3) threes += 1;
    else if (s.runs === 4 || s.isBoundaryFour) {
      fours += 1;
      boundaryRuns += 4;
    } else if (s.runs === 6 || s.isBoundarySix) {
      sixes += 1;
      boundaryRuns += 6;
    }

    if (s.side === 'off') offSideRuns += s.runs;
    else legSideRuns += s.runs;

    const normDist = normalizeShotDistanceFactor({
      hitDistanceFactor: s.hitDistanceFactor,
      runs: s.runs,
      isBoundarySix: s.isBoundarySix,
      isBoundaryFour: s.isBoundaryFour,
    });
    distSum += normDist;
    if (normDist > maxDist) maxDist = normDist;

    const bucket = zoneBuckets[s.zoneId];
    if (bucket) {
      bucket.runs += s.runs;
      bucket.shotCount += 1;
      if (s.runs === 4 || s.isBoundaryFour) bucket.fours += 1;
      if (s.runs === 6 || s.isBoundarySix) bucket.sixes += 1;
    }
  }

  const zoneTotals: WagonWheelZoneTotal[] = WAGON_WHEEL_ZONES.map((meta) => {
    const b = zoneBuckets[meta.id];
    return {
      zoneId: meta.id,
      zoneLabel: meta.label,
      shortLabel: meta.shortLabel,
      side: meta.side,
      runs: b.runs,
      shotCount: b.shotCount,
      fours: b.fours,
      sixes: b.sixes,
      pct: totalRuns > 0 ? Math.round((b.runs / totalRuns) * 100) : 0,
    };
  }).sort((a, b) => {
    if (b.runs !== a.runs) return b.runs - a.runs;
    return b.shotCount - a.shotCount;
  });

  const topZone = zoneTotals.find((z) => z.runs > 0) ?? null;

  return {
    totalRuns,
    shotCount: shots.length,
    ones,
    twos,
    threes,
    fours,
    sixes,
    boundaryRuns,
    boundaryPct: totalRuns > 0 ? Math.round((boundaryRuns / totalRuns) * 100) : 0,
    offSideRuns,
    legSideRuns,
    offSidePct: totalRuns > 0 ? Math.round((offSideRuns / totalRuns) * 100) : 0,
    legSidePct: totalRuns > 0 ? Math.round((legSideRuns / totalRuns) * 100) : 0,
    avgDistancePct: shots.length > 0 ? Math.round((distSum / shots.length) * 100) : 0,
    maxDistancePct: shots.length > 0 ? Math.round(maxDist * 100) : 0,
    topZone,
    zoneTotals,
  };
}

export function getBatterWagonWheelOptions(match: MatchState): WagonWheelBatterOption[] {
  const teamCtx = { format: match.format, totalOvers: match.totalOvers };
  const potm = computePlayerOfTheMatch(match);
  const potmKey = potm ? `${potm.teamId}:${potm.playerName}` : null;

  const map = new Map<string, WagonWheelBatterOption>();
  const inningsList: Array<InningsState | null> = [
    match.innings1,
    match.innings2,
    match.innings3,
    match.innings4,
  ];

  for (const inn of inningsList) {
    if (!inn) continue;
    const team = getTeamById(inn.battingTeamId, teamCtx);
    const innShots = inn.wagonWheelShots ?? [];

    for (let idx = 0; idx < inn.batters.length; idx += 1) {
      const batter = inn.batters[idx];
      if (batter.balls === 0 && batter.runs === 0 && !batter.out) continue;

      const key = `${inn.battingTeamId}:${batter.name}`;
      const batterShots = innShots.filter(
        (s) => s.batterName === batter.name || (s.batterIndex === idx && s.batterName === batter.name)
      );

      const existing = map.get(key);
      if (existing) {
        existing.runs += batter.runs;
        existing.balls += batter.balls;
        existing.fours += batter.fours;
        existing.sixes += batter.sixes;
        if (!batter.out) existing.notOut = true;
        existing.shots = [...existing.shots, ...batterShots];
      } else {
        map.set(key, {
          key,
          playerName: batter.name,
          teamId: inn.battingTeamId,
          teamCode: team.code,
          battingHand: getBattingHand(batter.name),
          runs: batter.runs,
          balls: batter.balls,
          fours: batter.fours,
          sixes: batter.sixes,
          notOut: !batter.out,
          isPotm: key === potmKey,
          shots: [...batterShots],
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.shots.length > 0 && a.shots.length === 0) return 1;
    if (a.shots.length > 0 && b.shots.length === 0) return -1;
    if (b.runs !== a.runs) return b.runs - a.runs;
    const bBound = b.fours + b.sixes;
    const aBound = a.fours + a.sixes;
    if (bBound !== aBound) return bBound - aBound;
    return a.balls - b.balls;
  });
}
