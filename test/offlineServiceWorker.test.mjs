import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const workerSource = await readFile('public/sw.js', 'utf8');
const origin = 'https://amari.test';
const covers = ['spot', 'pattern', 'memory', 'oddoneout', 'shadowmatch', 'chess', 'tictactoe',
  'jet', 'colormix', 'writingdesk', 'puzzle', 'trace', 'letters', 'words', 'hangman', 'storybooks'].map(id => `/art/catalog-v3/game-${id}.webp`);
const flightArt = [
  '/art/discovery-v2/environment.webp',
  '/art/adventures/hangar.webp',
  '/models/solar-v1/saturn.png',
  ...['creative', 'explore', 'maths', 'read-write', 'thinking'].map(id => `/art/catalog-v3/world-${id}.webp`),
  ...['codecadets', 'dinojigsaw'].map(id => `/art/catalog-v3/game-${id}.webp`),
  '/models/solar-v3/earth.glb', '/models/solar-v3/earth.png',
];
const pairArt = [
  '/art/catalog-v3/game-ladder.webp', '/art/rescue-animals-v2/ladder-truck.webp',
  ...['kitten','bunny','puppy','chick','panda'].map(id => `/art/rescue-animals-v2/animal-${id}.webp`),
  '/art/catalog-v3/game-firerescue.webp', '/art/catalog-v3/game-rescuestreet.webp', '/art/catalog-v3/game-trainbuilder.webp', '/art/catalog-v3/game-blockbuilder.webp', '/art/catalog-v3/game-bigtrace.webp', ...['world-meadow','world-river','world-castle','world-globe','world-sea','world-snow','place-moon','place-dino','place-city','place-blank','tile-moon','tile-dino','tile-city','tile-blank','home-free','home-challenge','home-mine','home-world'].map(id => `/art/blocks/${id}.webp`), '/art/catalog-v3/game-marblerun.webp', '/art/catalog-v3/game-shop.webp',
  ...['savanna','farm','sea','dinos','jungle','woods','snow','japan'].map(id => `/art/eagle/${id}.webp`),
  ...['school','beach','snow','birthday','farm','camping'].map(id => `/art/days/${id}.webp`),
  ...['buildtown','dinorescue','eagleeyes','funnyfaces','jigsaws','dinopark','sudoku','solitaire','crossword','spaceexplorer','artstudio'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['meadow','dino','snow','beach','city','jungle','moon','candy'].map(id => `/art/train/map-${id}.webp`),
  ...['racer','tunes','storymaker','magicwords','wildpark'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['meadow','dino','snow','candy','space','card-race','card-town'].map(id => `/art/racer/${id}.webp`), '/art/train/big-railway.webp',
  ...'alien amari apple askia ball bear bed bee bell bells blacksheep boat box bridge bunny bus cake camel car cat clownfish cloud cow crab cup dinosaur dog doughnut drum duck egg elephant fox frog giraffe guitar hat heart hen house jet leaf lion melon moon mouse piano pig pip planet robot rocket sheep squid star sun tree turtle van volcano whale zebra'.split(' ').map(id => `/art/things/${id}.webp`),
  ...Object.entries({ hero: 'dragon dinosaur cat dog lion robot alien bunny bear frog pig fox mouse elephant amari askia', size: 'big tiny', place: 'castle sea moon jungle snow city farm volcano', verb: 'fly jump dance spin run swim sing hide', feel: 'happy sad cross hungry sleepy scared', trouble: 'monster storm ghost snowball bee giant', ending: 'cake danced friends home ran slept' }).flatMap(([slot, ids]) => ids.split(' ').map(id => `/art/story/${slot}-${id}.webp`)),
  ...'dragon dinosaur cat dog lion robot alien bunny bear frog pig fox mouse elephant amari askia'.split(' ').flatMap(id => ['red','blue','green','pink','gold'].map(colour => `/art/story/hero-${id}-${colour}.webp`)),
  ...['piano','guitar','xylophone','drums','trumpet','violin','flute','harp','bells','steel','cat','robot'].map(id => `/art/instruments/${id}.webp`),
  ...['bronto','ankylo','trike','stego','ptero','trex'].map(id => `/art/shadow-match-v1/${id}.webp`),
  ...['para','allo','dillo','carno','cory'].map(id => `/art/shadow-match-v2/${id}.webp`), '/art/shadow-match-v2/spino.webp',
  ...['timeteller','german','worldmap','dino'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].map(id => `/models/solar-v1/${id}.glb`),
  ...['mercury','venus','earth','mars','jupiter','uranus','neptune','pluto'].map(id => `/models/solar-v1/${id}.png`),
];
const shellAssets = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/amari-discovery-180.png',
  '/icons/amari-discovery-192.png',
  '/icons/amari-discovery-512.png',
];

const asBasicResponse = (body, options = {}) => {
  const response = new Response(body, options);
  Object.defineProperty(response, 'type', { value: 'basic' });
  return response;
};

const requestUrl = (key) => typeof key === 'string' ? key : key.url;
const navigationRequest = (pathname) => Object.defineProperty(new Request(origin + pathname), 'mode', { value: 'navigate' });
const listFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const filePath = path.join(directory, entry.name);
    return entry.isDirectory() ? listFiles(filePath) : [filePath];
  }));
  return nested.flat();
};

