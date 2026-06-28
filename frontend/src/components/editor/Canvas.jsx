import React, { useRef, useCallback, useState } from 'react';
import { Stage, Layer, Rect, Text, Line, Circle } from 'react-konva';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import useHistoryStore from '../../store/historyStore';
import useCanvas from '../../hooks/useCanvas';

import GridLayer from './GridLayer';
import RoomLayer from './RoomLayer';
import WallLayer from './WallLayer';
import FixtureLayer from './FixtureLayer';
import DimensionLayer from './DimensionLayer';
import SelectionLayer from './SelectionLayer';
import { snapToGrid } from '../../utils/snapToGrid';

export default function Canvas({ stageRef: externalStageRef }) {
  const internalRef = useRef(null);
  const stageRef = externalStageRef || internalRef;
  const containerRef = useRef(null);
  const isDrawing = useRef(false);
  const drawStart = useRef(null);
  const [previewLine, setPreviewLine] = useState(null);

  const {
    walls, rooms, doors, windows, fixtures, plot, scale,
    stageScale, stagePosition, addWall, addDoor, addWindow, addFixture,
    setStagePosition, setStageScale,
  } = useCanvasStore();

  const {
    activeTool, activeSubType, showGrid, layers, selectedId, selectedType,
    setSelected, clearSelection, snapToGrid: snapEnabled, setZoomLevel,
  } = useUIStore();

  const historyStore = useHistoryStore();
  const { handleWheel } = useCanvas(stageRef);

  const canvasWidth = typeof window !== 'undefined' ? window.innerWidth - 340 : 1200;
  const canvasHeight = typeof window !== 'undefined' ? window.innerHeight - 56 : 700;
  const plotWidth = plot?.width_px || 600;
  const plotHeight = plot?.length_px || 800;

  const getStagePos = useCallback((e) => {
    const stage = stageRef.current;
    const pos = stage.getPointerPosition();
    const raw = {
      x: (pos.x - stage.x()) / stage.scaleX(),
      y: (pos.y - stage.y()) / stage.scaleY(),
    };
    return snapEnabled ? { x: snapToGrid(raw.x), y: snapToGrid(raw.y) } : raw;
  }, [stageRef, snapEnabled]);

  // ─── Stage Click ──────────────────────────────────────
  const handleStageClick = useCallback((e) => {
    const isBackground = e.target === e.target.getStage() || e.target.name() === 'background';

    if (activeTool === 'door' && isBackground) {
      const pos = getStagePos(e);
      historyStore.pushState(useCanvasStore.getState().getLayoutJSON());
      addDoor({
        id: `d-${Date.now()}`,
        room_id: '',
        x: pos.x,
        y: pos.y,
        width_px: 36,
        width_inches: 36,
        type: activeSubType || 'single_swing',
        swing_direction: 'left',
        rotation_degrees: 0,
      });
      return;
    }

    if (activeTool === 'window' && isBackground) {
      const pos = getStagePos(e);
      historyStore.pushState(useCanvasStore.getState().getLayoutJSON());
      addWindow({
        id: `win-${Date.now()}`,
        room_id: '',
        x: pos.x,
        y: pos.y,
        width_px: 48,
        width_inches: 48,
        type: activeSubType || 'sliding',
        sill_height_inches: 36,
      });
      return;
    }

    if (activeTool === 'fixture' && isBackground) {
      const pos = getStagePos(e);
      historyStore.pushState(useCanvasStore.getState().getLayoutJSON());
      addFixture({
        id: `f-${Date.now()}`,
        room_id: '',
        type: activeSubType || 'toilet',
        x: pos.x,
        y: pos.y,
        rotation_degrees: 0,
      });
      return;
    }

    if (isBackground) clearSelection();
  }, [activeTool, activeSubType, getStagePos, clearSelection, historyStore, addDoor, addWindow, addFixture]);

  // ─── Mouse Down for Wall Drawing ──────────────────────
  const handleMouseDown = useCallback((e) => {
    if (activeTool !== 'wall') return;
    const pos = getStagePos(e);
    isDrawing.current = true;
    drawStart.current = pos;
    setPreviewLine({ x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y });
  }, [activeTool, getStagePos]);

  // ─── Mouse Move for Wall Preview ──────────────────────
  const handleMouseMove = useCallback((e) => {
    if (!isDrawing.current || activeTool !== 'wall') return;
    const pos = getStagePos(e);
    const start = drawStart.current;
    if (!start) return;

    // Orthogonal snapping (Shift-style)
    const dx = Math.abs(pos.x - start.x);
    const dy = Math.abs(pos.y - start.y);
    const endX = dx > dy ? pos.x : start.x;
    const endY = dx <= dy ? pos.y : start.y;

    setPreviewLine({ x1: start.x, y1: start.y, x2: endX, y2: endY });
  }, [activeTool, getStagePos]);

  // ─── Mouse Up: Commit Wall ────────────────────────────
  const handleMouseUp = useCallback((e) => {
    if (!isDrawing.current || activeTool !== 'wall') return;
    isDrawing.current = false;
    setPreviewLine(null);

    const pos = getStagePos(e);
    const start = drawStart.current;
    if (!start) return;

    const dx = Math.abs(pos.x - start.x);
    const dy = Math.abs(pos.y - start.y);
    const endX = dx > dy ? pos.x : start.x;
    const endY = dx <= dy ? pos.y : start.y;

    const dist = Math.sqrt((endX - start.x) ** 2 + (endY - start.y) ** 2);
    if (dist < 5) return;

    historyStore.pushState(useCanvasStore.getState().getLayoutJSON());
    addWall({
      id: `w-${Date.now()}`,
      x1: start.x,
      y1: start.y,
      x2: endX,
      y2: endY,
      thickness_inches: 4.5,
      thickness_px: 4,
      type: 'interior',
    });
    drawStart.current = null;
  }, [activeTool, getStagePos, historyStore, addWall]);

  const handleSelect = useCallback((id, type) => {
    setSelected(id, type);
  }, [setSelected]);

  const isDraggable = activeTool === 'pan' || activeTool === 'select';

  const cursorMap = {
    pan: 'grab',
    wall: 'crosshair',
    door: 'cell',
    window: 'cell',
    fixture: 'cell',
    select: 'default',
  };

  // Real-time feet position for status bar
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const handleMouseMoveStatus = useCallback((e) => {
    handleMouseMove(e);
    const stage = stageRef.current;
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const rx = Math.round(((pos.x - stage.x()) / stage.scaleX()) / (scale || 10));
    const ry = Math.round(((pos.y - stage.y()) / stage.scaleY()) / (scale || 10));
    setMousePos({ x: rx, y: ry });
  }, [handleMouseMove, stageRef, scale]);

  return (
    <div ref={containerRef} className="flex-1 bg-canvas-bg overflow-hidden relative">
      <Stage
        ref={stageRef}
        width={canvasWidth}
        height={canvasHeight - 28}
        scaleX={stageScale}
        scaleY={stageScale}
        x={stagePosition.x}
        y={stagePosition.y}
        draggable={isDraggable}
        onWheel={handleWheel}
        onClick={handleStageClick}
        onTap={handleStageClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMoveStatus}
        onMouseUp={handleMouseUp}
        onDragEnd={(e) => {
          if (e.target === stageRef.current) {
            setStagePosition({ x: e.target.x(), y: e.target.y() });
          }
        }}
        style={{ cursor: cursorMap[activeTool] || 'default' }}
      >
        {/* Grid */}
        <GridLayer
          width={Math.max(plotWidth + 400, 1600)}
          height={Math.max(plotHeight + 400, 1200)}
          gridSize={scale || 10}
          visible={showGrid && layers.grid}
        />

        {/* Plot Boundary */}
        {plot && (
          <Layer name="plot-boundary" listening={false}>
            {/* Shadow / setback indicator */}
            <Rect
              x={-10}
              y={-10}
              width={plotWidth + 20}
              height={plotHeight + 20}
              fill="transparent"
              stroke="#1e3a5f"
              strokeWidth={1}
              dash={[8, 4]}
            />
            {/* Plot fill */}
            <Rect
              x={0}
              y={0}
              width={plotWidth}
              height={plotHeight}
              fill="#0d1829"
              stroke="#334155"
              strokeWidth={2}
            />
            {/* Plot label */}
            <Text
              x={plotWidth / 2 - 80}
              y={-22}
              text={`Plot: ${plot.width_feet}' × ${plot.length_feet}'  (${plot.width_feet * plot.length_feet} sq ft)`}
              fontSize={11}
              fontFamily="JetBrains Mono, monospace"
              fill="#4b6584"
            />
            {/* Width dimension */}
            <Line points={[0, -14, plotWidth, -14]} stroke="#4b6584" strokeWidth={0.8} />
            <Text x={plotWidth / 2 - 20} y={-24} text={`${plot.width_feet}'`} fontSize={10} fill="#4b6584" fontFamily="JetBrains Mono, monospace" />
            {/* Height dimension */}
            <Line points={[plotWidth + 14, 0, plotWidth + 14, plotHeight]} stroke="#4b6584" strokeWidth={0.8} />
            <Text x={plotWidth + 18} y={plotHeight / 2 - 6} text={`${plot.length_feet}'`} fontSize={10} fill="#4b6584" fontFamily="JetBrains Mono, monospace" />
            {/* North Arrow */}
            <Line points={[plotWidth + 40, 55, plotWidth + 40, 10]} stroke="#60a5fa" strokeWidth={2} />
            <Line points={[plotWidth + 40, 10, plotWidth + 33, 22]} stroke="#60a5fa" strokeWidth={2} />
            <Line points={[plotWidth + 40, 10, plotWidth + 47, 22]} stroke="#60a5fa" strokeWidth={2} />
            <Circle x={plotWidth + 40} y={35} radius={12} stroke="#60a5fa" strokeWidth={1} fill="transparent" />
            <Text x={plotWidth + 35} y={3} text="N" fontSize={11} fill="#60a5fa" fontStyle="bold" />
          </Layer>
        )}

        {/* Rooms */}
        <RoomLayer
          rooms={rooms}
          scale={scale}
          selectedId={selectedType === 'room' ? selectedId : null}
          onSelect={handleSelect}
          visible={layers.rooms}
          snapEnabled={snapEnabled}
        />

        {/* Walls */}
        <WallLayer
          walls={walls}
          selectedId={selectedType === 'wall' ? selectedId : null}
          onSelect={handleSelect}
          snapEnabled={snapEnabled}
          visible={layers.walls}
        />

        {/* Wall Drawing Preview */}
        {previewLine && (
          <Layer name="preview" listening={false}>
            <Line
              points={[previewLine.x1, previewLine.y1, previewLine.x2, previewLine.y2]}
              stroke="#3b82f6"
              strokeWidth={4}
              dash={[8, 4]}
              opacity={0.7}
              lineCap="square"
            />
            <Circle x={previewLine.x1} y={previewLine.y1} radius={5} fill="#3b82f6" />
            <Circle x={previewLine.x2} y={previewLine.y2} radius={5} fill="#60a5fa" />
          </Layer>
        )}

        {/* Fixtures */}
        <FixtureLayer
          doors={doors}
          windows={windows}
          fixtures={fixtures}
          selectedId={['door', 'window', 'fixture'].includes(selectedType) ? selectedId : null}
          onSelect={handleSelect}
          snapEnabled={snapEnabled}
          visible={layers.fixtures}
        />

        {/* Dimensions */}
        <DimensionLayer
          walls={walls}
          scale={scale}
          visible={layers.dimensions}
        />

        {/* Selection */}
        <SelectionLayer
          selectedId={selectedId}
          selectedType={selectedType}
          rooms={rooms}
          walls={walls}
        />
      </Stage>

      {/* Status bar */}
      <div className="absolute bottom-0 left-0 right-0 h-7 bg-dark-surface border-t border-dark-border flex items-center px-3 z-10 text-[10px] text-dark-muted font-mono gap-4">
        <span className="text-primary-400 font-semibold">{activeTool.toUpperCase()}</span>
        <span>Scale: 10px = 1ft</span>
        {plot && <span>Plot: {plot.width_feet}' × {plot.length_feet}'</span>}
        <span>Walls: {walls.length} | Rooms: {rooms.length} | Doors: {doors.length}</span>
        <span className="ml-auto">X: {mousePos.x}' Y: {mousePos.y}'</span>
        {selectedId && <span className="text-yellow-400">● {selectedType}: {selectedId}</span>}
      </div>

      {/* Tool hint */}
      {(activeTool === 'door' || activeTool === 'window' || activeTool === 'fixture') && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 glass-panel rounded-full px-4 py-1.5 text-xs text-primary-300 pointer-events-none z-10">
          Click anywhere on the canvas to place a {activeTool}
        </div>
      )}
      {activeTool === 'wall' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 glass-panel rounded-full px-4 py-1.5 text-xs text-primary-300 pointer-events-none z-10">
          Click and drag to draw a wall — horizontal/vertical auto-snap
        </div>
      )}

      {/* Empty state */}
      {!plot && walls.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center">
            <div className="text-7xl mb-5 animate-bounce-slow">🏠</div>
            <h3 className="text-2xl font-bold text-dark-text mb-2">
              Apna Ghar Design Karein
            </h3>
            <p className="text-dark-muted text-sm max-w-sm">
              Left toolbar mein <span className="text-primary-400 font-semibold">✨ AI Generate</span> click karein
              ya drawing tools se khud banayein.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
