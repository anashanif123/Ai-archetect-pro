import React from 'react';
import { Layer, Line, Group } from 'react-konva';
import useHistoryStore from '../../store/historyStore';
import useCanvasStore from '../../store/canvasStore';
import { snapToGrid } from '../../utils/snapToGrid';

/**
 * WallLayer — Renders all structural walls with correct thickness
 */
export default function WallLayer({ walls, selectedId, onSelect, snapEnabled = true, visible = true }) {
  if (!visible || !walls?.length) return null;

  const handleDragEnd = (wallId, e) => {
    const store = useCanvasStore.getState();
    const history = useHistoryStore.getState();

    // Save state for undo
    history.pushState(store.getLayoutJSON());

    const node = e.target;
    const dx = snapEnabled ? snapToGrid(node.x()) : node.x();
    const dy = snapEnabled ? snapToGrid(node.y()) : node.y();

    const wall = walls.find((w) => w.id === wallId);
    if (wall) {
      store.updateWall(wallId, {
        x1: wall.x1 + dx,
        y1: wall.y1 + dy,
        x2: wall.x2 + dx,
        y2: wall.y2 + dy,
      });
    }

    // Reset node position (we updated the data)
    node.position({ x: 0, y: 0 });
  };

  return (
    <Layer name="walls">
      {walls.map((wall) => {
        const isExterior = wall.type === 'exterior';
        const isSelected = selectedId === wall.id;

        return (
          <Group
            key={wall.id}
            draggable
            onDragEnd={(e) => handleDragEnd(wall.id, e)}
            onClick={() => onSelect?.(wall.id, 'wall')}
            onTap={() => onSelect?.(wall.id, 'wall')}
          >
            <Line
              points={[wall.x1, wall.y1, wall.x2, wall.y2]}
              stroke={isSelected ? '#3b82f6' : isExterior ? '#1e293b' : '#475569'}
              strokeWidth={wall.thickness_px || (isExterior ? 7 : 4)}
              lineCap="square"
              lineJoin="miter"
              hitStrokeWidth={12}
            />
            {/* Selection highlight */}
            {isSelected && (
              <Line
                points={[wall.x1, wall.y1, wall.x2, wall.y2]}
                stroke="#3b82f6"
                strokeWidth={(wall.thickness_px || 7) + 4}
                opacity={0.2}
                lineCap="square"
                lineJoin="miter"
                listening={false}
              />
            )}
          </Group>
        );
      })}
    </Layer>
  );
}
