import { NeuronType, PovRouteId } from './types';

export interface PovSegment {
  synapseId: string;
  fromId: string;
  toId: string;
  type: NeuronType;
  label: string;
  axonNote: string;
  cleftNote: string;
  arrivalNote: string;
}

export interface PovRoute {
  id: PovRouteId;
  title: string;
  shortTitle: string;
  subtitle: string;
  accent: 'amber' | 'teal';
  segments: PovSegment[];
}

export const POV_ROUTES: PovRoute[] = [
  {
    id: 'visiva_memoria',
    title: 'Da un’immagine a un ricordo',
    shortTitle: 'Vista → Memoria',
    subtitle: '3 tappe · Vista → Idee → Scelte → Memoria',
    accent: 'amber',
    segments: [
      {
        synapseId: 's-d1-h2',
        fromId: 'n-d1',
        toId: 'n-h2',
        type: 'excitatory',
        label: 'Vista → Idee 1',
        axonNote:
          'Lo sguardo cattura un’immagine: la scintilla elettrica corre veloce lungo il filo isolato.',
        cleftNote:
          'Il filo finisce qui: il messaggio si trasforma in minuscole sfere chimiche che saltano al neurone vicino.',
        arrivalNote:
          'Il neurone delle idee riceve l’immagine, si accende d’oro e passa il testimone avanti.',
      },
      {
        synapseId: 's-h2-h4',
        fromId: 'n-h2',
        toId: 'n-h4',
        type: 'excitatory',
        label: 'Idee 1 → Scelte',
        axonNote:
          'L’informazione si sposta verso la parte anteriore del cervello, dove valutiamo ciò che è importante.',
        cleftNote:
          'Nuovo passaggio chimico nello spazio tra i due neuroni: le porte di ricezione si aprono subito.',
        arrivalNote:
          'Il neurone delle scelte decide che vale la pena ricordare questa immagine.',
      },
      {
        synapseId: 's-h4-out3',
        fromId: 'n-h4',
        toId: 'n-out3',
        type: 'excitatory',
        label: 'Scelte → Memoria',
        axonNote:
          'Ultimo tratto verso la zona che conserva i ricordi più duraturi.',
        cleftNote:
          'Se questo percorso viene ripetuto più volte, il ponte diventa sempre più forte e facile da ritrovare.',
        arrivalNote:
          'Arrivo a destinazione: l’immagine entra nella memoria a lungo termine.',
      },
    ],
  },
  {
    id: 'sensoriale_corticale',
    title: 'Dentro il passaggio tra due neuroni',
    shortTitle: 'Sensazione → Sinapsi',
    subtitle: 'Passaggio ravvicinato tra le sfere chimiche · Senso A → Centrale → Risposta',
    accent: 'amber',
    segments: [
      {
        synapseId: 's-a-hero',
        fromId: 'n-a',
        toId: 'n-hero',
        type: 'excitatory',
        label: 'Senso A → Centrale',
        axonNote:
          'Stai viaggiando subito dietro a una scintilla che parte dai sensi verso il centro del cervello.',
        cleftNote:
          'Alla fine del filo, piccole bolle rilasciano messaggeri chimici che svegliano il neurone centrale.',
        arrivalNote:
          'Il neurone centrale si illumina e integra il segnale ricevuto dai sensi.',
      },
      {
        synapseId: 's-hero-out1',
        fromId: 'n-hero',
        toId: 'n-out1',
        type: 'excitatory',
        label: 'Centrale → Risposta',
        axonNote:
          'Ripartiamo dal neurone centrale lungo il collegamento principale verso la risposta mentale.',
        cleftNote:
          'Rallentiamo davanti alla connessione dettagliata: guarda le bolle aprirsi, le molecole legarsi alle porte e l’energia entrare!',
        arrivalNote:
          'Il segnale raggiunge il neurone di risposta completando il pensiero.',
      },
    ],
  },
  {
    id: 'uditiva_motoria',
    title: 'Come il cervello mette il freno',
    shortTitle: 'Suono & Freno',
    subtitle: 'Un segnale che accende seguito da uno che calma · Udito → Freno → Movimento',
    accent: 'teal',
    segments: [
      {
        synapseId: 's-v1-inh1',
        fromId: 'n-v1',
        toId: 'n-inh1',
        type: 'excitatory',
        label: 'Udito → Freno 1',
        axonNote:
          'Un suono viaggia senza rivestimento isolante, un po’ più lentamente, fino al neurone calmante.',
        cleftNote:
          'Il messaggio sveglia il “freno naturale” (in verde acqua), pronto a evitare reazioni eccessive.',
        arrivalNote:
          'Il freno si accende e prepara un segnale distensivo diretto ai muscoli.',
      },
      {
        synapseId: 's-inh1-out2',
        fromId: 'n-inh1',
        toId: 'n-out2',
        type: 'inhibitory',
        label: 'Freno 1 → Movimento',
        axonNote:
          'Ora cavalchi un segnale calmante verde acqua: il suo compito è rallentare, non accelerare.',
        cleftNote:
          'Questo messaggio tiene chiuse le porte del neurone motorio evitando movimenti bruschi o inutili.',
        arrivalNote:
          'Il movimento viene modulato e mantenuto sotto controllo.',
      },
    ],
  },
  {
    id: 'cervelletto_moto',
    title: 'Dal cervelletto al gesto perfetto',
    shortTitle: 'Cervelletto → Moto',
    subtitle: '3 tappe · Udito → Cervelletto → Precisione → Movimento',
    accent: 'teal',
    segments: [
      {
        synapseId: 's-v1-cb1',
        fromId: 'n-v1',
        toId: 'n-cb1',
        type: 'excitatory',
        label: 'Udito → Cervelletto',
        axonNote:
          'Dall’orecchio interno parte un segnale sull’equilibrio che scende rapido verso il cervelletto.',
        cleftNote:
          'I messaggeri chimici avvisano subito il centro della postura di un piccolo cambio di inclinazione.',
        arrivalNote:
          'Il cervelletto riceve i dati e si prepara a calcolare la correzione giusta.',
      },
      {
        synapseId: 's-cb1-cb2',
        fromId: 'n-cb1',
        toId: 'n-cb2',
        type: 'excitatory',
        label: 'Cervelletto → Precisione',
        axonNote:
          'Attraversiamo l’interno del cervelletto verso la cellula di Purkinje che rifinisce ogni gesto.',
        cleftNote:
          'Qui nasce la regolazione fine: non si tratta di fermare il gesto, ma di renderlo scorrevole.',
        arrivalNote:
          'La cellula di precisione si accende di verde acqua pronta a calibrare la spinta.',
      },
      {
        synapseId: 's-cb2-out2',
        fromId: 'n-cb2',
        toId: 'n-out2',
        type: 'inhibitory',
        label: 'Precisione → Movimento',
        axonNote:
          'L’impulso calmante risale verso il comando dei muscoli per eliminare errori e tremori.',
        cleftNote:
          'Dosando il freno con precisione millimetrica il movimento resta elegante e stabile.',
        arrivalNote:
          'Arrivo al comando motorio: il gesto esce fluido e ben bilanciato.',
      },
    ],
  },
];

export const POV_ROUTE_BY_ID: Record<PovRouteId, PovRoute> = Object.fromEntries(
  POV_ROUTES.map((r) => [r.id, r]),
) as Record<PovRouteId, PovRoute>;
