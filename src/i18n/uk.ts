import type { RhythmClass } from '../domain/classes';
import type { FieldError } from '../lib/validation';
import type { Helpers, Messages } from './en';
import type { Blocker, ClassCounts, ImportFailure, LogMessage, PresetSource } from './messages';

const seqWord = (n: number, h: Helpers) => h.f.plural(n, { one: 'послідовність', few: 'послідовності', many: 'послідовностей', other: 'послідовності' });
const seqs = (n: number, h: Helpers) => `${h.f.int(n)} ${seqWord(n, h)}`;
const epochs = (n: number, h: Helpers) => `${h.f.int(n)} ${h.f.plural(n, { one: 'епоха', few: 'епохи', many: 'епох', other: 'епохи' })}`;
const rows = (n: number, h: Helpers) => `${h.f.int(n)} ${h.f.plural(n, { one: 'некоректний рядок', few: 'некоректні рядки', many: 'некоректних рядків', other: 'некоректного рядка' })}`;
const counts = (c: ClassCounts, h: Helpers) => (Object.keys(c) as RhythmClass[]).map((k) => `${h.cls(k)} ${h.f.int(c[k])}`).join(', ');
const rrList = (rr: readonly number[], h: Helpers) => `[${rr.map((v) => h.f.dec(v)).join('; ')}]`;
const source = (s: PresetSource, h: Helpers) => (s.kind === 'example' ? `прикладу «${h.cls(s.cls)}»` : `послідовності №${s.id} з набору даних`);

const importFailure = (r: ImportFailure): string => {
  switch (r.code) {
    case 'tooLarge':
      return `файл більший за ${r.maxMb} МБ`;
    case 'unsupportedType':
      return 'непідтримуваний тип файлу, оберіть файл .csv або .json';
    case 'invalidJson':
      return 'файл не є коректним JSON';
    case 'jsonShape':
      return 'JSON має бути набором даних, збереженим цим застосунком, або масивом об’єктів { rr, label }';
    case 'csvColumns':
      return 'CSV має містити стовпці rr1..rr4 (або rr1_ms..rr4_ms) і label';
    case 'noValidRows':
      return 'у файлі не знайдено жодної коректної послідовності';
    case 'other':
      return r.message;
  }
};

