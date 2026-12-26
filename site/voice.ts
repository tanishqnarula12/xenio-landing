// XENIO's own voice (Kokoro, af_heart), recorded from the app: nothing plays before the visitor asks for it.

export const LINES = {
  hello: "Hi. I’m XENIO. I’m not a chatbot. I live on your computer. Say something, and I do it.",
  heard: "I heard you. Install me, and next time, I’ll do it.",
  windows: "Done. Safari is on the left, and your notes are on the right.",
  day: "Three things today. Stand-up at ten, the gym at six, and your essay is due tonight.",
  music: "Here’s your evening mix.",
  writes: "Ten letters, for ten companies. They go out one at a time.",
  calls: "It’s me. Someone wants to meet you on Monday.",
  listens: "I wrote it all down. Two things are yours.",
  teaches: "Two pointers. One from each end.",
  codes: "Page two was wrong. It’s fixed, and the test passes.",
  team: "Give me one sentence. My team builds the rest.",
  ask: "That deletes 214 files for good. Shall I?",
  yes: "Okay. They’re gone.",
  no: "Good. I kept them all.",
  copied: "Copied. Paste it in your terminal, and I’ll see you there.",
} as const;
export type Line = keyof typeof LINES;

export class Voice {
  on = false;
  private audio: AudioContext | null = null;
  private meter: AnalyserNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private readonly kept = new Map<Line, Promise<AudioBuffer>>();
  private asked = 0;
  private readonly wave = new Uint8Array(1024);

  /** Must be called from a click: browsers allow sound only then. */
  async allow(): Promise<void> {
    this.on = true;
    this.audio ??= new AudioContext();
    if (!this.meter) {
      this.meter = this.audio.createAnalyser();
      this.meter.fftSize = 1024;
      this.meter.connect(this.audio.destination);
    }
    await this.audio.resume();
  }

  mute(): void { this.on = false; this.stop(); }

  stop(): void {
    this.asked++;
    const s = this.source;
    this.source = null;
    try { s?.stop(); } catch { /* it had already ended */ }
  }

  /** How loud it is speaking now, 0..1. */
  readonly level = (): number => {
    if (!this.source || !this.meter) return 0;
    this.meter.getByteTimeDomainData(this.wave);
    let sum = 0;
    for (const v of this.wave) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / this.wave.length) * 4.2);
  };

  private fetch(line: Line): Promise<AudioBuffer> {
    let got = this.kept.get(line);
    if (!got) {
      got = fetch(`./voice/${line}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => this.audio!.decodeAudioData(b));
      got.catch(() => this.kept.delete(line));
      this.kept.set(line, got);
    }
    return got;
  }

  /** Says a line; resolves with its length in seconds once it has begun (0: silent), and `ended` runs when it is over. */
  async say(line: Line, ended: () => void): Promise<number> {
    this.stop();
    if (!this.on || !this.audio || !this.meter) return 0;
    try {
      const mine = ++this.asked, sound = await this.fetch(line);
      if (!this.on || mine !== this.asked) return 0; // something else was asked for meanwhile
      const s = this.audio.createBufferSource();
      s.buffer = sound;
      s.connect(this.meter);
      s.onended = () => { if (this.source === s) this.source = null; ended(); };
      this.source = s;
      s.start();
      return sound.duration;
    } catch { return 0; }
  }
}

/** The visitor's own voice, as loudness only: it is measured here on the page, never kept and never sent. */
export class Ear {
  private stream: MediaStream | null = null;
  private audio: AudioContext | null = null;
  private meter: AnalyserNode | null = null;
  private readonly wave = new Uint8Array(1024);
  static readonly can = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

  async open(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    this.audio = new AudioContext();
    this.meter = this.audio.createAnalyser();
    this.meter.fftSize = 1024;
    this.audio.createMediaStreamSource(this.stream).connect(this.meter);
  }
  close(): void {
    for (const t of this.stream?.getTracks() ?? []) t.stop();
    void this.audio?.close();
    this.stream = this.audio = this.meter = null;
  }
  readonly level = (): number => {
    if (!this.meter) return 0;
    this.meter.getByteTimeDomainData(this.wave);
    let sum = 0;
    for (const v of this.wave) sum += ((v - 128) / 128) ** 2;
    return Math.min(1, Math.max(0, Math.sqrt(sum / this.wave.length) * 9 - 0.05));
  };
}
