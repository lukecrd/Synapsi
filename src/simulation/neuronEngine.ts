import { CLINICAL_PROFILE_BY_ID } from './clinicalProfiles';
import { COGNITIVE_SCENARIO_BY_ID } from './cognitiveScenarios';
import {
  ActiveCognitiveState,
  ClinicalProfileId,
  CognitiveSimId,
  LearningEvent,
  NeuronConfig,
  NeuronState,
  OscSample,
  PhaseState,
  RasterSpike,
  ScenarioId,
  SimParams,
  SimSnapshot,
  SynapseConfig,
  SynapseState,
  TravelingPulse,
} from './types';

export const RESTING_MV = -70;
export const PEAK_MV = 38;
export const HYPERPOL_MV = -82;
export const SPIKE_DURATION = 0.42; // slower visual biological timescale (s)
export const REFRACTORY_DURATION = 0.52;
export const MIN_WEIGHT = 0.15;
export const MAX_WEIGHT = 2.2;

/**
 * Carefully composed 3D cortical microcircuit:
 * Input Layer (left, x ≈ -11) -> Hidden/Associative Layer (center, x ≈ 0) -> Output Layer (right, x ≈ +11)
 * Plus two GABAergic inhibitory interneurons stabilizing lateral excitation.
 */
export const NEURON_CONFIGS: NeuronConfig[] = [
  // Input Layer
  {
    id: 'n-a',
    label: 'Sensore A · Vista e tatto',
    shortLabel: 'Senso A',
    morphology: 'Neurone di ingresso',
    type: 'excitatory',
    role: 'input',
    position: [-17.8, 5.6, -2.4],
    somaScale: 1.05,
    dendriteSeed: 101,
    inputChannel: 'A',
  },
  {
    id: 'n-b',
    label: 'Sensore B · Contesto',
    shortLabel: 'Senso B',
    morphology: 'Neurone di ingresso',
    type: 'excitatory',
    role: 'input',
    position: [-18.6, -0.6, 3.6],
    somaScale: 1.08,
    dendriteSeed: 202,
    inputChannel: 'B',
  },
  {
    id: 'n-c',
    label: 'Sensore C · Distrazione / Suoni',
    shortLabel: 'Senso C',
    morphology: 'Neurone di ingresso',
    type: 'excitatory',
    role: 'input',
    position: [-16.8, -6.8, -3.6],
    somaScale: 1.0,
    dendriteSeed: 303,
    inputChannel: 'C',
  },

  {
    id: 'n-d1',
    label: 'Vista · Occhi e immagini',
    shortLabel: 'Vista',
    morphology: 'Neurone visivo',
    type: 'excitatory',
    role: 'input',
    position: [-22.6, 10.6, -5.2],
    somaScale: 1.0,
    dendriteSeed: 1111,
    inputChannel: 'A',
  },
  {
    id: 'n-v1',
    label: 'Udito · Suoni e voci',
    shortLabel: 'Udito',
    morphology: 'Neurone uditivo',
    type: 'excitatory',
    role: 'input',
    position: [-21.4, -10.4, 4.4],
    somaScale: 0.98,
    dendriteSeed: 1212,
    inputChannel: 'C',
  },

  // Primary Hero Hidden Layer
  {
    id: 'n-hero',
    label: 'Neurone centrale · Incrocio principale',
    shortLabel: 'Centrale',
    morphology: 'Neurone principale',
    type: 'excitatory',
    role: 'hidden',
    position: [0.0, 1.0, 0.5],
    somaScale: 1.42,
    dendriteSeed: 404,
  },
  {
    id: 'n-h2',
    label: 'Collegamento superiore',
    shortLabel: 'Idee 1',
    morphology: 'Neurone di collegamento',
    type: 'excitatory',
    role: 'hidden',
    position: [1.4, 7.6, -4.8],
    somaScale: 1.02,
    dendriteSeed: 505,
  },
  {
    id: 'n-h3',
    label: 'Collegamento inferiore',
    shortLabel: 'Idee 2',
    morphology: 'Neurone di collegamento',
    type: 'excitatory',
    role: 'hidden',
    position: [-3.2, -9.2, -5.8],
    somaScale: 0.98,
    dendriteSeed: 1313,
  },
  {
    id: 'n-h4',
    label: 'Attenzione e decisioni',
    shortLabel: 'Scelte',
    morphology: 'Neurone frontale',
    type: 'excitatory',
    role: 'hidden',
    position: [8.6, 8.8, 3.8],
    somaScale: 1.04,
    dendriteSeed: 1414,
  },
  {
    id: 'n-inh1',
    label: 'Freno naturale 1 (calma i segnali)',
    shortLabel: 'Freno 1',
    morphology: 'Neurone calmante',
    type: 'inhibitory',
    role: 'interneuron',
    position: [2.5, -6.4, 4.4],
    somaScale: 0.98,
    dendriteSeed: 606,
  },
  {
    id: 'n-inh2',
    label: 'Freno naturale 2 (filtra le idee)',
    shortLabel: 'Freno 2',
    morphology: 'Neurone calmante',
    type: 'inhibitory',
    role: 'interneuron',
    position: [-5.2, 8.2, 5.4],
    somaScale: 0.92,
    dendriteSeed: 707,
  },
  {
    id: 'n-inh3',
    label: 'Freno naturale 3 (regola i riflessi)',
    shortLabel: 'Freno 3',
    morphology: 'Neurone calmante',
    type: 'inhibitory',
    role: 'interneuron',
    position: [9.8, -8.2, -4.0],
    somaScale: 0.9,
    dendriteSeed: 1515,
  },

  // Output Layer
  {
    id: 'n-out1',
    label: 'Risposta mentale · Comprensione',
    shortLabel: 'Risposta',
    morphology: 'Neurone di uscita',
    type: 'excitatory',
    role: 'output',
    position: [18.2, 3.8, -1.2],
    somaScale: 1.15,
    dendriteSeed: 808,
    outputLabel: 'Risposta mentale',
  },
  {
    id: 'n-out2',
    label: 'Movimento · Azione del corpo',
    shortLabel: 'Movimento',
    morphology: 'Neurone motorio',
    type: 'excitatory',
    role: 'output',
    position: [17.4, -4.8, 3.4],
    somaScale: 1.1,
    dendriteSeed: 909,
    outputLabel: 'Azione fisica',
  },
  {
    id: 'n-out3',
    label: 'Memoria · Ricordi duraturi',
    shortLabel: 'Memoria',
    morphology: 'Neurone della memoria',
    type: 'excitatory',
    role: 'output',
    position: [23.2, 9.6, -4.6],
    somaScale: 1.06,
    dendriteSeed: 1616,
    outputLabel: 'Memoria duratura',
  },

  // Cerebellum & Brainstem deep control structures
  {
    id: 'n-cb1',
    label: 'Cervelletto · Equilibrio e postura',
    shortLabel: 'Cervelletto',
    morphology: 'Neurone del cervelletto',
    type: 'excitatory',
    role: 'hidden',
    position: [-20.8, -12.8, -1.8],
    somaScale: 1.08,
    dendriteSeed: 1717,
  },
  {
    id: 'n-cb2',
    label: 'Cervelletto · Coordinazione fine',
    shortLabel: 'Precisione',
    morphology: 'Cellula di Purkinje (calmante)',
    type: 'inhibitory',
    role: 'interneuron',
    position: [-16.9, -13.6, -4.4],
    somaScale: 0.96,
    dendriteSeed: 1818,
  },
  {
    id: 'n-bs1',
    label: 'Tronco encefalico · Ritmo e riflessi',
    shortLabel: 'Tronco',
    morphology: 'Neurone dei riflessi vitali',
    type: 'excitatory',
    role: 'hidden',
    position: [-6.1, -15.2, -1.8],
    somaScale: 1.02,
    dendriteSeed: 1919,
  },
];

