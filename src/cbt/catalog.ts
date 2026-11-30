/* 문제은행을 공통 모델로 구성하고 종목과 회차의 문항을 선택한다. */

import { withDisputedExplanations } from './disputedExplanations';
import { prepareHvacQuestion } from './hvacQuestionLayout';
import { loadApiBank } from './serviceApi';
import type { Catalog, CurriculumScope, Question, QuestionItem, Round } from './types';
import { reviewedHansolHotspots } from './reviewedHansolHotspots';
import { prepareEnergyQuestions } from './energyQuestionLayout';
import { pastExamTitle } from './examDisplayText';
export { withReviewedEnergyChoices } from './energyQuestionLayout';

const primaryKeys = [
  'hvac',
  'hvac-hansol',
  'safety',
  'safety-engineer',
  'energy',
  'energy-midterm',
  'maintenance',
  'electric-craftsman',
  'gas-craftsman',
  'hazardous-craftsman',
  'information-engineer',
  'forklift-craftsman',
  'maintenance-engineer',
];

export const GEM_APPRAISER_TARGET_KEY = 'gem-appraiser-target';
export const gemAppraiserTargetSubjects = ['보석 특성', '보석 감별', '다이아몬드 감정', '보석 가공'];

const legacyGemSubjectMap: Record<string, string> = {
  보석학일반: '보석 특성',
  보석감별법: '보석 감별',
  다이아몬드감정법: '다이아몬드 감정',
  보석가공기법: '보석 가공',
};

// Banks are immutable after loading. Reuse prepared question/coordinate objects
// during cross-bank search instead of cloning the entire bank on every lookup.
const preparedCatalogs = new WeakMap<Catalog, { book?: Catalog; energy?: Catalog; result: Catalog }>();
type PrepareHvacQuestion = (question: Question) => Question;
function prepareCatalog(
  source: Catalog,
  hvac?: PrepareHvacQuestion,
  energyQuestions?: typeof prepareEnergyQuestions
): Catalog {
  const original = source;
  const book =
    source.key === 'energy-midterm'
      ? window.CBT_DATA_ENERGY_TEXTBOOK
      : source.key === 'energy'
        ? window.CBT_DATA_ENERGY_RESTORED
        : undefined;
  const cached = preparedCatalogs.get(original);
  const energy = window.CBT_DATA_ENERGY;
  if (cached && cached.book === book && cached.energy === energy) return cached.result;
  if (source.key === 'energy-midterm' && window.CBT_DATA_ENERGY_TEXTBOOK) {
    const bookRounds = window.CBT_DATA_ENERGY_TEXTBOOK.rounds;
    source = {
      ...source,
      rounds: source.rounds.map((round) => ({
        ...round,
        questions: [...round.questions, ...(bookRounds.find((r) => r.id === round.id)?.questions || [])],
      })),
    };
  }
  if (source.key === 'energy' && book) {
    source = { ...source, rounds: [...source.rounds, ...book.rounds] };
  }
  const energySources =
    source.key === 'energy' || source.key === 'energy-midterm'
      ? new Map<string, Question>(
          (window.CBT_DATA_ENERGY?.rounds || []).flatMap((r) =>
            r.questions.map((q) => [`${r.id}:${q.number}`, q] as const)
          )
        )
      : undefined;
  const rounds = (source.rounds || []).map((round) => ({
    ...round,
    title: pastExamTitle(round.title),
    qualificationKey: source.key,
    qualification: round.qualification || source.name,
    shortQualification: round.shortQualification || source.shortName || source.name,
    questions:
      source.key === 'hvac'
        ? round.questions.map(hvac!)
        : source.key === 'hvac-hansol'
          ? round.questions.map((question) => ({
              ...question,
              answerHotspots: reviewedHansolHotspots[question.sourceImage || ''] || question.answerHotspots,
            }))
          : energySources
            ? energyQuestions!(round, energySources, source.key === 'energy-midterm')
            : withDisputedExplanations(round),
  }));
  const result = { ...source, rounds };
  preparedCatalogs.set(original, { book, energy, result });
  return result;
}

const catalogLoads = new Map<string, Promise<Catalog>>();

const bankLoads = new Map<string, Promise<void>>();

