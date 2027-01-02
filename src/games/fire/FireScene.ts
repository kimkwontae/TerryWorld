import { UI } from '../../ui/theme';
import Phaser from 'phaser';
import { PlayScene } from '../PlayScene';
import { AudioManager } from '../../systems/AudioManager';
import { Voice } from '../../systems/Voice';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { VIEW } from '../../game/viewport';
import { Button } from '../../ui/Button';
import { gameText } from '../../ui/gameText';
import { missions } from './route';
import { FlatRescue, type FireView } from './FlatRescue';

const steerHint = '화면을 꾹 누르고 옆으로 움직여 봐.';

export class FireScene extends PlayScene<FireView> {
  private controls!: Phaser.GameObjects.Container;
  private destination!: Phaser.GameObjects.Text;
  private holding = false;

  constructor() { super('FireScene'); }

  create(): void {
    this.holding = false;
    const signals = {
      phase: (mode: FireView['mode']) => this.change(mode),
      bump: () => AudioManager.sfx('bump'),
      out: () => WebAudioBus.sparkle(.54),
    };
    void this.enter('fire', '소방차 출동', async () => {
      const { FireWorld } = await import('../../three/play/FireWorld');
      return () => new FireWorld(this, signals);
    }, () => new FlatRescue(this, signals));
  }

  protected ready(world: FireView) {
    AudioManager.playMusic('train');
    this.add.zone(640, 360, 4096, 4096).setInteractive()
      .on('pointerdown', (p: Phaser.Input.Pointer) => {
        if (this.gesture.active) return;
        const start = p.worldX;
        const move = (x: number, y: number) => {
          if (world.mode === 'drive') {
            world.gas = true;
            world.steer = Phaser.Math.Clamp((x - start) / 132, -1, 1);
          }
          if (world.mode === 'hose') world.aim = { x, y };
        };
        this.holding = true;
        move(p.worldX, p.worldY);
        if (world.mode === 'hose') AudioManager.sfx('hose');
        else if (world.mode === 'drive') AudioManager.sfx('motor');
        this.gesture.begin(p, {
          move: pos => move(pos.x, pos.y),
          release: () => this.resetInput(),
          cancel: () => this.resetInput(),
        });
      });
    this.controls = this.add.container();
    for (const siren of [true, false]) {
      const button = new Button(this, siren ? 128 : 1152, 619, 175, 95, '', () => {
        if (siren) WebAudioBus.siren();
        else if (!WebAudioBus.horn()) AudioManager.sfx('horn');
      }, { fill: siren ? 0xffc6bf : 0xffe193, radius: 43 });
      const g = this.add.graphics();
      if (siren) {
        g.fillStyle(0xf3453d).fillRoundedRect(-23, -37, 46, 36, 16);
        g.fillStyle(0xffebe6).fillRoundedRect(-13, -29, 8, 16, 4);
        g.fillStyle(0x22465f).fillRoundedRect(-30, -7, 60, 10, 5);
      } else {
        g.fillStyle(0xee7538).fillTriangle(-18, -19, 21, -39, 21, 0);
        g.fillStyle(0x385371).fillCircle(-20, -19, 14).fillRoundedRect(15, -40, 10, 43, 4);
      }
      button.add([g, gameText(this, 0, 25, siren ? '사이렌' : '경적', {
        fontSize: UI.tool, color: '#22465f',
      }).setOrigin(.5)]);
      this.controls.add(button);
    }
    this.destination = gameText(this, 640, 637, '', {
      fontSize: UI.body, color: '#14345a', stroke: '#fff7ee', strokeThickness: 7,
    }).setOrigin(.5).fitTo(450);
    this.change('alarm');
  }

  private change(mode: FireView['mode']) {
    const world = this.world!;
    const { title, call } = missions[world.mission];
    this.controls.setVisible(mode === 'alarm' || mode === 'drive');
    this.destination.setVisible(mode === 'drive' || mode === 'alarm');
    switch (mode) {
      case 'alarm':
        WebAudioBus.siren();
        this.say('태리 소방관, 출동!');
        this.destination.setText(title);
        break;
      case 'drive':
        world.gas = this.holding;
        this.destination.setText(title);
        this.say(steerHint, false);
        Voice.follow(call + '\n' + steerHint);
        break;
      case 'park':
        this.gesture.cancel();
        this.say('다 왔다!');
        break;
      case 'hose':
        this.say('불꽃을 꾹 눌러서 물을 뿌려 줘!', false);
        Voice.follow('불꽃을 꾹 눌러서 물을 뿌려 줘!');
        break;
      case 'cheer':
        this.gesture.cancel();
        this.reward('fire', 640, 364);
        this.say('우와, 다 껐다! 고마워, 태리야!');
        WebAudioBus.sparkle();
        break;
      case 'depart':
        this.say('다음은 어디지?');
        WebAudioBus.siren();
        break;
    }
  }

  protected resetInput() {
    this.holding = false;
    if (!this.world) return;
    this.world.gas = false;
    this.world.aim = undefined;
    this.world.steer = 0;
  }

  update(_time: number, delta: number) {
    if (this.destination) this.destination.y = Math.min(700, VIEW.top + VIEW.height - 37);
    this.world?.update(delta);
  }
}
