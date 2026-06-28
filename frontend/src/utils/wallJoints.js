/**
 * Wall Joint Calculation Utilities
 * Handles auto wall corner joining, intersection detection, and trimming.
 */

/**
 * Check if two wall segments intersect
 */
export function wallsIntersect(w1, w2) {
  const { x: ix, y: iy, intersects } = lineIntersection(
    w1.x1, w1.y1, w1.x2, w1.y2,
    w2.x1, w2.y1, w2.x2, w2.y2
  );
  return { intersects, x: ix, y: iy };
}

/**
 * Line-line intersection using parametric method
 */
function lineIntersection(x1, y1, x2, y2, x3, y3, x4, y4) {
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 0.001) {
    return { intersects: false, x: 0, y: 0 };
  }

  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

  if (t >= -0.01 && t <= 1.01 && u >= -0.01 && u <= 1.01) {
    return {
      intersects: true,
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1),
    };
  }

  return { intersects: false, x: 0, y: 0 };
}

/**
 * Find the nearest wall endpoint within a threshold
 */
export function findNearestEndpoint(x, y, walls, threshold = 15) {
  let nearest = null;
  let minDist = threshold;

  for (const wall of walls) {
    for (const [px, py] of [[wall.x1, wall.y1], [wall.x2, wall.y2]]) {
      const dist = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
      if (dist < minDist) {
        minDist = dist;
        nearest = { x: px, y: py, wallId: wall.id };
      }
    }
  }

  return nearest;
}

/**
 * Auto-join walls that share an endpoint
 */
export function autoJoinWalls(walls) {
  const threshold = 5; // pixels
  const joined = walls.map((w) => ({ ...w }));

  for (let i = 0; i < joined.length; i++) {
    for (let j = i + 1; j < joined.length; j++) {
      const w1 = joined[i];
      const w2 = joined[j];

      // Check all endpoint pairs
      const pairs = [
        ['x2', 'y2', 'x1', 'y1'],
        ['x1', 'y1', 'x2', 'y2'],
        ['x2', 'y2', 'x2', 'y2'],
        ['x1', 'y1', 'x1', 'y1'],
      ];

      for (const [a1, b1, a2, b2] of pairs) {
        const dist = Math.sqrt((w1[a1] - w2[a2]) ** 2 + (w1[b1] - w2[b2]) ** 2);
        if (dist < threshold && dist > 0) {
          // Snap w2 endpoint to w1 endpoint
          w2[a2] = w1[a1];
          w2[b2] = w1[b1];
        }
      }
    }
  }

  return joined;
}
