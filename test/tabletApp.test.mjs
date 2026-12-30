import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the tablet app opens the live games, with a page for when there is no internet', () => {
  const config = JSON.parse(read('capacitor.config.json'));
  assert.equal(config.server.url, 'https://dinospace.netlify.app');
  assert.match(read(`${config.webDir}/${config.server.errorPath}`), /href="https:\/\/dinospace\.netlify\.app\/"/);
  assert.equal(config.appId, 'com.amari.discovery', 'another id would install as a second app, without their stars');
});

test('the download page offers a real, small app', () => {
  assert.match(read('public/app/index.html'), /href="\/app\/dinospace\.apk"/);
  const apk = new URL('../public/app/dinospace.apk', import.meta.url);
  const { size } = statSync(apk);
  assert.ok(size > 1e6 && size < 12e6, `${size} bytes`);
  assert.equal(readFileSync(apk).subarray(0, 2).toString(), 'PK');
  assert.ok(JSON.parse(read('vercel.json')).headers.some((one) => one.source === '/app/dinospace.apk'));
});

test('the app and the page agree on how a copy is saved', () => {
  assert.match(read('android/app/src/main/java/com/amari/discovery/KeepCopyPlugin.java'), /name = "KeepCopy"[\s\S]*void save\(/);
  assert.match(read('src/data/familyFile.js'), /registerPlugin\('KeepCopy'\)[\s\S]*KeepCopy\.save\(/);
});
