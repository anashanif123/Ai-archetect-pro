import React from 'react';
import LayersPanel from '../panels/LayersPanel';
import PropertiesPanel from '../panels/PropertiesPanel';
import SymbolLibrary from '../panels/SymbolLibrary';
import ExportPanel from '../panels/ExportPanel';

/**
 * Sidebar — Right side panel container
 */
export default function Sidebar({ stageRef }) {
  return (
    <div className="w-64 bg-dark-surface border-l border-dark-border overflow-y-auto shrink-0">
      <div className="p-3 border-b border-dark-border">
        <h2 className="text-xs font-bold text-dark-text tracking-wider uppercase">Properties</h2>
      </div>

      <PropertiesPanel />
      <LayersPanel />
      <SymbolLibrary />
      <ExportPanel stageRef={stageRef} />
    </div>
  );
}
