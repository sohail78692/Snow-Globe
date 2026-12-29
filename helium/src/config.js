/**
 * Shared geometric constants and palette for the 3D Snow Globe.
 * Units are arbitrary world units; the glass sphere has diameter 4.0.
 */
export const GLOBE = {
  radius: 2.0,
  innerRadius: 1.94,
  snowBoundRadius: 1.86,
  centerY: 2.0,
  collarTopY: 0.62,
  collarInnerR: 1.38,
  baseBottomY: -0.46,
};

export const CAMERA_DEFAULT = {
  fov: 38,
  position: [0.0, 2.34, 9.95],
  target: [0.0, 1.46, 0.0],
};

export const COLORS = {
  studioBg: 0x03050a,
  mahoganyDark: 0x4b2012,
  mahoganyMid: 0x6f3119,
  goldBright: 0xf4c861,
  goldRich: 0xd9a036,
  ribbonRed: 0xb9121e,
  ribbonDeepRed: 0x7b0811,
  snowWhite: 0xf4f8ff,
  snowShadowBlue: 0xc2daf7,
  iceBlue: 0x8cc2f0,
  skyTop: 0x1651b4,
  skyMid: 0x2b74d6,
  skyHorizon: 0x7bb9f2,
  pineDark: 0x1d4f32,
  pineMid: 0x296843,
  woodWarm: 0x8b4d24,
  woodDark: 0x4e2712,
  warmGlow: 0xffd066,
  lampGlow: 0xffc147,
};
