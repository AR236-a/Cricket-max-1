import React from 'react';
import { DrsDecisionPathState } from '../game/drs';
import { Check, Radio, ShieldAlert, Tv, XCircle } from 'lucide-react';

interface DrsDecisionPathProps {
  pathState: DrsDecisionPathState;
  hasModalOverlay: boolean;
  inline?: boolean;
}

export const DrsDecisionPath: React.FC<DrsDecisionPathProps> = ({
  pathState,
  hasModalOverlay,
  inline = false,
}) => {
  const barColor =
    pathState.verdictTone === 'out'
      ? 'bg-rose-400'
      : pathState.verdictTone === 'not_out'
      ? 'bg-emerald-400'
      : pathState.verdictTone === 'umpires_call'
      ? 'bg-amber-400'
      : pathState.activeStep === 'review'
      ? 'bg-cyan-400'
      : 'bg-amber-400';

  const containerBorder =
    pathState.verdictTone === 'out'
      ? 'border-rose-400/70'
      : pathState.verdictTone === 'not_out'
      ? 'border-emerald-400/70'
      : pathState.activeStep === 'review'
      ? 'border-cyan-400/75'
      : 'border-amber-400/70';

  return (
    <div
      data-testid="drs-decision-path"
      data-active-step={pathState.activeStep}
      data-progress-pct={pathState.progressPct}
      aria-label={`DRS Decision Path: ${pathState.headline}`}
      className={
        inline
          ? `pointer-events-none w-full rounded-lg bg-[#071128]/96 border ${containerBorder} px-2.5 py-1.5 land:px-2 land:py-1`
          : `pointer-events-none fixed left-1/2 -translate-x-1/2 w-[min(94vw,640px)] rounded-xl bg-[#071128]/96 border ${containerBorder} px-3 py-2 land:px-2 land:py-1 shadow-[0_8px_30px_rgba(2,6,23,0.72)] ${
              hasModalOverlay
                ? 'top-2 sm:top-3 land:top-1 z-50'
                : 'top-[106px] sm:top-[108px] lg:top-[68px] land:top-[46px] z-30'
            }`
      }
    >
      <div className="flex items-center justify-between gap-2 mb-1.5 land:mb-0.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] land:text-[9px] font-mono-num font-bold uppercase tracking-widest text-cyan-300">
          {pathState.activeStep === 'review' ? (
            <Tv className="w-3 h-3 text-cyan-300 shrink-0" aria-hidden="true" />
          ) : (
            <Radio className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
          )}
          DRS Decision Path
        </span>
        <span
          data-testid="drs-path-headline"
          className="text-[10px] land:text-[9px] font-mono-num font-semibold text-slate-200 truncate"
        >
          {pathState.headline}
        </span>
      </div>

      {/* Continuous Progress Bar */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pathState.progressPct}
        aria-label="DRS review progress"
        className="w-full h-1.5 land:h-1 rounded-full bg-[#040a18] border border-slate-700/70 overflow-hidden mb-1.5 land:mb-0.5"
      >
        <div
          data-testid="drs-path-progress-fill"
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pathState.progressPct}%` }}
        />
      </div>

      {/* 3-Step Indicator: Signal -> Review -> Verdict */}
      <div className="grid grid-cols-3 gap-1.5 land:gap-1 items-center">
        {pathState.steps.map((step) => {
          const isCompleted = step.status === 'completed';
          const isActive = step.status === 'active';
          const isVerdictStep = step.id === 'verdict' && isCompleted;

          let chipTone = 'bg-[#0b1530] border-slate-700/70 text-slate-400';
          let badgeTone = 'bg-slate-800 text-slate-400 border-slate-600/70';

          if (isVerdictStep) {
            if (pathState.verdictTone === 'out') {
              chipTone = 'bg-rose-500/20 border-rose-400/80 text-rose-100';
              badgeTone = 'bg-rose-500 text-white border-rose-300';
            } else if (pathState.verdictTone === 'umpires_call') {
              chipTone = 'bg-amber-500/20 border-amber-400/80 text-amber-100';
              badgeTone = 'bg-amber-400 text-slate-950 border-amber-200';
            } else {
              chipTone = 'bg-emerald-500/20 border-emerald-400/80 text-emerald-100';
              badgeTone = 'bg-emerald-400 text-slate-950 border-emerald-200';
            }
          } else if (isCompleted) {
            chipTone = 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100';
            badgeTone = 'bg-emerald-400 text-slate-950 border-emerald-200';
          } else if (isActive) {
            if (step.id === 'review') {
              chipTone = 'bg-cyan-500/20 border-cyan-300 text-white';
              badgeTone = 'bg-cyan-400 text-slate-950 border-cyan-200 animate-pulse';
            } else {
              chipTone = 'bg-amber-400/20 border-amber-300 text-white';
              badgeTone = 'bg-amber-400 text-slate-950 border-amber-200 animate-pulse';
            }
          }

          return (
            <div
              key={step.id}
              data-testid={`drs-step-${step.id}`}
              data-step-status={step.status}
              className={`flex items-center gap-1.5 land:gap-1 px-2 py-1 land:px-1.5 land:py-0.5 rounded-lg border min-w-0 transition-colors ${chipTone}`}
            >
              <span
                className={`w-4 h-4 land:w-3.5 land:h-3.5 rounded-full border flex items-center justify-center text-[9px] font-mono-num font-bold shrink-0 ${badgeTone}`}
              >
                {isVerdictStep ? (
                  pathState.verdictTone === 'out' ? (
                    <XCircle className="w-2.5 h-2.5" aria-hidden="true" />
                  ) : pathState.verdictTone === 'umpires_call' ? (
                    <ShieldAlert className="w-2.5 h-2.5" aria-hidden="true" />
                  ) : (
                    <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                  )
                ) : isCompleted ? (
                  <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] land:text-[9px] font-mono-num font-bold uppercase tracking-wider truncate">
                  {step.label}
                </div>
                <div className="hidden sm:block land:hidden text-[9px] text-slate-300/85 truncate">
                  {step.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
