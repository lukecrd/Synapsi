export type HelpCategory =
  | 'viste'
  | 'simulazioni'
  | 'clinica'
  | 'azioni'
  | 'parametri'
  | 'stdp'
  | 'scena';

export interface FunctionExplanation {
  id: string;
  label: string;
  category: HelpCategory;
  short: string;
  detail: string;
}

export const HELP_CATEGORIES: { id: 'tutte' | HelpCategory; label: string }[] = [
  { id: 'tutte', label: 'Tutte' },
  { id: 'viste', label: 'Esplorazione' },
  { id: 'simulazioni', label: 'Storie' },
  { id: 'clinica', label: 'Salute' },
  { id: 'azioni', label: 'Pulsanti' },
  { id: 'parametri', label: 'Regolazioni' },
  { id: 'stdp', label: 'Memoria' },
  { id: 'scena', label: 'Cosa vedi in 3D' },
];

export const FUNCTION_EXPLANATIONS: FunctionExplanation[] = [
  // Esplorazione
  {
    id: 'view-rete',
    label: 'Cervello',
    category: 'viste',
    short: 'Mostra l’intero cervello 3D con i neuroni che si passano messaggi in diretta.',
    detail:
      'Qui vedi 18 neuroni disposti dentro una sagoma trasparente del cervello: quelli che ricevono dai sensi, quelli che collegano le idee, quelli che frenano le distrazioni (verde acqua), il Cervelletto (equilibrio e precisione), il Tronco encefalico (ritmo e riflessi) e quelli che danno la risposta o il movimento.',
  },
  {
    id: 'view-neurone',
    label: 'Neurone',
    category: 'viste',
    short: 'Avvicina la vista a un singolo neurone per scoprirne tutte le parti.',
    detail:
      'Puoi osservare il corpo centrale, i rami che ascoltano i segnali dei vicini e il lungo filo isolato che fa correre il messaggio. Con «Apri l’interno» separi i rivestimenti per guardare come è fatto dentro.',
  },
  {
    id: 'view-sinapsi',
    label: 'Sinapsi',
    category: 'viste',
    short: 'Zoom ravvicinato sullo spazio piccolissimo dove due neuroni si parlano.',
    detail:
      'I neuroni non si toccano mai del tutto: tra loro c’è un minuscolo spazio. Quando arriva un impulso, si aprono piccole bolle piene di messaggeri chimici che attraversano lo spazio, aprono le porte sul neurone vicino e gli trasmettono il messaggio.',
  },
  {
    id: 'view-apprendimento',
    label: 'Impara',
    category: 'viste',
    short: 'Fai allenare i neuroni e guarda come un collegamento diventa più forte.',
    detail:
      'In questa modalità i collegamenti tra i neuroni cambiano forza da soli quando vengono usati insieme, proprio come succede nella nostra mente quando ripetiamo qualcosa fino a ricordarlo bene.',
  },
  {
    id: 'view-simulazioni',
    label: 'Storie',
    category: 'viste',
    short: 'Piccole storie animate che mostrano come impariamo, ricordiamo e ci concentriamo.',
    detail:
      'Scegli una storia e osserva con calma sul modello 3D cosa accade passo dopo passo quando impari una nuova frase, riaffiora un vecchio ricordo, dormi o filtri una distrazione.',
  },
  {
    id: 'view-clinica',
    label: 'Salute',
    category: 'viste',
    short: 'Scopri in modo semplice come farmaci e condizioni di salute cambiano i segnali.',
    detail:
      'Mette a confronto il cervello in equilibrio con esempi semplificati di farmaci (come antidepressivi o calmanti) e condizioni come epilessia, Alzheimer, sclerosi multipla e Parkinson.',
  },
  {
    id: 'view-pov',
    label: 'Viaggio 3D',
    category: 'viste',
    short: 'Vola accanto a un segnale elettrico mentre attraversa il cervello da vicino.',
    detail:
      'La camera segue il percorso del messaggio lungo i fili rivestiti, rallenta nello spazio tra due neuroni per farti vedere il passaggio chimico e arriva fino alla destinazione finale.',
  },

  // Salute
  {
    id: 'clin-baseline',
    label: 'Normale (cervello in equilibrio)',
    category: 'clinica',
    short: 'Riporta tutto ai valori normali per fare un confronto chiaro.',
    detail:
      'È il punto di partenza: segnali veloci al punto giusto, freni naturali equilibrati e piena capacità di rafforzare i ricordi.',
  },
  {
    id: 'clin-ssri',
    label: 'SSRI (es. antidepressivi)',
    category: 'clinica',
    short: 'Lascia la serotonina un po’ più a lungo tra i neuroni, aiutando umore ed equilibrio.',
    detail:
      'Rallenta la pulizia della serotonina nello spazio tra due neuroni: così il messaggio distensivo dura di più e la mente si adatta più facilmente a nuovi percorsi positivi.',
  },
  {
    id: 'clin-na_blocker',
    label: 'Anestetico locale (blocca segnali)',
    category: 'clinica',
    short: 'Ferma temporaneamente i messaggi elettrici, come accade dal dentista.',
    detail:
      'Chiude i passaggi che fanno partire la scintilla elettrica lungo il filo. I neuroni restano intatti e sentono i piccoli segnali in arrivo, ma non riescono a spedirli oltre.',
  },
  {
    id: 'clin-benzodiazepina',
    label: 'Calmante (Benzodiazepina)',
    category: 'clinica',
    short: 'Rinforza il freno naturale del cervello per rallentare agitazione e ansia.',
    detail:
      'Aiuta i neuroni verde acqua a lavorare di più: i messaggi troppo forti vengono smorzati e tutto il cervello ritrova un ritmo più calmo e disteso.',
  },
  {
    id: 'clin-nmda_blocker',
    label: 'Protettore neuroni (es. Memantina)',
    category: 'clinica',
    short: 'Riduce gli stimoli eccessivi proteggendo i neuroni dal sovraccarico.',
    detail:
      'Limita leggermente alcune porte di ricezione troppo sollecitate. Questo rende più lenta la formazione di nuovi legami, ma evita che i neuroni si affatichino troppo.',
  },
  {
    id: 'clin-epilessia',
    label: 'Epilessia (scariche a tempesta)',
    category: 'clinica',
    short: 'Il freno naturale è troppo debole e i neuroni si accendono tutti insieme.',
    detail:
      'Senza abbastanza neuroni verde acqua a tenere il ritmo, i segnali si rincorrono e rimbalzano rapidamente su tutto il cervello creando improvvise ondate luminose.',
  },
  {
    id: 'clin-alzheimer',
    label: 'Alzheimer (memoria indebolita)',
    category: 'clinica',
    short: 'I collegamenti diventano più deboli e i ricordi faticano a passare.',
    detail:
      'Riduce la forza dei ponti tra i neuroni e rende molto più difficile fissare cose nuove. Se premi «Testa ricordo», vedrai che il segnale si spegne prima di arrivare alla fine.',
  },
  {
    id: 'clin-sclerosi_multipla',
    label: 'Sclerosi Multipla (cavi lenti)',
    category: 'clinica',
    short: 'Il rivestimento isolante dei fili si consuma e i messaggi rallentano molto.',
    detail:
      'Senza la guaina protettiva, l’impulso elettrico non riesce più a fare i suoi rapidi balzi in avanti e avanza lentamente, arrivando in ritardo a destinazione.',
  },
  {
    id: 'clin-parkinson',
    label: 'Parkinson (freno sui movimenti)',
    category: 'clinica',
    short: 'Il circuito del movimento è troppo frenato e partire richiede più fatica.',
    detail:
      'Quando cala la dopamina, i freni interni restano troppo tirati proprio verso il neurone che comanda il movimento: il pensiero c’è, ma l’azione fa più fatica ad avviarsi.',
  },

  // Storie
  {
    id: 'cog-frase',
    label: 'Imparare una frase',
    category: 'simulazioni',
    short: 'Ripetendo parole nello stesso ordine il percorso tra i neuroni diventa sempre più forte.',
    detail:
      'Imparare una nuova frase significa collegare parole e idee nella sequenza giusta. Più la ripeti, più il ponte tra Senso A, Centrale e Risposta si rafforza finché basta sentire la prima parola per ricordare tutto il resto.',
  },
  {
    id: 'cog-ricordo',
    label: 'Accensione di un ricordo',
    category: 'simulazioni',
    short: 'Un piccolo indizio (un profumo, una canzone) riaccende subito tutta la scena.',
    detail:
      'I ricordi già fissati hanno collegamenti molto robusti. Un solo dettaglio iniziale basta a far partire una reazione a catena che riporta a galla l’intera memoria.',
  },
  {
    id: 'cog-sonno',
    label: 'Pulizia della memoria nel sonno',
    category: 'simulazioni',
    short: 'Mentre dormiamo il cervello ripassa le cose utili e abbassa quelle inutili.',
    detail:
      'Al riparo dai rumori del giorno, il cervello rivede velocemente le sequenze importanti per fissarle e rende più deboli i collegamenti secondari così da essere più lucido al risveglio.',
  },
  {
    id: 'cog-attenzione',
    label: 'Concentrazione e distrazioni',
    category: 'simulazioni',
    short: 'I neuroni verde acqua zittiscono le distrazioni così passa solo ciò che serve.',
    detail:
      'Concentrarsi significa soprattutto filtrare il rumore di fondo. Mentre Senso C prova a distrarre, il neurone Freno 1 lo smorza e lascia strada libera ai segnali utili.',
  },
  {
    id: 'cog-riflesso',
    label: 'Riflesso immediato',
    category: 'simulazioni',
    short: 'Un segnale corre su una corsia super veloce per farci reagire senza pensarci.',
    detail:
      'Quando ritiri la mano da qualcosa che scotta, i messaggi viaggiano lungo fili ben isolati e con i freni quasi spenti, arrivando subito al comando del movimento.',
  },
  {
    id: 'cog-oblio',
    label: 'Dimenticare pian piano',
    category: 'simulazioni',
    short: 'Come un sentiero non più percorso, un legame poco usato si affievolisce.',
    detail:
      'Se un’informazione non viene più ripetuta o arrivano segnali fuori tempo, il ponte tra i neuroni perde forza e lo stesso indizio produce una risposta sempre più debole.',
  },
  {
    id: 'cog-equilibrio',
    label: 'Equilibrio e coordinazione',
    category: 'simulazioni',
    short: 'Il cervelletto e il tronco encefalico collaborano per rendere ogni gesto fluido e stabile.',
    detail:
      'Ricevendo segnali dai sensi e dall’orecchio interno, il cervelletto rifinisce i movimenti tramite le cellule di Purkinje (verde acqua), mentre il tronco encefalico sostiene postura, ritmo di base e riflessi automatici.',
  },

  // Pulsanti
  {
    id: 'action-stimola',
    label: 'Invia segnale',
    category: 'azioni',
    short: 'Dà una piccola scossa al neurone scelto per vederlo accendersi (tasto Spazio).',
    detail:
      'È come dare un colpetto a un campanello: il neurone scelto invia subito un lampo elettrico lungo i suoi fili verso i vicini (a meno che tu non abbia attivato «Blocca impulsi»).',
  },
  {
    id: 'action-ttx',
    label: 'Blocca impulsi',
    category: 'azioni',
    short: 'Spegne temporaneamente la partenza delle scintille elettriche nei neuroni.',
    detail:
      'Funziona come un anestetico locale: impedisce al messaggio di partire lungo il filo, permettendoti di capire cosa succede quando la comunicazione elettrica viene interrotta.',
  },
  {
    id: 'action-pausa',
    label: 'Pausa / Riprendi',
    category: 'azioni',
    short: 'Ferma il tempo per osservare con calma una scena in 3D.',
    detail:
      'Congela gli impulsi e i grafici nell’istante esatto che ti interessa. Anche in pausa puoi ruotare e avvicinare il cervello con il mouse.',
  },
  {
    id: 'action-orbita',
    label: 'Rotazione lenta',
    category: 'azioni',
    short: 'Fa girare dolcemente la vista attorno al cervello da sola.',
    detail:
      'Utile per ammirare la forma tridimensionale delle aree cerebrali e dei collegamenti senza dover trascinare continuamente con il mouse.',
  },
  {
    id: 'action-etichette',
    label: 'Etichette 3D',
    category: 'azioni',
    short: 'Mostra o nasconde i nomi fluttuanti sopra le zone del cervello.',
    detail:
      'Ti aiuta a capire a colpo d’occhio cosa fa ogni parte del modello. Se preferisci una vista completamente pulita, puoi nasconderle con un clic.',
  },
  {
    id: 'action-audio',
    label: 'Suoni',
    category: 'azioni',
    short: 'Riproduce un delicato suono ogni volta che un neurone si attiva o impara.',
    detail:
      'Ogni impulso che parte e ogni collegamento che si rafforza o si indebolisce produce un piccolo tono morbido: così puoi anche ascoltare il ritmo del cervello.',
  },
  {
    id: 'action-cattura',
    label: 'Salva immagine',
    category: 'azioni',
    short: 'Salva sul tuo dispositivo una foto della schermata 3D attuale.',
    detail:
      'Perfetto se vuoi conservare un’inquadratura interessante, condividerla o usarla in una presentazione.',
  },
  {
    id: 'action-reset',
    label: 'Ricomincia',
    category: 'azioni',
    short: 'Rimette i neuroni a riposo e riporta la camera al punto di partenza.',
    detail:
      'Pulisce il contatore degli impulsi e i segnali in corso, riportando la vista centrata e comoda.',
  },
  {
    id: 'action-nascondi',
    label: 'Nascondi / Mostra menu',
    category: 'azioni',
    short: 'Chiude il menu a sinistra per vedere il cervello a tutto schermo (tasto H).',
    detail:
      'Fa scorrere di lato il pannello lasciando una piccola linguetta per riaprirlo in qualsiasi momento.',
  },
  {
    id: 'action-guida',
    label: 'Guida semplice',
    category: 'azioni',
    short: 'Apre questa finestra con spiegazioni chiare per ogni funzione (tasto G).',
    detail:
      'Raccoglie in linguaggio semplice tutto quello che vedi sullo schermo, i pulsanti, le storie guidate e i consigli per esplorare al meglio il modello.',
  },

  // Regolazioni
  {
    id: 'trace-osc',
    label: 'Onda elettrica',
    category: 'parametri',
    short: 'Mostra il battito elettrico del neurone scelto mentre carica e si scarica.',
    detail:
      'Quando la linea è bassa il neurone sta riposando. Se riceve abbastanza messaggi supera la riga tratteggiata («Soglia») e fa un rapido picco verso l’alto: è partito un impulso!',
  },
  {
    id: 'trace-raster',
    label: 'Attività recente',
    category: 'parametri',
    short: 'Una piccola timeline che mostra quali neuroni si sono accesi negli ultimi secondi.',
    detail:
      'Ogni riga è un neurone e ogni stanghetta verticale è un lampo emesso. Colpo d’occhio ideale per vedere se il cervello è calmo, ordinato o troppo agitato.',
  },
  {
    id: 'param-stimolo',
    label: 'Forza del segnale',
    category: 'parametri',
    short: 'Decide quanta energia di fondo ricevono i neuroni dei sensi.',
    detail:
      'Più alzi questo cursore, più spesso i neuroni si accendono e si passano messaggi a catena. In «Sinapsi» aumenta il ritmo delle bolle chimiche.',
  },
  {
    id: 'param-mielina',
    label: 'Isolamento dei fili',
    category: 'parametri',
    short: 'Controlla quanto sono ben rivestiti i fili del cervello e quanto corrono i segnali.',
    detail:
      'Proprio come la guaina di un cavo elettrico, questo rivestimento (mielina) permette al segnale di fare rapidi balzi. Se lo abbassi il messaggio viaggia molto più piano.',
  },
  {
    id: 'param-gaba',
    label: 'Freno naturale',
    category: 'parametri',
    short: 'Regola la forza dei neuroni verde acqua che calmano e tengono l’ordine.',
    detail:
      'Un cervello sano bilancia sempre l’acceleratore e il freno. Alzando questo valore i segnali superflui vengono fermati più facilmente.',
  },
  {
    id: 'param-esplodi',
    label: 'Apri l’interno',
    category: 'parametri',
    short: 'Allontana i rivestimenti del neurone per sbirciare come è fatto dentro.',
    detail:
      'Disponibile nella vista «Neurone»: separa delicatamente i segmenti isolanti e le parti esterne così puoi osservare la struttura centrale.',
  },
  {
    id: 'param-soglia',
    label: 'Sensibilità allo scatto',
    category: 'parametri',
    short: 'Stabilisce quanto è facile o difficile far partire un impulso.',
    detail:
      'Con valori bassi il neurone è molto sensibile e scatta anche con un piccolo segnale; con valori alti serve un messaggio più forte per attivarlo.',
  },
  {
    id: 'param-velocita',
    label: 'Ritmo della scena',
    category: 'parametri',
    short: 'Rallenta tutto fino a un quarto della velocità o accelera per vedere più in fretta.',
    detail:
      'Perfetto quando vuoi seguire con calma un impulso lungo i fili, leggere le tappe di una storia o guardare bene le bolle chimiche nella sinapsi.',
  },
  {
    id: 'ion-bars',
    label: 'Cosa scorre dentro',
    category: 'parametri',
    short: 'Tre piccole barre che mostrano l’energia in entrata, in uscita e il segnale chimico.',
    detail:
      'La barra gialla mostra la carica che entra e accende la scintilla (Na⁺), quella azzurra la carica che esce per riportare calma (K⁺) e quella verde acqua il segnale chimico interno (Ca²⁺) che aiuta a memorizzare.',
  },
  {
    id: 'scenario-alfa',
    label: 'Cervello rilassato',
    category: 'parametri',
    short: 'Un ritmo calmo ed equilibrato, come quando sei tranquillo ma sveglio.',
    detail:
      'Combina segnale moderato, fili ben isolati e freno bilanciato: la rete scorre fluida senza picchi eccessivi.',
  },
  {
    id: 'scenario-cascata',
    label: 'Cervello molto attivo',
    category: 'parametri',
    short: 'Freni bassi e tanta energia: i segnali si propagano velocemente ovunque.',
    detail:
      'Mostra cosa accade quando l’acceleratore vince sul freno: molti neuroni si accendono uno dopo l’altro a valanga.',
  },
  {
    id: 'scenario-inibizione',
    label: 'Cervello frenato',
    category: 'parametri',
    short: 'Freno naturale al massimo per smorzare quasi tutti i segnali.',
    detail:
      'Fa vedere quanto sia prezioso il filtro: solo i messaggi davvero intensi riescono ad arrivare fino alla risposta.',
  },
  {
    id: 'scenario-demiel',
    label: 'Segnale rallentato',
    category: 'parametri',
    short: 'Riduce l’isolamento dei fili per osservare quanto cala la velocità.',
    detail:
      'Ti permette di confrontare a occhio la differenza tra un impulso che balza veloce e uno che avanza con lentezza.',
  },

  // Memoria
  {
    id: 'stdp-imp-a',
    label: 'Invia A',
    category: 'stdp',
    short: 'Manda un segnale dal primo sensore (Senso A) verso il centro.',
    detail:
      'È l’inizio del percorso che vogliamo insegnare al cervello: Senso A → Centrale → Risposta.',
  },
  {
    id: 'stdp-imp-b',
    label: 'Invia B',
    category: 'stdp',
    short: 'Manda un segnale dal secondo sensore (Senso B) per creare un’associazione.',
    detail:
      'Quando Senso A e Senso B arrivano vicini nel tempo, i neuroni capiscono che sono collegati e rafforzano il ponte.',
  },
  {
    id: 'stdp-imp-c',
    label: 'Invia C',
    category: 'stdp',
    short: 'Manda un segnale che sveglia anche il freno verde acqua.',
    detail:
      'Serve per vedere come i neuroni calmanti entrano in gioco e possono persino indebolire un collegamento se arrivano nel momento sbagliato.',
  },
  {
    id: 'stdp-coppia-ab',
    label: 'A poi B',
    category: 'stdp',
    short: 'Invia in fila Senso A e subito dopo Senso B per insegnare che stanno insieme.',
    detail:
      'Ripetere questo pulsante qualche volta è il modo più veloce per vedere il collegamento diventare sempre più forte.',
  },
  {
    id: 'stdp-auto',
    label: 'Allena da solo',
    category: 'stdp',
    short: 'Fa partire una serie automatica di prove finché il cervello non impara il percorso.',
    detail:
      'Perfetto per sederti e osservare dal vivo come la barra «Collegamento A → Risposta» cresce passo dopo passo fino al 100%.',
  },
  {
    id: 'stdp-reset-pesi',
    label: 'Ricomincia',
    category: 'stdp',
    short: 'Riporta tutti i collegamenti alla forza iniziale per fare un nuovo esperimento.',
    detail:
      'Azzera quello che i neuroni hanno imparato senza dover ricaricare la pagina.',
  },
  {
    id: 'stdp-eta',
    label: 'Rapidità memoria',
    category: 'stdp',
    short: 'Decide quanto in fretta i collegamenti diventano più forti o più deboli.',
    detail:
      'Valori bassi sono più lenti e realistici; valori alti mostrano cambiamenti immediati già dopo una o due prove.',
  },
  {
    id: 'stdp-toggle',
    label: 'Impara da solo',
    category: 'stdp',
    short: 'Accende o spegne la capacità dei neuroni di modificare i propri legami.',
    detail:
      'Se lo spegni, i collegamenti restano fissi così puoi provare il risultato senza cambiare nulla.',
  },
  {
    id: 'stdp-spontaneo',
    label: 'Attività di fondo',
    category: 'stdp',
    short: 'Lascia qualche piccolo lampo naturale di sottofondo anche quando non tocchi nulla.',
    detail:
      'Spegnendolo puoi fare esperimenti puliti dove gli unici cambiamenti arrivano dai pulsanti che premi tu.',
  },
  {
    id: 'stdp-goal',
    label: 'Collegamento A → Risposta',
    category: 'stdp',
    short: 'Ti dice quanto è diventato forte il ponte dal primo sensore fino alla risposta.',
    detail:
      'Quando la barra arriva al 100% compare «✓ Imparato!»: ora un piccolo segnale su A riesce a risvegliare facilmente la Risposta.',
  },
  {
    id: 'stdp-weights',
    label: 'Forza dei collegamenti e tasti − / +',
    category: 'stdp',
    short: 'Ogni barra mostra quanto è solido un ponte tra due neuroni e ti lascia regolarlo a mano.',
    detail:
      'Le barre gialle sono collegamenti che attivano; quelle verde acqua sono freni. Usa − per indebolire e + per rinforzare subito un legame.',
  },

  // Cosa vedi in 3D
  {
    id: 'scene-heatmap',
    label: 'Colori sui neuroni',
    category: 'scena',
    short: 'Giallo/ambra vuol dire «attiva!», verde acqua vuol dire «frena/calma».',
    detail:
      'Ogni volta che un neurone riceve un segnale, i suoi rami si illuminano di ambra se viene spinto ad attivarsi, oppure di verde acqua se viene invitato a stare calmo.',
  },
  {
    id: 'scene-astrociti',
    label: 'Cellule di supporto',
    category: 'scena',
    short: 'Le forme stellate trasparenti sullo sfondo che aiutano e nutrono i neuroni.',
    detail:
      'Nella realtà il cervello non ha solo neuroni: queste cellule stellate (astrociti) li sostengono, li nutrono e tengono pulito l’ambiente intorno a loro.',
  },
  {
    id: 'scene-ioni',
    label: 'Scintille nello spazio tra neuroni',
    category: 'scena',
    short: 'Palline luminose che attraversano il ponte e accendono il neurone successivo.',
    detail:
      'Nella vista «Sinapsi» vedi le bolle che si aprono, i messaggeri chimici che volano nello spazio tra i due neuroni e le piccole cariche che entrano attraverso le porte aperte.',
  },
  {
    id: 'scene-fasi',
    label: 'Stato del neurone (in alto a destra)',
    category: 'scena',
    short: 'Ti dice in diretta se il neurone scelto sta riposando, caricandosi o scattando.',
    detail:
      'Un neurone passa sempre da queste fasi: A riposo → In carica → Sta scattando! → In scarica → Breve pausa prima di poter ripartire.',
  },
  {
    id: 'scene-cervello',
    label: 'Zone del cervello',
    category: 'scena',
    short: 'Otto aree traslucide che si illuminano quando i loro neuroni lavorano.',
    detail:
      'La sagoma 3D raccoglie le aree principali: Vista e Sensi, Suoni e Udito, Collegamento idee, Controllo e calma, Scelte e attenzione, Movimento e Memoria, oltre al Cervelletto (equilibrio e gesti precisi) e al Tronco encefalico (respiro, battito e riflessi). Più una zona lavora, più si illumina.',
  },
  {
    id: 'scene-mouse',
    label: 'Come muoverti in 3D',
    category: 'scena',
    short: 'Clicca un neurone per attivarlo · Trascina per ruotare · Rotella per avvicinarti.',
    detail:
      'Scorciatoie rapide: premi Spazio per inviare un segnale, H per nascondere o mostrare il menu a sinistra, R per riportare la camera al centro e G per aprire questa guida.',
  },
  {
    id: 'pov-visiva_memoria',
    label: 'Da un’immagine a un ricordo',
    category: 'viste',
    short: 'Segui un segnale dagli occhi fino all’area dei ricordi duraturi.',
    detail:
      'Attraversa i neuroni della Vista, passa per le aree delle Idee e delle Scelte e arriva alla Memoria, mostrando come un impulso salta veloce lungo i fili rivestiti.',
  },
  {
    id: 'pov-sensoriale_corticale',
    label: 'Dentro il passaggio tra due neuroni',
    category: 'viste',
    short: 'Un viaggio ravvicinato che rallenta proprio nello spazio dove si passano il messaggio.',
    detail:
      'Parte dal neurone Senso A, arriva al neurone Centrale e si infila lentamente nella grande sinapsi 3D per mostrarti da vicino bolle chimiche e porte che si aprono.',
  },
  {
    id: 'pov-uditiva_motoria',
    label: 'Come il cervello mette il freno',
    category: 'viste',
    short: 'Mette a confronto un segnale che spinge (giallo) e uno che frena (verde acqua).',
    detail:
      'Ti fa vivere in prima persona il momento in cui un neurone calmante intercetta il percorso e frena il comando del movimento.',
  },
  {
    id: 'pov-cervelletto_moto',
    label: 'Dal cervelletto al gesto perfetto',
    category: 'viste',
    short: 'Entra nel cervelletto e osserva come rifinisce un movimento fino ai muscoli.',
    detail:
      'Segue un segnale dall’orecchio interno dentro il cervelletto, passa per la cellula di precisione (Purkinje) e arriva al comando motorio mantenendo il gesto stabile e fluido.',
  },
  {
    id: 'pov-controls',
    label: 'Comandi del viaggio',
    category: 'azioni',
    short: 'Metti in pausa, cambia velocità, fai ripetere il giro o esci quando vuoi.',
    detail:
      'Trovi i comandi sia nel menu a sinistra sia nella barra in basso, così puoi anche chiudere il menu (tasto H) e goderti il viaggio a tutto schermo.',
  },
  {
    id: 'nt-glutammato',
    label: 'Glutammato (Acceleratore)',
    category: 'scena',
    short: 'Il messaggero più rapido del cervello: dice al neurone vicino di attivarsi subito.',
    detail:
      'È come un interruttore che accende la luce: le bolle ambrate liberano glutammato, le porte veloci si aprono in un attimo e l’impulso riparte subito.',
  },
  {
    id: 'nt-dopamina',
    label: 'Dopamina (Motivazione)',
    category: 'scena',
    short: 'Il messaggero legato a gratificazione, voglia di fare e fluidità dei movimenti.',
    detail:
      'Non dà solo un comando secco, ma cambia il tono del cervello aiutandoci a ricordare ciò che ci fa star bene e a muoverci con naturalezza.',
  },
  {
    id: 'nt-serotonina',
    label: 'Serotonina (Umore)',
    category: 'scena',
    short: 'Il messaggero viola che aiuta equilibrio emotivo, serenità e sonno.',
    detail:
      'Resta nello spazio tra i neuroni grazie all’equilibrio tra rilascio e riciclo. Quando il riciclo rallenta (come con alcuni antidepressivi), il suo effetto distensivo dura più a lungo.',
  },
  {
    id: 'nt-release',
    label: 'Rilascia raffica',
    category: 'azioni',
    short: 'Apre subito un gruppo di bolle chimiche per vedere il passaggio in diretta.',
    detail:
      'Premi questo pulsante nella vista «Sinapsi» per far partire un’ondata abbondante di messaggeri e osservare tutte le porte aprirsi insieme.',
  },
  {
    id: 'nt-reuptake',
    label: 'Blocca riciclo',
    category: 'azioni',
    short: 'Ferma la pompa di pulizia così i messaggeri restano più a lungo tra i neuroni.',
    detail:
      'Quando il riciclo è bloccato (la pompa si colora di rosa), i messaggeri rimangono nello spazio e tengono aperte le porte più a lungo — proprio il principio di molti farmaci.',
  },
  {
    id: 'nt-telemetry',
    label: 'Contatori del passaggio chimico',
    category: 'parametri',
    short: 'Mostra quante porte sono aperte, quanti messaggeri sono liberi e quante bolle si sono aperte.',
    detail:
      'Ti aiuta a capire a colpo d’occhio cosa cambia quando cambi messaggero chimico, lanci una raffica o blocchi il riciclo.',
  },
];

export const EXPLANATION_BY_ID: Record<string, FunctionExplanation> = Object.fromEntries(
  FUNCTION_EXPLANATIONS.map((item) => [item.id, item]),
);

export const VIEW_DEFAULT_HELP: Record<
  'rete' | 'neurone' | 'sinapsi' | 'apprendimento' | 'simulazioni' | 'clinica' | 'pov',
  string
> = {
  rete: 'view-rete',
  neurone: 'view-neurone',
  sinapsi: 'view-sinapsi',
  apprendimento: 'view-apprendimento',
  simulazioni: 'view-simulazioni',
  clinica: 'view-clinica',
  pov: 'view-pov',
};
