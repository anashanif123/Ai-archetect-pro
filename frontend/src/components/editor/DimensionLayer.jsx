import React from 'react';
import { Layer, Group, Line, Text, Arrow } from 'react-konva';
import { wallDimension } from '../../utils/dimensionCalc';

/**
 * DimensionLayer — Renders measurement annotations on walls
 */
export default function DimensionLayer({ walls, scale = 10, visible = true }) {
  if (!visible || !walls?.length) return null;

  return (
    <Layer name="dimensions" listening={false}>
      {walls.map((wall) => {
        const dim = wallDimension(wall, scale, 20);
        if (dim.distancePx < 5) return null; // skip tiny walls

        return (
          <Group key={`dim-${wall.id}`}>
            {/* Extension lines */}
            <Line
              points={[dim.ext1X1, dim.ext1Y1, dim.ext1X2, dim.ext1Y2]}
              stroke="#94a3b8"
              strokeWidth={0.5}
            />
            <Line
              points={[dim.ext2X1, dim.ext2Y1, dim.ext2X2, dim.ext2Y2]}
              stroke="#94a3b8"
              strokeWidth={0.5}
            />

            {/* Dimension line with arrows */}
            <Arrow
              points={[dim.lineX1, dim.lineY1, dim.lineX2, dim.lineY2]}
              stroke="#ef4444"
              strokeWidth={0.8}
              pointerLength={4}
              pointerWidth={3}
              fill="#ef4444"
            />
            {/* Reverse arrow */}
            <Arrow
              points={[dim.lineX2, dim.lineY2, dim.lineX1, dim.lineY1]}
              stroke="#ef4444"
              strokeWidth={0.8}
              pointerLength={4}
              pointerWidth={3}
              fill="#ef4444"
            />

            {/* Dimension text */}
            <Text
              x={dim.labelX - 20}
              y={dim.labelY - 6}
              text={dim.label}
              fontSize={9}
              fontFamily="JetBrains Mono, monospace"
              fontStyle="bold"
              fill="#ef4444"
              width={40}
              align="center"
              rotation={Math.abs(dim.angle) > 45 && Math.abs(dim.angle) < 135 ? -90 : 0}
            />
          </Group>
        );
      })}
    </Layer>
  );
}
