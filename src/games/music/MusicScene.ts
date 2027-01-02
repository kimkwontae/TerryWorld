import { Voice } from '../../systems/Voice';
import { stageGameReward } from '../../systems/RewardManager';
import { gameText } from '../../ui/gameText';
import { UI, FONT } from '../../ui/theme';
import Phaser from 'phaser';
import { BaseGameScene } from '../BaseGameScene';
import { SCENE_KEYS } from '../../game/events';
import { applyViewportCamera, VIEW } from '../../game/viewport';
import { setBackdrop } from '../../game/backdrop';
import { AudioManager } from '../../systems/AudioManager';
import { SaveManager } from '../../systems/SaveManager';
import { WebAudioBus } from '../../systems/WebAudioBus';
import { PASTEL } from '../../ui/isometric';
import { drawToyPanel } from '../../ui/toyPanel';
import { Button } from '../../ui/Button';
import { MusicSynth } from './MusicSynth';
import { BandStage } from './BandStage';
import { Score } from './Score';
import { Recording, type Strike } from './performance';
import { SONGS, type SongStep } from './songs';

export class MusicScene extends BaseGameScene {
  protected readonly toySet = 'scene-music';
  private readonly synth = new MusicSynth();
  private readonly recording = new Recording();
  private band!: BandStage;
  private score!: Score;
  private prompt!: Phaser.GameObjects.Text;
  private freeButton!: Button;
  private clearButton!: Button;
  private listenButton!: Button;
  private soundButton!: Button;
  private preview?: Phaser.Time.TimerEvent;
  private replay: Phaser.Time.TimerEvent[] = [];
  private songbookPanel: Phaser.GameObjects.Container | null = null;
  private completionPanel: Phaser.GameObjects.Container | null = null;
  private songIndex = 0;
  private songStep = 0;
  private songMode = true;
  private songPaused = false;
  private completedSongs: boolean[] = [];
  private completed = false;

  constructor() {
    super('MusicScene');
  }

  create(): void {
    AudioManager.stopMusic();
    WebAudioBus.resume();
    applyViewportCamera(this);
    setBackdrop(this, 0xd9fbe7, 0xfff8ee);
    this.setupCommonUi('연주회');
    this.songbookPanel = null;
    this.completionPanel = null;
    this.completedSongs = SONGS.map(() => false);
    this.completed = false;
    this.band = new BandStage(this, step => this.strike(step));
    this.score = new Score(this);
    this.add.graphics().fillStyle(0xfffdf4, .96).fillRoundedRect(371, 281, 538, 48, 24).setDepth(40);
    this.prompt = gameText(this, 640, 305, '', { fontSize: 26, color: '#14507a' })
      .setOrigin(.5).setDepth(41).fitTo(510, 42);

    const tool = (x: number, y: number, label: string, action: () => void, fill = 0xffffff) =>
      new Button(this, x, y, 216, UI.toolHeight, label, action, {
        fill, strokeWidth: 3, strokeColor: 0xfff9eb, textColor: '#15466b',
      }).setDepth(100);
    tool(154, 156, '다른 노래', () => this.openSongbookPanel());
    this.freeButton = tool(1126, 156, '자유 연주', () => {
      if (this.blocked) return;
      this.stopPlayback();
      this.songMode = !this.songMode;
      this.enterMode();
    }, 0xa5f4e1);
    this.clearButton = tool(154, 238, '새 연주', () => {
      if (this.blocked) return;
      this.stopPlayback();
      this.recording.clear();
      this.refresh();
    });
    this.listenButton = tool(1060, 650, '들어 보기', () => this.togglePlayback(), 0xffdb83);
    this.soundButton = tool(1126, 238, '소리 켜기', () => {
      if (this.blocked) return;
      const levels = SaveManager.getSettings().levels;
      const restored = { ...levels, sfx: levels.sfx || .6 };
      SaveManager.setSettings({ sfx: true, levels: restored });
      AudioManager.setLevels(restored);
      AudioManager.setSfxMuted(false);
      WebAudioBus.unlock();
      this.synth.play(3);
      this.refresh();
    }, 0xffdb83);

    const { PAUSE, RESUME, SHUTDOWN } = Phaser.Scenes.Events;
    this.events.on(PAUSE, this.stopPlayback, this);
    this.events.on(RESUME, this.refresh, this);
    this.events.once(SHUTDOWN, () => {
      this.events.off(PAUSE, this.stopPlayback, this);
      this.events.off(RESUME, this.refresh, this);
      this.stopPlayback();
      this.recording.clear();
    });
    this.startSong(0);
  }

