import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

test('Spot the Difference advances one chapter at a time even when later chapters are unlocked', async () => {
  const vite = await createServer({
    configFile: new URL('../vite.config.js', import.meta.url).pathname,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });
  try {
    const { nextSpotChapterIndex: nextChapter } = await vite.ssrLoadModule('/src/components/games/SpotDifference.jsx');
    assert.equal(nextChapter(0, 3), 1, 'replaying Starter must offer Growing next');
    assert.equal(nextChapter(1, 3), 2, 'Growing must offer Challenge next');
    assert.equal(nextChapter(2, 3), 2, 'Challenge must not advance beyond the final chapter');
  } finally {
    await vite.close();
  }
});
