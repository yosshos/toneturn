// SPEC-PRACTICE-CAPTURE §1 / SPEC-MIC-FOLLOWER §4.1: the PCM tap. An AudioWorklet that hands the main thread its
// input, mono, in blocks of 4096 frames, each with the context frame of its first sample (`currentFrame`), so every
// sample has an exact index on the audio clock. A jump in `currentFrame` (the render thread skipped quanta) is reported
// as a gap: [frame where it began, frames lost]. No imports (it is loaded with `?url&no-inline`), no network, no state
// kept beyond one block.
const BLOCK = 4096;

class PcmTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(BLOCK);
    this.n = 0;
    this.start = -1;
    this.next = -1;
    this.on = true;
    this.port.onmessage = (e) => {
      if (e.data === 'stop') this.on = false;
    };
  }

  process(inputs) {
    if (!this.on) return false;
    const ch = inputs[0];
    const len = ch && ch[0] ? ch[0].length : 128;
    const frame = currentFrame;
    if (this.next >= 0 && frame !== this.next) {
      // flush what we hold (it ends where the gap begins), then report the gap
      if (this.n) this.flush();
      this.port.postMessage({ gap: [this.next, frame - this.next] });
    }
    this.next = frame + len;
    if (!ch || !ch[0]) return true;
    if (this.n === 0) this.start = frame;
    const a = ch[0];
    const b = ch.length > 1 ? ch[1] : null;
    for (let i = 0; i < a.length; i++) {
      this.buf[this.n++] = b ? (a[i] + b[i]) * 0.5 : a[i];
      if (this.n === BLOCK) {
        this.flush();
        this.start = frame + i + 1;
      }
    }
    return true;
  }

  flush() {
    const out = this.n === BLOCK ? this.buf : this.buf.slice(0, this.n);
    this.port.postMessage({ frame: this.start, pcm: out }, [out.buffer]);
    if (out === this.buf) this.buf = new Float32Array(BLOCK);
    this.n = 0;
  }
}

registerProcessor('pcm-tap', PcmTap);