  private get blocked() {
    return this.completed || this.songPaused || !!this.songbookPanel;
  }

  private startSong(index: number) {
    this.stopPlayback();
    this.closeCompletionPanel();
    this.closeSongbookPanel();
    this.songMode = true;
    this.songPaused = false;
    this.songIndex = index;
    this.songStep = 0;
    this.enterMode();
  }

  private enterMode() {
    this.freeButton.setLabel(this.songMode ? '자유 연주' : '노래 따라 하기');
    if (this.songMode) Voice.speak('반짝이는 곳을 톡 눌러 봐.');
    else Voice.speakId('music-free-play');
    this.refresh();
  }

  private drawScore(index?: number) {
    const song = SONGS[this.songIndex];
    const steps = this.songMode ? song.steps : this.recording.strikes.map(hit => hit.step);
    const cursor = index ?? (this.songMode ? this.songStep : steps.length);
    this.score.display(this.songMode ? song.title : '자유 연주', this.completedSongs, steps, cursor);
    const rainbow = this.songMode && song.id === 'rainbow-song';
    this.band.showRainbow(rainbow ? (index === undefined ? cursor : cursor + 1) / steps.length : 0);
  }

  private refresh() {
    if (this.blocked) return;
    const sound = SaveManager.getSettings().sfx;
    const recorded = this.recording.strikes.length > 0;
    this.soundButton.setVisible(!sound);
    this.clearButton.setVisible(!this.songMode && recorded);
    this.listenButton.setEnabled(sound && (this.songMode || recorded));
    this.listenButton.setLabel(this.songMode ? '들어 보기' : '내 연주 듣기');
    this.drawScore();
    this.preview?.remove();
    if (!this.songMode) {
      this.band.highlight();
      this.prompt.setText(recorded ? '건반을 옆으로 쓸어 봐!' : '동물 친구도 눌러 봐!');
      return;
    }
    const target = SONGS[this.songIndex].steps[this.songStep];
    this.band.highlight(target);
    this.prompt.setText(this.songStep ? '잘했어요! 다음 음을 눌러요' : '빛나는 곳을 눌러요!');
    this.preview = this.time.delayedCall(2600, () => {
      this.band.hint();
      this.synth.play(target, .45);
    });
  }

  private strike(step: SongStep) {
    if (this.blocked) return;
    if (this.replay.length) this.stopPlayback();
    this.synth.play(step);
    this.band.play(step, this.songMode ? SONGS[this.songIndex].id : undefined);
    if (!this.songMode) {
      this.recording.record(step, this.time.now);
      this.refresh();
      return;
    }

    const song = SONGS[this.songIndex];
    if (step !== song.steps[this.songStep]) {
      this.refresh();
      this.prompt.setText('빛나는 곳을 눌러요!');
      this.band.hint();
      return;
    }
    this.songStep++;
    if (this.songStep < song.steps.length) {
      this.refresh();
      return;
    }
    this.band.cancelSwipe();
    this.songPaused = true;
    this.completedSongs[this.songIndex] = true;
    if (this.completedSongs.every(Boolean)) stageGameReward('music');
    this.preview?.remove();
    this.band.highlight();
    this.drawScore();
    this.prompt.setText('곡을 완성했어요!');
    this.spawnCelebrationStars();
    this.time.delayedCall(480, () => {
      AudioManager.sfx('happy');
      this.showCompletionPanel();
    });
  }

