import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { MenuFlow } from './components/MenuFlow';
import { OfflineIndicator } from './components/PWAInstallButton';
import { BallAnimTrigger, StadiumCanvas } from './components/StadiumCanvas';
import { TournamentHub } from './components/TournamentHub';
import {
  advanceTestDayPopupToNewDay,
  applyDeliveryToMatch,
  beginDrsOrApplyDelivery,
  chooseAiDelivery,
  chooseAiShot,
  clampPaceSpeedKph,
  clampShotPowerPct,
  clampSpinDegree,
  clearBowlerChallenge,
  completeDrsThirdUmpire,
  createInitialMatchState,
  declareTestInnings,
  declineOrExpireDrsReview,
  DEFAULT_PACE_SPEED_KPH,
  DEFAULT_SHOT_POWER_PCT,
  DEFAULT_SPIN_DEGREE,
  dismissDlsPopup,
  dismissMilestonePopup,
  dismissOverPopup,
  getActiveInnings,
  getDeliveryAnimDurationSec,
  isPlayerBattingNow,
  isSpinDelivery,
  requestDrsReview,
  requestPostBallBowlerChallenge,
  resolveDelivery,
  revealDrsVerdict,
  selectNextBatter,
  selectNextBowler,
  startNextInnings,
  startTestNewDay,
} from './game/cricketEngine';
import { translateEventCommentaryToHindi } from './game/commentary';
import { DRS_TIME_LIMIT_SEC } from './game/drs';
import {
  clearSavedMatchSession,
  loadSavedMatchSession,
  SavedMatchSession,
  saveMatchSession,
} from './game/matchStorage';
import { soundFx } from './game/soundFx';
import {
  loadSavedStadiumId,
  resolveStadiumFromVenue,
  saveSelectedStadiumId,
} from './game/stadiums';
import { getBattingHand, getBowlingStyle, getTeamById } from './game/teams';
import {
  buildCommentaryCue,
  loadCommentaryLanguage,
  loadVoiceCommentaryEnabled,
  saveCommentaryLanguage,
  saveVoiceCommentaryEnabled,
  shouldSpeakCommentaryEntry,
} from './game/voiceCommentary';
import {
  applyMatchOutcomeToTournament,
  combinePlayerStatRecords,
  createTournament,
  simulateNextMatches,
  simulateStage,
  simulateTournamentFixture,
} from './game/tournaments';
import {
  BowlingSide,
  CommentaryLanguage,
  DeliveryLength,
  DeliveryResolution,
  DeliveryType,
  Difficulty,
  GameMode,
  MatchFormat,
  MatchState,
  PitchCondition,
  RainChance,
  ScreenId,
  ShotElevation,
  ShotType,
  StadiumId,
  TestBallMode,
  TournamentFixture,
  TournamentPlayerStat,
  TournamentState,
  TournamentType,
} from './game/types';

const ACTIVE_TOURNAMENT_STORAGE_KEY = 'cricket_pro_active_tournament_v1';
const CAREER_ARCHIVE_STORAGE_KEY = 'cricket_pro_stats_archive_v1';

function safeLoadActiveTournament(): TournamentState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ACTIVE_TOURNAMENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TournamentState;
    if (!parsed || !parsed.fixtures || !parsed.standings) return null;
    return {
      ...parsed,
      id: parsed.id || `${parsed.type}-legacy`,
      pitchCondition: parsed.pitchCondition ?? 'hard',
      rainChance: parsed.rainChance ?? 0,
      playerStats: parsed.playerStats ?? {},
    };
  } catch {
    return null;
  }
}

