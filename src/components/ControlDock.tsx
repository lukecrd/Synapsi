import {
  Camera,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Pause,
  Play,
  Repeat,
  Rotate3d,
  RotateCcw,
  Tag,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { CLINICAL_PROFILE_BY_ID, CLINICAL_PROFILES } from '../simulation/clinicalProfiles';
import { COGNITIVE_SCENARIOS } from '../simulation/cognitiveScenarios';
import { EXPLANATION_BY_ID, VIEW_DEFAULT_HELP } from '../simulation/explanations';
import { SCENARIO_PRESETS } from '../simulation/neuronEngine';
import { NEUROTRANSMITTER_BY_ID, NEUROTRANSMITTERS } from '../simulation/neurotransmitters';
import { POV_ROUTES } from '../simulation/povRoutes';
import {
  ClinicalProfileId,
  CognitiveSimId,
  NeurotransmitterId,
  PovRouteId,
  PovSnapshot,
  ScenarioId,
  SimParams,
  SimSnapshot,
  SynapticCleftTelemetry,
  ViewMode,
} from '../simulation/types';
import { Oscilloscope } from './Oscilloscope';
import { SpikeRaster } from './SpikeRaster';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  params: SimParams;
  onParamsChange: (patch: Partial<SimParams>) => void;
  snapshot: SimSnapshot;
  activeScenario: ScenarioId | null;
  onSelectScenario: (id: ScenarioId) => void;
  explodeAmount: number;
  onExplodeChange: (value: number) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onStimulateSelected: () => void;
  onStimulateChannel: (neuronId: string) => void;
  onTriggerPattern: (pattern: 'AB' | 'BC' | 'trainA' | 'trainB') => void;
  onRunAutoTrain: () => void;
  onAdjustWeight: (synapseId: string, delta: number) => void;
  onCaptureScreenshot: () => void;
  onTogglePause: () => void;
  onReset: () => void;
  onResetWeights: () => void;
  onOpenGuide: (focusId?: string) => void;
  onStartCognitive: (id: CognitiveSimId) => void;
  onStopCognitive: () => void;
  onApplyClinical: (id: ClinicalProfileId) => void;
  povState: PovSnapshot;
  onStartPov: (routeId: PovRouteId) => void;
  onTogglePovPlay: () => void;
  onRestartPov: () => void;
  onPovSpeedChange: (speed: number) => void;
  onPovLoopToggle: () => void;
  onExitPov: () => void;
  cleftTelemetry: SynapticCleftTelemetry;
  onSelectNeurotransmitter: (id: NeurotransmitterId) => void;
  onTriggerBurst: () => void;
  onToggleReuptake: () => void;
}

const VIEW_TABS: { id: ViewMode; label: string; helpId: string }[] = [
  { id: 'rete', label: 'Cervello', helpId: 'view-rete' },
  { id: 'simulazioni', label: 'Storie', helpId: 'view-simulazioni' },
  { id: 'clinica', label: 'Salute', helpId: 'view-clinica' },
  { id: 'pov', label: 'Viaggio 3D', helpId: 'view-pov' },
  { id: 'neurone', label: 'Neurone', helpId: 'view-neurone' },
  { id: 'sinapsi', label: 'Sinapsi', helpId: 'view-sinapsi' },
  { id: 'apprendimento', label: 'Impara', helpId: 'view-apprendimento' },
];

