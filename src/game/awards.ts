import { getTeamById } from './teams';
import {
  MatchState,
  PlayerMatchStatLine,
  PlayerOfMatchAward,
  PlayerOfTournamentAward,
  PostMatchAwardsSummary,
  TournamentPlayerStat,
  TournamentState,
  WtcSquadMemberStat,
  WtcVictorySummary,
} from './types';

function formatOversCount(balls: number): string {
  const completed = Math.floor(balls / 6);
  const rem = balls % 6;
  return `${completed}.${rem}`;
}

export interface BattingImpactInput {
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  format: MatchState['format'];
}

export function calculateBattingImpactPoints(input: BattingImpactInput): number {
  const { runs, balls, fours, sixes, format } = input;
  if (balls === 0 && runs === 0) return 0;

  let pts = runs * 1.15 + fours * 1.0 + sixes * 2.0;
  if (runs >= 200) pts += 45;
  else if (runs >= 150) pts += 35;
  else if (runs >= 100) pts += 26;
  else if (runs >= 50) pts += 14;

  if (format === 'limited' && balls >= 10) {
    const sr = (runs / balls) * 100;
    if (sr >= 180) pts += 18;
    else if (sr >= 140) pts += 10;
    else if (sr <= 75 && runs < 25) pts -= 4;
  }

  return Number(pts.toFixed(2));
}

export interface BowlingImpactInput {
  wickets: number;
  balls: number;
  runsConceded: number;
  format: MatchState['format'];
}

export function calculateBowlingImpactPoints(input: BowlingImpactInput): number {
  const { wickets, balls, runsConceded, format } = input;
  if (balls <= 0) return 0;

  let pts = wickets * 24;
  if (wickets >= 5) pts += 28;
  else if (wickets >= 3) pts += 12;

  // Economy rate modifier starts once a bowler completes at least 1 over (6 balls),
  // scaled by spell length (up to 1.5x at 3+ overs) so economical spells earn real impact.
  if (balls >= 6) {
    const econ = (runsConceded / balls) * 6;
    const spellScale = Math.min(1.5, balls / 12);
    if (format === 'limited') {
      if (econ <= 4.5) pts += 18 * spellScale;
      else if (econ <= 6.0) pts += 12 * spellScale;
      else if (econ <= 7.5) pts += 5 * spellScale;
      else if (econ >= 10.5) pts -= 6 * spellScale;
    } else {
      if (econ <= 2.5) pts += 18 * spellScale;
      else if (econ <= 3.5) pts += 12 * spellScale;
      else if (econ <= 4.5) pts += 5 * spellScale;
      else if (econ >= 6.0) pts -= 5 * spellScale;
    }
  }

  return Number(Math.max(0, pts).toFixed(2));
}

