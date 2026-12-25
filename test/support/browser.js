// What the app's modules expect from the browser, in memory. limit: characters
// the storage holds before it reports that it is full.
class MemoryStorage {
  constructor() { this.map = new Map(); this.limit = Infinity; }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) {
    v = String(v);
    let size = k.length + v.length;
    for (const [key, val] of this.map) if (key !== k) size += key.length + val.length;
    if (size > this.limit) throw new Error('QuotaExceededError');
    this.map.set(k, v);
  }
  removeItem(k) { this.map.delete(k); }
  clear() { this.map.clear(); this.limit = Infinity; }
}
if (!(globalThis.localStorage instanceof MemoryStorage)) Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true, writable: true });
if (!globalThis.window) globalThis.window = globalThis;
if (!globalThis.dispatchEvent) Object.assign(globalThis, { dispatchEvent: () => true, addEventListener() {}, removeEventListener() {} });
