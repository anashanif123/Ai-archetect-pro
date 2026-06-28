const GRID_SIZE = 10; // 10px = 1 foot

export function snapToGrid(value, gridSize = GRID_SIZE) {
  return Math.round(value / gridSize) * gridSize;
}

export function snapPoint(x, y, gridSize = GRID_SIZE) {
  return {
    x: snapToGrid(x, gridSize),
    y: snapToGrid(y, gridSize),
  };
}

// Konva dragBoundFunc
export function createDragBoundFunc(gridSize = GRID_SIZE) {
  return (pos) => ({
    x: snapToGrid(pos.x, gridSize),
    y: snapToGrid(pos.y, gridSize),
  });
}
