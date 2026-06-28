import React from 'react';
import useUIStore from '../../store/uiStore';
import useCanvasStore from '../../store/canvasStore';
import useHistoryStore from '../../store/historyStore';
import { X, Check, Sun, Shield } from 'lucide-react';

/**
 * DesignVariations — Display AI design alternatives
 */
export default function DesignVariations() {
  const { variations, showVariations, setShowVariations } = useUIStore();
  const store = useCanvasStore();
  const history = useHistoryStore();

  if (!showVariations || !variations?.length) return null;

  const handleSelectVariation = (variation) => {
    history.pushState(store.getLayoutJSON());
    store.setLayout(variation);
    setShowVariations(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel rounded-2xl w-full max-w-4xl p-6 mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-dark-text">🏠 Design Variations</h2>
          <button onClick={() => setShowVariations(false)} className="text-dark-muted hover:text-dark-text">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-dark-muted mb-6">
          AI has generated alternative designs for your plot. Click to apply any variation.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {variations.map((variation, index) => (
            <div
              key={index}
              className="border border-dark-border rounded-xl p-4 hover:border-primary-500 transition-all cursor-pointer group"
              onClick={() => handleSelectVariation(variation)}
            >
              <div className="flex items-center gap-2 mb-2">
                {index === 0 ? (
                  <Sun size={18} className="text-yellow-400" />
                ) : (
                  <Shield size={18} className="text-green-400" />
                )}
                <h3 className="text-sm font-semibold text-dark-text">
                  {variation.variation_name || `Variation ${index + 1}`}
                </h3>
              </div>

              <p className="text-xs text-dark-muted mb-3">
                {variation.variation_description || 'Alternative layout design'}
              </p>

              {/* Room summary */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {variation.rooms?.slice(0, 6).map((room, i) => (
                  <span
                    key={i}
                    className="text-[10px] px-2 py-0.5 rounded-full border border-dark-border text-dark-muted"
                    style={{ backgroundColor: room.fill_color + '30' }}
                  >
                    {room.name}
                  </span>
                ))}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-[10px] text-dark-muted">
                <div>
                  <div className="font-semibold text-dark-text">{variation.rooms?.length || 0}</div>
                  Rooms
                </div>
                <div>
                  <div className="font-semibold text-dark-text">{variation.doors?.length || 0}</div>
                  Doors
                </div>
                <div>
                  <div className="font-semibold text-dark-text">{variation.windows?.length || 0}</div>
                  Windows
                </div>
              </div>

              <button className="mt-3 w-full btn-primary justify-center py-1.5 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                <Check size={14} />
                Apply This Design
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
