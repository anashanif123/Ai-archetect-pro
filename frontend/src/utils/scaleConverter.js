/**
 * Scale Converter — Pixels ↔ Feet/Inches
 */

const DEFAULT_SCALE = 10; // 10 pixels = 1 foot

export function pxToFeet(px, scale = DEFAULT_SCALE) {
  return px / scale;
}

export function feetToPx(feet, scale = DEFAULT_SCALE) {
  return feet * scale;
}

export function pxToInches(px, scale = DEFAULT_SCALE) {
  return (px / scale) * 12;
}

export function inchesToPx(inches, scale = DEFAULT_SCALE) {
  return (inches / 12) * scale;
}

export function formatFeetInches(totalFeet) {
  const feet = Math.floor(totalFeet);
  const inches = Math.round((totalFeet - feet) * 12);
  if (inches === 0) return `${feet}'`;
  if (inches === 12) return `${feet + 1}'`;
  return `${feet}'-${inches}"`;
}

export function formatArea(widthPx, heightPx, scale = DEFAULT_SCALE) {
  const widthFt = widthPx / scale;
  const heightFt = heightPx / scale;
  return Math.round(widthFt * heightFt);
}

/**
 * Convert wall thickness from inches to pixels
 * 9 inch wall ≈ 7.5px at scale 10
 * 4.5 inch wall ≈ 3.75px at scale 10
 */
export function wallThicknessPx(inches, scale = DEFAULT_SCALE) {
  return (inches / 12) * scale;
}
