import { AnimalFarmScene } from '../games/animal-farm/AnimalFarmScene';
import { AquariumScene } from '../games/aquarium/AquariumScene';
import { BumperCars3DScene } from '../games/bumper-cars-3d/BumperCars3DScene';
import { TrainTravelScene } from '../games/train-travel/TrainTravelScene';
import { ClawMachineScene } from '../games/claw-machine/ClawMachineScene';
import { CookingScene } from '../games/cooking/CookingScene';
import { BlockStackScene } from '../games/blocks/BlockStackScene';
import { DrawingScene } from '../games/drawing/DrawingScene';
import { MusicScene } from '../games/music/MusicScene';
import { AnimalHospitalScene } from '../games/animal-hospital/AnimalHospitalScene';
import { MartScene } from '../games/mart/MartScene';
import { GardenScene } from '../games/garden/GardenScene';
import { FireScene } from '../games/fire/FireScene';
import { IceCreamScene } from '../games/attractions/IceCreamScene';
import { DuckBoatScene } from '../games/attractions/DuckBoatScene';
import { CarouselScene } from '../games/attractions/CarouselScene';
import { PoliceScene } from '../games/police/PoliceScene';
import { CoasterScene } from '../games/coaster/CoasterScene';
import { WheelScene } from '../games/wheel/WheelScene';

/** One scene registry: keys must match MiniGameDefinition.sceneKey. */
export const GAME_SCENES = {
  AnimalFarmScene,
  AquariumScene,
  BumperCars3DScene,
  TrainTravelScene,
  ClawMachineScene,
  CookingScene,
  BlockStackScene,
  DrawingScene,
  MusicScene,
  AnimalHospitalScene,
  MartScene,
  GardenScene,
  FireScene,
  IceCreamScene,
  DuckBoatScene,
  CarouselScene,
  PoliceScene,
  CoasterScene,
  WheelScene,
} as const;
