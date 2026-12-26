// The evening mix: eight bars the page plays itself, note by note, so there is no recording in it. It is worked out once,
// off the page's own thread, and then goes round. XENIO dances to what is really heard: the bars and the bass are measured,
// the beat comes from the clock of the sound. Nobody has asked for sound yet? Then the same beat runs in silence.

import { BANDS, Song } from "../src/agent/song";

const BPM = 108, STEP = 60 / BPM / 4, BARS = 8, LONG = BARS * 16 * STEP, ROUNDS = 2;
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
const CHORDS = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [55, 59, 62, 64, 69]];
const BASS = [33, 29, 36, 31];
const STABS = [0, 3, 6, 11], WALK: [number, number][] = [[0, 0], [3, 0], [6, 12], [8, 0], [11, 7], [14, 12]];
const SONG: [number, number][] = [[0, 76], [3, 79], [6, 81], [10, 79], [16, 76], [19, 74], [22, 72], [28, 74], [32, 76], [35, 79], [38, 84], [42, 83], [48, 79], [51, 81], [54, 79], [58, 74]];

/** Eight bars, as sound. */
function write(): Promise<AudioBuffer> {
  const rate = 44100, a = new OfflineAudioContext(2, Math.ceil(LONG * rate), rate);
  const out = a.createDynamicsCompressor(), duck = a.createGain();
  out.threshold.value = -14;
  out.connect(a.destination);
  duck.connect(out);
  const noise = a.createBuffer(1, rate, rate), grain = noise.getChannelData(0);
  for (let i = 0; i < rate; i++) grain[i] = Math.random() * 2 - 1;
  const gain = (to: AudioNode, at: number, peak: number, up: number, down: number) => {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + up);
    g.gain.exponentialRampToValueAtTime(0.0001, at + up + down);
    g.connect(to);
    return g;
  };
  const tone = (to: AudioNode, kind: OscillatorType, f: number, at: number, len: number, off = 0) => {
    const o = a.createOscillator();
    o.type = kind;
    o.frequency.value = f;
    o.detune.value = off;
    o.connect(to);
    o.start(at);
    o.stop(Math.min(LONG, at + len));
    return o;
  };
  const hiss = (at: number, peak: number, down: number, kind: BiquadFilterType, f: number) => {
    const s = a.createBufferSource(), filter = a.createBiquadFilter();
    s.buffer = noise;
    filter.type = kind;
    filter.frequency.value = f;
    s.connect(filter).connect(gain(out, at, peak, 0.002, down));
    s.start(at, (at * 7.3) % 0.5, down + 0.05);
  };
  const warm = a.createBiquadFilter();
  warm.type = "lowpass";
  warm.Q.value = 1.4;
  warm.frequency.setValueAtTime(700, 0);
  warm.frequency.linearRampToValueAtTime(2600, LONG * 0.5);
  warm.frequency.linearRampToValueAtTime(700, LONG);
  warm.connect(duck);
  const echo = a.createDelay(1), again = a.createGain();
  echo.delayTime.value = STEP * 3;
  again.gain.value = 0.36;
  echo.connect(again).connect(echo);
  again.connect(duck);
  for (let bar = 0; bar < BARS; bar++) {
    const t = bar * 16 * STEP, chord = CHORDS[bar % 4]!;
    for (let s = 0; s < 16; s++) {
      const at = t + s * STEP;
      if (s % 4 === 0) { // the kick; everything soft makes room for it
        const drum = tone(gain(out, at, 0.85, 0.002, 0.3), "sine", 118, at, 0.34);
        drum.frequency.setValueAtTime(118, at);
        drum.frequency.exponentialRampToValueAtTime(44, at + 0.11);
        duck.gain.setValueAtTime(0.42, at);
        duck.gain.linearRampToValueAtTime(1, at + STEP * 2.4);
      }
      if (s % 8 === 4) hiss(at, 0.3, 0.16, "bandpass", 1700);
      hiss(at, s % 4 === 2 ? 0.15 : 0.045, s % 4 === 2 ? 0.13 : 0.035, "highpass", 8200);
    }
    for (const s of STABS) for (const note of chord) for (const off of [-7, 7]) tone(gain(warm, t + s * STEP, 0.05, 0.008, 0.42), "sawtooth", hz(note), t + s * STEP, 0.46, off);
    for (const [s, up] of WALK) tone(gain(duck, t + s * STEP, 0.34, 0.006, 0.26), "triangle", hz(BASS[bar % 4]! + up), t + s * STEP, 0.3);
  }
  for (const [s, note] of SONG) { // it comes in for the second half
    const at = (64 + s) * STEP, g = gain(duck, at, 0.13, 0.004, 0.34);
    g.connect(echo);
    tone(g, "triangle", hz(note), at, 0.4);
    tone(g, "sine", hz(note + 12), at, 0.4);
  }
  return a.startRendering();
}

