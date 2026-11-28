import React, { useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { ChevronLeft, ChevronRight, Compass, Crosshair } from 'lucide-react';
import { SHOT_META } from '../game/cricketEngine';
import { MatchState, WagonWheelFilter, WagonWheelShotRecord } from '../game/types';
import {
  filterWagonWheelShots,
  getBatterWagonWheelOptions,
  getWagonWheelSectorArcs,
  projectWagonWheelPoint,
  summarizeWagonWheelShots,
  WagonWheelPoint,
} from '../game/wagonWheel';

interface WagonWheelChartProps {
  match: MatchState;
}

const RUN_COLOR_MAP: Record<number, string> = {
  1: '#e2e8f0',
  2: '#a78bfa',
  3: '#34d399',
  4: '#22d3ee',
  6: '#facc15',
};

function getShotStrokeColor(shot: WagonWheelShotRecord): string {
  if (shot.isBoundarySix || shot.runs >= 6) return RUN_COLOR_MAP[6];
  if (shot.isBoundaryFour || shot.runs === 4) return RUN_COLOR_MAP[4];
  return RUN_COLOR_MAP[shot.runs] ?? '#cbd5e1';
}

function getShotStrokeWidth(shot: WagonWheelShotRecord, isSelected: boolean): number {
  const base =
    shot.isBoundarySix || shot.runs >= 6
      ? 2.5
      : shot.isBoundaryFour || shot.runs === 4
      ? 2.1
      : shot.runs === 3
      ? 1.7
      : shot.runs === 2
      ? 1.45
      : 1.25;
  return isSelected ? base + 1.4 : base;
}

export const WagonWheelChart: React.FC<WagonWheelChartProps> = ({ match }) => {
  const batterOptions = useMemo(() => getBatterWagonWheelOptions(match), [match]);
  const [selectedBatterKey, setSelectedBatterKey] = useState<string>(
    () => batterOptions[0]?.key ?? ''
  );
  const [filter, setFilter] = useState<WagonWheelFilter>('all');
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);

  useEffect(() => {
    if (batterOptions.length === 0) {
      setSelectedBatterKey('');
      return;
    }
    if (!batterOptions.some((b) => b.key === selectedBatterKey)) {
      setSelectedBatterKey(batterOptions[0].key);
    }
  }, [batterOptions, selectedBatterKey]);

  const activeBatterIdx = useMemo(() => {
    const idx = batterOptions.findIndex((b) => b.key === selectedBatterKey);
    return idx >= 0 ? idx : 0;
  }, [batterOptions, selectedBatterKey]);

  const activeBatter = batterOptions[activeBatterIdx] ?? null;
  const battingHand = activeBatter?.battingHand ?? 'right';

  const visibleShots = useMemo(
    () => (activeBatter ? filterWagonWheelShots(activeBatter.shots, filter) : []),
    [activeBatter, filter]
  );

  const summary = useMemo(() => summarizeWagonWheelShots(visibleShots), [visibleShots]);

  useEffect(() => {
    setSelectedShotId(null);
  }, [selectedBatterKey, filter]);

  const SVG_SIZE = 320;
  const CX = 160;
  const CY = 160;
  const BOUNDARY_R = 104;

  const {
    sectorPaths,
    outfieldRingPath,
    innerRingPath,
    midRingPath,
    rayItems,
    maxZoneRuns,
    zoneHeatScale,
  } = useMemo(() => {
    const sectors = getWagonWheelSectorArcs(battingHand);
    const zoneRunLookup = new Map(summary.zoneTotals.map((z) => [z.zoneId, z.runs]));
    const maxZR = Math.max(1, d3.max(summary.zoneTotals, (z) => z.runs) ?? 1);
    const heatScale = d3.scaleLinear<number>().domain([0, maxZR]).range([0.04, 0.28]);

    const sectorArcGen = d3
      .arc<{ startAngle: number; endAngle: number }>()
      .innerRadius(12)
      .outerRadius(BOUNDARY_R);

    const ringGen = d3.arc<{ inner: number; outer: number }>();

    const outfieldPath =
      ringGen({
        innerRadius: BOUNDARY_R - 1.5,
        outerRadius: BOUNDARY_R + 1.5,
        startAngle: 0,
        endAngle: Math.PI * 2,
      } as unknown as { inner: number; outer: number } & d3.DefaultArcObject) ?? '';

    const midPath =
      ringGen({
        innerRadius: BOUNDARY_R * 0.72,
        outerRadius: BOUNDARY_R * 0.72 + 0.8,
        startAngle: 0,
        endAngle: Math.PI * 2,
      } as unknown as { inner: number; outer: number } & d3.DefaultArcObject) ?? '';

    const innerPath =
      ringGen({
        innerRadius: BOUNDARY_R * 0.46,
        outerRadius: BOUNDARY_R * 0.46 + 0.9,
        startAngle: 0,
        endAngle: Math.PI * 2,
      } as unknown as { inner: number; outer: number } & d3.DefaultArcObject) ?? '';

    const distanceScale = d3
      .scaleLinear()
      .domain([0, 1.12])
      .range([0, BOUNDARY_R * 1.12]);

    const lineGen = d3
      .line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1]);

    const builtSectors = sectors.map((sec) => {
      const zoneRuns = zoneRunLookup.get(sec.id) ?? 0;
      const dPath =
        sectorArcGen({
          startAngle: sec.startAngle,
          endAngle: sec.endAngle,
        }) ?? '';
      const labelR = BOUNDARY_R + 22;
      const lx = Math.sin(sec.midAngle) * labelR;
      const ly = -Math.cos(sec.midAngle) * labelR;
      const divX = Math.sin(sec.startAngle) * BOUNDARY_R;
      const divY = -Math.cos(sec.startAngle) * BOUNDARY_R;

      return {
        ...sec,
        zoneRuns,
        fillOpacity: zoneRuns > 0 ? heatScale(zoneRuns) : 0.03,
        path: dPath,
        labelX: Number(lx.toFixed(2)),
        labelY: Number(ly.toFixed(2)),
        divX: Number(divX.toFixed(2)),
        divY: Number(divY.toFixed(2)),
      };
    });

    const rays: Array<{
      uid: string;
      shot: WagonWheelShotRecord;
      point: WagonWheelPoint;
      linePath: string;
      color: string;
      scaledR: number;
    }> = visibleShots.map((shot, idx) => {
      const point = projectWagonWheelPoint({
        hitAngleRad: shot.hitAngleRad,
        hitDistanceFactor: shot.hitDistanceFactor,
        runs: shot.runs,
        isBoundaryFour: shot.isBoundaryFour,
        isBoundarySix: shot.isBoundarySix,
        battingHand,
        boundaryRadiusPx: BOUNDARY_R,
        originX: 0,
        originY: 0,
      });
      const scaledR = distanceScale(point.normalizedDistance);
      const px = Number((Math.sin(point.d3AngleRad) * scaledR).toFixed(2));
      const py = Number((-Math.cos(point.d3AngleRad) * scaledR).toFixed(2));
      const uid = `${shot.id}-${shot.overBall}-${idx}`;
      return {
        uid,
        shot,
        point: { ...point, x: px, y: py },
        linePath: lineGen([
          [0, 0],
          [px, py],
        ]) ?? '',
        color: getShotStrokeColor(shot),
        scaledR,
      };
    });

    return {
      sectorPaths: builtSectors,
      outfieldRingPath: outfieldPath,
      midRingPath: midPath,
      innerRingPath: innerPath,
      rayItems: rays,
      maxZoneRuns: maxZR,
      zoneHeatScale: heatScale,
    };
  }, [battingHand, summary.zoneTotals, visibleShots]);

  const selectedRay =
    rayItems.find((r) => r.uid === selectedShotId) ??
    [...rayItems].sort((a, b) => b.shot.runs - a.shot.runs)[0] ??
    null;

  const zoneBarScale = useMemo(
    () => d3.scaleLinear().domain([0, maxZoneRuns]).range([0, 100]),
    [maxZoneRuns]
  );

  const topZones = useMemo(
    () => summary.zoneTotals.filter((z) => z.runs > 0).slice(0, 3),
    [summary.zoneTotals]
  );

  const handleStepBatter = (delta: -1 | 1) => {
    if (batterOptions.length <= 1) return;
    const nextIdx = (activeBatterIdx + delta + batterOptions.length) % batterOptions.length;
    setSelectedBatterKey(batterOptions[nextIdx].key);
  };

  return (
    <section
      data-testid="wagon-wheel-card"
      aria-label="Batter Wagon Wheel"
      className="rounded-xl bg-[#070f24] border border-cyan-500/35 p-3.5 sm:p-4 land:p-2.5 text-left space-y-2.5 land:space-y-1.5"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Compass className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base land:text-xs font-bold tracking-wider uppercase text-cyan-200 truncate">
            Wagon Wheel
          </h3>
        </div>
        {activeBatter && (
          <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-[#0e1d3f] border border-cyan-500/40 text-cyan-200 font-bold uppercase">
              {activeBatter.battingHand === 'left' ? 'LHB' : 'RHB'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/50 text-amber-300 font-bold">
              {activeBatter.runs}
              {activeBatter.notOut && activeBatter.balls > 0 ? '*' : ''} ({activeBatter.balls})
            </span>
          </div>
        )}
      </div>

      {/* Batter Switcher */}
      {batterOptions.length > 0 && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="wagon-wheel-prev-batter"
            aria-label="Previous batter"
            disabled={batterOptions.length <= 1}
            onClick={() => handleStepBatter(-1)}
            className="p-1.5 land:p-1 rounded-md bg-[#0d1936] border border-slate-700 hover:border-cyan-400/70 disabled:opacity-40 text-slate-200 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <select
            data-testid="wagon-wheel-batter-select"
            aria-label="Select batter for wagon wheel"
            value={activeBatter?.key ?? ''}
            onChange={(e) => setSelectedBatterKey(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1.5 land:py-1 rounded-md bg-[#0c1a3a] border border-cyan-500/35 text-xs land:text-[11px] font-semibold text-white focus:outline-none focus:border-cyan-300 cursor-pointer"
          >
            {batterOptions.map((opt) => (
              <option key={opt.key} value={opt.key} className="bg-[#070f24] text-white">
                {opt.playerName} ({opt.teamCode}) · {opt.runs}
                {opt.notOut && opt.balls > 0 ? '*' : ''}({opt.balls}) · {opt.fours}×4 {opt.sixes}×6
                {opt.isPotm ? ' ★' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="wagon-wheel-next-batter"
            aria-label="Next batter"
            disabled={batterOptions.length <= 1}
            onClick={() => handleStepBatter(1)}
            className="p-1.5 land:p-1 rounded-md bg-[#0d1936] border border-slate-700 hover:border-cyan-400/70 disabled:opacity-40 text-slate-200 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Shot Filters */}
      <div
        role="group"
        aria-label="Filter wagon wheel shots"
        className="grid grid-cols-3 gap-1.5 font-mono-num text-[10px]"
      >
        {(
          [
            { id: 'all', label: `All (${activeBatter?.shots.length ?? 0})` },
            {
              id: 'boundaries',
              label: `4s/6s (${
                (activeBatter?.shots.filter((s) => s.runs >= 4).length ?? 0)
              })`,
            },
            {
              id: 'rotation',
              label: `1s-3s (${
                (activeBatter?.shots.filter((s) => s.runs > 0 && s.runs < 4).length ?? 0)
              })`,
            },
          ] as const
        ).map((tab) => {
          const activeTab = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`wagon-wheel-filter-${tab.id}`}
              aria-pressed={activeTab}
              onClick={() => setFilter(tab.id)}
              className={`py-1 px-1.5 rounded-md border font-bold uppercase tracking-wide cursor-pointer transition-colors ${
                activeTab
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-[#0c1835] border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* D3 Radial Stadium Field & Shot Rays */}
      <div className="relative rounded-lg bg-[#050c1d] border border-emerald-500/25 p-2 flex flex-col items-center">
        <svg
          data-testid="wagon-wheel-svg"
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          role="img"
          aria-label={
            activeBatter
              ? `D3 Wagon Wheel for ${activeBatter.playerName} showing ${visibleShots.length} scoring shots`
              : 'D3 Wagon Wheel stadium diagram'
          }
          className="w-full max-w-[270px] sm:max-w-[295px] land:max-w-[215px] h-auto block select-none"
        >
          <defs>
            <radialGradient id="ww-turf-grad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#14532d" stopOpacity="0.85" />
              <stop offset="72%" stopColor="#0f3f26" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#092919" stopOpacity="0.98" />
            </radialGradient>
          </defs>

          {/* Off Side / Leg Side Orientation Headers */}
          <text
            x={14}
            y={18}
            textAnchor="start"
            className="fill-cyan-300/80 text-[9px] font-mono-num font-bold uppercase tracking-wider"
          >
            {battingHand === 'left' ? 'LEG SIDE' : 'OFF SIDE'}
          </text>
          <text
            x={SVG_SIZE - 14}
            y={18}
            textAnchor="end"
            className="fill-amber-300/80 text-[9px] font-mono-num font-bold uppercase tracking-wider"
          >
            {battingHand === 'left' ? 'OFF SIDE' : 'LEG SIDE'}
          </text>

          <g transform={`translate(${CX}, ${CY})`}>
            {/* Outfield Turf */}
            <circle cx={0} cy={0} r={BOUNDARY_R} fill="url(#ww-turf-grad)" />

            {/* D3 8-Zone Heat Sectors */}
            {sectorPaths.map((sec) => (
              <path
                key={sec.id}
                d={sec.path}
                fill={sec.side === 'off' ? '#22d3ee' : '#facc15'}
                fillOpacity={sec.zoneRuns > 0 ? Math.min(0.24, zoneHeatScale(sec.zoneRuns) * 0.85) : 0.02}
              />
            ))}

            {/* Radial Sector Dividers */}
            {sectorPaths.map((sec) => (
              <line
                key={`div-${sec.id}`}
                x1={0}
                y1={0}
                x2={sec.divX}
                y2={sec.divY}
                stroke="rgba(148, 163, 184, 0.22)"
                strokeWidth={0.75}
                strokeDasharray="2,3"
              />
            ))}

            {/* 30-Yard Circle, Mid Ring & Boundary Rope (via d3.arc) */}
            <path d={innerRingPath} fill="rgba(255,255,255,0.22)" />
            <path d={midRingPath} fill="rgba(148,163,184,0.14)" />
            <path d={outfieldRingPath} fill="#34d399" fillOpacity={0.72} />

            {/* Central Pitch Strip */}
            <rect
              x={-6}
              y={-22}
              width={12}
              height={32}
              rx={2}
              fill="#d6b37c"
              fillOpacity={0.85}
              stroke="#927042"
              strokeWidth={0.6}
            />
            <line x1={-6} y1={-16} x2={6} y2={-16} stroke="#fff" strokeWidth={0.6} strokeOpacity={0.7} />
            <line x1={-6} y1={4} x2={6} y2={4} stroke="#fff" strokeWidth={0.6} strokeOpacity={0.7} />
            {/* Batter Crease Origin Dot */}
            <circle cx={0} cy={0} r={3} fill="#f8fafc" stroke="#0f172a" strokeWidth={1} />

            {/* Zone Perimeter Labels */}
            {sectorPaths.map((sec) => (
              <text
                key={`lbl-${sec.id}`}
                x={sec.labelX}
                y={sec.labelY}
                dy="0.32em"
                textAnchor="middle"
                className={`text-[8.5px] font-mono-num uppercase ${
                  sec.zoneRuns > 0 ? 'fill-slate-100 font-bold' : 'fill-slate-400/80'
                }`}
              >
                {sec.shortLabel}
              </text>
            ))}

            {/* Plotted Shot Rays (longest first so shorter shots stay clickable on top) */}
            {[...rayItems]
              .sort((a, b) => b.scaledR - a.scaledR)
              .map((ray) => {
                const isSelected = selectedRay?.uid === ray.uid;
                const strokeW = getShotStrokeWidth(ray.shot, isSelected);
                const isSix = ray.shot.isBoundarySix || ray.shot.runs >= 6;
                const isFour = ray.shot.isBoundaryFour || ray.shot.runs === 4;
                return (
                  <g
                    key={ray.uid}
                    data-testid="wagon-wheel-shot-line"
                    data-runs={ray.shot.runs}
                    className="cursor-pointer"
                    onMouseEnter={() => setSelectedShotId(ray.uid)}
                    onClick={() => setSelectedShotId(ray.uid)}
                  >
                    <path
                      d={ray.linePath}
                      fill="none"
                      stroke={ray.color}
                      strokeWidth={strokeW}
                      strokeOpacity={isSelected ? 1 : isSix || isFour ? 0.92 : 0.72}
                      strokeLinecap="round"
                      pointerEvents="none"
                    />
                    <circle
                      cx={ray.point.x}
                      cy={ray.point.y}
                      r={isSelected ? 4.8 : isSix ? 3.5 : isFour ? 3 : 2.1}
                      fill={ray.color}
                      stroke="#050c1d"
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                    {isSelected && (
                      <circle
                        cx={ray.point.x}
                        cy={ray.point.y}
                        r={7.5}
                        fill="none"
                        stroke={ray.color}
                        strokeWidth={1.2}
                        strokeOpacity={0.75}
                        pointerEvents="none"
                      />
                    )}
                    {/* Interactive Hit Target on top of decorative SVG strokes */}
                    <line
                      x1={Number((ray.point.x * 0.4).toFixed(2))}
                      y1={Number((ray.point.y * 0.4).toFixed(2))}
                      x2={ray.point.x}
                      y2={ray.point.y}
                      stroke="transparent"
                      strokeWidth={8}
                    />
                    <circle
                      data-testid="wagon-wheel-shot-hit"
                      cx={ray.point.x}
                      cy={ray.point.y}
                      r={10}
                      fill="transparent"
                    />
                  </g>
                );
              })}
          </g>
        </svg>

        {visibleShots.length === 0 && (
          <div
            data-testid="wagon-wheel-empty"
            className="mt-1 px-2.5 py-1 rounded bg-[#0b1530] border border-slate-700 text-[11px] font-mono-num text-slate-300"
          >
            {batterOptions.length === 0 || (activeBatter?.shots.length ?? 0) === 0
              ? 'No scoring shots recorded in this match.'
              : 'No shots match the selected run filter.'}
          </div>
        )}

        {/* Color Legend */}
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9.5px] font-mono-num text-slate-300">
          {[
            { label: '6s', color: RUN_COLOR_MAP[6], count: summary.sixes },
            { label: '4s', color: RUN_COLOR_MAP[4], count: summary.fours },
            { label: '3s', color: RUN_COLOR_MAP[3], count: summary.threes },
            { label: '2s', color: RUN_COLOR_MAP[2], count: summary.twos },
            { label: '1s', color: RUN_COLOR_MAP[1], count: summary.ones },
          ].map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1">
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: item.color }}
              />
              <span>
                {item.label}: <strong className="text-white">{item.count}</strong>
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Selected Shot Readout */}
      <div
        data-testid="wagon-wheel-shot-detail"
        className="px-2.5 py-1.5 rounded-md bg-[#0b1633] border border-cyan-500/25 flex items-center justify-between gap-2 text-[10.5px] font-mono-num"
      >
        {selectedRay ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-slate-200 truncate">
              <Crosshair className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
              <strong style={{ color: selectedRay.color }}>
                {selectedRay.shot.runs} {selectedRay.shot.runs === 1 ? 'Run' : 'Runs'}
              </strong>
              <span className="text-slate-400">·</span>
              <span>{SHOT_META[selectedRay.shot.shotUsed]?.label ?? selectedRay.shot.shotUsed}</span>
              <span className="text-slate-400">·</span>
              <span className="text-cyan-200">{selectedRay.shot.zoneLabel}</span>
            </span>
            <span className="text-slate-400 shrink-0">
              {selectedRay.shot.overBall} ov · {Math.round(selectedRay.point.normalizedDistance * 100)}%
            </span>
          </>
        ) : (
          <span className="text-slate-400">Tap or hover any shot line to inspect direction & distance</span>
        )}
      </div>

      {/* Off vs Leg Side Split & Top Scoring Zones */}
      {summary.totalRuns > 0 && (
        <div className="space-y-1.5 font-mono-num text-[10px]">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-300">
              <span>
                Off Side: <strong className="text-cyan-300">{summary.offSideRuns}r</strong> ({summary.offSidePct}%)
              </span>
              <span>
                Boundary: <strong className="text-amber-300">{summary.boundaryPct}%</strong>
              </span>
              <span>
                Leg Side: <strong className="text-amber-300">{summary.legSideRuns}r</strong> ({summary.legSidePct}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full overflow-hidden bg-[#0e1b3c] flex">
              <div
                className="bg-cyan-400 h-full"
                style={{ width: `${summary.offSidePct}%` }}
              />
              <div
                className="bg-amber-400 h-full"
                style={{ width: `${summary.legSidePct}%` }}
              />
            </div>
          </div>

          {topZones.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 pt-0.5">
              {topZones.map((zone) => (
                <div
                  key={zone.zoneId}
                  className="px-2 py-1 rounded bg-[#0c1836] border border-slate-700/70 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1 text-[9px] text-slate-300">
                    <span className="truncate font-semibold">{zone.shortLabel}</span>
                    <span className="text-white font-bold shrink-0">{zone.runs}r</span>
                  </div>
                  <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${
                        zone.side === 'off' ? 'bg-cyan-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.max(8, zoneBarScale(zone.runs))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
