import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { classDistribution, entropy, majority } from '../src/core/id3/entropy.ts';
import { informationGain, partitionDataset, selectBestAttribute } from '../src/core/id3/informationGain.ts';
import { train } from '../src/core/id3/train.ts';
import { predict } from '../src/core/id3/predict.ts';
import { traverseTree } from '../src/core/id3/statistics.ts';
import { assertDataset } from '../src/data/validation/validate.ts';
import { gameDatasets } from '../src/data/game/index.ts';
import expectedJSON from '../src/data/benchmarks/expected.json';
import type { Dataset } from '../src/data/schema/types.ts';

const folder = new URL('../src/data/benchmarks/', import.meta.url);
const edgeFolder = new URL('./fixtures/id3/', import.meta.url);
const internalCases = ['zero-gain', 'conflicting', 'no-features'];
function fixture(id: string): Dataset {
  const value: unknown = JSON.parse(readFileSync(new URL(`${id}.json`, internalCases.includes(id) ? edgeFolder : folder), 'utf8'));
  assertDataset(value); return value;
}
interface Expected { entropy: number; nodes: number; leaves: number; depth: number; root?: string; gains?: Record<string, number>; averageQuestions?: number }
const expectations: Record<string, Expected> = expectedJSON;

describe('independently calculated benchmarks', () => {
  for (const [id, expected] of Object.entries(expectations)) it(id, () => {
    const dataset = fixture(id);
    expect(entropy(classDistribution(dataset.samples))).toBeCloseTo(expected.entropy, 12);
    for (const [key, gain] of Object.entries(expected.gains ?? {})) {
      const f = dataset.features.find(f => f.key === key)!;
      expect(informationGain(dataset.samples, f).gain).toBeCloseTo(gain, 12);
    }
    const { tree, stats } = train(dataset);
    if (expected.root) { expect(tree.kind).toBe('decision'); if (tree.kind === 'decision') expect(tree.attribute).toBe(expected.root); }
    expect(stats.nodes).toBe(expected.nodes); expect(stats.leaves).toBe(expected.leaves); expect(stats.maxDepth).toBe(expected.depth);
    if (expected.averageQuestions !== undefined) expect(stats.averageQuestions).toBeCloseTo(expected.averageQuestions, 12);
  });
  it('all JSON benchmark datasets have independent expectations', () => {
    expect([...readdirSync(folder), ...readdirSync(edgeFolder)].filter(f => f.endsWith('.json') && f !== 'expected.json').map(f => f.replace('.json', '')).sort()).toEqual(Object.keys(expectations).sort());
  });
});

