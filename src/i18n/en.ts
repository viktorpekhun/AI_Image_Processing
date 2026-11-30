import type { RhythmClass } from '../domain/classes';
import type { FieldError } from '../lib/validation';
import type { Fmt } from './format';
import type { Blocker, ClassCounts, ImportFailure, LogMessage, PresetSource } from './messages';

/** What the text functions get to build sentences: formatting and class names. */
export interface Helpers {
  f: Fmt;
  cls: (c: RhythmClass) => string;
}

const seqs = (n: number, h: Helpers) => `${h.f.int(n)} ${n === 1 ? 'sequence' : 'sequences'}`;
const epochs = (n: number, h: Helpers) => `${h.f.int(n)} ${n === 1 ? 'epoch' : 'epochs'}`;
const counts = (c: ClassCounts, h: Helpers) => (Object.keys(c) as RhythmClass[]).map((k) => `${h.cls(k)} ${h.f.int(c[k])}`).join(', ');
const rrList = (rr: readonly number[], h: Helpers) => `[${rr.map((v) => h.f.dec(v)).join('; ')}]`;
const source = (s: PresetSource, h: Helpers) => (s.kind === 'example' ? `the "${h.cls(s.cls)}" example` : `dataset sequence #${s.id}`);

const importFailure = (r: ImportFailure): string => {
  switch (r.code) {
    case 'tooLarge':
      return `the file is larger than ${r.maxMb} MB`;
    case 'unsupportedType':
      return 'unsupported file type, choose a .csv or .json file';
    case 'invalidJson':
      return 'the file is not valid JSON';
    case 'jsonShape':
      return 'JSON must be a dataset saved by this app or an array of { rr, label } objects';
    case 'csvColumns':
      return 'the CSV needs columns rr1..rr4 (or rr1_ms..rr4_ms) and label';
    case 'noValidRows':
      return 'no valid sequences found in the file';
    case 'other':
      return r.message;
  }
};