function buildMatchPlayerTallies(match: MatchState): PlayerMatchStatLine[] {
  const tally: Record<
    string,
    {
      playerName: string;
      teamId: string;
      runs: number;
      ballsFaced: number;
      fours: number;
      sixes: number;
      notOut: boolean;
      wickets: number;
      ballsBowled: number;
      runsConceded: number;
      points: number;
    }
  > = {};

  const ensure = (teamId: string, playerName: string) => {
    const key = `${teamId}:${playerName}`;
    if (!tally[key]) {
      tally[key] = {
        playerName,
        teamId,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        notOut: false,
        wickets: 0,
        ballsBowled: 0,
        runsConceded: 0,
        points: 0,
      };
    }
    return tally[key];
  };

  const inningsList = [match.innings1, match.innings2, match.innings3, match.innings4];
  for (const inn of inningsList) {
    if (!inn) continue;

    for (const b of inn.batters) {
      if (b.balls === 0 && !b.out) continue;
      const entry = ensure(inn.battingTeamId, b.name);
      entry.runs += b.runs;
      entry.ballsFaced += b.balls;
      entry.fours += b.fours;
      entry.sixes += b.sixes;
      if (!b.out) entry.notOut = true;

      entry.points += calculateBattingImpactPoints({
        runs: b.runs,
        balls: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        format: match.format,
      });
    }

    for (const [bowlerName, spell] of Object.entries(inn.bowlerSpells ?? {})) {
      if (spell.balls <= 0) continue;
      const entry = ensure(inn.bowlingTeamId, bowlerName);
      entry.wickets += spell.wickets;
      entry.ballsBowled += spell.balls;
      entry.runsConceded += spell.runs;

      entry.points += calculateBowlingImpactPoints({
        wickets: spell.wickets,
        balls: spell.balls,
        runsConceded: spell.runs,
        format: match.format,
      });
    }
  }

  const allEntries = Object.values(tally);
  for (const entry of allEntries) {
    if (
      match.winnerTeamId &&
      match.winnerTeamId !== 'tie' &&
      match.winnerTeamId !== 'draw' &&
      entry.teamId === match.winnerTeamId
    ) {
      entry.points += 16;
    }
  }

  return allEntries
    .map((e) => {
      const strikeRate =
        e.ballsFaced > 0 ? Number(((e.runs / e.ballsFaced) * 100).toFixed(1)) : 0;
      const oversBowled = formatOversCount(e.ballsBowled);
      const economy =
        e.ballsBowled > 0 ? Number(((e.runsConceded / e.ballsBowled) * 6).toFixed(2)) : null;

      const parts: string[] = [];
      if (e.ballsFaced > 0 || e.runs > 0) {
        parts.push(`${e.runs}${e.notOut ? '*' : ''}(${e.ballsFaced})`);
      }
      if (e.ballsBowled > 0) {
        parts.push(`${e.wickets}-${e.runsConceded} (${oversBowled} ov)`);
      }

      return {
        playerName: e.playerName,
        teamId: e.teamId,
        runs: e.runs,
        ballsFaced: e.ballsFaced,
        fours: e.fours,
        sixes: e.sixes,
        notOut: e.notOut,
        strikeRate,
        wickets: e.wickets,
        ballsBowled: e.ballsBowled,
        runsConceded: e.runsConceded,
        oversBowled,
        economy,
        points: Number(e.points.toFixed(1)),
        summary: parts.join(' & ') || 'Match Impact',
      };
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      return (a.economy ?? 99) - (b.economy ?? 99);
    });
}

function resolveRoleTag(entry: PlayerMatchStatLine): 'All-Rounder' | 'Batter' | 'Bowler' {
  if (entry.runs >= 15 && entry.wickets >= 1) return 'All-Rounder';
  if (entry.ballsBowled > 0 && (entry.ballsFaced === 0 || entry.wickets * 22 > entry.runs)) {
    return 'Bowler';
  }
  return 'Batter';
}

export function computePlayerOfTheMatch(match: MatchState): PlayerOfMatchAward | null {
  const ranked = buildMatchPlayerTallies(match);
  if (ranked.length === 0) return null;

  const winner = ranked[0];
  return {
    playerName: winner.playerName,
    teamId: winner.teamId,
    points: winner.points,
    summary: winner.summary,
    runs: winner.runs,
    ballsFaced: winner.ballsFaced,
    fours: winner.fours,
    sixes: winner.sixes,
    notOut: winner.notOut,
    strikeRate: winner.strikeRate,
    wickets: winner.wickets,
    ballsBowled: winner.ballsBowled,
    runsConceded: winner.runsConceded,
    oversBowled: winner.oversBowled,
    economy: winner.economy,
    roleTag: resolveRoleTag(winner),
  };
}

export function computePostMatchAwards(match: MatchState): PostMatchAwardsSummary | null {
  const ranked = buildMatchPlayerTallies(match);
  if (ranked.length === 0) return null;

  const potm = computePlayerOfTheMatch(match);
  if (!potm) return null;

  const batters = ranked
    .filter((p) => p.ballsFaced > 0 || p.runs > 0)
    .sort((a, b) => {
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.strikeRate !== a.strikeRate) return b.strikeRate - a.strikeRate;
      return b.points - a.points;
    });

  const bowlers = ranked
    .filter((p) => p.ballsBowled > 0)
    .sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      const econA = a.economy ?? 99;
      const econB = b.economy ?? 99;
      if (econA !== econB) return econA - econB;
      return a.runsConceded - b.runsConceded;
    });

  return {
    playerOfTheMatch: potm,
    bestBatter: batters[0] ?? null,
    bestBowler: bowlers[0] ?? null,
    topPerformers: ranked.slice(0, 3),
  };
}

function formatTournamentAvg(stat: TournamentPlayerStat): string {
  if (stat.inningsBatted === 0) return '—';
  const dismissals = stat.inningsBatted - stat.notOuts;
  if (dismissals <= 0) return `${stat.runs.toFixed(1)}*`;
  return (stat.runs / dismissals).toFixed(1);
}

