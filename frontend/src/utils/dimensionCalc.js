/**
 * Dimension Line Calculation Utilities
 */

/**
 * Calculate distance between two points in pixels
 */
export function pixelDistance(x1, y1, x2, y2) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

/**
 * Convert pixel distance to feet and inches string
 */
export function pxToFeetInches(px, scale = 10) {
  const feet = px / scale;
  const wholeFeet = Math.floor(feet);
  const inches = Math.round((feet - wholeFeet) * 12);

  if (inches === 0) return `${wholeFeet}'`;
  if (inches === 12) return `${wholeFeet + 1}'`;
  return `${wholeFeet}'-${inches}"`;
}

/**
 * Convert feet to pixels
 */
export function feetToPx(feet, scale = 10) {
  return feet * scale;
}

/**
 * Convert pixels to feet (decimal)
 */
export function pxToFeet(px, scale = 10) {
  return px / scale;
}

/**
 * Calculate angle between two points in degrees
 */
export function angleBetweenPoints(x1, y1, x2, y2) {
  return (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
}

/**
 * Calculate midpoint between two points
 */
export function midpoint(x1, y1, x2, y2) {
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

/**
 * Generate dimension line data for a wall
 */
export function wallDimension(wall, scale = 10, offset = 20) {
  const dist = pixelDistance(wall.x1, wall.y1, wall.x2, wall.y2);
  const label = pxToFeetInches(dist, scale);
  const mid = midpoint(wall.x1, wall.y1, wall.x2, wall.y2);

  // Calculate perpendicular offset for dimension line
  const angle = angleBetweenPoints(wall.x1, wall.y1, wall.x2, wall.y2);
  const perpAngle = ((angle + 90) * Math.PI) / 180;
  const offsetX = Math.cos(perpAngle) * offset;
  const offsetY = Math.sin(perpAngle) * offset;

  return {
    // Dimension line endpoints (offset from wall)
    lineX1: wall.x1 + offsetX,
    lineY1: wall.y1 + offsetY,
    lineX2: wall.x2 + offsetX,
    lineY2: wall.y2 + offsetY,
    // Extension lines
    ext1X1: wall.x1,
    ext1Y1: wall.y1,
    ext1X2: wall.x1 + offsetX,
    ext1Y2: wall.y1 + offsetY,
    ext2X1: wall.x2,
    ext2Y1: wall.y2,
    ext2X2: wall.x2 + offsetX,
    ext2Y2: wall.y2 + offsetY,
    // Label
    labelX: mid.x + offsetX,
    labelY: mid.y + offsetY,
    label,
    angle,
    distancePx: dist,
    distanceFeet: dist / scale,
  };
}

/**
 * Calculate room area in square feet
 */
export function roomAreaSqFt(room, scale = 10) {
  const widthFeet = room.width / scale;
  const heightFeet = room.height / scale;
  return Math.round(widthFeet * heightFeet);
}
