// Bump the app shell cache when compiled application assets change. Media has
// its own stable cache so an app upgrade does not discard clips already used.
const CACHE_NAME = 'amari-discovery-v279';
const MEDIA_CACHE_NAME = 'amari-discovery-media-v1';
const PRECACHE_ASSETS = []; // __PRECACHE_ASSETS__
// The illustrated selectors use public URLs outside the compiled assets.
// Keep their small set of covers available on first offline use.
const STUDIO_COVERS = [
  'spot', 'pattern', 'memory', 'oddoneout', 'shadowmatch', 'chess', 'tictactoe',
  'jet', 'colormix', 'writingdesk', 'puzzle', 'trace', 'letters', 'words', 'hangman', 'storybooks',
].map(id => `/art/catalog-v3/game-${id}.webp`);
// 3D characters and things used by Music Party and Magic Words.
const THINGS = 'alien amari apple askia ball bear bed bee bell bells blacksheep boat box bridge bunny bus cake camel car cat clownfish cloud cow crab cup dinosaur dog doughnut drum duck egg elephant fox frog giraffe guitar hat heart hen house jet leaf lion melon moon mouse piano pig pip planet robot rocket sheep squid star sun tree turtle van volcano whale zebra'.split(' ');
// The shared home, Creative Lab and the two flight scenes use public files
// outside the compiled asset list. Only cache explicitly named visuals.
const FLIGHT_ART = [
  '/art/discovery-v2/environment.webp',
  '/art/adventures/hangar.webp',
  '/models/solar-v1/saturn.png',
  ...['creative', 'explore', 'maths', 'read-write', 'thinking'].map(id => `/art/catalog-v3/world-${id}.webp`),
  ...['codecadets', 'dinojigsaw'].map(id => `/art/catalog-v3/game-${id}.webp`),
  '/models/solar-v3/earth.glb', '/models/solar-v3/earth.png',
];
const RESCUE_SOLAR_ART = [
  '/art/catalog-v3/game-ladder.webp', '/art/rescue-animals-v2/ladder-truck.webp',
  ...['kitten','bunny','puppy','chick','panda'].map(id => `/art/rescue-animals-v2/animal-${id}.webp`),
  '/art/catalog-v3/game-firerescue.webp', '/art/catalog-v3/game-rescuestreet.webp', '/art/catalog-v3/game-trainbuilder.webp', '/art/catalog-v3/game-blockbuilder.webp', '/art/catalog-v3/game-bigtrace.webp', ...['world-meadow','world-river','world-castle','world-globe','world-sea','world-snow','place-moon','place-dino','place-city','place-blank','tile-moon','tile-dino','tile-city','tile-blank','home-free','home-challenge','home-mine','home-world'].map(id => `/art/blocks/${id}.webp`), '/art/catalog-v3/game-marblerun.webp', '/art/catalog-v3/game-shop.webp',
  ...['savanna','farm','sea','dinos','jungle','woods','snow','japan'].map(id => `/art/eagle/${id}.webp`),
  ...['school','beach','snow','birthday','farm','camping'].map(id => `/art/days/${id}.webp`),
  ...['buildtown','dinorescue','eagleeyes','funnyfaces','jigsaws','dinopark','sudoku','solitaire','crossword','spaceexplorer','artstudio'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['meadow','dino','snow','beach','city','jungle','moon','candy'].map(id => `/art/train/map-${id}.webp`),
  ...['racer','tunes','storymaker','magicwords','wildpark'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['meadow','dino','snow','candy','space','card-race','card-town'].map(id => `/art/racer/${id}.webp`), '/art/train/big-railway.webp',
  ...THINGS.map(id => `/art/things/${id}.webp`),
  ...Object.entries({ hero: 'dragon dinosaur cat dog lion robot alien bunny bear frog pig fox mouse elephant amari askia', size: 'big tiny', place: 'castle sea moon jungle snow city farm volcano', verb: 'fly jump dance spin run swim sing hide', feel: 'happy sad cross hungry sleepy scared', trouble: 'monster storm ghost snowball bee giant', ending: 'cake danced friends home ran slept' }).flatMap(([slot, ids]) => ids.split(' ').map(id => `/art/story/${slot}-${id}.webp`)),
  ...'dragon dinosaur cat dog lion robot alien bunny bear frog pig fox mouse elephant amari askia'.split(' ').flatMap(id => ['red','blue','green','pink','gold'].map(colour => `/art/story/hero-${id}-${colour}.webp`)),
  ...['piano','guitar','xylophone','drums','trumpet','violin','flute','harp','bells','steel','cat','robot'].map(id => `/art/instruments/${id}.webp`),
  ...['bronto','ankylo','trike','stego','ptero','trex'].map(id => `/art/shadow-match-v1/${id}.webp`),
  ...['para','allo','dillo','carno','cory'].map(id => `/art/shadow-match-v2/${id}.webp`), '/art/shadow-match-v2/spino.webp',
  ...['timeteller','german','worldmap','dino'].map(id => `/art/catalog-v3/game-${id}.webp`),
  ...['mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].map(id => `/models/solar-v1/${id}.glb`),
  ...['mercury','venus','earth','mars','jupiter','uranus','neptune','pluto'].map(id => `/models/solar-v1/${id}.png`),
];
const OPTIONAL_ART = new Set([...STUDIO_COVERS, ...FLIGHT_ART, ...RESCUE_SOLAR_ART]);
const validArt = (path, response) => {
  const mime = response.headers.get('content-type')?.split(';')[0];
  return path.endsWith('.glb') ? mime === 'model/gltf-binary' : mime?.startsWith('image/');
};
const CORE_APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/amari-discovery-180.png',
  '/icons/amari-discovery-192.png',
  '/icons/amari-discovery-512.png',
];

// The face tracker of Funny Faces: 14 MB that only change with their own version, so an update of the games leaves them alone.
const FACE_CACHE_NAME = 'dinospace-face-tracker-0.10.21';
const isFacePath = (pathname) => pathname.startsWith('/face/');

const isMediaPath = (pathname) => pathname.startsWith('/audio/') || pathname.startsWith('/storybooks/');

const cacheAsset = async (cache, asset, maxAttempts = 3) => {
  if (await cache.match(asset)) return;

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(asset);
      if (!response.ok) throw new Error(`Could not cache ${asset}: ${response.status}`);
      await cache.put(asset, response);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 300));
      }
    }
  }

  throw lastError;
};

