import { describe, it, expect } from 'vitest';
import { createHuman, askHuman, guessHuman, humanOptions } from '../src/core/game/human.ts';
import { buildChallenge } from '../src/core/game/challenge.ts';
import { createSession } from '../src/core/game/session.ts';
import { gameDatasets } from '../src/data/game/index.ts';
import { useExpansionStore, campaignStages } from '../src/stores/expansion-store.ts';
import { useGameStore } from '../src/stores/game-store.ts';
import xor from '../src/data/benchmarks/xor.json';
import type { Dataset } from '../src/data/schema/types.ts';
import { treePresentation } from '../src/features/decision-tree/tree-presentation.ts';
const dataset = createSession(gameDatasets[0]!, 'rookie', () => 0).round.dataset;
describe('Human Detective', () => {
  it('answers truthfully and scores at the same candidate state', () => {
    let g = createHuman(dataset, () => 0);
    const target = dataset.samples[0]!;
    while (g.candidateIds.length > 1) {
      const opts = humanOptions(g);
      const best = [...opts].sort((a, b) => b.gain - a.gain)[0]!;
      g = askHuman(g, best.attribute);
      expect(g.turns.at(-1)?.score).toBe(1000);
      expect(g.candidateIds).toContain(target.id);
    }
    expect(guessHuman(g, target.id).guess).toBe(target.id);
    expect(() => askHuman(guessHuman(g, target.id), 'unknown')).toThrow();
  });
  it('handles zero-gain XOR without division by zero and rejects repeated attributes', () => {
    let g = createHuman(xor as Dataset, () => 0);
    g = askHuman(g, 'a');
    expect(g.turns[0]?.score).toBeNull();
    expect(() => askHuman(g, 'a')).toThrow();
    g = askHuman(g, 'b');
    expect(g.candidateIds).toHaveLength(1);
  });
});
describe('manual decision tree', () => {
  const raw = { ...gameDatasets[0]!, samples: gameDatasets[0]!.samples.filter(s => dataset.samples.some(other => other.id === s.id)) };
  it('shows readable Unicode paths and short labels without changing choice IDs', () => {
    const result = buildChallenge(raw, { root: 'habitat' });
    const saved = JSON.stringify(result.tree);
    const presentation = treePresentation(result.tree, raw);
    const branchId = `root/${encodeURIComponent('cạn')}`;
    expect(presentation.paths[branchId]).toContain('Môi trường hoạt động chính = cạn');
    expect(presentation.labels[branchId]).toMatch(/^Nút \d+$/);
    expect(Object.values(presentation.paths).every(path => !/%[0-9A-F]{2}/i.test(path))).toBe(true);
    expect(JSON.stringify(result.tree)).toBe(saved);
    expect(result.frontier.some(node => node.id === branchId)).toBe(true);
  });
  it('requires choices at each nonterminal node and compares on identical samples', () => {
    const choices: Record<string, string> = {};
    let r = buildChallenge(raw, choices);
    expect(r.comparison).toBeNull();
    while (r.frontier.length) {
      for (const f of r.frontier) choices[f.id] = f.features[0]!.key;
      r = buildChallenge(raw, choices);
    }
    expect(r.comparison?.manual.correct).toBe(8);
    expect(r.comparison?.id3.correct).toBe(8);
    expect(r.comparison?.manual.total).toBe(r.comparison?.id3.total);
  });
  it('does not stop XOR at gain zero', () => {
    const r = buildChallenge(xor as Dataset, { root: 'a', 'root/0': 'b', 'root/1': 'b' });
    expect(r.comparison?.manual).toMatchObject({ nodes: 7, leaves: 4, maxDepth: 2, correct: 4 });
  });
});
describe('campaign progression', () => {
  it('locks unavailable levels and rejects claiming incomplete sessions', () => {
    expect(campaignStages.filter((s) => s.difficulty === 'master')).toHaveLength(6);
    const s = useExpansionStore.getState();
    s.startCampaign(['animals/junior']);
    expect(useExpansionStore.getState().error).toContain('cấp trước');
    s.startCampaign(['animals/rookie']);
    s.claim();
    expect(useExpansionStore.getState().completed).toEqual([]);
  });
  it('allows a Master campaign only after the Senior prerequisite', () => {
    useExpansionStore.setState({ completed: [], campaign: null });
    useExpansionStore.getState().startCampaign(['animals/master']);
    expect(useExpansionStore.getState().error).toContain('cấp trước');
    useExpansionStore.setState({ completed: ['animals/senior'] });
    useExpansionStore.getState().startCampaign(['animals/master']);
    expect(useGameStore.getState().session?.difficulty).toBe('master');
    expect(useGameStore.getState().session?.round.dataset.samples).toHaveLength(32);
  });
  it('unlocks only after three successful rounds and advances a mixed-domain sequence', () => {
    useExpansionStore.setState({ completed: [], campaign: null });
    useExpansionStore.getState().startCampaign(['animals/rookie', 'technology/rookie']);
    const session = useGameStore.getState().session!;
    useGameStore.setState({
      session: {
        ...session,
        outcomes: Array.from({ length: 3 }, () => ({
          confirmed: true,
          label: 'x',
          questions: 2,
          ambiguous: false,
          fallback: false,
        })),
      },
    });
    useExpansionStore.getState().claim();
    expect(useExpansionStore.getState().completed).toContain('animals/rookie');
    expect(useGameStore.getState().session?.domainId).toBe('technology');
    expect(useGameStore.getState().session?.outcomes).toEqual([]);
    useExpansionStore.getState().claim();
    expect(useExpansionStore.getState().campaign?.index).toBe(1);
  });
});
