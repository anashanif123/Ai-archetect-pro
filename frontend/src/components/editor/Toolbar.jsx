import React from 'react';
import useUIStore from '../../store/uiStore';
import {
  MousePointer2, Pencil, DoorOpen, SquareIcon,
  Move, Ruler, Grid3X3, Undo2, Redo2,
  Eye, Box, Download, MessageSquare, Sparkles, Calculator, Building
} from 'lucide-react';
import useHistoryStore from '../../store/historyStore';
import useCanvasStore from '../../store/canvasStore';

const tools = [
  { id: 'select', icon: MousePointer2, label: 'Select (V)', shortcut: 'V' },
  { id: 'pan', icon: Move, label: 'Pan (H)', shortcut: 'H' },
  { id: 'wall', icon: Pencil, label: 'Draw Wall (W)', shortcut: 'W' },
  { id: 'door', icon: DoorOpen, label: 'Place Door (D)', shortcut: 'D' },
  { id: 'window', icon: SquareIcon, label: 'Place Window (N)', shortcut: 'N' },
  { id: 'dimension', icon: Ruler, label: 'Add Dimension (M)', shortcut: 'M' },
];

/**
 * Toolbar — Left-side tool selection panel
 */
export default function Toolbar() {
  const { activeTool, setActiveTool, showGrid, toggleGrid, zoomLevel,
    togglePanel, showAIAssistant, showAIForm, showCostEstimate, show3DView, showArchitectReport } = useUIStore();
  const historyStore = useHistoryStore();

  const handleUndo = () => {
    const currentState = useCanvasStore.getState().getLayoutJSON();
    historyStore.undo(currentState, (prev) => {
      useCanvasStore.getState().setLayout(prev);
    });
  };

  const handleRedo = () => {
    const currentState = useCanvasStore.getState().getLayoutJSON();
    historyStore.redo(currentState, (prev) => {
      useCanvasStore.getState().setLayout(prev);
    });
  };

  return (
    <div className="w-14 bg-dark-surface border-r border-dark-border flex flex-col items-center py-2 gap-1 shrink-0">
      {/* Drawing Tools */}
      {tools.map((tool) => (
        <ToolButton
          key={tool.id}
          icon={tool.icon}
          label={tool.label}
          active={activeTool === tool.id}
          onClick={() => setActiveTool(tool.id)}
        />
      ))}

      <Divider />

      {/* Undo/Redo */}
      <ToolButton icon={Undo2} label="Undo (Ctrl+Z)" onClick={handleUndo}
        disabled={!historyStore.canUndo()} />
      <ToolButton icon={Redo2} label="Redo (Ctrl+Y)" onClick={handleRedo}
        disabled={!historyStore.canRedo()} />

      <Divider />

      {/* View Controls */}
      <ToolButton
        icon={Grid3X3}
        label="Toggle Grid (G)"
        active={showGrid}
        onClick={toggleGrid}
      />
      <ToolButton
        icon={Box}
        label="3D View"
        active={show3DView}
        onClick={() => togglePanel('show3DView')}
      />
      <ToolButton
        icon={Eye}
        label="Layers"
        active={useUIStore.getState().showLayersPanel}
        onClick={() => togglePanel('showLayersPanel')}
      />

      <Divider />

      {/* AI Tools */}
      <ToolButton
        icon={Sparkles}
        label="AI Generate"
        active={showAIForm}
        onClick={() => togglePanel('showAIForm')}
        highlight
      />
      <ToolButton
        icon={MessageSquare}
        label="AI Assistant"
        active={showAIAssistant}
        onClick={() => togglePanel('showAIAssistant')}
      />
      <ToolButton
        icon={Calculator}
        label="Cost Estimate"
        active={showCostEstimate}
        onClick={() => togglePanel('showCostEstimate')}
      />
      <ToolButton
        icon={Building}
        label="Architect Report"
        active={showArchitectReport}
        onClick={() => togglePanel('showArchitectReport')}
        highlight
      />
      <ToolButton
        icon={Download}
        label="Export"
        onClick={() => togglePanel('showExportPanel')}
      />

      {/* Zoom indicator */}
      <div className="mt-auto mb-2">
        <div className="text-[10px] text-dark-muted text-center font-mono">
          {zoomLevel}%
        </div>
      </div>
    </div>
  );
}

function ToolButton({ icon: Icon, label, active, onClick, disabled, highlight }) {
  return (
    <button
      className={`
        w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-150
        group relative
        ${active
          ? 'bg-primary-600 text-white shadow-md'
          : highlight
            ? 'text-primary-400 hover:bg-primary-600/20 hover:text-primary-300'
            : 'text-dark-muted hover:bg-dark-border hover:text-dark-text'
        }
        ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
      `}
      onClick={disabled ? undefined : onClick}
      title={label}
    >
      <Icon size={18} />
      {/* Tooltip */}
      <span className="tooltip left-12 top-1/2 -translate-y-1/2 hidden group-hover:block whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}

function Divider() {
  return <div className="w-8 h-px bg-dark-border my-1" />;
}
