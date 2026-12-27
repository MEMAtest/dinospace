import assert from 'node:assert/strict';
import test from 'node:test';
import { speakOut, stopSpeaking } from '../src/data/speakOut.js';

test('the device voice says when it starts, where it is and when it ends, and nothing after a stop', () => {
  const said = [],
    told = [];
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  globalThis.window = { speechSynthesis: { speak: (one) => said.push(one), cancel() {} } };
  const tell = { onStart: () => told.push('start'), onAt: (at) => told.push(at), onEnd: () => told.push('end') };
  assert.equal(speakOut('Zorp wobbled over there', tell), 'device');
  const [one] = said;
  one.onstart({});
  one.onboundary({ name: 'sentence', charIndex: 0 });
  one.onboundary({ name: 'word', charIndex: 5 });
  one.onend({});
  assert.deepEqual(told, ['start', 5, 'end']);
  speakOut('Zorp wobbled home again', tell);
  stopSpeaking();
  said[1].onend({});
  assert.equal(told.length, 3);
  assert.equal(speakOut('Zorp needs nobody to listen'), 'device');
  said[2].onend({});
  delete globalThis.window;
  delete globalThis.SpeechSynthesisUtterance;
});

test('a recorded line also says when it ends, or that it could not play', async () => {
  const clips = [],
    told = [];
  class Clip {
    constructor(src) {
      this.src = src;
      clips.push(this);
    }
    addEventListener(name, run) {
      (this.on ||= {})[name] = run;
    }
    play() {
      return Promise.resolve();
    }
    pause() {}
  }
  globalThis.Audio = Clip;
  globalThis.window = { Audio: Clip, speechSynthesis: { speak() {}, cancel() {} } };
  speakOut('Yes!', { onEnd: () => told.push('one') });
  await Promise.resolve();
  const end = (clip) => (clip.onended ?? clip.on?.ended)?.({});
  assert.equal(clips.length, 1);
  end(clips[0]);
  assert.deepEqual(told, ['one']);
  delete globalThis.window;
  delete globalThis.Audio;
});
