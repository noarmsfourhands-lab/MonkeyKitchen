// The kitchen closes itself after a quiet spell (MONKEY_KITCHEN_IDLE_EXIT_MS, default 10 minutes), so none is left
// running behind a session that was closed or killed. A hook event restarts the clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startKitchen, sleep } from './helpers/kitchen.mjs';

const exited = (child, ms) => new Promise(resolve => {
  if (child.exitCode !== null) { resolve(child.exitCode); return; }
  const t = setTimeout(() => resolve('running'), ms);
  child.once('exit', code => { clearTimeout(t); resolve(code); });
});

test('a kitchen with no events exits by itself with code 0', async () => {
  const k = await startKitchen({ MONKEY_KITCHEN_IDLE_EXIT_MS: '600' });
  try { assert.equal(await exited(k.child, 5000), 0); } finally { await k.stop(); }
});

test('hook events keep the kitchen open; it exits once they stop', async () => {
  const k = await startKitchen({ MONKEY_KITCHEN_IDLE_EXIT_MS: '1500' });
  try {
    for (let i = 0; i < 6; i++) {
      await sleep(500);
      const r = await k.post({ session_id: 'idle-1', hook_event_name: 'UserPromptSubmit', prompt: 'still here' });
      assert.ok(r.status < 300, `event ${i} accepted (${r.status})`);
    }
    assert.equal(k.child.exitCode, null, 'still running after 3 s of events');
    assert.equal(await exited(k.child, 8000), 0);
  } finally { await k.stop(); }
});

test('without the setting a kitchen is still open after a few seconds', async () => {
  const k = await startKitchen();
  try { assert.equal(await exited(k.child, 2500), 'running'); } finally { await k.stop(); }
});
