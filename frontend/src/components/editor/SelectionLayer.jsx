import React from 'react';
import { Layer, Rect, Circle, Transformer } from 'react-konva';

/**
 * SelectionLayer — Shows selection indicators and resize handles
 */
export default function SelectionLayer({ selectedId, selectedType, rooms, walls }) {
  if (!selectedId || !selectedType) return null;

  // Find the selected element bounds
  let bounds = null;

  if (selectedType === 'room') {
    const room = rooms?.find((r) => r.id === selectedId);
    if (room) {
      bounds = { x: room.x, y: room.y, width: room.width, height: room.height };
    }
  } else if (selectedType === 'wall') {
    const wall = walls?.find((w) => w.id === selectedId);
    if (wall) {
      const minX = Math.min(wall.x1, wall.x2);
      const minY = Math.min(wall.y1, wall.y2);
      const maxX = Math.max(wall.x1, wall.x2);
      const maxY = Math.max(wall.y1, wall.y2);
      bounds = {
        x: minX - 5,
        y: minY - 5,
        width: maxX - minX + 10,
        height: maxY - minY + 10,
      };
    }
  }

  if (!bounds) return null;

  const handleSize = 6;
  const handleColor = '#3b82f6';

  return (
    <Layer name="selection" listening={false}>
      {/* Selection border */}
      <Rect
        x={bounds.x - 2}
        y={bounds.y - 2}
        width={bounds.width + 4}
        height={bounds.height + 4}
        stroke="#3b82f6"
        strokeWidth={1.5}
        dash={[6, 4]}
        fill="rgba(59,130,246,0.05)"
      />

      {/* Corner handles */}
      {[
        [bounds.x, bounds.y],
        [bounds.x + bounds.width, bounds.y],
        [bounds.x, bounds.y + bounds.height],
        [bounds.x + bounds.width, bounds.y + bounds.height],
      ].map(([hx, hy], i) => (
        <Rect
          key={`handle-${i}`}
          x={hx - handleSize / 2}
          y={hy - handleSize / 2}
          width={handleSize}
          height={handleSize}
          fill="white"
          stroke={handleColor}
          strokeWidth={1.5}
        />
      ))}

      {/* Mid-side handles */}
      {[
        [bounds.x + bounds.width / 2, bounds.y],
        [bounds.x + bounds.width / 2, bounds.y + bounds.height],
        [bounds.x, bounds.y + bounds.height / 2],
        [bounds.x + bounds.width, bounds.y + bounds.height / 2],
      ].map(([hx, hy], i) => (
        <Circle
          key={`mid-handle-${i}`}
          x={hx}
          y={hy}
          radius={handleSize / 2}
          fill="white"
          stroke={handleColor}
          strokeWidth={1.5}
        />
      ))}
    </Layer>
  );
}