class MemoryCache {
  constructor(name, networkFetch, failingCacheWrites) {
    this.name = name;
    this.networkFetch = networkFetch;
    this.failingCacheWrites = failingCacheWrites;
    this.entries = new Map();
  }

  async match(key) {
    const response = this.entries.get(requestUrl(key));
    return response?.clone() || undefined;
  }

  async put(key, response) {
    if (this.failingCacheWrites.has(this.name)) throw new Error(`simulated cache failure: ${this.name}`);
    if (response.status === 206) throw new TypeError('Cache API cannot store a partial response');
    this.entries.set(requestUrl(key), response.clone());
  }

  async addAll(keys) {
    for (const key of keys) {
      const response = await this.networkFetch(key);
      if (!response.ok) throw new Error(`addAll failed for ${key}`);
      await this.put(key, response);
    }
  }

  async keys() {
    return [...this.entries.keys()].map((url) => ({ url }));
  }

  async delete(key) {
    return this.entries.delete(requestUrl(key));
  }
}

const createWorker = ({ precacheAssets = [], networkRoutes = new Map() } = {}) => {
  const cachesByName = new Map();
  const listeners = new Map();
  const fetched = [];
  const fetchedRequests = [];
  const failingCacheWrites = new Set();
  let online = true;
  let skipWaitingCalls = 0;
  let claimCalls = 0;

  const networkFetch = async (input) => {
    const url = input instanceof Request ? input.url : new URL(String(input), origin).href;
    fetched.push(url);
    fetchedRequests.push({ url, range: input instanceof Request ? input.headers.get('range') : null });
    if (!online) throw new TypeError('Network is offline');
    const route = networkRoutes.get(new URL(url).pathname);
    if (route instanceof Error) throw route;
    if (typeof route === 'function') return route(input);
    return asBasicResponse(route ?? `response:${new URL(url).pathname}`, {
      headers: { 'Content-Type': 'application/octet-stream' },
    });
  };

  const caches = {
    async open(name) {
      if (!cachesByName.has(name)) cachesByName.set(name, new MemoryCache(name, networkFetch, failingCacheWrites));
      return cachesByName.get(name);
    },
    async match(key) {
      for (const cache of [...cachesByName.values()].reverse()) {
        const response = await cache.match(key);
        if (response) return response;
      }
      return undefined;
    },
    async keys() { return [...cachesByName.keys()]; },
    async delete(name) { return cachesByName.delete(name); },
  };

  const self = {
    location: new URL(origin),
    clients: { async claim() { claimCalls += 1; } },
    async skipWaiting() { skipWaitingCalls += 1; },
    addEventListener(type, callback) { listeners.set(type, callback); },
  };
  const source = workerSource.replace(
    'const PRECACHE_ASSETS = []; // __PRECACHE_ASSETS__',
    `const PRECACHE_ASSETS = ${JSON.stringify(precacheAssets)};`,
  );
  assert.notEqual(source, workerSource, 'the worker fixture must replace its build placeholder');
  vm.runInNewContext(source, {
    self,
    caches,
    fetch: networkFetch,
    URL,
    Request,
    Response,
    Headers,
    Promise,
    TypeError,
    setTimeout(callback) { callback(); return 0; },
  });

  const dispatch = async (type, properties = {}) => {
    const waits = [];
    let responsePromise;
    let dispatchOpen = true;
    const event = {
      ...properties,
      waitUntil(promise) {
        if (!dispatchOpen) throw new Error('waitUntil was called after event dispatch');
        waits.push(Promise.resolve(promise));
      },
      respondWith(promise) { responsePromise = Promise.resolve(promise); },
    };
    listeners.get(type)?.(event);
    dispatchOpen = false;
    return {
      waits,
      responsePromise,
      async settle() { await Promise.all(waits); },
    };
  };

  return {
    cachesByName,
    dispatch,
    fetched,
    fetchedRequests,
    failingCacheWrites,
    setOnline(value) { online = value; },
    get skipWaitingCalls() { return skipWaitingCalls; },
    get claimCalls() { return claimCalls; },
    async seedCache(name, records) {
      const cache = await caches.open(name);
      for (const [url, body] of records) await cache.put(url, asBasicResponse(body));
      return cache;
    },
  };
};

