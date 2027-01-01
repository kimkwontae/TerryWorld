import Phaser from 'phaser';
import { BackdropScene } from './backdrop';
import { BootScene } from '../scenes/BootScene';
import { CreditsScene } from '../scenes/CreditsScene';
import { OpeningScene } from '../scenes/OpeningScene';
import { ParkScene } from '../scenes/ParkScene';
import { PauseScene } from '../scenes/PauseScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { ParentsScene } from '../scenes/ParentsScene';
import { ResultScene } from '../scenes/ResultScene';
import { SettingsScene } from '../scenes/SettingsScene';
import { VIEW } from './viewport';
import { getPerformanceProfile } from '../systems/PerformanceProfile';
import { GAME_SCENES } from './gameScenes';
import { MINI_GAMES } from '../data/games';

export function createGameConfig(parent: string): Phaser.Types.Core.GameConfig {
  const perf = getPerformanceProfile();
  for (const game of MINI_GAMES) {
    if (!(game.sceneKey in GAME_SCENES)) {
      throw new Error(`Missing scene for ${game.id}: ${game.sceneKey}`);
    }
  }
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
      ...Object.values(GAME_SCENES),
      ResultScene,
      PauseScene,
      SettingsScene,
      ParentsScene,
      CreditsScene,
    ],
  };
}