describe('edge conditions and prediction', () => {
  it('0 log2 0 and empty distribution', () => { expect(entropy({ yes: 4, no: 0 })).toBe(0); expect(entropy({})).toBe(0); });
  it('rejects invalid counts', () => { expect(() => entropy({ x: -1 })).toThrow(); expect(() => entropy({ x: NaN })).toThrow(); });
  it('majority ties have deterministic Unicode order', () => { expect(majority({ yes: 2, no: 2 })).toBe('no'); expect(majority({})).toBeNull(); });
  it('partitions conserve samples, include schema empty branches and real entropy', () => {
    const ds = fixture('empty-branch'); const parts = partitionDataset(ds.samples, ds.features[0]!);
    expect(parts.map(p => p.samples.length)).toEqual([1, 1, 0]); expect(parts.map(p => p.entropy)).toEqual([0, 0, 0]);
    expect(parts.flatMap(p => p.sampleIds).sort()).toEqual(ds.samples.map(s => s.id).sort());
  });
  it('partition rejects missing/unknown values rather than dropping rows', () => {
    const ds = fixture('balanced'); ds.samples[0]!.attributes.a = 'bad'; expect(() => partitionDataset(ds.samples, ds.features[0]!)).toThrow();
  });
  it('tie uses schema order, even if lexical order differs', () => {
    const ds = fixture('tie'); ds.features.reverse(); const { tree } = train(ds); expect(tree.kind === 'decision' && tree.attribute).toBe('b');
    expect(selectBestAttribute([])).toBeUndefined();
  });
  it('XOR zero gain continues and predicts all rows', () => {
    const ds = fixture('xor'); const { tree } = train(ds);
    for (const sample of ds.samples) expect(predict(tree, sample.attributes)).toMatchObject({ label: sample.label, questions: 2, fallback: false, ambiguous: false });
  });
  it('empty root returns null without inventing a label', () => { const { tree } = train(fixture('empty')); expect(predict(tree, {})).toMatchObject({ label: null, candidates: [], fallback: true, questions: 0 }); });
  it('empty branch uses parent majority and marks uncertainty', () => { expect(predict(train(fixture('empty-branch')).tree, { a: 'unused' })).toMatchObject({ label: 'no', fallback: true, ambiguous: true, candidates: ['no', 'yes'], reason: 'empty' }); });
  it('unseen and missing answers use current node majority', () => {
    const tree = train(fixture('play-tennis')).tree;
    expect(predict(tree, {})).toMatchObject({ label: 'Yes', fallback: true, reason: 'missing-answer', questions: 1 });
    expect(predict(tree, { outlook: 'Snow' })).toMatchObject({ label: 'Yes', fallback: true, reason: 'unseen-value' });
    expect(predict(tree, { outlook: 'Sunny', humidity: 'unknown' })).toMatchObject({ label: 'No', fallback: true, reason: 'unseen-value', questions: 2 });
  });
  it('ambiguous leaf retains candidates and exhaustion reason', () => {
    expect(predict(train(fixture('conflicting')).tree, { a: '0' })).toMatchObject({ label: 'no', candidates: ['no', 'yes'], ambiguous: true, fallback: true, reason: 'no-features' });
  });
  it('invalid training input fails explicitly', () => { const ds = fixture('balanced'); delete ds.samples[0]!.attributes.a; expect(() => train(ds)).toThrow('MISSING_FEATURE'); });
  it('training and prediction do not mutate input/tree/trace', () => {
    const ds = fixture('play-tennis'); const before = JSON.stringify(ds); const result = train(ds); const saved = JSON.stringify(result);
    predict(result.tree, ds.samples[0]!.attributes); expect(JSON.stringify(result)).toBe(saved); expect(JSON.stringify(ds)).toBe(before);
    ds.samples[0]!.label = 'changed'; expect(result.tree.metadata.samples[0]!.label).toBe('No');
    result.tree.metadata.samples[0]!.label = 'tree changed'; expect(result.trace[0]!.samples[0]!.label).toBe('No');
  });
  it('safe category keys such as __proto__ work without prototype collisions', () => {
    const ds = fixture('balanced'); ds.features[0]!.values[0] = '__proto__'; ds.samples[0]!.attributes.a = '__proto__'; ds.samples[0]!.label = '__proto__';
    expect(predict(train(ds).tree, { a: '__proto__' }).label).toBe('__proto__');
  });
});