test('service worker source keeps its shell and media caches separate', () => {
  assert.match(workerSource, /const CACHE_NAME = 'amari-discovery-v280'/);
  assert.doesNotMatch(workerSource, /const CACHE_NAME = 'amari-discovery-v40'/);
  assert.match(workerSource, /const MEDIA_CACHE_NAME = 'amari-discovery-media-v1'/);
  assert.match(workerSource, /await cache\.addAll\(CORE_APP_SHELL\)/);
  assert.match(workerSource, /cacheInBatches\(cache, PRECACHE_ASSETS\)/);
  assert.match(workerSource, /batchSize = 24/);
  assert.match(workerSource, /maxAttempts = 3/);
  assert.match(workerSource, /await pruneOldShellAssets\(previousCache\)/);
  assert.match(workerSource, /const extendFetchLifetime = \(event\)/);
  assert.match(workerSource, /event\.waitUntil\(new Promise\(/);
});

test('the installed worker contains only compiled assets and stays under the eager budget', async (context) => {
  const buildDirectory = process.env.PWA_BUILD_DIR;
  if (!buildDirectory) {
    context.skip('set PWA_BUILD_DIR to a configured build output to audit emitted precache bytes');
    return;
  }

  const sw = await readFile(path.join(buildDirectory, 'sw.js'), 'utf8');
  const match = sw.match(/const PRECACHE_ASSETS = (\[.*?\]);/s);
  assert.ok(match, 'configured service worker contains an injected asset list');
  const assets = JSON.parse(match[1]);
  assert.ok(assets.length > 0);
  assert.equal(new Set(assets).size, assets.length, 'precache paths are unique');
  assert.ok(assets.every((asset) => asset.startsWith('/assets/')), 'audio and story media are excluded from install');
  // The29October Trace phone-fit repair adds one dedicated CSS request.
  // See docs/qa-evidence/trace-cosmic-fit-20261029/worker-budget-review.json.
  // Pair13 adds one dedicated PuzzlePlay.css request; see puzzle-spot-fit-20261029/worker-budget-review.json.
  // Three new Jigsaw landscapes were reviewed in jigsaw-hangman-20261104/worker-budget-review.json.
  // Keep the independent 40 MiB ceiling and require review for another increase.
  // Sound Safari adds one reviewed, shared clue sheet; the 40 MiB ceiling remains.
  // v192 already ships two shared picture-cue chunks. Bound these separately
  // so no other file can consume their allowance. Keep the total byte ceiling.
  const cues = assets.filter(asset => /^\/assets\/Cue-[\w-]{8}\.(js|css)$/.test(asset));
  assert.ok(cues.length <= 2);
  const cueSizes = await Promise.all(cues.map(async asset => (await stat(path.join(buildDirectory,asset.slice(1)))).size));
  assert.ok(cueSizes.reduce((a,b)=>a+b,0) < 5120);
  assert.ok(assets.length - cues.length <= 171, 'non-cue compiled requests exceed 171');
  const emittedAssetFiles = (await readdir(path.join(buildDirectory, 'assets')))
    .filter((file) => /\.(?:css|js|mjs|png|jpg|jpeg|webp|svg|woff2?)$/i.test(file))
    .map((file) => `/assets/${file}`)
    .sort();
  assert.deepEqual([...assets].sort(), emittedAssetFiles, 'every compiled asset is eagerly cached');

  let bytes = 0;
  for (const asset of assets) {
    const filePath = path.join(buildDirectory, asset.slice(1));
    assert.ok((await stat(filePath)).isFile(), `precache target exists: ${asset}`);
    bytes += (await stat(filePath)).size;
  }
  const coverBytes = await Promise.all(covers.map(async url => (await stat(path.join(buildDirectory, url.slice(1)))).size));
  const extra = coverBytes.reduce((a,b) => a + b, 0);
  assert.ok(extra < 1024 * 1024, 'optional selector art stays below 1 MiB');
  const artSizes = await Promise.all(flightArt.map(async url => (await stat(path.join(buildDirectory, url.slice(1)))).size));
  const flightBytes = artSizes.reduce((a,b) => a + b, 0);
  assert.ok(flightBytes < 1.75 * 1024 * 1024, 'extra flight and home artwork is bounded');
  const pairBytes = await Promise.all(pairArt.map(async url => (await stat(path.join(buildDirectory, url.slice(1)))).size));
  bytes += extra + flightBytes + pairBytes.reduce((a,b) => a + b, 0);
  assert.ok(bytes <= 40 * 1024 * 1024, `eager compiled assets use ${bytes} bytes, above 40 MiB`);

  const shippedEnglishAudio = await readdir(path.join(buildDirectory, 'audio', 'en'));
  const sourceEnglishAudio = await readdir('public/audio/en');
  assert.equal(
    shippedEnglishAudio.filter((file) => file.endsWith('.mp3')).sort().join('\n'),
    sourceEnglishAudio.filter((file) => file.endsWith('.mp3')).sort().join('\n'),
    'complete English narration remains in the build for online/on-demand use',
  );
  const shippedStoryFiles = await listFiles(path.join(buildDirectory, 'storybooks'));
  const sourceStoryFiles = await listFiles('public/storybooks');
  const relativeStoryFiles = (files, root) => files.map((file) => path.relative(root, file)).sort();
  assert.deepEqual(relativeStoryFiles(shippedStoryFiles, path.join(buildDirectory, 'storybooks')), relativeStoryFiles(sourceStoryFiles, 'public/storybooks'), 'all storybook media remains in the build');
});

test('install fetches the shell and compiled assets but never requests narration or story media', async () => {
  const worker = createWorker({
    precacheAssets: ['/assets/index.js', '/assets/index.css'],
    networkRoutes: new Map([
      ['/audio/missing.mp3', new Error('media unavailable')],
      ['/storybooks/book/audio-cover.mp3', new Error('story media unavailable')],
    ]),
  });
  const install = await worker.dispatch('install');
  await install.settle();

  assert.deepEqual(worker.fetched.map((url) => new URL(url).pathname), [...shellAssets, '/assets/index.js', '/assets/index.css', ...covers, ...flightArt, ...pairArt]);
  assert.equal(worker.fetched.some((url) => /\/(audio|storybooks)\//.test(url)), false);
  assert.equal(worker.skipWaitingCalls, 1);

  const missingMedia = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/missing.mp3`) });
  await assert.rejects(missingMedia.responsePromise, /media unavailable/);
  await missingMedia.settle();
  assert.equal(worker.skipWaitingCalls, 1, 'missing media affects its request, not installed app shell');

  const requestsBeforeApi = worker.fetched.length;
  const apiEvent = await worker.dispatch('fetch', { request: new Request(`${origin}/api/voice/story`) });
  assert.equal(apiEvent.responsePromise, undefined);
  assert.equal(worker.fetched.length, requestsBeforeApi, 'API routes bypass worker fetch/cache');
});

test('audio and story media cache on demand, survive offline reuse, and do not gate install', async () => {
  const worker = createWorker({
    networkRoutes: new Map([
      ['/audio/clip.mp3', 'sound-bytes'],
      ['/storybooks/book/audio-cover.mp3', 'story-sound'],
      ['/audio/missing.mp3', new Error('clip is not available')],
    ]),
  });
  const install = await worker.dispatch('install');
  await install.settle();
  assert.equal(worker.skipWaitingCalls, 1);

  const audioEvent = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/clip.mp3`) });
  assert.equal(await (await audioEvent.responsePromise).text(), 'sound-bytes');
  assert.ok(audioEvent.waits.length > 0, 'full media cache write extends the fetch event lifetime');
  await audioEvent.settle();

  const storyEvent = await worker.dispatch('fetch', { request: new Request(`${origin}/storybooks/book/audio-cover.mp3`) });
  assert.equal(await (await storyEvent.responsePromise).text(), 'story-sound');
  await storyEvent.settle();

  worker.setOnline(false);
  const fetchesBeforeOfflineHits = worker.fetched.length;
  const cachedAudio = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/clip.mp3`) });
  assert.equal(await (await cachedAudio.responsePromise).text(), 'sound-bytes');
  const cachedStory = await worker.dispatch('fetch', { request: new Request(`${origin}/storybooks/book/audio-cover.mp3`) });
  assert.equal(await (await cachedStory.responsePromise).text(), 'story-sound');
  assert.equal(worker.fetched.length, fetchesBeforeOfflineHits);

  const apiEvent = await worker.dispatch('fetch', { request: new Request(`${origin}/api/voice/story`) });
  assert.equal(apiEvent.responsePromise, undefined, 'API requests bypass the worker cache');
});

test('a temporary server error preserves and serves the good arcade shell', async () => {
  const html = '<title>Arcade</title>';
  const contentType = { 'Content-Type': 'text/html; charset=utf-8' };
  let status = 200;
  const worker = createWorker({ networkRoutes: new Map([
    ['/', () => asBasicResponse(status === 200 ? html : '<title>Unavailable</title>', { status, headers: contentType })],
  ]) });
  const request = navigationRequest('/');
  const navigate = async () => {
    const event = await worker.dispatch('fetch', { request });
    const response = await event.responsePromise;
    await event.settle();
    return response;
  };

  assert.equal(await (await navigate()).text(), html);
  status = 503;
  assert.equal(await (await navigate()).text(), html);
  worker.setOnline(false);
  assert.equal(await (await navigate()).text(), html);
});

test('an unrelated page or non-HTML response cannot replace the offline arcade', async () => {
  const worker = createWorker({ networkRoutes: new Map([['/', 'plain data']]) });
  const cache = await worker.seedCache('amari-discovery-v280', [['/index.html', '<title>Arcade</title>']]);
  const otherPage = await worker.dispatch('fetch', { request: navigationRequest('/robots.txt') });
  assert.equal(otherPage.responsePromise, undefined);
  const nonHtml = await worker.dispatch('fetch', { request: navigationRequest('/') });
  assert.equal(await (await nonHtml.responsePromise).text(), 'plain data');
  await nonHtml.settle();
  assert.equal(await (await cache.match('/index.html')).text(), '<title>Arcade</title>');
});

test('a cached full audio response satisfies byte ranges and partial responses are never cached', async () => {
  const worker = createWorker({
    networkRoutes: new Map([
      ['/audio/full.mp3', '0123456789'],
      ['/audio/partial.mp3', () => asBasicResponse('234', { status: 206, headers: { 'Content-Range': 'bytes 2-4/10' } })],
    ]),
  });
  const fullEvent = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/full.mp3`) });
  assert.equal(await (await fullEvent.responsePromise).text(), '0123456789');
  await fullEvent.settle();

  const fetchCount = worker.fetched.length;
  const rangeEvent = await worker.dispatch('fetch', {
    request: new Request(`${origin}/audio/full.mp3`, { headers: { Range: 'bytes=2-4' } }),
  });
  const rangeResponse = await rangeEvent.responsePromise;
  assert.equal(rangeResponse.status, 206);
  assert.equal(rangeResponse.headers.get('Content-Range'), 'bytes 2-4/10');
  assert.equal(rangeResponse.headers.get('Content-Length'), '3');
  assert.equal(await rangeResponse.text(), '234');
  assert.equal(worker.fetched.length, fetchCount, 'cached range does not need a network request');

  const outOfBounds = await worker.dispatch('fetch', {
    request: new Request(`${origin}/audio/full.mp3`, { headers: { Range: 'bytes=20-30' } }),
  });
  const unsatisfiable = await outOfBounds.responsePromise;
  assert.equal(unsatisfiable.status, 416);
  assert.equal(unsatisfiable.headers.get('Content-Range'), 'bytes */10');

  const partialEvent = await worker.dispatch('fetch', {
    request: new Request(`${origin}/audio/partial.mp3`, { headers: { Range: 'bytes=2-4' } }),
  });
  assert.equal((await partialEvent.responsePromise).status, 206);
  await partialEvent.settle();
  const mediaCache = worker.cachesByName.get('amari-discovery-media-v1');
  assert.equal(mediaCache.entries.has(`${origin}/audio/partial.mp3`), false);
});

