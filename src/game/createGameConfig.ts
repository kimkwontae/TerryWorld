import Phaser from 'phaser';
import { AnimalFarmScene } from '../games/animal-farm/AnimalFarmScene';
import { BackdropScene } from './backdrop';
import { AquariumScene } from '../games/aquarium/AquariumScene';
import { BumperCarsScene } from '../games/bumper-cars/BumperCarsScene';
import { TrainTravelScene } from '../games/train-travel/TrainTravelScene';
import { BootScene } from '../scenes/BootScene';
import { ClawMachineScene } from '../games/claw-machine/ClawMachineScene';
import { CreditsScene } from '../scenes/CreditsScene';
import { ParkScene } from '../scenes/ParkScene';
import { PauseScene } from '../scenes/PauseScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { ResultScene } from '../scenes/ResultScene';
import { SettingsScene } from '../scenes/SettingsScene';
import { VIEW } from './viewport';

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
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
    },
    input: {
      activePointers: 2,
    },
    render: {
      antialias: true,
      roundPixels: false,
    },
    scene: [
      BackdropScene,
      BootScene,
      PreloadScene,
      ParkScene,
      AnimalFarmScene,
      AquariumScene,
      BumperCarsScene,
      TrainTravelScene,
      ClawMachineScene,
      ResultScene,
      PauseScene,
      SettingsScene,
      CreditsScene,
    ],
  };
}
