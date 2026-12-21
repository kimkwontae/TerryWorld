// Window centers match the side elevation in tools/assetgen/toy/rides.py.
export interface TrainCarWindow {
  nx: number;
  ny: number;
  nw: number;
  nh: number;
}

export const TRAIN_CAR_DISPLAY = { width: 280, height: 152 } as const;
export const TRAIN_CAR_LEFTS = [-780, -550, -320, -90] as const;
export const TRAIN_CAR_KEYS = [
  'train-car-yellow',
  'train-car-pink',
  'train-car-green',
  'train-car-blue',
] as const;

export const TRAIN_CAR_WINDOWS: TrainCarWindow[] = [
  { nx: 0.2656, ny: 0.4353, nw: 0.1797, nh: 0.3525 },
  { nx: 0.5000, ny: 0.4353, nw: 0.1797, nh: 0.3525 },
  { nx: 0.7344, ny: 0.4353, nw: 0.1797, nh: 0.3525 },
];
