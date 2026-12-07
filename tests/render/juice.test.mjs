import test from 'node:test';
import assert from 'node:assert/strict';
import { mountJuice } from '../../src/render/juice.js';

test('juice nghiêng theo chuột, tắt khi cảm ứng/giảm chuyển động và tháo được', () => {
  const media = new Map();
  globalThis.matchMedia = query => {
    if (!media.has(query)) media.set(query, { matches: query.includes('hover'), listeners: new Set(), addEventListener(_, fn) { this.listeners.add(fn); }, removeEventListener(_, fn) { this.listeners.delete(fn); }, change(value) { this.matches = value; this.listeners.forEach(fn => fn()); } });
    return media.get(query);
  };
  const listeners = new Map(), styles = new Map(), classes = new Set();
  const card = { style: { setProperty: (key, value) => styles.set(key, value), removeProperty: key => styles.delete(key) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), contains: node => node === card };
  const button = { classList: { add: x => classes.add(x), remove: x => classes.delete(x) }, offsetWidth: 100 };
  const root = { addEventListener: (type, fn) => listeners.set(type, fn), removeEventListener: type => listeners.delete(type), contains: node => node === card || node === button, querySelectorAll: selector => selector === '[data-juice-tilt]' ? [card] : classes.has('juice-bounce') ? [button] : [] };
  const cleanup = mountJuice(root);
  listeners.get('pointermove')({ pointerType: 'mouse', clientX: 100, clientY: 0, target: { closest: () => card } });
  assert.equal(styles.get('--tilt-x'), '8.00deg');
  assert.equal(styles.get('--tilt-y'), '8.00deg');
  listeners.get('pointermove')({ pointerType: 'touch', clientX: 0, clientY: 100, target: { closest: () => card } });
  assert.equal(styles.get('--tilt-x'), '8.00deg');
  listeners.get('click')({ target: { closest: () => button } });
  assert.ok(classes.has('juice-bounce'));
  media.get('(prefers-reduced-motion: reduce)').change(true);
  assert.equal(styles.size, 0);
  assert.equal(classes.size, 0);
  cleanup();
  assert.equal(listeners.size, 0);
  assert.equal([...media.values()].every(m => m.listeners.size === 0), true);
  delete globalThis.matchMedia;
});