export const SYNAPSE_CONFIGS: SynapseConfig[] = [
  // Input -> Hero / Hidden
  {
    id: 's-a-hero',
    from: 'n-a',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.86,
    myelinated: true,
    learningLabel: 'A → Centrale',
  },
  {
    id: 's-b-hero',
    from: 'n-b',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.82,
    myelinated: true,
    learningLabel: 'B → Centrale',
  },
  {
    id: 's-c-hero',
    from: 'n-c',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.62,
    myelinated: true,
    learningLabel: 'C → Centrale',
  },
  {
    id: 's-a-h2',
    from: 'n-a',
    to: 'n-h2',
    type: 'excitatory',
    baseWeight: 0.78,
    myelinated: true,
  },
  {
    id: 's-b-inh1',
    from: 'n-b',
    to: 'n-inh1',
    type: 'excitatory',
    baseWeight: 0.74,
    myelinated: false,
  },
  {
    id: 's-c-inh1',
    from: 'n-c',
    to: 'n-inh1',
    type: 'excitatory',
    baseWeight: 0.9,
    myelinated: false,
    learningLabel: 'C → Freno',
  },
  {
    id: 's-a-inh2',
    from: 'n-a',
    to: 'n-inh2',
    type: 'excitatory',
    baseWeight: 0.56,
    myelinated: false,
  },

  // Focal Hero -> Output 1 (close-up synaptic cleft target!)
  {
    id: 's-hero-out1',
    from: 'n-hero',
    to: 'n-out1',
    type: 'excitatory',
    baseWeight: 0.92,
    myelinated: true,
    isFocal: true,
    learningLabel: 'Centrale → Risposta',
  },
  {
    id: 's-hero-out2',
    from: 'n-hero',
    to: 'n-out2',
    type: 'excitatory',
    baseWeight: 0.68,
    myelinated: true,
    learningLabel: 'Centrale → Movimento',
  },
  {
    id: 's-h2-out1',
    from: 'n-h2',
    to: 'n-out1',
    type: 'excitatory',
    baseWeight: 0.76,
    myelinated: true,
  },
  {
    id: 's-h2-hero',
    from: 'n-h2',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.45,
    myelinated: false,
  },
  {
    id: 's-hero-inh1',
    from: 'n-hero',
    to: 'n-inh1',
    type: 'excitatory',
    baseWeight: 0.55,
    myelinated: false,
  },

  // Inhibitory Feedback & Lateral Control (GABA / Teal)
  {
    id: 's-inh1-hero',
    from: 'n-inh1',
    to: 'n-hero',
    type: 'inhibitory',
    baseWeight: 0.72,
    myelinated: false,
    learningLabel: 'Freno → Centrale',
  },
  {
    id: 's-inh1-out2',
    from: 'n-inh1',
    to: 'n-out2',
    type: 'inhibitory',
    baseWeight: 0.68,
    myelinated: false,
  },
  {
    id: 's-inh2-h2',
    from: 'n-inh2',
    to: 'n-h2',
    type: 'inhibitory',
    baseWeight: 0.65,
    myelinated: false,
  },
  {
    id: 's-inh2-hero',
    from: 'n-inh2',
    to: 'n-hero',
    type: 'inhibitory',
    baseWeight: 0.44,
    myelinated: false,
  },

  // Recurrent Cortical Loop
  {
    id: 's-out1-h2',
    from: 'n-out1',
    to: 'n-h2',
    type: 'excitatory',
    baseWeight: 0.36,
    myelinated: true,
  },
  {
    id: 's-out2-c',
    from: 'n-out2',
    to: 'n-c',
    type: 'excitatory',
    baseWeight: 0.28,
    myelinated: true,
  },
  {
    id: 's-c-out2',
    from: 'n-c',
    to: 'n-out2',
    type: 'excitatory',
    baseWeight: 0.48,
    myelinated: true,
  },

  // Extended Outer Cortical Pathways (Visual, Auditory, Ventral, Prefrontal & Long-Term Memory)
  {
    id: 's-d1-a',
    from: 'n-d1',
    to: 'n-a',
    type: 'excitatory',
    baseWeight: 0.72,
    myelinated: true,
  },
  {
    id: 's-d1-h2',
    from: 'n-d1',
    to: 'n-h2',
    type: 'excitatory',
    baseWeight: 0.84,
    myelinated: true,
  },
  {
    id: 's-d1-inh2',
    from: 'n-d1',
    to: 'n-inh2',
    type: 'excitatory',
    baseWeight: 0.58,
    myelinated: false,
  },
  {
    id: 's-v1-c',
    from: 'n-v1',
    to: 'n-c',
    type: 'excitatory',
    baseWeight: 0.74,
    myelinated: true,
  },
  {
    id: 's-v1-h3',
    from: 'n-v1',
    to: 'n-h3',
    type: 'excitatory',
    baseWeight: 0.88,
    myelinated: true,
  },
  {
    id: 's-v1-inh1',
    from: 'n-v1',
    to: 'n-inh1',
    type: 'excitatory',
    baseWeight: 0.52,
    myelinated: false,
  },
  {
    id: 's-h3-hero',
    from: 'n-h3',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.64,
    myelinated: true,
  },
  {
    id: 's-h3-inh3',
    from: 'n-h3',
    to: 'n-inh3',
    type: 'excitatory',
    baseWeight: 0.7,
    myelinated: false,
  },
  {
    id: 's-h3-out2',
    from: 'n-h3',
    to: 'n-out2',
    type: 'excitatory',
    baseWeight: 0.66,
    myelinated: true,
  },
  {
    id: 's-h2-h4',
    from: 'n-h2',
    to: 'n-h4',
    type: 'excitatory',
    baseWeight: 0.86,
    myelinated: true,
  },
  {
    id: 's-hero-h4',
    from: 'n-hero',
    to: 'n-h4',
    type: 'excitatory',
    baseWeight: 0.72,
    myelinated: true,
  },
  {
    id: 's-h4-out1',
    from: 'n-h4',
    to: 'n-out1',
    type: 'excitatory',
    baseWeight: 0.78,
    myelinated: true,
  },
  {
    id: 's-h4-out3',
    from: 'n-h4',
    to: 'n-out3',
    type: 'excitatory',
    baseWeight: 0.92,
    myelinated: true,
  },
  {
    id: 's-out1-out3',
    from: 'n-out1',
    to: 'n-out3',
    type: 'excitatory',
    baseWeight: 0.68,
    myelinated: true,
  },
  {
    id: 's-inh3-out2',
    from: 'n-inh3',
    to: 'n-out2',
    type: 'inhibitory',
    baseWeight: 0.64,
    myelinated: false,
  },
  {
    id: 's-inh3-out1',
    from: 'n-inh3',
    to: 'n-out1',
    type: 'inhibitory',
    baseWeight: 0.48,
    myelinated: false,
  },
  {
    id: 's-out3-h4',
    from: 'n-out3',
    to: 'n-h4',
    type: 'excitatory',
    baseWeight: 0.34,
    myelinated: true,
  },

  // Cerebellum & Brainstem balance, timing, and smooth-motion loop
  {
    id: 's-v1-cb1',
    from: 'n-v1',
    to: 'n-cb1',
    type: 'excitatory',
    baseWeight: 0.78,
    myelinated: true,
  },
  {
    id: 's-b-cb1',
    from: 'n-b',
    to: 'n-cb1',
    type: 'excitatory',
    baseWeight: 0.72,
    myelinated: true,
  },
  {
    id: 's-cb1-cb2',
    from: 'n-cb1',
    to: 'n-cb2',
    type: 'excitatory',
    baseWeight: 0.92,
    myelinated: true,
  },
  {
    id: 's-cb2-out2',
    from: 'n-cb2',
    to: 'n-out2',
    type: 'inhibitory',
    baseWeight: 0.62,
    myelinated: false,
    learningLabel: 'Cervelletto ⊣ Moto',
  },
  {
    id: 's-cb1-hero',
    from: 'n-cb1',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.62,
    myelinated: true,
  },
  {
    id: 's-cb1-bs1',
    from: 'n-cb1',
    to: 'n-bs1',
    type: 'excitatory',
    baseWeight: 0.84,
    myelinated: true,
  },
  {
    id: 's-bs1-out2',
    from: 'n-bs1',
    to: 'n-out2',
    type: 'excitatory',
    baseWeight: 0.68,
    myelinated: true,
  },
  {
    id: 's-h3-bs1',
    from: 'n-h3',
    to: 'n-bs1',
    type: 'excitatory',
    baseWeight: 0.66,
    myelinated: true,
  },
  {
    id: 's-bs1-hero',
    from: 'n-bs1',
    to: 'n-hero',
    type: 'excitatory',
    baseWeight: 0.48,
    myelinated: true,
  },
];

