import { useEffect, useCallback, useRef } from 'react';
import useCanvasStore from '../store/canvasStore';
import useHistoryStore from '../store/historyStore';
import useUIStore from '../store/uiStore';
import { snapToGrid } from '../utils/snapToGrid';

/**
 * Core canvas interaction hook — handles zoom, pan, keyboard shortcuts, and undo/redo
 */
export default function useCanvas(stageRef) {
  const { stageScale, setStageScale, setStagePosition } = useCanvasStore();
  const { activeTool } = useUIStore();
  const historyStore = useHistoryStore();

  // ─── Zoom with mouse wheel ──────────────────────────
  const handleWheel = useCallback(
    (e) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const scaleBy = 1.08;
      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();

      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const clampedScale = Math.max(0.1, Math.min(5, newScale));

      stage.scale({ x: clampedScale, y: clampedScale });

      const newPos = {
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      };
      stage.position(newPos);
      stage.batchDraw();

      setStageScale(clampedScale);
      setStagePosition(newPos);
      useUIStore.getState().setZoomLevel(Math.round(clampedScale * 100));
    },
    [stageRef, setStageScale, setStagePosition]
  );

  // ─── Keyboard shortcuts ─────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+Z — Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        const currentState = useCanvasStore.getState().getLayoutJSON();
        historyStore.undo(currentState, (prev) => {
          useCanvasStore.getState().setLayout(prev);
        });
      }

      // Ctrl+Y or Ctrl+Shift+Z — Redo
      if (
        ((e.ctrlKey || e.metaKey) && e.key === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z')
      ) {
        e.preventDefault();
        const currentState = useCanvasStore.getState().getLayoutJSON();
        historyStore.redo(currentState, (prev) => {
          useCanvasStore.getState().setLayout(prev);
        });
      }

      // Delete key — remove selected element
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const { selectedId, selectedType } = useUIStore.getState();
        if (selectedId && selectedType) {
          const store = useCanvasStore.getState();
          const currentState = store.getLayoutJSON();
          historyStore.pushState(currentState);

          if (selectedType === 'wall') store.removeWall(selectedId);
          else if (selectedType === 'door') store.removeDoor(selectedId);
          else if (selectedType === 'window') store.removeWindow(selectedId);
          else if (selectedType === 'fixture') store.removeFixture(selectedId);

          useUIStore.getState().clearSelection();
        }
      }

      // Escape — deselect
      if (e.key === 'Escape') {
        useUIStore.getState().clearSelection();
      }

      // G — toggle grid
      if (e.key === 'g' && !e.ctrlKey && !e.metaKey) {
        useUIStore.getState().toggleGrid();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyStore]);

  return { handleWheel };
}
