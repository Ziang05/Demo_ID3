import type { Dataset } from '../../data/schema/types.ts';
import { binaryGameplay } from '../../data/schema/binary-gameplay.ts';
import { train } from '../id3/train.ts';
import { predict } from '../id3/predict.ts';
import { createTrace, type TraceEvent } from '../id3/trace.ts';
import type { TreeNode } from '../id3/types.ts';

export const DIFFICULTIES = [
  { id: 'rookie', label: 'Rookie', size: 8, description: 'Làm quen với những manh mối đầu tiên.' },
  {
    id: 'junior',
    label: 'Junior',
    size: 16,
    description: 'Nhiều đối tượng hơn, nhiều điều để suy luận.',
  },
  {
    id: 'senior',
    label: 'Senior',
    size: 24,
    description: 'Thử sức với những đặc điểm tương đồng.',
  },
  {
    id: 'master',
    label: 'Master',
    size: 32,
    description: 'Thử thách dành cho bộ dữ liệu lớn nhất.',
  },
] as const;
export type DifficultyId = (typeof DIFFICULTIES)[number]['id'];
export const ROUNDS_PER_SESSION = 3;
export interface Answer {
  attribute: string;
  value: string;
  nodeId: string;
}
export interface RoundOutcome {
  confirmed: boolean;
  label: string | null;
  questions: number;
  ambiguous: boolean;
  fallback: boolean;
}
export interface GameRound {
  number: number;
  dataset: Dataset;
  training: ReturnType<typeof train>;
  answers: Answer[];
  trace: TraceEvent[];
  stage: 'memorize' | 'questioning' | 'resolved';
  outcome: RoundOutcome | null;
}
export interface GameSession {
  domainId: string;
  difficulty: DifficultyId;
  round: GameRound;
  outcomes: RoundOutcome[];
}

export function availableDifficulties(dataset: Dataset) {
  return DIFFICULTIES.map((d) => ({ ...d, available: dataset.samples.length >= d.size }));
}

function buildRound(
  dataset: Dataset,
  difficulty: DifficultyId,
  number: number,
  random: () => number,
): GameRound {
  const setting = availableDifficulties(dataset).find((d) => d.id === difficulty);
  if (!setting?.available) throw new Error('Lĩnh vực chưa đủ đối tượng cho cấp độ này.');
  const samples = [...dataset.samples];
  for (let i = samples.length - 1; i > 0; i--) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1)
      throw new Error('Random source must return a value in [0, 1).');
    const j = Math.floor(value * (i + 1));
    [samples[i], samples[j]] = [samples[j]!, samples[i]!];
  }
  const subset: Dataset = binaryGameplay({ ...dataset, samples: samples.slice(0, setting.size) });
  const training = train(subset);
  if (!training.validation.distinguishable)
    throw new Error('Dataset gameplay có các đối tượng chưa thể phân biệt.');
  return {
    number,
    dataset: subset,
    training,
    answers: [],
    trace: [],
    stage: 'memorize',
    outcome: null,
  };
}

export function createSession(
  dataset: Dataset,
  difficulty: DifficultyId,
  random = Math.random,
): GameSession {
  return {
    domainId: dataset.domain.id,
    difficulty,
    round: buildRound(dataset, difficulty, 1, random),
    outcomes: [],
  };
}

/** Walk the existing trained tree; answering and undoing never retrain it. */
export function roundView(round: GameRound) {
  let node: TreeNode = round.training.tree;
  const path = [node.metadata.nodeId];
  for (const answer of round.answers) {
    if (
      node.kind !== 'decision' ||
      node.attribute !== answer.attribute ||
      node.metadata.nodeId !== answer.nodeId
    )
      throw new Error('Lịch sử câu trả lời không khớp cây.');
    const child: TreeNode | undefined = Object.hasOwn(node.children, answer.value)
      ? node.children[answer.value]
      : undefined;
    if (!child) throw new Error('Nhánh trả lời không tồn tại.');
    node = child;
    path.push(node.metadata.nodeId);
  }
  return { node, path, candidates: node.metadata.samples };
}