export const SCENARIO_PRESETS: Record<
  ScenarioId,
  {
    label: string;
    description: string;
    params: Partial<SimParams>;
  }
> = {
  alfa: {
    label: 'Cervello rilassato',
    description: 'Equilibrio naturale tra segnali che attivano e segnali che calmano.',
    params: {
      stimulusCurrent: 0.35,
      thresholdMv: -55,
      myelination: 0.85,
      inhibitionGain: 0.55,
      spontaneous: true,
      speed: 0.6,
    },
  },
  cascata: {
    label: 'Cervello molto attivo',
    description: 'Segnali forti e veloci che accendono a catena quasi tutta la rete.',
    params: {
      stimulusCurrent: 1.45,
      thresholdMv: -59,
      myelination: 0.95,
      inhibitionGain: 0.2,
      spontaneous: true,
      speed: 0.6,
    },
  },
  inibizione: {
    label: 'Cervello frenato',
    description: 'Il freno naturale è al massimo e calma gli impulsi più forti.',
    params: {
      stimulusCurrent: 0.55,
      thresholdMv: -51,
      myelination: 0.8,
      inhibitionGain: 0.98,
      spontaneous: true,
      speed: 0.6,
    },
  },
  demielinizzazione: {
    label: 'Segnale rallentato',
    description: 'I cavi perdono isolamento: gli impulsi avanzano molto più lentamente.',
    params: {
      stimulusCurrent: 0.8,
      thresholdMv: -55,
      myelination: 0.12,
      inhibitionGain: 0.4,
      spontaneous: true,
      speed: 0.6,
    },
  },
};

export interface SpikeEvent {
  neuron: NeuronState;
  time: number;
}

