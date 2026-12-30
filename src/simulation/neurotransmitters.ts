import { NeurotransmitterId } from './types';

export interface NeurotransmitterProfile {
  id: NeurotransmitterId;
  label: string;
  shortLabel: string;
  formula: string;
  kind: string;
  receptorLabel: string;
  transporterLabel: string;
  ionLabel: string;
  primaryColor: string;
  vesicleColor: string;
  glowColor: string;
  effectorAColor: string;
  effectorBColor: string;
  releaseSpeed: number;
  reuptakeStrength: number;
  bindDurationSec: number;
  summary: string;
  receptorDetail: string;
  reuptakeDetail: string;
}

export const NEUROTRANSMITTERS: NeurotransmitterProfile[] = [
  {
    id: 'glutammato',
    label: 'Glutammato',
    shortLabel: 'Glutammato',
    formula: 'Acceleratore',
    kind: 'Messaggio rapido',
    receptorLabel: 'Porte veloci (AMPA / NMDA)',
    transporterLabel: 'Pompa di pulizia (EAAT)',
    ionLabel: 'Scintilla rapida (Na⁺ / Ca²⁺)',
    primaryColor: '#fbbf24',
    vesicleColor: '#f59e0b',
    glowColor: '#fde68a',
    effectorAColor: '#fde68a',
    effectorBColor: '#5eead4',
    releaseSpeed: 1.18,
    reuptakeStrength: 0.72,
    bindDurationSec: 1.05,
    summary:
      'È il messaggero più comune del cervello: accende subito il neurone successivo e aiuta a fissare i nuovi ricordi.',
    receptorDetail:
      'Apre velocemente le “porte” del neurone ricevente lasciando entrare l’energia necessaria per farlo reagire.',
    reuptakeDetail:
      'Dopo il passaggio, speciali pompe lo ripuliscono subito per evitare che il neurone resti troppo eccitato.',
  },
  {
    id: 'dopamina',
    label: 'Dopamina',
    shortLabel: 'Dopamina',
    formula: 'Motivazione',
    kind: 'Messaggio guida',
    receptorLabel: 'Recettori D1 / D2',
    transporterLabel: 'Pompa di riciclo (DAT)',
    ionLabel: 'Segnale di rinforzo',
    primaryColor: '#38bdf8',
    vesicleColor: '#0284c7',
    glowColor: '#bae6fd',
    effectorAColor: '#7dd3fc',
    effectorBColor: '#67e8f9',
    releaseSpeed: 0.88,
    reuptakeStrength: 0.82,
    bindDurationSec: 1.55,
    summary:
      'Ci dà la spinta ad agire, ci aiuta a muoverci con fluidità e segnala quando qualcosa ci piace o ci premia.',
    receptorDetail:
      'Agisce come un interruttore graduale che prepara il neurone a rispondere meglio alle esperienze utili.',
    reuptakeDetail:
      'Viene recuperata dal neurone di partenza per essere riutilizzata nei messaggi successivi.',
  },
  {
    id: 'serotonina',
    label: 'Serotonina',
    shortLabel: 'Serotonina',
    formula: 'Umore',
    kind: 'Messaggio di equilibrio',
    receptorLabel: 'Recettori 5-HT',
    transporterLabel: 'Pompa di riciclo (SERT)',
    ionLabel: 'Segnale distensivo',
    primaryColor: '#c084fc',
    vesicleColor: '#9333ea',
    glowColor: '#e9d5ff',
    effectorAColor: '#d8b4fe',
    effectorBColor: '#f0abfc',
    releaseSpeed: 0.72,
    reuptakeStrength: 0.88,
    bindDurationSec: 1.85,
    summary:
      'Aiuta a regolare umore, calma, sonno e capacità del cervello di adattarsi ai cambiamenti.',
    receptorDetail:
      'Invia un segnale dolce e duraturo che rende i collegamenti più stabili ed elastici nel tempo.',
    reuptakeDetail:
      'Di solito viene riassorbita subito: i farmaci SSRI la lasciano invece agire più a lungo nello spazio tra i due neuroni.',
  },
];

export const NEUROTRANSMITTER_BY_ID: Record<NeurotransmitterId, NeurotransmitterProfile> =
  Object.fromEntries(NEUROTRANSMITTERS.map((n) => [n.id, n])) as Record<
    NeurotransmitterId,
    NeurotransmitterProfile
  >;
