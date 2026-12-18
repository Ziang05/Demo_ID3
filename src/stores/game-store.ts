import { create } from 'zustand';
import { gameDatasets } from '../data/game/index.ts';
import {
  answerRound,
  beginRound,
  confirmRound,
  createSession,
  nextRound,
  undoAnswer,
  type DifficultyId,
  type GameSession,
} from '../core/game/session.ts';

interface GameState {
  session: GameSession | null;
  error: string | null;
  start: (domain: string, difficulty: DifficultyId) => boolean;
  begin: () => void;
  answer: (value: string) => void;
  undo: () => void;
  confirm: (correct: boolean) => void;
  next: () => void;
  reset: () => void;
  clearError: () => void;
}

// Each browser tab owns this in-memory store. No server or shared game state.
export const useGameStore = create<GameState>((set, get) => {
  const update = (fn: (session: GameSession) => GameSession) => {
    try {
      const session = get().session;
      if (!session) throw new Error('Bạn chưa có phiên chơi. Hãy chọn một lĩnh vực.');
      set({ session: fn(session), error: null });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại.' });
    }
  };
  return {
    session: null,
    error: null,
    start(domain, difficulty) {
      try {
        const dataset = gameDatasets.find((d) => d.domain.id === domain);
        if (!dataset) throw new Error('Không tìm thấy lĩnh vực.');
        set({ session: createSession(dataset, difficulty), error: null });
        return true;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Không thể khởi tạo phiên chơi.' });
        return false;
      }
    },
    begin: () => update((s) => ({ ...s, round: beginRound(s.round) })),
    answer: (value) => update((s) => ({ ...s, round: answerRound(s.round, value) })),
    undo: () => update((s) => ({ ...s, round: undoAnswer(s.round) })),
    confirm: (correct) => update((s) => confirmRound(s, correct)),
    next: () =>
      update((s) => {
        const dataset = gameDatasets.find((d) => d.domain.id === s.domainId);
        if (!dataset) throw new Error('Không tìm thấy lĩnh vực của phiên chơi.');
        return nextRound(s, dataset);
      }),
    reset: () => set({ session: null, error: null }),
    clearError: () => set({ error: null }),
  };
});
