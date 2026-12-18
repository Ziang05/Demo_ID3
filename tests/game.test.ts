import { describe, expect, it, beforeEach } from 'vitest';
import { gameDatasets } from '../src/data/game/index.ts';
import {
  answerRound,
  availableDifficulties,
  beginRound,
  confirmRound,
  createSession,
  nextRound,
  roundView,
  sessionStatistics,
  undoAnswer,
  type GameSession,
} from '../src/core/game/session.ts';
import { useGameStore } from '../src/stores/game-store.ts';
import type { Sample } from '../src/data/schema/types.ts';

const animals = gameDatasets[0]!;
function solve(session: GameSession, sample: Sample): GameSession {
  let round = beginRound(session.round);
  while (round.stage !== 'resolved') {
    const { node } = roundView(round);
    if (node.kind !== 'decision') throw new Error('Unexpected terminal state');
    round = answerRound(round, sample.attributes[node.attribute]!);
  }
  return { ...session, round };
}

describe('game session and progression', () => {
  it('opens Master for all six domains and still guards insufficient datasets', () => {
    for (const dataset of gameDatasets) {
      expect(availableDifficulties(dataset).every(d => d.available)).toBe(true);
      expect(dataset.samples).toHaveLength(32);
    }
    const small = { ...animals, samples: animals.samples.slice(0, 8) };
    expect(availableDifficulties(small).map(d => d.available)).toEqual([true, false, false, false]);
    expect(() => createSession(small, 'master')).toThrow('chưa đủ');
  });
  it('selects a valid unique subset without changing the original dataset', () => {
    const before = JSON.stringify(animals);
    const session = createSession(animals, 'rookie', () => 0.5);
    expect(session.round.dataset.samples).toHaveLength(8);
    expect(new Set(session.round.dataset.samples.map((s) => s.id)).size).toBe(8);
    expect(session.round.training.validation.distinguishable).toBe(true);
    expect(session.round.stage).toBe('memorize');
    expect(JSON.stringify(animals)).toBe(before);
  });
  it('accepts different random sources and rejects invalid values', () => {
    expect(
      createSession(animals, 'rookie', () => 0).round.dataset.samples.map((s) => s.id),
    ).not.toEqual(
      createSession(animals, 'rookie', () => 0.99).round.dataset.samples.map((s) => s.id),
    );
    expect(() => createSession(animals, 'rookie', () => 1)).toThrow('Random source');
  });
  it('requires preparation, valid answers and a result before confirmation', () => {
    const session = createSession(animals, 'rookie');
    expect(() => answerRound(session.round, 'bad')).toThrow('không nhận');
    expect(() => confirmRound(session, true)).toThrow('Chưa có');
    expect(() => nextRound(session, animals)).toThrow('xác nhận');
    expect(() => undoAnswer(session.round)).toThrow();
    const round = beginRound(session.round);
    expect(() => beginRound(round)).toThrow();
    expect(() => answerRound(round, '__unknown__')).toThrow('Không có ứng viên');
  });
  it('answers and undo traverse the same tree without retraining', () => {
    const session = createSession(animals, 'junior', () => 0.4);
    const training = session.round.training;
    const initial = beginRound(session.round);
    const target = initial.dataset.samples[0]!;
    const root = roundView(initial).node;
    if (root.kind !== 'decision') throw new Error('Expected decision root');
    const answered = answerRound(initial, target.attributes[root.attribute]!);
    const undone = undoAnswer(answered);
    expect(answered.training).toBe(training);
    expect(undone.training).toBe(training);
    expect(undone.answers).toEqual([]);
    expect(undone.trace).toEqual([]);
    expect(roundView(undone).node).toBe(training.tree);
    const repeated = answerRound(undone, target.attributes[root.attribute]!);
    expect(repeated.trace).toEqual(answered.trace);
  });
  it('records exactly three confirmed rounds with separate training and stops at completion', () => {
    let session = createSession(animals, 'rookie', () => 0.2);
    for (let i = 0; i < 3; i++) {
      const training = session.round.training;
      session = solve(session, session.round.dataset.samples[0]!);
      expect(session.round.training).toBe(training);
      expect(session.round.trace.at(-1)?.type).toBe('PREDICTION_COMPLETED');
      session = confirmRound(session, i !== 1);
      expect(() => confirmRound(session, true)).toThrow();
      expect(() => undoAnswer(session.round)).toThrow();
      if (i < 2) {
        session = nextRound(session, animals, () => 0.7);
        expect(session.round.training).not.toBe(training);
        expect(session.round.number).toBe(i + 2);
      }
    }
    const stats = sessionStatistics(session);
    expect(stats).toMatchObject({ completed: 3, confirmed: 2, finished: true });
    expect(stats.questions).toBe(session.outcomes.reduce((sum, o) => sum + o.questions, 0));
    expect(() => nextRound(session, animals)).toThrow('hoàn thành');
  });
  for (const dataset of gameDatasets)
    for (const difficulty of availableDifficulties(dataset).filter(d => d.available))
    it(`${dataset.domain.name} ${difficulty.id}: every selectable sample predicts correctly`, () => {
        const session = createSession(dataset, difficulty.id, () => 0.6);
        for (const sample of session.round.dataset.samples) {
          const solved = solve(session, sample);
          expect(roundView(solved.round).node.kind).toBe('leaf');
          const completion = solved.round.trace.at(-1);
          expect(completion).toMatchObject({
            type: 'PREDICTION_COMPLETED',
            payload: { label: sample.label, ambiguous: false, fallback: false },
          });
          expect(solved.round.trace.map((e) => e.stepId)).toEqual(
            solved.round.trace.map((_, i) => i),
          );
        }
    });
});

describe('Zustand session actions', () => {
  beforeEach(() => useGameStore.getState().reset());
  it('reports and dismisses errors instead of losing the session', () => {
    expect(useGameStore.getState().start('missing', 'rookie')).toBe(false);
    expect(useGameStore.getState().error).toContain('Không tìm thấy');
    useGameStore.getState().clearError();
    expect(useGameStore.getState().error).toBeNull();
    expect(useGameStore.getState().start('animals', 'rookie')).toBe(true);
    const original = useGameStore.getState().session;
    useGameStore.getState().answer('bad');
    expect(useGameStore.getState().session).toBe(original);
    expect(useGameStore.getState().error).not.toBeNull();
    useGameStore.getState().begin();
    expect(useGameStore.getState().session?.round.stage).toBe('questioning');
    useGameStore.getState().reset();
    expect(useGameStore.getState().session).toBeNull();
  });
});
