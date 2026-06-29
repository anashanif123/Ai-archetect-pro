import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, PenTool, FolderOpen, Sparkles, Save, Undo2, Redo2, Box, Calculator, Compass } from 'lucide-react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import useHistoryStore from '../../store/historyStore';
import { saveProject } from '../../hooks/useAPI';
import toast from 'react-hot-toast';

export default function Navbar() {
  const location = useLocation();
  const isEditor = location.pathname === '/editor';
  const store = useCanvasStore();
  const historyStore = useHistoryStore();
  const { togglePanel, setPanel } = useUIStore();
  const [saving, setSaving] = useState(false);

  const handleUndo = () => {
    const current = store.getLayoutJSON();
    historyStore.undo(current, (prev) => store.setLayout(prev));
  };
  const handleRedo = () => {
    const current = store.getLayoutJSON();
    historyStore.redo(current, (prev) => store.setLayout(prev));
  };

  const handleSave = async () => {
    const layout = store.getLayoutJSON();
    if (!layout.walls?.length && !layout.rooms?.length) {
      toast.error('Pehle design banayein!');
      return;
    }
    setSaving(true);
    try {
      const name = `Design ${new Date().toLocaleDateString('en-PK')}`;
      await saveProject(name, layout);
      toast.success('✅ Project save ho gaya!');
    } catch {
      toast.error('Save failed — backend check karein');
    } finally {
      setSaving(false);
    }
  };

  return (
    <nav className="h-13 bg-[#0d1829] border-b border-slate-800 flex items-center justify-between px-4 shrink-0 z-30 h-[52px]">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-2.5 group shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-blue-500/20">
          A
        </div>
        <div className="hidden sm:block">
          <div className="text-sm font-black text-white tracking-tight leading-none">
            AI Architect<span className="text-blue-400 ml-1">Pro</span>
          </div>
          <div className="text-[9px] text-slate-500 tracking-widest font-medium">HOUSE DESIGN PLATFORM</div>
        </div>
      </Link>

      {/* Editor Quick Actions */}
      {isEditor && (
        <div className="flex items-center gap-1 mx-4">
          <NavIconBtn icon={Undo2} label="Undo (Ctrl+Z)" onClick={handleUndo} disabled={!historyStore.canUndo()} />
          <NavIconBtn icon={Redo2} label="Redo (Ctrl+Y)" onClick={handleRedo} disabled={!historyStore.canRedo()} />
          <div className="w-px h-5 bg-slate-700 mx-1" />
          <NavIconBtn icon={Sparkles} label="AI Generate" onClick={() => togglePanel('showAIForm')} highlight />
          <NavIconBtn icon={Box} label="3D View" onClick={() => togglePanel('show3DView')} />
          <NavIconBtn icon={Compass} label="Site Analysis (Sun/Vaastu/Qibla)" onClick={() => togglePanel('showSiteAnalysis')} />
          <NavIconBtn icon={Calculator} label="Cost Estimate" onClick={() => togglePanel('showCostEstimate')} />
        </div>
      )}

      {/* Center Nav */}
      <div className="flex items-center gap-0.5">
        {[
          { path: '/', label: 'Home', icon: Home },
          { path: '/editor', label: 'Editor', icon: PenTool },
          { path: '/projects', label: 'Projects', icon: FolderOpen },
        ].map((link) => {
          const isActive = location.pathname === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              <link.icon size={15} />
              <span className="hidden md:inline">{link.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Right: Save + Version */}
      <div className="flex items-center gap-2 shrink-0">
        {isEditor && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 border border-blue-600/40 text-blue-400 hover:bg-blue-600/30 hover:text-blue-300 text-xs font-semibold transition-all disabled:opacity-50"
          >
            <Save size={14} />
            {saving ? 'Saving...' : 'Save'}
          </button>
        )}
        <span className="text-[10px] text-slate-600 font-mono hidden md:block">v2.0</span>
      </div>
    </nav>
  );
}

function NavIconBtn({ icon: Icon, label, onClick, disabled, highlight }) {
  return (
    <button
      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all group relative
        ${highlight
          ? 'text-blue-400 hover:bg-blue-600/20 hover:text-blue-300'
          : 'text-slate-400 hover:bg-white/8 hover:text-slate-200'}
        ${disabled ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'}
      `}
      onClick={disabled ? undefined : onClick}
      title={label}
    >
      <Icon size={15} />
      <span className="tooltip top-full mt-1 left-1/2 -translate-x-1/2 hidden group-hover:block">
        {label}
      </span>
    </button>
  );
}
