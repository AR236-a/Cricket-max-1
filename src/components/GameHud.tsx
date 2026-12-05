import React, { useEffect, useState } from 'react';
import {
  calculateRequiredRunRate,
  calculateRunRate,
  DELIVERY_META,
  formatOvers,
  getActiveInnings,
  getMaxOversPerBowler,
  getPaceSpeedLabel,
  getShotPowerLabel,
  getSpinDegreeLabel,
  getTestLeadText,
  isPlayerBattingNow,
  isSpinDelivery,
  LENGTH_META,
  PACE_DELIVERY_TYPES,
  PACE_SPEED_MAX,
  PACE_SPEED_MIN,
  PACE_SPEED_PRESETS,
  PITCH_META,
  SHOT_META,
  SHOT_POWER_MAX,
  SHOT_POWER_MIN,
  SHOT_POWER_PRESETS,
  SPIN_DEGREE_MAX,
  SPIN_DEGREE_MIN,
  SPIN_DEGREE_PRESETS,
  SPIN_DELIVERY_TYPES,
  TEST_BALL_META,
  TEST_FOLLOW_ON_LEAD_THRESHOLD,
  WEATHER_META,
} from '../game/cricketEngine';
import {
  computePostMatchAwards,
  computeWtcSquadVictorySummary,
  isWtcFinalVictoryContext,
} from '../game/awards';
import { getCommentaryEntryText } from '../game/commentary';
import { getDrsAllowance, getDrsDecisionPathState } from '../game/drs';
import { getStadiumById, WORLD_STADIUMS } from '../game/stadiums';
import { getBattingHand, getBowlingStyle, getTeamById } from '../game/teams';
import {
  BowlingSide,
  CommentaryLanguage,
  DeliveryLength,
  DeliveryResolution,
  DeliveryType,
  InningsState,
  MatchState,
  ScreenId,
  ShotElevation,
  ShotType,
  StadiumId,
  TournamentState,
  WeatherCondition,
} from '../game/types';
import { ConditionsIndicator } from './ConditionsIndicator';
import { DrsDecisionPath } from './DrsDecisionPath';
import { DrsThirdUmpireModal } from './DrsThirdUmpireModal';
import { PitchMapChart } from './PitchMapChart';
import { PostMatchAwardsModal } from './PostMatchAwardsModal';
import { RunRateChart } from './RunRateChart';
import { TeamBadge } from './TeamBadge';
import { WagonWheelChart } from './WagonWheelChart';
import { WtcVictoryScreen } from './WtcVictoryScreen';
import {
  Award,
  Calendar,
  Cloud,
  CloudRain,
  Droplets,
  Flag,
  Flame,
  Globe2,
  Home,
  Languages,
  Lock,
  Mic,
  MicOff,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';

interface GameHudProps {
  screen: ScreenId;
  match: MatchState | null;
  tournament?: TournamentState | null;
  isAnimatingBall: boolean;
  aiThinking: boolean;
  muted: boolean;
  voiceCommentaryEnabled: boolean;
  isSpeakingCommentary: boolean;
  commentaryLanguage: CommentaryLanguage;
  selectedDeliveryType: DeliveryType;
  selectedDeliveryLength: DeliveryLength;
  selectedPaceSpeedKph: number;
  selectedSpinDegree: number;
  selectedShotPowerPct: number;
  selectedShotElevation: ShotElevation;
  drsTimeLeftSec: number;
  bowlerChallengeTimeLeftSec: number;
  lastOutcomeBanner: { id: number; resolution: DeliveryResolution } | null;
  onSelectShot: (shot: ShotType) => void;
  onSelectShotPowerPct: (pct: number) => void;
  onSelectShotElevation: (elev: ShotElevation) => void;
  onSelectDeliveryType: (type: DeliveryType) => void;
  onSelectDeliveryLength: (len: DeliveryLength) => void;
  onSelectPaceSpeedKph: (kph: number) => void;
  onSelectSpinDegree: (deg: number) => void;
  onSelectBowlingSide: (side: BowlingSide) => void;
  onBowl: () => void;
  onDeclareInnings: () => void;
  onSelectNextBatter: (batterIndex: number) => void;
  onSelectNextBowler: (bowlerName: string) => void;
  onDismissOverPopup: () => void;
  onDismissMilestonePopup: () => void;
  onDismissDlsPopup: () => void;
  onSignalDrsReview: () => void;
  onDeclineDrsReview: () => void;
  onRevealDrsVerdict: () => void;
  onApplyDrsVerdict: () => void;
  onRequestPostBallDrs: (appealType: 'LBW' | 'Stumped') => void;
  onDismissBowlerChallenge: () => void;
  onProceedToNewDay: () => void;
  onContinueNewDay: () => void;
  onToggleMute: () => void;
  onToggleVoiceCommentary: () => void;
  onSpeakLatestCommentary: () => void;
  onChangeCommentaryLanguage: (lang: CommentaryLanguage) => void;
  onChangeStadium?: (stadiumId: StadiumId) => void;
  onTogglePause: () => void;
  onStartNextInnings: (enforceFollowOn?: boolean) => void;
  onPlayAgain: () => void;
  onReturnToTournament: () => void;
  onExitToMenu: () => void;
}

const SHOTS_ORDER: ShotType[] = [
  'drive',
  'pull',
  'sweep',
  'cut',
  'loft',
  'defend',
  'flick',
  'hook',
];

const LENGTHS_ORDER: DeliveryLength[] = ['full', 'good', 'short'];

function renderWeatherIcon(weather: WeatherCondition, className = 'w-3 h-3') {
  if (weather === 'overcast') return <Cloud className={className} aria-hidden="true" />;
  if (weather === 'windy') return <Wind className={className} aria-hidden="true" />;
  if (weather === 'humid') return <Droplets className={className} aria-hidden="true" />;
  if (weather === 'drizzle') return <CloudRain className={className} aria-hidden="true" />;
  return <Sun className={className} aria-hidden="true" />;
}

export const GameHud: React.FC<GameHudProps> = ({
  screen,
  match,
  tournament = null,
  isAnimatingBall,
  aiThinking,
  muted,
  voiceCommentaryEnabled,
  isSpeakingCommentary,
  commentaryLanguage,
  selectedDeliveryType,
  selectedDeliveryLength,
  selectedPaceSpeedKph,
  selectedSpinDegree,
  selectedShotPowerPct,
  selectedShotElevation,
  drsTimeLeftSec,
  bowlerChallengeTimeLeftSec,
  lastOutcomeBanner,
  onSelectShot,
  onSelectShotPowerPct,
  onSelectShotElevation,
  onSelectDeliveryType,
  onSelectDeliveryLength,
  onSelectPaceSpeedKph,
  onSelectSpinDegree,
  onSelectBowlingSide,
  onBowl,
  onDeclareInnings,
  onSelectNextBatter,
  onSelectNextBowler,
  onDismissOverPopup,
  onDismissMilestonePopup,
  onDismissDlsPopup,
  onSignalDrsReview,
  onDeclineDrsReview,
  onRevealDrsVerdict,
  onApplyDrsVerdict,
  onRequestPostBallDrs,
  onDismissBowlerChallenge,
  onProceedToNewDay,
  onContinueNewDay,
  onToggleMute,
  onToggleVoiceCommentary,
  onSpeakLatestCommentary,
  onChangeCommentaryLanguage,
  onChangeStadium,
  onTogglePause,
  onStartNextInnings,
  onPlayAgain,
  onReturnToTournament,
  onExitToMenu,
}) => {
  const [showScorecard, setShowScorecard] = useState(false);
  const [showOpeningBowlerPicker, setShowOpeningBowlerPicker] = useState(false);
  const [showAwardsModal, setShowAwardsModal] = useState(false);
  const [showWtcVictoryModal, setShowWtcVictoryModal] = useState(true);

  const active = match ? getActiveInnings(match) : null;
  const activeBowlerStyle = active ? getBowlingStyle(active.bowlerName) : 'pace';

  // Sync selected delivery automatically when bowler changes between pacer & spinner
  useEffect(() => {
    if (!active) return;
    if (activeBowlerStyle === 'pace' && isSpinDelivery(selectedDeliveryType)) {
      onSelectDeliveryType('fast');
    } else if (activeBowlerStyle === 'spin' && !isSpinDelivery(selectedDeliveryType)) {
      onSelectDeliveryType('off_spin');
    }
  }, [active?.bowlerName, activeBowlerStyle, selectedDeliveryType, onSelectDeliveryType]);

  useEffect(() => {
    if (!active || active.bowlerOversBalls > 0 || screen !== 'playing') {
      setShowOpeningBowlerPicker(false);
    }
  }, [active?.bowlerOversBalls, screen]);

  useEffect(() => {
    if (screen !== 'result') {
      setShowAwardsModal(false);
      setShowWtcVictoryModal(true);
    }
  }, [screen]);

  if (!match || !active || (screen !== 'playing' && screen !== 'inningsBreak' && screen !== 'result')) {
    return null;
  }

  const teamCtx = { format: match.format, totalOvers: match.totalOvers };
  const batTeam = getTeamById(active.battingTeamId, teamCtx);
  const bowlTeam = getTeamById(active.bowlingTeamId, teamCtx);
  const striker = active.batters[active.strikerIndex];
  const nonStriker = active.batters[active.nonStrikerIndex];
  const strikerHand = striker ? getBattingHand(striker.name) : 'right';
  const nonStrikerHand = nonStriker ? getBattingHand(nonStriker.name) : 'right';
  const playerBatting = isPlayerBattingNow(match);
  const userControlsBowling = match.mode === 'pvp' || active.bowlingTeamId === match.homeTeamId;
  const currentBowlingSide: BowlingSide = match.bowlingSide ?? 'over';
  const hasBlockingPopup =
    Boolean(match.pendingDrsPopup) ||
    Boolean(match.pendingMilestonePopup) ||
    Boolean(match.pendingBatterPopup) ||
    Boolean(match.pendingDlsPopup) ||
    Boolean(match.pendingOverPopup) ||
    Boolean(match.pendingDayPopup);
  const controlsLocked =
    isAnimatingBall ||
    aiThinking ||
    match.isPaused ||
    screen !== 'playing' ||
    hasBlockingPopup ||
    showOpeningBowlerPicker;
  const isOverPopupVisible = Boolean(
    match.pendingOverPopup &&
      !match.pendingMilestonePopup &&
      !match.pendingBatterPopup &&
      !match.pendingDlsPopup &&
      !match.pendingDayPopup
  );
  const canShowBowlerChallengePath = Boolean(
    match.pendingBowlerChallenge &&
      userControlsBowling &&
      !match.pendingDrsPopup &&
      !match.isPaused &&
      !match.pendingMilestonePopup &&
      !match.pendingBatterPopup &&
      !match.pendingDlsPopup &&
      !match.pendingDayPopup &&
      !showOpeningBowlerPicker
  );
  const drsDecisionPath =
    screen === 'playing'
      ? getDrsDecisionPathState({
          pendingDrsPopup: match.pendingDrsPopup,
          pendingBowlerChallenge: canShowBowlerChallengePath
            ? match.pendingBowlerChallenge
            : null,
          drsTimeLeftSec,
          bowlerChallengeTimeLeftSec,
        })
      : null;
  const isTest = match.format === 'test';
  const drsMaxReviews = getDrsAllowance(
    match.format,
    match.originalTotalOvers ?? match.totalOvers
  );
  const batReviewsLeft = active.battingReviewsRemaining ?? drsMaxReviews;
  const bowlReviewsLeft = active.bowlingReviewsRemaining ?? drsMaxReviews;
  const activeMaxOvers = isTest
    ? match.oversPerDay
    : match.inningsNumber === 1
    ? match.innings1MaxOvers ?? match.totalOvers
    : match.innings2MaxOvers ?? match.totalOvers;
  const maxOversPerBowler = getMaxOversPerBowler(match.format, activeMaxOvers);
  const weather: WeatherCondition = match.weatherCondition ?? 'clear';
  const weatherMeta = WEATHER_META[weather];
  const testLeadText = getTestLeadText(match);
  const canDeclare = isTest && match.inningsNumber < 4 && playerBatting && !controlsLocked;
  const canSwapOpeningBowler =
    userControlsBowling && active.ballsBowled === 0 && active.bowlerOversBalls === 0 && !controlsLocked;
  const effectiveBowlingTab: 'pace' | 'spin' = activeBowlerStyle;

  const rr = calculateRunRate(active.runs, active.ballsBowled);
  const isChase = match.inningsNumber === 2 && !isTest && match.target !== null;
  const runsNeeded = isChase ? Math.max(0, (match.target ?? 0) - active.runs) : null;
  const ballsRemaining = !isTest ? Math.max(0, match.totalOvers * 6 - active.ballsBowled) : null;
  const rrr = isChase
    ? calculateRequiredRunRate(match.target!, active.runs, active.ballsBowled, match.totalOvers)
    : null;

  const playedInningsList: Array<{ num: number; inn: InningsState }> = [
    { num: 1, inn: match.innings1 },
    ...(match.innings2 ? [{ num: 2, inn: match.innings2 }] : []),
    ...(match.innings3 ? [{ num: 3, inn: match.innings3 }] : []),
    ...(match.innings4 ? [{ num: 4, inn: match.innings4 }] : []),
  ];

  // Top performers & Player of the Match for modals
  const topScorer = playedInningsList
    .flatMap((item) => item.inn.batters)
    .sort((a, b) => b.runs - a.runs)[0];
  const postMatchAwards = screen === 'result' ? computePostMatchAwards(match) : null;
  const playerOfTheMatch = postMatchAwards?.playerOfTheMatch ?? null;
  const isWtcVictory =
    screen === 'result' && isWtcFinalVictoryContext(match, tournament);
  const wtcVictorySummary = isWtcVictory
    ? computeWtcSquadVictorySummary({ tournament, match })
    : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* TOP SCOREBOARD HUD */}
      <header className="pointer-events-auto w-full bg-[#060f24]/92 border-b border-cyan-500/35 px-3 sm:px-6 land:px-3 py-2 land:py-1">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Batting Team Score */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <TeamBadge team={batTeam} size="sm" />
              <div className="flex items-baseline gap-1.5 sm:gap-2.5">
                <span className="hidden sm:inline land:inline text-xs land:text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                  {batTeam.code}
                </span>
                <span className="font-display font-mono-num text-2xl sm:text-3xl land:text-xl font-bold text-amber-400 leading-none whitespace-nowrap">
                  {active.runs}/{active.wickets}
                </span>
                <span
                  className={`text-[11px] text-slate-400 font-mono-num whitespace-nowrap land:hidden ${
                    isTest ? 'inline' : 'hidden lg:inline'
                  }`}
                >
                  {isTest
                    ? `(Inn ${match.inningsNumber}${
                        match.inningsNumber === 3 && match.followOnEnforced ? ' f/o' : ''
                      })`
                    : `(${active.wickets} wkts)`}
                </span>
                <span
                  data-testid="hud-batting-drs"
                  title={`${batTeam.code} DRS Reviews Remaining: ${batReviewsLeft}/${drsMaxReviews}`}
                  className="hidden lg:inline land:inline text-[11px] land:text-[10px] font-mono-num font-semibold text-cyan-300/90 tabular-nums whitespace-nowrap"
                >
                  DRS {batReviewsLeft}/{drsMaxReviews}
                </span>
              </div>
            </div>

            {/* Center: Overs & Run Rate / Test Day (Laptop / Tablet Landscape / Mobile Landscape) */}
            <div className="hidden lg:flex land:flex flex-col items-center text-center shrink-0 min-w-0">
              {isTest ? (
                <>
                  <div className="font-mono-num text-base land:text-xs font-bold text-cyan-300 tracking-wide whitespace-nowrap">
                    Day {match.currentDay}/5 · {formatOvers(active.ballsBowled)} ov
                  </div>
                  <div className="text-[11px] land:text-[10px] font-mono-num text-slate-300 whitespace-nowrap">
                    Today {formatOvers(match.ballsToday)}/{match.oversPerDay} · RR: {rr}
                  </div>
                </>
              ) : (
                <>
                  <div className="font-mono-num text-base land:text-xs font-bold text-cyan-300 tracking-wide whitespace-nowrap">
                    {formatOvers(active.ballsBowled)} / {match.totalOvers}
                    {match.dlsApplied ? ' (DLS)' : ''}
                  </div>
                  <div className="text-[11px] land:text-[10px] font-mono-num text-slate-400 whitespace-nowrap">
                    RR: {rr}
                    {rrr ? ` · RRR: ${rrr}` : ''}
                  </div>
                </>
              )}
            </div>

            {/* Right: Bowling / Target / Lead + Utility buttons */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <TeamBadge team={bowlTeam} size="sm" />
                <div className="text-right hidden lg:block land:block">
                  <div className="text-xs land:text-[10px] font-semibold text-slate-300 leading-tight">
                    {bowlTeam.code}{' '}
                    <span
                      data-testid="hud-bowling-drs"
                      title={`${bowlTeam.code} DRS Reviews Remaining: ${bowlReviewsLeft}/${drsMaxReviews}`}
                      className="font-mono-num text-[10px] text-cyan-300/90 tabular-nums"
                    >
                      · DRS {bowlReviewsLeft}/{drsMaxReviews}
                    </span>
                  </div>
                  <div className="text-xs land:text-[10px] font-mono-num text-amber-300 whitespace-nowrap leading-tight">
                    {isTest
                      ? testLeadText
                      : isChase && runsNeeded !== null && ballsRemaining !== null
                      ? `Need ${runsNeeded} in ${ballsRemaining}b (${match.dlsApplied ? 'DLS ' : ''}T:${match.target})`
                      : (match.rainChance ?? 0) > 0
                      ? `Rain ${match.rainChance}%`
                      : 'Bowling'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:ml-2">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="View squads and scorecard"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowScorecard((s) => !s);
                  }}
                  className="w-8 h-8 land:w-7 land:h-7 rounded-md bg-[#0d1936] border border-cyan-500/35 hover:border-cyan-300 flex items-center justify-center text-cyan-200 cursor-pointer"
                >
                  <Users className="w-4 h-4 land:w-3.5 land:h-3.5" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="toggle-voice-commentary-btn"
                  aria-label={voiceCommentaryEnabled ? 'Disable voice commentary' : 'Enable voice commentary'}
                  aria-pressed={voiceCommentaryEnabled}
                  title={voiceCommentaryEnabled ? 'Voice Commentary: ON' : 'Voice Commentary: OFF'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleVoiceCommentary();
                  }}
                  className={`w-8 h-8 land:w-7 land:h-7 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                    voiceCommentaryEnabled && !muted
                      ? isSpeakingCommentary
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                        : 'bg-[#0d1936] border-cyan-500/50 hover:border-cyan-300 text-cyan-200'
                      : 'bg-[#0d1936] border-slate-700 hover:border-slate-500 text-slate-400'
                  }`}
                >
                  {voiceCommentaryEnabled && !muted ? (
                    <Mic className="w-4 h-4 land:w-3.5 land:h-3.5" />
                  ) : (
                    <MicOff className="w-4 h-4 land:w-3.5 land:h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  className="w-8 h-8 land:w-7 land:h-7 rounded-md bg-[#0d1936] border border-cyan-500/35 hover:border-cyan-300 flex items-center justify-center text-cyan-200 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4 land:w-3.5 land:h-3.5" /> : <Volume2 className="w-4 h-4 land:w-3.5 land:h-3.5" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause match"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTogglePause();
                  }}
                  className="w-8 h-8 land:w-7 land:h-7 rounded-md bg-[#0d1936] border border-cyan-500/35 hover:border-amber-300 flex items-center justify-center text-amber-300 cursor-pointer"
                >
                  <Pause className="w-4 h-4 land:w-3.5 land:h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Portrait Secondary Strip (hidden on lg+ and mobile landscape where center row fits cleanly) */}
          <div
            data-testid="mobile-match-strip"
            className="lg:hidden land:!hidden mt-1.5 pt-1.5 border-t border-cyan-500/20 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-mono-num"
          >
            {isTest ? (
              <>
                <span className="font-bold text-cyan-300 whitespace-nowrap shrink-0">
                  D{match.currentDay} · {formatOvers(active.ballsBowled)}/{match.oversPerDay}
                </span>
                <span className="text-slate-300 whitespace-nowrap shrink-0">
                  RR {rr}
                </span>
                <span className="text-amber-300 font-semibold truncate text-right">
                  {match.inningsNumber === 1 ? `DRS ${batReviewsLeft}-${bowlReviewsLeft}` : testLeadText}
                </span>
              </>
            ) : (
              <>
                <span className="font-bold text-cyan-300 whitespace-nowrap shrink-0">
                  {formatOvers(active.ballsBowled)}/{match.totalOvers} ov{match.dlsApplied ? ' DLS' : ''}
                </span>
                <span className="text-slate-300 font-mono-num whitespace-nowrap shrink-0 tabular-nums">
                  DRS {batReviewsLeft}-{bowlReviewsLeft}
                </span>
                <span className="text-amber-300 font-semibold whitespace-nowrap shrink-0">
                  {isChase && runsNeeded !== null && ballsRemaining !== null
                    ? `${match.dlsApplied ? 'DLS ' : ''}Need ${runsNeeded} (${ballsRemaining}b)`
                    : `RR ${rr}`}
                </span>
              </>
            )}
          </div>

          <ConditionsIndicator match={match} />
        </div>
      </header>

      {/* OVER BALL TRACKER & ON-FIELD BATTER CARDS */}
      <div className="relative flex-1 w-full min-h-0">
        {/* Top Row: 6-Ball Over Tracker + Declare + Bowler Chip (always single row) */}
        <div className="w-full px-2 sm:px-4 land:px-2.5 pt-1.5 land:pt-1 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
          <div
            aria-label="Current over balls"
            className="flex items-center gap-0.5 sm:gap-1.5 shrink-0"
          >
            {Array.from({ length: 6 }).map((_, idx) => {
              const sym = active.currentOverBalls[idx];
              const isW = sym === 'W';
              const isSix = sym === '6';
              const isFour = sym === '4';
              return (
                <span
                  key={idx}
                  className={`w-5 h-5 sm:w-7 sm:h-7 land:w-5 land:h-5 rounded-full border flex items-center justify-center text-[10px] sm:text-xs land:text-[10px] font-mono-num font-bold ${
                    !sym
                      ? 'border-slate-500/45 text-slate-500 bg-[#060f24]/60'
                      : isW
                      ? 'border-rose-400 bg-rose-600 text-white'
                      : isSix
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : isFour
                      ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                      : 'border-emerald-400/70 bg-[#0d1b38] text-slate-100'
                  }`}
                >
                  {sym ?? '·'}
                </span>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 land:gap-1.5 min-w-0 ml-auto">
            {canDeclare && (
              <button
                type="button"
                onClick={onDeclareInnings}
                className="pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 land:px-2 land:py-0.5 rounded-md bg-amber-400/20 border border-amber-400 text-amber-300 hover:bg-amber-400 hover:text-slate-950 text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flag className="w-3 h-3" aria-hidden="true" />
                Declare
              </button>
            )}
            {canSwapOpeningBowler && (
              <button
                type="button"
                data-testid="opening-bowler-change-btn"
                onClick={() => setShowOpeningBowlerPicker(true)}
                className="pointer-events-auto px-1.5 sm:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/70 text-cyan-200 hover:bg-cyan-400 hover:text-slate-950 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Change
              </button>
            )}
            <div
              className={`px-2 sm:px-3 land:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md bg-[#060f24]/85 border border-cyan-500/30 text-[10px] sm:text-xs land:text-[10px] text-slate-200 font-mono-num flex items-center gap-1 sm:gap-1.5 min-w-0 ${
                canDeclare || canSwapOpeningBowler ? 'max-w-[136px] sm:max-w-none land:max-w-none' : 'max-w-[162px] sm:max-w-none land:max-w-none'
              }`}
            >
              <span className="hidden sm:inline shrink-0">Bowler: </span>
              <span className="text-cyan-300 font-semibold truncate">{active.bowlerName}</span>
              <span
                className={`px-1 py-0.5 land:py-0 rounded text-[8.5px] sm:text-[9px] font-bold uppercase shrink-0 ${
                  activeBowlerStyle === 'spin'
                    ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50'
                    : 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                }`}
              >
                {activeBowlerStyle.toUpperCase()}
              </span>
              <span className="shrink-0">({active.bowlerWickets}-{active.bowlerRunsConceded})</span>
            </div>
          </div>
        </div>

        {/* Dynamic D3 Run Rate & Predicted Total Progress Chart (Limited Overs) */}
        {!isTest && screen === 'playing' && (
          <RunRateChart
            innings={active}
            inningsNumber={match.inningsNumber}
            totalOvers={match.totalOvers}
            target={match.target}
          />
        )}

        {/* Dynamic D3 Pitch Mapping Heatmap & Length Trend (Last 6 Balls) */}
        {screen === 'playing' && (
          <PitchMapChart
            balls={active.recentPitchBalls ?? []}
            pitchCondition={match.pitchCondition ?? 'hard'}
            strikerHand={strikerHand}
          />
        )}

        {/* Striker & Non-Striker Cards (Bottom-left & Bottom-right flanks, clear of top/right D3 charts) */}
        <div className="hidden md:flex land:flex absolute left-3 land:left-2.5 bottom-2.5 sm:bottom-3 land:bottom-1.5 items-center gap-2 land:gap-1.5 px-3 land:px-2 py-1.5 sm:py-2 land:py-1 rounded-lg bg-[#060f24]/90 border border-cyan-500/35 max-w-[30vw] xl:max-w-[34vw]">
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold shrink-0 ${
              strikerHand === 'left'
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
            }`}
          >
            {strikerHand === 'left' ? 'LHB' : 'RHB'}
          </span>
          <span className="text-xs land:text-[11px] font-semibold text-white truncate">{striker?.name}*</span>
          <span className="font-mono-num text-xs land:text-[11px] font-bold text-amber-400 shrink-0">
            {striker?.runs ?? 0}({striker?.balls ?? 0})
          </span>
        </div>

        <div className="hidden md:flex land:flex absolute right-3 land:right-2.5 bottom-2.5 sm:bottom-3 land:bottom-1.5 items-center gap-2 land:gap-1.5 px-3 land:px-2 py-1.5 sm:py-2 land:py-1 rounded-lg bg-[#060f24]/90 border border-cyan-500/35 max-w-[30vw] xl:max-w-[34vw]">
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold shrink-0 ${
              nonStrikerHand === 'left'
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
            }`}
          >
            {nonStrikerHand === 'left' ? 'LHB' : 'RHB'}
          </span>
          <span className="text-xs land:text-[11px] font-semibold text-slate-200 truncate">{nonStriker?.name}</span>
          <span className="font-mono-num text-xs land:text-[11px] font-bold text-amber-400 shrink-0">
            {nonStriker?.runs ?? 0}({nonStriker?.balls ?? 0})
          </span>
          <span className="hidden land:inline text-[10px] font-mono-num text-cyan-200/90 border-l border-slate-600/60 pl-1.5 shrink-0">
            P {active.partnershipRuns}({active.partnershipBalls})
          </span>
        </div>

        {/* Partnership badge centered below pitch (tablet/desktop only; docked in footer on mobile portrait & in right badge on short landscape) */}
        <div className="hidden md:block land:!hidden absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 px-3 sm:px-3.5 py-1 rounded-md bg-[#060f24]/88 border border-slate-500/40 text-[11px] sm:text-xs font-mono-num text-slate-200 whitespace-nowrap">
          Partnership: {active.partnershipRuns}({active.partnershipBalls})
        </div>

        {/* AI Thinking indicator */}
        {aiThinking && (
          <div className="absolute top-14 land:top-9 left-1/2 -translate-x-1/2 px-4 land:px-3 py-1.5 land:py-0.5 rounded-md bg-[#060f24]/95 border border-amber-400/60 text-xs land:text-[11px] font-semibold tracking-widest text-amber-300 uppercase">
            AI THINKING...
          </div>
        )}

        {/* Animated Ball Outcome Callout */}
        {lastOutcomeBanner && (
          <div
            key={lastOutcomeBanner.id}
            className="animate-outcome-pop absolute top-1/3 land:top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-7 land:px-4 py-3 land:py-1.5 rounded-xl bg-[#071128]/95 border-2 border-amber-400 shadow-[0_0_32px_rgba(250,204,21,0.35)] text-center"
          >
            <div
              className={`font-display text-4xl sm:text-5xl land:text-2xl font-bold tracking-wider ${
                lastOutcomeBanner.resolution.isWicket
                  ? 'text-rose-400'
                  : lastOutcomeBanner.resolution.isBoundarySix
                  ? 'text-amber-300'
                  : lastOutcomeBanner.resolution.isBoundaryFour
                  ? 'text-cyan-300'
                  : 'text-white'
              }`}
            >
              {lastOutcomeBanner.resolution.outcomeLabel}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM REAL-TIME COMMENTARY BOX & CONTROL DECK */}
      <footer className="pointer-events-auto w-full bg-[#050d20]/96 border-t border-cyan-500/30 px-2 sm:px-5 land:px-2.5 pt-1.5 sm:pt-2 land:pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] land:pb-[max(0.25rem,env(safe-area-inset-bottom))] space-y-1.5 sm:space-y-2 land:space-y-1">
        {/* Docked Mobile Portrait Batters & Partnership Ribbon (keeps cricket field unobstructed) */}
        <div
          data-testid="mobile-batters-dock"
          className="md:hidden land:!hidden max-w-6xl mx-auto flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#08132d] border border-cyan-500/25 text-[10px] font-mono-num"
        >
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <span
              className={`px-1 rounded text-[8px] font-bold shrink-0 ${
                strikerHand === 'left'
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'bg-cyan-500/20 text-cyan-200'
              }`}
            >
              {strikerHand === 'left' ? 'L' : 'R'}
            </span>
            <span className="text-white font-semibold truncate">{striker?.name}*</span>
            <span className="text-amber-300 font-bold shrink-0 tabular-nums">
              {striker?.runs ?? 0}({striker?.balls ?? 0})
            </span>
          </div>

          <div className="flex items-center gap-1 min-w-0 flex-1 justify-center">
            <span
              className={`px-1 rounded text-[8px] font-bold shrink-0 ${
                nonStrikerHand === 'left'
                  ? 'bg-emerald-500/25 text-emerald-300'
                  : 'bg-cyan-500/20 text-cyan-200'
              }`}
            >
              {nonStrikerHand === 'left' ? 'L' : 'R'}
            </span>
            <span className="text-slate-200 truncate">{nonStriker?.name}</span>
            <span className="text-amber-300 font-bold shrink-0 tabular-nums">
              {nonStriker?.runs ?? 0}({nonStriker?.balls ?? 0})
            </span>
          </div>

          <span className="text-cyan-200/90 font-semibold shrink-0 tabular-nums pl-1 border-l border-slate-700/70">
            P {active.partnershipRuns}({active.partnershipBalls})
          </span>
        </div>

        {/* Real-Time Ball-by-Ball Commentary Box */}
        <div
          data-testid="commentary-box"
          role="log"
          aria-live="polite"
          aria-label="Live match commentary"
          className="max-w-6xl mx-auto rounded-md bg-[#08132d] border border-cyan-500/30 px-2.5 sm:px-3 land:px-2.5 py-1 sm:py-1.5 land:py-1 max-h-[42px] sm:max-h-[72px] land:max-h-[26px] overflow-y-auto land:overflow-hidden space-y-1 land:space-y-0"
        >
          {match.mode === 'pvp' && (match.pvpTurnPhase === 'bowl_select' || match.pvpTurnPhase === 'bat_select') && (
            <div className="flex items-start gap-2 text-xs land:text-[11px] text-cyan-200 font-semibold border-b border-cyan-500/20 pb-1 land:pb-0 land:border-none">
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 shrink-0">
                TURN
              </span>
              <span className="land:truncate">
                {match.pvpTurnPhase === 'bowl_select'
                  ? `P1 Bowling (${active.bowlerName}): Select delivery, ${
                      activeBowlerStyle === 'spin' ? 'spin degree' : 'pace speed'
                    } & length, then click BOWL.`
                  : `P2 Batting (${striker?.name}): ${DELIVERY_META[match.pendingDeliveryType].label} · ${
                      LENGTH_META[match.pendingDeliveryLength].label
                    }${
                      isSpinDelivery(match.pendingDeliveryType)
                        ? ` · ${match.pendingSpinDegree ?? selectedSpinDegree}°`
                        : ` · ${match.pendingPaceSpeedKph ?? selectedPaceSpeedKph} kph`
                    } incoming — choose your shot!`}
              </span>
            </div>
          )}

          {match.commentaryLog.map((entry, idx) => (
            <div
              key={entry.id}
              className={`flex items-start gap-2 text-xs land:text-[11px] leading-snug land:leading-tight ${
                idx === 0 ? 'text-slate-100 font-medium' : 'text-slate-400 land:hidden'
              } ${
                match.mode === 'pvp' &&
                (match.pvpTurnPhase === 'bowl_select' || match.pvpTurnPhase === 'bat_select')
                  ? 'land:hidden'
                  : ''
              }`}
            >
              <span className="font-mono-num text-[10px] text-cyan-300/90 shrink-0 pt-0.5 land:pt-0 w-8">
                {entry.overBall}
              </span>
              <span
                className={`font-mono-num text-[10px] font-bold px-1.5 py-0.5 land:py-0 rounded shrink-0 min-w-[22px] text-center ${
                  entry.isWicket
                    ? 'bg-rose-600 text-white'
                    : entry.outcomeSymbol === '6'
                    ? 'bg-amber-400 text-slate-950'
                    : entry.outcomeSymbol === '4'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-[#102046] text-slate-200'
                }`}
              >
                {entry.outcomeSymbol}
              </span>
              <span className="flex-1 land:truncate">
                {getCommentaryEntryText(entry, commentaryLanguage)}
              </span>
              {idx === 0 && (
                <div className="inline-flex items-center gap-1 shrink-0">
                  <div
                    data-testid="hud-commentary-lang-toggle"
                    className="inline-flex items-center rounded border border-cyan-500/35 bg-[#060f24] p-0.5"
                    aria-label="Commentary language"
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-lang-en"
                      aria-pressed={commentaryLanguage === 'en'}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeCommentaryLanguage('en');
                      }}
                      className={`px-1 py-0.5 rounded text-[8.5px] font-mono-num font-bold leading-none cursor-pointer whitespace-nowrap ${
                        commentaryLanguage === 'en'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-lang-hi"
                      aria-pressed={commentaryLanguage === 'hi'}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeCommentaryLanguage('hi');
                      }}
                      className={`px-1 py-0.5 rounded text-[8.5px] font-bold leading-none cursor-pointer whitespace-nowrap ${
                        commentaryLanguage === 'hi'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      हिं
                    </button>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="replay-commentary-btn"
                    aria-label="Speak latest commentary"
                    title={muted ? 'Unmute audio to hear commentary' : 'Speak latest commentary'}
                    disabled={muted}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSpeakLatestCommentary();
                    }}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-mono-num font-bold uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                      isSpeakingCommentary
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                        : voiceCommentaryEnabled && !muted
                        ? 'bg-[#0e1f45] border-cyan-500/40 hover:border-cyan-300 text-cyan-300'
                        : 'bg-[#0b1530] border-slate-700 text-slate-400'
                    }`}
                  >
                    <Radio className={`w-2.5 h-2.5 ${isSpeakingCommentary ? 'animate-pulse' : ''}`} aria-hidden="true" />
                    <span className="hidden sm:inline">{isSpeakingCommentary ? 'On Air' : 'Call'}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="max-w-6xl mx-auto">
          {playerBatting ? (
            <div className="space-y-1.5 sm:space-y-2 land:space-y-1">
              {/* Batting Control Bar: Grounded vs Lofted Elevation Toggle + Shot Power % */}
              <div className="flex flex-col sm:flex-row land:flex-row sm:items-center land:items-center justify-between gap-1.5 sm:gap-2 land:gap-1.5">
                {/* Grounded vs Lofted Toggle */}
                <div
                  data-testid="shot-elevation-toggle"
                  role="group"
                  aria-label="Shot elevation"
                  className="inline-flex items-center p-0.5 rounded-lg bg-[#08132b] border border-cyan-500/40 shrink-0 self-start sm:self-auto"
                >
                  <button
                    type="button"
                    data-testid="elevation-grounded-btn"
                    disabled={controlsLocked}
                    aria-pressed={selectedShotElevation === 'grounded'}
                    onClick={() => onSelectShotElevation('grounded')}
                    title="Play shots along the ground for safe placement — no caught-out risk (Key G)"
                    className={`px-2.5 sm:px-3 land:px-2 py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                      selectedShotElevation === 'grounded'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Grounded [G]
                  </button>
                  <button
                    type="button"
                    data-testid="elevation-lofted-btn"
                    disabled={controlsLocked}
                    aria-pressed={selectedShotElevation === 'lofted'}
                    onClick={() => onSelectShotElevation('lofted')}
                    title="Loft shots over the infield for big boundaries & sixes (Key L)"
                    className={`px-2.5 sm:px-3 land:px-2 py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                      selectedShotElevation === 'lofted'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Lofted [L]
                  </button>
                </div>

                {/* Shot Power % Controller */}
                <div
                  data-testid="shot-power-controller"
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 land:gap-1.5 flex-1 px-2 sm:px-2.5 land:px-2 py-1 sm:py-1.5 land:py-0.5 rounded-lg bg-[#08132b] border border-cyan-500/40 min-w-0"
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <span className="text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Power
                    </span>
                    <span
                      data-testid="shot-power-value"
                      className="font-mono-num text-[11px] sm:text-xs land:text-[11px] font-bold px-2 py-0.5 land:py-0 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 tabular-nums whitespace-nowrap"
                    >
                      {selectedShotPowerPct}% · {getShotPowerLabel(selectedShotPowerPct)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-end min-w-[140px]">
                    <input
                      type="range"
                      min={SHOT_POWER_MIN}
                      max={SHOT_POWER_MAX}
                      step={5}
                      value={selectedShotPowerPct}
                      disabled={controlsLocked}
                      aria-label="Batting shot power percentage"
                      data-testid="shot-power-slider"
                      onChange={(e) => onSelectShotPowerPct(Number(e.target.value))}
                      className="flex-1 sm:flex-initial w-full sm:max-w-[160px] land:max-w-[100px] accent-amber-400 cursor-pointer disabled:opacity-45"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {SHOT_POWER_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={controlsLocked}
                          data-testid={`shot-power-preset-${preset}`}
                          onClick={() => onSelectShotPowerPct(preset)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border transition-colors cursor-pointer disabled:opacity-45 ${
                            selectedShotPowerPct === preset
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-[#0b1838] border-slate-600/70 text-slate-300 hover:border-amber-400/70'
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 land:gap-1">
                {SHOTS_ORDER.map((shot) => {
                  const meta = SHOT_META[shot];
                  return (
                    <button
                      key={shot}
                      type="button"
                      disabled={controlsLocked}
                      onClick={() => onSelectShot(shot)}
                      title={`${meta.description} (${selectedShotElevation === 'lofted' ? 'Lofted' : 'Grounded'} · ${selectedShotPowerPct}% power)`}
                      className={`min-h-[38px] sm:min-h-[44px] land:min-h-[30px] py-1.5 land:py-1 px-1.5 sm:py-2 sm:px-3 rounded-lg bg-[#08132b] border ${meta.border} ${meta.text} font-semibold tracking-wider text-[11px] sm:text-sm land:text-xs transition-colors flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-amber-400`}
                    >
                      <span>{meta.label}</span>
                      <span className="hidden md:inline land:!hidden text-[10px] text-slate-400 font-mono-num">
                        [{meta.keyHint}]
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 sm:space-y-2 land:space-y-1">
              {drsDecisionPath && !match.pendingDrsPopup && screen === 'playing' && (
                <DrsDecisionPath
                  pathState={drsDecisionPath}
                  hasModalOverlay={false}
                  inline
                />
              )}
              {/* Post-Ball Bowler Appeal Bar (NOT OUT dot ball -> Take DRS for LBW or 3rd Umpire for Stumping) */}
              {match.pendingBowlerChallenge && userControlsBowling && !controlsLocked && (() => {
                const challenge = match.pendingBowlerChallenge;
                const lbwProb = challenge.lbwProbability;
                const stumpPct = challenge.stumpingOutPct;
                const probToneClass =
                  lbwProb?.confidenceTier === 'high'
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                    : lbwProb?.confidenceTier === 'medium'
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'bg-rose-500/20 border-rose-400/70 text-rose-200';
                return (
                  <div
                    data-testid="bowler-challenge-bar"
                    className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 land:gap-1.5 px-2.5 land:px-2 py-1.5 land:py-1 rounded-lg bg-[#081533] border border-amber-400/65"
                  >
                    <div className="flex items-start sm:items-center justify-between gap-1.5 w-full sm:w-auto min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                        <span className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-amber-300 shrink-0">
                          NOT OUT · {bowlerChallengeTimeLeftSec}s
                        </span>
                        <span className="text-[11px] land:text-[10px] text-slate-200 truncate">
                          Appeal vs {challenge.strikerName}?
                        </span>
                        {lbwProb && (
                          <span
                            data-testid="bowler-drs-probability"
                            title={lbwProb.hint}
                            className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] font-bold tabular-nums whitespace-nowrap ${probToneClass}`}
                          >
                            {lbwProb.overturnPct > 50
                              ? `LBW ${lbwProb.overturnPct}% · SURE OVERTURN`
                              : `LBW ${lbwProb.overturnPct}% Out · ${lbwProb.retainReviewPct}% Keep`}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label="Dismiss appeal prompt"
                        onClick={onDismissBowlerChallenge}
                        className="sm:hidden w-6 h-6 shrink-0 rounded bg-[#0c1c42] border border-slate-600/70 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                      <button
                        type="button"
                        data-testid="bowler-drs-lbw-btn"
                        disabled={bowlReviewsLeft <= 0}
                        onClick={() => onRequestPostBallDrs('LBW')}
                        className="px-2 sm:px-2.5 land:px-2 py-1 land:py-0.5 rounded bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-mono-num text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        TAKE DRS (LBW) · {bowlReviewsLeft}/{drsMaxReviews}
                      </button>
                      {challenge.isSpin && (
                        <button
                          type="button"
                          data-testid="bowler-umpire-stumping-btn"
                          onClick={() => onRequestPostBallDrs('Stumped')}
                          className="px-2 sm:px-2.5 land:px-2 py-1 land:py-0.5 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-mono-num text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                        >
                          3RD UMP STUMPING{typeof stumpPct === 'number' ? ` (${stumpPct}%)` : ''}
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Dismiss appeal prompt"
                        onClick={onDismissBowlerChallenge}
                        className="hidden sm:flex w-6 h-6 rounded bg-[#0c1c42] border border-slate-600/70 text-slate-300 hover:text-white items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Auto-Detected Bowler Style Control Lock (Pacer vs Spinner) + Side Switch (Over/Around) */}
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2 land:gap-1.5">
                <div className="flex flex-nowrap items-center justify-between sm:justify-start w-full sm:w-auto gap-1.5 sm:gap-2 land:gap-1.5">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-[#08132b] border border-cyan-500/35 shrink-0">
                    <button
                      type="button"
                      disabled={controlsLocked || activeBowlerStyle !== 'pace'}
                      onClick={() => onSelectDeliveryType('fast')}
                      title={
                        activeBowlerStyle !== 'pace'
                          ? 'Locked: Current bowler is a Spinner'
                          : 'Pace & Seam deliveries enabled'
                      }
                      className={`inline-flex items-center gap-1 px-2 sm:px-3 land:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                        effectiveBowlingTab === 'pace'
                          ? 'bg-amber-400 text-slate-950 cursor-pointer'
                          : 'text-slate-500 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      {activeBowlerStyle !== 'pace' && <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />}
                      Pace (5)
                    </button>
                    <button
                      type="button"
                      disabled={controlsLocked || activeBowlerStyle !== 'spin'}
                      onClick={() => onSelectDeliveryType('off_spin')}
                      title={
                        activeBowlerStyle !== 'spin'
                          ? 'Locked: Current bowler is a Pacer'
                          : 'Spin Variations enabled'
                      }
                      className={`inline-flex items-center gap-1 px-2 sm:px-3 land:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap ${
                        effectiveBowlingTab === 'spin'
                          ? 'bg-purple-400 text-slate-950 cursor-pointer'
                          : 'text-slate-500 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      {activeBowlerStyle !== 'spin' && <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />}
                      Spin (6)
                    </button>
                  </div>

                  {/* Bowler Side Selector (Over vs Around the Wicket) */}
                  <div
                    data-testid="bowling-side-toggle"
                    role="group"
                    aria-label="Bowling side"
                    className="inline-flex items-center p-0.5 rounded-lg bg-[#08132b] border border-cyan-500/35 shrink-0"
                  >
                    <button
                      type="button"
                      disabled={controlsLocked}
                      aria-pressed={currentBowlingSide === 'over'}
                      onClick={() => onSelectBowlingSide('over')}
                      className={`px-2 sm:px-2.5 land:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                        currentBowlingSide === 'over'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Over Wkt
                    </button>
                    <button
                      type="button"
                      disabled={controlsLocked}
                      aria-pressed={currentBowlingSide === 'round'}
                      onClick={() => onSelectBowlingSide('round')}
                      className={`px-2 sm:px-2.5 land:px-2 py-0.5 sm:py-1 land:py-0.5 rounded-md text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                        currentBowlingSide === 'round'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Around Wkt
                    </button>
                  </div>

                  <span className="hidden lg:inline land:!hidden text-[10px] font-mono-num text-cyan-200/85">
                    {activeBowlerStyle === 'pace'
                      ? `${active.bowlerName} (Pacer)`
                      : `${active.bowlerName} (Spinner)`}
                  </span>
                </div>

                <div className="hidden sm:flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-mono-num font-semibold px-2 py-0.5 rounded border ${weatherMeta.badgeColor}`}
                  >
                    {renderWeatherIcon(weather, 'w-3 h-3')}
                    {weatherMeta.label} · {weatherMeta.shortLabel}
                  </span>
                  <span
                    className={`inline-block text-[10px] font-mono-num font-semibold px-2 py-0.5 rounded border ${
                      PITCH_META[match.pitchCondition ?? 'hard'].badgeColor
                    }`}
                  >
                    {PITCH_META[match.pitchCondition ?? 'hard'].label} ·{' '}
                    {PITCH_META[match.pitchCondition ?? 'hard'].shortLabel}
                  </span>
                </div>
              </div>

              <div
                className={`grid gap-1.5 sm:gap-2 land:gap-1 ${
                  effectiveBowlingTab === 'spin'
                    ? 'grid-cols-3 sm:grid-cols-6 land:grid-cols-6'
                    : 'grid-cols-3 sm:grid-cols-5 land:grid-cols-5'
                }`}
              >
                {(effectiveBowlingTab === 'spin' ? SPIN_DELIVERY_TYPES : PACE_DELIVERY_TYPES).map(
                  (del) => {
                    const meta = DELIVERY_META[del];
                    const activeSel = selectedDeliveryType === del;
                    return (
                      <button
                        key={del}
                        type="button"
                        disabled={controlsLocked}
                        onClick={() => onSelectDeliveryType(del)}
                        className={`min-h-[34px] sm:min-h-[42px] land:min-h-0 py-1.5 sm:py-2 land:py-1 px-1.5 sm:px-2 land:px-1 rounded-lg border text-[11px] sm:text-xs land:text-[11px] font-semibold tracking-wider transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                          activeSel
                            ? 'bg-cyan-400/20 border-cyan-300 text-white'
                            : `bg-[#08132b] ${meta.border} ${meta.text} hover:bg-[#0e1f45]`
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  }
                )}
              </div>

              {/* Pacer Speed Selector OR Spinner Degree of Spin Controller */}
              {effectiveBowlingTab === 'pace' ? (
                <div
                  data-testid="pace-speed-controller"
                  className="flex flex-col sm:flex-row land:flex-row sm:items-center land:items-center justify-between gap-1 sm:gap-2 land:gap-1.5 px-2 sm:px-2.5 land:px-2 py-1 sm:py-1.5 land:py-1 rounded-lg bg-[#08132b] border border-amber-500/35"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-2 land:gap-1.5 shrink-0">
                    <span className="text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Pace Speed
                    </span>
                    <span
                      data-testid="pace-speed-value"
                      className="font-mono-num text-[11px] sm:text-xs land:text-[11px] font-bold px-2 py-0.5 land:py-0 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 tabular-nums"
                    >
                      {selectedPaceSpeedKph} kph · {getPaceSpeedLabel(selectedPaceSpeedKph)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 land:gap-1.5 w-full sm:w-auto sm:flex-1 sm:min-w-[140px] land:min-w-[100px]">
                    <input
                      type="range"
                      min={PACE_SPEED_MIN}
                      max={PACE_SPEED_MAX}
                      step={1}
                      value={selectedPaceSpeedKph}
                      disabled={controlsLocked}
                      aria-label="Pacer bowling speed in kph"
                      data-testid="pace-speed-slider"
                      onChange={(e) => onSelectPaceSpeedKph(Number(e.target.value))}
                      className="flex-1 sm:flex-initial w-full sm:max-w-[190px] land:max-w-[110px] accent-amber-400 cursor-pointer disabled:opacity-45"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {PACE_SPEED_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={controlsLocked}
                          onClick={() => onSelectPaceSpeedKph(preset)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border transition-colors cursor-pointer disabled:opacity-45 ${
                            selectedPaceSpeedKph === preset
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-[#0b1838] border-slate-600/70 text-slate-300 hover:border-amber-400/70'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="spin-degree-controller"
                  className="flex flex-col sm:flex-row land:flex-row sm:items-center land:items-center justify-between gap-1 sm:gap-2 land:gap-1.5 px-2 sm:px-2.5 land:px-2 py-1 sm:py-1.5 land:py-1 rounded-lg bg-[#08132b] border border-purple-500/40"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-2 land:gap-1.5 shrink-0">
                    <span className="text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      Spin Degree
                    </span>
                    <span
                      data-testid="spin-degree-value"
                      className="font-mono-num text-[11px] sm:text-xs land:text-[11px] font-bold px-2 py-0.5 land:py-0 rounded bg-purple-500/20 border border-purple-400/50 text-purple-200 tabular-nums"
                    >
                      {selectedSpinDegree}° · {getSpinDegreeLabel(selectedSpinDegree)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 land:gap-1.5 w-full sm:w-auto sm:flex-1 sm:min-w-[140px] land:min-w-[100px]">
                    <input
                      type="range"
                      min={SPIN_DEGREE_MIN}
                      max={SPIN_DEGREE_MAX}
                      step={1}
                      value={selectedSpinDegree}
                      disabled={controlsLocked}
                      aria-label="Spinner turn degree"
                      data-testid="spin-degree-slider"
                      onChange={(e) => onSelectSpinDegree(Number(e.target.value))}
                      className="flex-1 sm:flex-initial w-full sm:max-w-[190px] land:max-w-[110px] accent-purple-400 cursor-pointer disabled:opacity-45"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {SPIN_DEGREE_PRESETS.map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          disabled={controlsLocked}
                          onClick={() => onSelectSpinDegree(deg)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold border transition-colors cursor-pointer disabled:opacity-45 ${
                            selectedSpinDegree === deg
                              ? 'bg-purple-400 text-slate-950 border-purple-300'
                              : 'bg-[#0b1838] border-slate-600/70 text-slate-300 hover:border-purple-400/70'
                          }`}
                        >
                          {deg}°
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* In mobile landscape, group Lengths (left 3 cols) + BOWL (right 2 cols) side-by-side to keep field wide open */}
              <div className="space-y-1.5 sm:space-y-2 land:space-y-0 land:grid land:grid-cols-5 land:gap-1.5">
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 land:gap-1 land:col-span-3">
                  {LENGTHS_ORDER.map((len) => {
                    const activeLen = selectedDeliveryLength === len;
                    return (
                      <button
                        key={len}
                        type="button"
                        disabled={controlsLocked}
                        onClick={() => onSelectDeliveryLength(len)}
                        className={`min-h-[34px] sm:min-h-[40px] land:min-h-0 py-1.5 sm:py-2 land:py-1 px-2 sm:px-3 land:px-1.5 rounded-lg border text-[11px] sm:text-xs land:text-[11px] font-semibold tracking-wider transition-colors cursor-pointer whitespace-nowrap disabled:opacity-45 ${
                          activeLen
                            ? 'bg-cyan-500/25 border-cyan-300 text-cyan-200'
                            : 'bg-[#08132b] border-slate-600/60 text-slate-300 hover:border-cyan-400/60'
                        }`}
                      >
                        {LENGTH_META[len].label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={controlsLocked}
                  onClick={onBowl}
                  className="w-full land:col-span-2 min-h-[38px] sm:min-h-[44px] land:min-h-0 py-1.5 sm:py-2.5 land:py-1 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-display text-base sm:text-lg land:text-base tracking-widest uppercase transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  BOWL
                </button>
              </div>
            </div>
          )}
        </div>
      </footer>

      {/* SQUADS & LIVE SCORECARD MODAL */}
      {showScorecard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Squads and Live Scorecard"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/88 flex items-center justify-center p-4 land:p-2"
        >
          <div className="w-full max-w-2xl max-h-[84vh] land:max-h-[92dvh] rounded-xl bg-[#0b1530] border border-cyan-400/50 p-5 land:p-3 flex flex-col gap-4 land:gap-2">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 land:pb-1.5">
              <h2 className="font-display text-2xl sm:text-3xl land:text-xl font-bold tracking-wider text-amber-400">
                PLAYING XI & SCORECARD
              </h2>
              <button
                type="button"
                aria-label="Close squads and scorecard"
                onClick={() => setShowScorecard(false)}
                className="w-8 h-8 land:w-7 land:h-7 rounded-md bg-[#101e42] border border-cyan-500/35 text-slate-200 hover:border-cyan-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 land:grid-cols-2 gap-4 land:gap-2.5 overflow-y-auto pr-1">
              {/* Batting XI + Live Runs */}
              <div className="rounded-lg bg-[#070f24] border border-cyan-500/30 p-3.5 space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-700/60">
                  <div className="flex items-center gap-2">
                    <TeamBadge team={batTeam} size="sm" />
                    <span className="text-sm font-semibold text-white">
                      {batTeam.name} (Batting
                      {isTest && match.inningsNumber === 3 && match.followOnEnforced ? ' · f/o' : ''})
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-amber-400">
                    {active.runs}/{active.wickets}
                  </span>
                </div>
                <div className="space-y-1">
                  {active.batters.map((b, i) => {
                    const isStriker = i === active.strikerIndex && !b.out;
                    const isNonStriker = i === active.nonStrikerIndex && !b.out;
                    return (
                      <div
                        key={b.name}
                        className={`flex items-center justify-between text-xs py-1 px-2 rounded ${
                          isStriker
                            ? 'bg-emerald-950/60 text-emerald-200'
                            : isNonStriker
                            ? 'bg-cyan-950/40 text-cyan-100'
                            : b.out
                            ? 'text-slate-500'
                            : 'text-slate-300'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono-num text-slate-500 mr-1.5">{i + 1}.</span>
                          {b.name}
                          {isStriker ? '*' : ''}
                          {b.out && b.dismissal ? ` (${b.dismissal})` : ''}
                        </span>
                        <span className="font-mono-num font-semibold shrink-0 ml-2">
                          {b.runs}({b.balls})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bowling XI */}
              <div className="rounded-lg bg-[#070f24] border border-cyan-500/30 p-3.5 space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-700/60">
                  <div className="flex items-center gap-2">
                    <TeamBadge team={bowlTeam} size="sm" />
                    <span className="text-sm font-semibold text-white">{bowlTeam.name} (Bowling XI)</span>
                  </div>
                  {maxOversPerBowler !== null && (
                    <span className="font-mono-num text-[11px] font-semibold text-cyan-300 shrink-0">
                      Max {maxOversPerBowler} ov
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {bowlTeam.batters.map((playerName, i) => {
                    const isCurrentBowler = playerName === active.bowlerName;
                    const isAttackOption = bowlTeam.bowlers.includes(playerName);
                    const spell = active.bowlerSpells?.[playerName];
                    return (
                      <div
                        key={playerName}
                        className={`flex items-center justify-between text-xs py-1 px-2 rounded ${
                          isCurrentBowler
                            ? 'bg-amber-950/50 text-amber-200 font-semibold'
                            : 'text-slate-300'
                        }`}
                      >
                        <span className="truncate">
                          <span className="font-mono-num text-slate-500 mr-1.5">{i + 1}.</span>
                          {playerName}
                          <span className="ml-1.5 text-[9px] font-mono-num text-slate-400">
                            ({getBowlingStyle(playerName).toUpperCase()})
                          </span>
                        </span>
                        <span className="text-[10px] font-mono-num text-cyan-300/90 shrink-0 ml-2">
                          {spell && spell.balls > 0
                            ? `${isCurrentBowler ? 'LIVE ' : ''}${spell.wickets}-${spell.runs} (${formatOvers(spell.balls)} ov)`
                            : isCurrentBowler
                            ? `BOWLING (${active.bowlerWickets}-${active.bowlerRunsConceded})`
                            : isAttackOption
                            ? 'Bowler'
                            : 'Fielder'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRS DECISION PATH PROGRESS BAR (Modal active: Signal -> Review -> Verdict) */}
      {drsDecisionPath && match.pendingDrsPopup && screen === 'playing' && (
        <DrsDecisionPath
          pathState={drsDecisionPath}
          hasModalOverlay={Boolean(match.pendingDrsPopup || isOverPopupVisible)}
        />
      )}

      {/* DRS 15s SIGNAL & THIRD UMPIRE REVIEW MODAL */}
      {match.pendingDrsPopup && screen === 'playing' && (
        <DrsThirdUmpireModal
          prompt={match.pendingDrsPopup}
          format={match.format}
          totalOvers={match.originalTotalOvers ?? match.totalOvers}
          timeLeftSec={drsTimeLeftSec}
          onSignalReview={onSignalDrsReview}
          onDeclineReview={onDeclineDrsReview}
          onRevealVerdict={onRevealDrsVerdict}
          onApplyVerdict={onApplyDrsVerdict}
        />
      )}

      {/* MILESTONE CELEBRATION POPUP (50 / 100 / 150 / 200 / 5-FER) */}
      {match.pendingMilestonePopup && !match.pendingDrsPopup && screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Player Milestone Celebration"
          data-testid="milestone-celebration-popup"
          className="pointer-events-auto fixed inset-0 z-40 bg-[#020612]/85 flex items-center justify-center p-4 land:p-2"
        >
          {(() => {
            const ms = match.pendingMilestonePopup;
            const msTeam = getTeamById(ms.teamId);
            const isFiveFer = ms.kind === '5fer';
            const badgeText = isFiveFer ? '5W' : ms.kind;
            return (
              <div className="animate-modal-pop w-full max-w-md max-h-[90vh] land:max-h-[92dvh] overflow-y-auto rounded-xl bg-[#0b1530] border-2 border-amber-400 p-6 land:p-3.5 text-center space-y-4 land:space-y-2.5 shadow-[0_0_44px_rgba(250,204,21,0.38)]">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-16 h-16 land:w-11 land:h-11 rounded-full bg-amber-400/15 border-2 border-amber-400 flex items-center justify-center">
                    <span className="font-display text-3xl land:text-xl font-bold text-amber-300">
                      {badgeText}
                    </span>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 land:py-0.5 rounded-full bg-amber-400/15 border border-amber-400/40 text-[11px] font-mono-num font-bold uppercase tracking-widest text-amber-300">
                  <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  {isFiveFer ? 'Bowling Milestone' : 'Batting Milestone'}
                </div>

                <div>
                  <h2 className="font-display text-3xl sm:text-4xl land:text-2xl font-bold tracking-wider text-amber-300">
                    {ms.title}
                  </h2>
                  <p className="text-xs sm:text-sm land:text-xs text-cyan-200 mt-1 land:mt-0.5">{ms.subtitle}</p>
                </div>

                <div className="p-3.5 land:p-2.5 rounded-lg bg-[#070f24] border border-cyan-500/35 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 text-left">
                    <TeamBadge team={msTeam} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{ms.playerName}</div>
                      <div className="text-[11px] font-mono-num text-cyan-300">{msTeam.name}</div>
                    </div>
                  </div>
                  {isFiveFer ? (
                    <div className="text-right font-mono-num shrink-0">
                      <div className="text-xl land:text-lg font-bold text-rose-300">
                        {ms.wickets}-{ms.runsConceded}
                      </div>
                      <div className="text-[10px] text-slate-400">{ms.oversText} ov</div>
                    </div>
                  ) : (
                    <div className="text-right font-mono-num shrink-0">
                      <div className="text-xl land:text-lg font-bold text-amber-300">
                        {ms.runs}* ({ms.balls})
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {ms.fours ?? 0}x4 · {ms.sixes ?? 0}x6
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onDismissMilestonePopup}
                  className="w-full py-2.5 land:py-2 px-5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
                >
                  {isFiveFer ? 'CELEBRATE 5-FER & CONTINUE ▶' : 'RAISE THE BAT & CONTINUE ▶'}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* NEXT BATTER SELECTION POPUP (ON WICKET DOWN) */}
      {match.pendingBatterPopup &&
        !match.pendingMilestonePopup &&
        screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Next Batter"
          data-testid="next-batter-popup"
          className="pointer-events-auto fixed inset-0 z-35 bg-[#020612]/85 flex items-center justify-center p-4 land:p-2"
        >
          {(() => {
            const prompt = match.pendingBatterPopup;
            const survivingIndex =
              prompt.replacingSlot === 'nonStriker' ? active.strikerIndex : active.nonStrikerIndex;
            const survivingBatter = active.batters[survivingIndex];
            const availableBatters = active.batters
              .map((b, idx) => ({ batter: b, idx }))
              .filter(({ batter, idx }) => !batter.out && idx !== survivingIndex);

            return (
              <div className="animate-modal-pop w-full max-w-md land:max-w-xl max-h-[88vh] land:max-h-[92dvh] rounded-xl bg-[#0b1530] border-2 border-amber-400/80 p-5 land:p-3.5 flex flex-col gap-4 land:gap-2.5 shadow-[0_0_36px_rgba(250,204,21,0.28)]">
                <div className="text-center space-y-1 land:space-y-0.5 border-b border-slate-700/60 pb-3 land:pb-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/50 text-[10px] font-mono-num font-bold uppercase tracking-widest text-rose-300">
                    Wicket #{prompt.wickets} · {batTeam.code} {active.runs}/{active.wickets}
                  </div>
                  <h2 className="font-display text-3xl land:text-2xl font-bold tracking-wider text-amber-400">
                    CHOOSE NEXT BATTER
                  </h2>
                  <p className="text-xs text-slate-300">
                    <span className="text-rose-300 font-semibold">{prompt.dismissedBatterName}</span>{' '}
                    ({prompt.dismissedKind ?? 'Out'}) · Partner:{' '}
                    <span className="text-cyan-300 font-semibold">
                      {survivingBatter?.name} {survivingBatter?.runs ?? 0}({survivingBatter?.balls ?? 0})
                    </span>
                  </p>
                </div>

                <div
                  data-testid="next-batter-list"
                  className="overflow-y-auto grid grid-cols-1 land:grid-cols-2 gap-1.5 pr-1"
                >
                  {availableBatters.map(({ batter, idx }) => {
                    const hand = getBattingHand(batter.name);
                    const isRecommended = idx === prompt.selectedBatterIndex;
                    const isBowler = batTeam.bowlers.includes(batter.name);
                    return (
                      <button
                        key={batter.name}
                        type="button"
                        data-testid={`select-batter-${idx}`}
                        onClick={() => onSelectNextBatter(idx)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 land:py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          isRecommended
                            ? 'bg-amber-400/15 border-amber-400 text-white hover:bg-amber-400/25'
                            : 'bg-[#070f24] border-cyan-500/30 text-slate-200 hover:border-cyan-300 hover:bg-[#0e1f45]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-num text-[11px] text-slate-400 w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="text-sm land:text-xs font-semibold truncate">{batter.name}</span>
                          {isRecommended && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-mono-num font-bold uppercase shrink-0">
                              Next
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isBowler && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[9px] font-mono-num uppercase">
                              {getBowlingStyle(batter.name) === 'spin' ? 'SPIN' : 'PACE'}
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold ${
                              hand === 'left'
                                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                            }`}
                          >
                            {hand === 'left' ? 'LHB' : 'RHB'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* OPENING OVER BOWLER PICKER (AT 0.0 WHEN USER BOWLS) */}
      {showOpeningBowlerPicker && !hasBlockingPopup && screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Opening Bowler"
          data-testid="opening-bowler-popup"
          className="pointer-events-auto fixed inset-0 z-35 bg-[#020612]/85 flex items-center justify-center p-4 land:p-2"
        >
          <div className="animate-modal-pop w-full max-w-md land:max-w-xl max-h-[86vh] land:max-h-[92dvh] rounded-xl bg-[#0b1530] border-2 border-cyan-400/80 p-5 land:p-3.5 flex flex-col gap-4 land:gap-2.5">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 land:pb-2">
              <div>
                <h2 className="font-display text-2xl land:text-xl font-bold tracking-wider text-amber-400">
                  SELECT OPENING BOWLER
                </h2>
                <p className="text-xs text-cyan-300">
                  {bowlTeam.name} Bowling Attack
                  {maxOversPerBowler !== null ? ` · Max ${maxOversPerBowler} ov/bowler` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close opening bowler picker"
                onClick={() => setShowOpeningBowlerPicker(false)}
                className="w-8 h-8 land:w-7 land:h-7 rounded-md bg-[#101e42] border border-cyan-500/35 text-slate-200 hover:border-cyan-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 land:grid-cols-2 gap-1.5 overflow-y-auto pr-1">
              {bowlTeam.bowlers.map((bName) => {
                const isSelected = active.bowlerName === bName;
                const style = getBowlingStyle(bName);
                return (
                  <button
                    key={bName}
                    type="button"
                    onClick={() => {
                      onSelectNextBowler(bName);
                      setShowOpeningBowlerPicker(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 land:py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-400/20 border-cyan-300 text-white'
                        : 'bg-[#070f24] border-cyan-500/30 text-slate-200 hover:border-cyan-300'
                    }`}
                  >
                    <span className="text-sm land:text-xs font-semibold truncate">{bName}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold uppercase shrink-0 ${
                        style === 'spin'
                          ? 'bg-purple-500/25 text-purple-200 border border-purple-400/50'
                          : 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                      }`}
                    >
                      {style.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RAIN DELAY & DLS REVISION POPUP */}
      {match.pendingDlsPopup &&
        !match.pendingMilestonePopup &&
        !match.pendingBatterPopup &&
        screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Rain Delay DLS Target Revision"
          data-testid="dls-rain-popup"
          className="pointer-events-auto fixed inset-0 z-35 bg-[#020612]/88 flex items-center justify-center p-4 land:p-2"
        >
          {(() => {
            const dls = match.pendingDlsPopup;
            return (
              <div className="animate-modal-pop w-full max-w-md land:max-w-xl max-h-[90vh] land:max-h-[92dvh] overflow-y-auto rounded-xl bg-[#0b1530] border-2 border-cyan-400/80 p-5 sm:p-6 land:p-3.5 text-center space-y-4 land:space-y-2.5 shadow-[0_0_40px_rgba(56,189,248,0.32)]">
                <div className="mx-auto w-14 h-14 land:w-10 land:h-10 rounded-full bg-cyan-400/15 border border-cyan-400/50 flex items-center justify-center">
                  <CloudRain className="w-8 h-8 land:w-5 land:h-5 text-cyan-300" aria-hidden="true" />
                </div>

                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[10px] font-mono-num font-bold uppercase tracking-widest text-cyan-300 mb-1.5">
                    Duckworth–Lewis–Stern · {dls.rainChance}% Rain
                  </div>
                  <h2 className="font-display text-3xl land:text-2xl font-bold tracking-wider text-amber-400 leading-tight">
                    {dls.headline}
                  </h2>
                  <p className="text-xs sm:text-sm land:text-xs text-slate-200 mt-1.5 land:mt-1 leading-relaxed">
                    {dls.details}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 land:gap-2 text-left text-xs font-mono-num">
                  <div className="p-3 land:p-2 rounded-lg bg-[#070f24] border border-cyan-500/30">
                    <div className="text-[10px] text-slate-400 uppercase">Overs Allocation</div>
                    <div className="text-base land:text-sm font-bold text-white mt-0.5">
                      {dls.previousOvers} → {dls.revisedOvers} ov
                    </div>
                    <div className="text-[11px] text-rose-300">
                      -{dls.oversLost} {dls.oversLost === 1 ? 'over' : 'overs'} lost
                    </div>
                  </div>
                  <div className="p-3 land:p-2 rounded-lg bg-[#070f24] border border-cyan-500/30">
                    <div className="text-[10px] text-slate-400 uppercase">DLS Resources</div>
                    <div className="text-sm land:text-xs font-bold text-cyan-300 mt-0.5">
                      Inn 1: {dls.team1ResourcesPct}%
                    </div>
                    <div className="text-sm land:text-xs font-bold text-amber-300">
                      Inn 2: {dls.team2ResourcesPct}%
                    </div>
                  </div>
                </div>

                {dls.revisedTarget !== null && (
                  <div className="p-3 land:p-2 rounded-lg bg-[#070f24] border border-amber-400/50 flex items-center justify-between gap-2 text-xs font-mono-num">
                    <span className="text-slate-300 uppercase font-semibold">
                      DLS Target Revised
                    </span>
                    <span className="text-base land:text-sm font-bold text-amber-300">
                      {dls.previousTarget !== null ? `${dls.previousTarget} → ` : ''}
                      {dls.revisedTarget}
                      {dls.parScore !== null ? ` (Par ${dls.parScore})` : ''}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  data-testid="dls-dismiss-btn"
                  onClick={onDismissDlsPopup}
                  className="w-full py-2.5 land:py-2 px-5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
                >
                  {dls.matchEndedByRain
                    ? 'VIEW DLS RESULT ▶'
                    : dls.inningsEndedByRain
                    ? 'GO TO INNINGS BREAK (DLS) ▶'
                    : 'RESUME PLAY ▶'}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* END OF OVER POPUP */}
      {match.pendingOverPopup &&
        !match.pendingMilestonePopup &&
        !match.pendingBatterPopup &&
        !match.pendingDlsPopup &&
        !match.pendingDayPopup &&
        screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Over Completed"
          data-testid="over-complete-popup"
          className={`pointer-events-auto fixed inset-0 z-30 bg-[#020612]/80 flex items-center justify-center ${
            canShowBowlerChallengePath
              ? 'px-4 pb-4 pt-[86px] sm:pt-[98px] land:px-2 land:pb-1.5 land:pt-[58px]'
              : 'p-4 land:p-2'
          }`}
        >
          <div className={`animate-modal-pop w-full max-w-md land:max-w-2xl overflow-y-auto rounded-xl bg-[#0b1530] border-2 border-cyan-400/70 p-5 sm:p-6 land:p-3.5 text-center space-y-4 land:space-y-2.5 shadow-[0_0_36px_rgba(56,189,248,0.25)] ${
            canShowBowlerChallengePath
              ? 'max-h-[calc(100dvh-6rem)] sm:max-h-[calc(100dvh-7rem)] land:max-h-[calc(100dvh-4rem)]'
              : 'max-h-[90vh] land:max-h-[92dvh]'
          }`}>
            <div className="flex flex-col items-center land:flex-row land:justify-between land:gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 land:py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[11px] font-mono-num font-bold uppercase tracking-widest text-cyan-300">
                End of Over {match.pendingOverPopup.overNumber}
              </div>

              <h2 className="font-display text-3xl sm:text-4xl land:text-2xl font-bold tracking-wider text-amber-400 mt-1.5 land:mt-0">
                OVER {match.pendingOverPopup.overNumber} COMPLETE
              </h2>
            </div>

            <div className="space-y-4 land:space-y-0 land:grid land:grid-cols-12 land:gap-3 land:items-start">
              <div className="p-3.5 land:p-2.5 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-3 land:space-y-2 land:col-span-5">
                <div className="flex items-center justify-between text-xs gap-1">
                  <span className="text-slate-300 truncate text-left">
                    Bowler:{' '}
                    <span className="text-white font-semibold">
                      {match.pendingOverPopup.bowlerName}
                    </span>{' '}
                    <span className="text-[10px] font-mono-num text-cyan-300">
                      ({match.pendingOverPopup.bowlerStyle.toUpperCase()})
                    </span>
                  </span>
                  <span className="font-mono-num font-bold text-amber-300 shrink-0">
                    {batTeam.code} {match.pendingOverPopup.teamRuns}/
                    {match.pendingOverPopup.teamWickets}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2 land:gap-1.5">
                  {match.pendingOverPopup.balls.map((sym, i) => (
                    <span
                      key={i}
                      className={`w-7 h-7 land:w-6 land:h-6 rounded-full border flex items-center justify-center text-xs land:text-[11px] font-mono-num font-bold ${
                        sym === 'W'
                          ? 'border-rose-400 bg-rose-600 text-white'
                          : sym === '6'
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : sym === '4'
                          ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : 'border-emerald-400/60 bg-[#0d1b38] text-slate-100'
                      }`}
                    >
                      {sym}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800 text-xs font-mono-num">
                  <div className="p-2 land:p-1.5 rounded bg-[#0c1a3a]">
                    <div className="text-[10px] text-slate-400 uppercase">Runs in Over</div>
                    <div className="text-lg land:text-base font-bold text-amber-400">
                      {match.pendingOverPopup.runsConceded}
                    </div>
                  </div>
                  <div className="p-2 land:p-1.5 rounded bg-[#0c1a3a]">
                    <div className="text-[10px] text-slate-400 uppercase">Wickets in Over</div>
                    <div className="text-lg land:text-base font-bold text-rose-400">
                      {match.pendingOverPopup.wicketsTaken}
                    </div>
                  </div>
                </div>
              </div>

              {userControlsBowling ? (
                <div
                  data-testid="next-bowler-selector"
                  className="p-3 land:p-2.5 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2 land:space-y-1.5 text-left land:col-span-7"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-cyan-300 gap-2">
                    <span className="truncate">
                      Choose Next Bowler ({bowlTeam.code})
                      {maxOversPerBowler !== null ? (
                        <span
                          data-testid="bowler-quota-badge"
                          className="ml-1.5 text-[10px] font-mono-num text-cyan-200/85"
                        >
                          · Max {maxOversPerBowler} ov
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono-num text-amber-300 truncate shrink-0">
                      {match.pendingOverPopup.nextBowlerName}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[168px] land:max-h-[132px] overflow-y-auto pr-0.5">
                    {bowlTeam.bowlers.map((bName) => {
                      const isSelected = match.pendingOverPopup?.nextBowlerName === bName;
                      const spell = active.bowlerSpells?.[bName];
                      const spellBalls = spell?.balls ?? 0;
                      const quotaDone = maxOversPerBowler !== null && spellBalls >= maxOversPerBowler * 6;
                      const hasAlternative = bowlTeam.bowlers.some(
                        (b) =>
                          b !== match.pendingOverPopup?.bowlerName &&
                          (maxOversPerBowler === null ||
                            (active.bowlerSpells?.[b]?.balls ?? 0) < maxOversPerBowler * 6)
                      );
                      const bowledLast =
                        bowlTeam.bowlers.length > 1 &&
                        match.pendingOverPopup?.bowlerName === bName &&
                        hasAlternative;
                      const isDisabled = bowledLast || quotaDone;
                      const style = getBowlingStyle(bName);
                      return (
                        <button
                          key={bName}
                          type="button"
                          disabled={isDisabled}
                          data-selected={isSelected ? 'true' : 'false'}
                          data-quota-done={quotaDone ? 'true' : 'false'}
                          onClick={() => onSelectNextBowler(bName)}
                          className={`flex items-center justify-between gap-1 px-2 py-2 land:py-1.5 rounded-md border text-left text-xs ${
                            isDisabled
                              ? 'bg-[#081129] border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                              : isSelected
                              ? 'bg-cyan-400/20 border-cyan-300 text-white cursor-pointer'
                              : 'bg-[#0c1a3a] border-slate-700/70 text-slate-200 hover:border-cyan-400/70 cursor-pointer'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[11px] sm:text-xs truncate">{bName}</div>
                            <div className="text-[10px] font-mono-num text-slate-400">
                              {quotaDone
                                ? `Quota done (${Math.floor(spellBalls / 6)}/${maxOversPerBowler} ov)`
                                : bowledLast
                                ? `Bowled last over (${formatOvers(spellBalls)}${maxOversPerBowler !== null ? `/${maxOversPerBowler}` : ''} ov)`
                                : spell && spell.balls > 0
                                ? `${spell.wickets}-${spell.runs} (${formatOvers(spell.balls)}${maxOversPerBowler !== null ? `/${maxOversPerBowler}` : ''} ov)`
                                : `0-0 (0.0${maxOversPerBowler !== null ? `/${maxOversPerBowler}` : ''} ov)`}
                            </div>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-num font-bold uppercase shrink-0 ${
                              style === 'spin'
                                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/40'
                                : 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                            }`}
                          >
                            {style.toUpperCase()}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {isChase && runsNeeded !== null && ballsRemaining !== null && (
                    <div className="pt-1 text-center text-xs font-mono-num text-amber-300 font-semibold">
                      Need {runsNeeded} runs in {ballsRemaining} balls
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-xs text-slate-300 space-y-1 land:col-span-7 land:p-3 land:rounded-lg land:bg-[#070f24] land:border land:border-cyan-500/30 land:text-left">
                  <div>
                    Next Bowler:{' '}
                    <span className="text-cyan-300 font-semibold">
                      {match.pendingOverPopup.nextBowlerName}
                    </span>{' '}
                    <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                      {match.pendingOverPopup.nextBowlerStyle.toUpperCase()}
                    </span>
                  </div>
                  {isChase && runsNeeded !== null && ballsRemaining !== null && (
                    <div className="font-mono-num text-amber-300 font-semibold">
                      Need {runsNeeded} runs in {ballsRemaining} balls
                    </div>
                  )}
                </div>
              )}
            </div>

            {match.pendingBowlerChallenge && userControlsBowling && (() => {
              const challenge = match.pendingBowlerChallenge;
              const lbwProb = challenge.lbwProbability;
              const stumpPct = challenge.stumpingOutPct;
              const probToneClass =
                lbwProb?.confidenceTier === 'high'
                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                  : lbwProb?.confidenceTier === 'medium'
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                  : 'bg-rose-500/20 border-rose-400/70 text-rose-200';
              return (
                <div
                  data-testid="over-bowler-challenge-bar"
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 land:py-1.5 rounded-lg bg-[#071128] border border-amber-400/65 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-200">
                    <span className="font-mono-num font-bold text-amber-300">
                      6TH BALL NOT OUT ({bowlerChallengeTimeLeftSec}s)
                    </span>
                    <span>vs {challenge.strikerName}</span>
                    {lbwProb && (
                      <span
                        data-testid="over-bowler-drs-probability"
                        title={lbwProb.hint}
                        className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] font-bold tabular-nums whitespace-nowrap ${probToneClass}`}
                      >
                        {lbwProb.overturnPct > 50
                          ? `LBW ${lbwProb.overturnPct}% · SURE OVERTURN`
                          : `LBW ${lbwProb.overturnPct}% Out · ${lbwProb.retainReviewPct}% Keep`}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="over-bowler-drs-lbw-btn"
                      disabled={bowlReviewsLeft <= 0}
                      onClick={() => onRequestPostBallDrs('LBW')}
                      className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-mono-num text-[11px] font-bold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      TAKE DRS (LBW) · {bowlReviewsLeft}/{drsMaxReviews}
                    </button>
                    {challenge.isSpin && (
                      <button
                        type="button"
                        data-testid="over-bowler-umpire-stumping-btn"
                        onClick={() => onRequestPostBallDrs('Stumped')}
                        className="px-2.5 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-mono-num text-[11px] font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap"
                      >
                        3RD UMP STUMPING{typeof stumpPct === 'number' ? ` (${stumpPct}%)` : ''}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            <button
              type="button"
              onClick={onDismissOverPopup}
              className="w-full py-2.5 land:py-2 px-5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
            >
              CONTINUE NEXT OVER ▶
            </button>
          </div>
        </div>
      )}

      {/* TEST MODE: DAY COMPLETED POPUP WITH SCORECARD */}
      {match.pendingDayPopup?.phase === 'day_completed' &&
        !match.pendingMilestonePopup &&
        !match.pendingBatterPopup &&
        !match.pendingDlsPopup &&
        screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Test Day Completed Scorecard"
          data-testid="day-completed-popup"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/88 flex items-center justify-center p-4 land:p-2"
        >
          <div className="w-full max-w-lg max-h-[86vh] land:max-h-[92dvh] rounded-xl bg-[#0b1530] border-2 border-amber-400/75 p-4 sm:p-6 land:p-3.5 flex flex-col gap-4 land:gap-2.5">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 land:pb-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-6 h-6 land:w-5 land:h-5 text-amber-400 shrink-0" aria-hidden="true" />
                <div className="text-left min-w-0">
                  <h2 className="font-display text-2xl sm:text-3xl land:text-xl font-bold tracking-wider text-amber-400 leading-none">
                    STUMPS · DAY {match.pendingDayPopup.completedDay} COMPLETED
                  </h2>
                  <p className="text-xs font-mono-num text-cyan-300 mt-1">
                    Today: {match.pendingDayPopup.runsToday} runs ·{' '}
                    {match.pendingDayPopup.wicketsToday} wickets ({match.oversPerDay} ov)
                  </p>
                </div>
              </div>
            </div>

            {/* Scorecard Summary */}
            <div className="overflow-y-auto space-y-3 pr-1">
              <div className="p-3 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Match Scorecard
                </div>
                {playedInningsList.map(({ num, inn }) => {
                  const innTeam = getTeamById(inn.battingTeamId);
                  return (
                    <div
                      key={num}
                      className="flex items-center justify-between gap-2 text-xs border-b border-slate-800/70 pb-1.5 last:border-none last:pb-0"
                    >
                      <div className="flex items-center gap-2 font-semibold text-white min-w-0">
                        <TeamBadge team={innTeam} size="sm" />
                        <span className="truncate">
                          {innTeam.name} ({num}
                          {num === 1 ? 'st' : num === 2 ? 'nd' : num === 3 ? 'rd' : 'th'} Inn
                          {num === 3 && match.followOnEnforced ? ' · f/o' : ''})
                        </span>
                      </div>
                      <span className="font-mono-num text-amber-300 font-bold whitespace-nowrap shrink-0">
                        {inn.runs}/{inn.wickets}
                        {inn.declared ? 'd' : ''} ({formatOvers(inn.ballsBowled)} ov)
                      </span>
                    </div>
                  );
                })}
                {testLeadText && (
                  <div className="pt-1.5 text-xs font-semibold text-emerald-300">
                    {testLeadText}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#070f24] border border-cyan-500/25 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Not Out Batters ({batTeam.code})
                  </div>
                  <div className="text-xs text-slate-200 flex items-center justify-between gap-2 font-mono-num">
                    <span className="truncate">
                      {striker?.name}* ({strikerHand === 'left' ? 'LHB' : 'RHB'})
                    </span>
                    <span className="text-amber-300 font-bold shrink-0">
                      {striker?.runs ?? 0}({striker?.balls ?? 0})
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 flex items-center justify-between gap-2 font-mono-num">
                    <span className="truncate">
                      {nonStriker?.name} ({nonStrikerHand === 'left' ? 'LHB' : 'RHB'})
                    </span>
                    <span className="text-amber-300 shrink-0">
                      {nonStriker?.runs ?? 0}({nonStriker?.balls ?? 0})
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#070f24] border border-cyan-500/25 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Bowling Figures ({bowlTeam.code})
                  </div>
                  <div className="text-xs text-slate-200 flex items-center justify-between gap-2 font-mono-num">
                    <span className="truncate">{active.bowlerName}</span>
                    <span className="text-cyan-300 font-bold shrink-0">
                      {active.bowlerWickets}-{active.bowlerRunsConceded}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Overs Today: {match.oversPerDay}.0 / {match.oversPerDay}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToNewDay}
              className="w-full py-3 land:py-2 px-6 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
            >
              PROCEED TO DAY {match.pendingDayPopup.nextDay} ▶
            </button>
          </div>
        </div>
      )}

      {/* TEST MODE: NEW DAY CONTINUOUS START POPUP */}
      {match.pendingDayPopup?.phase === 'new_day' &&
        !match.pendingMilestonePopup &&
        !match.pendingBatterPopup &&
        !match.pendingDlsPopup &&
        screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Test Day"
          data-testid="new-day-popup"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/88 flex items-center justify-center p-4 land:p-2"
        >
          <div className="w-full max-w-md land:max-w-xl max-h-[90vh] land:max-h-[92dvh] overflow-y-auto rounded-xl bg-[#0b1530] border-2 border-cyan-400/75 p-6 land:p-3.5 text-center space-y-5 land:space-y-2.5">
            <div className="mx-auto w-14 h-14 land:w-10 land:h-10 rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center">
              <Sun className="w-8 h-8 land:w-5 land:h-5 text-amber-400" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-4xl land:text-2xl font-bold tracking-wider text-amber-400">
                DAY {match.pendingDayPopup.nextDay} OF 5
              </h2>
              <p className="text-xs font-mono-num text-cyan-300 mt-1 land:mt-0.5">
                Morning Session · {match.oversPerDay} Overs Today ·{' '}
                {PITCH_META[match.pitchCondition ?? 'hard'].label} Pitch ·{' '}
                {TEST_BALL_META[match.testBallMode ?? 'day'].shortLabel}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-200">
                <span>Current Score ({batTeam.code})</span>
                <span className="font-mono-num font-bold text-amber-300">
                  {active.runs}/{active.wickets} ({formatOvers(active.ballsBowled)} ov)
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Opening Bowler</span>
                <span className="text-cyan-300 font-semibold">{active.bowlerName}</span>
              </div>
              {testLeadText && (
                <div className="pt-1.5 border-t border-slate-800 text-emerald-300 font-semibold">
                  {testLeadText}
                </div>
              )}
            </div>

            {userControlsBowling && (
              <div className="p-3 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2 text-left">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  Choose Day {match.pendingDayPopup.nextDay} Opening Bowler
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto">
                  {bowlTeam.bowlers.map((bName) => {
                    const isSelected = active.bowlerName === bName;
                    const bowledLast =
                      bowlTeam.bowlers.length > 1 &&
                      match.pendingDayPopup?.lastBowlerName === bName;
                    const style = getBowlingStyle(bName);
                    return (
                      <button
                        key={bName}
                        type="button"
                        disabled={bowledLast}
                        onClick={() => onSelectNextBowler(bName)}
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-md border text-xs transition-colors ${
                          bowledLast
                            ? 'bg-[#081129] border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                            : isSelected
                            ? 'bg-cyan-400/20 border-cyan-300 text-white cursor-pointer'
                            : 'bg-[#0c1a3a] border-slate-700/70 text-slate-200 hover:border-cyan-400/70 cursor-pointer'
                        }`}
                      >
                        <span className="font-semibold truncate">{bName}</span>
                        <span className="text-[9px] font-mono-num text-cyan-300 uppercase shrink-0">
                          {bowledLast ? 'Last Ov' : style.toUpperCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onContinueNewDay}
              className="w-full py-3 land:py-2 px-6 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
            >
              CONTINUE TO DAY {match.pendingDayPopup.nextDay} ▶
            </button>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {match.isPaused && screen === 'playing' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match Paused"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/85 flex items-center justify-center p-4 land:p-2"
        >
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-xl bg-[#0b1530] border border-cyan-400/50 p-6 land:p-4 text-center space-y-5 land:space-y-3">
            <h2 className="font-display text-3xl land:text-2xl font-bold tracking-wider text-amber-400">
              MATCH PAUSED
            </h2>
            <p className="text-xs font-mono-num text-slate-300">
              {batTeam.code} {active.runs}/{active.wickets} ({formatOvers(active.ballsBowled)}
              {isTest ? ` ov · Day ${match.currentDay}/5` : ` / ${match.totalOvers} ov`})
              {' · '}
              {getStadiumById(match.stadiumId).shortName}
            </p>

            {/* Stadium & Commentary Settings in Pause Modal */}
            <div className="p-3 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2.5 text-left">
              {onChangeStadium && (
                <div>
                  <label
                    htmlFor="pause-stadium-select"
                    className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1"
                  >
                    <Globe2 className="w-3 h-3 text-amber-400" aria-hidden="true" />
                    World Stadium
                  </label>
                  <select
                    id="pause-stadium-select"
                    data-testid="pause-stadium-select"
                    value={match.stadiumId ?? 'lords'}
                    onChange={(e) => onChangeStadium(e.target.value as StadiumId)}
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#0b1530] border border-cyan-500/35 text-xs font-semibold text-white cursor-pointer"
                  >
                    {WORLD_STADIUMS.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.country})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-1">
                  <Languages className="w-3 h-3 text-amber-300" aria-hidden="true" />
                  Commentary Language
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="pause-lang-en"
                    onClick={() => onChangeCommentaryLanguage('en')}
                    className={`py-1.5 px-2 rounded border text-xs font-bold uppercase cursor-pointer ${
                      commentaryLanguage === 'en'
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                        : 'bg-[#0b1530] border-cyan-500/30 text-slate-300 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    data-testid="pause-lang-hi"
                    onClick={() => onChangeCommentaryLanguage('hi')}
                    className={`py-1.5 px-2 rounded border text-xs font-bold cursor-pointer ${
                      commentaryLanguage === 'hi'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-[#0b1530] border-cyan-500/30 text-slate-300 hover:text-white'
                    }`}
                  >
                    हिन्दी (Hindi)
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 land:gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-amber-400 text-slate-950 font-semibold text-sm uppercase tracking-wider hover:bg-amber-300 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Resume Match
              </button>
              {!match.activeTournamentMatchId && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-[#101e42] border border-cyan-500/40 text-cyan-200 font-semibold text-sm uppercase tracking-wider hover:border-cyan-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Restart Match
                </button>
              )}
              <button
                type="button"
                onClick={match.activeTournamentMatchId ? onReturnToTournament : onExitToMenu}
                className="inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-[#101e42] border border-slate-600 text-slate-200 font-semibold text-sm uppercase tracking-wider hover:border-slate-400 cursor-pointer"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                {match.activeTournamentMatchId ? 'Back to Tournament' : 'Main Menu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INNINGS BREAK MODAL */}
      {screen === 'inningsBreak' && (() => {
        const showFollowOnOption =
          isTest && match.inningsNumber === 2 && Boolean(match.followOnEligible);
        const enforcingTeam = getTeamById(match.innings1.battingTeamId, teamCtx);
        const followingTeam = getTeamById(match.innings1.bowlingTeamId, teamCtx);
        const followOnDeficit =
          match.followOnDeficit ??
          Math.max(0, match.innings1.runs - (match.innings2?.runs ?? 0));
        const userDecidesFollowOn =
          showFollowOnOption &&
          (match.followOnDecision === 'pending' ||
            (match.followOnDecision !== 'enforced' &&
              match.followOnDecision !== 'declined' &&
              (match.mode === 'pvp' || match.innings1.battingTeamId === match.homeTeamId)));
        const aiEnforcedFollowOn =
          showFollowOnOption && !userDecidesFollowOn && match.followOnDecision === 'enforced';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Innings Break"
            data-testid="innings-break-modal"
            className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/88 flex items-center justify-center p-4 land:p-2"
          >
            <div className="w-full max-w-md land:max-w-lg max-h-[92dvh] overflow-y-auto rounded-xl bg-[#0b1530] border border-amber-400/60 p-7 land:p-4 text-center space-y-5 land:space-y-3">
              <h2 className="font-display text-4xl land:text-2xl font-bold tracking-wider text-amber-400">
                {isTest ? `INNINGS ${match.inningsNumber} COMPLETE` : 'INNINGS BREAK'}
              </h2>
              <div className="p-4 land:p-3 rounded-lg bg-[#070f24] border border-cyan-500/30 space-y-2.5 land:space-y-1.5">
                {playedInningsList.map(({ num, inn }) => {
                  const innTeam = getTeamById(inn.battingTeamId, teamCtx);
                  return (
                    <div
                      key={num}
                      className="flex items-center justify-between gap-2 text-sm border-b border-slate-800/70 pb-1.5 last:border-none last:pb-0"
                    >
                      <div className="flex items-center gap-2 font-semibold text-white">
                        <TeamBadge team={innTeam} size="sm" />
                        <span>
                          {innTeam.code} ({num}
                          {num === 1 ? 'st' : num === 2 ? 'nd' : 'rd'}
                          {num === 3 && match.followOnEnforced ? ' · f/o' : ''})
                        </span>
                      </div>
                      <div className="font-mono-num text-amber-400 font-bold">
                        {inn.runs}/{inn.wickets}
                        {inn.declared ? 'd' : ''} ({formatOvers(inn.ballsBowled)} ov)
                      </div>
                    </div>
                  );
                })}

                <div className="pt-2 border-t border-slate-700/60 text-sm land:text-xs text-cyan-300 font-semibold">
                  {isTest
                    ? match.inningsNumber === 3 && match.target !== null
                      ? `${getTeamById(active.bowlingTeamId, teamCtx).name} need ${match.target} runs to win`
                      : `${testLeadText ?? `Day ${match.currentDay}/5`}`
                    : match.dlsApplied
                    ? `${getTeamById(match.innings1.bowlingTeamId, teamCtx).name} need ${match.target ?? match.innings1.runs + 1} runs to win (DLS · ${match.innings2MaxOvers ?? match.totalOvers} ov)`
                    : `${getTeamById(match.innings1.bowlingTeamId, teamCtx).name} need ${match.innings1.runs + 1} runs to win`}
                </div>
              </div>

              {showFollowOnOption && (
                <div
                  data-testid="follow-on-panel"
                  className="p-3.5 land:p-2.5 rounded-lg bg-amber-950/35 border border-amber-400/60 space-y-2 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Follow-On Available · Law 14
                    </span>
                    <span className="font-mono-num text-[11px] font-bold text-emerald-300">
                      Lead {followOnDeficit} (≥{TEST_FOLLOW_ON_LEAD_THRESHOLD})
                    </span>
                  </div>
                  {userDecidesFollowOn ? (
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {enforcingTeam.name} lead by <span className="font-bold text-amber-300">{followOnDeficit}</span> runs. As batting-first captain, enforce the follow-on to make {followingTeam.code} bat again or decline to bat 3rd.
                    </p>
                  ) : (
                    <p
                      data-testid="ai-follow-on-status"
                      className="text-xs text-slate-200 leading-relaxed"
                    >
                      {aiEnforcedFollowOn ? (
                        <>
                          <span className="font-bold text-amber-300">{enforcingTeam.name} ENFORCED THE FOLLOW-ON</span> — {followingTeam.name} must bat their 2nd innings straight away.
                        </>
                      ) : (
                        <>
                          <span className="font-bold text-cyan-300">{enforcingTeam.name} DECLINED THE FOLLOW-ON</span> — {enforcingTeam.name} will bat again to extend their {followOnDeficit}-run lead.
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}

              {showFollowOnOption && userDecidesFollowOn ? (
                <div className="flex flex-col gap-2.5 land:gap-2">
                  <button
                    type="button"
                    data-testid="enforce-follow-on-btn"
                    onClick={() => onStartNextInnings(true)}
                    className="w-full py-3 land:py-2 px-5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
                  >
                    ENFORCE FOLLOW-ON ({followingTeam.code} BAT 3RD) ▶
                  </button>
                  <button
                    type="button"
                    data-testid="decline-follow-on-btn"
                    onClick={() => onStartNextInnings(false)}
                    className="w-full py-2.5 land:py-1.5 px-5 rounded-lg bg-[#101e42] border border-cyan-400/60 hover:border-cyan-300 text-cyan-200 font-display text-base land:text-sm font-bold tracking-wider uppercase cursor-pointer"
                  >
                    DECLINE · {enforcingTeam.code} BAT 3RD
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="start-next-innings-btn"
                  onClick={() =>
                    onStartNextInnings(showFollowOnOption ? aiEnforcedFollowOn : undefined)
                  }
                  className="w-full py-3 land:py-2 px-6 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display text-lg land:text-base font-bold tracking-wider uppercase cursor-pointer"
                >
                  START{' '}
                  {match.inningsNumber === 1
                    ? '2ND'
                    : match.inningsNumber === 2
                    ? '3RD'
                    : '4TH'}{' '}
                  INNINGS ▶
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* WTC TOURNAMENT VICTORY SCREEN (WTC FINALS) */}
      {screen === 'result' && wtcVictorySummary && showWtcVictoryModal && (
        <WtcVictoryScreen
          summary={wtcVictorySummary}
          onViewMatchScorecard={() => setShowWtcVictoryModal(false)}
          onReturnToTournament={
            match.activeTournamentMatchId ? onReturnToTournament : undefined
          }
          onExitToMenu={onExitToMenu}
        />
      )}

      {/* MATCH RESULT MODAL */}
      {screen === 'result' && (!wtcVictorySummary || !showWtcVictoryModal) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match Result"
          className="pointer-events-auto fixed inset-0 z-30 bg-[#020612]/90 flex items-center justify-center p-3 sm:p-4 land:p-2"
        >
          <div className="w-full max-w-lg lg:max-w-4xl land:max-w-4xl max-h-[92dvh] land:max-h-[94dvh] overflow-y-auto rounded-xl bg-[#0b1530] border border-amber-400/70 p-4 sm:p-6 land:p-2.5 text-center">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] land:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] gap-4 lg:gap-5 land:gap-2.5 items-start lg:items-center land:items-start">
              <div className="space-y-4 land:space-y-1.5">
                <div className="flex flex-col land:flex-row items-center justify-center gap-1.5 land:gap-2">
                  <div className="mx-auto land:mx-0 w-14 h-14 land:w-7 land:h-7 rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center shrink-0">
                    <Trophy className="w-8 h-8 land:w-4 land:h-4 text-amber-400" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl land:text-xl font-bold tracking-wider text-amber-400 leading-none">
                    MATCH RESULT
                  </h2>
                </div>
                <p className="text-sm sm:text-base land:text-xs font-semibold text-cyan-300">
                  {match.resultSummary}
                </p>

                <div className="grid grid-cols-2 gap-3 land:gap-1.5 text-left">
                  {playedInningsList.map(({ num, inn }) => (
                    <div key={num} className="p-3 land:p-1.5 rounded-lg bg-[#070f24] border border-cyan-500/30">
                      <div className="text-xs land:text-[10px] text-slate-400">
                        {getTeamById(inn.battingTeamId, teamCtx).code} ({num}
                        {num === 1 ? 'st' : num === 2 ? 'nd' : num === 3 ? 'rd' : 'th'} Inn
                        {num === 3 && match.followOnEnforced ? ' · f/o' : ''})
                      </div>
                      <div className="font-display font-mono-num text-2xl land:text-lg font-bold text-white leading-tight">
                        {inn.runs}/{inn.wickets}
                        {inn.declared ? 'd' : ''}
                      </div>
                      <div className="text-[11px] land:text-[10px] font-mono-num text-slate-400">
                        {formatOvers(inn.ballsBowled)} ov
                      </div>
                    </div>
                  ))}
                </div>

                {playerOfTheMatch ? (
                  <div
                    data-testid="potm-award-card"
                    className="p-3 sm:p-3.5 land:p-2 rounded-lg bg-gradient-to-br from-[#0e1b3d] via-[#070f24] to-[#131d36] border border-amber-400/80 shadow-[0_0_24px_rgba(250,204,21,0.18)] space-y-2.5 land:space-y-1.5 text-left"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div
                        data-testid="potm-highlight-badge"
                        className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 land:py-0.5 rounded-md bg-amber-400/20 border border-amber-400/75 text-amber-200 font-mono-num text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider shadow-[0_0_12px_rgba(250,204,21,0.22)] whitespace-nowrap"
                      >
                        <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                        <span>Player of the Match</span>
                        {playerOfTheMatch.roleTag && (
                          <span className="px-1 py-0.5 rounded bg-amber-300/20 border border-amber-300/40 text-amber-100 text-[8.5px] sm:text-[9px]">
                            {playerOfTheMatch.roleTag}
                          </span>
                        )}
                      </div>

                      <div
                        data-testid="potm-impact-points"
                        className="px-1.5 sm:px-2 py-0.5 rounded-md bg-[#0d1c3d] border border-amber-400/50 font-mono-num text-[10px] sm:text-[11px] font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0"
                      >
                        {playerOfTheMatch.points.toFixed(1)} PTS
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                        <TeamBadge team={getTeamById(playerOfTheMatch.teamId, teamCtx)} size="sm" />
                        <div className="min-w-0">
                          <div className="text-base land:text-sm font-bold text-white truncate">
                            {playerOfTheMatch.playerName}
                          </div>
                          <div className="text-[11px] land:text-[10px] font-mono-num text-slate-300 leading-tight">
                            {playerOfTheMatch.summary}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="open-awards-modal-btn"
                        onClick={() => setShowAwardsModal(true)}
                        className="px-2 sm:px-2.5 py-1.5 land:py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/60 text-amber-300 font-mono-num text-[10px] sm:text-[11px] land:text-[10px] font-bold uppercase tracking-wider cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        Full Awards ▶
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 land:grid-cols-4 gap-2 text-center font-mono-num">
                      <div className="px-2 py-1.5 land:py-1 rounded bg-[#0c1a3a] border border-slate-700/70">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">Runs</div>
                        <div className="text-sm land:text-xs font-bold text-amber-300 tabular-nums">
                          {playerOfTheMatch.runs ?? 0}
                          {playerOfTheMatch.notOut && (playerOfTheMatch.ballsFaced ?? 0) > 0 ? '*' : ''}{' '}
                          <span className="text-[10px] text-slate-400">
                            ({playerOfTheMatch.ballsFaced ?? 0})
                          </span>
                        </div>
                      </div>
                      <div className="px-2 py-1.5 land:py-1 rounded bg-[#0c1a3a] border border-slate-700/70">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">Wickets</div>
                        <div className="text-sm land:text-xs font-bold text-rose-400 tabular-nums">
                          {playerOfTheMatch.wickets ?? 0}
                          {(playerOfTheMatch.ballsBowled ?? 0) > 0
                            ? `-${playerOfTheMatch.runsConceded ?? 0}`
                            : ''}
                        </div>
                      </div>
                      <div className="px-2 py-1.5 land:py-1 rounded bg-[#0c1a3a] border border-slate-700/70">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">Economy</div>
                        <div
                          data-testid="potm-result-economy"
                          className="text-sm land:text-xs font-bold text-emerald-300 tabular-nums"
                        >
                          {playerOfTheMatch.economy !== null &&
                          playerOfTheMatch.economy !== undefined
                            ? playerOfTheMatch.economy.toFixed(2)
                            : '—'}
                        </div>
                      </div>
                      <div className="px-2 py-1.5 land:py-1 rounded bg-[#0c1a3a] border border-slate-700/70">
                        <div className="text-[9px] uppercase tracking-wider text-slate-400">
                          Strike Rate
                        </div>
                        <div className="text-sm land:text-xs font-bold text-cyan-300 tabular-nums">
                          {(playerOfTheMatch.strikeRate ?? 0).toFixed(1)}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  topScorer && (
                    <div className="text-xs font-mono-num text-slate-300">
                      Top Scorer: <span className="text-amber-300 font-semibold">{topScorer.name}</span>{' '}
                      {topScorer.runs}({topScorer.balls})
                    </div>
                  )
                )}

                {wtcVictorySummary && (
                  <button
                    type="button"
                    data-testid="reopen-wtc-victory-btn"
                    onClick={() => setShowWtcVictoryModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/70 text-amber-300 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    WTC Tournament Victory & Squad Stats ▶
                  </button>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onExitToMenu}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-[#101e42] border border-cyan-500/40 text-cyan-200 hover:border-cyan-300 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    <Home className="w-4 h-4" aria-hidden="true" />
                    MAIN MENU
                  </button>
                  {match.activeTournamentMatchId ? (
                    <button
                      type="button"
                      onClick={onReturnToTournament}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                    >
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      TOURNAMENT HUB
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-start="true"
                      onClick={onPlayAgain}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 land:py-2 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      PLAY AGAIN
                    </button>
                  )}
                </div>
              </div>

              <WagonWheelChart match={match} />
            </div>
          </div>
        </div>
      )}

      {/* POST-MATCH AWARDS PRESENTATION MODAL */}
      {screen === 'result' && showAwardsModal && postMatchAwards && (
        <PostMatchAwardsModal
          awards={postMatchAwards}
          resultSummary={match.resultSummary}
          format={match.format}
          totalOvers={match.totalOvers}
          onClose={() => setShowAwardsModal(false)}
        />
      )}
    </div>
  );
};
