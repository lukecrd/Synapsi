import { RasterSpike } from '../simulation/types';

interface SpikeRasterProps {
  events: RasterSpike[];
  simTime: number;
  selectedNeuronId: string;
}

const ROWS: { id: string; label: string; isInh?: boolean }[] = [
  { id: 'n-d1', label: 'Vista' },
  { id: 'n-a', label: 'Senso A' },
  { id: 'n-b', label: 'Senso B' },
  { id: 'n-c', label: 'Senso C' },
  { id: 'n-v1', label: 'Udito' },
  { id: 'n-hero', label: 'Centrale' },
  { id: 'n-h4', label: 'Scelte' },
  { id: 'n-inh1', label: 'Freno 1', isInh: true },
  { id: 'n-inh3', label: 'Freno 3', isInh: true },
  { id: 'n-cb1', label: 'Cervelletto' },
  { id: 'n-cb2', label: 'Precisione', isInh: true },
  { id: 'n-bs1', label: 'Tronco' },
  { id: 'n-out1', label: 'Risposta' },
  { id: 'n-out2', label: 'Movimento' },
  { id: 'n-out3', label: 'Memoria' },
];

const WINDOW_SEC = 7.5;

export function SpikeRaster({ events, simTime, selectedNeuronId }: SpikeRasterProps) {
  const width = 256;
  const height = 132;
  const leftPad = 52;
  const plotW = width - leftPad - 4;
  const rowH = height / ROWS.length;
  const startT = simTime - WINDOW_SEC;

  return (
    <div className="flex flex-col gap-1 w-full min-w-0">
      <div className="flex items-center justify-between text-[11px] leading-none">
        <span className="text-slate-300">Attività recente (7,5 s)</span>
        <span className="font-mono-tech text-slate-300">{events.length} lampi</span>
      </div>
      <div className="relative rounded-md bg-[#05080d]/65 border border-slate-700/45 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[132px] block"
          preserveAspectRatio="none"
          aria-label="Schema dei segnali emessi dai neuroni negli ultimi secondi"
        >
          {ROWS.map((row, idx) => {
            const yMid = idx * rowH + rowH * 0.5;
            const isSel = row.id === selectedNeuronId;
            return (
              <g key={row.id}>
                <line
                  x1={leftPad}
                  y1={yMid}
                  x2={width - 2}
                  y2={yMid}
                  stroke={isSel ? 'rgba(245,158,11,0.22)' : 'rgba(148,163,184,0.08)'}
                  strokeWidth="1"
                />
                <text
                  x={leftPad - 4}
                  y={yMid + 3}
                  textAnchor="end"
                  fontSize="7"
                  fill={isSel ? '#fbbf24' : row.isInh ? '#5eead4' : '#94a3b8'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {row.label}
                </text>
              </g>
            );
          })}

          {events.map((evt, idx) => {
            const rowIdx = ROWS.findIndex((r) => r.id === evt.neuronId);
            if (rowIdx === -1) return null;
            const rel = (evt.time - startT) / WINDOW_SEC;
            if (rel < 0 || rel > 1) return null;
            const x = leftPad + rel * plotW;
            const yTop = rowIdx * rowH + 1.5;
            const yBot = (rowIdx + 1) * rowH - 1.5;
            return (
              <line
                key={`${evt.neuronId}-${idx}-${evt.time.toFixed(2)}`}
                x1={x.toFixed(1)}
                y1={yTop}
                x2={x.toFixed(1)}
                y2={yBot}
                stroke={evt.isInhibitory ? '#2dd4bf' : '#fbbf24'}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
