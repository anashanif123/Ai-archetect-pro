import React from 'react';
import useCanvasStore from '../../store/canvasStore';
import useHistoryStore from '../../store/historyStore';
import { GripVertical } from 'lucide-react';

const SYMBOLS = [
  {
    category: 'Doors',
    items: [
      { type: 'door', subtype: 'single_swing', label: 'Single Swing', icon: '🚪' },
      { type: 'door', subtype: 'double_swing', label: 'Double Swing', icon: '🚪' },
      { type: 'door', subtype: 'sliding', label: 'Sliding', icon: '↔️' },
      { type: 'door', subtype: 'bi_fold', label: 'Bi-Fold', icon: '📁' },
    ],
  },
  {
    category: 'Windows',
    items: [
      { type: 'window', subtype: 'sliding', label: 'Sliding Window', icon: '🪟' },
      { type: 'window', subtype: 'casement', label: 'Casement', icon: '🪟' },
      { type: 'window', subtype: 'fixed', label: 'Fixed', icon: '▪️' },
      { type: 'window', subtype: 'bay', label: 'Bay Window', icon: '🪟' },
    ],
  },
  {
    category: 'Bathroom',
    items: [
      { type: 'fixture', subtype: 'toilet', label: 'Toilet', icon: '🚽' },
      { type: 'fixture', subtype: 'basin', label: 'Basin', icon: '🚰' },
      { type: 'fixture', subtype: 'bathtub', label: 'Bathtub', icon: '🛁' },
      { type: 'fixture', subtype: 'shower', label: 'Shower', icon: '🚿' },
    ],
  },
  {
    category: 'Kitchen',
    items: [
      { type: 'fixture', subtype: 'kitchen_sink', label: 'Sink', icon: '🚰' },
      { type: 'fixture', subtype: 'stove', label: 'Stove', icon: '🔥' },
      { type: 'fixture', subtype: 'refrigerator', label: 'Fridge', icon: '🧊' },
    ],
  },
];

/**
 * SymbolLibrary — Draggable symbol picker
 */
export default function SymbolLibrary() {
  const store = useCanvasStore();
  const history = useHistoryStore();

  const handleAddSymbol = (symbol) => {
    history.pushState(store.getLayoutJSON());
    const id = `${symbol.type[0]}-${Date.now()}`;
    const plot = store.plot;
    const cx = plot ? plot.width_px / 2 : 200;
    const cy = plot ? plot.length_px / 2 : 200;

    if (symbol.type === 'door') {
      store.addDoor({
        id,
        room_id: '',
        x: cx,
        y: cy,
        width_px: 36,
        width_inches: 36,
        type: symbol.subtype,
        swing_direction: 'left',
        rotation_degrees: 0,
      });
    } else if (symbol.type === 'window') {
      store.addWindow({
        id,
        room_id: '',
        x: cx,
        y: cy,
        width_px: 48,
        width_inches: 48,
        type: symbol.subtype,
        sill_height_inches: 36,
      });
    } else if (symbol.type === 'fixture') {
      store.addFixture({
        id,
        room_id: '',
        type: symbol.subtype,
        x: cx,
        y: cy,
        rotation_degrees: 0,
      });
    }
  };

  return (
    <div className="panel-section">
      <h3 className="panel-title">Symbol Library</h3>
      <div className="space-y-3">
        {SYMBOLS.map((cat) => (
          <div key={cat.category}>
            <h4 className="text-[10px] font-semibold text-dark-muted uppercase tracking-wider mb-1.5">
              {cat.category}
            </h4>
            <div className="grid grid-cols-2 gap-1">
              {cat.items.map((item) => (
                <button
                  key={item.subtype}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-dark-text hover:bg-dark-border/50 transition-colors border border-dark-border/30 hover:border-dark-border"
                  onClick={() => handleAddSymbol(item)}
                  title={`Add ${item.label} to canvas center`}
                >
                  <span className="text-sm">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
