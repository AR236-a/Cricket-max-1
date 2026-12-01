import React, { useEffect, useRef, useState } from 'react';
import { getConditionsForecast } from '../game/conditions';
import { getStadiumById } from '../game/stadiums';
import { MatchState, PitchCondition, WeatherCondition } from '../game/types';
import {
  ChevronDown,
  Cloud,
  CloudRain,
  Droplets,
  Eye,
  MapPin,
  Sun,
  Wind,
  X,
} from 'lucide-react';

interface ConditionsIndicatorProps {
  match: MatchState;
}

function renderWeatherIcon(weather: WeatherCondition, className = 'w-3.5 h-3.5') {
  switch (weather) {
    case 'overcast':
      return <Cloud className={`${className} text-slate-200`} aria-hidden="true" />;
    case 'windy':
      return <Wind className={`${className} text-cyan-300`} aria-hidden="true" />;
    case 'humid':
      return <Droplets className={`${className} text-teal-300`} aria-hidden="true" />;
    case 'drizzle':
      return <CloudRain className={`${className} text-sky-300`} aria-hidden="true" />;
    default:
      return <Sun className={`${className} text-amber-300`} aria-hidden="true" />;
  }
}

const PitchSurfaceGlyph: React.FC<{ pitch: PitchCondition; className?: string }> = ({
  pitch,
  className = 'w-3.5 h-3.5',
}) => {
  if (pitch === 'green') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="3" y="13" width="18" height="7" rx="2" fill="#15803d" stroke="#4ade80" strokeWidth="1.5" />
        <path d="M7 13 L5 7 M12 13 L12 6 M17 13 L19 7" stroke="#86efac" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M5 10 Q12 6 19 10" fill="none" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (pitch === 'dry') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="3" y="13" width="18" height="7" rx="2" fill="#9a3412" stroke="#fb923c" strokeWidth="1.5" />
        <path d="M6 16 L9 18 L12 15 M15 17 L18 15" stroke="#fdba74" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <path d="M7 9 C10 5 15 5 17 9 C18 11 14 12 12 10" fill="none" stroke="#fde047" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="14" width="18" height="6" rx="2" fill="#a16207" stroke="#fbbf24" strokeWidth="1.5" />
      <path d="M4 9 L12 14 L20 6" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="6" r="1.8" fill="#fef08a" />
    </svg>
  );
};