export function beginRound(round: GameRound): GameRound {
  if (round.stage !== 'memorize') throw new Error('Vòng chơi đã bắt đầu.');
  return { ...round, stage: 'questioning' };
}

export function answerRound(round: GameRound, value: string): GameRound {
  if (round.stage !== 'questioning' || round.outcome)
    throw new Error('Vòng chơi không nhận câu trả lời lúc này.');
  const { node } = roundView(round);
  if (node.kind !== 'decision') throw new Error('Đã đến kết quả dự đoán.');
  const child = Object.hasOwn(node.children, value) ? node.children[value] : undefined;
  if (!child || !child.metadata.samples.length)
    throw new Error('Không có ứng viên cho lựa chọn này. Hãy kiểm tra đặc điểm đối tượng.');
  const answers = [
    ...round.answers,
    { attribute: node.attribute, nodeId: node.metadata.nodeId, value },
  ];
  const event = createTrace();
  event.emit('PREDICTION_STEP', node.metadata, {
    attribute: node.attribute,
    answer: value,
    nextNodeId: child.metadata.nodeId,
    candidates: child.metadata.candidateLabels,
    fallback: false,
  });
  const trace = [
    ...round.trace,
    ...event.events.map((e) => ({ ...e, stepId: round.trace.length + e.stepId })),
  ];
  if (child.kind === 'leaf') {
    const result = predict(
      round.training.tree,
      Object.fromEntries(answers.map((a) => [a.attribute, a.value])),
    );
    return { ...round, answers, trace: result.trace, stage: 'resolved' };
  }
  return { ...round, answers, trace };
}

export function undoAnswer(round: GameRound): GameRound {
  if (!round.answers.length || round.outcome) throw new Error('Không thể quay lại câu trước.');
  const answers = round.answers.slice(0, -1);
  return {
    ...round,
    answers,
    trace: round.trace.filter((e) => e.type === 'PREDICTION_STEP').slice(0, answers.length),
    stage: 'questioning',
  };
}

export function confirmRound(session: GameSession, confirmed: boolean): GameSession {
  const { round } = session;
  if (round.stage !== 'resolved' || round.outcome)
    throw new Error('Chưa có kết quả hoặc vòng này đã được ghi nhận.');
  const result = round.trace.at(-1);
  if (result?.type !== 'PREDICTION_COMPLETED') throw new Error('Thiếu kết quả prediction.');
  const outcome: RoundOutcome = {
    confirmed,
    label: result.payload.label,
    questions: result.payload.questions,
    ambiguous: result.payload.ambiguous,
    fallback: result.payload.fallback,
  };
  return { ...session, round: { ...round, outcome }, outcomes: [...session.outcomes, outcome] };
}

export function nextRound(
  session: GameSession,
  dataset: Dataset,
  random = Math.random,
): GameSession {
  if (!session.round.outcome) throw new Error('Hãy xác nhận kết quả vòng hiện tại trước.');
  if (session.outcomes.length >= ROUNDS_PER_SESSION) throw new Error('Hồ sơ đã hoàn thành.');
  if (session.domainId !== dataset.domain.id) throw new Error('Lĩnh vực không khớp phiên chơi.');
  return {
    ...session,
    round: buildRound(dataset, session.difficulty, session.round.number + 1, random),
  };
}

export function sessionStatistics(session: GameSession) {
  const completed = session.outcomes.length;
  const confirmed = session.outcomes.filter(
    (o) => o.confirmed && !o.ambiguous && !o.fallback,
  ).length;
  const questions = session.outcomes.reduce((sum, o) => sum + o.questions, 0);
  return {
    completed,
    confirmed,
    questions,
    averageQuestions: completed ? questions / completed : 0,
    finished: completed === ROUNDS_PER_SESSION,
  };
}
