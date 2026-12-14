// MT19937 with single-word integer seeds and the draw order used in sim.py.
// Keep draws independent of player actions so paired worlds use the same shocks.
export class Random {
  constructor(seed) {
    const a = (this.a = new Uint32Array(624));
    a[0] = 19650218;
    const mix = (i, k) => Math.imul(a[i - 1] ^ (a[i - 1] >>> 30), k);
    for (let i = 1; i < 624; i++) a[i] = mix(i, 1812433253) + i;
    let i = 1;
    for (let k = 0; k < 1247; k++) {
      const first = k < 624;
      a[i] =
        (a[i] ^ mix(i, first ? 1664525 : 1566083941)) + (first ? seed : -i);
      if (++i === 624) {
        a[0] = a[623];
        i = 1;
      }
    }
    a[0] = 0x80000000;
    this.pos = 624;
  }
  word() {
    const a = this.a;
    if (this.pos === 624) {
      for (let i = 0; i < 624; i++) {
        const n = (a[i] & 0x80000000) | (a[(i + 1) % 624] & 0x7fffffff);
        a[i] = a[(i + 397) % 624] ^ (n >>> 1) ^ (n & 1 ? 0x9908b0df : 0);
      }
      this.pos = 0;
    }
    let v = a[this.pos++];
    v ^= v >>> 11;
    v ^= (v << 7) & 0x9d2c5680;
    v ^= (v << 15) & 0xefc60000;
    return (v ^ (v >>> 18)) >>> 0;
  }
  draw() {
    return (
      ((this.word() >>> 5) * 67108864 + (this.word() >>> 6)) / 9007199254740992
    );
  }
  below(n) {
    let v;
    do {
      v = this.word() >>> Math.clz32(n);
    } while (v >= n);
    return v;
  }
  gaussian() {
    if (this.spare !== undefined) {
      const v = this.spare;
      this.spare = undefined;
      return v;
    }
    const angle = this.draw() * 2 * Math.PI,
      radius = Math.sqrt(-2 * Math.log(1 - this.draw()));
    this.spare = Math.sin(angle) * radius;
    return Math.cos(angle) * radius;
  }
  shuffled(n) {
    const ids = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = this.below(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }
}