const cacheInBatches = async (cache, assets, batchSize = 24) => {
  for (let index = 0; index < assets.length; index += batchSize) {
    const batch = assets.slice(index, index + batchSize);
    await Promise.all(batch.map((asset) => cacheAsset(cache, asset)));
  }
};

const pruneOldShellAssets = async (sourceCache) => {
  for (const request of await sourceCache.keys()) {
    const url = new URL(request.url);
    if (isMediaPath(url.pathname)) continue;
    await sourceCache.delete(request);
  }
  return (await sourceCache.keys()).length > 0;
};

// A missing asset can be rewritten to the app HTML by a static host. Never
// retain that page as an audio/image response, or a temporary miss stays broken.
const isMediaResponse = (response) => !/text\/html/i.test(response.headers.get('content-type') || '');

const cachedMedia = async (url) => {
  const mediaCache = await caches.open(MEDIA_CACHE_NAME);
  const cached = await mediaCache.match(url.href);
  if (cached && isMediaResponse(cached)) return { response: cached, migrate: null };
  if (cached) await mediaCache.delete(url.href);

  // A migration failure must not destroy media that was already available
  // offline under an older app-shell cache.
  const oldCaches = (await caches.keys()).filter((name) => (
    name.startsWith('amari-discovery-') && name !== CACHE_NAME && name !== MEDIA_CACHE_NAME
  ));
  for (const name of oldCaches) {
    const oldCache = await caches.open(name);
    const oldResponse = await oldCache.match(url.href);
    if (oldResponse?.status === 200 && isMediaResponse(oldResponse)) {
      const migrationCopy = oldResponse.clone();
      return {
        response: oldResponse,
        migrate: async () => {
          if (!await mediaCache.match(url.href)) await mediaCache.put(url.href, migrationCopy);
          await oldCache.delete(url.href);
        },
      };
    }
  }
  return null;
};

