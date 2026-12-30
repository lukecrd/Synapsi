export type NeuronType = 'excitatory' | 'inhibitory';
export type NeuronRole = 'input' | 'hidden' | 'output' | 'interneuron';

export type ViewMode =
  | 'rete'
  | 'neurone'
  | 'sinapsi'
  | 'apprendimento'
  | 'simulazioni'
  | 'clinica'
  | 'pov';

export type PovRouteId =
  | 'visiva_memoria'
  | 'sensoriale_corticale'
  | 'uditiva_motoria'
  | 'cervelletto_moto';

export type PovStageKind = 'soma_partenza' | 'assone' | 'nodo' | 'sinapsi' | 'soma_arrivo';

export interface PovSnapshot {
  active: boolean;
  routeId: PovRouteId;
  routeTitle: string;
  segmentIndex: number;
  segmentCount: number;
  segmentLabel: string;
  fromId: string;
  toId: string;
  synapseId: string;
  synapseType: NeuronType;
  stageKind: PovStageKind;
  stageTitle: string;
  stageDescription: string;
  segmentProgress: number;
  totalProgress: number;
  playing: boolean;
  loop: boolean;
  speed: number;
  completed: boolean;
}

export type NeurotransmitterId = 'glutammato' | 'dopamina' | 'serotonina';

export interface SynapticCleftTelemetry {
  neurotransmitterId: NeurotransmitterId;
  boundReceptors: number;
  totalReceptors: number;
  cleftConcentration: number;
  vesiclesFusing: number;
  totalFused: number;
  reuptakeBlocked: boolean;
}

export type ScenarioId = 'alfa' | 'cascata' | 'inibizione' | 'demielinizzazione';

export type ClinicalProfileId =
  | 'baseline'
  | 'ssri'
  | 'na_blocker'
  | 'benzodiazepina'
  | 'nmda_blocker'
  | 'epilessia'
  | 'alzheimer'
  | 'sclerosi_multipla'
  | 'parkinson';

export type CognitiveSimId =
  | 'frase'
  | 'ricordo'
  | 'sonno'
  | 'attenzione'
  | 'riflesso'
  | 'oblio'
  | 'equilibrio';

export type PhaseState = 'riposo' | 'depolarizzazione' | 'picco' | 'ripolarizzazione' | 'refrattario';

export interface NeuronConfig {
  id: string;
  label: string;
  shortLabel: string;
  morphology: string;
  type: NeuronType;
  role: NeuronRole;
  position: [number, number, number];
  somaScale: number;
  dendriteSeed: number;
  inputChannel?: 'A' | 'B' | 'C';
  outputLabel?: string;
}

export interface NeuronState extends NeuronConfig {
  /** Membrane potential in mV (-85 to +40) */
  voltage: number;
  /** Phase time for active action potential waveform (0 = resting/subthreshold) */
  spikeTime: number;
  /** Whether currently in active AP spike (>0) */
  isFiring: boolean;
  /** Current refractory timer in seconds */
  refractoryLeft: number;
  /** Normalized visual excitation [0, 1] for smooth shader/emissive glow */
  glow: number;
  /** Human-readable physiological phase */
  phase: PhaseState;
  /** Total spikes emitted since reset */
  spikeCount: number;
  /** Simulation time of most recent spike (-999 if never) */
  lastSpikeTime: number;
  /** Rolling spike rate (Hz, smoothed) */
  firingRate: number;
  /** Incoming excitatory/inhibitory pulse trace for visual soma ripple */
  synapticFlash: number;
  synapticFlashSign: number;
  /** Normalized voltage-gated Na+ conductance [0..1] */
  gNa: number;
  /** Normalized voltage-gated K+ conductance [0..1] */
  gK: number;
  /** Intracellular calcium indicator [0..1] decaying slowly after each spike */
  calcium: number;
}

