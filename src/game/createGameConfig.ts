import { CarouselScene } from '../games/attractions/CarouselScene';
import { DuckBoatScene } from '../games/attractions/DuckBoatScene';
import { IceCreamScene } from '../games/attractions/IceCreamScene';
import { FireScene } from '../games/fire/FireScene';
import { GardenScene } from '../games/garden/GardenScene';
import Phaser from 'phaser';
import { AnimalFarmScene } from '../games/animal-farm/AnimalFarmScene';
import { BackdropScene } from './backdrop';
import { AquariumScene } from '../games/aquarium/AquariumScene';
import { BumperCars3DScene } from '../games/bumper-cars-3d/BumperCars3DScene';
import { TrainTravelScene } from '../games/train-travel/TrainTravelScene';
import { BootScene } from '../scenes/BootScene';
import { ClawMachineScene } from '../games/claw-machine/ClawMachineScene';
import { CookingScene } from '../games/cooking/CookingScene';
import { BlockStackScene } from '../games/blocks/BlockStackScene';
import { DrawingScene } from '../games/drawing/DrawingScene';
import { MusicScene } from '../games/music/MusicScene';
import { MartScene } from '../games/mart/MartScene';
import { AnimalHospitalScene } from '../games/animal-hospital/AnimalHospitalScene';
import { CreditsScene } from '../scenes/CreditsScene';
import { OpeningScene } from '../scenes/OpeningScene';
import { ParkScene } from '../scenes/ParkScene';
import { PauseScene } from '../scenes/PauseScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { ResultScene } from '../scenes/ResultScene';
import { SettingsScene } from '../scenes/SettingsScene';
import { VIEW } from './viewport';
import { getPerformanceProfile } from '../systems/PerformanceProfile';

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  const perf = getPerformanceProfile();
  return {
    type: Phaser.AUTO,
    parent,
    width: VIEW.width,
    height: VIEW.height,
    transparent: true,
    backgroundColor: 'rgba(0,0,0,0)',
    scale: {
      mode: Phaser.Scale.ENVELOP,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIEW.width,
      height: VIEW.height,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
      matter: {
        gravity: { x: 0, y: 1 },
        debug: false,
        enableSleeping: true,
      },
    },
    input: {
      activePointers: 2,
    },
    fps: {
      target: perf.targetFps,
      limit: perf.fpsLimit,
      smoothStep: true,
    },
    render: {
      antialias: perf.antialias,
      antialiasGL: perf.antialias,
      roundPixels: false,
      powerPreference: perf.lowPower ? 'default' : 'high-performance',
    },
    scene: [
      BackdropScene,
      BootScene,
      PreloadScene,
      OpeningScene,
      ParkScene,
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
      ResultScene,
      PauseScene,
      SettingsScene,
      CreditsScene,
    ],
  };
}