export interface PlasticityEventCallback {
  (event: LearningEvent): void;
}

export class NeuralSimulationEngine {
  public neurons: NeuronState[] = [];
  public synapses: SynapseState[] = [];
  public pulses: TravelingPulse[] = [];
  public simTime = 0;
  public paused = false;
  public selectedNeuronId = 'n-hero';
  public totalSpikes = 0;
  public oscilloscope: OscSample[] = [];
  public rasterEvents: RasterSpike[] = [];
  public recentLearningEvents: LearningEvent[] = [];

  public params: SimParams = {
    stimulusCurrent: 0.35,
    thresholdMv: -55,
    myelination: 0.85,
    inhibitionGain: 0.55,
    speed: 0.6,
    spontaneous: true,
    learningEnabled: true,
    learningRate: 0.24,
    ttxBlocked: false,
  };

  private pulseIdCounter = 1;
  private learningEventCounter = 1;
  private oscAccum = 0;
  private neuronMap = new Map<string, NeuronState>();
  private synapseMap = new Map<string, SynapseState>();
  private outgoingMap = new Map<string, SynapseState[]>();
  private onSpike?: (evt: SpikeEvent) => void;
  private onLearning?: PlasticityEventCallback;

  /** Queued timed pulses for learning sequences (e.g. A -> B pair) */
  private scheduledInputs: { neuronId: string; delay: number; boost: number }[] = [];
  /** Queued timed weight updates for cognitive simulations */
  private scheduledWeights: { synapseId: string; delay: number; delta: number }[] = [];
  /** Active choreographed cognitive simulation state */
  private cognitiveRun: {
    id: CognitiveSimId;
    elapsed: number;
    nextPhaseIdx: number;
    activePhaseIdx: number;
    completed: boolean;
  } | null = null;
  /** Active pharmacological or pathological condition */
  public activeClinicalId: ClinicalProfileId = 'baseline';
  private clinicalSynapticGain = 1.0;
  private clinicalPlasticityMult = 1.0;
  private seizureTimer = 0;

  constructor(options?: {
    onSpike?: (evt: SpikeEvent) => void;
    onLearning?: PlasticityEventCallback;
  }) {
    this.onSpike = options?.onSpike;
    this.onLearning = options?.onLearning;
    this.reset(true);
  }

  reset(keepWeights = false) {
    const prevWeights = new Map<string, number>();
    if (keepWeights) {
      this.synapses.forEach((s) => prevWeights.set(s.id, s.weight));
    }

    this.neurons = NEURON_CONFIGS.map((cfg) => ({
      ...cfg,
      voltage: RESTING_MV + (Math.random() - 0.5) * 2.5,
      spikeTime: 0,
      isFiring: false,
      refractoryLeft: 0,
      glow: 0,
      phase: 'riposo',
      spikeCount: 0,
      lastSpikeTime: -999,
      firingRate: 0,
      synapticFlash: 0,
      synapticFlashSign: 1,
      gNa: 0.02,
      gK: 0.08,
      calcium: 0.0,
    }));

    this.synapses = SYNAPSE_CONFIGS.map((cfg) => ({
      ...cfg,
      weight: prevWeights.get(cfg.id) ?? cfg.baseWeight,
      lastDelta: 0,
      deltaFlash: 0,
      ltpCount: 0,
      ltdCount: 0,
      lastArrivalTime: -999,
    }));

    this.neuronMap.clear();
    this.synapseMap.clear();
    this.outgoingMap.clear();

    for (const n of this.neurons) {
      this.neuronMap.set(n.id, n);
      this.outgoingMap.set(n.id, []);
    }
    for (const s of this.synapses) {
      this.synapseMap.set(s.id, s);
      this.outgoingMap.get(s.from)?.push(s);
    }

    this.pulses = [];
    this.scheduledInputs = [];
    this.scheduledWeights = [];
    this.cognitiveRun = null;
    this.activeClinicalId = 'baseline';
    this.clinicalSynapticGain = 1.0;
    this.clinicalPlasticityMult = 1.0;
    this.seizureTimer = 0;
    this.recentLearningEvents = [];
    this.rasterEvents = [];
    this.simTime = 0;
    this.totalSpikes = 0;
    this.oscAccum = 0;
    this.oscilloscope = [];
    for (let i = 0; i < 120; i++) {
      this.oscilloscope.push({ t: -((120 - i) * 0.04), v: RESTING_MV, vOut: RESTING_MV });
    }
  }

  resetWeights() {
    for (const s of this.synapses) {
      s.weight = s.baseWeight;
      s.lastDelta = 0;
      s.deltaFlash = 0;
      s.ltpCount = 0;
      s.ltdCount = 0;
      s.lastArrivalTime = -999;
    }
    this.recentLearningEvents = [];
  }

  getConductionVelocity(): number {
    // Realistic m/s range: ~1.8 m/s unmyelinated vs ~85 m/s heavily myelinated saltatory
    return 1.8 + Math.pow(this.params.myelination, 1.35) * 88.2;
  }

  getNeuron(id: string): NeuronState | undefined {
    return this.neuronMap.get(id);
  }

  getSynapse(id: string): SynapseState | undefined {
    return this.synapseMap.get(id);
  }

  setSelectedNeuron(id: string) {
    if (this.neuronMap.has(id)) {
      this.selectedNeuronId = id;
    }
  }

  /** Direct manual synaptic tuning inside interactive learning mode */
  adjustSynapseWeight(synapseId: string, delta: number) {
    const syn = this.synapseMap.get(synapseId);
    if (!syn) return;
    this.applyWeightDelta(syn, delta, delta >= 0 ? 'LTP' : 'LTD');
  }

