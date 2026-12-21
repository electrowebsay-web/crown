export type TowerId = 'A' | 'B';
export type FloorTier = 'garden' | 'clubhouse' | 'signature' | 'penthouse';

export interface FloorInfo {
  tower: TowerId;
  towerLabel: string;
  floorNumber: number;
  code: string;
  tier: FloorTier;
  unitType: string;
  areaSqFt: number;
  yBottom: number;
  yTop: number;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
}

export const MIN_FLOOR_NUMBER = 1;
export const MAX_FLOOR_NUMBER = 31;

export function buildFloorInfo(
  tower: TowerId,
  floorNumber: number,
  yBottom: number,
  yTop: number
): FloorInfo {
  const towerLabel = tower === 'A' ? 'Tower A (Front)' : 'Tower B (Rear)';
  const padded = String(floorNumber).padStart(2, '0');

  if (floorNumber === 9) {
    return {
      tower,
      towerLabel,
      floorNumber,
      code: `${tower}-CLB`,
      tier: 'clubhouse',
      unitType: 'Double-Height Sky Clubhouse',
      areaSqFt: 4200,
      yBottom,
      yTop,
      bedrooms: 0,
      bathrooms: 2,
      balconies: 2,
    };
  }

  if (floorNumber >= 28) {
    return {
      tower,
      towerLabel,
      floorNumber,
      code: `${tower}-${padded}01`,
      tier: 'penthouse',
      unitType: '4 BHK Sky Penthouse',
      areaSqFt: 2950 + (floorNumber - 28) * 60,
      yBottom,
      yTop,
      bedrooms: 4,
      bathrooms: 4,
      balconies: 3,
    };
  }

  if (floorNumber >= 10) {
    return {
      tower,
      towerLabel,
      floorNumber,
      code: `${tower}-${padded}01`,
      tier: 'signature',
      unitType: '3 BHK Signature Residence',
      areaSqFt: 1840 + (floorNumber - 10) * 10,
      yBottom,
      yTop,
      bedrooms: 3,
      bathrooms: 3,
      balconies: 2,
    };
  }

  return {
    tower,
    towerLabel,
    floorNumber,
    code: `${tower}-${padded}01`,
    tier: 'garden',
    unitType: '3 BHK Garden Residence',
    areaSqFt: 1720 + (floorNumber - 1) * 8,
    yBottom,
    yTop,
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
  };
}
