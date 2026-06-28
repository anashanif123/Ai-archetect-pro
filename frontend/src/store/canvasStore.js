import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

const useCanvasStore = create(
  immer((set, get) => ({
    // ─── Layout Data ───────────────────────────────────
    layout: null,
    walls: [],
    rooms: [],
    doors: [],
    windows: [],
    fixtures: [],
    stairs: null,
    plot: null,
    scale: 10,
    // Multi-floor support
    allFloors: [],        // [{floor_num, label, rooms, walls, doors, windows, fixtures}]
    currentFloorIndex: 0, // which floor is shown on canvas

    // ─── Canvas State ──────────────────────────────────
    stageScale: 1,
    stagePosition: { x: 50, y: 50 },

    // ─── Actions: Set Layout ───────────────────────────
    setLayout: (layout) =>
      set((state) => {
        state.layout = layout;
        state.plot  = layout.plot  || null;
        state.scale = layout.scale || 10;
        state.stairs = layout.stairs || null;
        // Multi-floor
        if (layout.floors && layout.floors.length > 0) {
          state.allFloors = layout.floors;
          state.currentFloorIndex = 0;
          const gf = layout.floors[0];
          state.walls    = gf.walls    || [];
          state.rooms    = gf.rooms    || [];
          state.doors    = gf.doors    || [];
          state.windows  = gf.windows  || [];
          state.fixtures = gf.fixtures || [];
        } else {
          state.allFloors = [];
          state.currentFloorIndex = 0;
          state.walls    = layout.walls    || [];
          state.rooms    = layout.rooms    || [];
          state.doors    = layout.doors    || [];
          state.windows  = layout.windows  || [];
          state.fixtures = layout.fixtures || [];
        }
      }),

    setCurrentFloor: (index) =>
      set((state) => {
        const floor = state.allFloors[index];
        if (!floor) return;
        state.currentFloorIndex = index;
        state.walls    = floor.walls    || [];
        state.rooms    = floor.rooms    || [];
        state.doors    = floor.doors    || [];
        state.windows  = floor.windows  || [];
        state.fixtures = floor.fixtures || [];
      }),

    clearLayout: () =>
      set((state) => {
        state.layout = null;
        state.walls = []; state.rooms = []; state.doors = [];
        state.windows = []; state.fixtures = [];
        state.stairs = null; state.plot = null;
        state.allFloors = []; state.currentFloorIndex = 0;
      }),

    // ─── Actions: Update Elements ──────────────────────
    updateWall: (id, updates) =>
      set((state) => {
        const idx = state.walls.findIndex((w) => w.id === id);
        if (idx !== -1) Object.assign(state.walls[idx], updates);
      }),

    addWall: (wall) =>
      set((state) => {
        state.walls.push(wall);
      }),

    removeWall: (id) =>
      set((state) => {
        state.walls = state.walls.filter((w) => w.id !== id);
      }),

    updateRoom: (id, updates) =>
      set((state) => {
        const idx = state.rooms.findIndex((r) => r.id === id);
        if (idx !== -1) Object.assign(state.rooms[idx], updates);
      }),

    updateDoor: (id, updates) =>
      set((state) => {
        const idx = state.doors.findIndex((d) => d.id === id);
        if (idx !== -1) Object.assign(state.doors[idx], updates);
      }),

    addDoor: (door) =>
      set((state) => {
        state.doors.push(door);
      }),

    removeDoor: (id) =>
      set((state) => {
        state.doors = state.doors.filter((d) => d.id !== id);
      }),

    updateWindow: (id, updates) =>
      set((state) => {
        const idx = state.windows.findIndex((w) => w.id === id);
        if (idx !== -1) Object.assign(state.windows[idx], updates);
      }),

    addWindow: (win) =>
      set((state) => {
        state.windows.push(win);
      }),

    removeWindow: (id) =>
      set((state) => {
        state.windows = state.windows.filter((w) => w.id !== id);
      }),

    updateFixture: (id, updates) =>
      set((state) => {
        const idx = state.fixtures.findIndex((f) => f.id === id);
        if (idx !== -1) Object.assign(state.fixtures[idx], updates);
      }),

    addFixture: (fixture) =>
      set((state) => {
        state.fixtures.push(fixture);
      }),

    removeFixture: (id) =>
      set((state) => {
        state.fixtures = state.fixtures.filter((f) => f.id !== id);
      }),

    // ─── Actions: Stage ────────────────────────────────
    setStageScale: (scale) => set((state) => { state.stageScale = scale; }),
    setStagePosition: (pos) => set((state) => { state.stagePosition = pos; }),

    // ─── Getters ───────────────────────────────────────
    getLayoutJSON: () => {
      const s = get();
      return {
        plot: s.plot,
        scale: s.scale,
        walls: s.walls,
        rooms: s.rooms,
        doors: s.doors,
        windows: s.windows,
        fixtures: s.fixtures,
        stairs: s.stairs,
        total_area_sqft: s.layout?.total_area_sqft || 0,
        covered_area_sqft: s.layout?.covered_area_sqft || 0,
        suggestions: s.layout?.suggestions || [],
        cost_estimate_pkr: s.layout?.cost_estimate_pkr || null,
      };
    },
  }))
);

export default useCanvasStore;