function loadBankFile(file: string): Promise<void> {
  const suffix = file === 'hvac-hansol' ? 'HANSOL_HVAC' : file.toUpperCase().replaceAll('-', '_');
  const globalName = 'CBT_DATA_' + suffix;
  const hasBank = () => {
    const bank = Reflect.get(window, globalName) as Catalog | undefined;
    return bank?.key === file && Array.isArray(bank.rounds);
  };
  if (hasBank()) return Promise.resolve();
  const pending = bankLoads.get(file);
  if (pending) return pending;

  const load = loadApiBank(file)
    .then(async (bank) => {
      if (bank) {
        Reflect.set(window, globalName, bank);
        return;
      }
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        // Use the same URL as the bootstrap for the initially selected bank so a
        // range first opened on the mobile home can also be reopened offline.
        const version = '845';
        script.src = new URL(`data/${file}.js?v=${version}`, document.baseURI).href;
        script.onload = () => (hasBank() ? resolve() : reject(new Error('문제 자료를 읽지 못했습니다.')));
        script.onerror = () => {
          script.remove();
          reject(new Error('문제 자료에 연결하지 못했습니다.'));
        };
        document.head.appendChild(script);
      });
    })
    .finally(() => bankLoads.delete(file));
  bankLoads.set(file, load);
  return load;
}

let hvacLayout: PrepareHvacQuestion | undefined;
let energyLayout: typeof prepareEnergyQuestions | undefined;
export async function browserCatalogs(): Promise<Catalog[]> {
  const pending = [];
  if (window.CBT_DATA_HVAC && !hvacLayout) {
    pending.push(
      import('./hvacQuestionLayout').then((layout) => {
        hvacLayout = layout.prepareHvacQuestion;
      })
    );
  }
  if ((window.CBT_DATA_ENERGY || window.CBT_DATA_ENERGY_MIDTERM) && !energyLayout) {
    pending.push(
      import('./energyQuestionLayout').then((layout) => {
        energyLayout = layout.prepareEnergyQuestions;
      })
    );
  }
  if (pending.length) {
    await Promise.all(pending);
    // Another bank may have finished downloading while these layouts loaded.
    return browserCatalogs();
  }
  return catalogSnapshot(hvacLayout, energyLayout);
}

export async function ensureCatalogLoaded(key: string): Promise<Catalog> {
  const existing = (await browserCatalogs()).find((catalog) => catalog.key === key && !catalog.isPlaceholder);
  const supplementReady =
    key === 'energy-midterm'
      ? Boolean(window.CBT_DATA_ENERGY_TEXTBOOK && window.CBT_DATA_ENERGY)
      : key === 'energy'
        ? Boolean(window.CBT_DATA_ENERGY_RESTORED)
        : true;
  if (existing && supplementReady) return existing;
  if (!primaryKeys.includes(key)) throw new Error('지원하지 않는 문제 출처입니다.');
  const pending = catalogLoads.get(key);
  if (pending) return pending;
  const files =
    key === 'energy-midterm'
      ? [key, 'energy-textbook', 'energy']
      : key === 'energy'
        ? [key, 'energy-restored']
        : [key];
  const promise = Promise.all(files.map(loadBankFile))
    .then(async () => {
      const catalogs = await browserCatalogs();
      const loaded = catalogs.find((catalog) => catalog.key === key && !catalog.isPlaceholder);
      if (
        !loaded ||
        (key === 'energy-midterm' && !window.CBT_DATA_ENERGY_TEXTBOOK) ||
        (key === 'energy' && !window.CBT_DATA_ENERGY_RESTORED)
      ) {
        throw new Error('문제 자료를 읽지 못했습니다.');
      }
      return loaded;
    })
    .finally(() => catalogLoads.delete(key));
  catalogLoads.set(key, promise);
  return promise;
}

export function loadCatalogs(): Catalog[] {
  return catalogSnapshot(prepareHvacQuestion, prepareEnergyQuestions);
}