export function computePlayerOfTheTournament(
  tournament: TournamentState
): PlayerOfTournamentAward | null {
  const entries = Object.values(tournament.playerStats ?? {});
  if (entries.length === 0) return null;

  const scored = entries.map((stat) => {
    const dismissals = Math.max(1, stat.inningsBatted - stat.notOuts);
    const avg = stat.inningsBatted > 0 ? stat.runs / dismissals : 0;
    const econ = stat.ballsBowled > 0 ? (stat.runsConceded / stat.ballsBowled) * 6 : 99;

    let pts = stat.runs * 1.0 + stat.wickets * 22 + stat.sixes * 1.5;
    if (avg >= 45 && stat.runs >= 100) pts += 22;
    if (stat.ballsBowled >= 24 && econ <= 6.5) pts += 15;
    if (
      tournament.championTeamId &&
      tournament.championTeamId !== 'draw' &&
      stat.teamId === tournament.championTeamId
    ) {
      pts += 25;
    }

    return {
      stat,
      points: Number(pts.toFixed(1)),
    };
  });

  scored.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.stat.runs !== a.stat.runs) return b.stat.runs - a.stat.runs;
    return b.stat.wickets - a.stat.wickets;
  });

  const top = scored[0].stat;
  return {
    playerName: top.playerName,
    teamId: top.teamId,
    matches: top.matches,
    runs: top.runs,
    battingAverage: formatTournamentAvg(top),
    strikeRate: top.ballsFaced > 0 ? ((top.runs / top.ballsFaced) * 100).toFixed(1) : '0.0',
    wickets: top.wickets,
    economy: top.ballsBowled > 0 ? ((top.runsConceded / top.ballsBowled) * 6).toFixed(2) : '—',
    points: scored[0].points,
  };
}

export function isWtcFinalVictoryContext(
  match: MatchState | null | undefined,
  tournament?: TournamentState | null
): boolean {
  if (!match || !match.matchComplete || match.format !== 'test') return false;
  if (match.activeTournamentMatchId === 'wtc-final') return true;
  if (tournament?.type === 'wtc' && tournament.stage === 'complete') {
    const wtcFinal = tournament.fixtures.find(
      (f) => f.id === 'wtc-final' || f.round === 'final'
    );
    if (!wtcFinal) return false;
    return (
      match.activeTournamentMatchId === wtcFinal.id ||
      ((match.homeTeamId === wtcFinal.homeTeamId && match.awayTeamId === wtcFinal.awayTeamId) ||
        (match.homeTeamId === wtcFinal.awayTeamId && match.awayTeamId === wtcFinal.homeTeamId))
    );
  }
  return false;
}

function mergeMatchIntoStatRecordLocal(
  existing: Record<string, TournamentPlayerStat>,
  match: MatchState
): Record<string, TournamentPlayerStat> {
  const next: Record<string, TournamentPlayerStat> = { ...existing };
  const participated = new Set<string>();

  const ensureEntry = (teamId: string, playerName: string): TournamentPlayerStat => {
    const key = `${teamId}:${playerName}`;
    if (!next[key]) {
      next[key] = {
        playerName,
        teamId,
        matches: 0,
        inningsBatted: 0,
        notOuts: 0,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        highScore: 0,
        highScoreNotOut: false,
        wickets: 0,
        ballsBowled: 0,
        runsConceded: 0,
      };
    } else {
      next[key] = { ...next[key] };
    }
    return next[key];
  };

  const allInn = [match.innings1, match.innings2, match.innings3, match.innings4];
  for (const inn of allInn) {
    if (!inn) continue;
    for (const batter of inn.batters) {
      if (batter.balls === 0 && !batter.out) continue;
      const key = `${inn.battingTeamId}:${batter.name}`;
      participated.add(key);
      const stat = ensureEntry(inn.battingTeamId, batter.name);
      stat.inningsBatted += 1;
      if (!batter.out) stat.notOuts += 1;
      stat.runs += batter.runs;
      stat.ballsFaced += batter.balls;
      stat.fours += batter.fours;
      stat.sixes += batter.sixes;
      if (
        batter.runs > stat.highScore ||
        (batter.runs === stat.highScore && !batter.out && !stat.highScoreNotOut)
      ) {
        stat.highScore = batter.runs;
        stat.highScoreNotOut = !batter.out;
      }
    }

    for (const [bowlerName, spell] of Object.entries(inn.bowlerSpells ?? {})) {
      if (spell.balls <= 0) continue;
      const key = `${inn.bowlingTeamId}:${bowlerName}`;
      participated.add(key);
      const stat = ensureEntry(inn.bowlingTeamId, bowlerName);
      stat.wickets += spell.wickets ?? 0;
      stat.ballsBowled += spell.balls ?? 0;
      stat.runsConceded += Number.isFinite(spell.runs) ? spell.runs : 0;
    }
  }

  for (const key of participated) {
    if (next[key]) {
      next[key].matches += 1;
    }
  }
  return next;
}