test('activation prunes old app assets but keeps offline media and migrates each used file lazily', async () => {
  const worker = createWorker();
  await worker.seedCache('amari-discovery-v16', [
    [`${origin}/audio/previously-used.mp3`, 'old-audio'],
    [`${origin}/storybooks/book/audio-page-01.mp3`, 'old-story'],
    [`${origin}/assets/old-app.js`, 'old-app'],
  ]);
  const activate = await worker.dispatch('activate');
  await activate.settle();

  const names = [...worker.cachesByName.keys()];
  assert.equal(names.includes('amari-discovery-v16'), true, 'legacy cache remains while it contains offline media');
  assert.equal(worker.cachesByName.get('amari-discovery-v16').entries.has(`${origin}/assets/old-app.js`), false);
  assert.equal(worker.claimCalls, 1);

  worker.failingCacheWrites.add('amari-discovery-media-v1');
  worker.setOnline(false);
  const failedMigration = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/previously-used.mp3`) });
  assert.equal(await (await failedMigration.responsePromise).text(), 'old-audio', 'old media still serves if migration write fails');
  await failedMigration.settle();
  assert.equal(worker.cachesByName.get('amari-discovery-v16').entries.has(`${origin}/audio/previously-used.mp3`), true);
  assert.equal(worker.cachesByName.get('amari-discovery-media-v1').entries.has(`${origin}/audio/previously-used.mp3`), false);

  worker.failingCacheWrites.delete('amari-discovery-media-v1');
  const migrated = await worker.dispatch('fetch', { request: new Request(`${origin}/storybooks/book/audio-page-01.mp3`) });
  assert.equal(await (await migrated.responsePromise).text(), 'old-story');
  await migrated.settle();
  assert.equal(worker.cachesByName.get('amari-discovery-media-v1').entries.has(`${origin}/storybooks/book/audio-page-01.mp3`), true);
  assert.equal(worker.cachesByName.get('amari-discovery-v16').entries.has(`${origin}/storybooks/book/audio-page-01.mp3`), false);
});

test('the first byte-range request fetches the full clip and enables offline range and full replay', async () => {
  const worker = createWorker({ networkRoutes: new Map([['/audio/range-first.mp3', 'abcdefghij']]) });
  const range = await worker.dispatch('fetch', {
    request: new Request(`${origin}/audio/range-first.mp3`, { headers: { Range: 'bytes=0-3' } }),
  });
  const firstResponse = await range.responsePromise;
  assert.equal(firstResponse.status, 206);
  assert.equal(firstResponse.headers.get('Content-Range'), 'bytes 0-3/10');
  assert.equal(await firstResponse.text(), 'abcd');
  assert.deepEqual(worker.fetchedRequests.map((item) => item.range), [null], 'worker fetches the full same-origin clip');
  await range.settle();

  worker.setOnline(false);
  const offlineRange = await worker.dispatch('fetch', {
    request: new Request(`${origin}/audio/range-first.mp3`, { headers: { Range: 'bytes=6-9' } }),
  });
  const offlineResponse = await offlineRange.responsePromise;
  assert.equal(offlineResponse.status, 206);
  assert.equal(offlineResponse.headers.get('Content-Range'), 'bytes 6-9/10');
  assert.equal(await offlineResponse.text(), 'ghij');
  await offlineRange.settle();

  const fullReplay = await worker.dispatch('fetch', { request: new Request(`${origin}/audio/range-first.mp3`) });
  assert.equal(await (await fullReplay.responsePromise).text(), 'abcdefghij');
  assert.equal(worker.fetchedRequests.length, 1, 'offline range and full replay use the cached clip');
  await fullReplay.settle();
});

test('HTML fallbacks never become sticky media and previously poisoned entries recover', async () => {
  let missing = true;
  const url = `${origin}/audio/word.mp3`;
  const html = () => asBasicResponse('<!doctype html><html>app shell</html>', { headers: { 'Content-Type': 'text/html' } });
  const worker = createWorker({ networkRoutes: new Map([['/audio/word.mp3', () => missing ? html() : asBasicResponse('real-audio', { headers: { 'Content-Type': 'audio/mpeg' } })]]) });
  const first = await worker.dispatch('fetch', { request: new Request(url) });
  await first.responsePromise; await first.settle();
  assert.equal(worker.cachesByName.get('amari-discovery-media-v1')?.entries.has(url) || false, false);
  const cache = await worker.seedCache('amari-discovery-media-v1', []);
  await cache.put(url, html());
  missing = false;
  const retry = await worker.dispatch('fetch', { request: new Request(url) });
  assert.equal(await (await retry.responsePromise).text(), 'real-audio'); await retry.settle();
  assert.equal((await worker.cachesByName.get('amari-discovery-media-v1').match(url)).headers.get('Content-Type'), 'audio/mpeg');
});

test('fresh offline selectors keep illustrations even when another cover failed or returned HTML', async () => {
  const worker = createWorker({networkRoutes: new Map([
    [covers[0], new Error('unavailable')],
    [covers[1], () => asBasicResponse('<html>', {headers:{'Content-Type':'text/html'}})],
    [covers[8], () => asBasicResponse('paint', {headers:{'Content-Type':'image/webp'}})],
  ])});
  await (await worker.dispatch('install')).settle();
  assert.equal(worker.skipWaitingCalls, 1);
  assert.equal(await worker.cachesByName.get('amari-discovery-v280').match(origin + covers[0]), undefined);
  const html = await worker.dispatch('fetch', { request: new Request(origin + covers[1]) });
  await html.responsePromise;
  await html.settle();
  assert.equal(await worker.cachesByName.get('amari-discovery-v280').match(origin + covers[1]), undefined);
  worker.setOnline(false);
  const event = await worker.dispatch('fetch', {request:new Request(origin + covers[8])});
  assert.equal(await (await event.responsePromise).text(), 'paint');
  await event.settle();
});

test('first offline flight serves the hangar, rocket pieces and globe but rejects an HTML impostor', async () => {
  const worker = createWorker({ networkRoutes: new Map([...flightArt, ...pairArt].map(path => [
    path, () => asBasicResponse(path, { headers: {
      'Content-Type': path === flightArt[0] ? 'text/html' : path.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp',
    } }),
  ])) });
  await (await worker.dispatch('install')).settle();
  assert.equal(await worker.cachesByName.get('amari-discovery-v280').match(origin + flightArt[0]), undefined);
  worker.setOnline(false);
  for (const path of [...flightArt.slice(1), ...pairArt]) {
    const event = await worker.dispatch('fetch', { request: new Request(origin + path) });
    assert.equal(await (await event.responsePromise).text(), path);
    await event.settle();
  }
});
