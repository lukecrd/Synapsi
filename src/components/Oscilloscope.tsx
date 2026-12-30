import { OscSample } from '../simulation/types';

interface OscilloscopeProps {
  samples: OscSample[];
  thresholdMv: number;
  isInhibitory: boolean;
  showOutputTrace?: boolean;
  label: string;
  currentVoltage: number;
}

const MIN_MV = -88;
const MAX_MV = 46;

function mvToY(mv: number, height: number): number {
  const norm = (mv - MIN_MV) / (MAX_MV - MIN_MV);
  return height - 6 - Math.max(0, Math.min(1, norm)) * (height - 12);
}

export function Oscilloscope({
  samples,
  thresholdMv,
  isInhibitory,
  showOutputTrace = false,
  label,
  currentVoltage,
}: OscilloscopeProps) {
  const width = 232;
  const height = 66;

  const thresholdY = mvToY(thresholdMv, height);
  const restY = mvToY(-70, height);
  const zeroY = mvToY(0, height);

  const mainPoints = samples
    .map((s, i) => {
      const x = (i / Math.max(1, samples.length - 1)) * width;
      const y = mvToY(s.v, height);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const outPoints = showOutputTrace
    ? samples
        .map((s, i) => {
          const x = (i / Math.max(1, samples.length - 1)) * width;
          const y = mvToY(s.vOut ?? -70, height);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ')
    : '';

  const strokeColor = isInhibitory ? '#2dd4bf' : '#f59e0b';

  return (
    <div className="flex flex-col gap-1 w-full min-w-0">
      <div className="flex items-center justify-between text-[11px] leading-none">
        <span className="text-slate-300 truncate max-w-[160px]">{label}</span>
        <span
          className={`font-mono-tech font-medium ${
            currentVoltage > -40
              ? 'text-amber-300'
              : isInhibitory
                ? 'text-teal-300'
                : 'text-slate-200'
          }`}
        >
          {currentVoltage >= 0 ? `+${currentVoltage.toFixed(1)}` : currentVoltage.toFixed(1)} mV
        </span>
      </div>
      <div className="relative rounded-md bg-[#05080d]/65 border border-slate-700/45 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[64px] block"
          preserveAspectRatio="none"
          aria-label="Onda del segnale elettrico"
        >
          {/* Subtle grid reference lines */}
          <line
            x1="0"
            y1={zeroY}
            x2={width}
            y2={zeroY}
            stroke="rgba(148,163,184,0.12)"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1={restY}
            x2={width}
            y2={restY}
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          {/* Threshold potential */}
          <line
            x1="0"
            y1={thresholdY}
            x2={width}
            y2={thresholdY}
            stroke="rgba(245,158,11,0.38)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          {/* Companion output trace in learning mode */}
          {showOutputTrace && outPoints && (
            <polyline
              fill="none"
              stroke="rgba(56,189,248,0.58)"
              strokeWidth="1.25"
              points={outPoints}
            />
          )}
          {/* Primary selected neuron membrane trace */}
          {mainPoints && (
            <polyline
              fill="none"
              stroke={strokeColor}
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={mainPoints}
            />
          )}
        </svg>
        <div className="pointer-events-none absolute right-1.5 top-1 text-[9px] font-mono-tech text-slate-400">
          Soglia {thresholdMv} mV
        </div>
        <div className="pointer-events-none absolute left-1.5 bottom-1 text-[9px] font-mono-tech text-slate-400">
          Riposo{showOutputTrace ? ' · Risposta (azzurro)' : ''}
        </div>
      </div>
    </div>
  );
}
