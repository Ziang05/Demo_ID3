import type { Dataset } from '../../data/schema/types.ts';
import { informationGain, selectBestAttribute } from '../id3/informationGain.ts';
import { train } from '../id3/train.ts';
export interface HumanTurn {
  attribute: string;
  answer: string;
  gain: number;
  bestGain: number;
  score: number | null;
}
export interface HumanGame {
  dataset: Dataset;
  targetId: string;
  candidateIds: string[];
  turns: HumanTurn[];
  guess: string | null;
}
export function createHuman(dataset: Dataset, random = Math.random): HumanGame {
  const checked = train(dataset);
  if (!dataset.samples.length || !checked.validation.distinguishable)
    throw new Error('Cần dataset phân biệt được và không rỗng.');
  const value = random();
  if (value < 0 || value >= 1 || !Number.isFinite(value)) throw new Error('Random không hợp lệ.');
  return {
    dataset,
    targetId: dataset.samples[Math.floor(value * dataset.samples.length)]!.id,
    candidateIds: dataset.samples.map((s) => s.id),
    turns: [],
    guess: null,
  };
}
export function humanOptions(game: HumanGame) {
  const samples = game.dataset.samples.filter((s) => game.candidateIds.includes(s.id));
  return game.dataset.features
    .filter((f) => !game.turns.some((t) => t.attribute === f.key))
    .map((f) => informationGain(samples, f));
}
export function askHuman(game: HumanGame, attribute: string): HumanGame {
  if (game.guess !== null) throw new Error('Vòng đã kết thúc.');
  const options = humanOptions(game),
    selected = options.find((e) => e.attribute === attribute),
    best = selectBestAttribute(options);
  if (!selected || !best) throw new Error('Thuộc tính không hợp lệ hoặc đã dùng.');
  const answer = game.dataset.samples.find((s) => s.id === game.targetId)!.attributes[attribute]!;
  const partition = selected.partitions.find((p) => p.value === answer)!;
  return {
    ...game,
    candidateIds: partition.sampleIds,
    turns: [
      ...game.turns,
      {
        attribute,
        answer,
        gain: selected.gain,
        bestGain: best.gain,
        score: best.gain > 0 ? Math.round((1000 * selected.gain) / best.gain) : null,
      },
    ],
  };
}
export function guessHuman(game: HumanGame, id: string): HumanGame {
  if (game.guess !== null || !game.candidateIds.includes(id))
    throw new Error('Đáp án không hợp lệ.');
  return { ...game, guess: id };
}
