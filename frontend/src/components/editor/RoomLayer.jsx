import React from 'react';
import { Layer, Rect, Text, Group, Line } from 'react-konva';
import useCanvasStore from '../../store/canvasStore';
import useHistoryStore from '../../store/historyStore';
import { snapToGrid } from '../../utils/snapToGrid';

const ROOM_COLORS = {
  bedroom:  { fill: '#2d4a3e', stroke: '#4ade80', label: '#86efac' },
  bathroom: { fill: '#1e3a5f', stroke: '#60a5fa', label: '#93c5fd' },
  kitchen:  { fill: '#3d3000', stroke: '#fbbf24', label: '#fde68a' },
  living:   { fill: '#3b1f3f', stroke: '#c084fc', label: '#d8b4fe' },
  lounge:   { fill: '#3b1f3f', stroke: '#c084fc', label: '#d8b4fe' },
  dining:   { fill: '#1e2f3d', stroke: '#38bdf8', label: '#7dd3fc' },
  drawing:  { fill: '#1a2a1a', stroke: '#34d399', label: '#6ee7b7' },
  lobby:    { fill: '#1f2937', stroke: '#9ca3af', label: '#d1d5db' },
  store:    { fill: '#2c1810', stroke: '#fb923c', label: '#fdba74' },
  utility:  { fill: '#2c1810', stroke: '#fb923c', label: '#fdba74' },
  corridor: { fill: '#111827', stroke: '#6b7280', label: '#9ca3af' },
  stairs:   { fill: '#1c1c1c', stroke: '#a78bfa', label: '#c4b5fd' },
  prayer:   { fill: '#2a2000', stroke: '#fcd34d', label: '#fde68a' },
  study:    { fill: '#1a1040', stroke: '#a78bfa', label: '#c4b5fd' },
  servant:  { fill: '#2c1810', stroke: '#fb923c', label: '#fdba74' },
  car_porch:{ fill: '#1f2530', stroke: '#94a3b8', label: '#cbd5e1' },
  garden:   { fill: '#16301a', stroke: '#4ade80', label: '#86efac' },
  balcony:  { fill: '#1a2e1c', stroke: '#6ee7b7', label: '#a7f3d0' },
  default:  { fill: '#1e293b', stroke: '#64748b', label: '#94a3b8' },
};

function getRoomTheme(room) {
  // Use room.type first (set by layout engine), fall back to name matching
  const type = (room.type || '').toLowerCase();
  const name = (room.name || '').toLowerCase();

  if (ROOM_COLORS[type]) return ROOM_COLORS[type];

  if (name.includes('bed') || name.includes('master') || name.includes('guest') || name.includes('dressing')) return ROOM_COLORS.bedroom;
  if (name.includes('bath') || name.includes('toilet') || name.includes('wc') || name.includes('laundry')) return ROOM_COLORS.bathroom;
  if (name.includes('kitchen') || name.includes('cook')) return ROOM_COLORS.kitchen;
  if (name.includes('living') || name.includes('lounge') || name.includes('tv') || name.includes('sitting') || name.includes('family')) return ROOM_COLORS.living;
  if (name.includes('dining')) return ROOM_COLORS.dining;
  if (name.includes('drawing') || name.includes('reception')) return ROOM_COLORS.drawing;
  if (name.includes('stair') || name.includes('landing')) return ROOM_COLORS.stairs;
  if (name.includes('corridor') || name.includes('passage') || name.includes('hall')) return ROOM_COLORS.corridor;
  if (name.includes('lobby')) return ROOM_COLORS.lobby;
  if (name.includes('prayer') || name.includes('namaz')) return ROOM_COLORS.prayer;
  if (name.includes('study') || name.includes('office') || name.includes('library')) return ROOM_COLORS.study;
  if (name.includes('store') || name.includes('servant') || name.includes('utility') || name.includes('car')) return ROOM_COLORS.store;
  return ROOM_COLORS.default;
}

