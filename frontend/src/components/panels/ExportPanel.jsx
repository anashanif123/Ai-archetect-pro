import React, { useRef } from 'react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import { exportToPNG, exportToPDF, exportToJSON } from '../../utils/exportUtils';
import { exportDXF } from '../../hooks/useAPI';
import { FileImage, FileText, FileCode, FileDown, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * ExportPanel — Export format selector and download
 */
export default function ExportPanel({ stageRef }) {
  const { showExportPanel } = useUIStore();
  const store = useCanvasStore();

  if (!showExportPanel) return null;

  const layout = store.getLayoutJSON();
  const hasLayout = store.walls.length > 0 || store.rooms.length > 0;

  const handleExportPNG = () => {
    if (!hasLayout) return toast.error('No design to export');
    exportToPNG(stageRef, 'AI-Architect-Pro-Design.png');
    toast.success('PNG exported successfully!');
  };

  const handleExportPDF = () => {
    if (!hasLayout) return toast.error('No design to export');
    exportToPDF(stageRef, layout, {
      projectName: 'AI Architect Pro Design',
    });
    toast.success('PDF exported successfully!');
  };

  const handleExportDXF = async () => {
    if (!hasLayout) return toast.error('No design to export');
    try {
      toast.loading('Generating AutoCAD DXF file...', { id: 'dxf' });
      await exportDXF(layout, 'AI-Architect-Pro-Design');
      toast.success('DXF exported successfully!', { id: 'dxf' });
    } catch (error) {
      toast.error('DXF export failed. Is the backend running?', { id: 'dxf' });
    }
  };

  const handleExportJSON = () => {
    if (!hasLayout) return toast.error('No design to export');
    exportToJSON(layout, 'AI-Architect-Pro-Design.json');
    toast.success('JSON exported successfully!');
  };

  const handleShare = () => {
    const json = JSON.stringify(layout);
    const encoded = btoa(json);
    const url = `${window.location.origin}/editor?design=${encoded.substring(0, 100)}`;
    navigator.clipboard?.writeText(url).then(() => {
      toast.success('Share link copied to clipboard!');
    }).catch(() => {
      toast.error('Copy failed — share manually');
    });
  };

  return (
    <div className="panel-section">
      <h3 className="panel-title">Export Design</h3>
      <div className="space-y-2">
        <ExportButton
          icon={FileImage}
          label="Export PNG"
          desc="High-resolution image (300 DPI)"
          onClick={handleExportPNG}
          color="text-green-400"
        />
        <ExportButton
          icon={FileText}
          label="Export PDF"
          desc="Construction-ready with title block"
          onClick={handleExportPDF}
          color="text-red-400"
        />
        <ExportButton
          icon={FileCode}
          label="Export DXF"
          desc="AutoCAD compatible vector file"
          onClick={handleExportDXF}
          color="text-blue-400"
        />
        <ExportButton
          icon={FileDown}
          label="Export JSON"
          desc="Raw layout data for backup"
          onClick={handleExportJSON}
          color="text-yellow-400"
        />
        <ExportButton
          icon={Share2}
          label="Share Link"
          desc="Copy shareable link to clipboard"
          onClick={handleShare}
          color="text-purple-400"
        />
      </div>
    </div>
  );
}

function ExportButton({ icon: Icon, label, desc, onClick, color }) {
  return (
    <button
      className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-dark-border/50 transition-colors text-left border border-dark-border/30 hover:border-dark-border"
      onClick={onClick}
    >
      <Icon size={18} className={`${color} mt-0.5 shrink-0`} />
      <div>
        <div className="text-xs font-medium text-dark-text">{label}</div>
        <div className="text-[10px] text-dark-muted">{desc}</div>
      </div>
    </button>
  );
}