describe('trace mirrors execution', () => {
  it('events, calculations, recursion stack and node snapshots are consistent', () => {
    const ds = fixture('play-tennis'); const { tree, trace, stats } = train(ds);
    const nodes = new Map([...traverseTree(tree)].map(n => [n.metadata.nodeId, n]));
    const stack: string[] = [];
    trace.forEach((event, index) => {
      expect(event).not.toHaveProperty('evaluations');
      expect(event).not.toHaveProperty('majorityLabel');
      expect(event.stepId).toBe(index); const node = nodes.get(event.nodeId)!;
      expect(event.sampleIds).toEqual(node.metadata.sampleIds); expect(event.entropy).toBeCloseTo(entropy(classDistribution(event.samples)), 12);
      expect(event.depth).toBe(node.metadata.depth); expect(event.parentNodeId).toBe(node.metadata.parentNodeId);
      if (event.type === 'NODE_ENTERED') { expect(event.payload.callStack.at(-1)).toBe(event.nodeId); expect(event.payload.callStack.length).toBe(event.depth + 1); }
      if (event.type === 'RECURSION_ENTERED') { stack.push(event.payload.childNodeId); expect(event.payload.callStack.at(-1)).toBe(event.payload.childNodeId); }
      if (event.type === 'RECURSION_EXITED') expect(stack.pop()).toBe(event.payload.childNodeId);
      if (event.type === 'ENTROPY_CALCULATED') expect(event.payload.terms.reduce((s, t) => s + t.contribution, 0)).toBeCloseTo(event.entropy, 12);
      if (event.type === 'INFORMATION_GAIN_CALCULATED') expect(event.payload.gain).toBeCloseTo(event.payload.parentEntropy - event.payload.weightedEntropy, 12);
      if (event.type === 'ATTRIBUTE_EVALUATED') {
        const evaluation = event.payload.evaluation;
        expect(evaluation.partitions.flatMap(p => p.sampleIds).sort()).toEqual([...event.sampleIds].sort());
        expect(evaluation.partitions.reduce((s, p) => s + p.weight * p.entropy, 0)).toBeCloseTo(evaluation.weightedEntropy, 12);
      }
      if (event.type === 'LEAF_CREATED') { expect(node.kind).toBe('leaf'); if (node.kind === 'leaf') expect(event.payload.reason).toBe(node.reason); }
      if (event.type === 'BEST_ATTRIBUTE_SELECTED') expect(node.kind === 'decision' && node.attribute).toBe(event.payload.attribute);
    });
    expect(stack).toEqual([]);
    expect(trace.filter(e => e.type === 'NODE_ENTERED')).toHaveLength(stats.nodes);
    expect(trace.filter(e => e.type === 'LEAF_CREATED')).toHaveLength(stats.leaves);
    expect(trace.at(-1)).toMatchObject({ type: 'TRAINING_COMPLETED', payload: { stats } });
  });
  it('prediction trace follows trained edges and is separate from training trace', () => {
    const ds = fixture('play-tennis'); const trained = train(ds); const prediction = predict(trained.tree, ds.samples[0]!.attributes);
    expect(prediction.trace.map(e => e.stepId)).toEqual([0, 1, 2]);
    expect(prediction.trace.filter(e => e.type === 'PREDICTION_STEP').map(e => e.payload.nextNodeId)).toEqual(prediction.path.slice(1));
    expect(prediction.trace.at(-1)).toMatchObject({ type: 'PREDICTION_COMPLETED', payload: { label: 'No', questions: 2, fallback: false } });
    expect(trained.trace.some(e => e.type === 'PREDICTION_STEP')).toBe(false);
  });
});

describe('all game datasets', () => {
  it('preserves Vietnamese UTF-8 labels and categorical values', () => {
    expect(gameDatasets[0]!.samples[0]!.label).toBe('Voi châu Phi');
    expect(gameDatasets[5]!.samples[0]!.label).toBe('Việt Nam');
    for (const d of gameDatasets) {
      const text = [d.domain.description, ...d.features.flatMap(f => [f.label, f.description, ...f.values]), ...d.samples.flatMap(s => [s.label, ...Object.values(s.attributes)]), ...d.provenance.conventions].join('\n');
      expect(text).not.toMatch(/[?\uFFFD]/u);
    }
  });
  it('has six gameplay domains with 32 samples each', () => { expect(gameDatasets.map(d => d.samples.length)).toEqual([32, 32, 32, 32, 32, 32]); expect(gameDatasets.reduce((n, d) => n + d.samples.length, 0)).toBe(192); });
  it('does not restore the eight removed ambiguous objects', () => {
    const removed = ['animals-07', 'animals-08', 'technology-20', 'technology-21', 'transport-11', 'transport-12', 'geography-09', 'geography-10'];
    expect(gameDatasets.flatMap(d => d.samples).some(s => removed.includes(s.id))).toBe(false);
  });
  for (const dataset of gameDatasets) it(`${dataset.domain.name}: every sample predicts unambiguously without fallback`, () => {
    const result = train(dataset);
    expect(result.validation.valid).toBe(true); expect(dataset.features.length).toBeGreaterThanOrEqual(8); expect(dataset.features.length).toBeLessThanOrEqual(15);
    expect(result.validation.conflictingGroups).toEqual([]);
    for (const sample of dataset.samples) {
      const prediction = predict(result.tree, sample.attributes);
      expect(prediction.label, sample.id).toBe(sample.label);
      expect(prediction.candidates).toEqual([sample.label]);
      expect(prediction.ambiguous).toBe(false);
      expect(prediction.fallback).toBe(false);
    }
  });
});