export const uk: Messages = {
  languageName: 'Українська',

  units: { ms: 'мс', s: 'с', min: 'хв', B: 'Б', KB: 'КБ', MB: 'МБ' },
  bpm: 'уд/хв',
  ms: 'мс',

  classes: { normal: 'Норма', tachycardia: 'Тахікардія', bradycardia: 'Брадикардія' },

  app: {
    title: 'Класифікатор серцевого ритму',
    homeLink: 'Класифікатор серцевого ритму, перейти до набору даних',
    ready: 'Готово',
    generating: 'Генерація набору даних…',
    training: 'Навчання мережі…',
    language: 'Мова',
  },

  nav: {
    label: 'Сторінки',
    dataset: 'Набір даних',
    training: 'Навчання',
    classify: 'Класифікація',
    seqCount: (n: string) => `${n} посл.`,
    empty: 'порожній',
    notTrained: 'не навчено',
    ready: 'готово',
    needsModel: 'потрібна модель',
  },

  about: {
    label: 'Про застосунок',
    intro: 'Застосунок синтезує дані серцевого ритму, навчає на них невелику нейронну мережу та класифікує нові послідовності. Кожна послідовність складається з',
    introBold: '4 послідовних RR-інтервалів',
    introEnd: '(час між серцевими скороченнями, мс); частота серцевих скорочень = 60 000 / RR.',
    steps: [
      ['Набір даних', 'згенеруйте послідовності або завантажте файл і перегляньте їх.'],
      ['Навчання', 'оберіть класи, кількість епох і швидкість навчання, потім навчіть мережу.'],
      ['Класифікація', 'введіть 4 RR-інтервали та отримайте передбачений ритм.'],
    ],
    footer: 'Генерація та навчання виконуються у фоновому режимі, тому сторінка не зависає. Кожна дія записується в журнал (кнопка «Журнал»).',
  },

  common: {
    save: 'Зберегти',
    savePng: 'Зберегти PNG',
    savePngTitle: (title: string) => `Зберегти «${title}» як зображення PNG`,
    nothingToExport: 'Поки що нічого зберігати',
    notStarted: 'Не розпочато',
    running: 'виконується…',
    prev: '‹ Назад',
    next: 'Далі ›',
    prevPage: 'Попередня сторінка',
    nextPage: 'Наступна сторінка',
    pageOf: (page: number, pages: number) => `Сторінка ${page} з ${pages}`,
    unitSequences: 'послідовностей',
    unitEpochs: 'епох',
  },

  logs: {
    button: 'Журнал',
    unread: (n: number, problems: boolean) => `Непрочитаних: ${n}${problems ? ', є попередження або помилки' : ''}`,
    title: 'Журнал операцій',
    close: 'Закрити журнал',
    filter: 'Фільтр журналу за рівнем',
    levels: { all: 'Усі рівні', info: 'Інформація', success: 'Успіх', warn: 'Попередження', error: 'Помилки' },
    badge: { info: 'інфо', success: 'успіх', warn: 'увага', error: 'помилка' },
    saveTxt: 'Зберегти TXT',
    saveTxtTitle: 'Зберегти журнал у файл .txt',
    clear: 'Очистити',
    clearTitle: 'Видалити всі записи журналу',
    emptyTitle: 'Операцій ще не було',
    emptyFiltered: 'Немає записів для цього фільтра',
    emptyBody: 'Тут з позначками часу записуються генерація даних, навчання, класифікація та збереження файлів.',
  },

  dataset: {
    railLabel: 'Параметри набору даних',
    generateTitle: 'Генерація послідовностей',
    generateHint: 'Кожна послідовність складається з 4 послідовних RR-інтервалів у мілісекундах.',
    perClass: 'Послідовностей на клас',
    total: 'Усього:',
    totalUnit: 'послідовностей',
    seed: 'Базове число генератора',
    seedHint: 'Те саме базове число відтворює той самий набір даних.',
    newSeed: 'Нове базове число',
    newSeedTitle: 'Обрати нове випадкове базове число',
    lockedByTraining: 'Триває навчання. Набір даних можна змінити після його завершення.',
    generate: 'Згенерувати набір даних',
    cancel: 'Скасувати генерацію',
    progress: 'Хід генерації',
    time: 'Час генерації',
    loadTitle: 'Або завантажте файл',
    loadHint: 'CSV зі стовпцями rr1..rr4 і label або набір даних JSON, збережений цим застосунком.',
    load: 'Завантажити CSV / JSON…',
    fileLabel: 'Файл набору даних (CSV або JSON)',
    next: 'Перейти до навчання',

    title: 'Набір даних',
    intro: 'Згенеруйте синтетичні послідовності серцевого ритму або завантажте власні, а потім перегляньте їх за класами.',
    summaryGenerated: (count: string, seed: number | null) => `Послідовностей: ${count}, згенеровано із базовим числом ${seed}.`,
    summaryLoaded: (count: string, file: string | null) => `Послідовностей: ${count}, завантажено з ${file}.`,
    saveCsvTitle: 'Зберегти всі послідовності у CSV (відкривається в Excel)',
    saveJsonTitle: 'Зберегти набір даних з описом класів у JSON',
    needDataset: 'Спочатку згенеруйте або завантажте набір даних',
    emptyTitle: 'Набору даних ще немає',
    emptyBody:
      'За допомогою параметрів ліворуч згенеруйте послідовності для класів Норма, Тахікардія та Брадикардія або завантажте файл CSV/JSON. Тут з’являться зведення, карта класів і таблиця даних.',
    tileTotal: 'Усього',
    tileSequences: 'послідовностей',
    tileAvgBpm: (bpm: string) => `у середньому ${bpm} уд/хв`,
    tileNone: 'немає послідовностей',
    tableTitle: 'Послідовності',
    tableHint: 'Згруповано за класами. Значення наведено як RR-інтервали в мілісекундах.',
    tableCaption: 'Послідовності набору даних',
    groupTabs: 'Показати групу класу',
    all: 'Усі',
    colRR: (i: number) => `RR${i}, мс`,
    colMean: 'Середнє, мс',
    colBpm: 'уд/хв',
    colClass: 'Клас',

    info: {
      label: 'Відомості про набір даних',
      source: 'Джерело',
      sourceGenerated: 'Згенеровано в застосунку',
      sourceFile: (file: string | null) => `Файл: ${file}`,
      created: 'Створено',
      seed: 'Базове число',
      sequences: 'Послідовностей',
      values: 'Значень',
      valuesText: (n: string) => `${n} RR-інтервалів`,
      memory: 'Обсяг у пам’яті',
      memoryText: (size: string) => `≈ ${size} (JSON)`,
      range: 'Діапазон значень',
      overlap: 'Зони перекриття',
      overlapText: 'Брадикардія/Норма 968–1034 мс, Норма/Тахікардія 588–612 мс',
      input: 'Вхід мережі',
      colClass: 'Клас',
      colRange: 'RR мін–макс',
      colBpm: 'Діапазон уд/хв',
      colSd: 'Середнє СВ',
    },
  },

  training: {
    railLabel: 'Параметри навчання',
    dataTitle: 'Дані для навчання',
    dataHint: 'Оберіть групи класів для навчання й тестування. Потрібно щонайменше дві.',
    classesLegend: 'Класи, що використовуються для навчання',
    selected: (sel: string, total: string) => `Обрано ${sel} з ${total} послідовностей.`,

    netTitle: 'Параметри мережі',
    netHint: 'Мережа прямого поширення (brain.js), що навчається у фоновому режимі.',
    epochs: 'Епох (макс.)',
    epochsHint: 'Що більше епох, то менша похибка й довше навчання.',
    learningRate: 'Швидкість навчання',
    learningRateHint: '0,001–0,99. Завелика розходиться.',
    errorThresh: 'Поріг похибки',
    errorThreshHint: 'Зупинка, щойно похибка стане меншою.',
    testRatio: 'Частка тестової вибірки',
    testRatioHint: 'Відкладається для оцінювання.',
    layers: 'Приховані шари (нейронів у шарі)',
    layersHint: 'Через кому. 8, 6 дає мережу 7 → 8 → 6 → 3.',
    reset: 'Скинути до типових',
    resetTitle: 'Відновити рекомендовані параметри',

    runTitle: 'Запуск',
    lockedByGeneration: 'Триває генерація набору даних. Навчання стане доступним після її завершення.',
    train: 'Навчити мережу',
    trainOn: (n: string) => `Навчити мережу на ${n} послідовностях`,
    cancel: 'Скасувати навчання',
    progress: 'Хід навчання',
    time: 'Час навчання',
    currentError: 'Поточна похибка навчання',
    next: 'Класифікувати послідовність',

    noDataTitle: 'Немає даних для навчання',
    noDataBody: 'Спершу згенеруйте послідовності або завантажте файл на сторінці «Набір даних». Мережа навчається на цих даних.',
    goToDataset: 'До набору даних',

    title: 'Навчання',
    introRunning: 'Триває навчання. Крива оновлюється наживо; можна перейти на іншу сторінку й повернутися.',
    introTrained: (classes: string, time: string) => `Модель навчено на класах ${classes} о ${time}.`,
    introIdle: 'Налаштуйте мережу ліворуч і навчіть її. Результати вимірюються на відкладених тестових послідовностях.',
    saveModel: 'Модель JSON',
    saveModelTitle: 'Ваги, константи нормалізації, параметри й тестові метрики',
    saveCurve: 'Крива CSV',
    saveCurveTitle: 'Похибка навчання за епохами',
    saveMetrics: 'Метрики CSV',
    saveMetricsTitle: 'Матриця невідповідностей із влучністю, повнотою та F1',
    needModel: 'Спершу навчіть модель',
    stale: (classes: string) => `Вибір класів змінився після навчання моделі на класах ${classes}. Навчіть її повторно, щоб застосувати зміни.`,
    tileAccuracy: 'Точність на тесті',
    tileAccuracyHint: (correct: number, total: number) => `${correct} з ${total} правильно`,
    tileError: 'Кінцева похибка',
    tileErrorEarly: (epoch: string) => `рання зупинка на епосі ${epoch}`,
    tileErrorAll: (epochs: string) => `після ${epochs} епох`,
    tileTrainTime: 'Час навчання',
    tileTrainTimeHint: 'виміряно у воркері',
    tileEvalTime: 'Час оцінювання',
    tileEvalTimeHint: (n: string) => `${n} тестових послідовностей`,
    matrixTitle: 'Матриця невідповідностей',
    matrixHint: 'Як були класифіковані тестові послідовності. У рядках справжній клас, у стовпцях передбачений.',
    resultsPlaceholderTitle: 'Тут з’являться точність і матриця невідповідностей',
    resultsPlaceholderBody: 'Вони обчислюються на тестовій вибірці (послідовностях, яких мережа не бачила) після завершення навчання.',

    info: {
      label: 'Відомості про модель',
      title: 'Відомості про навчену модель',
      library: 'Бібліотека',
      topology: 'Топологія',
      trainedOn: 'Навчено на',
      split: 'Розбиття',
      splitText: (train: string, test: string) => `${train} навчальних / ${test} тестових (стратифіковано)`,
      epochs: 'Епох',
      epochsText: (done: string, max: string, early: boolean) => `${done} з ${max}${early ? ' (рання зупинка)' : ''}`,
      learningRate: 'Швидкість навчання',
      errorThresh: 'Поріг похибки',
      finalError: 'Кінцева похибка',
      trainTime: 'Час навчання',
      evalTime: 'Час оцінювання',
      trainedAt: 'Навчено о',
    },
  },

  classify: {
    railLabel: 'Послідовність для класифікації',
    noModelTitle: 'Навченої моделі ще немає',
    noModelTrain: 'Для класифікації потрібна навчена мережа. Навчіть її на сторінці «Навчання» й поверніться сюди.',
    noModelData: 'Спершу створіть набір даних, потім навчіть на ньому мережу. Після цього класифікація стане доступною.',
    goToTraining: 'До навчання',
    goToDataset: 'До набору даних',
    rrTitle: 'RR-інтервали',
    rrHint: 'Чотири послідовні інтервали між серцевими скороченнями, кожен 300–1500 мс.',
    rrLegend: 'RR-інтервали в мілісекундах',
    beat: (i: number) => `Удар ${i}, мс`,
    meanText: (mean: string, bpm: string) => `Середній RR ${mean} мс, близько ${bpm} уд/хв`,
    fillHint: 'Заповніть усі чотири удари або скористайтеся прикладом нижче.',
    examples: 'Приклади',
    random: 'Випадкова з набору',
    randomTitle: 'Скопіювати випадкову послідовність з набору даних; її справжній клас буде показано після класифікації',
    classifyTitle: 'Класифікація',
    classify: 'Класифікувати ритм',
    classifyTitleReady: 'Запустити навчену мережу на цій послідовності',
    classifyTitleMissing: 'Введіть усі чотири RR-інтервали',
    title: 'Класифікація',
    intro: (classes: string, accuracy: string) => `Використовується модель, навчена на класах ${classes}. Точність на тесті ${accuracy}.`,
    predicted: 'Передбачений ритм',
    confidence: 'Впевненість',
    inferenceTime: 'Час обчислення',
    trueLabel: 'Справжній клас',
    correct: '(правильно)',
    wrong: '(хибно)',
    outputs: 'Вихід 3 вихідних нейронів (сигмоїда, 0–1)',
    readyTitle: 'Готово до класифікації',
    readyBody: 'Натисніть «Класифікувати ритм», щоб побачити передбачений клас і вихідні значення мережі.',
    emptyTitle: 'Тут з’явиться передбачення',
    emptyBody: 'Введіть чотири RR-інтервали ліворуч або оберіть приклад.',
  },

  charts: {
    curveTitle: 'Похибка навчання за епохами',
    curveHint: 'Середньоквадратична похибка на навчальній вибірці (логарифмічна шкала). Пунктирна лінія позначає поріг ранньої зупинки.',
    curveLegendError: 'Похибка навчання',
    curveLegendThresh: 'Поріг похибки',
    curveWaiting: 'Очікування перших епох…',
    curveEmpty: 'Тут з’явиться крива навчання',
    curveEmptyBody: 'Натисніть «Навчити мережу» ліворуч. Крива оновлюється наживо, поки навчається.',
    epoch: 'Епоха',
    epochN: (n: string) => `Епоха ${n}`,
    error: 'Похибка',

    scatterTitle: 'Карта класів: середній RR і варіабельність між ударами',
    scatterHint: 'Кожна точка відповідає одній послідовності з 4 ударів. Хмари, що перекриваються, є складними випадками для мережі.',
    scatterSampled: (n: number) => ` Показано до ${n} точок на клас.`,
    scatterEmpty: 'Тут з’явиться карта класів',
    scatterEmptyBody: 'Спершу згенеруйте або завантажте набір даних.',
    meanRR: 'Середній RR',
    meanRRAxis: 'Середній RR-інтервал, мс (менше = частіше серце)',
    sd: 'СВ',
    sdAxis: 'СВ, мс',

    sequenceTitle: 'Введена послідовність і смуги класів',
    sequenceHint: 'Зафарбовані ділянки показують діапазони середнього RR, з яких генерувався кожен клас (на краях вони перекриваються).',
    band: (cls: string) => `Смуга: ${cls}`,
    input: 'Вхід',
    beat: (i: number) => `Удар ${i}`,
    rrAxis: 'RR, мс',
    rrInterval: 'RR-інтервал',

    matrixCaption: 'Матриця невідповідностей тестової вибірки: у рядках справжній клас, у стовпцях передбачений',
    matrixCorner: 'Справжній ↓ / Передбачений →',
    matrixCell: (actual: string, predicted: string, n: number, total: number) => `${actual}, передбачено як ${predicted}: ${n} з ${total}`,
    colClass: 'Клас',
    precision: 'Точність',
    precisionTitle: 'Яка частка передбачених як цей клас справді до нього належить',
    recall: 'Повнота',
    recallTitle: 'Яку частку справжніх представників класу знайдено',
    f1: 'F1',
    support: 'Тестових зразків',
  },

  featureDescription: 'rr1..rr4 і середній RR, масштабовані до [0,1] на 300–1500 мс; СВ / 150 мс; розмах / 300 мс (обмежено 1)',

  genWarnings: {
    noSequences: 'Введіть принаймні одну послідовність для генерації.',
    belowMinimum: (total: string) => `Завдання вимагає понад 250 послідовностей (зараз ${total}).`,
  },

  fieldError: (e: FieldError, h: Helpers): string => {
    switch (e.code) {
      case 'required':
        return 'Обов’язкове поле';
      case 'integer':
        return 'Має бути цілим числом';
      case 'number':
        return 'Має бути числом';
      case 'range':
        return `Має бути від ${h.f.dec(e.min)} до ${h.f.dec(e.max)}`;
      case 'layersEmpty':
        return 'Вкажіть розмір хоча б одного шару, наприклад 8, 6';
      case 'layersTooMany':
        return `Не більше ${e.max} прихованих шарів`;
      case 'layerNotInteger':
        return `«${e.value}» не є цілим числом`;
      case 'layerRange':
        return `Кожен шар має містити 1–${e.max} нейронів`;
    }
  },

  blocker: (b: Blocker, h: Helpers): string => {
    switch (b.code) {
      case 'noDataset':
        return 'Спершу згенеруйте або завантажте набір даних.';
      case 'needTwoClasses':
        return 'Оберіть щонайменше два класи, що містять дані.';
      case 'classTooSmall':
        return `Для класу «${h.cls(b.cls)}» потрібно щонайменше 2 послідовності для розбиття на навчальну й тестову вибірки.`;
    }
  },

  importFailure,

  log: (m: LogMessage, h: Helpers): string => {
    const { f } = h;
    switch (m.key) {
      case 'genStarted':
        return `Розпочато генерацію: ${seqs(m.total, h)}, базове число ${m.seed}.`;
      case 'genDone':
        return `Згенеровано ${seqs(m.count, h)} за ${f.duration(m.elapsedMs)} (${counts(m.counts, h)}).${m.modelDiscarded ? ' Попередню модель відкинуто (її навчено на старих даних).' : ''}`;
      case 'genCancelled':
        return `Генерацію скасовано після ${seqs(m.produced, h)}; попередній набір даних збережено.`;
      case 'genCancelForced':
        return 'Генерацію скасовано: воркер не відповів вчасно й був перезапущений.';
      case 'genFailed':
        return `Помилка генерації: ${m.message}`;
      case 'importStarted':
        return `Завантаження «${m.file}» (${f.bytes(m.bytes)})…`;
      case 'imported':
        return `Завантажено ${seqs(m.count, h)} з «${m.file}» (${counts(m.counts, h)}).${m.skipped ? ` Пропущено ${rows(m.skipped, h)}.` : ''}`;
      case 'importFailed':
        return `Не вдалося завантажити «${m.file}»: ${importFailure(m.reason)}.`;
      case 'classToggled':
        return `Клас «${h.cls(m.cls)}» ${m.included ? 'додано до навчальної вибірки' : 'вилучено з навчальної вибірки'}.`;
      case 'trainStarted':
        return (
          `Розпочато навчання на ${f.int(m.count)} ${f.plural(m.count, { one: 'послідовності', few: 'послідовностях', many: 'послідовностях', other: 'послідовностях' })} (${f.list(m.classes.map(h.cls))}): ` +
          `${epochs(m.iterations, h)}, швидкість навчання ${f.dec(m.learningRate)}, поріг похибки ${f.dec(m.errorThresh)}, ` +
          `приховані шари [${m.hiddenLayers.join(', ')}], частка тесту ${f.pct(m.testRatio, 0)}.`
        );
      case 'trainSplit':
        return `Стратифіковане розбиття: ${f.int(m.trainCount)} навчальних / ${f.int(m.testCount)} тестових послідовностей.`;
      case 'trainCancelled':
        return `Навчання скасовано на епосі ${f.int(m.epoch)} (похибка ${f.num(m.error, 5)}); попередню модель збережено.`;
      case 'trainDiverged':
        return `Навчання розійшлося на епосі ${f.int(m.epoch)} (похибка стала NaN). Зменште швидкість навчання й спробуйте ще раз.`;
      case 'trainFinished': {
        const stop = m.stoppedEarly ? `рання зупинка на епосі ${f.int(m.epoch)} (похибка нижча за ${f.dec(m.errorThresh)})` : `виконано всі ${epochs(m.epoch, h)}`;
        return (
          `Навчання завершено: ${stop}, кінцева похибка ${f.num(m.finalError, 5)}. Навчання ${f.duration(m.trainMs)}, оцінювання ${f.duration(m.evalMs)}. ` +
          `Точність на тесті ${f.pct(m.accuracy)} (${m.correct}/${m.total}).`
        );
      }
      case 'trainCancelForced':
        return 'Воркер навчання не відповів на скасування вчасно й був перезапущений.';
      case 'trainFailed':
        return `Помилка навчання: ${m.message}`;
      case 'inferencePreset':
        return `Вхідні дані заповнено з ${source(m.source, h)}: ${rrList(m.rr, h)} мс.`;
      case 'predicted':
        return `Послідовність ${rrList(m.rr, h)} мс класифіковано як «${h.cls(m.label)}» (впевненість ${f.pct(m.confidence)}) за ${f.duration(m.elapsedMs)}.`;
      case 'predictFailed':
        return `Помилка класифікації: ${m.message}`;
      case 'saved':
        return `Збережено ${m.file}.`;
      case 'saveFailed':
        return `Не вдалося зберегти: ${m.message}`;
    }
  },
};