export default function RoomLayer({ rooms, scale = 10, selectedId, onSelect, visible = true, snapEnabled = true }) {
  if (!visible || !rooms?.length) return null;

  const handleDragEnd = (roomId, e) => {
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
    store.updateRoom(roomId, { x, y });
  };

  return (
    <Layer name="rooms">
      {rooms.map((room) => {
        const isSelected = selectedId === room.id;
        const theme = room.fill_color ? null : getRoomTheme(room);
        const fillColor = room.fill_color
          ? room.fill_color + '55'
          : theme.fill;
        const strokeColor = isSelected
          ? '#3b82f6'
          : room.fill_color
          ? room.fill_color
          : theme.stroke;
        const labelColor = room.fill_color ? '#e2e8f0' : theme.label;

        const widthFt = Math.round(room.width / scale);
        const heightFt = Math.round(room.height / scale);
        const areaFt = room.area_sqft || Math.round((room.width / scale) * (room.height / scale));

        const nameFontSize = Math.min(13, Math.max(7, room.width / 10));
        const dimFontSize = Math.max(6, nameFontSize - 3);

        return (
          <Group
            key={room.id}
            x={room.x}
            y={room.y}
            draggable
            onDragEnd={(e) => handleDragEnd(room.id, e)}
            onClick={() => onSelect?.(room.id, 'room')}
            onTap={() => onSelect?.(room.id, 'room')}
          >
            {/* Room fill */}
            <Rect
              x={0}
              y={0}
              width={room.width}
              height={room.height}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={isSelected ? 2 : 1}
              opacity={isSelected ? 1 : 0.85}
            />

            {/* Staircase tread lines */}
            {(room.type === 'stairs' || (room.name || '').toLowerCase().includes('stair')) && (() => {
              const steps = Math.max(4, Math.floor(room.height / 12));
              const stepH = room.height / steps;
              return Array.from({ length: steps - 1 }, (_, i) => (
                <Line key={i} points={[1, stepH*(i+1), room.width-1, stepH*(i+1)]}
                  stroke="#a78bfa" strokeWidth={1} opacity={0.5} listening={false} />
              ));
            })()}

            {/* Corridor arrows — rotate label along vertical spines */}
            {room.type === 'corridor' && (room.height > room.width ? (
              <Text x={room.width/2 + 4} y={room.height/2 - 30}
                text="⟵  PASSAGE  ⟶" fontSize={Math.max(5, Math.min(9, room.width - 4))}
                fill="#6b7280" rotation={90} listening={false} />
            ) : (
              <Text x={room.width/2 - 10} y={room.height/2 - 4}
                text="⟵  PASSAGE  ⟶" fontSize={Math.max(5, Math.min(9, room.height - 4))}
                fill="#6b7280" align="center" width={room.width - 8} listening={false} />
            ))}

            {/* Selection highlight */}
            {isSelected && (
              <>
                <Line points={[0, 0, room.width, room.height]} stroke="#3b82f6" strokeWidth={0.5} opacity={0.2} listening={false} />
                <Line points={[room.width, 0, 0, room.height]} stroke="#3b82f6" strokeWidth={0.5} opacity={0.2} listening={false} />
              </>
            )}

            {/* Room name (not for corridor — it has its own label) */}
            {room.type !== 'corridor' && (
            <Text
              x={4}
              y={room.height / 2 - nameFontSize - 1}
              width={room.width - 8}
              text={room.name}
              fontSize={nameFontSize}
              fontFamily="Inter, system-ui, sans-serif"
              fontStyle="bold"
              fill={labelColor}
              align="center"
              listening={false}
            />
            )}

            {/* Dimensions in feet */}
            <Text
              x={4}
              y={room.height / 2 + 2}
              width={room.width - 8}
              text={`${widthFt}' × ${heightFt}'`}
              fontSize={dimFontSize}
              fontFamily="JetBrains Mono, monospace"
              fill={labelColor}
              opacity={0.7}
              align="center"
              listening={false}
            />

            {/* Area */}
            {room.width > 60 && room.height > 50 && (
              <Text
                x={4}
                y={room.height / 2 + dimFontSize + 4}
                width={room.width - 8}
                text={`${areaFt} sq ft`}
                fontSize={Math.max(5, dimFontSize - 1)}
                fontFamily="Inter, system-ui, sans-serif"
                fill={labelColor}
                opacity={0.5}
                align="center"
                listening={false}
              />
            )}

            {/* Selection handles */}
            {isSelected && [
              [0, 0], [room.width / 2, 0], [room.width, 0],
              [0, room.height / 2], [room.width, room.height / 2],
              [0, room.height], [room.width / 2, room.height], [room.width, room.height],
            ].map(([hx, hy], i) => (
              <Rect
                key={i}
                x={hx - 3}
                y={hy - 3}
                width={6}
                height={6}
                fill="#1e293b"
                stroke="#3b82f6"
                strokeWidth={1.5}
                listening={false}
              />
            ))}
          </Group>
        );
      })}
    </Layer>
  );
}