  /** Apply a pharmacological agent or neurological pathology across the entire circuit */
  applyClinicalProfile(id: ClinicalProfileId): Partial<SimParams> {
    const profile = CLINICAL_PROFILE_BY_ID[id];
    this.stopCognitiveSimulation();
    this.activeClinicalId = id;
    this.clinicalSynapticGain = profile.synapticGain;
    this.clinicalPlasticityMult = profile.plasticityMult;
    this.seizureTimer = id === 'epilessia' ? 0.6 : 0;

    this.pulses = [];
    this.recentLearningEvents = [];

    // Re-scale weights from anatomical baselines so switching conditions is always reproducible
    for (const s of this.synapses) {
      const override = profile.weightOverrides?.[s.id];
      if (override !== undefined) {
        s.weight = override;
      } else if (s.type === 'excitatory') {
        s.weight = Math.max(MIN_WEIGHT, Math.min(MAX_WEIGHT, s.baseWeight * profile.weightScale));
      } else {
        s.weight = s.baseWeight;
      }
      s.lastDelta = 0;
      s.deltaFlash = 0;
      s.lastArrivalTime = -999;
    }

    // Settle membrane voltages slightly so the effect of the new drug/pathology reads immediately
    for (const n of this.neurons) {
      n.voltage = RESTING_MV;
      n.isFiring = false;
      n.spikeTime = 0;
      n.refractoryLeft = 0;
      n.glow = 0;
      n.phase = 'riposo';
      n.synapticFlash = 0;
      n.gNa = 0.02;
      n.gK = 0.08;
      n.calcium = 0;
    }

    this.params = { ...this.params, ...profile.params };
    return profile.params;
  }

  /** Launch a choreographed real-world cognitive simulation (e.g. learning a sentence, recalling a memory) */
  startCognitiveSimulation(id: CognitiveSimId): Partial<SimParams> {
    const scenario = COGNITIVE_SCENARIO_BY_ID[id];
    this.paused = false;
    this.pulses = [];
    this.scheduledInputs = [];
    this.scheduledWeights = [];
    this.recentLearningEvents = [];

    // Restore neurons to calm resting state so the simulation begins cleanly
    for (const n of this.neurons) {
      n.voltage = RESTING_MV;
      n.isFiring = false;
      n.spikeTime = 0;
      n.refractoryLeft = 0;
      n.glow = 0;
      n.phase = 'riposo';
      n.firingRate = 0;
      n.synapticFlash = 0;
      n.gNa = 0.02;
      n.gK = 0.08;
      n.calcium = 0;
    }

    // Apply clean baseline weights for this phenomenon
    for (const s of this.synapses) {
      s.weight = scenario.initialWeights?.[s.id] ?? s.baseWeight;
      s.lastDelta = 0;
      s.deltaFlash = 0;
      s.lastArrivalTime = -999;
    }

    // Apply scenario starting parameters
    this.params = { ...this.params, ...scenario.initialParams };
    if (scenario.focusNeuronId && this.neuronMap.has(scenario.focusNeuronId)) {
      this.selectedNeuronId = scenario.focusNeuronId;
    }

    this.cognitiveRun = {
      id,
      elapsed: 0,
      nextPhaseIdx: 0,
      activePhaseIdx: 0,
      completed: false,
    };

    // Immediately execute any phase scheduled at t = 0
    this.advanceCognitivePhases(0);
    return scenario.initialParams;
  }

  stopCognitiveSimulation() {
    this.cognitiveRun = null;
    this.scheduledInputs = [];
    this.scheduledWeights = [];
  }

  private advanceCognitivePhases(elapsed: number) {
    const run = this.cognitiveRun;
    if (!run) return;
    const scenario = COGNITIVE_SCENARIO_BY_ID[run.id];
    while (run.nextPhaseIdx < scenario.phases.length) {
      const phase = scenario.phases[run.nextPhaseIdx];
      if (elapsed < phase.at) break;
      run.activePhaseIdx = run.nextPhaseIdx;
      run.nextPhaseIdx += 1;

      if (phase.params) {
        this.params = { ...this.params, ...phase.params };
      }
      if (phase.pulses) {
        for (const p of phase.pulses) {
          this.scheduledInputs.push({
            neuronId: p.neuronId,
            delay: Math.max(0.01, p.delay),
            boost: p.boost ?? 42,
          });
        }
      }
      if (phase.weightChanges) {
        for (const w of phase.weightChanges) {
          this.scheduledWeights.push({
            synapseId: w.synapseId,
            delay: Math.max(0.01, w.delay ?? 0.05),
            delta: w.delta,
          });
        }
      }
    }
    if (elapsed >= scenario.durationSec) {
      run.completed = true;
    }
  }

  /** Run a 4-cycle paired STDP training burst (A -> N-01 -> Out-1) */
  runAutoTrainCycle() {
    this.params.learningEnabled = true;
    const baseIntervals = [0, 0.92, 1.84, 2.76];
    for (let i = 0; i < baseIntervals.length; i++) {
      const t0 = baseIntervals[i];
      if (i === 0) {
        this.stimulateNeuron('n-a', 40);
      } else {
        this.scheduledInputs.push({ neuronId: 'n-a', delay: t0, boost: 40 });
      }
      this.scheduledInputs.push({ neuronId: 'n-b', delay: t0 + 0.14, boost: 40 });
      this.scheduledInputs.push({ neuronId: 'n-hero', delay: t0 + 0.34, boost: 34 });
    }
  }

  /** Direct lab stimulation (e.g. clicking a neuron or pressing "Stimola") */
  stimulateNeuron(id: string, boostMv = 32) {
    const n = this.neuronMap.get(id);
    if (!n) return;
    if (n.isFiring) return;
    // Under TTX block, voltage-gated Na+ channels cannot ignite an action potential
    const clampedPeak = this.params.ttxBlocked ? Math.min(-46, this.params.thresholdMv + 8) : PEAK_MV;
    n.voltage = Math.min(clampedPeak, n.voltage + (this.params.ttxBlocked ? boostMv * 0.52 : boostMv));
    n.synapticFlash = 1;
    n.synapticFlashSign = 1;
    n.gNa = this.params.ttxBlocked ? 0.02 : Math.max(n.gNa, 0.25);
    if (!this.params.ttxBlocked && n.voltage >= this.params.thresholdMv && n.refractoryLeft <= 0) {
      this.triggerSpike(n);
    }
  }

