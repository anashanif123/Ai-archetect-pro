import { create } from 'zustand';

const useUIStore = create((set) => ({
  // ─── Active Tool ─────────────────────────────────────
  activeTool: 'select',
  setActiveTool: (tool) => set({ activeTool: tool }),

  // ─── Tool Sub-type (for door/window/fixture placement) ──
  activeSubType: 'single_swing', // door sub-type, window type, fixture type
  setActiveSubType: (sub) => set({ activeSubType: sub }),

  // ─── Selected Element ────────────────────────────────
  selectedId: null,
  selectedType: null,
  setSelected: (id, type) => set({ selectedId: id, selectedType: type }),
  clearSelection: () => set({ selectedId: null, selectedType: null }),

  // ─── Panel Visibility ────────────────────────────────
  showSymbolLibrary: true,
  showLayersPanel: true,
  showPropertiesPanel: true,
  showExportPanel: false,
  showAIAssistant: false,
  showAIForm: false,
  showCostEstimate: false,
  show3DView: false,
  showArchitectReport: false,
  showSiteAnalysis: false,

  togglePanel: (panel) => set((s) => ({ [panel]: !s[panel] })),
  setPanel: (panel, value) => set({ [panel]: value }),

  // ─── Layer Visibility ────────────────────────────────
  layers: {
    grid: true,
    walls: true,
    rooms: true,
    fixtures: true,
    furniture: true,
    electrical: false,
    dimensions: true,
  },
  toggleLayer: (layer) =>
    set((s) => ({
      layers: { ...s.layers, [layer]: !s.layers[layer] },
    })),

  // ─── Grid Settings ───────────────────────────────────
  showGrid: true,
  gridSize: 10,
  snapToGrid: true,
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleSnap: () => set((s) => ({ snapToGrid: !s.snapToGrid })),

  // ─── Zoom ────────────────────────────────────────────
  zoomLevel: 100,
  setZoomLevel: (level) => set({ zoomLevel: level }),

  // ─── Loading states ──────────────────────────────────
  isGenerating: false,
  setIsGenerating: (val) => set({ isGenerating: val }),

  // ─── Design Variations ───────────────────────────────
  variations: [],
  setVariations: (v) => set({ variations: v }),
  showVariations: false,
  setShowVariations: (v) => set({ showVariations: v }),
}));

export default useUIStore;
