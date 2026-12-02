import { pagesForAgeBand, validateStoryOutline, validateStoryRequest } from './storybookValidation.js';
import { withStoryRequestTimeout } from './storybookRequest.js';

const HOSTED_STORY_API = 'https://dinospace.netlify.app/api/story';

export const resolveStoryApiBase = (configuredBase, deploymentHost) => {
  if (configuredBase) return configuredBase.replace(/\/$/, '');
  // Story media can outlast the public site's proxy deadline. Use the story
  // API from the same immutable deployment that supplied this web build.
  if (/^dinospace-[a-z0-9-]+-memas-projects-23a0001d\.vercel\.app$/.test(deploymentHost || '')) {
    return `https://${deploymentHost}/api/story`;
  }
  return HOSTED_STORY_API;
};

export const STORY_API_BASE = resolveStoryApiBase(
  import.meta.env?.VITE_STORY_API_URL,
  import.meta.env?.VITE_STORY_DEPLOYMENT,
);

const request = async (path, body, options = {}) => {
  const response = await fetch(`${STORY_API_BASE}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(options.session ? { 'X-Amari-Story-Session': options.session } : {}), ...(options.headers || {}) }, body: JSON.stringify(body), signal: options.signal,
  });
  if (!response.ok) {
    if ([408, 502, 503, 504].includes(response.status)) {
      const task = { session: 'connect to the story maker', outline: 'write the story', image: 'finish the picture', narration: 'finish the read-aloud' }[path];
      throw new Error(`The story maker couldn’t ${task} this time.`);
    }
    let message = 'The story maker could not finish this step. Please try again.';
    try { message = (await response.json()).error || message; } catch { /* retain status */ }
    throw new Error(message);
  }
  return response;
};

export const createStorySession = (signal, options = {}) => withStoryRequestTimeout(async (requestSignal) => {
  const response = await request('session', {}, { signal: requestSignal });
  const body = await response.json();
  if (!body.session) throw new Error('Parent session could not be created');
  return body.session;
}, { signal, timeoutMs: options.timeoutMs ?? 15000, label: 'Story connection' });
export const createStoryOutline = (input, session, signal, options = {}) => withStoryRequestTimeout(async (requestSignal) => {
  const validated = validateStoryRequest(input);
  const response = await request('outline', validated, { session, signal: requestSignal });
  const outline = await response.json();
  return validateStoryOutline(outline, { ageBand: validated.ageBand, expectedPageCount: pagesForAgeBand(validated.ageBand) });
}, { signal, timeoutMs: options.timeoutMs ?? 60000, label: 'Story outline' });

export const createStoryImage = ({ prompt, referenceImage }, session, signal, options = {}) => withStoryRequestTimeout(async (requestSignal) => {
  const response = await request('image', { prompt, referenceImage }, { session, signal: requestSignal });
  if (response.headers.get('x-amari-image-provider') !== 'openrouter') {
    throw new Error('Illustration provider could not be verified');
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error('Illustration returned no data');
  return blob;
}, { signal, timeoutMs: options.timeoutMs ?? 120000, label: 'Story illustration' });

export const createStoryNarration = ({ text, previousText, nextText }, session, signal, options = {}) => withStoryRequestTimeout(async (requestSignal) => {
  const response = await request('narration', { text, previousText, nextText }, { session, signal: requestSignal });
  if (response.headers.get('x-amari-voice-provider') !== 'elevenlabs') {
    throw new Error('Narration provider could not be verified');
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error('Narration returned no data');
  return blob;
}, { signal, timeoutMs: options.timeoutMs ?? 90000, label: 'Story narration' });
