import { WebAudioBus } from '../../systems/WebAudioBus';
import type { SongStep } from './songs';

// Leave headroom when several keys ring together during a swipe.
const curve = Float32Array.from({ length: 2049 }, (_, i) =>
  .84 * Math.tanh((i / 1024 - 1) * 4 / .84));

export class MusicSynth {
  private input?: GainNode;
  private limiter?: WaveShaperNode;

  play(step: SongStep, volume = 1) {
    const source = WebAudioBus.concertSource();
    if (!source || volume <= 0) return;
    const { context, noise, frequencies } = source;
    if (!this.input) {
      this.input = context.createGain();
      this.input.gain.value = .25;
      this.limiter = context.createWaveShaper();
      this.limiter.curve = curve;
      this.input.connect(this.limiter).connect(source.output);
    }

    const input = this.input;
    const level = volume * (step === 'drum' ? .55 : step === 'tambourine' ? 1 : .66);
    const time = context.currentTime;
    // A short attack followed by a distinct body and a softer ringing tail.
    const envelope = (peak: number, body: number, length: number, delay = 0) => {
      const gain = context.createGain();
      const start = time + delay;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak * level, start + .004);
      gain.gain.exponentialRampToValueAtTime(peak * level * .35, start + body);
      gain.gain.exponentialRampToValueAtTime(.0001, start + length);
      gain.connect(input);
      return gain;
    };
    const tone = (hz: number, level: number, body: number, length: number, endHz = hz) => {
      const osc = context.createOscillator();
      osc.frequency.setValueAtTime(hz, time);
      if (endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, time + body);
      osc.connect(envelope(level, body, length));
      osc.start(time);
      osc.stop(time + length);
    };
    const tap = (hz: number, level: number, delay: number, length: number) => {
      const src = context.createBufferSource();
      src.buffer = noise;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = hz;
      band.Q.value = .72;
      src.connect(band).connect(envelope(level, length * .36, length, delay));
      src.start(time + delay);
      src.stop(time + delay + length);
    };

    if (step === 'drum') {
      // The higher skin resonance carries the beat on a phone speaker.
      tone(218, .57, .139, .46, 99);
      tone(420, .35, .106, .29, 238);
      tap(1220, .42, 0, .088);
    } else if (step === 'tambourine') {
      // A pair of short shakes, with metal discs ringing between them.
      tap(2450, .67, 0, .19);
      tap(3950, .5, .065, .16);
      tone(1290, .1, .085, .28);
      tone(1860, .12, .078, .25);
      tone(2535, .08, .079, .25);
    } else {
      const hz = frequencies[step];
      tone(hz, .39, .193, .81);
      tone(hz * 2, .18, .134, .53);
      tone(hz * 4.02, .11, .07, .32);
      tone(hz * 3.01, .047, .09, .43);
      tap(1720, .12, 0, .038);
    }
  }

  stop() {
    this.limiter?.disconnect();
    this.input?.disconnect();
    this.input = this.limiter = undefined;
  }
}
