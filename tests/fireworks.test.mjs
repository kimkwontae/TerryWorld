import test from 'node:test';
import assert from 'node:assert/strict';
import { FireworkShow, capacity } from '../src/games/attractions/fireworks.ts';
import { AudioManager } from '../src/systems/AudioManager.ts';

test('fireworks launch in pairs and use a bounded number of sparks at all frame rates', () => {
  for (const fps of [15, 30, 60, 120]) {
    const show = new FireworkShow();
    const sounds = [];
    let points = 0, max = 0;
    const spark = (x, y, z, size, color, alpha) => {
      points++;
      if (!Number.isFinite(x+y+z) || size <= 0 || !color || alpha < 0 || alpha > 1)
        assert.fail('invalid spark');
    };
    const burst = s => sounds.push(s.index);
    for (let n = 0; n < 14 * fps; n++) {
      points = 0;
      show.update(1 / fps, () => true, burst, spark);
      max = Math.max(points, max);
    }
    assert.ok(max > 300 && max <= capacity);
    assert.deepEqual(sounds, [0,1,2,3,4,5,6,7]);
  }
});

test('rejected launches never explode and paused shells keep their positions', () => {
  const show = new FireworkShow();
  const events = [];
  const boom = s => events.push(s.index);
  const launch = s => s.index !== 0;
  const points = [];
  const draw = (x, y, z) => points.push([x, y, z]);
  for (let i = 0; i < 36; i++) show.update(.05, launch, boom, () => {});
  show.update(0, launch, boom, draw);
  const saved = points.splice(0);
  assert.ok(saved.length);
  show.update(0, launch, boom, draw);
  assert.deepEqual(points, saved);
  assert.deepEqual(events, [1]);
});

test('rider reactions lower music, yield to spoken hints and restore levels on mute', () => {
  const clips = [];
  globalThis.document = { hidden: false };
  globalThis.Audio = class {
    constructor(src) { this.src = src; clips.push(this); }
    async play() { this.paused = false; this.onplaying?.(); }
    pause() { this.paused = true; this.onpause?.(); }
  };
  try {
    AudioManager.playMusic('bumper');
    const music = clips[0];
    const normal = music.volume;
    const ride = AudioManager.sfx('coaster-drop');
    assert.ok(ride.volume > .7 && music.volume < normal);
    const quieter = music.volume;
    AudioManager.setNarrating(true);
    assert.ok(ride.volume < .3 && music.volume < quieter);
    AudioManager.setNarrating(false);
    assert.equal(music.volume, quieter);
    AudioManager.setSfxMuted(true);
    assert.equal(music.volume, normal);
    assert.equal(AudioManager.sfx('firework'), undefined);
    assert.equal(AudioManager.sfx('coaster-loop'), undefined);
  } finally {
    AudioManager.stopMusic();
    AudioManager.setSfxMuted(false);
    delete globalThis.document;
    delete globalThis.Audio;
  }
});

test('map fireworks clear at dawn and restart from the launch trail the next night', () => {
  const show = new FireworkShow(.068);
  const sounds = [];
  let sparks = 0, trails = 0;
  function advance(t) {
    show.update(t, () => true, shell => sounds.push(shell.index), (_x, _y, _z, _size, _color, _alpha, tail) => {
      sparks++;
      if (tail) trails++;
    });
  }
  for (let i = 0; i < 24; i++) advance(.05);
  assert.deepEqual(sounds, [0]);
  assert.ok(trails > 0);
  show.reset();
  sparks = 0;
  advance(.05);
  assert.equal(sparks, 0);
  for (let i = 0; i < 18; i++) advance(.05);
  assert.deepEqual(sounds, [0, 0]);
});
