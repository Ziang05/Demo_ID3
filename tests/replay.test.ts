import { beforeEach, describe, expect, it } from 'vitest';
import { catalogEntry, datasetCatalog } from '../src/data/catalog.ts';
import { replayTrace, PSEUDOCODE_LINE } from '../src/core/trace/replay.ts';
import { train } from '../src/core/id3/train.ts';
import { predict } from '../src/core/id3/predict.ts';
import { traverseTree } from '../src/core/id3/statistics.ts';
import { useLabStore } from '../src/stores/lab-store.ts';
import { useGameStore } from '../src/stores/game-store.ts';

const tennis = catalogEntry('benchmark/play-tennis').dataset;
const training = train(tennis);

describe('trace replay without future data', () => {
  it('starts with only a pending root, no evaluated features, branches or final statistics', () => {
    const state = replayTrace(training.trace, 0);
    expect(Object.keys(state.nodes)).toEqual(['node-0']);
    expect(state.nodes['node-0']).toMatchObject({
      kind: 'pending',
      evaluations: [],
      terms: null,
      attribute: null,
    });
    expect(state.edges).toEqual([]);
    expect(state.stats).toBeNull();
    expect(replayTrace(training.trace, -1).current).toBeNull();
  });
  it('entropy terms and independent Play Tennis values appear at their actual events', () => {
    const entropyStep = training.trace.findIndex((e) => e.type === 'ENTROPY_CALCULATED');
    const node = replayTrace(training.trace, entropyStep).nodes['node-0']!;
    expect(node.context.entropy).toBeCloseTo(0.9402859586706311, 12);
    expect(node.terms?.map((t) => t.count).sort()).toEqual([5, 9]);
    const selectedStep = training.trace.findIndex((e) => e.type === 'BEST_ATTRIBUTE_SELECTED');
    expect(replayTrace(training.trace, selectedStep - 1).nodes['node-0']!.attribute).toBeNull();
    const selected = replayTrace(training.trace, selectedStep).nodes['node-0']!;
    expect(selected.attribute).toBe('outlook');
    expect(selected.kind).toBe('pending');
    expect(selected.evaluations.find((e) => e.attribute === 'outlook')?.gain).toBeCloseTo(
      0.24674981977443933,
      12,
    );
  });
  it('every prefix contains exactly the entered nodes and evaluated attributes of that prefix', () => {
    training.trace.forEach((event, index) => {
      const prefix = training.trace.slice(0, index + 1);
      const state = replayTrace(training.trace, index);
      expect(Object.keys(state.nodes)).toEqual(
        prefix.filter((e) => e.type === 'NODE_ENTERED').map((e) => e.nodeId),
      );
      for (const node of Object.values(state.nodes))
        expect(node.evaluations.map((e) => e.attribute)).toEqual(
          prefix
            .filter((e) => e.type === 'ATTRIBUTE_EVALUATED' && e.nodeId === node.context.nodeId)
            .map((e) => (e.type === 'ATTRIBUTE_EVALUATED' ? e.payload.evaluation.attribute : '')),
        );
      expect(state.stats !== null).toBe(event.type === 'TRAINING_COMPLETED');
      for (const edge of state.edges) {
        expect(state.nodes[edge.source]).toBeDefined();
        expect(state.nodes[edge.target]).toBeDefined();
      }
      expect(PSEUDOCODE_LINE[event.type]).toBeGreaterThanOrEqual(0);
    });
  });
  it('reconstructs the completed tree and all empty branches exactly from trace', () => {
    for (const key of [
      'benchmark/play-tennis',
      'benchmark/empty-branch',
      'benchmark/xor',
      'benchmark/empty',
    ]) {
      const result = train(catalogEntry(key).dataset);
      const state = replayTrace(result.trace, result.trace.length - 1);
      expect(state.stats).toEqual(result.stats);
      expect(state.callStack).toEqual([]);
      expect(state.edges).toHaveLength(result.stats.nodes - 1);
      for (const node of traverseTree(result.tree)) {
        const projected = state.nodes[node.metadata.nodeId]!;
        expect(projected.kind).toBe(node.kind);
        expect(projected.context.samples).toEqual(node.metadata.samples);
        expect(projected.evaluations).toEqual(node.metadata.evaluations);
        if (node.kind === 'leaf')
          expect(projected).toMatchObject({
            label: node.label,
            reason: node.reason,
            ambiguous: node.ambiguous,
          });
        else expect(projected.attribute).toBe(node.attribute);
      }
    }
  });
  it('Previous/Reset are deterministic and do not mutate trace input', () => {
    const saved = JSON.stringify(training);
    const before = replayTrace(training.trace, 4);
    replayTrace(training.trace, training.trace.length - 1);
    expect(replayTrace(training.trace, 4)).toEqual(before);
    expect(JSON.stringify(training)).toBe(saved);
  });
  it('keeps call stacks paired across entry and return', () => {
    training.trace.forEach((event, index) => {
      if (
        event.type === 'NODE_ENTERED' ||
        event.type === 'RECURSION_ENTERED' ||
        event.type === 'RECURSION_EXITED'
      )
        expect(replayTrace(training.trace, index).callStack).toEqual(event.payload.callStack);
    });
  });
  it('projects prediction path from real prediction events', () => {
    const result = predict(training.tree, tennis.samples[0]!.attributes);
    expect(replayTrace(result.trace, result.trace.length - 1).path).toEqual(result.path);
  });
});

