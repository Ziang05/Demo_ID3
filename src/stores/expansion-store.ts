import { create } from 'zustand';
import { gameDatasets } from '../data/game/index.ts';
import { createSession, availableDifficulties, type DifficultyId } from '../core/game/session.ts';
import { createHuman, askHuman, guessHuman, type HumanGame } from '../core/game/human.ts';
import { useGameStore } from './game-store.ts';
export const campaignStages = gameDatasets.flatMap((d) =>
  availableDifficulties(d)
    .filter((level) => level.available)
    .map((level) => ({
      id: `${d.domain.id}/${level.id}`,
      domain: d.domain.id,
      difficulty: level.id,
      label: `${d.domain.name} · ${level.label}`,
    })),
);
interface ExpansionState {
  human: HumanGame | null;
  wins: number;
  played: number;
  completed: string[];
  campaign: { ids: string[]; index: number } | null;
  error: string | null;
  startHuman: (domain: string, difficulty: DifficultyId) => void;
  ask: (key: string) => void;
  guess: (id: string) => void;
  startCampaign: (ids: string[]) => void;
  claim: () => void;
}
export const useExpansionStore = create<ExpansionState>((set, get) => ({
  human: null,
  wins: 0,
  played: 0,
  completed: [],
  campaign: null,
  error: null,
  startHuman(domain, difficulty) {
    try {
      const d = gameDatasets.find((d) => d.domain.id === domain);
      if (!d) throw new Error('Không tìm thấy lĩnh vực.');
      const subset = createSession(d, difficulty).round.dataset;
      set({ human: createHuman(subset), error: null });
    } catch (e) {
      set({ error: String(e) });
    }
  },
  ask(key) {
    try {
      const g = get().human;
      if (g) set({ human: askHuman(g, key), error: null });
    } catch (e) {
      set({ error: String(e) });
    }
  },
  guess(id) {
    try {
      const g = get().human;
      if (g) {
        const result = guessHuman(g, id);
        set({
          human: result,
          played: get().played + 1,
          wins: get().wins + (id === g.targetId ? 1 : 0),
          error: null,
        });
      }
    } catch (e) {
      set({ error: String(e) });
    }
  },
  startCampaign(ids) {
    const stages = ids.map((id) => campaignStages.find((s) => s.id === id));
    if (!ids.length || stages.some((s) => !s)) {
      set({ error: 'Campaign không hợp lệ.' });
      return;
    }
    const first = stages[0]!;
    const domain = gameDatasets.find((d) => d.domain.id === first.domain)!;
    const levels = availableDifficulties(domain).filter((l) => l.available);
    const index = levels.findIndex((l) => l.id === first.difficulty);
    if (index > 0 && !get().completed.includes(`${first.domain}/${levels[index - 1]!.id}`)) {
      set({ error: 'Hoàn thành cấp trước để mở cấp này.' });
      return;
    }
    if (useGameStore.getState().start(first.domain, first.difficulty))
      set({ campaign: { ids, index: 0 }, error: null });
  },
  claim() {
    const c = get().campaign,
      s = useGameStore.getState().session;
    if (!c || !s) return;
    const stage = campaignStages.find((x) => x.id === c.ids[c.index]);
    if (
      !stage ||
      s.domainId !== stage.domain ||
      s.difficulty !== stage.difficulty ||
      s.outcomes.length !== 3 ||
      s.outcomes.some((o) => !o.confirmed || o.ambiguous || o.fallback)
    ) {
      set({ error: 'Cần hoàn thành đúng cả ba vòng của chặng hiện tại.' });
      return;
    }
    const completed = [...new Set([...get().completed, stage.id])];
    const next = campaignStages.find((x) => x.id === c.ids[c.index + 1]);
    if (next) {
      useGameStore.getState().start(next.domain, next.difficulty);
      set({ completed, campaign: { ...c, index: c.index + 1 }, error: null });
    } else set({ completed, campaign: null, error: null });
  },
}));