function safeLoadStatsArchive(): Record<string, Record<string, TournamentPlayerStat>> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(CAREER_ARCHIVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const SHOT_KEYS: Record<string, ShotType> = {
  '1': 'drive',
  '2': 'pull',
  '3': 'sweep',
  '4': 'cut',
  '5': 'loft',
  '6': 'defend',
  '7': 'flick',
  '8': 'hook',
};

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initialSavedSession = useMemo(
    () => (autostart ? null : loadSavedMatchSession()),
    [autostart]
  );
  const shouldAutoResume = Boolean(initialSavedSession?.autoResumeOnLoad);

  const [savedSession, setSavedSession] = useState<SavedMatchSession | null>(initialSavedSession);
  const [screen, setScreen] = useState<ScreenId>(() =>
    autostart ? 'playing' : shouldAutoResume && initialSavedSession ? initialSavedSession.screen : 'menu'
  );
  const [mode, setMode] = useState<GameMode>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.mode : 'ai'
  );
  const [format, setFormat] = useState<MatchFormat>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.format : 'limited'
  );
  const [pitchCondition, setPitchCondition] = useState<PitchCondition>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.pitchCondition : 'hard'
  );
  const [rainChance, setRainChance] = useState<RainChance>(() =>
    autostart
      ? 0
      : shouldAutoResume && initialSavedSession
      ? initialSavedSession.match.rainChance ?? 0
      : 25
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.difficulty : 'medium'
  );
  const [homeTeamId, setHomeTeamId] = useState<string | null>(() =>
    autostart ? 'ind' : shouldAutoResume && initialSavedSession ? initialSavedSession.match.homeTeamId : null
  );
  const [awayTeamId, setAwayTeamId] = useState<string | null>(() =>
    autostart ? 'aus' : shouldAutoResume && initialSavedSession ? initialSavedSession.match.awayTeamId : null
  );
  const [totalOvers, setTotalOvers] = useState<number>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.totalOvers : 5
  );
  const [oversPerDay, setOversPerDay] = useState<30 | 60 | 90>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.match.oversPerDay : 90
  );
  const [testBallMode, setTestBallMode] = useState<TestBallMode>(() =>
    shouldAutoResume && initialSavedSession?.match.testBallMode
      ? initialSavedSession.match.testBallMode
      : 'day'
  );
  const [stadiumId, setStadiumId] = useState<StadiumId>(() =>
    autostart
      ? 'lords'
      : shouldAutoResume && initialSavedSession?.match.stadiumId
      ? initialSavedSession.match.stadiumId
      : loadSavedStadiumId()
  );
  const [commentaryLanguage, setCommentaryLanguage] = useState<CommentaryLanguage>(() =>
    loadCommentaryLanguage()
  );

  // Tournament & Series state (hydrated from localStorage)
  const [tournament, setTournament] = useState<TournamentState | null>(() =>
    safeLoadActiveTournament()
  );
  const [statsArchive, setStatsArchive] = useState<
    Record<string, Record<string, TournamentPlayerStat>>
  >(() => safeLoadStatsArchive());
  const [activeFixtureId, setActiveFixtureId] = useState<string | null>(() =>
    shouldAutoResume && initialSavedSession
      ? initialSavedSession.match.activeTournamentMatchId ?? null
      : null
  );

  const careerPlayerStats = useMemo(
    () => combinePlayerStatRecords(Object.values(statsArchive)),
    [statsArchive]
  );

  // Toss state
  const [tossFlipping, setTossFlipping] = useState(false);
  const [tossCall, setTossCall] = useState<'heads' | 'tails' | null>(null);
  const [tossCoinResult, setTossCoinResult] = useState<'heads' | 'tails' | null>(null);
  const [tossWinner, setTossWinner] = useState<'home' | 'away' | null>(null);
  const [aiChoice, setAiChoice] = useState<'bat' | 'bowl' | null>(null);

  // Match state
  const [match, setMatch] = useState<MatchState | null>(() =>
    autostart
      ? createInitialMatchState({
          mode: 'ai',
          difficulty: 'medium',
          homeTeamId: 'ind',
          awayTeamId: 'aus',
          totalOvers: 5,
          homeBatsFirst: true,
          stadiumId: 'lords',
        })
      : shouldAutoResume && initialSavedSession
      ? initialSavedSession.match
      : null
  );
  const [selectedDeliveryType, setSelectedDeliveryType] = useState<DeliveryType>(() => {
    if (shouldAutoResume && initialSavedSession) {
      const style = getBowlingStyle(getActiveInnings(initialSavedSession.match).bowlerName);
      const savedType = initialSavedSession.selectedDeliveryType;
      if (style === 'spin') return isSpinDelivery(savedType) ? savedType : 'off_spin';
      return isSpinDelivery(savedType) ? 'fast' : savedType;
    }
    return 'fast';
  });
  const [selectedDeliveryLength, setSelectedDeliveryLength] = useState<DeliveryLength>(() =>
    shouldAutoResume && initialSavedSession ? initialSavedSession.selectedDeliveryLength : 'good'
  );
  const [selectedPaceSpeedKph, setSelectedPaceSpeedKph] = useState<number>(() =>
    shouldAutoResume && initialSavedSession
      ? clampPaceSpeedKph(initialSavedSession.selectedPaceSpeedKph ?? DEFAULT_PACE_SPEED_KPH)
      : DEFAULT_PACE_SPEED_KPH
  );
  const [selectedSpinDegree, setSelectedSpinDegree] = useState<number>(() =>
    shouldAutoResume && initialSavedSession
      ? clampSpinDegree(initialSavedSession.selectedSpinDegree ?? DEFAULT_SPIN_DEGREE)
      : DEFAULT_SPIN_DEGREE
  );
  const [selectedShotPowerPct, setSelectedShotPowerPct] = useState<number>(() =>
    shouldAutoResume && initialSavedSession
      ? clampShotPowerPct(initialSavedSession.selectedShotPowerPct ?? DEFAULT_SHOT_POWER_PCT)
      : DEFAULT_SHOT_POWER_PCT
  );
  const [selectedShotElevation, setSelectedShotElevation] = useState<ShotElevation>(() =>
    shouldAutoResume && initialSavedSession?.selectedShotElevation
      ? initialSavedSession.selectedShotElevation
      : 'grounded'
  );
  const [isAnimatingBall, setIsAnimatingBall] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [animTrigger, setAnimTrigger] = useState<BallAnimTrigger | null>(null);
  const [lastOutcomeBanner, setLastOutcomeBanner] = useState<{
    id: number;
    resolution: DeliveryResolution;
  } | null>(null);
  const [pendingScreenAfterMilestone, setPendingScreenAfterMilestone] = useState<
    'inningsBreak' | 'result' | null
  >(null);
  const [drsTimeLeftSec, setDrsTimeLeftSec] = useState<number>(DRS_TIME_LIMIT_SEC);
  const [bowlerChallengeTimeLeftSec, setBowlerChallengeTimeLeftSec] = useState<number>(
    DRS_TIME_LIMIT_SEC
  );
  const [muted, setMuted] = useState(false);
  const [voiceCommentaryEnabled, setVoiceCommentaryEnabled] = useState<boolean>(() =>
    loadVoiceCommentaryEnabled()
  );
  const [isSpeakingCommentary, setIsSpeakingCommentary] = useState(false);

  const pendingResolutionRef = useRef<DeliveryResolution | null>(null);
  const timersRef = useRef<number[]>([]);
  const animCounterRef = useRef(0);
  const lastSpokenLogIdRef = useRef<number | null>(
    shouldAutoResume && initialSavedSession
      ? initialSavedSession.match.commentaryLog[0]?.id ?? null
      : null
  );
  const lastSpokenDeliveryTextRef = useRef<string | null>(null);
  const lastSpokenMilestoneKeyRef = useRef<string | null>(null);
  const lastSpokenResultRef = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    soundFx.commentaryEnabled = voiceCommentaryEnabled;
    soundFx.setSpeechListener(setIsSpeakingCommentary);
    return () => {
      soundFx.setSpeechListener(null);
      soundFx.stopCommentary();
    };
  }, [voiceCommentaryEnabled]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Sync document.body.dataset.state for predictable game shell state
  useEffect(() => {
    if (screen === 'playing') {
      document.body.dataset.state = match?.isPaused ? 'paused' : 'playing';
    } else if (screen === 'inningsBreak' || screen === 'result') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen, match?.isPaused]);

  // Apply completed match results to active tournament automatically (idempotent)
  useEffect(() => {
    if (match?.matchComplete && match.activeTournamentMatchId) {
      const fixId = match.activeTournamentMatchId;
      setTournament((prev) => (prev ? applyMatchOutcomeToTournament(prev, fixId, match) : prev));
    }
  }, [match]);

  // Persist active tournament & archive player statistics across reloads
  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      if (tournament) {
        window.localStorage.setItem(ACTIVE_TOURNAMENT_STORAGE_KEY, JSON.stringify(tournament));
        if (Object.keys(tournament.playerStats ?? {}).length > 0) {
          setStatsArchive((prev) => {
            if (prev[tournament.id] === tournament.playerStats) return prev;
            const next = { ...prev, [tournament.id]: tournament.playerStats };
            window.localStorage.setItem(CAREER_ARCHIVE_STORAGE_KEY, JSON.stringify(next));
            return next;
          });
        }
      }
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, [tournament]);

  // Auto-save active match state across reloads & browser restarts
  useEffect(() => {
    if (autostart) return;
    if ((screen === 'playing' || screen === 'inningsBreak') && match && !match.matchComplete) {
      const nextSession: SavedMatchSession = {
        version: 1,
        screen,
        autoResumeOnLoad: true,
        savedAt: Date.now(),
        selectedDeliveryType,
        selectedDeliveryLength,
        selectedPaceSpeedKph,
        selectedSpinDegree,
        selectedShotPowerPct,
        selectedShotElevation,
        match: {
          ...match,
          isPaused: false,
        },
      };
      saveMatchSession(nextSession);
      setSavedSession(nextSession);
    } else if (match?.matchComplete || screen === 'result') {
      clearSavedMatchSession();
      setSavedSession(null);
    }
  }, [
    autostart,
    screen,
    match,
    selectedDeliveryType,
    selectedDeliveryLength,
    selectedPaceSpeedKph,
    selectedSpinDegree,
    selectedShotPowerPct,
    selectedShotElevation,
  ]);

  const handleNavigate = useCallback((next: ScreenId) => {
    soundFx.playClick();
    if (next === 'mode') {
      setActiveFixtureId(null);
    }
    setScreen(next);
  }, []);

  const handleSelectMode = useCallback((chosenMode: GameMode) => {
    soundFx.playClick();
    setActiveFixtureId(null);
    setMode(chosenMode);
    setScreen(chosenMode === 'ai' ? 'difficulty' : 'teams');
  }, []);

  const handleSelectFormat = useCallback((chosenFormat: MatchFormat) => {
    soundFx.playClick();
    setFormat(chosenFormat);
  }, []);

  const handleSelectTestBallMode = useCallback((chosenBallMode: TestBallMode) => {
    soundFx.playClick();
    setTestBallMode(chosenBallMode);
  }, []);

  const handleSelectPitch = useCallback((chosenPitch: PitchCondition) => {
    soundFx.playClick();
    setPitchCondition(chosenPitch);
  }, []);

  const handleSelectRainChance = useCallback((chosenRain: RainChance) => {
    soundFx.playClick();
    setRainChance(chosenRain);
  }, []);

  const handleSelectStadium = useCallback((chosenStadium: StadiumId) => {
    soundFx.playClick();
    setStadiumId(chosenStadium);
    saveSelectedStadiumId(chosenStadium);
  }, []);

  const handleChangeActiveMatchStadium = useCallback((chosenStadium: StadiumId) => {
    soundFx.playClick();
    setStadiumId(chosenStadium);
    saveSelectedStadiumId(chosenStadium);
    setMatch((prev) => (prev ? { ...prev, stadiumId: chosenStadium } : prev));
  }, []);

  const handleChangeCommentaryLanguage = useCallback((lang: CommentaryLanguage) => {
    soundFx.playClick();
    soundFx.stopCommentary();
    setCommentaryLanguage(lang);
    saveCommentaryLanguage(lang);
  }, []);

  const handleSelectDifficulty = useCallback((chosenDiff: Difficulty) => {
    soundFx.playClick();
    setDifficulty(chosenDiff);
    setScreen('teams');
  }, []);

  const handleSelectTeam = useCallback(
    (teamId: string) => {
      soundFx.playClick();
      if (homeTeamId === teamId) {
        setHomeTeamId(null);
        return;
      }
      if (awayTeamId === teamId) {
        setAwayTeamId(null);
        return;
      }
      if (!homeTeamId) {
        setHomeTeamId(teamId);
      } else if (!awayTeamId) {
        setAwayTeamId(teamId);
      } else {
        setAwayTeamId(teamId);
      }
    },
    [homeTeamId, awayTeamId]
  );

  const handleClearTeamSlot = useCallback((slot: 'home' | 'away') => {
    soundFx.playClick();
    if (slot === 'home') setHomeTeamId(null);
    else setAwayTeamId(null);
  }, []);

  const handleSelectOvers = useCallback(
    (overs: number) => {
      soundFx.playClick();
      if (format === 'test') {
        const opd = overs === 30 || overs === 60 || overs === 90 ? overs : 90;
        setOversPerDay(opd);
        setTotalOvers(opd);
      } else {
        setTotalOvers(overs);
      }
      setTossFlipping(false);
      setTossCall(null);
      setTossCoinResult(null);
      setTossWinner(null);
      setAiChoice(null);
      setScreen('toss');
    },
    [format]
  );

  const handleCallToss = useCallback(
    (call: 'heads' | 'tails') => {
      if (tossFlipping || tossCoinResult) return;
      soundFx.playCoinFlip();
      setTossCall(call);
      setTossFlipping(true);

      const t = window.setTimeout(() => {
        const result: 'heads' | 'tails' = Math.random() < 0.5 ? 'heads' : 'tails';
        const winner: 'home' | 'away' = result === call ? 'home' : 'away';
        setTossCoinResult(result);
        setTossWinner(winner);
        setAiChoice(winner === 'away' && mode === 'ai' ? (Math.random() < 0.5 ? 'bat' : 'bowl') : null);
        setTossFlipping(false);
      }, 1600);
      timersRef.current.push(t);
    },
    [tossFlipping, tossCoinResult, mode]
  );

  const handleStartFromToss = useCallback(
    (homeBatsFirst: boolean) => {
      if (!homeTeamId || !awayTeamId) return;
      soundFx.playClick();
      clearTimers();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const initial = createInitialMatchState({
        mode,
        format,
        pitchCondition,
        rainChance,
        stadiumId,
        testBallMode: format === 'test' ? testBallMode : undefined,
        difficulty,
        homeTeamId,
        awayTeamId,
        totalOvers,
        oversPerDay,
        homeBatsFirst,
        tossWinner,
        tossCoinResult,
        activeTournamentMatchId: activeFixtureId ?? undefined,
      });
      const openingStyle = getBowlingStyle(getActiveInnings(initial).bowlerName);
      setSelectedDeliveryType(openingStyle === 'spin' ? 'off_spin' : 'fast');
      setMatch(initial);
      setIsAnimatingBall(false);
      setAiThinking(false);
      setLastOutcomeBanner(null);
      setPendingScreenAfterMilestone(null);
      setScreen('playing');
    },
    [
      homeTeamId,
      awayTeamId,
      mode,
      format,
      pitchCondition,
      rainChance,
      stadiumId,
      testBallMode,
      difficulty,
      totalOvers,
      oversPerDay,
      tossWinner,
      tossCoinResult,
      activeFixtureId,
      clearTimers,
    ]
  );

  const triggerDeliveryAnimation = useCallback(
    (
      deliveryType: DeliveryType,
      deliveryLength: DeliveryLength,
      resolution: DeliveryResolution,
      paceSpeedKph?: number,
      spinDegree?: number
    ) => {
      pendingResolutionRef.current = resolution;
      setIsAnimatingBall(true);
      animCounterRef.current += 1;
      const id = animCounterRef.current;
      setAnimTrigger({ id, deliveryType, deliveryLength, paceSpeedKph, spinDegree, resolution });

      const durationSec = getDeliveryAnimDurationSec(
        deliveryType,
        paceSpeedKph,
        match?.weatherCondition ?? 'clear',
        Boolean(match?.pendingDlsPopup)
      );
      const contactDelayMs = Math.round(durationSec * 450);

      // Bat contact sound around 45% of ball flight
      const contactTimer = window.setTimeout(() => {
        if (resolution.isWicket) {
          soundFx.playWicket();
        } else if (resolution.isBoundarySix) {
          soundFx.playBatHit('massive');
          soundFx.playBoundaryCheer(true);
        } else if (resolution.isBoundaryFour) {
          soundFx.playBatHit('crisp');
          soundFx.playBoundaryCheer(false);
        } else {
          soundFx.playBatHit('soft');
        }
        setLastOutcomeBanner({ id, resolution });
      }, contactDelayMs);

      const voiceTimer = window.setTimeout(() => {
        if (!soundFx.muted && soundFx.commentaryEnabled) {
          const cue = buildCommentaryCue({
            text: resolution.commentary,
            textHi: resolution.commentaryHi,
            textHinglish: resolution.commentaryHinglish,
            language: commentaryLanguage,
            isWicket: resolution.isWicket,
            isBoundary: resolution.isBoundaryFour || resolution.isBoundarySix,
            outcomeSymbol: resolution.ballSymbol,
            eventKind: 'delivery',
          });
          if (soundFx.speakCommentary(cue)) {
            lastSpokenDeliveryTextRef.current = resolution.commentary;
          }
        }
      }, contactDelayMs + 160);

      const bannerClear = window.setTimeout(() => {
        setLastOutcomeBanner((cur) => (cur?.id === id ? null : cur));
      }, contactDelayMs + 1550);

      timersRef.current.push(contactTimer, voiceTimer, bannerClear);
    },
    [match?.weatherCondition, match?.pendingDlsPopup, commentaryLanguage]
  );

  const handlePostDeliveryTransitions = useCallback(
    (applied: {
      nextState: MatchState;
      enteredInningsBreak: boolean;
      matchFinished: boolean;
    }) => {
      const hasEndingPopup =
        Boolean(applied.nextState.pendingMilestonePopup) ||
        Boolean(applied.nextState.pendingDlsPopup);
      if (hasEndingPopup) {
        if (applied.enteredInningsBreak) {
          setPendingScreenAfterMilestone('inningsBreak');
        } else if (applied.matchFinished) {
          setPendingScreenAfterMilestone('result');
        }
      } else if (applied.enteredInningsBreak) {
        const t = window.setTimeout(() => setScreen('inningsBreak'), 450);
        timersRef.current.push(t);
      } else if (applied.matchFinished) {
        const t = window.setTimeout(() => setScreen('result'), 550);
        timersRef.current.push(t);
      }
    },
    []
  );

  const handleAnimationComplete = useCallback(() => {
    const res = pendingResolutionRef.current;
    pendingResolutionRef.current = null;
    setIsAnimatingBall(false);
    if (!res) return;

    setMatch((prev) => {
      if (!prev) return prev;
      const outcome = beginDrsOrApplyDelivery(prev, res);
      if (outcome.drsOpened && outcome.nextState.pendingDrsPopup) {
        if (outcome.nextState.pendingDrsPopup.phase === 'signal') {
          setDrsTimeLeftSec(DRS_TIME_LIMIT_SEC);
        } else {
          soundFx.playDrsSignal();
        }
      } else {
        handlePostDeliveryTransitions(outcome);
      }
      return outcome.nextState;
    });
  }, [handlePostDeliveryTransitions]);

  const handleSignalDrsReview = useCallback(() => {
    soundFx.playDrsSignal();
    setMatch((prev) => (prev ? requestDrsReview(prev) : prev));
  }, []);

  const handleDeclineDrsReview = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => {
      if (!prev || !prev.pendingDrsPopup) return prev;
      const applied = declineOrExpireDrsReview(prev);
      handlePostDeliveryTransitions(applied);
      return applied.nextState;
    });
  }, [handlePostDeliveryTransitions]);

  const handleRevealDrsVerdict = useCallback(() => {
    setMatch((prev) => {
      if (!prev || !prev.pendingDrsPopup || prev.pendingDrsPopup.phase !== 'third_umpire') {
        return prev;
      }
      const next = revealDrsVerdict(prev);
      const isOut = Boolean(next.pendingDrsPopup?.finalDecisionIsOut);
      soundFx.playDrsVerdict(isOut);
      return next;
    });
  }, []);

  const handleApplyDrsVerdict = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => {
      if (!prev || !prev.pendingDrsPopup) return prev;
      const applied = completeDrsThirdUmpire(prev);
      handlePostDeliveryTransitions(applied);
      return applied.nextState;
    });
  }, [handlePostDeliveryTransitions]);

  // DRS 15-second signal countdown timer
  const drsPopupId = match?.pendingDrsPopup?.id;
  const drsPopupPhase = match?.pendingDrsPopup?.phase;
  useEffect(() => {
    if (screen !== 'playing' || !match || match.isPaused || drsPopupPhase !== 'signal') {
      return;
    }
    setDrsTimeLeftSec(DRS_TIME_LIMIT_SEC);
    const intervalId = window.setInterval(() => {
      setDrsTimeLeftSec((sec) => {
        if (sec <= 1) {
          window.clearInterval(intervalId);
          setMatch((prev) => {
            if (!prev || prev.pendingDrsPopup?.phase !== 'signal') return prev;
            const applied = declineOrExpireDrsReview(prev);
            handlePostDeliveryTransitions(applied);
            return applied.nextState;
          });
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [screen, drsPopupId, drsPopupPhase, match?.isPaused, handlePostDeliveryTransitions]);

  // Third Umpire automated camera progression -> reveals verdict cleanly after ~1.35s
  useEffect(() => {
    if (screen !== 'playing' || !match || match.isPaused || drsPopupPhase !== 'third_umpire') {
      return;
    }
    const timerId = window.setTimeout(() => {
      handleRevealDrsVerdict();
    }, 1350);
    return () => window.clearTimeout(timerId);
  }, [screen, drsPopupId, drsPopupPhase, match?.isPaused, handleRevealDrsVerdict]);

  const handleRequestPostBallDrs = useCallback((appealType: 'LBW' | 'Stumped') => {
    soundFx.playDrsSignal();
    setMatch((prev) => (prev ? requestPostBallBowlerChallenge(prev, appealType) : prev));
  }, []);

  const handleDismissBowlerChallenge = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => (prev ? clearBowlerChallenge(prev) : prev));
  }, []);

  // Post-ball non-blocking 15s bowler DRS/stumping challenge countdown
  const bowlerChallengeId = match?.pendingBowlerChallenge?.id;
  useEffect(() => {
    if (
      screen !== 'playing' ||
      !match ||
      match.isPaused ||
      match.pendingDrsPopup ||
      !bowlerChallengeId
    ) {
      return;
    }
    setBowlerChallengeTimeLeftSec(DRS_TIME_LIMIT_SEC);
    const intervalId = window.setInterval(() => {
      setBowlerChallengeTimeLeftSec((sec) => {
        if (sec <= 1) {
          window.clearInterval(intervalId);
          setMatch((prev) => (prev ? clearBowlerChallenge(prev) : prev));
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [screen, bowlerChallengeId, match?.isPaused, match?.pendingDrsPopup]);

  const handleSelectShot = useCallback(
    (shot: ShotType) => {
      if (
        !match ||
        isAnimatingBall ||
        aiThinking ||
        match.isPaused ||
        match.pendingDrsPopup ||
        match.pendingMilestonePopup ||
        match.pendingBatterPopup ||
        match.pendingDlsPopup ||
        match.pendingOverPopup ||
        match.pendingDayPopup ||
        screen !== 'playing'
      ) {
        return;
      }
      if (!isPlayerBattingNow(match)) return;

      soundFx.playClick();
      const active = getActiveInnings(match);
      const striker = active.batters[active.strikerIndex];
      const bowlerStyle = getBowlingStyle(active.bowlerName);

      let deliveryType: DeliveryType = match.pendingDeliveryType;
      let deliveryLength: DeliveryLength = match.pendingDeliveryLength;
      let paceSpeedKph: number | undefined = match.pendingPaceSpeedKph ?? selectedPaceSpeedKph;
      let spinDegree: number | undefined = match.pendingSpinDegree ?? selectedSpinDegree;

      if (match.mode === 'ai') {
        const aiDel = chooseAiDelivery(
          match.difficulty,
          Math.random,
          match.pitchCondition,
          bowlerStyle,
          match.weatherCondition ?? 'clear'
        );
        deliveryType = aiDel.type;
        deliveryLength = aiDel.length;
        paceSpeedKph = aiDel.paceSpeedKph;
        spinDegree = aiDel.spinDegree;
      }

      const resolution = resolveDelivery({
        shot,
        deliveryType,
        deliveryLength,
        difficulty: match.difficulty,
        playerIsBatting: true,
        strikerName: striker?.name ?? 'Batter',
        bowlerName: active.bowlerName,
        format: match.format,
        pitchCondition: match.pitchCondition,
        weatherCondition: match.weatherCondition ?? 'clear',
        testBallMode: match.testBallMode,
        ballsToday: match.ballsToday,
        oversPerDay: match.oversPerDay,
        bowlingSide: match.bowlingSide ?? 'over',
        paceSpeedKph,
        spinDegree,
        shotPowerPct: selectedShotPowerPct,
        shotElevation: selectedShotElevation,
      });

      triggerDeliveryAnimation(deliveryType, deliveryLength, resolution, paceSpeedKph, spinDegree);
    },
    [
      match,
      isAnimatingBall,
      aiThinking,
      screen,
      selectedPaceSpeedKph,
      selectedSpinDegree,
      selectedShotPowerPct,
      selectedShotElevation,
      triggerDeliveryAnimation,
    ]
  );

  const handleBowl = useCallback(() => {
    if (
      !match ||
      isAnimatingBall ||
      aiThinking ||
      match.isPaused ||
      match.pendingDrsPopup ||
      match.pendingMilestonePopup ||
      match.pendingBatterPopup ||
      match.pendingDlsPopup ||
      match.pendingOverPopup ||
      match.pendingDayPopup ||
      screen !== 'playing'
    ) {
      return;
    }
    if (isPlayerBattingNow(match)) return;

    soundFx.playClick();
    const active = getActiveInnings(match);
    const bowlerStyle = getBowlingStyle(active.bowlerName);
    const effectiveDeliveryType: DeliveryType =
      bowlerStyle === 'spin'
        ? isSpinDelivery(selectedDeliveryType)
          ? selectedDeliveryType
          : 'off_spin'
        : isSpinDelivery(selectedDeliveryType)
        ? 'fast'
        : selectedDeliveryType;
    const isSpin = isSpinDelivery(effectiveDeliveryType);
    const bowledSpeed = !isSpin ? selectedPaceSpeedKph : undefined;
    const bowledSpinDeg = isSpin ? selectedSpinDegree : undefined;

    if (match.mode === 'pvp') {
      setMatch((prev) =>
        prev
          ? {
              ...prev,
              pendingBowlerChallenge: null,
              pendingDeliveryType: effectiveDeliveryType,
              pendingDeliveryLength: selectedDeliveryLength,
              pendingPaceSpeedKph: bowledSpeed,
              pendingSpinDegree: bowledSpinDeg,
              pvpTurnPhase: 'bat_select',
            }
          : prev
      );
      return;
    }

    if (match.pendingBowlerChallenge) {
      setMatch((prev) => (prev ? clearBowlerChallenge(prev) : prev));
    }

    // PvAI: player bowls, AI thinks briefly and chooses shot
    setAiThinking(true);
    const t = window.setTimeout(() => {
      setAiThinking(false);
      const currentActive = getActiveInnings(match);
      const striker = currentActive.batters[currentActive.strikerIndex];
      const aiShot = chooseAiShot(match.difficulty, effectiveDeliveryType, selectedDeliveryLength);
      const resolution = resolveDelivery({
        shot: aiShot,
        deliveryType: effectiveDeliveryType,
        deliveryLength: selectedDeliveryLength,
        difficulty: match.difficulty,
        playerIsBatting: false,
        strikerName: striker?.name ?? 'Batter',
        bowlerName: currentActive.bowlerName,
        format: match.format,
        pitchCondition: match.pitchCondition,
        weatherCondition: match.weatherCondition ?? 'clear',
        testBallMode: match.testBallMode,
        ballsToday: match.ballsToday,
        oversPerDay: match.oversPerDay,
        bowlingSide: match.bowlingSide ?? 'over',
        paceSpeedKph: bowledSpeed,
        spinDegree: bowledSpinDeg,
      });
      triggerDeliveryAnimation(
        effectiveDeliveryType,
        selectedDeliveryLength,
        resolution,
        bowledSpeed,
        bowledSpinDeg
      );
    }, 360);
    timersRef.current.push(t);
  }, [
    match,
    isAnimatingBall,
    aiThinking,
    screen,
    selectedDeliveryType,
    selectedDeliveryLength,
    selectedPaceSpeedKph,
    selectedSpinDegree,
    triggerDeliveryAnimation,
  ]);

  const handleSelectBowlingSide = useCallback((side: BowlingSide) => {
    soundFx.playClick();
    setMatch((prev) => (prev ? { ...prev, bowlingSide: side } : prev));
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.muted = next;
      return next;
    });
  }, []);

  const handleToggleVoiceCommentary = useCallback(() => {
    setVoiceCommentaryEnabled((prev) => {
      const next = !prev;
      soundFx.commentaryEnabled = next;
      saveVoiceCommentaryEnabled(next);
      if (!next) {
        soundFx.stopCommentary();
      } else if (!soundFx.muted && match?.commentaryLog[0]) {
        const latest = match.commentaryLog[0];
        const fallbackTranslated = latest.textHi ? null : translateEventCommentaryToHindi(latest.text);
        soundFx.speakCommentary(
          buildCommentaryCue({
            text: latest.text,
            textHi: latest.textHi ?? fallbackTranslated?.hi,
            textHinglish: latest.textHinglish ?? fallbackTranslated?.hinglish,
            language: commentaryLanguage,
            isWicket: latest.isWicket,
            isBoundary: latest.isBoundary,
            outcomeSymbol: latest.outcomeSymbol,
          }),
          { force: true }
        );
      }
      return next;
    });
  }, [match?.commentaryLog, commentaryLanguage]);

  const handleSpeakLatestCommentary = useCallback(() => {
    const latest = match?.commentaryLog[0];
    if (!latest || muted) return;
    const fallbackTranslated = latest.textHi ? null : translateEventCommentaryToHindi(latest.text);
    soundFx.speakCommentary(
      buildCommentaryCue({
        text: latest.text,
        textHi: latest.textHi ?? fallbackTranslated?.hi,
        textHinglish: latest.textHinglish ?? fallbackTranslated?.hinglish,
        language: commentaryLanguage,
        isWicket: latest.isWicket,
        isBoundary: latest.isBoundary,
        outcomeSymbol: latest.outcomeSymbol,
      }),
      { force: true }
    );
  }, [match?.commentaryLog, muted, commentaryLanguage]);

  const handleTogglePause = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => {
      if (!prev) return prev;
      const nextPaused = !prev.isPaused;
      if (nextPaused) {
        soundFx.stopCommentary();
      }
      return { ...prev, isPaused: nextPaused };
    });
  }, []);

  // Speak non-delivery commentary updates, milestones, and match result summaries
  const latestLogEntry = match?.commentaryLog[0];
  const activeMilestone = match?.pendingMilestonePopup;
  const activeMatchResult =
    screen === 'result' && match?.matchComplete ? match.resultSummary : null;

  useEffect(() => {
    if (
      muted ||
      !voiceCommentaryEnabled ||
      match?.isPaused ||
      (screen !== 'playing' && screen !== 'inningsBreak' && screen !== 'result')
    ) {
      soundFx.stopCommentary();
      return;
    }

    if (activeMilestone) {
      const mKey = `${activeMilestone.kind}:${activeMilestone.playerName}:${activeMilestone.subtitle}`;
      if (lastSpokenMilestoneKeyRef.current !== mKey) {
        lastSpokenMilestoneKeyRef.current = mKey;
        soundFx.playMilestoneFanfare();
        soundFx.speakCommentary(
          buildCommentaryCue({
            text: `${activeMilestone.title} ${activeMilestone.playerName}, ${activeMilestone.subtitle}`,
            textHi: `${activeMilestone.playerName} ने शानदार उपलब्धि हासिल की! ${activeMilestone.title}, ${activeMilestone.subtitle}`,
            textHinglish: `${activeMilestone.playerName} ne shaandaar uplabdhi haasil ki! ${activeMilestone.title}.`,
            language: commentaryLanguage,
            eventKind: 'milestone',
          })
        );
      }
      return;
    }

    if (activeMatchResult) {
      if (lastSpokenResultRef.current !== activeMatchResult) {
        lastSpokenResultRef.current = activeMatchResult;
        const tr = translateEventCommentaryToHindi(activeMatchResult);
        soundFx.speakCommentary(
          buildCommentaryCue({
            text: `Match complete! ${activeMatchResult}`,
            textHi: tr.hi,
            textHinglish: tr.hinglish,
            language: commentaryLanguage,
            eventKind: 'result',
          })
        );
      }
      return;
    }

    if (latestLogEntry) {
      if (
        lastSpokenDeliveryTextRef.current &&
        latestLogEntry.text === lastSpokenDeliveryTextRef.current
      ) {
        lastSpokenLogIdRef.current = latestLogEntry.id;
        lastSpokenDeliveryTextRef.current = null;
        return;
      }

      if (
        shouldSpeakCommentaryEntry({
          enabled: voiceCommentaryEnabled,
          muted,
          isPaused: Boolean(match?.isPaused),
          screen,
          entryId: latestLogEntry.id,
          lastSpokenEntryId: lastSpokenLogIdRef.current,
        })
      ) {
        lastSpokenLogIdRef.current = latestLogEntry.id;
        const fallbackTranslated = latestLogEntry.textHi
          ? null
          : translateEventCommentaryToHindi(latestLogEntry.text);
        soundFx.speakCommentary(
          buildCommentaryCue({
            text: latestLogEntry.text,
            textHi: latestLogEntry.textHi ?? fallbackTranslated?.hi,
            textHinglish: latestLogEntry.textHinglish ?? fallbackTranslated?.hinglish,
            language: commentaryLanguage,
            isWicket: latestLogEntry.isWicket,
            isBoundary: latestLogEntry.isBoundary,
            outcomeSymbol: latestLogEntry.outcomeSymbol,
          })
        );
      }
    }
  }, [
    muted,
    voiceCommentaryEnabled,
    commentaryLanguage,
    match?.isPaused,
    screen,
    latestLogEntry,
    activeMilestone,
    activeMatchResult,
  ]);

  const handleStartNextInnings = useCallback(
    (enforceFollowOn?: boolean) => {
      soundFx.playClick();
      clearTimers();
      setIsAnimatingBall(false);
      setAiThinking(false);
      setLastOutcomeBanner(null);
      setPendingScreenAfterMilestone(null);
      setMatch((prev) => {
        if (!prev) return prev;
        const next = startNextInnings(prev, { enforceFollowOn });
        const style = getBowlingStyle(getActiveInnings(next).bowlerName);
        setSelectedDeliveryType(style === 'spin' ? 'off_spin' : 'fast');
        return next;
      });
      setScreen('playing');
    },
    [clearTimers]
  );

  const handleSelectNextBatter = useCallback((batterIndex: number) => {
    soundFx.playClick();
    setMatch((prev) => (prev ? selectNextBatter(prev, batterIndex) : prev));
  }, []);

  const handleSelectNextBowler = useCallback((bowlerName: string) => {
    soundFx.playClick();
    const style = getBowlingStyle(bowlerName);
    setSelectedDeliveryType((cur) => {
      if (style === 'spin') return isSpinDelivery(cur) ? cur : 'off_spin';
      return isSpinDelivery(cur) ? 'fast' : cur;
    });
    setMatch((prev) => (prev ? selectNextBowler(prev, bowlerName) : prev));
  }, []);

  const handleDismissOverPopup = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => (prev ? dismissOverPopup(prev) : prev));
  }, []);

  const handleDismissMilestonePopup = useCallback(() => {
    soundFx.playClick();
    const blockedByDls = Boolean(match?.pendingDlsPopup);
    setMatch((prev) => (prev ? dismissMilestonePopup(prev) : prev));
    if (!blockedByDls) {
      if (pendingScreenAfterMilestone) {
        const nextScr = pendingScreenAfterMilestone;
        setPendingScreenAfterMilestone(null);
        setScreen(nextScr);
      } else if (match?.matchComplete) {
        setScreen('result');
      }
    }
  }, [pendingScreenAfterMilestone, match?.pendingDlsPopup, match?.matchComplete]);

  const handleDismissDlsPopup = useCallback(() => {
    soundFx.playClick();
    const blockedByMilestone = Boolean(match?.pendingMilestonePopup);
    setMatch((prev) => (prev ? dismissDlsPopup(prev) : prev));
    if (!blockedByMilestone) {
      if (pendingScreenAfterMilestone) {
        const nextScr = pendingScreenAfterMilestone;
        setPendingScreenAfterMilestone(null);
        setScreen(nextScr);
      } else if (match?.matchComplete) {
        setScreen('result');
      }
    }
  }, [pendingScreenAfterMilestone, match?.pendingMilestonePopup, match?.matchComplete]);

  const handleProceedToNewDay = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => (prev ? advanceTestDayPopupToNewDay(prev) : prev));
  }, []);

  const handleContinueNewDay = useCallback(() => {
    soundFx.playClick();
    setMatch((prev) => (prev ? startTestNewDay(prev) : prev));
  }, []);

  const handleDeclareInnings = useCallback(() => {
    if (
      !match ||
      isAnimatingBall ||
      aiThinking ||
      match.isPaused ||
      match.pendingDrsPopup ||
      match.pendingMilestonePopup ||
      match.pendingBatterPopup ||
      match.pendingDlsPopup ||
      match.pendingOverPopup ||
      match.pendingDayPopup ||
      screen !== 'playing'
    ) {
      return;
    }
    soundFx.playClick();
    clearTimers();
    const res = declareTestInnings(match);
    setMatch(res.nextState);
    if (res.matchFinished) {
      setScreen('result');
    } else if (res.enteredInningsBreak) {
      setScreen('inningsBreak');
    }
  }, [match, isAnimatingBall, aiThinking, screen, clearTimers]);

  const handlePlayAgain = useCallback(() => {
    soundFx.playClick();
    soundFx.stopCommentary();
    clearTimers();
    setIsAnimatingBall(false);
    setAiThinking(false);
    setLastOutcomeBanner(null);
    setPendingScreenAfterMilestone(null);
    lastSpokenDeliveryTextRef.current = null;
    lastSpokenMilestoneKeyRef.current = null;
    lastSpokenResultRef.current = null;
    lastSpokenLogIdRef.current = null;
    if (!match) return;
    const restarted = createInitialMatchState({
      mode: match.mode,
      format: match.format,
      pitchCondition: match.pitchCondition,
      rainChance: match.rainChance ?? rainChance,
      stadiumId: match.stadiumId ?? stadiumId,
      testBallMode: match.testBallMode,
      difficulty: match.difficulty,
      homeTeamId: match.homeTeamId,
      awayTeamId: match.awayTeamId,
      totalOvers: match.originalTotalOvers ?? match.totalOvers,
      oversPerDay: match.oversPerDay,
      homeBatsFirst: match.innings1.battingTeamId === match.homeTeamId,
      tossWinner: match.tossWinner,
      tossCoinResult: match.tossCoinResult,
    });
    const openingStyle = getBowlingStyle(getActiveInnings(restarted).bowlerName);
    setSelectedDeliveryType(openingStyle === 'spin' ? 'off_spin' : 'fast');
    setMatch(restarted);
    setScreen('playing');
  }, [match, rainChance, stadiumId, clearTimers]);

  const handleReturnToTournament = useCallback(() => {
    soundFx.playClick();
    soundFx.stopCommentary();
    clearTimers();
    setIsAnimatingBall(false);
    setAiThinking(false);
    setLastOutcomeBanner(null);
    if (match && !match.matchComplete) {
      const parked: SavedMatchSession = {
        version: 1,
        screen: screen === 'inningsBreak' ? 'inningsBreak' : 'playing',
        autoResumeOnLoad: false,
        savedAt: Date.now(),
        selectedDeliveryType,
        selectedDeliveryLength,
        match: { ...match, isPaused: false },
      };
      saveMatchSession(parked);
      setSavedSession(parked);
    }
    setMatch(null);
    setActiveFixtureId(null);
    setPendingScreenAfterMilestone(null);
    setScreen('tournamentHub');
  }, [clearTimers, match, screen, selectedDeliveryType, selectedDeliveryLength]);

  const handleExitToMenu = useCallback(() => {
    soundFx.playClick();
    soundFx.stopCommentary();
    clearTimers();
    setIsAnimatingBall(false);
    setAiThinking(false);
    setLastOutcomeBanner(null);
    if (match && !match.matchComplete) {
      const parked: SavedMatchSession = {
        version: 1,
        screen: screen === 'inningsBreak' ? 'inningsBreak' : 'playing',
        autoResumeOnLoad: false,
        savedAt: Date.now(),
        selectedDeliveryType,
        selectedDeliveryLength,
        selectedPaceSpeedKph,
        selectedSpinDegree,
        selectedShotPowerPct,
        selectedShotElevation,
        match: { ...match, isPaused: false },
      };
      saveMatchSession(parked);
      setSavedSession(parked);
    }
    setMatch(null);
    setActiveFixtureId(null);
    setPendingScreenAfterMilestone(null);
    setScreen('menu');
  }, [
    clearTimers,
    match,
    screen,
    selectedDeliveryType,
    selectedDeliveryLength,
    selectedPaceSpeedKph,
    selectedSpinDegree,
    selectedShotPowerPct,
    selectedShotElevation,
  ]);

  const handleResumeSavedMatch = useCallback(() => {
    const latest = savedSession ?? loadSavedMatchSession();
    if (!latest) return;
    soundFx.playClick();
    clearTimers();
    setIsAnimatingBall(false);
    setAiThinking(false);
    setLastOutcomeBanner(null);
    setPendingScreenAfterMilestone(null);

    const restoredMatch: MatchState = { ...latest.match, isPaused: false };
    const bowlerStyle = getBowlingStyle(getActiveInnings(restoredMatch).bowlerName);
    const restoredDelivery: DeliveryType =
      bowlerStyle === 'spin'
        ? isSpinDelivery(latest.selectedDeliveryType)
          ? latest.selectedDeliveryType
          : 'off_spin'
        : isSpinDelivery(latest.selectedDeliveryType)
        ? 'fast'
        : latest.selectedDeliveryType;

    setMode(restoredMatch.mode);
    setFormat(restoredMatch.format);
    setPitchCondition(restoredMatch.pitchCondition);
    setRainChance(restoredMatch.rainChance ?? 0);
    setDifficulty(restoredMatch.difficulty);
    setHomeTeamId(restoredMatch.homeTeamId);
    setAwayTeamId(restoredMatch.awayTeamId);
    setTotalOvers(restoredMatch.originalTotalOvers ?? restoredMatch.totalOvers);
    setOversPerDay(restoredMatch.oversPerDay);
    setTestBallMode(restoredMatch.testBallMode ?? 'day');
    if (restoredMatch.stadiumId) {
      setStadiumId(restoredMatch.stadiumId);
    }
    setActiveFixtureId(restoredMatch.activeTournamentMatchId ?? null);
    setSelectedDeliveryType(restoredDelivery);
    setSelectedDeliveryLength(latest.selectedDeliveryLength);
    setSelectedShotPowerPct(
      clampShotPowerPct(latest.selectedShotPowerPct ?? DEFAULT_SHOT_POWER_PCT)
    );
    setSelectedShotElevation(latest.selectedShotElevation === 'lofted' ? 'lofted' : 'grounded');
    setMatch(restoredMatch);
    setScreen(latest.screen);

    const activeSession: SavedMatchSession = {
      ...latest,
      autoResumeOnLoad: true,
      selectedDeliveryType: restoredDelivery,
      match: restoredMatch,
    };
    saveMatchSession(activeSession);
    setSavedSession(activeSession);
  }, [savedSession, clearTimers]);

  const handleDiscardSavedMatch = useCallback(() => {
    soundFx.playClick();
    clearSavedMatchSession();
    setSavedSession(null);
  }, []);

  // Tournament handlers
  const handleStartTournament = useCallback(
    (params: {
      type: TournamentType;
      userTeamId: string;
      opponentTeamId?: string;
      difficulty: Difficulty;
      pitchCondition: PitchCondition;
      rainChance: RainChance;
      stadiumId?: StadiumId | 'auto';
      oversPerDay?: 30 | 60 | 90;
      testCount?: 3 | 5;
      testBallMode?: TestBallMode;
    }) => {
      soundFx.playClick();
      setPitchCondition(params.pitchCondition);
      setRainChance(params.rainChance);
      if (params.stadiumId && params.stadiumId !== 'auto') {
        setStadiumId(params.stadiumId);
        saveSelectedStadiumId(params.stadiumId);
      }
      if (params.testBallMode) {
        setTestBallMode(params.testBallMode);
      }
      if (savedSession?.match.activeTournamentMatchId) {
        clearSavedMatchSession();
        setSavedSession(null);
      }
      const created = createTournament(params);
      setTournament(created);
      setScreen('tournamentHub');
    },
    [savedSession]
  );

  const handleChangeTournamentPitch = useCallback((nextPitch: PitchCondition) => {
    soundFx.playClick();
    setPitchCondition(nextPitch);
    setTournament((prev) => (prev ? { ...prev, pitchCondition: nextPitch } : prev));
  }, []);

  const handleChangeTournamentRainChance = useCallback((nextRain: RainChance) => {
    soundFx.playClick();
    setRainChance(nextRain);
    setTournament((prev) => (prev ? { ...prev, rainChance: nextRain } : prev));
  }, []);

  const handleChangeTournamentBallMode = useCallback((nextBallMode: TestBallMode) => {
    soundFx.playClick();
    setTestBallMode(nextBallMode);
    setTournament((prev) =>
      prev
        ? {
            ...prev,
            testBallMode: nextBallMode,
            fixtures: prev.fixtures.map((f) =>
              f.completed ? f : { ...f, testBallMode: nextBallMode }
            ),
          }
        : prev
    );
  }, []);

  const handleChangeTournamentStadium = useCallback((nextStadium: StadiumId | 'auto') => {
    soundFx.playClick();
    if (nextStadium !== 'auto') {
      setStadiumId(nextStadium);
      saveSelectedStadiumId(nextStadium);
    }
    setTournament((prev) => (prev ? { ...prev, stadiumId: nextStadium } : prev));
  }, []);

  const handleResetCareerStats = useCallback(() => {
    soundFx.playClick();
    setStatsArchive((prev) => {
      const next: Record<string, Record<string, TournamentPlayerStat>> =
        tournament && Object.keys(tournament.playerStats ?? {}).length > 0
          ? { [tournament.id]: tournament.playerStats }
          : {};
      try {
        window.localStorage.setItem(CAREER_ARCHIVE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, [tournament]);

  const handlePlayFixture = useCallback(
    (fixture: TournamentFixture) => {
      if (!tournament) return;
      soundFx.playClick();
      const userIsAway = fixture.awayTeamId === tournament.userTeamId;
      const resolvedHome = userIsAway ? fixture.awayTeamId : fixture.homeTeamId;
      const resolvedAway = userIsAway ? fixture.homeTeamId : fixture.awayTeamId;
      const opd =
        tournament.oversPerInningsOrDay === 30 ||
        tournament.oversPerInningsOrDay === 60 ||
        tournament.oversPerInningsOrDay === 90
          ? tournament.oversPerInningsOrDay
          : 90;
      const resolvedStadium =
        tournament.stadiumId && tournament.stadiumId !== 'auto'
          ? tournament.stadiumId
          : resolveStadiumFromVenue(fixture.venue, resolvedHome);

      setMode('ai');
      setFormat(tournament.format);
      setPitchCondition(tournament.pitchCondition ?? 'hard');
      setRainChance(tournament.rainChance ?? 0);
      setStadiumId(resolvedStadium);
      setTestBallMode(fixture.testBallMode ?? tournament.testBallMode ?? 'day');
      setDifficulty(tournament.difficulty);
      setHomeTeamId(resolvedHome);
      setAwayTeamId(resolvedAway);
      setTotalOvers(tournament.oversPerInningsOrDay);
      setOversPerDay(opd);
      setActiveFixtureId(fixture.id);
      setTossFlipping(false);
      setTossCall(null);
      setTossCoinResult(null);
      setTossWinner(null);
      setAiChoice(null);
      setScreen('toss');
    },
    [tournament]
  );

  const handleSimFixture = useCallback(
    (fixtureId: string) => {
      soundFx.playClick();
      if (savedSession?.match.activeTournamentMatchId === fixtureId) {
        clearSavedMatchSession();
        setSavedSession(null);
      }
      setTournament((prev) => (prev ? simulateTournamentFixture(prev, fixtureId) : prev));
    },
    [savedSession]
  );

  const handleSimToUserOrNext = useCallback((stopAtUser: boolean) => {
    soundFx.playClick();
    if (savedSession?.match.activeTournamentMatchId) {
      clearSavedMatchSession();
      setSavedSession(null);
    }
    setTournament((prev) => {
      if (!prev) return prev;
      return stopAtUser ? simulateNextMatches(prev, true) : simulateStage(prev);
    });
  }, [savedSession]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'menu' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        if (savedSession) {
          handleResumeSavedMatch();
        } else {
          handleNavigate('mode');
        }
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
        return;
      }

      if (screen === 'playing' && match) {
        if (match.pendingDrsPopup) {
          if (match.pendingDrsPopup.phase === 'signal') {
            if (e.key.toLowerCase() === 'r') {
              e.preventDefault();
              handleSignalDrsReview();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              handleDeclineDrsReview();
            }
          } else if (match.pendingDrsPopup.phase === 'third_umpire') {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleRevealDrsVerdict();
            }
          } else if (match.pendingDrsPopup.phase === 'verdict') {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleApplyDrsVerdict();
            }
          }
          return;
        }
        if (match.pendingMilestonePopup) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            handleDismissMilestonePopup();
          }
          return;
        }
        if (match.pendingBatterPopup) {
          return;
        }
        if (match.pendingDlsPopup) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
            e.preventDefault();
            handleDismissDlsPopup();
          }
          return;
        }
        if (
          match.pendingOverPopup ||
          match.pendingDayPopup
        ) {
          return;
        }
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          handleTogglePause();
          return;
        }
        if (match.isPaused) {
          return;
        }

        if (isPlayerBattingNow(match)) {
          if (e.key.toLowerCase() === 'g') {
            e.preventDefault();
            setSelectedShotElevation('grounded');
            return;
          }
          if (e.key.toLowerCase() === 'l') {
            e.preventDefault();
            setSelectedShotElevation('lofted');
            return;
          }
          const mapped = SHOT_KEYS[e.key];
          if (mapped) {
            e.preventDefault();
            handleSelectShot(mapped);
          }
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          handleBowl();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    match,
    savedSession,
    handleResumeSavedMatch,
    handleNavigate,
    handleToggleMute,
    handleTogglePause,
    handleSignalDrsReview,
    handleDeclineDrsReview,
    handleRevealDrsVerdict,
    handleApplyDrsVerdict,
    handleDismissMilestonePopup,
    handleDismissDlsPopup,
    handleSelectShot,
    handleBowl,
  ]);

  const activeInnings = match ? getActiveInnings(match) : null;
  const teamCtx = { format: match?.format ?? format, totalOvers: match?.totalOvers ?? totalOvers };
  const battingTeam = getTeamById(activeInnings?.battingTeamId ?? homeTeamId ?? 'ind', teamCtx);
  const bowlingTeam = getTeamById(activeInnings?.bowlingTeamId ?? awayTeamId ?? 'aus', teamCtx);
  const strikerHand = activeInnings
    ? getBattingHand(activeInnings.batters[activeInnings.strikerIndex]?.name ?? '')
    : 'right';

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <StadiumCanvas
        isPlaying={screen === 'playing' || screen === 'inningsBreak' || screen === 'result'}
        isPaused={Boolean(
          match?.isPaused ||
            match?.pendingDrsPopup ||
            match?.pendingMilestonePopup ||
            match?.pendingBatterPopup ||
            match?.pendingDlsPopup ||
            match?.pendingOverPopup ||
            match?.pendingDayPopup
        )}
        stadiumId={match?.stadiumId ?? stadiumId}
        format={match?.format ?? format}
        testBallMode={match?.testBallMode ?? testBallMode}
        ballsToday={match?.ballsToday ?? 0}
        oversPerDay={match?.oversPerDay ?? oversPerDay}
        pitchCondition={match?.pitchCondition ?? pitchCondition}
        weatherCondition={match?.weatherCondition ?? 'clear'}
        isRainDelay={Boolean(match?.pendingDlsPopup)}
        strikerHand={strikerHand}
        bowlingSide={match?.bowlingSide ?? 'over'}
        battingTeam={battingTeam}
        bowlingTeam={bowlingTeam}
        animTrigger={animTrigger}
        onAnimationComplete={handleAnimationComplete}
      />

      <MenuFlow
        screen={screen}
        mode={mode}
        format={format}
        testBallMode={testBallMode}
        pitchCondition={pitchCondition}
        rainChance={rainChance}
        stadiumId={stadiumId}
        commentaryLanguage={commentaryLanguage}
        difficulty={difficulty}
        homeTeamId={homeTeamId}
        awayTeamId={awayTeamId}
        totalOvers={totalOvers}
        tossFlipping={tossFlipping}
        tossCall={tossCall}
        tossCoinResult={tossCoinResult}
        tossWinner={tossWinner}
        aiChoice={aiChoice}
        isTournamentMatch={Boolean(activeFixtureId)}
        savedMatch={savedSession}
        onNavigate={handleNavigate}
        onSelectMode={handleSelectMode}
        onSelectFormat={handleSelectFormat}
        onSelectTestBallMode={handleSelectTestBallMode}
        onSelectPitch={handleSelectPitch}
        onSelectRainChance={handleSelectRainChance}
        onSelectStadium={handleSelectStadium}
        onSelectCommentaryLanguage={handleChangeCommentaryLanguage}
        onSelectDifficulty={handleSelectDifficulty}
        onSelectTeam={handleSelectTeam}
        onClearTeamSlot={handleClearTeamSlot}
        onSelectOvers={handleSelectOvers}
        onCallToss={handleCallToss}
        onStartFromToss={handleStartFromToss}
        onQuickStart={() => handleNavigate('mode')}
        onResumeSavedMatch={handleResumeSavedMatch}
        onDiscardSavedMatch={handleDiscardSavedMatch}
      />

      <TournamentHub
        screen={screen}
        tournament={tournament}
        defaultPitch={pitchCondition}
        defaultRainChance={rainChance}
        commentaryLanguage={commentaryLanguage}
        careerPlayerStats={careerPlayerStats}
        onNavigate={handleNavigate}
        onStartTournament={handleStartTournament}
        onChangeTournamentPitch={handleChangeTournamentPitch}
        onChangeTournamentRainChance={handleChangeTournamentRainChance}
        onChangeTournamentBallMode={handleChangeTournamentBallMode}
        onChangeTournamentStadium={handleChangeTournamentStadium}
        onChangeCommentaryLanguage={handleChangeCommentaryLanguage}
        onResetCareerStats={handleResetCareerStats}
        onPlayFixture={handlePlayFixture}
        onSimFixture={handleSimFixture}
        onSimToUserOrNext={handleSimToUserOrNext}
      />

      <GameHud
        screen={screen}
        match={match}
        tournament={tournament}
        isAnimatingBall={isAnimatingBall}
        aiThinking={aiThinking}
        muted={muted}
        voiceCommentaryEnabled={voiceCommentaryEnabled}
        isSpeakingCommentary={isSpeakingCommentary}
        commentaryLanguage={commentaryLanguage}
        selectedDeliveryType={selectedDeliveryType}
        selectedDeliveryLength={selectedDeliveryLength}
        selectedPaceSpeedKph={selectedPaceSpeedKph}
        selectedSpinDegree={selectedSpinDegree}
        selectedShotPowerPct={selectedShotPowerPct}
        selectedShotElevation={selectedShotElevation}
        drsTimeLeftSec={drsTimeLeftSec}
        bowlerChallengeTimeLeftSec={bowlerChallengeTimeLeftSec}
        lastOutcomeBanner={lastOutcomeBanner}
        onSelectShot={handleSelectShot}
        onSelectShotPowerPct={(pct) => {
          setSelectedShotPowerPct(clampShotPowerPct(pct));
        }}
        onSelectShotElevation={(elev) => {
          soundFx.playClick();
          setSelectedShotElevation(elev);
        }}
        onSelectDeliveryType={(t) => {
          soundFx.playClick();
          setSelectedDeliveryType(t);
        }}
        onSelectDeliveryLength={(l) => {
          soundFx.playClick();
          setSelectedDeliveryLength(l);
        }}
        onSelectPaceSpeedKph={(kph) => {
          setSelectedPaceSpeedKph(clampPaceSpeedKph(kph));
        }}
        onSelectSpinDegree={(deg) => {
          setSelectedSpinDegree(clampSpinDegree(deg));
        }}
        onSelectBowlingSide={handleSelectBowlingSide}
        onBowl={handleBowl}
        onDeclareInnings={handleDeclareInnings}
        onSelectNextBatter={handleSelectNextBatter}
        onSelectNextBowler={handleSelectNextBowler}
        onDismissOverPopup={handleDismissOverPopup}
        onDismissMilestonePopup={handleDismissMilestonePopup}
        onDismissDlsPopup={handleDismissDlsPopup}
        onSignalDrsReview={handleSignalDrsReview}
        onDeclineDrsReview={handleDeclineDrsReview}
        onRevealDrsVerdict={handleRevealDrsVerdict}
        onApplyDrsVerdict={handleApplyDrsVerdict}
        onRequestPostBallDrs={handleRequestPostBallDrs}
        onDismissBowlerChallenge={handleDismissBowlerChallenge}
        onProceedToNewDay={handleProceedToNewDay}
        onContinueNewDay={handleContinueNewDay}
        onToggleMute={handleToggleMute}
        onToggleVoiceCommentary={handleToggleVoiceCommentary}
        onSpeakLatestCommentary={handleSpeakLatestCommentary}
        onChangeCommentaryLanguage={handleChangeCommentaryLanguage}
        onChangeStadium={handleChangeActiveMatchStadium}
        onTogglePause={handleTogglePause}
        onStartNextInnings={handleStartNextInnings}
        onPlayAgain={handlePlayAgain}
        onReturnToTournament={handleReturnToTournament}
        onExitToMenu={handleExitToMenu}
      />

      <OfflineIndicator />
    </div>
  );
}
