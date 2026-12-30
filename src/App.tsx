import { Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { FunctionGuide } from './components/FunctionGuide';
import { NeuralSceneController } from './scene/neuralScene';
import { bioAudio } from './simulation/audioFeedback';
import { CLINICAL_PROFILE_BY_ID } from './simulation/clinicalProfiles';
import { NeuralSimulationEngine, SCENARIO_PRESETS } from './simulation/neuronEngine';
import { POV_ROUTES } from './simulation/povRoutes';
import {
  ClinicalProfileId,
  CognitiveSimId,
  NeurotransmitterId,
  PovRouteId,
  PovSnapshot,
  ProjectedLabel,
  ScenarioId,
  SimParams,
  SimSnapshot,
  SynapticCleftTelemetry,
  ViewMode,
} from './simulation/types';

const PHASE_LABELS: Record<string, { text: string; glyph: string; color: string }> = {
  riposo: { text: 'A riposo', glyph: '●', color: 'text-slate-300' },
  depolarizzazione: { text: 'In carica', glyph: '▲', color: 'text-amber-300' },
  picco: { text: 'Sta scattando!', glyph: '▲', color: 'text-amber-200' },
  ripolarizzazione: { text: 'In scarica', glyph: '▼', color: 'text-sky-300' },
  refrattario: { text: 'Breve pausa', glyph: '◆', color: 'text-slate-400' },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NeuralSimulationEngine | null>(null);
  const sceneRef = useRef<NeuralSceneController | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('rete');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [activeScenario, setActiveScenario] = useState<ScenarioId | null>('alfa');
  const [contextLost, setContextLost] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideFocusId, setGuideFocusId] = useState<string | null>(null);

  const [params, setParams] = useState<SimParams>({
    stimulusCurrent: 0.35,
    thresholdMv: -55,
    myelination: 0.85,
    inhibitionGain: 0.55,
    speed: 0.6,
    spontaneous: true,
    learningEnabled: true,
    learningRate: 0.24,
    ttxBlocked: false,
  });

  const [snapshot, setSnapshot] = useState<SimSnapshot>(() => {
    const temp = new NeuralSimulationEngine();
    return temp.getSnapshot();
  });

  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [povState, setPovState] = useState<PovSnapshot>(() => ({
    active: false,
    routeId: POV_ROUTES[1].id,
    routeTitle: POV_ROUTES[1].title,
    segmentIndex: 0,
    segmentCount: POV_ROUTES[1].segments.length,
    segmentLabel: POV_ROUTES[1].segments[0].label,
    fromId: POV_ROUTES[1].segments[0].fromId,
    toId: POV_ROUTES[1].segments[0].toId,
    synapseId: POV_ROUTES[1].segments[0].synapseId,
    synapseType: POV_ROUTES[1].segments[0].type,
    stageKind: 'soma_partenza',
    stageTitle: 'Innesco dell’impulso',
    stageDescription: POV_ROUTES[1].segments[0].axonNote,
    segmentProgress: 0,
    totalProgress: 0,
    playing: true,
    loop: true,
    speed: 0.48,
    completed: false,
  }));
  const [cleftTelemetry, setCleftTelemetry] = useState<SynapticCleftTelemetry>({
    neurotransmitterId: 'glutammato',
    boundReceptors: 4,
    totalReceptors: 12,
    cleftConcentration: 34,
    vesiclesFusing: 2,
    totalFused: 0,
    reuptakeBlocked: false,
  });

  // Mount Three.js scene & biophysical engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new NeuralSimulationEngine({
      onSpike: ({ neuron }) => {
        bioAudio.playSpike(neuron.type, neuron.role === 'hidden' ? 1.1 : 0.85);
        sceneRef.current?.notifySpike(neuron.id, neuron.type === 'inhibitory');
      },
      onLearning: (evt) => {
        bioAudio.playPlasticity(evt.kind);
      },
    });
    engineRef.current = engine;

    const controller = new NeuralSceneController(container, engine, {
      onSnapshot: (snap) => setSnapshot(snap),
      onLabels: (nextLabels) => setLabels(nextLabels),
      onNeuronSelected: () => {
        setSnapshot(engine.getSnapshot());
      },
      onPovUpdate: (pov) => setPovState(pov),
      onCleftUpdate: (tel) => setCleftTelemetry(tel),
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });
    sceneRef.current = controller;

    // Seed an inviting initial wave across the cortex right after boot
    const timer = window.setTimeout(() => {
      engine.scheduleInputPattern('AB');
    }, 380);

    return () => {
      window.clearTimeout(timer);
      controller.dispose();
      bioAudio.dispose();
      sceneRef.current = null;
      engineRef.current = null;
    };
  }, []);

  const handleParamsChange = useCallback((patch: Partial<SimParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      if (engineRef.current) {
        engineRef.current.params = { ...engineRef.current.params, ...patch };
      }
      return next;
    });
    if (patch.stimulusCurrent !== undefined || patch.myelination !== undefined || patch.inhibitionGain !== undefined) {
      setActiveScenario(null);
    }
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    sceneRef.current?.setViewMode(mode);
    if (mode !== 'neurone') {
      setExplodeAmount(0);
    }
    if (mode === 'apprendimento' && engineRef.current) {
      engineRef.current.params.learningEnabled = true;
      setParams((p) => ({ ...p, learningEnabled: true }));
    }
  }, []);

  const handleSelectScenario = useCallback((id: ScenarioId) => {
    const preset = SCENARIO_PRESETS[id];
    if (!preset) return;
    setActiveScenario(id);
    engineRef.current?.stopCognitiveSimulation();
    setParams((prev) => {
      const next = { ...prev, ...preset.params };
      if (engineRef.current) {
        engineRef.current.params = { ...engineRef.current.params, ...preset.params };
      }
      return next;
    });
  }, []);

  const handleStartCognitive = useCallback((id: CognitiveSimId) => {
    const engine = engineRef.current;
    if (!engine) return;
    const applied = engine.startCognitiveSimulation(id);
    setActiveScenario(null);
    setParams((prev) => ({ ...prev, ...applied }));
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleStopCognitive = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.stopCognitiveSimulation();
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleApplyClinical = useCallback((id: ClinicalProfileId) => {
    const engine = engineRef.current;
    if (!engine) return;
    const applied = engine.applyClinicalProfile(id);
    setActiveScenario(null);
    setParams((prev) => ({ ...prev, ...applied }));
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleStartPov = useCallback((routeId: PovRouteId) => {
    setViewMode('pov');
    setExplodeAmount(0);
    sceneRef.current?.startPov(routeId);
  }, []);

  const handleTogglePovPlay = useCallback(() => {
    sceneRef.current?.togglePovPlaying();
  }, []);

  const handleRestartPov = useCallback(() => {
    sceneRef.current?.restartPov();
  }, []);

  const handlePovSpeedChange = useCallback((speed: number) => {
    sceneRef.current?.setPovSpeed(speed);
  }, []);

  const handlePovLoopToggle = useCallback(() => {
    sceneRef.current?.setPovLoop(!povState.loop);
  }, [povState.loop]);

  const handleExitPov = useCallback(() => {
    setViewMode('rete');
    sceneRef.current?.exitPov('rete');
  }, []);

  const handleSelectNeurotransmitter = useCallback((id: NeurotransmitterId) => {
    sceneRef.current?.setNeurotransmitter(id);
  }, []);

  const handleTriggerBurst = useCallback(() => {
    sceneRef.current?.triggerNeurotransmitterBurst();
  }, []);

  const handleToggleReuptake = useCallback(() => {
    sceneRef.current?.setReuptakeBlocked(!cleftTelemetry.reuptakeBlocked);
  }, [cleftTelemetry.reuptakeBlocked]);

  const handleExplodeChange = useCallback((value: number) => {
    setExplodeAmount(value);
    sceneRef.current?.setExplode(value);
  }, []);

  const handleToggleLabels = useCallback(() => {
    setShowLabels((prev) => {
      const next = !prev;
      sceneRef.current?.setShowLabels(next);
      return next;
    });
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      sceneRef.current?.setAutoRotate(next);
      return next;
    });
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      bioAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleStimulateSelected = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.stimulateNeuron(engine.selectedNeuronId, 40);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleStimulateChannel = useCallback((neuronId: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.stimulateNeuron(neuronId, 40);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleTriggerPattern = useCallback((pattern: 'AB' | 'BC' | 'trainA' | 'trainB') => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.scheduleInputPattern(pattern);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleRunAutoTrain = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.runAutoTrainCycle();
    setParams((p) => ({ ...p, learningEnabled: true }));
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleAdjustWeight = useCallback((synapseId: string, delta: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.adjustSynapseWeight(synapseId, delta);
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleCaptureScreenshot = useCallback(() => {
    const ctrl = sceneRef.current;
    if (!ctrl) return;
    const dataUrl = ctrl.captureScreenshot();
    const link = document.createElement('a');
    link.download = `sinapsi-3d-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, []);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.paused = !engine.paused;
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleReset = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.reset(false);
    setSnapshot(engine.getSnapshot());
    sceneRef.current?.resetCamera();
  }, []);

  const handleResetWeights = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.resetWeights();
    setSnapshot(engine.getSnapshot());
  }, []);

  const handleOpenGuide = useCallback((focusId?: string) => {
    setGuideFocusId(focusId ?? null);
    setGuideOpen(true);
  }, []);

  const handleCloseGuide = useCallback(() => {
    setGuideOpen(false);
  }, []);

  useEffect(() => {
    sceneRef.current?.setDockOpen(!dockCollapsed);
  }, [dockCollapsed]);

  // Keyboard shortcuts: Space = Stimola, H = Toggle dock, R = Reset camera, G/? = Guida
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'g' || e.key === 'G' || e.key === '?') {
        e.preventDefault();
        setGuideOpen((prev) => !prev);
        return;
      }
      if (guideOpen) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleStimulateSelected();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        sceneRef.current?.resetCamera();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStimulateSelected, guideOpen]);

  const selected =
    snapshot.neurons.find((n) => n.id === snapshot.selectedNeuronId) ?? snapshot.neurons[0];
  const phaseInfo = PHASE_LABELS[selected?.phase ?? 'riposo'] ?? PHASE_LABELS.riposo;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070a10] text-slate-100">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="w-full h-full"
        aria-label="Scena 3D interattiva di una rete neuronale corticale"
      />

      {/* WebGL context-lost fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#070a10]/95 p-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-lg font-semibold text-white">
              Contesto grafico sospeso
            </h2>
            <p className="text-sm text-slate-400">
              Il browser ha temporaneamente interrotto il rendering 3D. Ricarica la pagina se
              l’immagine non riprende automaticamente.
            </p>
          </div>
        </div>
      )}

      {/* Projected semantic 3D anatomical labels with leader lines & anchor dots */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" aria-hidden="true">
          {labels.map((lbl) => {
            if (!lbl.visible || lbl.anchorX === undefined || lbl.anchorY === undefined) return null;
            const endY = lbl.y;
            const dx = lbl.x - lbl.anchorX;
            const dy = endY - lbl.anchorY;
            const dist = Math.hypot(dx, dy);
            const stroke =
              lbl.accent === 'teal' ? '#2dd4bf' : lbl.accent === 'amber' ? '#fbbf24' : '#93c5fd';
            return (
              <g key={`line-${lbl.id}`}>
                {dist > 8 && (
                  <line
                    x1={lbl.anchorX}
                    y1={lbl.anchorY}
                    x2={lbl.x}
                    y2={endY}
                    stroke={stroke}
                    strokeWidth="1"
                    strokeOpacity="0.46"
                  />
                )}
                <circle
                  cx={lbl.anchorX}
                  cy={lbl.anchorY}
                  r="2.4"
                  fill={stroke}
                  fillOpacity="0.9"
                />
              </g>
            );
          })}
        </svg>

        {labels.map((lbl) =>
          lbl.visible ? (
            <div
              key={lbl.id}
              className="absolute top-0 left-0 pointer-events-none"
              style={{ transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)` }}
            >
              <div className="px-2 py-0.5 rounded bg-[#070b12]/84 border border-slate-600/60 text-[10px] leading-tight whitespace-nowrap shadow-lg">
                <div
                  className={
                    lbl.accent === 'teal'
                      ? 'text-teal-200 font-medium'
                      : lbl.accent === 'amber'
                        ? 'text-amber-200 font-medium'
                        : 'text-slate-200 font-medium'
                  }
                >
                  {lbl.title}
                </div>
                <div className="font-mono-tech text-[9px] text-slate-400">{lbl.detail}</div>
              </div>
            </div>
          ) : null,
        )}
      </div>

      {/* Minimal Top-Left Brand Lockup aligned above translucent left sidebar */}
      <header className="pointer-events-none fixed top-4 left-4 z-20 flex flex-col gap-0.5 max-w-[min(460px,62vw)]">
        <h1 className="font-display text-lg font-semibold tracking-tight text-slate-50 leading-none">
          Sinapsi 3D
        </h1>
        <p className="text-[11px] text-slate-300/90 leading-snug">
          {viewMode === 'pov' && povState.active
            ? `Viaggio 3D · ${povState.segmentLabel} · ${povState.stageTitle}`
            : snapshot.activeCognitive
              ? `${snapshot.activeCognitive.title} · ${snapshot.activeCognitive.phaseTitle}`
              : snapshot.activeClinicalId !== 'baseline'
                ? `Salute · ${CLINICAL_PROFILE_BY_ID[snapshot.activeClinicalId]?.label ?? snapshot.activeClinicalId}`
                : viewMode === 'clinica'
                  ? 'Salute · Scopri come cambiano i segnali'
                  : viewMode === 'apprendimento'
                    ? 'Impara · Prova a collegare A alla Risposta'
                    : viewMode === 'simulazioni'
                      ? 'Storie guidate · Come funziona la mente'
                      : 'Cervello interattivo · Clicca un neurone per inviare un segnale'}
        </p>
      </header>

      {/* Minimal Top-Right Live Membrane Readout (unboxed typography, zero pills, zero pulsing dots) */}
      <aside className="pointer-events-none fixed top-5 right-6 z-20 text-right flex flex-col items-end gap-0.5">
        <div className="text-xs text-slate-300 font-medium">
          {selected?.label ?? 'Centrale · Smista i messaggi'}
        </div>
        <div className="flex items-baseline gap-2.5 text-[11px]">
          <span className={`font-medium ${phaseInfo.color}`}>
            {phaseInfo.glyph} {phaseInfo.text}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-tech text-sm font-semibold text-slate-100">
            {(selected?.voltage ?? -70) >= 0
              ? `+${(selected?.voltage ?? -70).toFixed(1)}`
              : (selected?.voltage ?? -70).toFixed(1)}{' '}
            <span className="text-[10px] font-normal text-slate-400">mV</span>
          </span>
        </div>
        <div className="text-[11px] text-slate-400 font-mono-tech">
          {snapshot.totalSpikes} impulsi
          <span className="mx-1.5 text-slate-600" aria-hidden="true">
            ·
          </span>
          {snapshot.conductionVelocity < 25
            ? 'lenta'
            : snapshot.conductionVelocity < 65
              ? 'media'
              : 'veloce'}{' '}
          ({snapshot.conductionVelocity.toFixed(0)} m/s)
          {viewMode === 'apprendimento' && (
            <>
              <span className="mx-1.5 text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-300">
                Legami ×{snapshot.meanWeightRatio.toFixed(2)}
              </span>
            </>
          )}
        </div>
      </aside>

      {/* Unified Collapsible Bottom Dock */}
      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        params={params}
        onParamsChange={handleParamsChange}
        snapshot={snapshot}
        activeScenario={activeScenario}
        onSelectScenario={handleSelectScenario}
        explodeAmount={explodeAmount}
        onExplodeChange={handleExplodeChange}
        showLabels={showLabels}
        onToggleLabels={handleToggleLabels}
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        onStimulateSelected={handleStimulateSelected}
        onStimulateChannel={handleStimulateChannel}
        onTriggerPattern={handleTriggerPattern}
        onRunAutoTrain={handleRunAutoTrain}
        onAdjustWeight={handleAdjustWeight}
        onCaptureScreenshot={handleCaptureScreenshot}
        onTogglePause={handleTogglePause}
        onReset={handleReset}
        onResetWeights={handleResetWeights}
        onOpenGuide={handleOpenGuide}
        onStartCognitive={handleStartCognitive}
        onStopCognitive={handleStopCognitive}
        onApplyClinical={handleApplyClinical}
        povState={povState}
        onStartPov={handleStartPov}
        onTogglePovPlay={handleTogglePovPlay}
        onRestartPov={handleRestartPov}
        onPovSpeedChange={handlePovSpeedChange}
        onPovLoopToggle={handlePovLoopToggle}
        onExitPov={handleExitPov}
        cleftTelemetry={cleftTelemetry}
        onSelectNeurotransmitter={handleSelectNeurotransmitter}
        onTriggerBurst={handleTriggerBurst}
        onToggleReuptake={handleToggleReuptake}
      />

      {/* Sleek floating bottom cinema strip visible during POV even when left sidebar is collapsed */}
      {viewMode === 'pov' && povState.active && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[#070b12]/72 border border-sky-400/35 text-slate-100 max-w-[min(560px,90vw)]"
          role="region"
          aria-label="Barra di controllo viaggio POV"
        >
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="font-medium text-white truncate">{povState.stageTitle}</span>
              <span className="font-mono-tech text-[10px] text-sky-200 whitespace-nowrap shrink-0">
                {povState.segmentLabel} · {povState.segmentIndex + 1}/{povState.segmentCount}
              </span>
            </div>
            <div className="h-1 w-full rounded bg-slate-800/80 overflow-hidden">
              <div
                className={`h-full transition-transform duration-100 origin-left ${
                  povState.synapseType === 'inhibitory' ? 'bg-teal-400' : 'bg-sky-400'
                }`}
                style={{ transform: `scaleX(${Math.max(0.03, povState.totalProgress)})` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleTogglePovPlay}
              className="p-1.5 rounded bg-sky-500/90 hover:bg-sky-400 text-[#071018] transition-colors cursor-pointer"
              aria-label={povState.playing ? 'Pausa viaggio POV' : 'Riprendi viaggio POV'}
            >
              {povState.playing && !povState.completed ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleRestartPov}
              className="p-1.5 rounded bg-slate-800/75 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              aria-label="Riavvia viaggio POV"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleExitPov}
              className="px-2.5 py-1 rounded bg-slate-800/75 hover:bg-slate-700 text-[11px] font-medium text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              Esci dal viaggio
            </button>
          </div>
        </div>
      )}

      {/* Full Italian guide modal explaining every function */}
      <FunctionGuide
        open={guideOpen}
        onClose={handleCloseGuide}
        initialFocusId={guideFocusId}
      />
    </div>
  );
}