describe('independent playback store', () => {
  beforeEach(() => {
    useLabStore.getState().setDetailed(true);
    useLabStore.getState().load('benchmark/xor');
    useLabStore.getState().load('benchmark/play-tennis');
    useLabStore.getState().reset();
    useLabStore.getState().setSpeed(1);
  });
  it('seek/reset/speed/playback keep the trained tree reference and do not affect gameplay', () => {
    useGameStore.getState().start('animals', 'rookie');
    const session = useGameStore.getState().session;
    const original = useLabStore.getState().training;
    useLabStore.getState().seek(9);
    useLabStore.getState().setSpeed(4);
    useLabStore.getState().toggle();
    useLabStore.getState().tick();
    expect(useLabStore.getState().index).toBe(10);
    useLabStore.getState().reset();
    expect(useLabStore.getState()).toMatchObject({ index: 0, playing: false });
    expect(useLabStore.getState().training).toBe(original);
    expect(useGameStore.getState().session).toBe(session);
  });
  it('clamps steps, pauses on seek/inspect and ignores stale timer callbacks', () => {
    useLabStore.getState().seek(-9);
    expect(useLabStore.getState().index).toBe(0);
    useLabStore.getState().tick();
    expect(useLabStore.getState().index).toBe(0);
    useLabStore.getState().toggle();
    useLabStore.getState().inspect('node-0');
    expect(useLabStore.getState().playing).toBe(false);
    useLabStore.getState().seek(99999);
    expect(useLabStore.getState().index).toBe(useLabStore.getState().training.trace.length - 1);
    useLabStore.getState().seek(NaN);
    expect(Number.isFinite(useLabStore.getState().index)).toBe(true);
  });
  it('stops playback at completion and restarts at zero on Play', () => {
    useLabStore.getState().toggle();
    for (let i = 0; i < training.trace.length + 1; i++) useLabStore.getState().tick();
    expect(useLabStore.getState()).toMatchObject({
      playing: false,
      index: training.trace.length - 1,
    });
    useLabStore.getState().toggle();
    expect(useLabStore.getState()).toMatchObject({ playing: true, index: 0 });
  });
  it('validates dataset changes, retains the current training on error', () => {
    const original = useLabStore.getState().training;
    useLabStore.getState().load('missing');
    expect(useLabStore.getState().error).toContain('Không tìm thấy');
    expect(useLabStore.getState().training).toBe(original);
    useLabStore.getState().load('benchmark/empty');
    expect(useLabStore.getState()).toMatchObject({ index: 0, playing: false, error: null });
    expect(useLabStore.getState().training.stats.samples).toBe(0);
  });
  it('catalog exposes only distinguishable gameplay and benchmarks', () => {
    expect(
      datasetCatalog
        .filter((e) => e.group === 'game')
        .reduce((n, e) => n + e.dataset.samples.length, 0),
    ).toBe(192);
    expect(datasetCatalog.filter((e) => e.group === 'benchmark')).toHaveLength(9);
  });
});