function catalogSnapshot(hvac?: PrepareHvacQuestion, energy?: typeof prepareEnergyQuestions): Catalog[] {
  const prepare = (catalog: Catalog) => prepareCatalog(catalog, hvac, energy);
  if (window.CBT_APP_SPACE === 'jewelry') {
    const sourceCatalogs = (window.CBT_DATA_JEWELRY || []).map(prepare);
    return [createGemAppraiserTargetCatalog(sourceCatalogs), ...sourceCatalogs];
  }
  const sources = [
    window.CBT_DATA_HVAC,
    window.CBT_DATA_HANSOL_HVAC,
    window.CBT_DATA_SAFETY,
    window.CBT_DATA_SAFETY_ENGINEER,
    window.CBT_DATA_ENERGY,
    window.CBT_DATA_ENERGY_MIDTERM,
    window.CBT_DATA_MAINTENANCE,
    window.CBT_DATA_MAINTENANCE_ENGINEER,
    window.CBT_DATA_ELECTRIC_CRAFTSMAN,
    window.CBT_DATA_GAS_CRAFTSMAN,
    window.CBT_DATA_HAZARDOUS_CRAFTSMAN,
    window.CBT_DATA_INFORMATION_ENGINEER,
    window.CBT_DATA_FORKLIFT_CRAFTSMAN,
  ].filter((item): item is Catalog => Boolean(item));

  const loaded = sources.filter((item) => primaryKeys.includes(item.key)).map(prepare);
  const loadedByKey = new Map(loaded.map((catalog) => [catalog.key, catalog]));
  if (!window.CBT_CATALOG_INDEX?.length) return loaded;
  return window.CBT_CATALOG_INDEX.map(
    (item) =>
      loadedByKey.get(item.key) || {
        key: item.key,
        name: item.name,
        shortName: item.shortName,
        rounds: [],
        isPlaceholder: true,
        roundCount: item.rounds,
        questionCount: item.questions,
      }
  );
}

function targetSubjectFor(sourceCatalog: Catalog, question: Question): string {
  if (sourceCatalog.key === 'gem-appraiser') {
    return legacyGemSubjectMap[question.sourceSubject || ''] || question.targetSubject || '보석 특성';
  }
  return question.targetSubject || '보석 특성';
}

function createGemAppraiserTargetCatalog(sourceCatalogs: Catalog[]): Catalog {
  const rounds: Round[] = sourceCatalogs.flatMap((sourceCatalog) =>
    sourceCatalog.rounds.flatMap((sourceRound) => {
      const targetMapping: NonNullable<Question['targetMapping']> =
        sourceCatalog.key === 'gem-appraiser' ? 'legacy-subject' : 'related-concept';
      const questions = sourceRound.questions
        .filter((question) => question.targetRelevance !== 'peripheral')
        .map((question) => ({
          ...question,
          _originRoundId: question._originRoundId || sourceRound.id,
          _originalNumber: question._originalNumber || question.number,
          _subject: targetSubjectFor(sourceCatalog, question),
          targetSubject: targetSubjectFor(sourceCatalog, question),
          targetMapping,
          sourceQualification:
            sourceRound.shortQualification ||
            sourceRound.qualification ||
            sourceCatalog.shortName ||
            sourceCatalog.name,
        }));
      if (!questions.length) return [];
      return [
        {
          ...sourceRound,
          id: `${GEM_APPRAISER_TARGET_KEY}-${sourceRound.id}`,
          qualificationKey: GEM_APPRAISER_TARGET_KEY,
          qualification: '보석감정산업기사 모의시험',
          shortQualification: '보석감정산업기사',
          subjects: gemAppraiserTargetSubjects,
          questions,
          sourceQualification:
            sourceRound.shortQualification ||
            sourceRound.qualification ||
            sourceCatalog.shortName ||
            sourceCatalog.name,
        },
      ];
    })
  );

  return {
    key: GEM_APPRAISER_TARGET_KEY,
    name: '보석감정산업기사 모의시험',
    shortName: '보석감정산업기사',
    isVirtual: true,
    rounds,
  };
}

export function loadReferenceRounds(): Round[] {
  // Engineer supplemental material is not an industrial-engineer exam.
  // Keep its original data on disk, but do not mix it into industrial study.
  return [];
}

export function questionId(round: Round, question: Question): string {
  return `${question._originRoundId || round.id}:${question._originalNumber || question.number}`;
}

export function subjectFor(round: Round, question: Question): string {
  if (question._subject) return question._subject;
  if (question.sourceSubject) return question.sourceSubject;
  const subjects = round.subjects?.length ? round.subjects : ['기타'];
  const size = Math.ceil(round.questions.length / subjects.length);
  return subjects[Math.min(subjects.length - 1, Math.floor((question.number - 1) / size))] || '기타';
}

