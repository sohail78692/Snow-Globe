export const GLOBE_RADIUS = 2.65;
export const GLOBE_CENTER_Y = 1.38;
export const BASE_COLLAR_TOP_Y = -0.38;
export const SNOW_BASE_Y = -0.36;

/**
 * Computes maximum safe horizontal radius inside the glass sphere at a given world Y.
 */
export function maxRadiusAtY(y, margin = 0.14) {
  const dy = y - GLOBE_CENTER_Y;
  const rInner = GLOBE_RADIUS - margin;
  const sq = rInner * rInner - dy * dy;
  return sq > 0 ? Math.sqrt(sq) : 0;
}