export const en = {
  languageName: 'English',

  units: { ms: 'ms', s: 's', min: 'min', B: 'B', KB: 'KB', MB: 'MB' },
  bpm: 'bpm',
  ms: 'ms',

  classes: { normal: 'Normal', tachycardia: 'Tachycardia', bradycardia: 'Bradycardia' } satisfies Record<RhythmClass, string>,

  app: {
    title: 'Heart Rhythm Classifier',
    homeLink: 'Heart Rhythm Classifier, go to Dataset',
    ready: 'Ready',
    generating: 'Generating dataset…',
    training: 'Training network…',
    language: 'Language',
  },

  nav: {
    label: 'Pages',
    dataset: 'Dataset',
    training: 'Training',
    classify: 'Classify',
    seqCount: (n: string) => `${n} seq`,
    empty: 'empty',
    notTrained: 'not trained',
    ready: 'ready',
    needsModel: 'needs model',
  },

  about: {
    label: 'About this application',
    intro: 'The app synthesizes heart-rhythm data, trains a small neural network on it and classifies new sequences. Each sequence is',
    introBold: '4 consecutive RR intervals',
    introEnd: '(time between heartbeats, ms); heart rate = 60 000 / RR.',
    steps: [
      ['Dataset', 'generate sequences or load a file, and review them.'],
      ['Training', 'choose classes, epochs and learning rate, then train.'],
      ['Classify', 'enter 4 RR intervals and get the predicted rhythm.'],
    ] as [string, string][],
    footer: 'Generation and training run in background, so the page stays responsive. Every action is recorded in the log (Logs button).',
  },

  common: {
    save: 'Save',
    savePng: 'Save PNG',
    savePngTitle: (title: string) => `Save "${title}" as a PNG image`,
    nothingToExport: 'Nothing to export yet',
    notStarted: 'Not started',
    running: 'running…',
    prev: '‹ Prev',
    next: 'Next ›',
    prevPage: 'Previous page',
    nextPage: 'Next page',
    pageOf: (page: number, pages: number) => `Page ${page} / ${pages}`,
    unitSequences: 'sequences',
    unitEpochs: 'epochs',
  },

  logs: {
    button: 'Logs',
    unread: (n: number, problems: boolean) => `${n} unread${problems ? ', including warnings or errors' : ''}`,
    title: 'Operation log',
    close: 'Close log',
    filter: 'Filter log by level',
    levels: { all: 'All levels', info: 'Info', success: 'Success', warn: 'Warnings', error: 'Errors' },
    badge: { info: 'info', success: 'ok', warn: 'warn', error: 'error' },
    saveTxt: 'Save TXT',
    saveTxtTitle: 'Save the log as a .txt file',
    clear: 'Clear',
    clearTitle: 'Remove all log entries',
    emptyTitle: 'No operations yet',
    emptyFiltered: 'No entries for this filter',
    emptyBody: 'Generating data, training, classifying and saving files are recorded here with timestamps.',
  },

  dataset: {
    railLabel: 'Dataset settings',
    generateTitle: 'Generate sequences',
    generateHint: 'Each sequence is 4 consecutive RR intervals in milliseconds.',
    perClass: 'Sequences per class',
    total: 'Total:',
    totalUnit: 'sequences',
    seed: 'Random seed',
    seedHint: 'The same seed reproduces the same dataset.',
    newSeed: 'New seed',
    newSeedTitle: 'Pick a new random seed',
    lockedByTraining: 'Training is running. The dataset can be changed once it finishes.',
    generate: 'Generate dataset',
    cancel: 'Cancel generation',
    progress: 'Generation progress',
    time: 'Generation time',
    loadTitle: 'Or load a file',
    loadHint: 'A CSV with rr1..rr4 and label columns, or a JSON dataset saved by this app.',
    load: 'Load CSV / JSON…',
    fileLabel: 'Dataset file (CSV or JSON)',
    next: 'Continue to training',

    title: 'Dataset',
    intro: 'Generate synthetic heart-rhythm sequences or load your own, then review them by class.',
    summaryGenerated: (count: string, seed: number | null) => `${count} sequences, generated with seed ${seed}.`,
    summaryLoaded: (count: string, file: string | null) => `${count} sequences, loaded from ${file}.`,
    saveCsvTitle: 'Save all sequences as CSV (opens in Excel)',
    saveJsonTitle: 'Save the dataset with class definitions as JSON',
    needDataset: 'Generate or load a dataset first',
    emptyTitle: 'No dataset yet',
    emptyBody:
      'Use the settings on the left to generate sequences for Normal, Tachycardia and Bradycardia, or load a CSV/JSON file. A summary, a class map and the data table will appear here.',
    tileTotal: 'Total',
    tileSequences: 'sequences',
    tileAvgBpm: (bpm: string) => `avg ${bpm} bpm`,
    tileNone: 'no sequences',
    tableTitle: 'Sequences',
    tableHint: 'Grouped by class. Values are RR intervals in milliseconds.',
    tableCaption: 'Dataset sequences',
    groupTabs: 'Show class group',
    all: 'All',
    colRR: (i: number) => `RR${i}, ms`,
    colMean: 'Mean, ms',
    colBpm: 'bpm',
    colClass: 'Class',

    info: {
      label: 'Dataset details',
      source: 'Source',
      sourceGenerated: 'Generated in the app',
      sourceFile: (file: string | null) => `File: ${file}`,
      created: 'Created',
      seed: 'Seed',
      sequences: 'Sequences',
      values: 'Values',
      valuesText: (n: string) => `${n} RR intervals`,
      memory: 'Size in memory',
      memoryText: (size: string) => `≈ ${size} (JSON)`,
      range: 'Value range',
      overlap: 'Overlap zones',
      overlapText: 'Brady/Normal 968–1034 ms, Normal/Tachy 588–612 ms',
      input: 'Network input',
      colClass: 'Class',
      colRange: 'RR min–max',
      colBpm: 'bpm range',
      colSd: 'avg SD',
    },
  },

  training: {
    railLabel: 'Training settings',
    dataTitle: 'Training data',
    dataHint: 'Choose which class groups to train and test on. At least two are required.',
    classesLegend: 'Classes used for training',
    selected: (sel: string, total: string) => `${sel} of ${total} sequences selected.`,

    netTitle: 'Network settings',
    netHint: 'Feed-forward network (brain.js), trained in a background.',
    epochs: 'Epochs (max)',
    epochsHint: 'More epochs, lower error, longer run.',
    learningRate: 'Learning rate',
    learningRateHint: '0.001–0.99. Too high diverges.',
    errorThresh: 'Error threshold',
    errorThreshHint: 'Stops early below this error.',
    testRatio: 'Test set share',
    testRatioHint: 'Held out for evaluation.',
    layers: 'Hidden layers (neurons per layer)',
    layersHint: 'Comma-separated. 8, 6 gives the network 7 → 8 → 6 → 3.',
    reset: 'Reset to defaults',
    resetTitle: 'Restore the recommended settings',

    runTitle: 'Run',
    lockedByGeneration: 'A dataset is being generated. Training is available once it finishes.',
    train: 'Train network',
    trainOn: (n: string) => `Train network on ${n} sequences`,
    cancel: 'Cancel training',
    progress: 'Training progress',
    time: 'Training time',
    currentError: 'Current training error',
    next: 'Classify a sequence',

    noDataTitle: 'No dataset to train on',
    noDataBody: 'Generate sequences or load a file on the Dataset page first. The network is trained on that data.',
    goToDataset: 'Go to Dataset',

    title: 'Training',
    introRunning: 'Training in progress. The curve updates live; you can switch pages and come back.',
    introTrained: (classes: string, time: string) => `Model trained on ${classes} at ${time}.`,
    introIdle: 'Set up the network on the left and train it. Results are measured on held-out test sequences.',
    saveModel: 'Model JSON',
    saveModelTitle: 'Weights, normalization constants, settings and test metrics',
    saveCurve: 'Curve CSV',
    saveCurveTitle: 'Training error per epoch',
    saveMetrics: 'Metrics CSV',
    saveMetricsTitle: 'Confusion matrix with precision, recall and F1',
    needModel: 'Train a model first',
    stale: (classes: string) => `The class selection changed since this model was trained on ${classes}. Train again to apply it.`,
    tileAccuracy: 'Test accuracy',
    tileAccuracyHint: (correct: number, total: number) => `${correct} of ${total} correct`,
    tileError: 'Final error',
    tileErrorEarly: (epoch: string) => `early stop at epoch ${epoch}`,
    tileErrorAll: (epochs: string) => `after ${epochs} epochs`,
    tileTrainTime: 'Training time',
    tileTrainTimeHint: 'measured in the worker',
    tileEvalTime: 'Evaluation time',
    tileEvalTimeHint: (n: string) => `${n} test sequences`,
    matrixTitle: 'Confusion matrix',
    matrixHint: 'How the test sequences were classified. Rows are the actual class, columns the predicted one.',
    resultsPlaceholderTitle: 'Accuracy and confusion matrix will appear here',
    resultsPlaceholderBody: 'They are computed on the test set (sequences the network never saw) once training finishes.',

    info: {
      label: 'Model details',
      title: 'Trained model details',
      library: 'Library',
      topology: 'Topology',
      trainedOn: 'Trained on',
      split: 'Split',
      splitText: (train: string, test: string) => `${train} train / ${test} test (stratified)`,
      epochs: 'Epochs',
      epochsText: (done: string, max: string, early: boolean) => `${done} of ${max}${early ? ' (early stop)' : ''}`,
      learningRate: 'Learning rate',
      errorThresh: 'Error threshold',
      finalError: 'Final error',
      trainTime: 'Training time',
      evalTime: 'Evaluation time',
      trainedAt: 'Trained at',
    },
  },

  classify: {
    railLabel: 'Sequence to classify',
    noModelTitle: 'No trained model yet',
    noModelTrain: 'Classification uses the trained network. Train it on the Training page, then come back here.',
    noModelData: 'Create a dataset first, then train the network on it. Classification becomes available after that.',
    goToTraining: 'Go to Training',
    goToDataset: 'Go to Dataset',
    rrTitle: 'RR intervals',
    rrHint: 'Four consecutive intervals between heartbeats, 300–1500 ms each.',
    rrLegend: 'RR intervals in milliseconds',
    beat: (i: number) => `Beat ${i}, ms`,
    meanText: (mean: string, bpm: string) => `Mean RR ${mean} ms, about ${bpm} bpm`,
    fillHint: 'Fill all four beats, or use an example below.',
    examples: 'Examples',
    random: 'Random from dataset',
    randomTitle: 'Copy a random sequence from the dataset; its true label is shown after classification',
    classifyTitle: 'Classify',
    classify: 'Classify rhythm',
    classifyTitleReady: 'Run the trained network on this sequence',
    classifyTitleMissing: 'Enter all four RR intervals',
    title: 'Classify',
    intro: (classes: string, accuracy: string) => `Uses the model trained on ${classes}. Test accuracy ${accuracy}.`,
    predicted: 'Predicted rhythm',
    confidence: 'Confidence',
    inferenceTime: 'Inference time',
    trueLabel: 'True label',
    correct: '(correct)',
    wrong: '(wrong)',
    outputs: 'Output of the 3 output neurons (sigmoid, 0–1)',
    readyTitle: 'Ready to classify',
    readyBody: 'Press “Classify rhythm” to see the predicted class and the network’s output scores.',
    emptyTitle: 'The prediction will appear here',
    emptyBody: 'Enter four RR intervals on the left, or pick an example.',
  },

  charts: {
    curveTitle: 'Training error by epoch',
    curveHint: 'Mean squared error on the training set (log scale). The dashed line is the early-stop threshold.',
    curveLegendError: 'Training error',
    curveLegendThresh: 'Error threshold',
    curveWaiting: 'Waiting for the first epochs…',
    curveEmpty: 'Training curve will appear here',
    curveEmptyBody: 'Click “Train network” on the left. The curve updates live while the it is trained.',
    epoch: 'Epoch',
    epochN: (n: string) => `Epoch ${n}`,
    error: 'Error',

    scatterTitle: 'Class map: mean RR vs beat-to-beat variability',
    scatterHint: 'Each dot is one 4-beat sequence. Overlapping clouds are the hard cases for the network.',
    scatterSampled: (n: number) => ` Showing up to ${n} points per class.`,
    scatterEmpty: 'Class map will appear here',
    scatterEmptyBody: 'Generate or load a dataset first.',
    meanRR: 'Mean RR',
    meanRRAxis: 'Mean RR interval, ms (lower = faster heart)',
    sd: 'SD',
    sdAxis: 'SD, ms',

    sequenceTitle: 'Entered sequence vs class bands',
    sequenceHint: 'Shaded areas are the mean-RR ranges each class was generated from (they overlap at the edges).',
    band: (cls: string) => `${cls} band`,
    input: 'Input',
    beat: (i: number) => `Beat ${i}`,
    rrAxis: 'RR, ms',
    rrInterval: 'RR interval',

    matrixCaption: 'Confusion matrix of the test set: rows are the actual class, columns the predicted class',
    matrixCorner: 'Actual ↓ / Predicted →',
    matrixCell: (actual: string, predicted: string, n: number, total: number) => `${actual} predicted as ${predicted}: ${n} of ${total}`,
    colClass: 'Class',
    precision: 'Precision',
    precisionTitle: 'Of everything predicted as this class, how much was right',
    recall: 'Recall',
    recallTitle: 'Of everything that really is this class, how much was found',
    f1: 'F1',
    support: 'Test samples',
  },

  featureDescription: 'rr1..rr4 and mean RR scaled to [0,1] over 300–1500 ms; SD / 150 ms; range / 300 ms (clamped to 1)',

  genWarnings: {
    noSequences: 'Enter at least one sequence to generate.',
    belowMinimum: (total: string) => `The task requires more than 250 sequences (currently ${total}).`,
  },

  fieldError: (e: FieldError, h: Helpers): string => {
    switch (e.code) {
      case 'required':
        return 'Required';
      case 'integer':
        return 'Must be a whole number';
      case 'number':
        return 'Must be a number';
      case 'range':
        return `Must be between ${h.f.dec(e.min)} and ${h.f.dec(e.max)}`;
      case 'layersEmpty':
        return 'Enter at least one layer size, e.g. 8, 6';
      case 'layersTooMany':
        return `At most ${e.max} hidden layers`;
      case 'layerNotInteger':
        return `"${e.value}" is not a whole number`;
      case 'layerRange':
        return `Each layer needs 1–${e.max} neurons`;
    }
  },

  blocker: (b: Blocker, h: Helpers): string => {
    switch (b.code) {
      case 'noDataset':
        return 'Generate or load a dataset first.';
      case 'needTwoClasses':
        return 'Select at least two classes that contain data.';
      case 'classTooSmall':
        return `${h.cls(b.cls)} needs at least 2 sequences for a train/test split.`;
    }
  },

  importFailure,

  log: (m: LogMessage, h: Helpers): string => {
    const { f } = h;
    switch (m.key) {
      case 'genStarted':
        return `Generation started: ${seqs(m.total, h)}, seed ${m.seed}.`;
      case 'genDone':
        return `Generated ${seqs(m.count, h)} in ${f.duration(m.elapsedMs)} (${counts(m.counts, h)}).${m.modelDiscarded ? ' Previous model discarded (trained on old data).' : ''}`;
      case 'genCancelled':
        return `Generation cancelled after ${seqs(m.produced, h)}; previous dataset kept.`;
      case 'genCancelForced':
        return 'Generation cancelled: worker did not respond in time and was restarted.';
      case 'genFailed':
        return `Generation failed: ${m.message}`;
      case 'importStarted':
        return `Loading "${m.file}" (${f.bytes(m.bytes)})…`;
      case 'imported':
        return `Loaded ${seqs(m.count, h)} from "${m.file}" (${counts(m.counts, h)}).${m.skipped ? ` ${f.int(m.skipped)} invalid rows skipped.` : ''}`;
      case 'importFailed':
        return `Could not load "${m.file}": ${importFailure(m.reason)}.`;
      case 'classToggled':
        return `${h.cls(m.cls)} ${m.included ? 'included in' : 'excluded from'} the training set.`;
      case 'trainStarted':
        return (
          `Training started on ${seqs(m.count, h)} (${f.list(m.classes.map(h.cls))}): ${epochs(m.iterations, h)}, learning rate ${f.dec(m.learningRate)}, ` +
          `error threshold ${f.dec(m.errorThresh)}, hidden layers [${m.hiddenLayers.join(', ')}], test share ${f.pct(m.testRatio, 0)}.`
        );
      case 'trainSplit':
        return `Stratified split: ${f.int(m.trainCount)} training / ${f.int(m.testCount)} test sequences.`;
      case 'trainCancelled':
        return `Training cancelled at epoch ${f.int(m.epoch)} (error ${f.num(m.error, 5)}); previous model kept.`;
      case 'trainDiverged':
        return `Training diverged at epoch ${f.int(m.epoch)} (error became NaN). Lower the learning rate and try again.`;
      case 'trainFinished': {
        const stop = m.stoppedEarly ? `stopped early at epoch ${f.int(m.epoch)} (error below ${f.dec(m.errorThresh)})` : `ran all ${epochs(m.epoch, h)}`;
        return (
          `Training finished: ${stop}, final error ${f.num(m.finalError, 5)}. Train ${f.duration(m.trainMs)}, evaluation ${f.duration(m.evalMs)}. ` +
          `Test accuracy ${f.pct(m.accuracy)} (${m.correct}/${m.total}).`
        );
      }
      case 'trainCancelForced':
        return 'Training worker did not respond to cancel in time and was restarted.';
      case 'trainFailed':
        return `Training failed: ${m.message}`;
      case 'inferencePreset':
        return `Input filled from ${source(m.source, h)}: ${rrList(m.rr, h)} ms.`;
      case 'predicted':
        return `Classified ${rrList(m.rr, h)} ms as ${h.cls(m.label)} (confidence ${f.pct(m.confidence)}) in ${f.duration(m.elapsedMs)}.`;
      case 'predictFailed':
        return `Classification failed: ${m.message}`;
      case 'saved':
        return `Saved ${m.file}.`;
      case 'saveFailed':
        return `Saving failed: ${m.message}`;
    }
  },
};

export type Messages = typeof en;