export function mappedSubject(key: string, subject: string): string {
  if (key === 'information-engineer') {
    if (subject === '데이터베이스') return '데이터베이스 구축';
    if (subject === '소프트웨어공학') return '소프트웨어 설계';
    if (subject === '운영체제' || subject === '데이터통신') return '정보시스템 구축관리';
    if (subject === '전자계산기구조') return '프로그래밍 언어 활용';
    return subject;
  }
  if (key !== 'hvac' && key !== 'hvac-hansol') return subject;
  if (subject === '공기조화') return '공기조화설비';
  if (subject === '냉동공학') return '냉동냉장설비';
  if (subject === '배관일반' || subject === '전기제어공학') return '공조냉동설치운영';
  return subject;
}

export function sortedRounds(catalog: Catalog): Round[] {
  return [...catalog.rounds].sort((a, b) => {
    const left = String(a.sortKey || a.date || `${a.year}${a.session || ''}`);
    const right = String(b.sortKey || b.date || `${b.year}${b.session || ''}`);
    return right.localeCompare(left, 'ko', { numeric: true });
  });
}

export function latestSubjects(catalog: Catalog): string[] {
  return sortedRounds(catalog)[0]?.subjects || [];
}

export function yearsFor(catalog: Catalog): number[] {
  return [...new Set(catalog.rounds.map((round) => Number(round.year)).filter(Number.isFinite))].sort(
    (a, b) => b - a
  );
}

export function roundsInRange(catalog: Catalog, from: number, to: number): Round[] {
  return sortedRounds(catalog).filter((round) => Number(round.year) >= from && Number(round.year) <= to);
}

export function questionItems(
  catalog: Catalog,
  from: number,
  to: number,
  scope: CurriculumScope
): QuestionItem[] {
  const currentSubjects = latestSubjects(catalog);
  let rounds = roundsInRange(catalog, from, to);
  let subjectMap = (subject: string) => subject;

  if (scope === 'current') {
    rounds = rounds.filter(
      (round) =>
        round.subjects.length === currentSubjects.length &&
        round.subjects.every((subject, index) => subject === currentSubjects[index])
    );
  } else if (scope === 'legacy-original' && catalog.key === 'maintenance-engineer') {
    rounds = rounds.filter((round) => round.subjects.length === 5);
  } else if (
    scope === 'legacy-original' &&
    (catalog.key === 'hvac' || catalog.key === 'hvac-hansol' || catalog.key === 'information-engineer')
  ) {
    rounds =
      catalog.key === 'information-engineer'
        ? rounds.filter((round) => Number(round.year) < 2020)
        : rounds.filter((round) => round.subjects.length === 4);
  } else if (scope === 'all-mapped') {
    subjectMap = (subject) => mappedSubject(catalog.key, subject);
  }

  return rounds.flatMap((round) =>
    round.questions
      .filter((question) => catalog.key !== 'energy-midterm' || !question.midtermDuplicateOf)
      .map((question) => ({
        round,
        question,
        subject: subjectMap(subjectFor(round, question)),
        id: questionId(round, question),
      }))
  );
}

export function subjectsForScope(catalog: Catalog, scope: CurriculumScope): string[] {
  if (catalog.key === 'maintenance-engineer') {
    if (scope === 'legacy-original')
      return catalog.rounds.find((round) => round.subjects.length === 5)?.subjects || [];
    if (scope === 'all-mapped') return [...new Set(catalog.rounds.flatMap((round) => round.subjects))];
  }
  if (
    scope === 'legacy-original' &&
    (catalog.key === 'hvac' || catalog.key === 'hvac-hansol' || catalog.key === 'information-engineer')
  ) {
    return catalog.key === 'information-engineer'
      ? catalog.rounds.find((round) => Number(round.year) < 2020)?.subjects || []
      : catalog.rounds.find((round) => round.subjects.length === 4)?.subjects || [];
  }
  return latestSubjects(catalog);
}

export function isImagePrimary(item: QuestionItem): boolean {
  return Boolean(
    item.question.sourceImage &&
    (item.question.imageOnly ||
      (item.round.qualificationKey === 'hvac' && Number(item.round.year) >= 2021) ||
      item.round.qualificationKey === 'hvac-hansol')
  );
}

export function shuffle<T>(items: T[]): T[] {
  const output = [...items];
  for (let index = output.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }
  return output;
}