export interface SynapseConfig {
  id: string;
  from: string;
  to: string;
  type: NeuronType;
  /** Initial baseline weight (0.4 to 1.4) */
  baseWeight: number;
  /** Whether this synapse is myelinated (saltatory conduction) */
  myelinated: boolean;
  /** Focal synapse showcased in macro view */
  isFocal?: boolean;
  /** Featured in the compact learning weight monitor */
  learningLabel?: string;
}

export interface SynapseState extends SynapseConfig {
  /** Current adaptive synaptic weight (0.15 to 2.20) */
  weight: number;
  /** Most recent weight change (LTP > 0, LTD < 0) */
  lastDelta: number;
  /** Visual decay timer for LTP/LTD highlight (0 to 1) */
  deltaFlash: number;
  /** Count of LTP / LTD updates on this synapse */
  ltpCount: number;
  ltdCount: number;
  /** Time of last presynaptic arrival at target terminal */
  lastArrivalTime: number;
}

export interface TravelingPulse {
  id: number;
  synapseId: string;
  from: string;
  to: string;
  type: NeuronType;
  /** Normalized progress along axon [0, 1] */
  progress: number;
  /** Normalized effective weight carrying signal */
  weight: number;
  /** Effective speed multiplier (driven by myelin) */
  speed: number;
  /** Current saltatory node highlight index */
  lastNodeIndex: number;
  /** Visual burst once it crosses the synaptic cleft */
  delivered: boolean;
}

export interface SimParams {
  /** Continuous stimulus current injected into selected neuron (0 - 2.5 nA) */
  stimulusCurrent: number;
  /** Threshold voltage in mV (-62 to -45) */
  thresholdMv: number;
  /** Myelination factor (0 = unmyelinated, 1 = fully myelinated) */
  myelination: number;
  /** GABAergic inhibition strength (0 to 1) */
  inhibitionGain: number;
  /** Time scale multiplier */
  speed: number;
  /** Enable spontaneous background cortical oscillation */
  spontaneous: boolean;
  /** Enable STDP Hebbian learning adaptation */
  learningEnabled: boolean;
  /** STDP learning rate eta (0.05 to 0.5) */
  learningRate: number;
  /** Block voltage-gated Na+ channels (TTX simulation) */
  ttxBlocked: boolean;
}

export interface ProjectedLabel {
  id: string;
  title: string;
  detail: string;
  x: number;
  y: number;
  anchorX?: number;
  anchorY?: number;
  visible: boolean;
  accent?: 'amber' | 'teal' | 'slate';
}

export interface OscSample {
  t: number;
  v: number;
  vOut?: number;
}

export interface RasterSpike {
  neuronId: string;
  time: number;
  isInhibitory: boolean;
}

export interface LearningEvent {
  id: number;
  synapseId: string;
  label: string;
  delta: number;
  weight: number;
  kind: 'LTP' | 'LTD';
  time: number;
}

export interface ActiveCognitiveState {
  id: CognitiveSimId;
  title: string;
  phaseIndex: number;
  phaseCount: number;
  phaseTitle: string;
  phaseDescription: string;
  progress: number;
  completed: boolean;
}

export interface SimSnapshot {
  simTime: number;
  paused: boolean;
  selectedNeuronId: string;
  neurons: NeuronState[];
  synapses: SynapseState[];
  totalSpikes: number;
  activePulses: number;
  oscilloscope: OscSample[];
  rasterEvents: RasterSpike[];
  conductionVelocity: number;
  /** Output layer response strength [0..1] for learning feedback */
  outputActivation: { id: string; label: string; glow: number; spikeCount: number; rate: number }[];
  recentLearningEvents: LearningEvent[];
  meanWeightRatio: number;
  /** Progress [0..1] toward strengthening the A -> N-01 -> Out-1 pathway */
  learningGoalProgress: number;
  isAutoTraining: boolean;
  activeCognitive: ActiveCognitiveState | null;
  activeClinicalId: ClinicalProfileId;
  clinicalSynapticGain: number;
  clinicalPlasticityMult: number;
}
