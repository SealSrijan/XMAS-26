// Gentle Web Audio music box synthesizer for Christmas carols & ornament chimes

type Note = [number, number]; // [frequency Hz, duration beats]

const N: Record<string, number> = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, R: 0,
};

const SONGS: Record<string, { label: string; bpm: number; notes: Note[] }> = {
  jingle: {
    label: "Jingle Bells",
    bpm: 150,
    notes: [
      [N.E5,1],[N.E5,1],[N.E5,2],
      [N.E5,1],[N.E5,1],[N.E5,2],
      [N.E5,1],[N.G5,1],[N.C5,1.5],[N.D5,0.5],[N.E5,4],
      [N.F5,1],[N.F5,1],[N.F5,1.5],[N.F5,0.5],
      [N.F5,1],[N.E5,1],[N.E5,1],[N.E5,0.5],[N.E5,0.5],
      [N.E5,1],[N.D5,1],[N.D5,1],[N.E5,1],[N.D5,2],[N.G5,2],
      [N.E5,1],[N.E5,1],[N.E5,2],
      [N.E5,1],[N.E5,1],[N.E5,2],
      [N.E5,1],[N.G5,1],[N.C5,1.5],[N.D5,0.5],[N.E5,4],
      [N.F5,1],[N.F5,1],[N.F5,1.5],[N.F5,0.5],
      [N.F5,1],[N.E5,1],[N.E5,1],[N.E5,0.5],[N.E5,0.5],
      [N.G5,1],[N.G5,1],[N.F5,1],[N.D5,1],[N.C5,4],
    ],
  },
  wish: {
    label: "We Wish You a Merry Christmas",
    bpm: 140,
    notes: [
      [N.D4,1],[N.G4,1],[N.G4,0.5],[N.A4,0.5],[N.G4,0.5],[N.F4,0.5],
      [N.E4,1],[N.E4,1],[N.E4,1],[N.A4,1],[N.A4,0.5],[N.B4,0.5],[N.A4,0.5],[N.G4,0.5],
      [N.F4,1],[N.D4,1],[N.D4,1],[N.B4,1],[N.B4,0.5],[N.C5,0.5],[N.B4,0.5],[N.A4,0.5],
      [N.G4,1],[N.E4,1],[N.D4,0.5],[N.D4,0.5],[N.E4,1],[N.A4,1],[N.F4,1],[N.G4,3],
    ],
  },
  silent: {
    label: "Silent Night",
    bpm: 100,
    notes: [
      [N.G4,1.5],[N.A4,0.5],[N.G4,1],[N.E4,3],
      [N.G4,1.5],[N.A4,0.5],[N.G4,1],[N.E4,3],
      [N.D5,2],[N.D5,1],[N.B4,3],
      [N.C5,2],[N.C5,1],[N.G4,3],
      [N.A4,2],[N.A4,1],[N.C5,1.5],[N.B4,0.5],[N.A4,1],
      [N.G4,1.5],[N.A4,0.5],[N.G4,1],[N.E4,3],
    ],
  },
};

class MusicBox {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private playingSong: string | null = null;

  private ensureCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public chime(freq = 659.25, duration = 0.28): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.04, now);
    g2.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.7);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  public playOrnamentPop(): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const f = scale[Math.floor(Math.random() * scale.length)];
    this.chime(f, 0.35);
  }

  public playSparkleChord(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.chime(f, 0.6), idx * 75);
    });
  }

  public playSong(songKey: keyof typeof SONGS, onEnd?: () => void): void {
    this.stop();
    const song = SONGS[songKey] || SONGS.jingle;
    const ctx = this.ensureCtx();
    if (!ctx) {
      onEnd?.();
      return;
    }
    this.playingSong = songKey;
    const beatMs = (60 / song.bpm) * 1000;
    let idx = 0;

    const step = () => {
      if (this.playingSong !== songKey) return;
      if (idx >= song.notes.length) {
        this.playingSong = null;
        onEnd?.();
        return;
      }
      const [freq, beats] = song.notes[idx++];
      if (freq > 0) this.chime(freq, (beats * beatMs) / 1000 * 1.15);
      this.timer = window.setTimeout(step, beats * beatMs);
    };
    step();
  }

  public stop(): void {
    this.playingSong = null;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  public getCurrent(): string | null {
    return this.playingSong;
  }

  public getSongs(): Array<{ key: string; label: string }> {
    return Object.entries(SONGS).map(([key, v]) => ({ key, label: v.label }));
  }
}

export const musicBox = new MusicBox();