export const ConditionsIndicator: React.FC<ConditionsIndicatorProps> = ({ match }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const forecast = getConditionsForecast({
    pitchCondition: match.pitchCondition,
    weatherCondition: match.weatherCondition,
    format: match.format,
    testBallMode: match.testBallMode,
    ballsToday: match.ballsToday,
    oversPerDay: match.oversPerDay,
  });

  const pitchTone =
    forecast.pitchCondition === 'green'
      ? 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
      : forecast.pitchCondition === 'dry'
      ? 'border-orange-400/55 bg-orange-950/60 text-orange-200'
      : 'border-amber-400/55 bg-amber-950/60 text-amber-200';

  const weatherTone =
    forecast.weatherCondition === 'overcast'
      ? 'border-slate-400/55 bg-slate-900/80 text-slate-200'
      : forecast.weatherCondition === 'windy'
      ? 'border-cyan-400/55 bg-cyan-950/65 text-cyan-200'
      : forecast.weatherCondition === 'humid'
      ? 'border-teal-400/55 bg-teal-950/65 text-teal-200'
      : forecast.weatherCondition === 'drizzle'
      ? 'border-sky-400/60 bg-sky-950/70 text-sky-200'
      : 'border-amber-400/50 bg-amber-950/50 text-amber-200';

  const stadium = getStadiumById(match.stadiumId);

  const isPinkBall =
    match.format === 'test' &&
    (match.testBallMode === 'night' || match.testBallMode === 'pink_ball');

  return (
    <div ref={rootRef} className="relative pointer-events-auto">
      <div className="mt-1.5 land:mt-0.5 pt-1.5 land:pt-0.5 border-t border-cyan-500/20 flex items-center justify-between gap-1.5 sm:gap-2">
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-conditions-toggle"
          aria-expanded={open}
          aria-label={`Venue ${stadium.shortName}, Pitch ${forecast.pitchLabel}, Weather ${forecast.weatherLabel}. Toggle ball behavior forecast`}
          onClick={(e) => {
            e.currentTarget.blur();
            setOpen((v) => !v);
          }}
          className="w-full flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-left cursor-pointer group focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
        >
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 sm:gap-1.5 min-w-0 overflow-hidden">
            {/* Active World Stadium Chip (desktop only to keep mobile header ultra-compact) */}
            <span
              data-testid="hud-stadium-badge"
              className="hidden lg:inline-flex land:hidden items-center gap-1 px-1.5 py-0.5 rounded border border-cyan-500/40 bg-[#0b1836] text-cyan-200 text-[11px] font-mono-num font-semibold whitespace-nowrap shrink-0"
            >
              <MapPin className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="uppercase tracking-wide font-bold">{stadium.shortName}</span>
            </span>
            {/* Pitch Condition Visual Indicator */}
            <span
              data-testid="hud-pitch-indicator"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 land:py-0 rounded border text-[9.5px] sm:text-[11px] land:text-[9px] font-mono-num font-semibold whitespace-nowrap shrink-0 ${pitchTone}`}
            >
              <PitchSurfaceGlyph pitch={forecast.pitchCondition} className="w-3 h-3 sm:w-3.5 sm:h-3.5 land:w-3 land:h-3 shrink-0" />
              <span className="uppercase tracking-wide font-bold">{forecast.pitchLabel}</span>
              <span className="hidden sm:inline land:hidden opacity-85">· {forecast.pitchBehaviorTag}</span>
            </span>

            {/* Weather Impact Icon + Impact Cue */}
            <span
              data-testid="hud-weather-indicator"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 land:py-0 rounded border text-[9.5px] sm:text-[11px] land:text-[9px] font-mono-num font-semibold whitespace-nowrap shrink-0 ${weatherTone}`}
            >
              {renderWeatherIcon(forecast.weatherCondition, 'w-3 h-3 land:w-2.5 land:h-2.5 shrink-0')}
              <span className="uppercase tracking-wide font-bold">{forecast.weatherLabel}</span>
              <span className="hidden sm:inline land:inline opacity-90">· {forecast.weatherImpactTag}</span>
            </span>

            {/* Test Session & Ball Indicator (Day Red / Night Pink / Pink Ball D/N) */}
            {match.format === 'test' && (
              <span
                data-testid="hud-ball-session-indicator"
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 land:py-0 rounded border text-[9.5px] sm:text-[11px] land:text-[9px] font-mono-num font-semibold whitespace-nowrap shrink-0 ${
                  isPinkBall
                    ? 'border-pink-400/65 bg-pink-950/60 text-pink-200'
                    : 'border-rose-400/55 bg-rose-950/55 text-rose-200'
                }`}
              >
                <svg viewBox="0 0 16 16" className="w-3 h-3 land:w-2.5 land:h-2.5 shrink-0" aria-hidden="true">
                  <circle
                    cx="8"
                    cy="8"
                    r="6.5"
                    fill={forecast.sessionVisuals.ballFillHex}
                    stroke={forecast.sessionVisuals.ballSeamHex}
                    strokeWidth="1.2"
                  />
                  <path
                    d="M4.2 4.2 Q8 8 11.8 11.8"
                    fill="none"
                    stroke={forecast.sessionVisuals.ballSeamHex}
                    strokeWidth="1.1"
                    strokeDasharray="1.5 1.2"
                  />
                </svg>
                <span className="uppercase tracking-wide font-bold">
                  {forecast.sessionVisuals.sessionLabel}
                </span>
                <span className="hidden sm:inline land:inline opacity-85">
                  · {forecast.sessionVisuals.ballLabel}
                </span>
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[9.5px] sm:text-[10px] land:text-[9px] font-mono-num text-cyan-300 group-hover:text-amber-300 shrink-0 whitespace-nowrap ml-auto">
            <Eye className="w-3 h-3 land:w-2.5 land:h-2.5" aria-hidden="true" />
            <span>{forecast.visibilityPct}%</span>
            <span className="hidden sm:inline">Vis</span>
            <ChevronDown
              className={`w-3 h-3 transition-transform ${open ? 'rotate-180 text-amber-300' : ''}`}
              aria-hidden="true"
            />
          </span>
        </button>
      </div>

      {/* Expandable Pitch & Weather Forecast Popover */}
      {open && (
        <div
          data-testid="hud-conditions-forecast"
          role="region"
          aria-label="Pitch and weather ball behavior forecast"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl bg-[#071127] border border-cyan-400/60 shadow-[0_12px_28px_rgba(2,6,23,0.9)] p-3 sm:p-3.5 text-left space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-slate-700/70 pb-2">
            <div>
              <div className="text-[10px] font-mono-num font-bold uppercase tracking-widest text-amber-400">
                PITCH & WEATHER FORECAST
              </div>
              <div className="text-xs sm:text-sm font-semibold text-white mt-0.5">
                {forecast.ballBehaviorHeadline}
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close forecast"
              onClick={() => setOpen(false)}
              className="w-6 h-6 rounded bg-[#0d1c3d] border border-cyan-500/40 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            data-testid="hud-stadium-forecast-card"
            className="px-2.5 py-2 rounded-lg bg-[#0b1836] border border-amber-400/35 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <span className="font-bold text-white">{stadium.name}</span>
                <span className="text-cyan-300/90 ml-1.5 font-mono-num">
                  ({stadium.city}, {stadium.country})
                </span>
              </div>
            </div>
            <div className="text-[10px] font-mono-num text-amber-200/90">
              {stadium.signatureTrait} · Cap {stadium.capacityLabel}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-[#0b1836] border border-cyan-500/25 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-300 uppercase text-[10px] tracking-wider">
                <PitchSurfaceGlyph pitch={forecast.pitchCondition} className="w-3.5 h-3.5" />
                <span>{forecast.pitchLabel} Pitch · {forecast.pitchBehaviorTag}</span>
              </div>
              <p className="text-slate-300 leading-snug">{forecast.pitchSummary}</p>
            </div>

            <div className="p-2 rounded-lg bg-[#0b1836] border border-cyan-500/25 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-cyan-300 uppercase text-[10px] tracking-wider">
                {renderWeatherIcon(forecast.weatherCondition, 'w-3.5 h-3.5')}
                <span>{forecast.weatherLabel} · {forecast.weatherImpactTag} ({forecast.visibilityPct}% Vis)</span>
              </div>
              <p className="text-slate-300 leading-snug">{forecast.weatherSummary}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="px-2.5 py-1.5 rounded bg-emerald-950/45 border border-emerald-500/35 text-emerald-200">
              <span className="font-bold uppercase text-[10px] tracking-wider text-emerald-300 mr-1.5">
                Batting Tip:
              </span>
              {forecast.battingTip}
            </div>
            <div className="px-2.5 py-1.5 rounded bg-rose-950/45 border border-rose-500/35 text-rose-200">
              <span className="font-bold uppercase text-[10px] tracking-wider text-rose-300 mr-1.5">
                Bowling Tip:
              </span>
              {forecast.bowlingTip}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
