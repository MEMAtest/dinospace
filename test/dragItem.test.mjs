import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// A finger drag is cancelled by the browser unless the piece itself says
// touch-action: none. A class is not enough: `.game button { touch-action }`
// once beat it, and pieces could only be dragged with a mouse.
test('a draggable piece keeps finger drags for itself', () => {
  assert.match(fs.readFileSync(new URL('../src/components/little/DragItem.jsx', import.meta.url), 'utf8'), /style=\{\{ \.\.\.style, touchAction: 'none'/);
});