const rangeResponse = async (response, rangeHeader) => {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader || '');
  if (!match || (!match[1] && !match[2])) return null;

  const body = await response.arrayBuffer();
  const size = body.byteLength;
  let start = match[1] ? Number(match[1]) : null;
  let end = match[2] ? Number(match[2]) : null;

  if (start === null) {
    const suffixLength = end;
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(size - suffixLength, 0);
    end = size - 1;
  } else {
    if (!Number.isSafeInteger(start) || start < 0) return null;
    if (end === null) end = size - 1;
    if (!Number.isSafeInteger(end) || end < start) return null;
    end = Math.min(end, size - 1);
  }

  if (start >= size) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' },
    });
  }

  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
};

const extendFetchLifetime = (event) => {
  let resolveLifetime;
  let resolved = false;
  event.waitUntil(new Promise((resolve) => { resolveLifetime = resolve; }));
  return () => {
    if (resolved) return;
    resolved = true;
    resolveLifetime();
  };
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await cache.addAll(CORE_APP_SHELL);
        await cacheInBatches(cache, PRECACHE_ASSETS);
        // A missing cover must never block the game or cache a fallback HTML page.
        const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout?.(12000);
        await Promise.allSettled([...OPTIONAL_ART].map(async path => {
          const response = await fetch(path, signal ? { signal } : {});
          if (response.ok && response.type === 'basic' && validArt(path, response)) {
            await cache.put(new URL(path, self.location.origin).href, response);
          }
        }));
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => (
      key.startsWith('amari-discovery-') && key !== CACHE_NAME && key !== MEDIA_CACHE_NAME
    ));

    for (const key of oldCaches) {
      const previousCache = await caches.open(key);
      try {
        const hasPreservedMedia = await pruneOldShellAssets(previousCache);
        if (!hasPreservedMedia) await caches.delete(key);
      } catch {
        // Keep the previous cache if it cannot safely be pruned.
      }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    // Only the arcade routes can replace the offline arcade shell.
    if (url.pathname !== '/' && url.pathname !== '/index.html') return;
    const finishLifetime = extendFetchLifetime(event);
    const cachedShell = async () => {
      try {
        const appCache = await caches.open(CACHE_NAME);
        return await appCache.match('/index.html');
      } catch {
        return undefined;
      }
    };

    event.respondWith((async () => {
      let cacheWriteScheduled = false;
      try {
        const response = await fetch(request);
        if (response.status >= 500) return await cachedShell() || response;
        if (response.status === 200 && !response.redirected && /^text\/html\b/i.test(response.headers.get('content-type') || '')) {
          const copy = response.clone();
          const cacheWrite = caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          cacheWrite.then(finishLifetime, finishLifetime);
          cacheWriteScheduled = true;
        }
        return response;
      } catch (error) {
        const cached = await cachedShell();
        if (cached) return cached;
        throw error;
      } finally {
        if (!cacheWriteScheduled) finishLifetime();
      }
    })());
    return;
  }

  if (isFacePath(url.pathname)) {
    const finishLifetime = extendFetchLifetime(event);
    event.respondWith((async () => {
      let cacheWriteScheduled = false;
      try {
        const cached = await caches.match(url.origin + url.pathname, { cacheName: FACE_CACHE_NAME, ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        // A page in place of a missing file must never be kept.
        if (response.status === 200 && !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
          const copy = response.clone();
          const cacheWrite = caches.open(FACE_CACHE_NAME).then((cache) => cache.put(url.origin + url.pathname, copy));
          cacheWrite.then(finishLifetime, finishLifetime);
          cacheWriteScheduled = true;
        }
        return response;
      } finally {
        if (!cacheWriteScheduled) finishLifetime();
      }
    })());
    return;
  }

  const isMedia = isMediaPath(url.pathname);
  const isAppAsset = url.pathname.startsWith('/assets/')
    || OPTIONAL_ART.has(url.pathname)
    || isMedia
    || url.pathname.startsWith('/icons/')
    || url.pathname === '/manifest.webmanifest';
  if (!isAppAsset) return;

  if (isMedia) {
    const finishLifetime = extendFetchLifetime(event);
    event.respondWith((async () => {
      let cacheWriteScheduled = false;
      try {
        const cached = await cachedMedia(url);
        const rangeHeader = request.headers.get('range');
        const conditionalRange = Boolean(rangeHeader && request.headers.has('if-range'));
        if (cached && !conditionalRange) {
          if (!rangeHeader) {
            if (cached.migrate) cached.migrate().then(finishLifetime, finishLifetime);
            else finishLifetime();
            return cached.response;
          }
          const partial = await rangeResponse(cached.response, rangeHeader);
          if (partial) {
            if (cached.migrate) cached.migrate().then(finishLifetime, finishLifetime);
            else finishLifetime();
            return partial;
          }
        }

        const isSingleRange = /^bytes=(?:\d+-\d*|-\d+)$/i.test(rangeHeader || '');
        if (rangeHeader && isSingleRange && !request.headers.has('if-range')) {
          const headers = new Headers(request.headers);
          headers.delete('range');
          const fullRequest = new Request(request, { headers });
          const fullResponse = await fetch(fullRequest);
          if (fullResponse.status === 200 && fullResponse.type === 'basic' && isMediaResponse(fullResponse)) {
            const copy = fullResponse.clone();
            const cacheWrite = caches.open(MEDIA_CACHE_NAME).then((cache) => cache.put(url.href, copy));
            cacheWrite.then(finishLifetime, finishLifetime);
            cacheWriteScheduled = true;
            const partial = await rangeResponse(fullResponse, rangeHeader);
            if (partial) return partial;
          }
        }

        const networkResponse = await fetch(request);
        if (networkResponse.status === 200 && networkResponse.type === 'basic' && isMediaResponse(networkResponse)) {
          const copy = networkResponse.clone();
          const cacheWrite = caches.open(MEDIA_CACHE_NAME).then((cache) => cache.put(url.href, copy));
          cacheWrite.then(finishLifetime, finishLifetime);
        } else if (!cacheWriteScheduled) {
          finishLifetime();
        }
        return networkResponse;
      } catch (error) {
        if (!cacheWriteScheduled) finishLifetime();
        throw error;
      }
    })());
    return;
  }

  const finishLifetime = extendFetchLifetime(event);
  event.respondWith((async () => {
    const appCache = await caches.open(CACHE_NAME);
    // Precache fetches can omit Origin while module requests include it.
    // Limit this to public, explicitly listed assets in this build.
    const art = OPTIONAL_ART.has(url.pathname);
    const cached = await appCache.match(request, { ignoreVary: art || PRECACHE_ASSETS.includes(url.pathname) });
    if (cached && (!art || validArt(url.pathname, cached))) {
      finishLifetime();
      return cached;
    }
    try {
      const networkResponse = await fetch(request);
      if (networkResponse.ok && networkResponse.type === 'basic' && (!art || validArt(url.pathname, networkResponse))) {
        const copy = networkResponse.clone();
        const cacheWrite = appCache.put(request, copy);
        cacheWrite.then(finishLifetime, finishLifetime);
      } else {
        finishLifetime();
      }
      return networkResponse;
    } catch (error) {
      finishLifetime();
      throw error;
    }
  })());
});
