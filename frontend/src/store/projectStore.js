import { create } from 'zustand';

const useProjectStore = create((set) => ({
  currentProject: null,
  projects: [],
  isLoading: false,
  error: null,

  setCurrentProject: (project) => set({ currentProject: project }),
  setProjects: (projects) => set({ projects }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  clearProject: () => set({ currentProject: null }),
}));

export default useProjectStore;
