import React from 'react';
import { Layer, Line } from 'react-konva';

/**
 * GridLayer — Background grid lines for alignment reference
 */
export default function GridLayer({ width, height, gridSize = 10, visible = true }) {
  if (!visible) return null;

  const lines = [];
  const w = width || 800;
  const h = height || 600;

  // Vertical lines
  for (let x = 0; x <= w; x += gridSize) {
    const isMajor = x % (gridSize * 10) === 0;
    lines.push(
      <Line
        key={`gv-${x}`}
        points={[x, 0, x, h]}
        stroke={isMajor ? 'rgba(71,85,105,0.4)' : 'rgba(51,65,85,0.2)'}
        strokeWidth={isMajor ? 0.8 : 0.3}
        listening={false}
      />
    );
  }

  // Horizontal lines
  for (let y = 0; y <= h; y += gridSize) {
    const isMajor = y % (gridSize * 10) === 0;
    lines.push(
      <Line
        key={`gh-${y}`}
        points={[0, y, w, y]}
        stroke={isMajor ? 'rgba(71,85,105,0.4)' : 'rgba(51,65,85,0.2)'}
        strokeWidth={isMajor ? 0.8 : 0.3}
        listening={false}
      />
    );
  }

  return <Layer name="grid" listening={false}>{lines}</Layer>;
}
