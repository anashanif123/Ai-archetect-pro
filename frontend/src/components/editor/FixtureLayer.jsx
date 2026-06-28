import React from 'react';
import { Layer, Group, Line, Arc, Circle, Rect, Text } from 'react-konva';
import useHistoryStore from '../../store/historyStore';
import useCanvasStore from '../../store/canvasStore';
import { snapToGrid } from '../../utils/snapToGrid';

/**
 * FixtureLayer — Renders doors, windows, bathroom/kitchen fixtures
 */
export default function FixtureLayer({
  doors,
  windows,
  fixtures,
  selectedId,
  onSelect,
  snapEnabled = true,
  visible = true,
}) {
  if (!visible) return null;

  const handleDragEnd = (id, type, e) => {
    const store = useCanvasStore.getState();
    const history = useHistoryStore.getState();
    history.pushState(store.getLayoutJSON());

    const node = e.target;
    let x = node.x();
    let y = node.y();
    if (snapEnabled) {
      x = snapToGrid(x);
      y = snapToGrid(y);
    }

    if (type === 'door') store.updateDoor(id, { x, y });
    else if (type === 'window') store.updateWindow(id, { x, y });
    else if (type === 'fixture') store.updateFixture(id, { x, y });

    node.position({ x, y });
  };

  return (
    <Layer name="fixtures">
      {/* ─── Doors ────────────────────────────────────── */}
      {doors?.map((door) => {
        const isSelected = selectedId === door.id;
        const doorWidth = door.width_px || 36;
        const rotation = door.rotation_degrees || 0;

        return (
          <Group
            key={door.id}
            x={door.x}
            y={door.y}
            rotation={rotation}
            draggable
            onDragEnd={(e) => handleDragEnd(door.id, 'door', e)}
            onClick={() => onSelect?.(door.id, 'door')}
            onTap={() => onSelect?.(door.id, 'door')}
          >
            {/* Door panel */}
            <Line
              points={[0, 0, doorWidth, 0]}
              stroke={isSelected ? '#3b82f6' : '#8B4513'}
              strokeWidth={3}
              lineCap="round"
            />
            {/* Swing arc */}
            {(door.type === 'single_swing' || !door.type) && (
              <Arc
                x={0}
                y={0}
                innerRadius={doorWidth - 2}
                outerRadius={doorWidth}
                angle={90}
                rotation={door.swing_direction === 'right' ? -90 : 0}
                stroke={isSelected ? '#3b82f6' : '#8B4513'}
                strokeWidth={1}
              />
            )}
            {/* Sliding door indicator */}
            {door.type === 'sliding' && (
              <>
                <Line
                  points={[0, -2, doorWidth / 2, -2]}
                  stroke="#8B4513"
                  strokeWidth={2}
                  dash={[4, 3]}
                />
                <Line
                  points={[doorWidth / 2, 2, doorWidth, 2]}
                  stroke="#8B4513"
                  strokeWidth={2}
                  dash={[4, 3]}
                />
              </>
            )}
            {isSelected && (
              <Rect
                x={-3}
                y={-doorWidth - 3}
                width={doorWidth + 6}
                height={doorWidth + 6}
                stroke="#3b82f6"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            )}
          </Group>
        );
      })}

      {/* ─── Windows ──────────────────────────────────── */}
      {windows?.map((win) => {
        const isSelected = selectedId === win.id;
        const winWidth = win.width_px || 48;

        return (
          <Group
            key={win.id}
            x={win.x}
            y={win.y}
            draggable
            onDragEnd={(e) => handleDragEnd(win.id, 'window', e)}
            onClick={() => onSelect?.(win.id, 'window')}
            onTap={() => onSelect?.(win.id, 'window')}
          >
            {/* Three-line window symbol */}
            <Line points={[0, -3, winWidth, -3]} stroke={isSelected ? '#3b82f6' : '#0ea5e9'} strokeWidth={1.5} />
            <Line points={[0, 0, winWidth, 0]} stroke={isSelected ? '#3b82f6' : '#0ea5e9'} strokeWidth={2} />
            <Line points={[0, 3, winWidth, 3]} stroke={isSelected ? '#3b82f6' : '#0ea5e9'} strokeWidth={1.5} />
            {/* Glass pane fills */}
            <Rect x={0} y={-3} width={winWidth} height={6} fill="rgba(14,165,233,0.1)" listening={false} />
          </Group>
        );
      })}

      {/* ─── Fixtures (Bathroom/Kitchen) ──────────────── */}
      {fixtures?.map((fix) => {
        const isSelected = selectedId === fix.id;
        const rotation = fix.rotation_degrees || 0;

        return (
          <Group
            key={fix.id}
            x={fix.x}
            y={fix.y}
            rotation={rotation}
            draggable
            onDragEnd={(e) => handleDragEnd(fix.id, 'fixture', e)}
            onClick={() => onSelect?.(fix.id, 'fixture')}
            onTap={() => onSelect?.(fix.id, 'fixture')}
          >
            {renderFixture(fix.type, isSelected)}
          </Group>
        );
      })}
    </Layer>
  );
}

