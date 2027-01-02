import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AudioManager as mixer } from '../src/systems/AudioManager.ts';
import { normalizeSave } from '../src/systems/saveData.ts';

test('migrate older sound settings and clamp invalid channel values', () => {
  const muted = normalizeSave({ settings: { sfx: false } }).settings;
  assert.equal(muted.levels.ambience, 0);
  assert.equal(muted.voice, false);
  const settings = normalizeSave({ settings: {
    levels: { music: 5, voice: .4, ambience: -1, sfx: 'on' },
  } }).settings;
  assert.deepEqual(settings.levels, { music: 1, voice: .4, ambience: 0, sfx: 1 });
  assert.deepEqual(normalizeSave({ settings }).settings, settings);
});

test('all declared clips are packaged as Ogg', () => {
  const code = readFileSync('src/systems/AudioManager.ts', 'utf8');
  for (const [dir, type] of [['sfx', 'SfxName'], ['ambience', 'Ambience']]) {
    const names = code.split('type ' + type + ' =')[1].split(';')[0];
    const expected = [...names.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1] + '.ogg');
    if (dir === 'sfx') expected.push('coaster.ogg');
    const root = 'public/assets/audio/' + dir;
    assert.deepEqual(readdirSync(root).sort(), expected.sort());
    for (const name of expected) {
      assert.equal(readFileSync(root + '/' + name).toString('ascii', 0, 4), 'OggS');
    }
  }
});

test('ambience, effects and voice levels are independent across scene changes', async () => {
  const clips = [];
  globalThis.document = { hidden: false };
  globalThis.Audio = class {
    paused = true;
    constructor(src) { this.src = src; clips.push(this); }
    async play() { this.paused = false; }
    pause() { this.paused = true; }
  };
  try {
    const { settings } = normalizeSave({});
    mixer.init(settings);
    mixer.playMusic('park');
    mixer.layer('town', .25);
    const town = clips.find(a => a.src.includes('town'));
    assert.ok(town.paused);
    await mixer.unlock();
    assert.equal(town.volume, .25);
    const tap = mixer.sfx('wood');
    assert.ok(tap && !tap.paused);
    assert.equal(mixer.sfx('wood'), undefined);
    const old = tap.volume;
    mixer.setNarrating(true);
    assert.ok(tap.volume < old && town.volume < .25);
    mixer.setNarrating(false);
    mixer.setLevels({ ...settings.levels, ambience: .4, voice: .6 });
    assert.equal(mixer.voiceLevel, .6);
    assert.equal(town.volume, .1);
    mixer.setPaused(true);
    mixer.setBackground(true);
    mixer.setBackground(false);
    assert.ok(town.paused && tap.paused);
    mixer.setPaused(false);
    assert.ok(!town.paused && tap.paused);
    mixer.leaveScene();
    await mixer.unlock();
    assert.ok(town.paused);
  } finally {
    mixer.stopMusic();
    delete globalThis.Audio;
    delete globalThis.document;
  }
});