const SCENARIO_HELP_IDS: Record<ScenarioId, string> = {
  alfa: 'scenario-alfa',
  cascata: 'scenario-cascata',
  inibizione: 'scenario-inibizione',
  demielinizzazione: 'scenario-demiel',
};

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  viewMode,
  onViewModeChange,
  params,
  onParamsChange,
  snapshot,
  activeScenario,
  onSelectScenario,
  explodeAmount,
  onExplodeChange,
  showLabels,
  onToggleLabels,
  autoRotate,
  onToggleAutoRotate,
  audioEnabled,
  onToggleAudio,
  onStimulateSelected,
  onStimulateChannel,
  onTriggerPattern,
  onRunAutoTrain,
  onAdjustWeight,
  onCaptureScreenshot,
  onTogglePause,
  onReset,
  onResetWeights,
  onOpenGuide,
  onStartCognitive,
  onStopCognitive,
  onApplyClinical,
  povState,
  onStartPov,
  onTogglePovPlay,
  onRestartPov,
  onPovSpeedChange,
  onPovLoopToggle,
  onExitPov,
  cleftTelemetry,
  onSelectNeurotransmitter,
  onTriggerBurst,
  onToggleReuptake,
}: ControlDockProps) {
  const [traceMode, setTraceMode] = useState<'osc' | 'raster'>('osc');
  const [activeHelpId, setActiveHelpId] = useState<string | null>(null);

  const selected =
    snapshot.neurons.find((n) => n.id === snapshot.selectedNeuronId) ?? snapshot.neurons[0];

  const featuredSynapses = snapshot.synapses.filter((s) => Boolean(s.learningLabel));
  const lastEvt = snapshot.recentLearningEvents[0];
  const goalPct = Math.round(snapshot.learningGoalProgress * 100);
  const activeCog = snapshot.activeCognitive;
  const activeClinical = CLINICAL_PROFILE_BY_ID[snapshot.activeClinicalId] ?? CLINICAL_PROFILE_BY_ID.baseline;
  const drugProfiles = CLINICAL_PROFILES.filter((p) => p.category === 'farmaco');
  const pathologyProfiles = CLINICAL_PROFILES.filter((p) => p.category === 'patologia');

  const currentHelpId = activeHelpId ?? VIEW_DEFAULT_HELP[viewMode];
  const currentHelp = EXPLANATION_BY_ID[currentHelpId] ?? EXPLANATION_BY_ID['view-rete'];

  const helpHandlers = (id: string) => ({
    onMouseEnter: () => setActiveHelpId(id),
    onFocus: () => setActiveHelpId(id),
    title: EXPLANATION_BY_ID[id]?.short,
  });

  return (
    <aside
      className={`fixed top-[68px] bottom-4 left-4 z-20 w-[min(292px,84vw)] flex transition-dock transition-transform duration-200 ease-out ${
        collapsed ? '-translate-x-[calc(100%+16px)]' : 'translate-x-0'
      }`}
      aria-label="Pannello controlli simulazione"
    >
      {/* Translucent Left Sidebar Surface (no backdrop-filter over WebGL for smooth performance) */}
      <div
        className="w-full h-full flex flex-col rounded-xl bg-[#070b12]/58 border border-slate-600/35 text-slate-100 overflow-hidden"
        onMouseLeave={() => setActiveHelpId(null)}
      >
        {/* Top Section: View Tabs */}
        <div className="px-3 pt-3 pb-2.5 border-b border-slate-700/35 shrink-0 space-y-2.5">
          <div
            className="flex flex-wrap gap-1"
            role="tablist"
            aria-label="Modalità di visualizzazione"
          >
            {VIEW_TABS.map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onViewModeChange(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? tab.id === 'pov'
                        ? 'bg-sky-500/24 text-sky-100 border border-sky-400/45'
                        : tab.id === 'clinica'
                          ? 'bg-rose-500/24 text-rose-100 border border-rose-400/45'
                          : tab.id === 'apprendimento' || tab.id === 'simulazioni'
                            ? 'bg-amber-500/24 text-amber-100 border border-amber-400/45'
                            : 'bg-slate-700/70 text-white border border-slate-500/40'
                      : 'text-slate-300/85 hover:text-white hover:bg-slate-800/45 border border-transparent'
                  }`}
                  {...helpHandlers(tab.helpId)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Primary Actions */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onStimulateSelected}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-500/92 hover:bg-amber-400 text-[#090d14] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              {...helpHandlers('action-stimola')}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Invia segnale</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onParamsChange({ ttxBlocked: !params.ttxBlocked })}
                className={`flex items-center justify-center px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap min-w-0 cursor-pointer ${
                  params.ttxBlocked
                    ? 'bg-rose-500/30 text-rose-100 border border-rose-400/50'
                    : 'bg-slate-800/55 text-slate-200 hover:text-white hover:bg-slate-700/65 border border-slate-700/40'
                }`}
                {...helpHandlers('action-ttx')}
              >
                <span className="truncate">
                  {params.ttxBlocked ? 'Impulsi bloccati' : 'Blocca impulsi'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGuide(currentHelpId)}
                className="flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-slate-800/55 hover:bg-slate-700/65 text-slate-200 hover:text-white text-[11px] font-medium border border-slate-700/40 transition-colors whitespace-nowrap min-w-0 cursor-pointer"
                aria-label="Come funziona"
                {...helpHandlers('action-guida')}
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Guida</span>
              </button>
            </div>
          </div>

          {/* Compact Icon Utility Row */}
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={onTogglePause}
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-slate-800/45 hover:bg-slate-700/60 text-slate-200 transition-colors cursor-pointer"
              aria-label={snapshot.paused ? 'Riprendi simulazione' : 'Metti in pausa'}
              {...helpHandlers('action-pausa')}
            >
              {snapshot.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleAutoRotate}
              className={`flex-1 flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                autoRotate
                  ? 'bg-slate-700/75 text-amber-300'
                  : 'bg-slate-800/45 text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
              aria-label="Attiva o disattiva rotazione camera"
              {...helpHandlers('action-orbita')}
            >
              <Rotate3d className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleLabels}
              className={`flex-1 flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                showLabels
                  ? 'bg-slate-700/75 text-amber-300'
                  : 'bg-slate-800/45 text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
              aria-label="Mostra o nascondi etichette 3D"
              {...helpHandlers('action-etichette')}
            >
              <Tag className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleAudio}
              className={`flex-1 flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                audioEnabled
                  ? 'bg-slate-700/75 text-amber-300'
                  : 'bg-slate-800/45 text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
              aria-label="Attiva o disattiva audio neurale"
              {...helpHandlers('action-audio')}
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onCaptureScreenshot}
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-slate-800/45 hover:bg-slate-700/60 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Salva immagine PNG"
              {...helpHandlers('action-cattura')}
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onReset}
              className="flex-1 flex items-center justify-center p-1.5 rounded-md bg-slate-800/45 hover:bg-slate-700/60 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Ripristina simulazione"
              {...helpHandlers('action-reset')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Middle Content tailored to active view mode */}
        <div className="flex-1 overflow-y-auto sidebar-scroll px-3 py-3 space-y-3">
          {viewMode === 'rete' && (
            <>
              <div className="space-y-1">
                <div
                  onMouseEnter={() => setActiveHelpId(traceMode === 'osc' ? 'trace-osc' : 'trace-raster')}
                >
                  {traceMode === 'osc' ? (
                    <Oscilloscope
                      samples={snapshot.oscilloscope}
                      thresholdMv={params.thresholdMv}
                      isInhibitory={selected?.type === 'inhibitory'}
                      label={selected?.shortLabel ?? 'Centrale'}
                      currentVoltage={selected?.voltage ?? -70}
                    />
                  ) : (
                    <SpikeRaster
                      events={snapshot.rasterEvents}
                      simTime={snapshot.simTime}
                      selectedNeuronId={snapshot.selectedNeuronId}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTraceMode('osc')}
                    className={`cursor-pointer ${
                      traceMode === 'osc' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-osc')}
                  >
                    Onda elettrica
                  </button>
                  <span className="text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => setTraceMode('raster')}
                    className={`cursor-pointer ${
                      traceMode === 'raster' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-raster')}
                  >
                    Attività recente
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 px-2 py-1.5 rounded-md bg-[#06090f]/45 border border-slate-700/35 text-[10px] text-slate-200">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-amber-400 shrink-0" />
                  <span>Attiva</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-teal-400 shrink-0" />
                  <span>Frena / calma</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-sky-400 shrink-0" />
                  <span>Risposta</span>
                </span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-700/35">
                <SliderField
                  label="Forza del segnale"
                  value={`${Math.round((params.stimulusCurrent / 2.4) * 100)}%`}
                  min={0}
                  max={2.4}
                  step={0.05}
                  numValue={params.stimulusCurrent}
                  onChange={(v) => onParamsChange({ stimulusCurrent: v })}
                  onHelp={() => setActiveHelpId('param-stimolo')}
                />
                <SliderField
                  label="Isolamento dei fili"
                  value={`${Math.round(params.myelination * 100)}%`}
                  sub={`${snapshot.conductionVelocity.toFixed(0)} m/s`}
                  min={0}
                  max={1}
                  step={0.02}
                  numValue={params.myelination}
                  onChange={(v) => onParamsChange({ myelination: v })}
                  onHelp={() => setActiveHelpId('param-mielina')}
                />
                <SliderField
                  label="Freno naturale"
                  value={`${Math.round(params.inhibitionGain * 100)}%`}
                  min={0}
                  max={1}
                  step={0.02}
                  numValue={params.inhibitionGain}
                  onChange={(v) => onParamsChange({ inhibitionGain: v })}
                  teal
                  onHelp={() => setActiveHelpId('param-gaba')}
                />
                <SliderField
                  label="Ritmo della scena"
                  value={`${params.speed.toFixed(2)}×`}
                  min={0.25}
                  max={1.5}
                  step={0.05}
                  numValue={params.speed}
                  onChange={(v) => onParamsChange({ speed: v })}
                  teal
                  onHelp={() => setActiveHelpId('param-velocita')}
                />
              </div>

              <div className="pt-2 border-t border-slate-700/35 space-y-1">
                <div className="text-[10px] text-slate-400 font-medium pb-0.5">
                  Modalità rapide
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {(Object.keys(SCENARIO_PRESETS) as ScenarioId[]).map((id) => {
                    const preset = SCENARIO_PRESETS[id];
                    const isActive = activeScenario === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectScenario(id)}
                        className={`px-2.5 py-1.5 text-left text-[11px] rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35 font-medium'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/45 border border-transparent'
                        }`}
                        {...helpHandlers(SCENARIO_HELP_IDS[id])}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {viewMode === 'simulazioni' && (
            <>
              <div className="space-y-1.5">
                {COGNITIVE_SCENARIOS.map((sc) => {
                  const isActive = activeCog?.id === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => onStartCognitive(sc.id)}
                      className={`w-full flex flex-col items-start text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-amber-500/20 border-amber-400/45 text-amber-100'
                          : 'bg-[#06090f]/45 border-slate-700/35 hover:border-slate-500/60 text-slate-200 hover:text-white'
                      }`}
                      {...helpHandlers(`cog-${sc.id}`)}
                    >
                      <span className="text-xs font-medium leading-tight">{sc.title}</span>
                      <span
                        className={`text-[10px] leading-snug mt-0.5 ${
                          isActive ? 'text-amber-200/85' : 'text-slate-400'
                        }`}
                      >
                        {sc.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2.5 border-t border-slate-700/35 space-y-2">
                {activeCog ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-amber-200 font-medium truncate">
                        {activeCog.title}
                      </span>
                      <span className="font-mono-tech text-slate-300 whitespace-nowrap shrink-0">
                        {activeCog.completed
                          ? 'Completata'
                          : `${activeCog.phaseIndex + 1}/${activeCog.phaseCount}`}
                      </span>
                    </div>
                    <div className="h-1 w-full rounded bg-slate-800/80 overflow-hidden">
                      <div
                        className={`h-full transition-transform duration-150 origin-left ${
                          activeCog.completed ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ transform: `scaleX(${Math.max(0.03, activeCog.progress)})` }}
                      />
                    </div>
                    <div className="text-xs font-medium text-white">{activeCog.phaseTitle}</div>
                    <p className="text-[11px] text-slate-200/90 leading-relaxed">
                      {activeCog.phaseDescription}
                    </p>
                    <SliderField
                      label="Ritmo della storia"
                      value={`${params.speed.toFixed(2)}×`}
                      min={0.25}
                      max={1.5}
                      step={0.05}
                      numValue={params.speed}
                      onChange={(v) => onParamsChange({ speed: v })}
                      teal
                      onHelp={() => setActiveHelpId('param-velocita')}
                    />
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onStartCognitive(activeCog.id)}
                        className="px-2.5 py-1 rounded bg-amber-500/90 hover:bg-amber-400 text-[#090d14] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Ripeti
                      </button>
                      <button
                        type="button"
                        onClick={onStopCognitive}
                        className="px-2.5 py-1 rounded bg-slate-800/65 hover:bg-slate-700/75 text-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Ferma
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenGuide(`cog-${activeCog.id}`)}
                        className="ml-auto text-[11px] text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Leggi di più
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-300/85 leading-relaxed">
                    Scegli una storia qui sopra per vedere passo dopo passo cosa succede nel cervello
                    quando impari una frase, ricordi qualcosa o ti concentri.
                  </p>
                )}
              </div>
            </>
          )}

          {viewMode === 'clinica' && (
            <>
              <div className="space-y-1">
                <div
                  onMouseEnter={() => setActiveHelpId(traceMode === 'osc' ? 'trace-osc' : 'trace-raster')}
                >
                  {traceMode === 'osc' ? (
                    <Oscilloscope
                      samples={snapshot.oscilloscope}
                      thresholdMv={params.thresholdMv}
                      isInhibitory={selected?.type === 'inhibitory'}
                      showOutputTrace
                      label={selected?.shortLabel ?? 'Centrale'}
                      currentVoltage={selected?.voltage ?? -70}
                    />
                  ) : (
                    <SpikeRaster
                      events={snapshot.rasterEvents}
                      simTime={snapshot.simTime}
                      selectedNeuronId={snapshot.selectedNeuronId}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTraceMode('osc')}
                    className={`cursor-pointer ${
                      traceMode === 'osc' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-osc')}
                  >
                    Onda elettrica
                  </button>
                  <span className="text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => setTraceMode('raster')}
                    className={`cursor-pointer ${
                      traceMode === 'raster' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-raster')}
                  >
                    Attività recente
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-700/35">
                <button
                  type="button"
                  onClick={() => onApplyClinical('baseline')}
                  className={`w-full px-2.5 py-1.5 rounded-md text-left text-[11px] font-medium transition-colors cursor-pointer border ${
                    activeClinical.id === 'baseline'
                      ? 'bg-slate-600/45 border-slate-400/50 text-white'
                      : 'bg-[#06090f]/45 border-slate-700/40 text-slate-300 hover:text-white hover:border-slate-500/55'
                  }`}
                  {...helpHandlers('clin-baseline')}
                >
                  Normale (cervello in equilibrio)
                </button>

                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-medium">Farmaci</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {drugProfiles.map((prof) => {
                      const isSelected = activeClinical.id === prof.id;
                      const activeClasses =
                        prof.accent === 'rose'
                          ? 'bg-rose-500/25 border-rose-400/50 text-rose-100'
                          : prof.accent === 'teal'
                            ? 'bg-teal-500/24 border-teal-400/45 text-teal-100'
                            : 'bg-amber-500/24 border-amber-400/45 text-amber-100';
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => onApplyClinical(prof.id)}
                          className={`px-2 py-1.5 rounded-md border text-left text-[11px] font-medium leading-tight transition-colors cursor-pointer ${
                            isSelected
                              ? activeClasses
                              : 'bg-[#06090f]/45 border-slate-700/35 text-slate-200 hover:text-white hover:border-slate-500/60'
                          }`}
                          {...helpHandlers(`clin-${prof.id}`)}
                        >
                          {prof.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-medium">Condizioni di salute</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {pathologyProfiles.map((prof) => {
                      const isSelected = activeClinical.id === prof.id;
                      const activeClasses =
                        prof.accent === 'rose'
                          ? 'bg-rose-500/25 border-rose-400/50 text-rose-100'
                          : 'bg-amber-500/24 border-amber-400/45 text-amber-100';
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => onApplyClinical(prof.id)}
                          className={`px-2 py-1.5 rounded-md border text-left text-[11px] font-medium leading-tight transition-colors cursor-pointer ${
                            isSelected
                              ? activeClasses
                              : 'bg-[#06090f]/45 border-slate-700/35 text-slate-200 hover:text-white hover:border-slate-500/60'
                          }`}
                          {...helpHandlers(`clin-${prof.id}`)}
                        >
                          {prof.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2.5 border-t border-slate-700/35">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-xs font-semibold leading-tight ${
                      activeClinical.accent === 'rose'
                        ? 'text-rose-200'
                        : activeClinical.accent === 'teal'
                          ? 'text-teal-200'
                          : activeClinical.accent === 'amber'
                            ? 'text-amber-200'
                            : 'text-slate-100'
                    }`}
                  >
                    {activeClinical.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenGuide(`clin-${activeClinical.id}`)}
                    className="text-[10px] text-amber-300 hover:text-amber-200 shrink-0 cursor-pointer"
                  >
                    Leggi di più
                  </button>
                </div>

                <p className="text-[11px] text-slate-200/90 leading-snug">
                  {activeClinical.summary}
                </p>

                <div className="grid grid-cols-3 gap-1.5 py-1.5 border-y border-slate-700/35 text-center">
                  <div>
                    <div className="text-[9px] text-slate-400">Forza passaggio</div>
                    <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                      {Math.round(snapshot.clinicalSynapticGain * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400">Capacità memoria</div>
                    <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                      {Math.round(snapshot.clinicalPlasticityMult * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400">Velocità</div>
                    <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                      {snapshot.conductionVelocity.toFixed(0)} m/s
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-[10px] leading-snug">
                  <div>
                    <span className="text-slate-400">Come agisce: </span>
                    <span className="text-slate-200/90">{activeClinical.mechanism}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Sui segnali: </span>
                    <span className="text-slate-200/90">{activeClinical.effectOnSpikes}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Sulla memoria: </span>
                    <span className="text-slate-200/90">{activeClinical.effectOnPlasticity}</span>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <div className="text-[10px] text-slate-400 font-medium">Prova dal vivo</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTriggerPattern('AB')}
                      className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-medium text-amber-100 transition-colors cursor-pointer"
                      {...helpHandlers('stdp-coppia-ab')}
                    >
                      Attiva il cervello
                    </button>
                    <button
                      type="button"
                      onClick={() => onStimulateChannel('n-a')}
                      className="px-2 py-1.5 rounded bg-slate-800/60 hover:bg-slate-700/70 border border-slate-700/45 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer"
                      {...helpHandlers('stdp-imp-a')}
                    >
                      Testa ricordo
                    </button>
                  </div>
                </div>

                <p className="text-[9px] text-slate-400/90 leading-snug pt-1 border-t border-slate-700/30">
                  Modello educativo semplificato: non sostituisce il parere di un medico.
                </p>
              </div>
            </>
          )}

          {viewMode === 'pov' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] text-slate-400 font-medium">Percorso del segnale</div>
                {POV_ROUTES.map((route) => {
                  const isActive = povState.routeId === route.id;
                  const activeStyle =
                    route.accent === 'teal'
                      ? 'bg-teal-500/20 border-teal-400/45 text-teal-100'
                      : 'bg-sky-500/20 border-sky-400/45 text-sky-100';
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => onStartPov(route.id)}
                      className={`w-full flex flex-col items-start text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? activeStyle
                          : 'bg-[#06090f]/45 border-slate-700/35 hover:border-slate-500/60 text-slate-200 hover:text-white'
                      }`}
                      {...helpHandlers(`pov-${route.id}`)}
                    >
                      <span className="text-xs font-medium leading-tight">{route.title}</span>
                      <span
                        className={`text-[10px] leading-snug mt-0.5 ${
                          isActive ? 'text-slate-200/85' : 'text-slate-400'
                        }`}
                      >
                        {route.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 pt-2.5 border-t border-slate-700/35">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-medium truncate ${
                      povState.synapseType === 'inhibitory' ? 'text-teal-200' : 'text-amber-200'
                    }`}
                  >
                    {povState.segmentLabel}
                  </span>
                  <span className="font-mono-tech text-slate-300 whitespace-nowrap shrink-0">
                    {povState.completed
                      ? 'Arrivo'
                      : `Tappa ${povState.segmentIndex + 1}/${povState.segmentCount}`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded bg-slate-800/80 overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-100 origin-left ${
                      povState.synapseType === 'inhibitory' ? 'bg-teal-400' : 'bg-sky-400'
                    }`}
                    style={{ transform: `scaleX(${Math.max(0.03, povState.totalProgress)})` }}
                  />
                </div>
                <div className="text-xs font-medium text-white leading-tight">
                  {povState.stageTitle}
                </div>
                <p className="text-[11px] text-slate-200/90 leading-relaxed">
                  {povState.stageDescription ||
                    'Viaggia accanto all’impulso mentre corre lungo i fili del cervello e salta tra un neurone e l’altro.'}
                </p>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={onTogglePovPlay}
                    className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-sky-500/90 hover:bg-sky-400 text-[#071018] text-[11px] font-semibold transition-colors cursor-pointer"
                    {...helpHandlers('pov-controls')}
                  >
                    {povState.playing && !povState.completed ? (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>Pausa</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" />
                        <span>{povState.completed ? 'Ripeti' : 'Riprendi'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onRestartPov}
                    className="px-2.5 py-1.5 rounded bg-slate-800/60 hover:bg-slate-700/75 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer"
                    aria-label="Riavvia viaggio"
                    {...helpHandlers('pov-controls')}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onExitPov}
                    className="px-2.5 py-1.5 rounded bg-slate-800/60 hover:bg-slate-700/75 text-slate-200 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    {...helpHandlers('pov-controls')}
                  >
                    Esci
                  </button>
                </div>

                <SliderField
                  label="Velocità del viaggio"
                  value={`${povState.speed.toFixed(2)}×`}
                  min={0.2}
                  max={1.25}
                  step={0.05}
                  numValue={povState.speed}
                  onChange={onPovSpeedChange}
                  teal
                  onHelp={() => setActiveHelpId('pov-controls')}
                />

                <label
                  className="flex items-center gap-1.5 text-[11px] text-slate-200 cursor-pointer select-none"
                  {...helpHandlers('pov-controls')}
                >
                  <input
                    type="checkbox"
                    checked={povState.loop}
                    onChange={onPovLoopToggle}
                    className="accent-sky-400"
                  />
                  <span>Ricomincia da solo alla fine</span>
                </label>
              </div>

              <div className="pt-2 border-t border-slate-700/35" onMouseEnter={() => setActiveHelpId('trace-osc')}>
                <Oscilloscope
                  samples={snapshot.oscilloscope}
                  thresholdMv={params.thresholdMv}
                  isInhibitory={selected?.type === 'inhibitory'}
                  label={selected?.shortLabel ?? 'Centrale'}
                  currentVoltage={selected?.voltage ?? -70}
                />
              </div>
            </>
          )}

          {viewMode === 'neurone' && (
            <>
              <div onMouseEnter={() => setActiveHelpId('trace-osc')}>
                <Oscilloscope
                  samples={snapshot.oscilloscope}
                  thresholdMv={params.thresholdMv}
                  isInhibitory={selected?.type === 'inhibitory'}
                  label={selected?.shortLabel ?? 'Centrale'}
                  currentVoltage={selected?.voltage ?? -70}
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-700/35">
                <SliderField
                  label="Apri l’interno"
                  value={`${Math.round(explodeAmount * 100)}%`}
                  min={0}
                  max={1}
                  step={0.01}
                  numValue={explodeAmount}
                  onChange={onExplodeChange}
                  onHelp={() => setActiveHelpId('param-esplodi')}
                />
                <SliderField
                  label="Sensibilità allo scatto"
                  value={`${params.thresholdMv} mV`}
                  min={-62}
                  max={-45}
                  step={1}
                  numValue={params.thresholdMv}
                  onChange={(v) => onParamsChange({ thresholdMv: v })}
                  onHelp={() => setActiveHelpId('param-soglia')}
                />
                <SliderField
                  label="Forza del segnale"
                  value={`${Math.round((params.stimulusCurrent / 2.4) * 100)}%`}
                  min={0}
                  max={2.4}
                  step={0.05}
                  numValue={params.stimulusCurrent}
                  onChange={(v) => onParamsChange({ stimulusCurrent: v })}
                  onHelp={() => setActiveHelpId('param-stimolo')}
                />
              </div>

              <div
                className="space-y-1.5 pt-2.5 border-t border-slate-700/35"
                onMouseEnter={() => setActiveHelpId('ion-bars')}
              >
                <div className="text-[10px] text-slate-400 font-medium">Cosa scorre dentro</div>
                <IonBar label="Carica che entra (Na⁺)" value={selected?.gNa ?? 0} color="bg-amber-400" />
                <IonBar label="Carica che esce (K⁺)" value={selected?.gK ?? 0} color="bg-sky-400" />
                <IonBar label="Segnale chimico (Ca²⁺)" value={selected?.calcium ?? 0} color="bg-teal-400" />
              </div>
            </>
          )}

          {viewMode === 'sinapsi' && (() => {
            const nt = NEUROTRANSMITTER_BY_ID[cleftTelemetry.neurotransmitterId];
            return (
              <>
                <div className="space-y-1.5">
                  <div className="text-[10px] text-slate-400 font-medium">Messaggero chimico</div>
                  <div className="grid grid-cols-3 gap-1">
                    {NEUROTRANSMITTERS.map((item) => {
                      const active = item.id === cleftTelemetry.neurotransmitterId;
                      const activeStyle =
                        item.id === 'serotonina'
                          ? 'bg-purple-500/24 border-purple-400/50 text-purple-100'
                          : item.id === 'dopamina'
                            ? 'bg-sky-500/24 border-sky-400/50 text-sky-100'
                            : 'bg-amber-500/24 border-amber-400/50 text-amber-100';
                      const swatch =
                        item.id === 'serotonina'
                          ? 'bg-purple-400'
                          : item.id === 'dopamina'
                            ? 'bg-sky-400'
                            : 'bg-amber-400';
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectNeurotransmitter(item.id)}
                          className={`flex flex-col items-start gap-1 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                            active
                              ? activeStyle
                              : 'bg-[#06090f]/45 border-slate-700/35 text-slate-300 hover:text-white hover:border-slate-500/60'
                          }`}
                          {...helpHandlers(`nt-${item.id}`)}
                        >
                          <span className="flex items-center gap-1.5 text-[10px] font-semibold leading-none">
                            <span className={`w-2 h-2 rounded-sm ${swatch} shrink-0`} />
                            <span className="truncate">{item.shortLabel}</span>
                          </span>
                          <span className="text-[9px] text-slate-200/80 truncate w-full leading-none">
                            {item.formula}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-700/35">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{nt.label}</span>
                    <span className="text-[10px] text-slate-400">{nt.kind}</span>
                  </div>
                  <p className="text-[10px] text-slate-200/90 leading-snug">{nt.summary}</p>
                  <div
                    className="grid grid-cols-3 gap-1.5 py-1.5 border-y border-slate-700/35 text-center"
                    onMouseEnter={() => setActiveHelpId('nt-telemetry')}
                  >
                    <div>
                      <div className="text-[9px] text-slate-400">Porte aperte</div>
                      <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                        {cleftTelemetry.boundReceptors}/{cleftTelemetry.totalReceptors}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400">Nello spazio</div>
                      <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                        {cleftTelemetry.cleftConcentration}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400">Bolle aperte</div>
                      <div className="font-mono-tech text-[11px] font-semibold text-slate-100">
                        {cleftTelemetry.totalFused}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-0.5 text-[10px] leading-snug">
                    <div>
                      <span className="text-slate-400">Porte d’ingresso: </span>
                      <span className="text-slate-200">{nt.receptorLabel}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Pulizia: </span>
                      <span className="text-slate-200">{nt.transporterLabel}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Effetto: </span>
                      <span className="text-slate-200">{nt.ionLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onTriggerBurst}
                    className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-amber-500/90 hover:bg-amber-400 text-[#090d14] text-[11px] font-semibold transition-colors cursor-pointer"
                    {...helpHandlers('nt-release')}
                  >
                    <Zap className="w-3 h-3" />
                    <span>Rilascia raffica</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleReuptake}
                    className={`px-2 py-1.5 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                      cleftTelemetry.reuptakeBlocked
                        ? 'bg-rose-500/28 border-rose-400/50 text-rose-100'
                        : 'bg-slate-800/55 border-slate-700/45 text-slate-200 hover:text-white hover:bg-slate-700/65'
                    }`}
                    {...helpHandlers('nt-reuptake')}
                  >
                    {cleftTelemetry.reuptakeBlocked ? 'Riciclo bloccato' : 'Blocca riciclo'}
                  </button>
                </div>

                <div onMouseEnter={() => setActiveHelpId('trace-osc')} className="pt-2 border-t border-slate-700/35">
                  <Oscilloscope
                    samples={snapshot.oscilloscope}
                    thresholdMv={params.thresholdMv}
                    isInhibitory={false}
                    label="Centrale → Risposta"
                    currentVoltage={selected?.voltage ?? -70}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-700/35">
                  <SliderField
                    label="Frequenza messaggi"
                    value={`${Math.round((params.stimulusCurrent / 2.4) * 100)}%`}
                    min={0}
                    max={2.4}
                    step={0.05}
                    numValue={params.stimulusCurrent}
                    onChange={(v) => onParamsChange({ stimulusCurrent: v })}
                    onHelp={() => setActiveHelpId('param-stimolo')}
                  />
                  <SliderField
                    label="Isolamento del filo"
                    value={`${Math.round(params.myelination * 100)}%`}
                    sub={`${snapshot.conductionVelocity.toFixed(0)} m/s`}
                    min={0}
                    max={1}
                    step={0.02}
                    numValue={params.myelination}
                    onChange={(v) => onParamsChange({ myelination: v })}
                    onHelp={() => setActiveHelpId('param-mielina')}
                  />
                  <SliderField
                    label="Ritmo della scena"
                    value={`${params.speed.toFixed(2)}×`}
                    min={0.25}
                    max={2.0}
                    step={0.05}
                    numValue={params.speed}
                    onChange={(v) => onParamsChange({ speed: v })}
                    teal
                    onHelp={() => setActiveHelpId('param-velocita')}
                  />
                </div>
              </>
            );
          })()}

          {viewMode === 'apprendimento' && (
            <>
              <div className="space-y-1">
                <div
                  onMouseEnter={() => setActiveHelpId(traceMode === 'osc' ? 'trace-osc' : 'trace-raster')}
                >
                  {traceMode === 'osc' ? (
                    <Oscilloscope
                      samples={snapshot.oscilloscope}
                      thresholdMv={params.thresholdMv}
                      isInhibitory={false}
                      showOutputTrace
                      label={selected?.shortLabel ?? 'Centrale'}
                      currentVoltage={selected?.voltage ?? -70}
                    />
                  ) : (
                    <SpikeRaster
                      events={snapshot.rasterEvents}
                      simTime={snapshot.simTime}
                      selectedNeuronId={snapshot.selectedNeuronId}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTraceMode('osc')}
                    className={`cursor-pointer ${
                      traceMode === 'osc' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-osc')}
                  >
                    Onda elettrica
                  </button>
                  <span className="text-slate-600">·</span>
                  <button
                    type="button"
                    onClick={() => setTraceMode('raster')}
                    className={`cursor-pointer ${
                      traceMode === 'raster' ? 'text-amber-300 font-medium' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    {...helpHandlers('trace-raster')}
                  >
                    Attività recente
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-700/35">
                <button
                  type="button"
                  onClick={() => onStimulateChannel('n-a')}
                  className="px-2 py-1.5 rounded bg-slate-800/55 hover:bg-amber-500/25 border border-slate-700/50 hover:border-amber-400/50 text-[11px] font-medium text-amber-200 transition-colors cursor-pointer"
                  {...helpHandlers('stdp-imp-a')}
                >
                  Invia A
                </button>
                <button
                  type="button"
                  onClick={() => onStimulateChannel('n-b')}
                  className="px-2 py-1.5 rounded bg-slate-800/55 hover:bg-amber-500/25 border border-slate-700/50 hover:border-amber-400/50 text-[11px] font-medium text-amber-200 transition-colors cursor-pointer"
                  {...helpHandlers('stdp-imp-b')}
                >
                  Invia B
                </button>
                <button
                  type="button"
                  onClick={() => onStimulateChannel('n-c')}
                  className="px-2 py-1.5 rounded bg-slate-800/55 hover:bg-teal-500/20 border border-slate-700/50 hover:border-teal-400/50 text-[11px] font-medium text-teal-200 transition-colors cursor-pointer"
                  {...helpHandlers('stdp-imp-c')}
                >
                  Invia C
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerPattern('AB')}
                  className="px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-medium text-amber-100 transition-colors cursor-pointer"
                  {...helpHandlers('stdp-coppia-ab')}
                >
                  A poi B
                </button>
                <button
                  type="button"
                  onClick={onRunAutoTrain}
                  className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-amber-500/90 hover:bg-amber-400 text-[#090d14] text-[11px] font-semibold transition-colors cursor-pointer"
                  {...helpHandlers('stdp-auto')}
                >
                  <Repeat className="w-3 h-3" />
                  <span>{snapshot.isAutoTraining ? 'In corso…' : 'Allena da solo'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetWeights}
                  className="px-2 py-1.5 rounded text-[11px] text-slate-300 hover:text-white bg-slate-800/45 hover:bg-slate-700/60 transition-colors cursor-pointer"
                  {...helpHandlers('stdp-reset-pesi')}
                >
                  Ricomincia
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-700/35">
                <SliderField
                  label="Rapidità memoria"
                  value={`${Math.round((params.learningRate / 0.5) * 100)}%`}
                  min={0.05}
                  max={0.5}
                  step={0.01}
                  numValue={params.learningRate}
                  onChange={(v) => onParamsChange({ learningRate: v })}
                  onHelp={() => setActiveHelpId('stdp-eta')}
                />
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <label
                    className="flex items-center gap-1.5 text-slate-200 cursor-pointer select-none whitespace-nowrap"
                    {...helpHandlers('stdp-toggle')}
                  >
                    <input
                      type="checkbox"
                      checked={params.learningEnabled}
                      onChange={(e) => onParamsChange({ learningEnabled: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Impara da solo</span>
                  </label>
                  <label
                    className="flex items-center gap-1.5 text-slate-200 cursor-pointer select-none whitespace-nowrap"
                    {...helpHandlers('stdp-spontaneo')}
                  >
                    <input
                      type="checkbox"
                      checked={params.spontaneous}
                      onChange={(e) => onParamsChange({ spontaneous: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Attività di fondo</span>
                  </label>
                </div>
                {lastEvt && (
                  <div
                    className={`font-mono-tech text-[10px] ${
                      lastEvt.kind === 'LTP' ? 'text-amber-300' : 'text-sky-300'
                    }`}
                  >
                    {lastEvt.kind === 'LTP' ? '▲ Rafforzato' : '▼ Indebolito'} {lastEvt.label}{' '}
                    {lastEvt.delta >= 0 ? `+${lastEvt.delta.toFixed(2)}` : lastEvt.delta.toFixed(2)}
                  </div>
                )}
              </div>

              <div
                className="space-y-1.5 pt-2 border-t border-slate-700/35"
                onMouseEnter={() => setActiveHelpId('stdp-goal')}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-slate-300">Collegamento A → Risposta</span>
                  <span
                    className={`font-mono-tech font-medium ${
                      goalPct >= 100 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {goalPct >= 100 ? '✓ Imparato!' : `${goalPct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded bg-slate-800/80 overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-150 origin-left ${
                      goalPct >= 100 ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                    style={{ transform: `scaleX(${Math.max(0.03, snapshot.learningGoalProgress)})` }}
                  />
                </div>
                {snapshot.outputActivation.map((out) => (
                  <div key={out.id} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-300 truncate">{out.label}</span>
                      <span className="font-mono-tech text-slate-200">{out.rate.toFixed(1)} Hz</span>
                    </div>
                    <div className="h-1 w-full rounded bg-slate-800/75 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-transform duration-100 origin-left"
                        style={{
                          transform: `scaleX(${Math.max(0.03, Math.min(1, out.glow * 0.65 + out.rate / 14))})`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div
                className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/35"
                onMouseEnter={() => setActiveHelpId('stdp-weights')}
              >
                {featuredSynapses.map((syn) => {
                  const ratio = syn.weight / syn.baseWeight;
                  const pct = Math.min(1, syn.weight / 2.2);
                  const isInh = syn.type === 'inhibitory';
                  const deltaActive = syn.deltaFlash > 0.08;
                  return (
                    <div key={syn.id} className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="text-slate-200 truncate">{syn.learningLabel}</span>
                        <span
                          className={`font-mono-tech shrink-0 ${
                            deltaActive
                              ? syn.lastDelta >= 0
                                ? 'text-amber-300'
                                : 'text-sky-300'
                              : 'text-slate-300'
                          }`}
                        >
                          {syn.weight.toFixed(2)}
                        </span>
                      </div>
                      <div className="relative h-1.5 rounded bg-slate-800/80 overflow-hidden">
                        <div
                          className={`h-full transition-transform duration-150 origin-left ${
                            deltaActive && syn.lastDelta < 0
                              ? 'bg-sky-400'
                              : isInh
                                ? 'bg-teal-400'
                                : 'bg-amber-400'
                          }`}
                          style={{ transform: `scaleX(${Math.max(0.04, pct)})` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-mono-tech text-slate-400">
                        <span>
                          {ratio >= 1 ? `+${Math.round((ratio - 1) * 100)}%` : `${Math.round((ratio - 1) * 100)}%`}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onAdjustWeight(syn.id, -0.15)}
                            className="w-4 h-3.5 rounded bg-slate-800/75 hover:bg-sky-500/30 text-slate-200 leading-none cursor-pointer"
                            title="Indebolisci collegamento"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdjustWeight(syn.id, 0.15)}
                            className="w-4 h-3.5 rounded bg-slate-800/75 hover:bg-amber-500/30 text-slate-200 leading-none cursor-pointer"
                            title="Rinforza collegamento"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Bottom Contextual Explanation Strip */}
        <div className="px-3 py-2 border-t border-slate-700/35 bg-[#05080e]/45 shrink-0 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="text-slate-100 font-medium truncate">{currentHelp.label}</span>
            <button
              type="button"
              onClick={() => onOpenGuide(currentHelp.id)}
              className="text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Leggi di più
            </button>
          </div>
          <p className="text-[10px] text-slate-300/85 leading-snug line-clamp-2">
            {currentHelp.short}
          </p>
        </div>
      </div>

      {/* Edge Collapse / Expand Tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="self-start mt-3 -mr-7 w-7 h-10 flex items-center justify-center rounded-r-lg bg-[#070b12]/65 hover:bg-[#0b1220]/85 border border-l-0 border-slate-600/40 text-slate-200 hover:text-white transition-colors cursor-pointer"
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Mostra menu' : 'Nascondi menu'}
        {...helpHandlers('action-nascondi')}
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
}

function IonBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-200">{label}</span>
        <span className="font-mono-tech text-slate-200">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-1.5 w-full rounded bg-slate-800/75 overflow-hidden">
        <div
          className={`h-full ${color} transition-transform duration-75 origin-left`}
          style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, value))})` }}
        />
      </div>
    </div>
  );
}

interface SliderFieldProps {
  label: string;
  value: string;
  sub?: string;
  min: number;
  max: number;
  step: number;
  numValue: number;
  onChange: (value: number) => void;
  teal?: boolean;
  onHelp?: () => void;
}

function SliderField({
  label,
  value,
  sub,
  min,
  max,
  step,
  numValue,
  onChange,
  teal = false,
  onHelp,
}: SliderFieldProps) {
  return (
    <label className="flex flex-col gap-0.5 min-w-0" onMouseEnter={onHelp} onFocus={onHelp}>
      <div className="flex items-baseline justify-between gap-2 text-[11px] leading-none">
        <span className="text-slate-200 truncate">{label}</span>
        <span className="font-mono-tech text-slate-100 whitespace-nowrap shrink-0">
          {value}
          {sub ? <span className="text-slate-400 ml-1">{sub}</span> : null}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={numValue}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`bio-slider ${teal ? 'bio-slider-teal' : ''}`}
      />
    </label>
  );
}
