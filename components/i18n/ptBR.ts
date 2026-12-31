import type { Messages } from './en'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const hits = (n: number) => count(n, 'batida', 'batidas')

const ptBR: Messages = {
  cancel: 'Cancelar',
  close: 'Fechar',
  newSong: 'Nova música',
  saveBackup: 'Salvar backup',
  kuden: 'Kuden',
  tempo: 'Andamento',

  settings: 'Configurações',
  language: 'Idioma',
  appearance: 'Aparência',
  colorModes: { light: 'Claro', dark: 'Escuro', system: 'Igual ao aparelho' },

  play: 'Tocar',
  noteGuide: 'Guia de notas',
  noteGuideShort: 'Guia',
  closeNoteGuide: 'Fechar guia de notas',
  wholeNote: 'semibreve na partitura',
  halfNote: 'mínima na partitura',
  quarterNote: 'semínima na partitura',
  eighthNote: 'colcheia na partitura',
  sixteenthNote: 'semicolcheia na partitura',
  thirtySecondNote: 'fusa na partitura',
  sixtyFourthNote: 'semifusa na partitura',
  quarterRest: 'pausa de semínima na partitura',
  eighthRest: 'pausa de colcheia na partitura',
  sixteenthRest: 'pausa de semicolcheia na partitura',
  kudenSource: {
    text: 'O que é kuden (kuchi shoga)? Artigo na revista da Unicamp, página 8',
    url: 'https://econtents.sbu.unicamp.br/inpec/index.php/muspop/article/view/19822',
  },

  sections: 'Seções',
  sectionsHowTo: 'Para dar nome a uma parte da música, comece uma linha com o nome entre colchetes ou use Adicionar seção:',
  sectionsResult:
    'Qualquer nome serve. Ele aparece acima da partitura, e a parte começa em uma linha nova. Se o compasso anterior não estiver cheio, pausas completam ele.',
  partB: 'Parte B',
  taikos: 'Vários taikos',
  taikosHowTo: 'Para escrever para mais de um taiko, comece uma linha com o nome dele e dois-pontos ou use Adicionar taiko:',
  taikosResult: (names) =>
    `As linhas seguintes são do mesmo taiko, até outro nome ou seção. Cada taiko tem sua própria linha na partitura, e cada seção mostra só os que tocam nela, além do primeiro da música. O que não tem nome é do Okedo. Para dois iguais, dê um nome a um deles: okedo Ana: ganha sua própria linha. Escreva o nome sempre do mesmo jeito. Nomes: ${names}.`,
  dots: 'Pontos',
  dotsHowTo: 'O ponto aumenta em metade a duração da nota anterior: Don. dura um tempo e meio.',
  moreRests: 'Mais pausas',
  moreRestsHowTo:
    'x2, x3 e x4 são pausas de 2, 3 e 4 tempos. x e x1 são iguais a m, x/ é igual a su, e x// é igual a s.',

  exampleSong: 'Música de exemplo',
  openExample: 'Abrir a música de exemplo',
  songKept: 'Sua música está guardada em Músicas',
  backToMySong: 'Voltar à minha música',
  exampleSections: {
    Intro: 'Introdução',
    'Part A': 'Parte A',
    'Part B - rim': 'Parte B - aro',
    'Part C - rests': 'Parte C - pausas',
    'Part D - fast': 'Parte D - rápida',
    'Part E - taikos': 'Parte E - taikos',
    Ending: 'Final',
  },

  musicTitle: 'Título',
  tempoShort: 'BPM',
  addSection: 'Adicionar seção',
  sectionName: 'Seção',
  addTaiko: 'Adicionar taiko',
  anotherTaiko: (name) => `Outro ${name}`,
  playerName: 'Nome',
  sheetMusic: 'Partitura',
  noErrors: 'Nenhum erro',

  share: 'Enviar',
  taikoScore: 'Partitura de taiko',
  tooLongForLink: 'Esta partitura é longa demais para caber em um link. Tente enviar em duas partes.',
  linkCopied: 'Link copiado',
  shareThisScore: 'Enviar esta partitura',
  copyThisLink: 'Copie este link e envie.',
  link: 'Link',
  sharedScore: 'Partitura compartilhada',
  editCopy: 'Editar uma cópia',
  writeScore: 'Escrever uma partitura',
  linkProblems: {
    broken: {
      heading: 'Este link está incompleto',
      advice: 'Uma parte deve ter se perdido no caminho. Peça o link de novo ou copie ele inteiro.',
    },
    newer: {
      heading: 'Esta partitura precisa de uma versão mais nova da página',
      advice: 'Recarregue a página para atualizar.',
    },
    'too-long': {
      heading: 'Esta partitura é longa demais para abrir',
      advice: 'Peça em partes menores.',
    },
  },

  songs: 'Músicas',
  yourSongs: 'Suas músicas',
  closeSongs: 'Fechar músicas',
  untitled: 'Sem título',
  copyOf: (title) => `${title} (cópia)`,
  noSongs: 'Nenhuma música ainda. O que você escreve é salvo aqui automaticamente.',
  noKuden: 'Sem kuden',
  optionsFor: (name) => `Opções de ${name}`,
  rename: 'Renomear',
  duplicate: 'Duplicar',
  delete: 'Excluir',
  deleted: (name) => `${name}: música excluída`,
  undo: 'Desfazer',
  renameSong: 'Renomear música',
  newTitle: 'Novo título',

  backup: 'Backup',
  backupAdvice:
    'Suas músicas estão só neste navegador. O Safari pode apagar tudo se você usar ele por 7 dias sem abrir esta página. Guarde um arquivo de backup no iCloud Drive ou no Google Drive e carregue aqui ou em outro aparelho.',
  lastBackup: (date) => `Último backup: ${date}`,
  noBackup: 'Nenhum backup ainda',
  loadBackup: 'Carregar backup',
  backupFile: 'Arquivo de backup',
  saveFailed: 'O navegador não conseguiu salvar sua última mudança. Salve um backup agora, antes de fechar esta página.',
  onlyInThisBrowser: (n) =>
    n === 1 ? '1 música está só neste navegador' : `${n} músicas estão só neste navegador`,
  backupFailed: (reason) => `${reason} Suas músicas não mudaram.`,
  backupTooBig: 'Este arquivo é grande demais para ser um backup.',
  backupNotOpened: 'Não foi possível abrir este arquivo.',
  backupNewer: 'Este backup precisa de uma versão mais nova da página. Recarregue a página e tente de novo.',
  backupBroken: 'Este arquivo não é um backup do abc taiko, ou falta uma parte dele.',
  backupNoRoom: 'Não há espaço neste navegador para as músicas deste backup.',
  songsAdded: (n) => count(n, 'música adicionada.', 'músicas adicionadas.'),
  songsKeptBoth: (n) =>
    n === 1
      ? '1 música era diferente da sua, então a outra versão foi adicionada com "(backup)" no título.'
      : `${n} músicas eram diferentes das suas, então as outras versões foram adicionadas com "(backup)" no título.`,
  songsAlreadyHere: (n) => count(n, 'música já estava aqui.', 'músicas já estavam aqui.'),
  songsUnreadable: (n) => count(n, 'música não pôde ser lida.', 'músicas não puderam ser lidas.'),

  playTheTaiko: 'Tocar o taiko',
  bpm: (n) => `${n} bpm`,
  noteSpeed: 'Velocidade das notas',
  normalNotes: 'Normal',
  fastNotes: 'Notas rápidas',
  normalNotesHint: 'Para a maioria das músicas: até 2 batidas por clique, como “do ko”.',
  fastNotesHint: 'Para trechos com 3 ou 4 batidas por clique, como “d k d k”. Toque devagar, ou o ritmo pode sair errado.',
  switchNoteSpeed: 'O ritmo não saiu certo? Troque entre Normal e Notas rápidas acima do tambor. Não precisa tocar de novo.',
  record: 'Gravar',
  stop: 'Parar',
  beforeTake: 'Quatro cliques, depois toque.',
  getReady: 'Prepare-se',
  recording: (n) => `Gravando, ${hits(n)}`,
  emptyTake: 'Nenhuma batida depois dos quatro cliques. Tente de novo.',
  takeReady: (from, to) => (from === to ? `Gravado no compasso ${from}.` : `Gravado do compasso ${from} ao ${to}.`),
  lastTake: 'Última gravação',
  droppedHits: (n) =>
    n === 1
      ? '1 batida ficou de fora por estar perto demais de outra. O kuden não mostra as duas mãos ao mesmo tempo.'
      : `${n} batidas ficaram de fora por estarem perto demais de outras. O kuden não mostra as duas mãos ao mesmo tempo.`,
  tryFasterNotes: 'Se eram notas rápidas, escolha Notas rápidas acima do tambor.',
  doubtfulHits: (n, total) =>
    `${n} de ${total} batidas ${n === 1 ? 'caiu' : 'caíram'} quase no meio entre duas posições, então confira o ritmo. Um andamento mais lento ajuda.`,
  redo: 'Refazer',
  playAdvice:
    'Toque no tambor para experimentar antes de começar. Fones Bluetooth atrasam os cliques, então use o alto-falante ou um cabo.',
  backToEditor: 'Voltar ao editor',
  drum: 'Taiko: Kon à esquerda e Don à direita da pele, Ran à esquerda e Can à direita do aro',
  key: (name) => `tecla ${name}`,

  add: 'Adicionar',
  listen: 'Ouvir',
  pause: 'Pausar',
  playing: (measure) => `Tocando, compasso ${measure}`,
  paused: (measure) => `Pausado no compasso ${measure}`,
  whichTaiko: 'Qual taiko',
  passage: 'Qual trecho',
  wholeSong: 'Música inteira',
  songStart: 'Começo da música',
  chooseMeasures: 'Escolher compassos',
  newSection: 'Nova seção',
  fromMeasure: 'Do compasso',
  toMeasure: 'Até o compasso',
  afterMeasure: (n) => `Depois do ${n}`,
  untilIStop: 'Até eu parar',
  measureHint: 'Um compasso são 4 cliques. O número dele fica no começo de cada linha da partitura.',
  planStart: (name) => `Gravar começa a música com o ${name}.`,
  planEnd: (name) => `Ouvir toca tudo. Gravar acrescenta o ${name} depois do fim.`,
  planRange: (name, from, to) =>
    from === to
      ? `Gravar muda só o ${name}, no compasso ${from}. Os outros tocam junto.`
      : `Gravar muda só o ${name}, do compasso ${from} ao ${to}. Os outros tocam junto.`,
  planOpen: (name, from) => `Gravar escreve só o ${name}, do compasso ${from} até você parar.`,
  continueFrom: (n) => `Continuar do compasso ${n}`,
  takeDoesNotFit:
    'Não gravou: uma nota muito rápida atravessa para estes compassos. Escolha um compasso a mais antes ou depois. Sua música não mudou.',
  useTempo: (n) => `Usar ${n} bpm na música`,
}

export default ptBR