/**
 * Render fixture symbol based on type
 */
function renderFixture(type, isSelected) {
  const color = isSelected ? '#3b82f6' : '#64748b';

  switch (type) {
    case 'toilet':
      return (
        <>
          {/* Tank */}
          <Rect x={-7} y={-15} width={14} height={8} fill="#e2e8f0" stroke={color} strokeWidth={1.5} cornerRadius={2} />
          {/* Bowl */}
          <Circle x={0} y={0} radius={8} fill="#f1f5f9" stroke={color} strokeWidth={1.5} />
          <Circle x={0} y={-2} radius={5} fill="#e2e8f0" stroke={color} strokeWidth={0.8} />
        </>
      );

    case 'basin':
      return (
        <>
          <Rect x={-8} y={-6} width={16} height={12} fill="#f1f5f9" stroke={color} strokeWidth={1.5} cornerRadius={[6, 6, 2, 2]} />
          <Circle x={0} y={0} radius={2} fill={color} />
        </>
      );

    case 'bathtub':
      return (
        <>
          <Rect x={-12} y={-25} width={24} height={50} fill="#f1f5f9" stroke={color} strokeWidth={1.5} cornerRadius={[12, 12, 4, 4]} />
          <Circle x={0} y={-18} radius={3} fill="#e2e8f0" stroke={color} strokeWidth={0.8} />
        </>
      );

    case 'shower':
      return (
        <>
          <Rect x={-15} y={-15} width={30} height={30} fill="rgba(14,165,233,0.1)" stroke={color} strokeWidth={1.5} dash={[4, 3]} />
          <Circle x={0} y={0} radius={4} fill="#e2e8f0" stroke={color} strokeWidth={1} />
          {/* Shower head symbol */}
          <Circle x={0} y={-10} radius={3} fill={color} opacity={0.3} />
        </>
      );

    case 'kitchen_sink':
      return (
        <>
          <Rect x={-10} y={-7} width={20} height={14} fill="#f1f5f9" stroke={color} strokeWidth={1.5} cornerRadius={2} />
          <Line points={[-5, -4, -5, 4]} stroke={color} strokeWidth={0.8} />
          <Circle x={-7} y={0} radius={2} fill="#e2e8f0" stroke={color} strokeWidth={0.5} />
          <Circle x={3} y={0} radius={2} fill="#e2e8f0" stroke={color} strokeWidth={0.5} />
        </>
      );

    case 'stove':
      return (
        <>
          <Rect x={-12} y={-10} width={24} height={20} fill="#fef3c7" stroke={color} strokeWidth={1.5} cornerRadius={2} />
          <Circle x={-5} y={-3} radius={3} stroke={color} strokeWidth={1} />
          <Circle x={5} y={-3} radius={3} stroke={color} strokeWidth={1} />
          <Circle x={-5} y={5} radius={3} stroke={color} strokeWidth={1} />
          <Circle x={5} y={5} radius={3} stroke={color} strokeWidth={1} />
        </>
      );

    case 'refrigerator':
      return (
        <>
          <Rect x={-10} y={-15} width={20} height={30} fill="#e0f2fe" stroke={color} strokeWidth={1.5} cornerRadius={2} />
          <Line points={[-10, -3, 10, -3]} stroke={color} strokeWidth={0.8} />
          <Circle x={7} y={-9} radius={1.5} fill={color} />
          <Circle x={7} y={5} radius={1.5} fill={color} />
        </>
      );

    default:
      return (
        <>
          <Circle x={0} y={0} radius={6} fill="#f1f5f9" stroke={color} strokeWidth={1.5} />
          <Text x={-10} y={8} text={type?.replace('_', ' ') || '?'} fontSize={6} fill={color} align="center" width={20} />
        </>
      );
  }
}
