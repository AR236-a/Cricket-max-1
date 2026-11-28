import React, { useState } from 'react';
import { getTeamById } from '../game/teams';
import { Team, WtcVictorySummary } from '../game/types';
import { TeamBadge } from './TeamBadge';
import {
  Award,
  BarChart3,
  Crown,
  Home,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';

interface WtcVictoryScreenProps {
  summary: WtcVictorySummary;
  onViewMatchScorecard: () => void;
  onReturnToTournament?: () => void;
  onExitToMenu: () => void;
}

const WtcMacePresentation: React.FC<{
  team: Team;
  isDraw: boolean;
  animKey: number;
}> = ({ team, isDraw, animKey }) => {
  const capColor = team.primaryColor;
  const trimColor = team.secondaryColor;

  return (
    <div
      key={animKey}
      data-testid="wtc-trophy-animation"
      className="relative overflow-hidden rounded-xl border border-amber-400/55 bg-[#060f24] p-2 land:p-1"
    >
      <svg
        viewBox="0 0 380 185"
        className="w-full max-w-[380px] max-h-[126px] sm:max-h-none land:max-h-[84px] h-auto mx-auto drop-shadow-[0_10px_28px_rgba(250,204,21,0.28)]"
        role="img"
        aria-label={
          isDraw
            ? 'WTC 2027 Test Championship Mace Presentation at The Oval'
            : `${team.name} lifting the ICC World Test Championship Mace`
        }
      >
        <defs>
          <linearGradient id="wtcMaceGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="42%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="wtcMaceSilver" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="50%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <radialGradient id="wtcStageGlow" cx="50%" cy="38%" r="58%">
            <stop offset="0%" stopColor="rgba(250, 204, 21, 0.42)" />
            <stop offset="55%" stopColor="rgba(56, 189, 248, 0.16)" />
            <stop offset="100%" stopColor="rgba(6, 15, 36, 0)" />
          </radialGradient>
        </defs>

        {/* Stadium Backdrop */}
        <rect x="0" y="0" width="380" height="185" rx="12" fill="#061026" />
        <ellipse
          cx="190"
          cy="78"
          rx="155"
          ry="82"
          fill="url(#wtcStageGlow)"
          className="animate-wtc-spotlight"
        />

        {/* Floodlight Beams */}
        <polygon points="32,0 165,155 110,155 8,0" fill="rgba(250,204,21,0.06)" />
        <polygon points="348,0 270,155 215,155 372,0" fill="rgba(56,189,248,0.07)" />

        {/* Animated Confetti Particles */}
        <g className="animate-wtc-confetti">
          <circle cx="54" cy="28" r="3" fill="#facc15" />
          <circle cx="106" cy="20" r="2.5" fill="#38bdf8" />
          <circle cx="274" cy="22" r="2.5" fill="#4ade80" />
          <circle cx="324" cy="30" r="3" fill="#facc15" />
          <rect x="76" y="42" width="7" height="3.2" rx="1" fill="#f472b6" transform="rotate(-22 76 42)" />
          <rect x="296" y="46" width="7" height="3.2" rx="1" fill="#38bdf8" transform="rotate(24 296 46)" />
          <rect x="145" y="18" width="6" height="3" rx="1" fill="#fde047" transform="rotate(14 145 18)" />
          <rect x="234" y="16" width="6" height="3" rx="1" fill="#fb923c" transform="rotate(-16 234 16)" />
        </g>

        {/* The Oval Turf & Victory Podium */}
        <ellipse cx="190" cy="172" rx="160" ry="16" fill="#14532d" opacity="0.82" />
        <rect
          x="74"
          y="150"
          width="232"
          height="24"
          rx="6"
          fill="#0c1b3d"
          stroke="#facc15"
          strokeWidth="1.5"
        />
        <text
          x="190"
          y="165"
          textAnchor="middle"
          fill="#fde047"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="2.2"
          fontFamily="monospace"
        >
          {isDraw ? 'WTC 2027 HONOR SHARED' : `${team.code} · WORLD TEST CHAMPIONS`}
        </text>

        {/* Left Squad Mate in Test Whites */}
        <g transform="translate(110, 96)">
          <rect x="-12" y="12" width="24" height="34" rx="7" fill="#f8fafc" stroke={capColor} strokeWidth="1.5" />
          <path d="M-10 18 L-23 -4" stroke="#f8fafc" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M10 18 L22 4" stroke="#f8fafc" strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="0" cy="-1" r="10" fill="#fdba74" />
          <path d="M-11 -3 C-11 -12 11 -12 11 -3 Z" fill={capColor} />
          <rect x="-1" y="-5" width="12" height="3" rx="1.5" fill={trimColor} />
        </g>

        {/* Right Squad Mate in Test Whites */}
        <g transform="translate(270, 96)">
          <rect x="-12" y="12" width="24" height="34" rx="7" fill="#f8fafc" stroke={capColor} strokeWidth="1.5" />
          <path d="M10 18 L23 -4" stroke="#f8fafc" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M-10 18 L-22 4" stroke="#f8fafc" strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="0" cy="-1" r="10" fill="#fdba74" />
          <path d="M-11 -3 C-11 -12 11 -12 11 -3 Z" fill={capColor} />
          <rect x="-11" y="-5" width="12" height="3" rx="1.5" fill={trimColor} />
        </g>

        {/* Captain Center Presenting WTC Mace */}
        <g transform="translate(190, 90)">
          <rect x="-15" y="12" width="30" height="40" rx="8" fill="#f8fafc" stroke={capColor} strokeWidth="2" />
          <rect x="-10" y="21" width="20" height="4.5" rx="2" fill={capColor} />
          {/* Arms Hoisting Mace */}
          <path d="M-13 17 L-17 -16" stroke="#f8fafc" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M13 17 L17 -16" stroke="#f8fafc" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx="-17" cy="-18" r="3.8" fill="#fdba74" />
          <circle cx="17" cy="-18" r="3.8" fill="#fdba74" />
          {/* Captain Head & Test Cap */}
          <circle cx="0" cy="-2" r="11" fill="#fdba74" />
          <path d="M-12 -4 C-12 -14 12 -14 12 -4 Z" fill={capColor} />
          <rect x="-12" y="-6" width="24" height="3" rx="1.5" fill="#facc15" />

          {/* Animated ICC World Test Championship Mace */}
          <g transform="translate(0, -34)" className="animate-wtc-mace-rise">
            <g className="animate-wtc-mace-float">
              {/* Mace Shaft */}
              <rect
                x="-3"
                y="-12"
                width="6"
                height="34"
                rx="3"
                fill="url(#wtcMaceSilver)"
                stroke="#facc15"
                strokeWidth="1"
              />
              {/* Laurel Grip Bands */}
              <rect x="-5" y="14" width="10" height="4" rx="1.5" fill="url(#wtcMaceGold)" />
              <rect x="-6.5" y="21" width="13" height="5" rx="2" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
              {/* Mace Crown Collar */}
              <path
                d="M-11 -14 L11 -14 L7 -6 L-7 -6 Z"
                fill="url(#wtcMaceGold)"
                stroke="#fef08a"
                strokeWidth="1"
              />
              {/* Golden Test Globe */}
              <circle
                cx="0"
                cy="-26"
                r="14.5"
                fill="url(#wtcMaceGold)"
                stroke="#fef9c3"
                strokeWidth="1.4"
              />
              {/* Seam & Longitude Rings on Mace Globe */}
              <ellipse
                cx="0"
                cy="-26"
                rx="14"
                ry="5"
                fill="none"
                stroke="#fef08a"
                strokeWidth="1"
                opacity="0.75"
              />
              <ellipse
                cx="0"
                cy="-26"
                rx="5.5"
                ry="14"
                fill="none"
                stroke="#fef08a"
                strokeWidth="1"
                opacity="0.75"
              />
              {/* Highlight Gleam */}
              <circle cx="-5.5" cy="-31.5" r="3" fill="#ffffff" opacity="0.65" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};

export const WtcVictoryScreen: React.FC<WtcVictoryScreenProps> = ({
  summary,
  onViewMatchScorecard,
  onReturnToTournament,
  onExitToMenu,
}) => {
  const [animKey, setAnimKey] = useState(1);

  const focusTeamId = summary.isDraw
    ? summary.playerOfTheTournament?.teamId ?? summary.runnerUpTeamId ?? 'ind'
    : summary.championTeamId;
  const championTeam = getTeamById(focusTeamId, {
    format: 'test',
    totalOvers: summary.oversPerDay,
  });
  const runnerUpTeam = summary.runnerUpTeamId
    ? getTeamById(summary.runnerUpTeamId, {
        format: 'test',
        totalOvers: summary.oversPerDay,
      })
    : null;

  const pott = summary.playerOfTheTournament;
  const topBat = summary.topRunScorer;
  const topBowl = summary.topWicketTaker;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WTC 2027 Tournament Victory"
      data-testid="wtc-victory-screen"
      className="pointer-events-auto fixed inset-0 z-40 bg-[#020612]/92 flex items-center justify-center p-2.5 sm:p-4 land:p-1.5"
    >
      <div className="animate-modal-pop w-full max-w-4xl max-h-[94dvh] land:max-h-[96dvh] overflow-y-auto rounded-xl bg-[#0b1530] border-2 border-amber-400/85 p-3.5 sm:p-5 land:p-2 space-y-2.5 sm:space-y-3.5 land:space-y-1.5 shadow-[0_0_54px_rgba(250,204,21,0.34)]">
        {/* Championship Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-2 land:pb-1">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <TeamBadge team={championTeam} size="md" />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-mono-num font-bold uppercase tracking-widest text-cyan-300 truncate max-w-full">
                <Sparkles className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="truncate">ICC WTC 2027 · {summary.finalVenue}</span>
              </div>
              <h2
                data-testid="wtc-victory-heading"
                className="font-display text-xl sm:text-3xl land:text-lg font-bold tracking-wider text-amber-400 leading-none mt-0.5"
              >
                {summary.isDraw
                  ? 'TOURNAMENT VICTORY · WTC MACE SHARED'
                  : `${championTeam.name.toUpperCase()} — WTC CHAMPIONS!`}
              </h2>
              <p className="text-[11px] sm:text-xs land:text-[10px] text-emerald-300 font-semibold truncate mt-0.5">
                {summary.finalSummary}
                {runnerUpTeam ? ` · Final vs ${runnerUpTeam.code}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="wtc-replay-trophy-btn"
            onClick={() => setAnimKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 land:py-1 rounded-lg bg-[#071128] border border-amber-400/55 text-amber-300 hover:border-amber-300 text-[11px] land:text-[10px] font-mono-num font-bold uppercase tracking-wider cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="sm:hidden">Replay</span>
            <span className="hidden sm:inline">Replay Mace Lift</span>
          </button>
        </div>

        {/* Main Body: Responsive 12-Col Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 land:grid-cols-12 gap-2.5 sm:gap-3 land:gap-2 items-start">
          {/* Left Column: Trophy Presentation Animation + Campaign Totals */}
          <div className="lg:col-span-5 land:col-span-5 space-y-2 land:space-y-1">
            <WtcMacePresentation
              team={championTeam}
              isDraw={summary.isDraw}
              animKey={animKey}
            />

            {/* Winning Campaign Summary Grid */}
            <div className="grid grid-cols-2 gap-2 land:gap-1 font-mono-num text-left">
              <div className="p-2 sm:p-2.5 land:p-1 rounded-lg bg-[#070f24] border border-cyan-500/35">
                <div className="text-[9px] land:text-[8px] uppercase tracking-wider text-slate-400">
                  WTC League Record
                </div>
                <div className="text-sm land:text-[11px] font-bold text-cyan-300 tabular-nums mt-0.5 land:mt-0">
                  {summary.leagueRecord
                    ? `${summary.leagueRecord.won}W-${summary.leagueRecord.lost}L-${summary.leagueRecord.drawn}D`
                    : `${summary.squadTotals.matchesPlayed} Tests`}
                </div>
                <div className="text-[10px] land:text-[8.5px] text-slate-300 tabular-nums">
                  {summary.leagueRecord
                    ? `${summary.leagueRecord.pct.toFixed(1)}% PCT · ${summary.leagueRecord.points} pts`
                    : `${summary.oversPerDay} Ov/Day`}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 land:p-1 rounded-lg bg-[#070f24] border border-amber-400/40">
                <div className="text-[9px] land:text-[8px] uppercase tracking-wider text-slate-400">
                  Squad Campaign Totals
                </div>
                <div className="text-sm land:text-[11px] font-bold text-amber-300 tabular-nums mt-0.5 land:mt-0">
                  {summary.squadTotals.totalRuns.toLocaleString()} Runs
                </div>
                <div className="text-[10px] land:text-[8.5px] text-rose-300 font-semibold tabular-nums">
                  {summary.squadTotals.totalWickets} Wkts · {summary.squadTotals.totalSixes}×6
                </div>
              </div>
            </div>

            {/* Player of the Tournament Banner */}
            {pott && (
              <div
                data-testid="wtc-pott-card"
                className="p-2 sm:p-2.5 land:p-1 rounded-lg bg-[#070f24] border border-amber-400/55 flex items-center justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 text-[9px] land:text-[8px] font-mono-num font-bold uppercase tracking-widest text-amber-300">
                    <Crown className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                    Player of the WTC
                  </div>
                  <div className="text-sm land:text-[11px] font-bold text-white truncate">
                    {pott.playerName}
                  </div>
                </div>
                <div className="text-right font-mono-num text-[11px] land:text-[9px] shrink-0 tabular-nums">
                  <div className="text-amber-300 font-bold">
                    {pott.runs}r · {pott.wickets}w
                  </div>
                  <div className="text-slate-300">Avg {pott.battingAverage}</div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Winning Squad Leaders + Full Squad Tournament Stats Table */}
          <div className="lg:col-span-7 land:col-span-7 space-y-2 land:space-y-1">
            {/* Top Squad Performers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 land:grid-cols-2 gap-2 land:gap-1 text-left">
              <div
                data-testid="wtc-top-scorer-card"
                className="p-2 sm:p-2.5 land:p-1.5 rounded-lg bg-[#070f24] border border-cyan-500/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[9px] land:text-[8px] font-mono-num font-bold uppercase tracking-wider text-cyan-300">
                    <Star className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                    Squad Top Scorer
                  </span>
                  {topBat && (
                    <span className="font-mono-num text-xs sm:text-sm land:text-[11px] font-bold text-amber-300 tabular-nums shrink-0">
                      {topBat.runs} runs
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <span className="text-sm land:text-[11px] font-bold text-white whitespace-nowrap">
                    {topBat ? topBat.playerName : '—'}
                  </span>
                  {topBat && (
                    <span className="font-mono-num text-[10px] land:text-[8.5px] text-slate-300 tabular-nums shrink-0">
                      Avg {topBat.battingAverage} · HS {topBat.highScore}
                      {topBat.highScoreNotOut ? '*' : ''}
                    </span>
                  )}
                </div>
              </div>

              <div
                data-testid="wtc-top-bowler-card"
                className="p-2 sm:p-2.5 land:p-1.5 rounded-lg bg-[#070f24] border border-cyan-500/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[9px] land:text-[8px] font-mono-num font-bold uppercase tracking-wider text-rose-300">
                    <Trophy className="w-3 h-3 text-rose-300 shrink-0" aria-hidden="true" />
                    Squad Top Bowler
                  </span>
                  {topBowl && (
                    <span className="font-mono-num text-xs sm:text-sm land:text-[11px] font-bold text-rose-300 tabular-nums shrink-0">
                      {topBowl.wickets} wkts
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5">
                  <span className="text-sm land:text-[11px] font-bold text-white whitespace-nowrap">
                    {topBowl ? topBowl.playerName : '—'}
                  </span>
                  {topBowl && (
                    <span className="font-mono-num text-[10px] land:text-[8.5px] text-slate-300 tabular-nums shrink-0">
                      {topBowl.oversBowled} ov · Econ {topBowl.economy}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Winning Squad Complete Stats Summary Table */}
            <div
              data-testid="wtc-winning-squad-stats"
              className="rounded-lg bg-[#070f24] border border-cyan-500/35 p-2 sm:p-2.5 land:p-1.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] land:text-[9px] font-mono-num font-bold uppercase tracking-wider text-amber-300">
                  <BarChart3 className="w-3.5 h-3.5 land:w-3 land:h-3 text-cyan-300 shrink-0" aria-hidden="true" />
                  {championTeam.code} Tournament-Winning Squad Stats
                </span>
                <span className="text-[10px] land:text-[9px] font-mono-num text-slate-400">
                  {summary.squadMembers.length} Players
                </span>
              </div>

              <div className="max-h-[135px] sm:max-h-[245px] land:max-h-[118px] overflow-y-auto overflow-x-hidden pr-0.5">
                <table className="w-full text-left border-collapse text-[11px] land:text-[10px]">
                  <thead className="sticky top-0 bg-[#070f24] z-10">
                    <tr className="border-b border-slate-700/80 text-[9px] text-slate-400 font-mono-num uppercase">
                      <th className="hidden sm:table-cell py-1 pr-1.5">#</th>
                      <th className="py-1 pr-1 sm:pr-2">Player</th>
                      <th className="hidden sm:table-cell py-1 px-1 text-right">Mat</th>
                      <th className="py-1 px-0.5 sm:px-1 text-right">Runs</th>
                      <th className="py-1 px-0.5 sm:px-1 text-right">Avg</th>
                      <th className="py-1 px-0.5 sm:px-1 text-right">HS</th>
                      <th className="py-1 px-0.5 sm:px-1 text-right">Wkts</th>
                      <th className="py-1 pl-0.5 sm:pl-1 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.squadMembers.map((member, idx) => {
                      const isLeader =
                        member.playerName === topBat?.playerName ||
                        member.playerName === topBowl?.playerName;
                      return (
                        <tr
                          key={member.playerName}
                          className={`border-b border-slate-800/60 font-mono-num ${
                            isLeader ? 'bg-amber-500/10 text-white' : 'text-slate-200'
                          }`}
                        >
                          <td className="hidden sm:table-cell py-1 pr-1.5 text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-1 pr-1 sm:pr-2 font-sans max-w-[128px] sm:max-w-none">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="truncate font-semibold">{member.playerName}</span>
                              <span className="text-[8px] font-mono-num px-1 rounded bg-slate-800 text-cyan-300 shrink-0">
                                {member.role}
                              </span>
                            </div>
                          </td>
                          <td className="hidden sm:table-cell py-1 px-1 text-right tabular-nums text-slate-300">
                            {member.matches}
                          </td>
                          <td className="py-1 px-0.5 sm:px-1 text-right tabular-nums font-bold text-amber-300">
                            {member.runs}
                          </td>
                          <td className="py-1 px-0.5 sm:px-1 text-right tabular-nums text-emerald-300">
                            {member.battingAverage}
                          </td>
                          <td className="py-1 px-0.5 sm:px-1 text-right tabular-nums text-slate-300">
                            {member.highScore}
                            {member.highScoreNotOut ? '*' : ''}
                          </td>
                          <td className="py-1 px-0.5 sm:px-1 text-right tabular-nums font-bold text-rose-300">
                            {member.wickets}
                          </td>
                          <td className="py-1 pl-0.5 sm:pl-1 text-right tabular-nums text-cyan-300">
                            {member.economy}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 land:grid-cols-3 gap-2 land:gap-1.5 pt-0.5 land:pt-0">
          <button
            type="button"
            data-testid="wtc-view-scorecard-btn"
            onClick={onViewMatchScorecard}
            className="inline-flex items-center justify-center gap-1.5 py-2 land:py-1 px-3 rounded-lg bg-[#101e42] border border-amber-400/55 text-amber-300 hover:border-amber-300 font-semibold text-xs land:text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            Final Scorecard & POTM
          </button>

          {onReturnToTournament ? (
            <button
              type="button"
              data-testid="wtc-tournament-hub-btn"
              onClick={onReturnToTournament}
              className="inline-flex items-center justify-center gap-1.5 py-2 land:py-1 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs land:text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              Tournament Hub ▶
            </button>
          ) : (
            <button
              type="button"
              onClick={onViewMatchScorecard}
              className="inline-flex items-center justify-center gap-1.5 py-2 land:py-1 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs land:text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              Match Awards ▶
            </button>
          )}

          <button
            type="button"
            data-testid="wtc-main-menu-btn"
            onClick={onExitToMenu}
            className="inline-flex items-center justify-center gap-1.5 py-2 land:py-1 px-3 rounded-lg bg-[#101e42] border border-cyan-500/40 text-cyan-200 hover:border-cyan-300 font-semibold text-xs land:text-[11px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
