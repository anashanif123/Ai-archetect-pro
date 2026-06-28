import { create } from 'zustand';

const MAX_HISTORY = 50;

const useHistoryStore = create((set, get) => ({
  past: [],
  future: [],

  // Push current state to history (call before making a change)
  pushState: (state) =>
    set((s) => ({
      past: [...s.past.slice(-(MAX_HISTORY - 1)), JSON.parse(JSON.stringify(state))],
      future: [], // Clear redo stack on new action
    })),

  // Undo — pop from past, push current to future
  undo: (currentState, applyState) => {
    const { past, future } = get();
    if (past.length === 0) return;

    const previous = past[past.length - 1];
    set({
      past: past.slice(0, -1),
      future: [JSON.parse(JSON.stringify(currentState)), ...future],
    });
    applyState(previous);
  },

  // Redo — pop from future, push current to past
  redo: (currentState, applyState) => {
    const { past, future } = get();
    if (future.length === 0) return;

    const next = future[0];
    set({
      past: [...past, JSON.parse(JSON.stringify(currentState))],
      future: future.slice(1),
    });
    applyState(next);
  },

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  clearHistory: () => set({ past: [], future: [] }),
}));

export default useHistoryStore;
