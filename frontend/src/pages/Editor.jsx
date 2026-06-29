import React, { useRef, useEffect } from 'react';
import Navbar from '../components/shared/Navbar';
import Toolbar from '../components/editor/Toolbar';
import Canvas from '../components/editor/Canvas';
import Sidebar from '../components/shared/Sidebar';
import AIInputForm from '../components/ai/AIInputForm';
import AIAssistant from '../components/ai/AIAssistant';
import DesignVariations from '../components/ai/DesignVariations';
import CostEstimate from '../components/ai/CostEstimate';
import ThreeView from '../components/view3d/ThreeView';
import ArchitectReport from '../components/ai/ArchitectReport';
import SiteAnalysis from '../components/ai/SiteAnalysis';
import useUIStore from '../store/uiStore';
import useCanvasStore from '../store/canvasStore';
import useHistoryStore from '../store/historyStore';
import { Download, Layers } from 'lucide-react';

export default function Editor() {
  const stageRef = useRef(null);
  const { setPanel, setActiveTool, toggleGrid } = useUIStore();
  const store = useCanvasStore();
  const historyStore = useHistoryStore();
  const { layout, allFloors, currentFloorIndex, setCurrentFloor } = useCanvasStore();

  const handleExport2D = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const dataURL = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
    const a = document.createElement('a');
    a.href = dataURL;
    a.download = `floor-plan-${allFloors[currentFloorIndex]?.label || 'ground'}.png`;
    a.click();
  };

  // Open AI form on event from home page
  useEffect(() => {
    const handleOpenAI = () => setPanel('showAIForm', true);
    window.addEventListener('openAIForm', handleOpenAI);
    return () => window.removeEventListener('openAIForm', handleOpenAI);
  }, [setPanel]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e) => {
      // Don't fire when typing in inputs
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      const ctrl = e.ctrlKey || e.metaKey;

      if (ctrl && e.key === 'z') { e.preventDefault(); historyStore.undo(store.getLayoutJSON(), (p) => store.setLayout(p)); }
      if (ctrl && (e.key === 'y' || e.key === 'Z')) { e.preventDefault(); historyStore.redo(store.getLayoutJSON(), (p) => store.setLayout(p)); }
      if (!ctrl) {
        if (e.key === 'v' || e.key === 'V') setActiveTool('select');
        if (e.key === 'h' || e.key === 'H') setActiveTool('pan');
        if (e.key === 'w' || e.key === 'W') setActiveTool('wall');
        if (e.key === 'd' || e.key === 'D') setActiveTool('door');
        if (e.key === 'n' || e.key === 'N') setActiveTool('window');
        if (e.key === 'g' || e.key === 'G') toggleGrid();
        if (e.key === 'Escape') {
          setActiveTool('select');
          useUIStore.getState().clearSelection();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [setActiveTool, toggleGrid, historyStore, store]);

  return (
    <div className="h-screen flex flex-col bg-[#080f1e]">
      <Navbar />

      <div className="flex flex-1 overflow-hidden">
        <Toolbar />
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Floor selector + Export bar */}
          <div className="flex items-center justify-between px-4 py-1.5 bg-[#0a1020] border-b border-white/5 shrink-0">
            {/* Floor tabs */}
            <div className="flex items-center gap-1">
              <Layers size={13} className="text-slate-500 mr-1" />
              {allFloors.length > 0 ? allFloors.map((fl, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentFloor(i)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                    currentFloorIndex === i
                      ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {fl.label}
                </button>
              )) : (
                <span className="text-[11px] text-slate-600">Ground Floor</span>
              )}
            </div>
            {/* Export */}
            <button
              onClick={handleExport2D}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/8 transition-all border border-white/8 hover:border-white/15"
            >
              <Download size={12} />
              Export 2D PNG
            </button>
          </div>
          <Canvas stageRef={stageRef} />
        </div>
        <Sidebar stageRef={stageRef} />
      </div>

      {/* Floating AI Panels */}
      <AIInputForm />
      <AIAssistant />
      <DesignVariations />
      <CostEstimate />
      <ThreeView />
      <ArchitectReport />
      <SiteAnalysis />

      {/* Design suggestions bar */}
      {layout?.suggestions?.length > 0 && (
        <SuggestionsBar suggestions={layout.suggestions} />
      )}
    </div>
  );
}

function SuggestionsBar({ suggestions }) {
  const [visible, setVisible] = React.useState(true);
  if (!visible || !suggestions?.length) return null;

  return (
    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-20 glass-panel rounded-2xl px-5 py-3 max-w-2xl w-full mx-4 animate-slide-up">
      <div className="flex items-start gap-3">
        <div className="text-lg mt-0.5">💡</div>
        <div className="flex-1">
          <div className="text-xs font-bold text-blue-400 mb-1.5">AI Design Suggestions</div>
          <ul className="space-y-0.5">
            {suggestions.slice(0, 3).map((s, i) => (
              <li key={i} className="text-xs text-slate-400">• {s}</li>
            ))}
          </ul>
        </div>
        <button onClick={() => setVisible(false)} className="text-slate-500 hover:text-white text-xs mt-0.5">✕</button>
      </div>
    </div>
  );
}
