import * as THREE from 'three';

/**
 * Shared architectural curve & datum definitions for "The Crown" Twin Towers,
 * calibrated directly against the straight-on evening side-profile elevation.
 * (1 unit = 1 meter)
 */
export const TOWER_DATUM = {
  TOWER_DEPTH_Z: 11.4,
  GAP_Z: 7.8,
  PODIUM_HALF_Z: 15.3,
  REAR_TOWER_OFFSET_X: 0,

  Y_RETAIL_TOP: 5.8,
  Y_MEZZ_TOP: 9.2,
  LOWER_FLOORS: 8,
  LOWER_FLOOR_H: 3.05,
  Y_CLUB_BOT: 33.6, // 9.2 + 8 * 3.05
  Y_CLUB_TOP: 38.8, // 5.2m double-height glass clubhouse sky-band

  UPPER_FLOORS: 22,
  UPPER_FLOOR_H: 3.05,
  Y_ROOF_LEFT: 101.6, // sharp lower left wingtip peak
  Y_ROOF_RIGHT: 106.6, // taller right peak (+5.0m upward tilt left -> right!)

  X_LEFT_OUTER: -25.8, // razor-straight vertical outer left boundary
  X_FACADE_RIGHT: -5.4, // straight vertical right boundary of the 4 window bays
} as const;

/**
 * Sweeping outer RIGHT (+X) curve of the sculptural alabaster concrete blade.
 * Wide diagonal buttress sweep at the terrace deck -> sleek tucked waist ->
 * crisp flare outward to the taller top-right peak.
 */
export function towerRightCurveX(y: number): number {
  const yStart = TOWER_DATUM.Y_CLUB_TOP;
  const yEnd = TOWER_DATUM.Y_ROOF_RIGHT;
  if (y < yStart) {
    // Diagonal flying buttress legs landing cleanly onto the upper terrace block
    const tb = THREE.MathUtils.clamp((yStart - y) / 5.4, 0, 1);
    return 4.2 + tb * 2.8;
  }
  const t = THREE.MathUtils.clamp((y - yStart) / (yEnd - yStart), 0, 1);
  // Cubic bezier: +4.2 (base) -> -0.04 (25%) -> -1.76 (50%) -> -1.45 (75%) -> +0.35 (top peak)
  const p0 = 4.2;
  const p1 = -3.4;
  const p2 = -2.8;
  const p3 = 0.35;
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

/**
 * Straight outer LEFT (-X) boundary of the tower shear wall (Image 5 silhouette).
 */
export function towerLeftOuterX(_y: number): number {
  return TOWER_DATUM.X_LEFT_OUTER;
}

/**
 * Sweeping INNER curve of the LEFT (-X) alabaster crescent blade across the front facade.
 * Starts at the far-left outer edge at the clubhouse band, bows strongly inward near
 * mid-height, and sweeps cleanly back outward to the crisp top-left peak.
 */
export function towerLeftCurveX(y: number): number {
  const yStart = TOWER_DATUM.Y_CLUB_TOP;
  const yEnd = TOWER_DATUM.Y_ROOF_LEFT;
  const t = THREE.MathUtils.clamp((y - yStart) / (yEnd - yStart), 0, 1);
  // Cubic bezier: -25.6 (bottom) -> -21.95 (mid waist) -> -25.6 (top peak)
  const p0 = -25.6;
  const p1 = -21.35;
  const p2 = -20.55;
  const p3 = -25.75;
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

/**
 * Width of the dark charcoal concave crescent shear-wall band peeking out
 * along the right (+X) side outside the glowing champagne blade edge.
 */
export function rightCrescentWidth(y: number): number {
  const t = THREE.MathUtils.clamp(
    (y - TOWER_DATUM.Y_CLUB_TOP) / (TOWER_DATUM.Y_ROOF_RIGHT - TOWER_DATUM.Y_CLUB_TOP),
    0,
    1
  );
  // Sleeker at base/top, fuller architectural curve through mid-height waist
  return 0.72 + Math.sin(t * Math.PI) * 1.15;
}

/**
 * Gently rising roofline elevation Y as X progresses from the lower left peak
 * up to the taller right peak, matching the exact tilted silhouette in Image 5.
 */
export function towerRoofYAtX(x: number): number {
  const xL = towerLeftOuterX(TOWER_DATUM.Y_ROOF_LEFT);
  const xR = towerRightCurveX(TOWER_DATUM.Y_ROOF_RIGHT);
  const t = THREE.MathUtils.clamp((x - xL) / (xR - xL), 0, 1);
  // Slight gentle concave dip near center-left rising steeply into taller right corner peak
  const linear = THREE.MathUtils.lerp(TOWER_DATUM.Y_ROOF_LEFT, TOWER_DATUM.Y_ROOF_RIGHT, t);
  const gentleSag = Math.sin(t * Math.PI) * -0.85;
  return linear + gentleSag;
}

/**
 * Builds an extruded solid shape strictly bounded between two sampled XY curves
 * (`leftPts` and `rightPts`) — ideal for variable-width sculptural concrete cheek walls
 * and dark concave crescent shear panels.
 */
export function createBandBetweenCurves(
  leftPts: Array<[number, number]>,
  rightPts: Array<[number, number]>,
  depthZ: number,
  bevel = false
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < leftPts.length; i++) {
    const [x, y] = leftPts[i];
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = rightPts.length - 1; i >= 0; i--) {
    const [x, y] = rightPts[i];
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.12 : 0,
    bevelSize: bevel ? 0.06 : 0,
    bevelSegments: bevel ? 2 : 0,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depthZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an extruded 2D ribbon/fin along a sampled curve with thickness in Z.
 */
export function createSweptFinGeometry(
  pointsXY: Array<[number, number]>,
  width: number,
  depthZ: number,
  sideSign: 1 | -1
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < pointsXY.length; i++) {
    const [x, y] = pointsXY[i];
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = pointsXY.length - 1; i >= 0; i--) {
    const [x, y] = pointsXY[i];
    shape.lineTo(x + sideSign * width, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthZ,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.07,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depthZ / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a clean flat box positioned so its bottom rests at y=0 in local space.
 */
export function createGroundedBox(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}
