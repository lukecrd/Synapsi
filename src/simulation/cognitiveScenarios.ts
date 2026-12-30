import { CognitiveSimId, SimParams } from './types';

export interface CognitivePhase {
  /** Time in simulation seconds from scenario start */
  at: number;
  title: string;
  description: string;
  /** Optional parameter patch applied when entering this phase */
  params?: Partial<SimParams>;
  /** Optional direct neuron stimulus bursts relative to phase start */
  pulses?: { neuronId: string; delay: number; boost?: number }[];
  /** Optional explicit synaptic weight changes (LTP/LTD events) */
  weightChanges?: { synapseId: string; delta: number; delay?: number }[];
}

export interface CognitiveScenario {
  id: CognitiveSimId;
  title: string;
  subtitle: string;
  durationSec: number;
  recommendedView: 'rete' | 'sinapsi' | 'apprendimento';
  /** Initial parameter configuration when launching this simulation */
  initialParams: Partial<SimParams>;
  /** Optional starting weight multipliers applied cleanly (quiet setup) before phase 1 */
  initialWeights?: Record<string, number>;
  /** Optional initial neuron selection */
  focusNeuronId?: string;
  /** Full neuroscience explanation shown in the guide and detail view */
  scienceNote: string;
  phases: CognitivePhase[];
}