export function computeWtcSquadVictorySummary(params: {
  tournament?: TournamentState | null;
  match?: MatchState | null;
}): WtcVictorySummary | null {
  const { tournament, match } = params;
  if (!tournament && !match) return null;
  if (tournament && tournament.type !== 'wtc') return null;

  const finalFixture = tournament?.fixtures.find(
    (f) => f.id === 'wtc-final' || f.round === 'final'
  );

  let championTeamId = tournament?.championTeamId ?? null;
  if (!championTeamId && match?.matchComplete) {
    if (match.winnerTeamId && match.winnerTeamId !== 'tie' && match.winnerTeamId !== 'draw') {
      championTeamId = match.winnerTeamId;
    } else if (match.winnerTeamId === 'draw' || match.winnerTeamId === 'tie') {
      championTeamId = 'draw';
    }
  }
  if (!championTeamId && finalFixture?.completed && finalFixture.winnerTeamId) {
    championTeamId =
      finalFixture.winnerTeamId !== 'tie' && finalFixture.winnerTeamId !== 'draw'
        ? finalFixture.winnerTeamId
        : 'draw';
  }
  if (!championTeamId) return null;

  const isDraw = championTeamId === 'draw';
  const focusTeamId = isDraw
    ? tournament?.userTeamId ??
      finalFixture?.homeTeamId ??
      match?.homeTeamId ??
      'ind'
    : championTeamId;

  let runnerUpTeamId: string | null = null;
  if (finalFixture) {
    runnerUpTeamId =
      finalFixture.homeTeamId === focusTeamId
        ? finalFixture.awayTeamId
        : finalFixture.homeTeamId;
  } else if (match) {
    runnerUpTeamId =
      match.homeTeamId === focusTeamId ? match.awayTeamId : match.homeTeamId;
  }

  const baseStats = tournament?.playerStats ?? {};
  const finalAlreadyApplied = Boolean(finalFixture?.completed && tournament?.stage === 'complete');
  const effectivePlayerStats =
    match && match.matchComplete && !finalAlreadyApplied
      ? mergeMatchIntoStatRecordLocal(baseStats, match)
      : baseStats;

  const teamCtx = { format: 'test' as const, totalOvers: match?.oversPerDay ?? 90 };
  const focusTeam = getTeamById(focusTeamId, teamCtx);
  const bowlerSet = new Set(focusTeam.bowlers);
  const orderedRoster = Array.from(
    new Set([
      ...focusTeam.batters,
      ...focusTeam.bowlers,
      ...Object.values(effectivePlayerStats)
        .filter((s) => s.teamId === focusTeamId)
        .map((s) => s.playerName),
    ])
  );

  const squadMembers: WtcSquadMemberStat[] = orderedRoster.map((playerName, idx) => {
    const stat = effectivePlayerStats[`${focusTeamId}:${playerName}`];
    const isListedBowler = bowlerSet.has(playerName);
    const hasBowled = (stat?.ballsBowled ?? 0) > 0;
    const runs = stat?.runs ?? 0;
    const ballsFaced = stat?.ballsFaced ?? 0;
    const ballsBowled = stat?.ballsBowled ?? 0;
    const wickets = stat?.wickets ?? 0;
    const runsConceded = Number.isFinite(stat?.runsConceded) ? (stat?.runsConceded ?? 0) : 0;
    const dismissals = stat ? Math.max(0, stat.inningsBatted - stat.notOuts) : 0;
    const batAvgNum = dismissals > 0 ? runs / dismissals : runs;

    let role: 'BAT' | 'BOWL' | 'AR' = isListedBowler ? 'BOWL' : 'BAT';
    if (isListedBowler) {
      if (idx < 8 || (runs >= 250 && wickets >= 8 && batAvgNum >= 26)) {
        role = 'AR';
      }
    } else if (idx >= 4 && hasBowled && runs >= 150 && wickets >= 8) {
      role = 'AR';
    }

    return {
      playerName,
      role,
      matches: stat?.matches ?? 0,
      inningsBatted: stat?.inningsBatted ?? 0,
      runs,
      ballsFaced,
      battingAverage: stat ? formatTournamentAvg(stat) : '—',
      strikeRate: ballsFaced > 0 ? ((runs / ballsFaced) * 100).toFixed(1) : '0.0',
      highScore: stat?.highScore ?? 0,
      highScoreNotOut: stat?.highScoreNotOut ?? false,
      wickets,
      ballsBowled,
      oversBowled: formatOversCount(ballsBowled),
      runsConceded,
      economy: ballsBowled > 0 ? ((runsConceded / ballsBowled) * 6).toFixed(2) : '—',
    };
  });

  squadMembers.sort((a, b) => {
    const impactA = a.runs + a.wickets * 24;
    const impactB = b.runs + b.wickets * 24;
    if (impactB !== impactA) return impactB - impactA;
    if (b.runs !== a.runs) return b.runs - a.runs;
    return b.wickets - a.wickets;
  });

  const squadStatEntries = Object.values(effectivePlayerStats).filter(
    (s) => s.teamId === focusTeamId
  );
  const totalRuns = squadStatEntries.reduce((sum, s) => sum + s.runs, 0);
  const totalWickets = squadStatEntries.reduce((sum, s) => sum + s.wickets, 0);
  const totalFours = squadStatEntries.reduce((sum, s) => sum + s.fours, 0);
  const totalSixes = squadStatEntries.reduce((sum, s) => sum + s.sixes, 0);

  const standingRow = tournament?.standings.find((r) => r.teamId === focusTeamId) ?? null;
  const leagueRecord = standingRow
    ? {
        played: standingRow.played,
        won: standingRow.won,
        lost: standingRow.lost,
        drawn: standingRow.drawn,
        points: standingRow.points,
        pct:
          standingRow.played > 0
            ? Number(((standingRow.points / (standingRow.played * 12)) * 100).toFixed(1))
            : 0,
      }
    : null;

  const topRunScorer =
    [...squadMembers]
      .filter((m) => m.inningsBatted > 0 || m.runs > 0)
      .sort((a, b) => (b.runs !== a.runs ? b.runs - a.runs : b.highScore - a.highScore))[0] ??
    null;

  const topWicketTaker =
    [...squadMembers]
      .filter((m) => m.ballsBowled > 0 || m.wickets > 0)
      .sort((a, b) =>
        b.wickets !== a.wickets ? b.wickets - a.wickets : a.runsConceded - b.runsConceded
      )[0] ?? null;

  const syntheticTournament: TournamentState | null = tournament
    ? {
        ...tournament,
        championTeamId,
        playerStats: effectivePlayerStats,
      }
    : null;
  const playerOfTheTournament = syntheticTournament
    ? computePlayerOfTheTournament(syntheticTournament)
    : null;
  const playerOfTheFinal = match
    ? computePlayerOfTheMatch(match)
    : finalFixture?.potm ?? null;

  const completedFixturesForTeam = tournament
    ? tournament.fixtures.filter(
        (f) => f.completed && (f.homeTeamId === focusTeamId || f.awayTeamId === focusTeamId)
      ).length
    : match
    ? 1
    : 0;

  return {
    championTeamId,
    runnerUpTeamId,
    isDraw,
    finalVenue: finalFixture?.venue ?? 'The Oval, London',
    finalSummary: match?.resultSummary || finalFixture?.summary || 'ICC World Test Champions',
    oversPerDay: match?.oversPerDay ?? tournament?.oversPerInningsOrDay ?? 90,
    leagueRecord,
    squadTotals: {
      totalRuns,
      totalWickets,
      totalFours,
      totalSixes,
      matchesPlayed: Math.max(
        completedFixturesForTeam,
        ...squadMembers.map((m) => m.matches),
        0
      ),
    },
    playerOfTheTournament,
    playerOfTheFinal,
    topRunScorer,
    topWicketTaker,
    squadMembers,
  };
}

