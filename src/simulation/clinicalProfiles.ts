import { ClinicalProfileId, SimParams } from './types';

export interface ClinicalProfile {
  id: ClinicalProfileId;
  label: string;
  shortLabel: string;
  category: 'baseline' | 'farmaco' | 'patologia';
  summary: string;
  mechanism: string;
  effectOnSpikes: string;
  effectOnPlasticity: string;
  params: Partial<SimParams>;
  synapticGain: number;
  plasticityMult: number;
  weightScale: number;
  weightOverrides?: Record<string, number>;
  seizureVolley?: boolean;
  accent: 'slate' | 'amber' | 'teal' | 'rose';
}

export const CLINICAL_PROFILES: ClinicalProfile[] = [
  {
    id: 'baseline',
    label: 'Cervello normale (Riferimento)',
    shortLabel: 'Normale',
    category: 'baseline',
    summary: 'Equilibrio sano tra segnali che attivano, segnali che calmano e capacità di imparare.',
    mechanism: 'I collegamenti e l’isolamento dei neuroni funzionano in modo armonioso.',
    effectOnSpikes: 'I segnali partono solo quando serve e viaggiano in modo ordinato.',
    effectOnPlasticity: 'La memoria riesce a rinforzare normalmente i percorsi usati più spesso.',
    params: {
      stimulusCurrent: 0.35,
      thresholdMv: -55,
      myelination: 0.85,
      inhibitionGain: 0.55,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.24,
      ttxBlocked: false,
    },
    synapticGain: 1.0,
    plasticityMult: 1.0,
    weightScale: 1.0,
    accent: 'slate',
  },
  // Farmaci
  {
    id: 'ssri',
    label: 'SSRI (es. antidepressivi)',
    shortLabel: 'SSRI · Umore',
    category: 'farmaco',
    summary: 'Lascia la serotonina più a lungo tra i neuroni, favorendo equilibrio e flessibilità mentale.',
    mechanism:
      'Rallenta il “riciclo” della serotonina nello spazio tra un neurone e l’altro (puoi vederlo dal vivo nella scheda Sinapsi).',
    effectOnSpikes: 'Segnali più stabili, con meno reazioni improvvise o eccessive.',
    effectOnPlasticity: 'Aumenta la capacità dei collegamenti di adattarsi e rinforzarsi (+35%).',
    params: {
      stimulusCurrent: 0.35,
      thresholdMv: -55,
      myelination: 0.88,
      inhibitionGain: 0.62,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.34,
      ttxBlocked: false,
    },
    synapticGain: 1.12,
    plasticityMult: 1.35,
    weightScale: 1.05,
    accent: 'teal',
  },
  {
    id: 'na_blocker',
    label: 'Anestetico locale (Blocca segnali)',
    shortLabel: 'Anestetico',
    category: 'farmaco',
    summary: 'Ferma la scintilla elettrica alla partenza: come quando il dentista addormenta un nervo.',
    mechanism:
      'Chiude i piccoli canali che fanno entrare la carica nel neurone, impedendo al messaggio di partire.',
    effectOnSpikes: 'Nessun impulso viaggia lungo i fili; arrivano solo lievi vibrazioni locali.',
    effectOnPlasticity: 'Si ferma perché i neuroni non si passano più messaggi completi.',
    params: {
      stimulusCurrent: 0.65,
      thresholdMv: -55,
      myelination: 0.85,
      inhibitionGain: 0.55,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.24,
      ttxBlocked: true,
    },
    synapticGain: 0.85,
    plasticityMult: 0.0,
    weightScale: 1.0,
    accent: 'rose',
  },
  {
    id: 'benzodiazepina',
    label: 'Calmante (Benzodiazepina)',
    shortLabel: 'Calmante',
    category: 'farmaco',
    summary: 'Potenzia il freno naturale del cervello per ridurre agitazione e segnali eccessivi.',
    mechanism:
      'Rende più efficace il messaggio calmante (in verde acqua), aiutando i neuroni a rilassarsi.',
    effectOnSpikes: 'Gli impulsi diventano molto più rari e smorzati.',
    effectOnPlasticity: 'Un po’ più lenta perché la rete è più calma del normale.',
    params: {
      stimulusCurrent: 0.25,
      thresholdMv: -50,
      myelination: 0.85,
      inhibitionGain: 1.0,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.16,
      ttxBlocked: false,
    },
    synapticGain: 0.84,
    plasticityMult: 0.65,
    weightScale: 0.95,
    accent: 'teal',
  },
  {
    id: 'nmda_blocker',
    label: 'Protettore neuroni (es. Memantina)',
    shortLabel: 'Protettore',
    category: 'farmaco',
    summary: 'Attenua gli stimoli troppo intensi proteggendo i neuroni dal sovraccarico.',
    mechanism:
      'Riduce l’apertura delle porte di ricezione più sensibili, evitando un eccesso continuo di segnali.',
    effectOnSpikes: 'Attività un po’ più debole ma regolare e controllata.',
    effectOnPlasticity: 'I cambiamenti di memoria diventano molto lenti (−85%).',
    params: {
      stimulusCurrent: 0.35,
      thresholdMv: -55,
      myelination: 0.85,
      inhibitionGain: 0.58,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: false,
      learningRate: 0.06,
      ttxBlocked: false,
    },
    synapticGain: 0.78,
    plasticityMult: 0.15,
    weightScale: 0.96,
    accent: 'amber',
  },
  // Patologie
  {
    id: 'epilessia',
    label: 'Epilessia (Scariche a tempesta)',
    shortLabel: 'Epilessia',
    category: 'patologia',
    summary: 'Il freno naturale cede e grandi ondate di impulsi accendono tutto il cervello insieme.',
    mechanism:
      'Troppo segnale che attiva e troppo poco freno calmante creano un effetto “valanga” che si ripete a ondate.',
    effectOnSpikes: 'Lampi fortissimi e simultanei su quasi tutte le aree cerebrali.',
    effectOnPlasticity: 'Rinforzi disordinati causati dall’eccesso di attività insieme.',
    params: {
      stimulusCurrent: 1.05,
      thresholdMv: -61,
      myelination: 0.95,
      inhibitionGain: 0.08,
      speed: 0.65,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.28,
      ttxBlocked: false,
    },
    synapticGain: 1.48,
    plasticityMult: 1.25,
    weightScale: 1.25,
    seizureVolley: true,
    accent: 'rose',
  },
  {
    id: 'alzheimer',
    label: 'Alzheimer (Memoria indebolita)',
    shortLabel: 'Alzheimer',
    category: 'patologia',
    summary: 'I collegamenti tra i neuroni si assottigliano e i ricordi faticano a formarsi e tornare.',
    mechanism:
      'I segnali passano con molta meno forza tra le cellule, soprattutto lungo le vie che portano alla memoria.',
    effectOnSpikes: 'Messaggi fiocchi che spesso si spengono prima di arrivare a destinazione.',
    effectOnPlasticity: 'Molto ridotta (−80%): diventa difficile consolidare nuove informazioni.',
    params: {
      stimulusCurrent: 0.2,
      thresholdMv: -52,
      myelination: 0.45,
      inhibitionGain: 0.55,
      speed: 0.55,
      spontaneous: false,
      learningEnabled: true,
      learningRate: 0.08,
      ttxBlocked: false,
    },
    synapticGain: 0.64,
    plasticityMult: 0.2,
    weightScale: 0.48,
    accent: 'amber',
  },
  {
    id: 'sclerosi_multipla',
    label: 'Sclerosi Multipla (Cavi lenti)',
    shortLabel: 'Sclerosi Multipla',
    category: 'patologia',
    summary: 'Come un cavo elettrico con la guaina usurata: il segnale passa ma arriva molto più tardi.',
    mechanism:
      'Il rivestimento isolante attorno ai fili dei neuroni si assottiglia, rallentando drasticamente la corsa degli impulsi.',
    effectOnSpikes: 'Velocità crollata (circa 4 m/s invece di oltre 70 m/s).',
    effectOnPlasticity: 'Più debole perché i segnali in ritardo non si incontrano più nel momento giusto.',
    params: {
      stimulusCurrent: 0.55,
      thresholdMv: -54,
      myelination: 0.08,
      inhibitionGain: 0.48,
      speed: 0.6,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.16,
      ttxBlocked: false,
    },
    synapticGain: 0.82,
    plasticityMult: 0.55,
    weightScale: 0.9,
    accent: 'amber',
  },
  {
    id: 'parkinson',
    label: 'Parkinson (Freno sui movimenti)',
    shortLabel: 'Parkinson',
    category: 'patologia',
    summary: 'Un freno troppo forte sulla zona del movimento rende difficile avviare le azioni.',
    mechanism:
      'La mancanza di dopamina aumenta l’azione frenante verso l’uscita motoria (Movimento).',
    effectOnSpikes: 'I segnali diretti ai muscoli arrivano più deboli e con maggiore ritardo.',
    effectOnPlasticity: 'Rallentata soprattutto nei collegamenti legati al movimento.',
    params: {
      stimulusCurrent: 0.28,
      thresholdMv: -51,
      myelination: 0.78,
      inhibitionGain: 0.88,
      speed: 0.55,
      spontaneous: true,
      learningEnabled: true,
      learningRate: 0.14,
      ttxBlocked: false,
    },
    synapticGain: 0.85,
    plasticityMult: 0.5,
    weightScale: 0.92,
    weightOverrides: {
      's-hero-out2': 0.3,
      's-h3-out2': 0.28,
      's-inh1-out2': 1.45,
      's-inh3-out2': 1.4,
    },
    accent: 'rose',
  },
];

export const CLINICAL_PROFILE_BY_ID: Record<ClinicalProfileId, ClinicalProfile> =
  Object.fromEntries(CLINICAL_PROFILES.map((p) => [p.id, p])) as Record<
    ClinicalProfileId,
    ClinicalProfile
  >;