  /** Visual spike trigger used by POV camera rides to synchronize real membrane glows */
  triggerPovNeuron(id: string) {
    const n = this.neuronMap.get(id);
    if (!n) return;
    if (this.params.ttxBlocked) {
      n.voltage = Math.min(-46, n.voltage + 18);
      n.synapticFlash = 1;
      n.synapticFlashSign = 1;
      return;
    }
    this.selectedNeuronId = id;
    if (!n.isFiring) {
      n.refractoryLeft = 0;
      n.voltage = PEAK_MV;
      this.triggerSpike(n);
    }
  }

  /** Ensure a visible real pulse travels down a specific synapse at a given progress (used by POV mode) */
  emitGuidedSynapseArrival(synapseId: string) {
    const syn = this.synapseMap.get(synapseId);
    if (!syn) return;
    const target = this.neuronMap.get(syn.to);
    if (!target) return;
    target.synapticFlash = 1;
    target.synapticFlashSign = syn.type === 'excitatory' ? 1 : -1;
    if (syn.type === 'inhibitory') {
      target.voltage = Math.max(HYPERPOL_MV, target.voltage - 14);
    }
  }

  /** Queue an associative paired pulse sequence for learning mode */
  scheduleInputPattern(pattern: 'AB' | 'BC' | 'AC' | 'trainA' | 'trainB') {
    if (pattern === 'AB') {
      this.stimulateNeuron('n-a', 36);
      this.scheduledInputs.push({ neuronId: 'n-b', delay: 0.14, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-a', delay: 0.85, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-b', delay: 0.99, boost: 36 });
    } else if (pattern === 'BC') {
      this.stimulateNeuron('n-b', 36);
      this.scheduledInputs.push({ neuronId: 'n-c', delay: 0.16, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-b', delay: 0.88, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-c', delay: 1.04, boost: 36 });
    } else if (pattern === 'AC') {
      this.stimulateNeuron('n-a', 36);
      this.scheduledInputs.push({ neuronId: 'n-c', delay: 0.18, boost: 36 });
    } else if (pattern === 'trainA') {
      this.stimulateNeuron('n-a', 36);
      this.scheduledInputs.push({ neuronId: 'n-a', delay: 0.52, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-a', delay: 1.04, boost: 36 });
    } else if (pattern === 'trainB') {
      this.stimulateNeuron('n-b', 36);
      this.scheduledInputs.push({ neuronId: 'n-b', delay: 0.52, boost: 36 });
      this.scheduledInputs.push({ neuronId: 'n-b', delay: 1.04, boost: 36 });
    }
  }

  private triggerSpike(n: NeuronState) {
    if (this.params.ttxBlocked) return;
    n.isFiring = true;
    n.spikeTime = 0.0001;
    n.refractoryLeft = REFRACTORY_DURATION;
    n.lastSpikeTime = this.simTime;
    n.spikeCount += 1;
    n.glow = 1.0;
    n.gNa = 1.0;
    n.calcium = Math.min(1, n.calcium + 0.72);
    n.phase = 'depolarizzazione';
    this.totalSpikes += 1;
    n.firingRate = Math.min(28, n.firingRate * 0.72 + 2.4);

    // Record raster spike event
    this.rasterEvents.push({
      neuronId: n.id,
      time: this.simTime,
      isInhibitory: n.type === 'inhibitory',
    });
    if (this.rasterEvents.length > 180) {
      this.rasterEvents.shift();
    }

    // STDP check (LTP): Did any presynaptic pulse arrive shortly before this postsynaptic spike?
    if (this.params.learningEnabled) {
      for (const s of this.synapses) {
        if (s.to !== n.id) continue;
        const dt = this.simTime - s.lastArrivalTime;
        if (dt > 0.01 && dt < 1.9) {
          const tau = 0.75;
          const strength = Math.exp(-dt / tau);
          const sign = s.type === 'excitatory' ? 1 : 0.45;
          const delta =
            this.params.learningRate * strength * 0.42 * sign * this.clinicalPlasticityMult;
          this.applyWeightDelta(s, delta, 'LTP');
        }
      }
    }

    // Emit traveling action potential pulses along all outgoing synapses
    const outgoing = this.outgoingMap.get(n.id) ?? [];
    for (const syn of outgoing) {
      const myelinBoost = syn.myelinated ? 0.34 + this.params.myelination * 1.15 : 0.42;
      this.pulses.push({
        id: this.pulseIdCounter++,
        synapseId: syn.id,
        from: syn.from,
        to: syn.to,
        type: syn.type,
        progress: 0,
        weight: syn.weight,
        speed: myelinBoost,
        lastNodeIndex: -1,
        delivered: false,
      });
    }

    this.onSpike?.({ neuron: n, time: this.simTime });
  }

  private applyWeightDelta(syn: SynapseState, delta: number, kind: 'LTP' | 'LTD') {
    const prev = syn.weight;
    syn.weight = Math.max(MIN_WEIGHT, Math.min(MAX_WEIGHT, syn.weight + delta));
    const actualDelta = syn.weight - prev;
    if (Math.abs(actualDelta) < 0.004) return;

    syn.lastDelta = actualDelta;
    syn.deltaFlash = 1.0;
    if (kind === 'LTP') syn.ltpCount += 1;
    else syn.ltdCount += 1;

    const evt: LearningEvent = {
      id: this.learningEventCounter++,
      synapseId: syn.id,
      label: syn.learningLabel ?? `${this.neuronMap.get(syn.from)?.shortLabel ?? syn.from} → ${this.neuronMap.get(syn.to)?.shortLabel ?? syn.to}`,
      delta: actualDelta,
      weight: syn.weight,
      kind,
      time: this.simTime,
    };
    this.recentLearningEvents.unshift(evt);
    if (this.recentLearningEvents.length > 6) {
      this.recentLearningEvents.pop();
    }
    this.onLearning?.(evt);
  }

  step(rawDt: number) {
    if (this.paused) return;
    const dt = Math.min(rawDt, 0.05) * this.params.speed;
    if (dt <= 0) return;

    this.simTime += dt;

    // 0. Advance active cognitive simulation timeline
    if (this.cognitiveRun && !this.cognitiveRun.completed) {
      this.cognitiveRun.elapsed += dt;
      this.advanceCognitivePhases(this.cognitiveRun.elapsed);
    }

    // 0b. Periodic hypersynchronous cortical discharge during Epilepsy clinical simulation
    if (this.activeClinicalId === 'epilessia' && !this.params.ttxBlocked) {
      this.seizureTimer -= dt;
      if (this.seizureTimer <= 0) {
        this.seizureTimer = 3.8;
        const burstIds = ['n-d1', 'n-a', 'n-b', 'n-v1', 'n-hero', 'n-h2'];
        burstIds.forEach((id, idx) => {
          this.scheduledInputs.push({ neuronId: id, delay: 0.02 + idx * 0.04, boost: 46 });
        });
      }
    }

    // 1. Process scheduled input bursts
    for (let i = this.scheduledInputs.length - 1; i >= 0; i--) {
      const item = this.scheduledInputs[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this.stimulateNeuron(item.neuronId, item.boost);
        this.scheduledInputs.splice(i, 1);
      }
    }

    // 1b. Process scheduled synaptic weight adaptations
    for (let i = this.scheduledWeights.length - 1; i >= 0; i--) {
      const w = this.scheduledWeights[i];
      w.delay -= dt;
      if (w.delay <= 0) {
        const syn = this.synapseMap.get(w.synapseId);
        if (syn) {
          this.applyWeightDelta(syn, w.delta, w.delta >= 0 ? 'LTP' : 'LTD');
        }
        this.scheduledWeights.splice(i, 1);
      }
    }

    // 2. Decay synapse LTP/LTD highlights (slowed so adaptations remain easy to read)
    for (const s of this.synapses) {
      if (s.deltaFlash > 0) {
        s.deltaFlash = Math.max(0, s.deltaFlash - dt * 0.36);
      }
    }

    // 3. Advance traveling action potentials along axons
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      const syn = this.synapseMap.get(p.synapseId);
      const speedScale = syn?.myelinated ? 0.22 + this.params.myelination * 0.78 : 0.26;
      p.speed = speedScale;
      p.progress += dt * p.speed;

      if (p.progress >= 1.0 && !p.delivered) {
        p.delivered = true;
        const target = this.neuronMap.get(p.to);
        if (target && syn) {
          syn.lastArrivalTime = this.simTime;
          const isExc = p.type === 'excitatory';
          const effectiveWeight = isExc
            ? syn.weight * this.clinicalSynapticGain
            : syn.weight * (0.45 + this.params.inhibitionGain * 1.15);
          const epspMv = isExc ? effectiveWeight * 15.8 : -effectiveWeight * 18.5;

          if (!target.isFiring) {
            target.voltage = Math.max(HYPERPOL_MV, Math.min(PEAK_MV, target.voltage + epspMv));
          }
          target.synapticFlash = 1.0;
          target.synapticFlashSign = isExc ? 1 : -1;

          // STDP check (LTD): Did postsynaptic target fire JUST BEFORE this input arrived?
          if (this.params.learningEnabled) {
            const dtPost = this.simTime - target.lastSpikeTime;
            if (dtPost > 0.02 && dtPost < 1.35) {
              const tau = 0.65;
              const strength = Math.exp(-dtPost / tau);
              const delta =
                -this.params.learningRate * strength * 0.24 * this.clinicalPlasticityMult;
              this.applyWeightDelta(syn, delta, 'LTD');
            }
          }

          if (!target.isFiring && target.refractoryLeft <= 0 && target.voltage >= this.params.thresholdMv) {
            this.triggerSpike(target);
          }
        }
        this.pulses.splice(i, 1);
      }
    }

    // 4. Integrate neuron membrane dynamics (LIF + realistic Hodgkin-Huxley spike envelope)
    for (const n of this.neurons) {
      n.synapticFlash = Math.max(0, n.synapticFlash - dt * 1.45);
      n.firingRate = Math.max(0, n.firingRate - dt * 0.48);
      n.calcium = Math.max(0, n.calcium - dt * 0.28);

      if (n.isFiring) {
        n.spikeTime += dt;
        const u = n.spikeTime / SPIKE_DURATION;
        if (u < 0.22) {
          // Rapid Na+ depolarization upstroke
          const k = u / 0.22;
          n.voltage = RESTING_MV + (PEAK_MV - RESTING_MV) * Math.pow(k, 0.55);
          n.phase = 'depolarizzazione';
          n.glow = 0.72 + k * 0.28;
          n.gNa = 0.35 + k * 0.65;
          n.gK = 0.1 + k * 0.18;
        } else if (u < 0.34) {
          n.voltage = PEAK_MV - ((u - 0.22) / 0.12) * 8;
          n.phase = 'picco';
          n.glow = 1.0;
          n.gNa = 0.85 - ((u - 0.22) / 0.12) * 0.35;
          n.gK = 0.35 + ((u - 0.22) / 0.12) * 0.45;
        } else if (u < 0.72) {
          // K+ repolarization downstroke
          const k = (u - 0.34) / 0.38;
          n.voltage = (PEAK_MV - 8) + (HYPERPOL_MV - (PEAK_MV - 8)) * k;
          n.phase = 'ripolarizzazione';
          n.glow = Math.max(0.18, 1.0 - k * 0.84);
          n.gNa = Math.max(0.02, 0.48 * (1 - k * 1.4));
          n.gK = 0.96 - k * 0.36;
        } else if (u < 1.0) {
          // Afterhyperpolarization undershoot returning toward resting
          const k = (u - 0.72) / 0.28;
          n.voltage = HYPERPOL_MV + (RESTING_MV - HYPERPOL_MV) * k;
          n.phase = 'refrattario';
          n.glow = Math.max(0.02, 0.18 * (1 - k));
          n.gNa = 0.01;
          n.gK = 0.6 * (1 - k) + 0.08;
        } else {
          n.isFiring = false;
          n.spikeTime = 0;
          n.voltage = RESTING_MV - 1.5;
          n.phase = 'riposo';
          n.glow = 0.02;
          n.gNa = 0.02;
          n.gK = 0.08;
        }
        continue;
      }

      n.gNa = Math.max(0.02, n.gNa - dt * 2.2);
      n.gK = n.gK + (0.08 - n.gK) * Math.min(1, dt * 3.5);

      if (n.refractoryLeft > 0) {
        n.refractoryLeft = Math.max(0, n.refractoryLeft - dt);
      }

      // Leak conductance toward resting potential (-70 mV)
      const leakTau = 0.52;
      n.voltage += ((RESTING_MV - n.voltage) / leakTau) * dt;

      // Continuous injected lab current onto selected neuron
      if (n.id === this.selectedNeuronId && this.params.stimulusCurrent > 0.02) {
        n.voltage += this.params.stimulusCurrent * 22.5 * dt;
      }

      // Spontaneous background cortical rhythm
      if (this.params.spontaneous) {
        const rhythmProb =
          n.role === 'input'
            ? 0.42
            : n.id === 'n-hero'
              ? 0.16
              : n.role === 'interneuron'
                ? 0.12
                : 0.05;
        if (Math.random() < rhythmProb * dt) {
          n.voltage += 9.5 + Math.random() * 8.5;
          n.synapticFlash = Math.max(n.synapticFlash, 0.35);
          n.synapticFlashSign = 1;
        }
      }

      // Subtle resting membrane glow proportional to subthreshold depolarization
      const subNorm = Math.max(0, Math.min(1, (n.voltage - RESTING_MV) / (this.params.thresholdMv - RESTING_MV)));
      n.glow = subNorm * 0.28 + n.synapticFlash * 0.18;

      if (!this.params.ttxBlocked && n.voltage >= this.params.thresholdMv && n.refractoryLeft <= 0) {
        this.triggerSpike(n);
      } else if (this.params.ttxBlocked && n.voltage > -44) {
        n.voltage = -44;
      }

      let phase: PhaseState = 'riposo';
      if (n.refractoryLeft > 0.04) phase = 'refrattario';
      else if (n.voltage > RESTING_MV + 6) phase = 'depolarizzazione';
      n.phase = phase;
    }

    // 5. Record oscilloscope waveform (selected neuron + Output-1 comparison)
    this.oscAccum += dt;
    if (this.oscAccum >= 0.032) {
      this.oscAccum = 0;
      const sel = this.neuronMap.get(this.selectedNeuronId) ?? this.neurons[0];
      const out = this.neuronMap.get('n-out1');
      this.oscilloscope.push({
        t: this.simTime,
        v: sel?.voltage ?? RESTING_MV,
        vOut: out?.voltage ?? RESTING_MV,
      });
      if (this.oscilloscope.length > 130) {
        this.oscilloscope.shift();
      }
    }

    // Prune raster spikes older than 7.5 seconds
    const minRasterT = this.simTime - 7.5;
    while (this.rasterEvents.length > 0 && this.rasterEvents[0].time < minRasterT) {
      this.rasterEvents.shift();
    }
  }

  getSnapshot(): SimSnapshot {
    const out1 = this.neuronMap.get('n-out1');
    const out2 = this.neuronMap.get('n-out2');
    const out3 = this.neuronMap.get('n-out3');
    const plasticSynapses = this.synapses.filter((s) => s.type === 'excitatory');
    const meanWeightRatio =
      plasticSynapses.reduce((acc, s) => acc + s.weight / s.baseWeight, 0) /
      Math.max(1, plasticSynapses.length);

    // Learning goal: strengthen the associative A -> N-01 -> Out-1 corridor to ~1.5x baseline
    const sAH = this.synapseMap.get('s-a-hero');
    const sHO = this.synapseMap.get('s-hero-out1');
    const progA = sAH ? Math.max(0, (sAH.weight - sAH.baseWeight) / 0.55) : 0;
    const progO = sHO ? Math.max(0, (sHO.weight - sHO.baseWeight) / 0.55) : 0;
    const learningGoalProgress = Math.min(1, (progA + progO) * 0.5);

    let activeCognitive: ActiveCognitiveState | null = null;
    if (this.cognitiveRun) {
      const scenario = COGNITIVE_SCENARIO_BY_ID[this.cognitiveRun.id];
      const phase = scenario.phases[this.cognitiveRun.activePhaseIdx] ?? scenario.phases[0];
      activeCognitive = {
        id: scenario.id,
        title: scenario.title,
        phaseIndex: this.cognitiveRun.activePhaseIdx,
        phaseCount: scenario.phases.length,
        phaseTitle: phase.title,
        phaseDescription: phase.description,
        progress: Math.min(1, this.cognitiveRun.elapsed / scenario.durationSec),
        completed: this.cognitiveRun.completed,
      };
    }

    return {
      simTime: this.simTime,
      paused: this.paused,
      selectedNeuronId: this.selectedNeuronId,
      neurons: this.neurons.map((n) => ({ ...n })),
      synapses: this.synapses.map((s) => ({ ...s })),
      totalSpikes: this.totalSpikes,
      activePulses: this.pulses.length,
      oscilloscope: [...this.oscilloscope],
      rasterEvents: [...this.rasterEvents],
      conductionVelocity: this.getConductionVelocity(),
      outputActivation: [
        {
          id: 'n-out1',
          label: 'Risposta mentale',
          glow: out1?.glow ?? 0,
          spikeCount: out1?.spikeCount ?? 0,
          rate: out1?.firingRate ?? 0,
        },
        {
          id: 'n-out2',
          label: 'Movimento',
          glow: out2?.glow ?? 0,
          spikeCount: out2?.spikeCount ?? 0,
          rate: out2?.firingRate ?? 0,
        },
        {
          id: 'n-out3',
          label: 'Memoria',
          glow: out3?.glow ?? 0,
          spikeCount: out3?.spikeCount ?? 0,
          rate: out3?.firingRate ?? 0,
        },
      ],
      recentLearningEvents: [...this.recentLearningEvents],
      meanWeightRatio,
      learningGoalProgress,
      isAutoTraining: this.scheduledInputs.length > 0 && !this.cognitiveRun,
      activeCognitive,
      activeClinicalId: this.activeClinicalId,
      clinicalSynapticGain: this.clinicalSynapticGain,
      clinicalPlasticityMult: this.clinicalPlasticityMult,
    };
  }
}
