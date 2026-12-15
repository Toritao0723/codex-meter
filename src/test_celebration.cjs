const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const sandbox = { window: { devicePixelRatio: 1 } };
vm.runInNewContext(fs.readFileSync(require.resolve('./ui/celebration.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(require.resolve('./ui/pet.js'), 'utf8'), sandbox);

function recordingContext() {
  const events = [];
  let depth = 0;
  const gradient = { addColorStop(...args) { events.push(['stop', ...args]); } };
  const context = new Proxy({}, {
    get(_, name) {
      if (name === 'events') return events;
      if (name === 'depth') return depth;
      if (name === 'createRadialGradient') return (...args) => { events.push([name, ...args]); return gradient; };
      return (...args) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        events.push([name, ...args]);
      };
    },
    set(_, name, value) {
      events.push([name, value === gradient ? 'gradient' : value]);
      return true;
    },
  });
  return context;
}

test('Reduce Motion keeps the entire celebration static at every panel size', () => {
  for (const [width, height] of [[316, 104], [110, 68], [124, 68]]) {
    const first = recordingContext(), later = recordingContext();
    sandbox.window.CosmicCelebration.draw(first, { width, height, time: 0, reduced: true });
    sandbox.window.CosmicCelebration.draw(later, { width, height, time: 9750, reduced: true });
    assert.deepEqual(first.events, later.events);
    assert.equal(first.depth, 0);
    assert.equal(later.depth, 0);
  }
});

test('the celebration moves when motion is enabled', () => {
  const first = recordingContext(), later = recordingContext();
  sandbox.window.CosmicCelebration.draw(first, { width:316, height:104, time:0, reduced:false });
  sandbox.window.CosmicCelebration.draw(later, { width:316, height:104, time:900, reduced:false });
  assert.notDeepEqual(first.events, later.events);
});

test('planet positions change as they orbit the tree', () => {
  const first = recordingContext(), later = recordingContext();
  sandbox.window.CosmicCelebration.draw(first, { width:316, height:104, time:0, reduced:false });
  sandbox.window.CosmicCelebration.draw(later, { width:316, height:104, time:1200, reduced:false });
  const positions = ctx => ctx.events
    .filter(event => event[0] === 'createRadialGradient')
    .map(event => [event[1], event[2], event[4], event[5]]);
  assert.notDeepEqual(positions(first), positions(later));
});

test('the celebration reuses the shared character landscape when available', () => {
  const context = recordingContext(), canvas = {};
  let received;
  sandbox.window.CrabTexture = { draw(_ctx, target, options) { received = {target, options}; } };
  sandbox.window.CosmicCelebration.draw(context, { canvas, width:316, height:104, dpr:2, time:500, reduced:true });
  assert.equal(received.target, canvas);
  assert.equal(received.options.scene, 'done');
  assert.equal(received.options.reduced, true);
  assert.equal(received.options.dpr, 2);
  delete sandbox.window.CrabTexture;
});

test('the crab stays fully visible at the regular scene scale while jumping in every panel size', () => {
  for (const [width, height, time, reduced] of [[316,104,0,true], [316,104,450,false], [110,68,450,false], [124,68,450,false]]) {
    const context = recordingContext();
    sandbox.window.CosmicCelebration.draw(context, { width, height, time, reduced });
    let fillStyle;
    const pixels = [];
    for (const [operation, ...args] of context.events) {
      if (operation === 'fillStyle') fillStyle = args[0];
      if (operation === 'fillRect' && fillStyle === '#D97757') pixels.push(args);
    }
    assert.ok(pixels.length > 0);
    const left = Math.min(...pixels.map(p => p[0]));
    const right = Math.max(...pixels.map(p => p[0] + p[2]));
    const top = Math.min(...pixels.map(p => p[1]));
    const bottom = Math.max(...pixels.map(p => p[1] + p[3]));
    const ordinaryCell = Math.max(1, Math.floor(Math.min(width / 48, height / 26) * 2) / 2);
    assert.equal(right - left, 11 * ordinaryCell);
    assert.ok(left > width / 2 && right <= width && top >= 0 && bottom <= height);
  }
});

test('the crab jumps repeatedly instead of staying in one position', () => {
  const topAt = time => {
    const ctx = recordingContext();
    sandbox.window.CosmicCelebration.draw(ctx, { width:316, height:104, time, reduced:false });
    let fillStyle;
    const crabPixels = [];
    for (const [operation, ...args] of ctx.events) {
      if (operation === 'fillStyle') fillStyle = args[0];
      if (operation === 'fillRect' && fillStyle === '#D97757') crabPixels.push(args);
    }
    return Math.min(...crabPixels.map(p => p[1]));
  };
  assert.ok(topAt(450) < topAt(0));
  assert.ok(topAt(1350) < topAt(900));
});

test('only a completed turn invokes the seasonal scene', () => {
  let calls = 0, args;
  sandbox.window.CosmicCelebration = { draw(_ctx, options) { calls++; args = options; } };
  const ctx = { setTransform() {}, clearRect() {}, translate() {}, scale() {}, fillRect() {} };
  const canvas = { width:48, height:26, clientWidth:48, clientHeight:26, getContext:() => ctx };
  assert.equal(sandbox.window.CrabPet.draw(canvas, { state:'done', time:123, reduced:true }), 'done');
  assert.equal(calls, 1);
  assert.equal(args.reduced, true);
  assert.equal(sandbox.window.CrabPet.draw(canvas, { state:'working', time:123 }), 'typing');
  assert.equal(calls, 1);
});
