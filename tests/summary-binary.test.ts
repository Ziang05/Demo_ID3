import { describe, it, expect } from 'vitest';
import { gameDatasets } from '../src/data/game/index.ts';
import { binaryGameplay } from '../src/data/schema/binary-gameplay.ts';
import { train } from '../src/core/id3/train.ts';
import { predict } from '../src/core/id3/predict.ts';
import { trainingSteps } from '../src/core/trace/summary.ts';
import { replayTrace } from '../src/core/trace/replay.ts';
import { useLabStore } from '../src/stores/lab-store.ts';
describe('summary playback', () => {
  it('groups all feature evaluations and preserves the completed tree', () => {
    const result = train(gameDatasets[0]!);
    const steps = trainingSteps(result.trace);
    expect(steps.length).toBeLessThan(result.trace.length / 4);
    expect(steps[0]!.index).toBe(0);
    expect(steps.at(-1)!.index).toBe(result.trace.length - 1);
    expect(steps.slice(0, 6).map(s => result.trace[s.index]!.type)).toEqual([
      'NODE_ENTERED', 'ENTROPY_CALCULATED', 'STOP_CONDITION_CHECKED', 'INFORMATION_GAIN_CALCULATED',
      'BEST_ATTRIBUTE_SELECTED', 'DATASET_SPLIT',
    ]);
    const gain = replayTrace(result.trace, steps[3]!.index).nodes['node-0']!;
    expect(gain.evaluations).toHaveLength(gameDatasets[0]!.features.length);
    expect(gain.attribute).toBeNull();
    expect(steps.some(s => result.trace[s.index]!.type === 'RECURSION_ENTERED')).toBe(true);
    expect(steps.some(s => result.trace[s.index]!.type === 'LEAF_CREATED')).toBe(true);
    for (const step of steps) {
      const event = result.trace[step.index]!;
      if (event.type === 'DATASET_SPLIT') {
        const node = replayTrace(result.trace, step.index).nodes[event.nodeId]!;
        expect(node.evaluations.length).toBe(event.remainingAttributes.length);
        expect(node.attribute).toBe(event.payload.attribute);
      }
    }
    expect(replayTrace(result.trace, steps.at(-1)!.index).stats).toEqual(result.stats);
  });
  it('condensed navigation and autoplay preserve training across mode changes', () => {
    const store = useLabStore.getState();
    store.load('game/animals');
    store.setDetailed(false);
    store.reset();
    const training = useLabStore.getState().training;
    const second = trainingSteps(training.trace)[1]!.index;
    store.step(1);
    expect(useLabStore.getState().index).toBe(second);
    store.step(-1);
    expect(useLabStore.getState().index).toBe(0);
    store.toggle();
    store.tick();
    expect(useLabStore.getState().index).toBe(second);
    store.setDetailed(true);
    store.seek(second - 1);
    store.setDetailed(false);
    expect(useLabStore.getState()).toMatchObject({ index: 0, playing: false });
    expect(useLabStore.getState().training).toBe(training);
    store.load('benchmark/play-tennis');
  });
});
describe('binary gameplay without new facts or targets', () => {
  for (const source of gameDatasets) it(source.domain.name, () => {
    const before = JSON.stringify(source);
    const binary = binaryGameplay(source);
    const result = train(binary);
    expect(binary.samples.map(s => s.id)).toEqual(source.samples.map(s => s.id));
    for (const feature of binary.features) expect(feature.values).toEqual(['Có', 'Không']);
    for (const sample of binary.samples) expect(predict(result.tree, sample.attributes)).toMatchObject({
      label: sample.label, ambiguous: false, fallback: false,
    });
    expect(JSON.stringify(source)).toBe(before);
  });
});
