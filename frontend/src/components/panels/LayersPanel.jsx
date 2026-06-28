import React from 'react';
import useUIStore from '../../store/uiStore';
import { Eye, EyeOff } from 'lucide-react';

const LAYER_CONFIG = [
  { key: 'grid', label: 'Grid', color: '#475569' },
  { key: 'walls', label: 'Walls', color: '#1e293b' },
  { key: 'rooms', label: 'Room Fills', color: '#86efac' },
  { key: 'fixtures', label: 'Fixtures', color: '#8B4513' },
  { key: 'furniture', label: 'Furniture', color: '#a78bfa' },
  { key: 'electrical', label: 'Electrical', color: '#fbbf24' },
  { key: 'dimensions', label: 'Dimensions', color: '#ef4444' },
];

/**
 * LayersPanel — Show/hide layer toggles
 */
export default function LayersPanel() {
  const { layers, toggleLayer, showLayersPanel } = useUIStore();

  if (!showLayersPanel) return null;

  return (
    <div className="panel-section">
      <h3 className="panel-title">Layers</h3>
      <div className="space-y-1">
        {LAYER_CONFIG.map((layer) => (
          <button
            key={layer.key}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-dark-border/50 transition-colors text-sm"
            onClick={() => toggleLayer(layer.key)}
          >
            {layers[layer.key] ? (
              <Eye size={14} className="text-primary-400" />
            ) : (
              <EyeOff size={14} className="text-dark-muted" />
            )}
            <div
              className="w-3 h-3 rounded-sm border border-dark-border"
              style={{ backgroundColor: layers[layer.key] ? layer.color : 'transparent' }}
            />
            <span className={layers[layer.key] ? 'text-dark-text' : 'text-dark-muted line-through'}>
              {layer.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