  private stopPlayback() {
    this.band.cancelSwipe();
    this.preview?.remove();
    this.preview = undefined;
    this.replay.forEach(event => event.remove());
    this.replay = [];
    this.synth.stop();
  }

  private togglePlayback() {
    if (this.blocked) return;
    if (this.replay.length) {
      this.stopPlayback();
      this.refresh();
      return;
    }
    const hits: Strike[] = this.songMode
      ? SONGS[this.songIndex].steps.map((step, i) => ({ step, at: i * 400 }))
      : this.recording.strikes.slice();
    if (!hits.length) return;
    this.stopPlayback();
    Voice.stop();
    this.listenButton.setLabel('멈추기');
    this.prompt.setText(this.songMode ? '동물 친구들의 연주를 들어 봐!' : '내 연주를 들어 봐!');
    this.replay = hits.map(({ step, at }, i) => this.time.delayedCall(at, () => {
      this.band.highlight(step);
      this.drawScore(i);
      this.band.play(step, this.songMode ? SONGS[this.songIndex].id : undefined);
      this.synth.play(step);
    }));
    this.replay.push(this.time.delayedCall(hits[hits.length - 1].at + 650, () => {
      this.replay = [];
      this.refresh();
    }));
  }

  private openSongbookPanel(): void {
    if (this.songbookPanel || this.songPaused || this.completed) {
      return;
    }
    this.stopPlayback();
    this.band.highlight();
    AudioManager.sfx('click');
    const panel = this.add.container(0, 0).setDepth(2000);
    Voice.speakId('start-music');
    const overlay = this.add
      .rectangle(640, 360, VIEW.width, VIEW.height, 0x0f172a, 0.35)
      .setInteractive();
    overlay.on('pointerdown', () => this.dismissSongbook());
    const card = this.add.container(640, 360);
    const bg = this.add.graphics();
    drawToyPanel(bg, -430, -274, 860, 548, 36, PASTEL.cream);
    bg.lineStyle(5, 0xbfe3f7, 0.9);
    bg.strokeRoundedRect(-418, -262, 836, 524, 26);
    const title = gameText(this, 0, -211, '노래를 골라요!', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);
    card.add([bg, title]);

    SONGS.forEach((song, index) => {
      const songCard = this.add.container((index - 1) * 266, -12);
      const cg = this.add.graphics();
      cg.fillStyle(0xffffff, 0.95);
      cg.fillRoundedRect(-116, -130, 232, 260, 24);
      cg.lineStyle(4, song.color, 0.65);
      cg.strokeRoundedRect(-116, -130, 232, 260, 24);
      cg.fillStyle(song.color, 0.16);
      cg.fillRoundedRect(-104, -118, 208, 58, 18);
      const cover = this.add
        .image(0, -90, song.texture).setDisplaySize(56, 56)
        .setOrigin(0.5);
      const name = gameText(this, 0, -8, song.title, {
          fontFamily: FONT,
          fontSize: '22px',
          color: '#14507a',
          align: 'center',
          wordWrap: { width: 196 },
        })
        .setOrigin(0.5);
      const info = gameText(this, 0,
          66,
          this.completedSongs[index] ? '완료' : `${song.steps.length}개 음`,
          {
            fontFamily: FONT,
            fontSize: '18px',
            color: this.completedSongs[index] ? '#15803d' : '#64748b',
          },
        )
        .setOrigin(0.5);
      const hit = this.add
        .rectangle(0, 0, 232, 260, 0xffffff, 0)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        AudioManager.sfx('click');
        this.startSong(index);
      });
      songCard.add([cg, cover, name, info, hit]);
      card.add(songCard);
    });

    const closeButton = new Button(
      this,
      640,
      556,
      UI.actionWidth,
      UI.actionHeight,
      '닫기',
      () => this.dismissSongbook(),
      {
        fill: 0xb9daf8,
        hoverFill: 0xd9ecfc,
        textColor: '#1e3a8a',
        fontSize: UI.action,
        strokeColor: 0x93c5fd,
        strokeWidth: 2,
        radius: 20,
      },
    );
    panel.add([overlay, card, closeButton]);
    this.songbookPanel = panel;
  }

  private closeSongbookPanel(): void {
    this.songbookPanel?.destroy(true);
    this.songbookPanel = null;
  }

  private dismissSongbook() {
    this.closeSongbookPanel();
    this.refresh();
  }

  private showCompletionPanel(): void {
    this.closeCompletionPanel();
    const allDone = this.completedSongs.every(Boolean);
    const song = SONGS[this.songIndex];
    const panel = this.add.container(640, 370).setDepth(1500);
    const bg = this.add.graphics();
    drawToyPanel(bg, -340, -154, 680, 308, 36, PASTEL.cream);
    bg.lineStyle(5, allDone ? 0xfacc15 : 0x86efac, 0.65);
    bg.strokeRoundedRect(-328, -142, 656, 284, 24);
    const title = gameText(this, 0, -93, allDone ? '연주회 완성!' : '곡 완성!', {
        fontFamily: FONT,
        fontSize: UI.title,
        color: '#14507a',
      })
      .setOrigin(0.5);
    const subtitle = gameText(this, 0, -29, song.title, {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#2f6f95',
      })
      .setOrigin(0.5);
    const nextButton = new Button(
      this,
      0,
      61,
      UI.actionWidth,
      UI.actionHeight,
      allDone ? '연주회 마치기' : '다음 곡',
      () => this.handleCompletionNext(),
      {
        fill: allDone ? 0xffe2a0 : 0xa9e3bd,
        hoverFill: allDone ? 0xfff0c8 : 0xcdf2d8,
        textColor: allDone ? '#78350f' : '#14532d',
        fontSize: UI.action,
        strokeColor: allDone ? 0xd9a94f : 0x6fae86,
        strokeWidth: 3,
        radius: 20,
      },
    );
    const overlay = this.add.rectangle(0, -10, VIEW.width, VIEW.height, 0x18224a, .3).setInteractive();
    panel.add([overlay, bg, title, subtitle, nextButton]);
    this.completionPanel = panel;
  }

  private closeCompletionPanel(): void {
    this.completionPanel?.destroy(true);
    this.completionPanel = null;
  }

  private handleCompletionNext(): void {
    if (!this.completedSongs.every(Boolean)) {
      const next = this.findNextIncompleteSong(this.songIndex + 1);
      this.startSong(next);
    } else {
      this.finishConcert();
    }
  }

  private findNextIncompleteSong(start: number): number {
    for (let offset = 0; offset < SONGS.length; offset += 1) {
      const index = (start + offset) % SONGS.length;
      if (!this.completedSongs[index]) {
        return index;
      }
    }
    return this.songIndex;
  }

  private spawnCelebrationStars(): void {
    for (let index = 0; index < 12; index += 1) {
      const size = Phaser.Math.Between(24, 40);
      const star = this.add
        .image(
          640 + Phaser.Math.Between(-240, 240),
          320 + Phaser.Math.Between(-80, 60),
          'star',
        )
        .setDisplaySize(size, size)
        .setTint([0xffd166, 0xf472b6, 0x60a5fa, 0x4ade80][index % 4])
        .setDepth(1800);
      this.tweens.add({
        targets: star,
        y: star.y - Phaser.Math.Between(70, 150),
        x: star.x + Phaser.Math.Between(-60, 60),
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        scale: 18 / star.width,
        duration: Phaser.Math.Between(700, 1100),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private finishConcert(): void {
    if (this.completed) {
      return;
    }
    this.completed = true;
    this.stopPlayback();
    this.closeCompletionPanel();
    this.closeSongbookPanel();
    AudioManager.sfx('success');
    this.time.delayedCall(500, () => {
      Voice.keepForSceneChange();
      this.scene.start(SCENE_KEYS.RESULT, {
        gameId: 'music',
        title: '연주회',
        message: '동물 오케스트라와 함께 멋진 연주회를 열었어요!',
        emoji: '🎵',
        accent: 0x10b981,
      });
    });
  }
}
