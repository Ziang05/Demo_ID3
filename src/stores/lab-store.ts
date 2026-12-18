import { create } from 'zustand';
import { catalogEntry } from '../data/catalog.ts';
import { train } from '../core/id3/train.ts';
import { trainingSteps } from '../core/trace/summary.ts';

interface LabState {
  key: string;
  training: ReturnType<typeof train>;
  index: number;
  playing: boolean;
  speed: number;
  error: string | null;
  selectedNode: string | null;
  detailed: boolean;
  setDetailed: (value: boolean) => void;
  step: (direction: number) => void;
  load: (key: string) => void;
  seek: (index: number) => void;
  tick: () => void;
  toggle: () => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
  inspect: (id: string | null) => void;
}
const initialKey = 'benchmark/play-tennis';
export const useLabStore = create<LabState>((set, get) => ({
  key: initialKey,
  training: train(catalogEntry(initialKey).dataset),
  index: 0,
  playing: false,
  speed: 1,
  selectedNode: null,
  error: null,
  detailed: false,
  setDetailed(detailed) {
    const { index, training } = get();
    set({
      detailed,
      playing: false,
      selectedNode: null,
      index: detailed ? index : (trainingSteps(training.trace).filter(s => s.index <= index).at(-1)?.index ?? 0),
    });
  },
  step(direction) {
    const s = get();
    if (s.detailed) {
      s.seek(s.index + direction);
      return;
    }
    const steps = trainingSteps(s.training.trace);
    const position = steps.findIndex(step => step.index === s.index);
    s.seek(steps[Math.max(0, Math.min(steps.length - 1, position + direction))]!.index);
  },
  load(key) {
    if (key === get().key) return;
    try {
      const training = train(catalogEntry(key).dataset);
      set({ key, training, index: 0, playing: false, selectedNode: null, error: null });
    } catch (error) {
      set({
        playing: false,
        error: error instanceof Error ? error.message : 'Không thể huấn luyện dataset.',
      });
    }
  },
  seek(index) {
    if (Number.isFinite(index))
      set({
        index: Math.max(0, Math.min(get().training.trace.length - 1, Math.floor(index))),
        playing: false,
        selectedNode: null,
      });
  },
  tick() {
    if (!get().playing) return;
    const { index, training } = get();
    const next = get().detailed
      ? Math.min(index + 1, training.trace.length - 1)
      : (trainingSteps(training.trace).find(step => step.index > index)?.index ?? training.trace.length - 1);
    set({ index: next, playing: next < training.trace.length - 1, selectedNode: null });
  },
  toggle() {
    const { index, training, playing } = get();
    set({
      playing: !playing,
      index: index === training.trace.length - 1 && !playing ? 0 : index,
      selectedNode: null,
    });
  },
  reset: () => set({ index: 0, playing: false, selectedNode: null }),
  setSpeed: (speed) => {
    if ([0.5, 1, 2, 4].includes(speed)) set({ speed });
  },
  inspect: (selectedNode) => set({ selectedNode, playing: false }),
}));
