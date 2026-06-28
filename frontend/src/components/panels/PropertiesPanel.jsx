import React from 'react';
import useUIStore from '../../store/uiStore';
import useCanvasStore from '../../store/canvasStore';
import useHistoryStore from '../../store/historyStore';
import { Trash2 } from 'lucide-react';

/**
 * PropertiesPanel — Selected element property editor
 */
export default function PropertiesPanel() {
  const { selectedId, selectedType, showPropertiesPanel, clearSelection } = useUIStore();
  const store = useCanvasStore();
  const historyStore = useHistoryStore();

  if (!showPropertiesPanel || !selectedId || !selectedType) return null;

  // Find the selected element
  let element = null;
  if (selectedType === 'wall') element = store.walls.find((w) => w.id === selectedId);
  else if (selectedType === 'room') element = store.rooms.find((r) => r.id === selectedId);
  else if (selectedType === 'door') element = store.doors.find((d) => d.id === selectedId);
  else if (selectedType === 'window') element = store.windows.find((w) => w.id === selectedId);
  else if (selectedType === 'fixture') element = store.fixtures.find((f) => f.id === selectedId);

  if (!element) return null;

  const handleUpdate = (key, value) => {
    historyStore.pushState(store.getLayoutJSON());
    const numVal = isNaN(Number(value)) ? value : Number(value);

    if (selectedType === 'wall') store.updateWall(selectedId, { [key]: numVal });
    else if (selectedType === 'room') store.updateRoom(selectedId, { [key]: numVal });
    else if (selectedType === 'door') store.updateDoor(selectedId, { [key]: numVal });
    else if (selectedType === 'window') store.updateWindow(selectedId, { [key]: numVal });
    else if (selectedType === 'fixture') store.updateFixture(selectedId, { [key]: numVal });
  };

  const handleDelete = () => {
    historyStore.pushState(store.getLayoutJSON());
    if (selectedType === 'wall') store.removeWall(selectedId);
    else if (selectedType === 'door') store.removeDoor(selectedId);
    else if (selectedType === 'window') store.removeWindow(selectedId);
    else if (selectedType === 'fixture') store.removeFixture(selectedId);
    clearSelection();
  };

  return (
    <div className="panel-section">
      <div className="flex items-center justify-between mb-3">
        <h3 className="panel-title mb-0">Properties</h3>
        <button onClick={handleDelete} className="text-red-400 hover:text-red-300 p-1" title="Delete">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between text-dark-muted">
          <span>Type</span>
          <span className="text-dark-text capitalize">{selectedType}</span>
        </div>
        <div className="flex justify-between text-dark-muted">
          <span>ID</span>
          <span className="text-dark-text font-mono text-[10px]">{selectedId}</span>
        </div>

        {/* Wall Properties */}
        {selectedType === 'wall' && (
          <>
            <PropertyField label="X1" value={element.x1} onChange={(v) => handleUpdate('x1', v)} />
            <PropertyField label="Y1" value={element.y1} onChange={(v) => handleUpdate('y1', v)} />
            <PropertyField label="X2" value={element.x2} onChange={(v) => handleUpdate('x2', v)} />
            <PropertyField label="Y2" value={element.y2} onChange={(v) => handleUpdate('y2', v)} />
            <div>
              <label className="text-dark-muted text-[10px] block mb-1">Thickness</label>
              <select
                value={element.thickness_inches}
                onChange={(e) => {
                  const inches = Number(e.target.value);
                  handleUpdate('thickness_inches', inches);
                  handleUpdate('thickness_px', inches === 9 ? 7 : 4);
                  handleUpdate('type', inches >= 9 ? 'exterior' : 'interior');
                }}
                className="input-field text-xs py-1"
              >
                <option value={4.5}>4.5" (Interior)</option>
                <option value={9}>9" (Exterior)</option>
                <option value={13.5}>13.5" (Double)</option>
              </select>
            </div>
          </>
        )}

        {/* Room Properties */}
        {selectedType === 'room' && (
          <>
            <PropertyField label="Name" value={element.name} onChange={(v) => handleUpdate('name', v)} isText />
            <PropertyField label="X" value={element.x} onChange={(v) => handleUpdate('x', v)} />
            <PropertyField label="Y" value={element.y} onChange={(v) => handleUpdate('y', v)} />
            <PropertyField label="Width (px)" value={element.width} onChange={(v) => handleUpdate('width', v)} />
            <PropertyField label="Height (px)" value={element.height} onChange={(v) => handleUpdate('height', v)} />
            <div className="flex justify-between text-dark-muted mt-1">
              <span>Area</span>
              <span className="text-dark-text">{element.area_sqft || 0} sq ft</span>
            </div>
            <div>
              <label className="text-dark-muted text-[10px] block mb-1">Color</label>
              <input
                type="color"
                value={element.fill_color || '#D5E8D4'}
                onChange={(e) => handleUpdate('fill_color', e.target.value)}
                className="w-full h-7 rounded cursor-pointer bg-transparent border border-dark-border"
              />
            </div>
          </>
        )}

        {/* Door Properties */}
        {selectedType === 'door' && (
          <>
            <PropertyField label="X" value={element.x} onChange={(v) => handleUpdate('x', v)} />
            <PropertyField label="Y" value={element.y} onChange={(v) => handleUpdate('y', v)} />
            <PropertyField label="Width (inches)" value={element.width_inches} onChange={(v) => handleUpdate('width_inches', v)} />
            <div>
              <label className="text-dark-muted text-[10px] block mb-1">Type</label>
              <select value={element.type} onChange={(e) => handleUpdate('type', e.target.value)} className="input-field text-xs py-1">
                <option value="single_swing">Single Swing</option>
                <option value="double_swing">Double Swing</option>
                <option value="sliding">Sliding</option>
                <option value="bi_fold">Bi-Fold</option>
                <option value="pocket">Pocket</option>
              </select>
            </div>
            <div>
              <label className="text-dark-muted text-[10px] block mb-1">Swing</label>
              <select value={element.swing_direction} onChange={(e) => handleUpdate('swing_direction', e.target.value)} className="input-field text-xs py-1">
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <PropertyField label="Rotation°" value={element.rotation_degrees} onChange={(v) => handleUpdate('rotation_degrees', v)} />
          </>
        )}

        {/* Fixture Properties */}
        {selectedType === 'fixture' && (
          <>
            <PropertyField label="X" value={element.x} onChange={(v) => handleUpdate('x', v)} />
            <PropertyField label="Y" value={element.y} onChange={(v) => handleUpdate('y', v)} />
            <PropertyField label="Rotation°" value={element.rotation_degrees} onChange={(v) => handleUpdate('rotation_degrees', v)} />
            <div className="flex justify-between text-dark-muted">
              <span>Fixture Type</span>
              <span className="text-dark-text capitalize">{element.type?.replace('_', ' ')}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PropertyField({ label, value, onChange, isText }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label className="text-dark-muted text-[10px] shrink-0">{label}</label>
      <input
        type={isText ? 'text' : 'number'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field text-xs py-1 w-24 text-right"
      />
    </div>
  );
}