export class Tune {
  readonly song = new Song();
  on = false;
  /** it can really be heard */
  aloud = false;
  private audio: AudioContext | null = null;
  private meter: AnalyserNode | null = null;
  private out: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private written: Promise<AudioBuffer> | null = null;
  private began = 0;
  private count = -1;
  private readonly bins = new Uint8Array(512);
  private readonly now = new Array<number>(BANDS).fill(0);

  constructor(private readonly ended: () => void) {}

  /** In the click itself: browsers allow sound only from there. */
  unlock(): void {
    this.audio ??= new AudioContext();
    if (!this.meter) {
      this.meter = this.audio.createAnalyser();
      this.meter.fftSize = 1024;
      this.meter.smoothingTimeConstant = 0.55;
      this.meter.connect(this.audio.destination);
    }
    void this.audio.resume();
    this.written ??= write();
  }

  async play(aloud: boolean): Promise<void> {
    this.stop();
    this.on = true;
    this.count = -1;
    this.began = performance.now() / 1000;
    if (!aloud || !this.audio) return;
    this.aloud = true;
    try {
      const sound = await this.written!;
      if (!this.aloud || this.source) return;
      if (this.audio.state !== "running") await new Promise((ok) => setTimeout(ok, 250));
      if (!this.aloud || this.source) return;
      if (this.audio.state !== "running") { this.aloud = false; return; } // the browser gives no sound: then in silence
      const s = this.audio.createBufferSource(), g = this.audio.createGain();
      s.buffer = sound;
      s.loop = true;
      g.gain.value = 0.62;
      s.connect(g).connect(this.meter!);
      this.source = s;
      this.out = g;
      this.began = this.audio.currentTime + 0.04;
      this.count = -1;
      s.start(this.began);
    } catch { this.aloud = false; }
  }

  stop(): void {
    const { source, out, audio } = this;
    this.on = this.aloud = false;
    this.source = this.out = null;
    if (!source || !out || !audio) return;
    out.gain.setTargetAtTime(0, audio.currentTime, 0.12);
    source.stop(audio.currentTime + 0.7);
  }

  /** Beats since it began, or -1: with sound, as late as the loudspeaker is. */
  get beat(): number {
    if (!this.on || (this.aloud && !this.source)) return -1;
    const t = this.source ? this.audio!.currentTime - (this.audio!.outputLatency || 0) : performance.now() / 1000;
    return ((t - this.began) * BPM) / 60;
  }

  /** Every frame: what the figure and the windows feel. */
  tick(): void {
    const beat = this.beat;
    if (beat < 0) return;
    if (this.aloud && beat >= BARS * 4 * ROUNDS) { this.stop(); this.ended(); return; }
    const whole = Math.floor(beat), hit = whole !== this.count, into = beat - whole, { now } = this;
    this.count = whole;
    if (this.source) {
      this.meter!.getByteFrequencyData(this.bins);
      const hertz = this.audio!.sampleRate / 1024;
      for (let i = 0; i < BANDS; i++) { // each band a little higher than the last, as ears count
        const from = Math.max(1, Math.floor((45 * 1.42 ** i) / hertz)), to = Math.max(from + 1, Math.min(512, Math.floor((45 * 1.42 ** (i + 1)) / hertz)));
        let most = 0;
        for (let b = from; b < to; b++) most = Math.max(most, this.bins[b]!);
        now[i] = Math.min(1, Math.max(0, most / 255 - 0.3 + i * 0.012) * 1.7);
      }
    } else for (let i = 0; i < BANDS; i++) {
      const off = (into + (i > 9 ? 0.5 : 0)) % 1;
      now[i] = 0.16 + 0.78 * Math.exp(-off * (2 + i * 0.24)) * (0.55 + 0.45 * Math.sin(i * 2.4 + whole * 1.7));
    }
    this.song.take(Math.exp(-into * 2.6), hit, now, performance.now());
  }
}
