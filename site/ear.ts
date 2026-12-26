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