export const COGNITIVE_SCENARIOS: CognitiveScenario[] = [
  {
    id: 'frase',
    title: 'Imparare una frase',
    subtitle: 'Ripetere parole in ordine fino a ricordarle senza sforzo',
    durationSec: 21.0,
    recommendedView: 'rete',
    focusNeuronId: 'n-hero',
    initialParams: {
      stimulusCurrent: 0.05,
      thresholdMv: -55,
      myelination: 0.88,
      inhibitionGain: 0.35,
      spontaneous: false,
      learningEnabled: true,
      learningRate: 0.36,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-a-hero': 0.72,
      's-b-hero': 0.68,
      's-hero-out1': 0.74,
      's-hero-out2': 0.62,
    },
    scienceNote:
      'Imparare una nuova frase significa collegare parole e idee nell’ordine giusto. Più la ripeti, più il percorso tra quei neuroni diventa forte: alla fine basta sentire la prima parola per far venire in mente subito tutto il resto.',
    phases: [
      {
        at: 0,
        title: 'Ascolto della prima parola',
        description:
          'Il neurone Senso A raccoglie il primo suono e lo invia con calma verso il neurone Centrale.',
        pulses: [
          { neuronId: 'n-a', delay: 0.5, boost: 42 },
          { neuronId: 'n-a', delay: 2.2, boost: 38 },
        ],
      },
      {
        at: 4.8,
        title: 'Collegamento con il significato',
        description:
          'Senso A e Senso B (il suono e il contesto) arrivano quasi insieme al centro del cervello.',
        pulses: [
          { neuronId: 'n-a', delay: 0.3, boost: 42 },
          { neuronId: 'n-b', delay: 0.85, boost: 42 },
          { neuronId: 'n-hero', delay: 1.5, boost: 36 },
        ],
      },
      {
        at: 9.8,
        title: 'Ripetizione e rafforzamento',
        description:
          'Ripetendo la frase, i ponti tra Senso A, Centrale e Risposta diventano più spessi e facili da percorrere.',
        pulses: [
          { neuronId: 'n-a', delay: 0.3, boost: 42 },
          { neuronId: 'n-b', delay: 0.8, boost: 42 },
          { neuronId: 'n-hero', delay: 1.45, boost: 36 },
          { neuronId: 'n-a', delay: 2.9, boost: 42 },
          { neuronId: 'n-b', delay: 3.4, boost: 42 },
          { neuronId: 'n-hero', delay: 4.0, boost: 36 },
        ],
        weightChanges: [
          { synapseId: 's-a-hero', delta: 0.24, delay: 1.3 },
          { synapseId: 's-b-hero', delta: 0.18, delay: 2.3 },
          { synapseId: 's-hero-out1', delta: 0.24, delay: 3.6 },
          { synapseId: 's-hero-out2', delta: 0.16, delay: 4.4 },
        ],
      },
      {
        at: 15.6,
        title: 'La frase viene in mente da sola',
        description:
          'Ora basta il primo piccolo segnale su Senso A per accendere subito sia la Risposta mentale sia il Movimento.',
        pulses: [
          { neuronId: 'n-a', delay: 0.5, boost: 44 },
          { neuronId: 'n-b', delay: 1.1, boost: 42 },
          { neuronId: 'n-a', delay: 3.2, boost: 44 },
        ],
      },
    ],
  },
  {
    id: 'ricordo',
    title: 'Accensione di un ricordo',
    subtitle: 'Un piccolo dettaglio risveglia subito un’intera memoria',
    durationSec: 18.5,
    recommendedView: 'rete',
    focusNeuronId: 'n-out1',
    initialParams: {
      stimulusCurrent: 0.0,
      thresholdMv: -56,
      myelination: 0.92,
      inhibitionGain: 0.32,
      spontaneous: false,
      learningEnabled: false,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-a-hero': 1.58,
      's-b-hero': 1.32,
      's-a-h2': 1.45,
      's-h2-hero': 1.18,
      's-h2-out1': 1.36,
      's-hero-out1': 1.62,
      's-hero-out2': 1.24,
    },
    scienceNote:
      'Quando un ricordo è ben fissato, i neuroni legati a quell’esperienza hanno collegamenti molto forti. Un solo indizio — un profumo, una canzone o una parola — accende il primo neurone e scatena una reazione a catena che riporta alla mente l’intero episodio.',
    phases: [
      {
        at: 0,
        title: 'Ricordo in attesa',
        description:
          'Il cervello è calmo, ma i collegamenti di questo vecchio ricordo sono già robusti e pronti a rispondere.',
      },
      {
        at: 3.6,
        title: 'Arriva un indizio',
        description:
          'Un solo segnale entra da Senso A (come una melodia familiare) e viaggia verso il centro del cervello.',
        pulses: [{ neuronId: 'n-a', delay: 0.4, boost: 44 }],
      },
      {
        at: 7.8,
        title: 'Il ricordo si ricostruisce',
        description:
          'Grazie ai collegamenti forti, il segnale accende a catena Centrale, Idee 1, Risposta e Movimento facendo riaffiorare tutto.',
        pulses: [
          { neuronId: 'n-h2', delay: 0.4, boost: 38 },
          { neuronId: 'n-b', delay: 1.25, boost: 38 },
          { neuronId: 'n-hero', delay: 2.0, boost: 34 },
        ],
      },
      {
        at: 13.2,
        title: 'L’eco nella mente',
        description:
          'Un breve ritorno del segnale tiene vivo il ricordo per qualche secondo, poi i neuroni tornano lentamente a riposare.',
        pulses: [
          { neuronId: 'n-a', delay: 0.5, boost: 40 },
          { neuronId: 'n-h2', delay: 1.4, boost: 34 },
        ],
      },
    ],
  },
  {
    id: 'sonno',
    title: 'Pulizia della memoria nel sonno',
    subtitle: 'Ripassa ciò che conta ed elimina il superfluo',
    durationSec: 21.5,
    recommendedView: 'rete',
    focusNeuronId: 'n-hero',
    initialParams: {
      stimulusCurrent: 0.0,
      thresholdMv: -56,
      myelination: 0.9,
      inhibitionGain: 0.55,
      spontaneous: false,
      learningEnabled: true,
      learningRate: 0.34,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-a-hero': 0.85,
      's-b-hero': 0.78,
      's-c-hero': 1.05,
      's-hero-out1': 0.88,
      's-hero-out2': 1.08,
    },
    scienceNote:
      'Mentre dormi profondamente, il cervello si mette al riparo dai rumori esterni, ripete rapidamente le cose importanti vissute durante il giorno per fissarle meglio e abbassa i collegamenti inutili per fare spazio e lavorare con più precisione il giorno dopo.',
    phases: [
      {
        at: 0,
        title: 'Calma e riposo profondo',
        description:
          'I neuroni "freno" tengono lontani i disturbi esterni mentre il cervello si prepara a riordinare i ricordi.',
      },
      {
        at: 4.2,
        title: 'Ripasso delle cose importanti',
        description:
          'La sequenza Senso A → Senso B → Centrale viene ripetuta più volte, rendendo più forte il percorso verso la Risposta.',
        pulses: [
          { neuronId: 'n-a', delay: 0.3, boost: 42 },
          { neuronId: 'n-b', delay: 0.85, boost: 40 },
          { neuronId: 'n-hero', delay: 1.5, boost: 34 },
          { neuronId: 'n-a', delay: 2.6, boost: 42 },
          { neuronId: 'n-b', delay: 3.1, boost: 40 },
          { neuronId: 'n-hero', delay: 3.75, boost: 34 },
          { neuronId: 'n-a', delay: 4.8, boost: 42 },
          { neuronId: 'n-hero', delay: 5.4, boost: 34 },
        ],
        weightChanges: [
          { synapseId: 's-a-hero', delta: 0.22, delay: 1.6 },
          { synapseId: 's-hero-out1', delta: 0.25, delay: 3.8 },
        ],
      },
      {
        at: 10.8,
        title: 'Potatura dei dettagli inutili',
        description:
          'I collegamenti secondari che non servono più (come Senso C → Centrale) vengono resi più deboli per evitare confusione.',
        weightChanges: [
          { synapseId: 's-c-hero', delta: -0.35, delay: 0.7 },
          { synapseId: 's-hero-out2', delta: -0.32, delay: 2.0 },
          { synapseId: 's-c-hero', delta: -0.25, delay: 3.4 },
        ],
        pulses: [{ neuronId: 'n-c', delay: 1.0, boost: 36 }],
      },
      {
        at: 16.4,
        title: 'Percorso pulito e chiaro',
        description:
          'Un piccolo segnale su Senso A raggiunge ora la Risposta in modo limpido, senza rumori o deviazioni.',
        pulses: [
          { neuronId: 'n-a', delay: 0.5, boost: 44 },
          { neuronId: 'n-a', delay: 2.8, boost: 42 },
        ],
      },
    ],
  },
  {
    id: 'attenzione',
    title: 'Concentrazione e distrazioni',
    subtitle: 'Come la mente blocca il rumore e ascolta ciò che serve',
    durationSec: 19.5,
    recommendedView: 'rete',
    focusNeuronId: 'n-inh1',
    initialParams: {
      stimulusCurrent: 0.1,
      thresholdMv: -55,
      myelination: 0.88,
      inhibitionGain: 0.92,
      spontaneous: false,
      learningEnabled: false,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-a-hero': 1.26,
      's-b-hero': 1.15,
      's-c-hero': 0.55,
      's-c-inh1': 1.48,
      's-inh1-hero': 1.35,
      's-hero-out1': 1.22,
    },
    scienceNote:
      'Concentrarsi non vuol dire solo fare più attenzione: vuol dire soprattutto zittire le distrazioni. I neuroni in verde acqua agiscono come un freno naturale che spegne il rumore di fondo (Senso C), così i segnali importanti (Senso A e B) arrivano forti e chiari.',
    phases: [
      {
        at: 0,
        title: 'Arriva una distrazione',
        description:
          'Un segnale inutile (Senso C) prova a inserirsi, ma sveglia subito il neurone Freno 1 (verde acqua).',
        pulses: [
          { neuronId: 'n-c', delay: 0.5, boost: 44 },
          { neuronId: 'n-c', delay: 2.4, boost: 42 },
        ],
      },
      {
        at: 4.8,
        title: 'Il freno entra in azione',
        description:
          'Freno 1 manda un’onda calmante (verde acqua) verso il neurone Centrale per bloccare l’interferenza.',
        pulses: [
          { neuronId: 'n-inh1', delay: 0.4, boost: 44 },
          { neuronId: 'n-c', delay: 1.5, boost: 38 },
        ],
      },
      {
        at: 9.8,
        title: 'Spazio a ciò che conta',
        description:
          'I segnali utili Senso A e Senso B arrivano insieme, superano facilmente il blocco e accendono la Risposta.',
        pulses: [
          { neuronId: 'n-a', delay: 0.3, boost: 44 },
          { neuronId: 'n-b', delay: 0.85, boost: 44 },
          { neuronId: 'n-a', delay: 2.6, boost: 44 },
          { neuronId: 'n-b', delay: 3.15, boost: 44 },
        ],
      },
      {
        at: 14.8,
        title: 'La concentrazione regge',
        description:
          'Anche se la distrazione ci riprova, il filtro continua a proteggere il messaggio principale fino all’uscita.',
        pulses: [
          { neuronId: 'n-c', delay: 0.25, boost: 38 },
          { neuronId: 'n-a', delay: 1.6, boost: 44 },
          { neuronId: 'n-b', delay: 2.15, boost: 44 },
        ],
      },
    ],
  },
  {
    id: 'riflesso',
    title: 'Riflesso immediato',
    subtitle: 'Una corsia super veloce per reagire senza pensarci',
    durationSec: 15.5,
    recommendedView: 'rete',
    focusNeuronId: 'n-out2',
    initialParams: {
      stimulusCurrent: 0.0,
      thresholdMv: -58,
      myelination: 1.0,
      inhibitionGain: 0.15,
      spontaneous: false,
      learningEnabled: false,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-b-hero': 1.5,
      's-hero-out2': 1.65,
      's-hero-out1': 0.9,
    },
    scienceNote:
      'Quando ritiri la mano da qualcosa che scotta, non hai il tempo di riflettere. I riflessi viaggiano lungo fili molto isolati (come cavi elettrici ben rivestiti) e con i freni abbassati, arrivando al comando del Movimento in un batter d’occhio.',
    phases: [
      {
        at: 0,
        title: 'Autostrada libera',
        description:
          'I fili sono isolati al massimo e i freni sono quasi spenti: il messaggio può correre alla massima velocità.',
      },
      {
        at: 3.5,
        title: 'Segnale improvviso',
        description:
          'Uno stimolo forte colpisce Senso B e genera subito una scintilla elettrica molto luminosa.',
        pulses: [
          { neuronId: 'n-b', delay: 0.35, boost: 48 },
          { neuronId: 'n-b', delay: 1.4, boost: 46 },
        ],
      },
      {
        at: 7.6,
        title: 'Ordine di muoversi subito',
        description:
          'Il segnale salta rapido attraverso il neurone Centrale e accende all’istante il comando del Movimento.',
        pulses: [
          { neuronId: 'n-b', delay: 0.3, boost: 48 },
          { neuronId: 'n-hero', delay: 0.95, boost: 44 },
          { neuronId: 'n-b', delay: 2.5, boost: 48 },
        ],
      },
      {
        at: 11.8,
        title: 'Breve pausa per ricaricarsi',
        description:
          'Subito dopo la scarica, i neuroni si calmano e tornano allo stato di riposo pronti per il prossimo pericolo.',
      },
    ],
  },
  {
    id: 'oblio',
    title: 'Dimenticare pian piano',
    subtitle: 'Un legame non più usato perde forza con il tempo',
    durationSec: 20.5,
    recommendedView: 'rete',
    focusNeuronId: 'n-hero',
    initialParams: {
      stimulusCurrent: 0.0,
      thresholdMv: -55,
      myelination: 0.85,
      inhibitionGain: 0.72,
      spontaneous: false,
      learningEnabled: true,
      learningRate: 0.35,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-a-hero': 1.55,
      's-hero-out1': 1.5,
      's-inh1-hero': 0.78,
    },
    scienceNote:
      'Proprio come un sentiero nel bosco che si copre d’erba se nessuno ci passa più, anche i legami tra neuroni si indeboliscono quando non vengono confermati o quando arrivano segnali fuori tempo. Così lo stesso indizio sveglia una risposta sempre più debole.',
    phases: [
      {
        at: 0,
        title: 'All’inizio il ricordo è forte',
        description:
          'Un segnale su Senso A accende subito Centrale e Risposta perché il collegamento è ancora molto robusto.',
        pulses: [{ neuronId: 'n-a', delay: 0.7, boost: 44 }],
      },
      {
        at: 4.4,
        title: 'Segnali fuori tempo',
        description:
          'Quando i neuroni non lavorano più in armonia e arriva un freno (verde acqua), il legame comincia a sfilacciarsi.',
        pulses: [
          { neuronId: 'n-hero', delay: 0.35, boost: 42 },
          { neuronId: 'n-a', delay: 1.2, boost: 38 },
          { neuronId: 'n-inh1', delay: 2.2, boost: 42 },
        ],
        weightChanges: [
          { synapseId: 's-a-hero', delta: -0.34, delay: 1.6 },
          { synapseId: 's-inh1-hero', delta: 0.22, delay: 2.8 },
        ],
      },
      {
        at: 9.8,
        title: 'Il legame si affievolisce',
        description:
          'Senza ripetizione, il ponte tra Senso A, Centrale e Risposta diventa sempre più sottile.',
        weightChanges: [
          { synapseId: 's-a-hero', delta: -0.38, delay: 0.7 },
          { synapseId: 's-hero-out1', delta: -0.4, delay: 2.2 },
          { synapseId: 's-a-hero', delta: -0.28, delay: 3.6 },
        ],
        pulses: [
          { neuronId: 'n-inh1', delay: 1.1, boost: 40 },
          { neuronId: 'n-a', delay: 2.8, boost: 36 },
        ],
      },
      {
        at: 15.2,
        title: 'Ora la risposta è debole',
        description:
          'Lo stesso indizio di prima su Senso A provoca adesso solo un debole bagliore verso la Risposta.',
        pulses: [
          { neuronId: 'n-a', delay: 0.5, boost: 40 },
          { neuronId: 'n-a', delay: 2.8, boost: 40 },
        ],
      },
    ],
  },
  {
    id: 'equilibrio',
    title: 'Equilibrio e coordinazione',
    subtitle: 'Come il cervelletto rende ogni movimento fluido e preciso',
    durationSec: 20.0,
    recommendedView: 'rete',
    focusNeuronId: 'n-cb1',
    initialParams: {
      stimulusCurrent: 0.05,
      thresholdMv: -55,
      myelination: 0.94,
      inhibitionGain: 0.65,
      spontaneous: false,
      learningEnabled: false,
      speed: 0.65,
      ttxBlocked: false,
    },
    initialWeights: {
      's-v1-cb1': 1.28,
      's-b-cb1': 1.22,
      's-cb1-cb2': 1.38,
      's-cb2-out2': 1.15,
      's-cb1-bs1': 1.24,
      's-bs1-out2': 1.12,
    },
    scienceNote:
      'Il cervelletto funziona come un regista silenzioso del movimento: riceve segnali dai sensi e dall’orecchio interno, calcola la tempistica esatta e usa le sue speciali cellule calmanti (Purkinje, in verde acqua) per rifinire il comando motorio ed evitare gesti rigidi o tremolanti. Insieme al tronco encefalico mantiene anche postura e ritmo di base.',
    phases: [
      {
        at: 0,
        title: 'Segnali di equilibrio in ingresso',
        description:
          'Udito (orecchio interno) e Senso B inviano informazioni su posizione e inclinazione del corpo verso il Cervelletto.',
        pulses: [
          { neuronId: 'n-v1', delay: 0.4, boost: 44 },
          { neuronId: 'n-b', delay: 1.1, boost: 42 },
          { neuronId: 'n-v1', delay: 2.6, boost: 42 },
        ],
      },
      {
        at: 5.0,
        title: 'Il cervelletto corregge la rotta',
        description:
          'Il neurone del Cervelletto attiva la cellula di precisione (verde acqua), che prepara una regolazione millimetrica.',
        pulses: [
          { neuronId: 'n-cb1', delay: 0.4, boost: 46 },
          { neuronId: 'n-cb2', delay: 1.1, boost: 44 },
          { neuronId: 'n-cb1', delay: 2.5, boost: 44 },
        ],
      },
      {
        at: 10.2,
        title: 'Sostegno del tronco encefalico',
        description:
          'Il Tronco encefalico entra in azione subito sotto mantenendo tono muscolare, postura e ritmo stabile.',
        pulses: [
          { neuronId: 'n-cb1', delay: 0.3, boost: 42 },
          { neuronId: 'n-bs1', delay: 0.95, boost: 46 },
          { neuronId: 'n-bs1', delay: 2.7, boost: 44 },
        ],
      },
      {
        at: 15.2,
        title: 'Gesto fluido e sicuro',
        description:
          'Accelerazione e freno di precisione arrivano insieme al Movimento: il corpo compie un gesto morbido senza sbandare.',
        pulses: [
          { neuronId: 'n-b', delay: 0.3, boost: 42 },
          { neuronId: 'n-cb1', delay: 0.85, boost: 44 },
          { neuronId: 'n-cb2', delay: 1.5, boost: 40 },
          { neuronId: 'n-bs1', delay: 1.8, boost: 42 },
        ],
      },
    ],
  },
];

export const COGNITIVE_SCENARIO_BY_ID: Record<CognitiveSimId, CognitiveScenario> =
  Object.fromEntries(COGNITIVE_SCENARIOS.map((s) => [s.id, s])) as Record<
    CognitiveSimId,
    CognitiveScenario
  >;
