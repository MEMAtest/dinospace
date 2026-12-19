import StoryIdea from './StoryIdea.jsx';
import {loadCreative,saveCreative} from '../../data/creativeDraft.js';
import moon from '../../assets/memory-match/full-moon-v1-card.webp';
import drawn from '../../assets/puzzle-pop/dino-moon.svg';
import model from '../../assets/puzzle-pop/dino-moon-3d.webp';
import './storyIdea.css';
import { useEffect, useState } from 'react';
import { BookOpen, Check, Circle, LoaderCircle, Sparkles, WandSparkles } from 'lucide-react';
import { GameBackButton } from '../shared/Navigation.jsx';
import { STORYBOOK_AGE_BANDS, STORYBOOK_STYLES, MAX_STORY_TOPIC_LENGTH } from '../../data/storybookValidation.js';
import { isStoryGenerationStepComplete } from '../../data/storybookProgress.js';

const samples = {'3d':[model,'3D'],'painted-2d':[drawn,'Painted'],realistic:[moon,'Realistic']};
const ideas = [
  { label: 'Dinosaur', image: '/storybooks/rex-missing-moon-map/cover.webp', match: /\bdino|\b\w+saurus\b|\bt.?rex\b/i, topic: 'A little dinosaur learns to spell and write a note for a friend.' },
  { label: 'Fox', image: '/storybooks/luna-whispering-forest/cover.webp', match: /\bfox/i, topic: 'A fox follows a trail of fireflies to help a friend in the forest.' },
  { label: 'Elephant', image: '/storybooks/nia-great-river-journey/cover.webp', match: /\belephant/i, topic: 'A young elephant follows a river and finds a new friend.' },
];

const stageCopy = {
  connecting: { title: 'Getting the story maker ready', detail: 'Connecting to the story studio…' },
  planning: { title: 'Writing your adventure', detail: 'Choosing a beginning, middle and happy ending…' },
  cover: { title: 'Painting the cover', detail: 'Making the first picture for your book…' },
  image: { title: 'Illustrating each page', detail: 'Creating a new picture for this part of the adventure…' },
  narration: { title: 'Recording the narration', detail: 'Adding a warm read-aloud voice for each page…' },
  complete: { title: 'Your story is ready!', detail: 'Saving it for reading offline…' },
};

const StorybookCreator = ({ onClose, onCreate, onPause, onShelf, seriesOptions = [], selectedChild, initialSeriesId = '', busy = false, progress = null, error = '', dailyLimitReached = false }) => {
  const draftKey = 'story_idea_v1:'+JSON.stringify([selectedChild?.id,initialSeriesId]);
  const [draft,setDraft] = useState(()=>loadCreative(draftKey,{topic:'',style:'3d'},d=>
    typeof d?.topic==='string' && d.topic.length<=MAX_STORY_TOPIC_LENGTH && STORYBOOK_STYLES.includes(d.style)));
  const {topic,style}=draft.value;
  const [recording,setRecording]=useState(false);
  const update=change=>setDraft(saveCreative(draftKey,draft,{...draft.value,...change}));
  const setTopic=topic=>update({topic});
  const setStyle=style=>update({style});
  const [ageBand, setAgeBand] = useState(selectedChild?.ageBand || '5-6');

  const [seriesId, setSeriesId] = useState(initialSeriesId);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!busy) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const selectedSeries = seriesOptions.find((item) => item.id === seriesId);
  const idea = ideas.find((item) => item.match.test(topic));
  const savedDraft = Boolean(progress?.title && error);

  const submit = (event) => {
    event.preventDefault();
    if (recording || !topic.trim() || dailyLimitReached || busy || savedDraft) return;
    onCreate({ topic: topic.trim(), ageBand, style, seriesId, childId: selectedChild?.id || 'amari' });
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-labelledby="storybook-creator-title">
      <section className="relative max-h-[95dvh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border-4 border-white bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 p-4 text-slate-900 shadow-2xl sm:p-6">
        {!busy && <div className="game-back-bar mb-3"><GameBackButton onClick={onClose} label="Back to stories" /></div>}
        {busy ? (() => {
          const current = stageCopy[progress?.stage] || stageCopy.connecting;
          const completed = Number(progress?.completed || 0);
          const total = Number(progress?.total || 22);
          const pageCount = Number(progress?.pageCount || 10);
          const percent = Math.min(100, Math.round((completed / total) * 100));
          const page = Number(progress?.currentPage || 0);
          const elapsedSeconds = progress?.startedAt ? Math.max(0, Math.round((now - progress.startedAt) / 1000)) : 0;
          const done = (stage) => isStoryGenerationStepComplete(stage, progress);
          const active = (stage) => progress?.stage === stage;
          const Step = ({ stage, children }) => <li className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${active(stage) ? 'bg-indigo-50 text-indigo-800' : done(stage) ? 'text-emerald-700' : 'text-slate-500'}`}>{done(stage) ? <Check size={19} aria-label="Complete" /> : active(stage) ? <LoaderCircle className="animate-spin" size={19} aria-label="In progress" /> : <Circle size={19} />}<span>{children}</span></li>;
          return <div className="pt-5">
            <div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white"><WandSparkles size={28} /></div><div><p className="text-xs font-black uppercase tracking-[0.18em] text-indigo-600">Story maker</p><h2 id="storybook-creator-title" className="text-2xl font-black">Making your story</h2></div></div>
            <div className="mt-6 rounded-3xl border-2 border-indigo-100 bg-white p-5 shadow-sm"><p className="text-lg font-black text-slate-900">{current.title}</p><p className="mt-1 text-sm font-bold leading-relaxed text-slate-600">{current.detail}</p><div className="mt-5 h-4 overflow-hidden rounded-full bg-indigo-100" role="progressbar" aria-label="Story assets saved" aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}><div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-fuchsia-500 transition-all duration-500" style={{ width: `${Math.max(3, percent)}%` }} /></div><p className="mt-2 text-right text-xs font-black text-indigo-700" role="status" aria-live="polite" aria-atomic="true">{progress?.imagesReady || 0} of {pageCount + 1} pictures{!progress?.picturesOnly && <> · {progress?.audioReady || 0} of {pageCount + 1} recordings</>} saved</p><p className="mt-1 text-right text-xs font-bold text-slate-500">Elapsed {Math.floor(elapsedSeconds / 60)}:{String(elapsedSeconds % 60).padStart(2, '0')} · {completed} of {total} story pieces ready</p></div>
            {topic && <div className="mt-3 flex items-center gap-3 rounded-2xl bg-indigo-50 p-3">
              {idea && <img src={idea.image} alt="" className="size-16 rounded-xl object-cover" />}
              <p className="min-w-0 break-words text-sm font-bold"><span className="block text-indigo-800">Your story idea</span>{topic}</p>
            </div>}
            {progress?.title && <p className="mt-3 text-sm font-bold text-emerald-800">Your draft is saved. You can finish it from My stories.</p>}
            <ol className="mt-4 space-y-1 text-sm font-black"><Step stage="planning">Plan the adventure</Step><Step stage="cover">Create the cover picture</Step><Step stage="image">Illustrate {page ? `page ${page} of ${pageCount}` : `all ${pageCount} pages`}</Step>{!progress?.picturesOnly && <Step stage="narration">Record each page</Step>}<Step stage="complete">Save the book for offline reading</Step></ol>
            <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={onPause} className="min-h-12 flex-1 rounded-2xl border-2 border-indigo-200 px-4 py-3 font-black text-indigo-800">{progress?.title ? 'Pause and save progress' : 'Cancel request'}</button><button type="button" onClick={onShelf} disabled={!progress?.title} className="min-h-12 flex-1 rounded-2xl bg-indigo-700 px-4 py-3 font-black text-white disabled:cursor-not-allowed disabled:opacity-50">Back to story shelf</button></div>
          </div>;
        })() : <form onSubmit={submit} className="story-maker-form">
            <div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white"><WandSparkles size={28} /></div><div><p className="text-xs font-black uppercase tracking-[0.18em] text-indigo-600">Story maker</p><h2 id="storybook-creator-title" className="text-2xl font-black">Create a new story</h2></div></div>
            {!savedDraft && <fieldset disabled={recording} className="mt-4">
              <legend className="mb-2 text-sm font-black text-slate-700">Pick a starter or write your own idea</legend>
              <div className="grid grid-cols-3 gap-2">
                {ideas.map(item => <button key={item.label} type="button" aria-pressed={item === idea} onClick={() => setTopic(item.topic)} className="overflow-hidden rounded-xl border-2 border-indigo-200 bg-white font-black aria-pressed:border-indigo-700 aria-pressed:bg-indigo-100">
                  <img src={item.image} alt="" className="aspect-[4/3] w-full object-cover" />
                  <span className="block p-1.5 text-sm">{item.label}</span>
                </button>)}
              </div>
            </fieldset>}
            {!savedDraft && <>
            <StoryIdea topic={topic} update={setTopic} recording={recording} setRecording={setRecording}/>
            {(draft.failed || draft.blocked) && <p role="alert">Idea not saved. Copy your words before leaving.</p>}
            <fieldset><legend>Choose a picture style</legend>
              <div className="story-looks">{STORYBOOK_STYLES.map(value=>
                <button type="button" key={value} aria-pressed={style===value} onClick={()=>setStyle(value)}>
                  <img src={samples[value][0]} alt=""/>{samples[value][1]}
                </button>)}</div>
            </fieldset>
            <details><summary>More choices · Ages {ageBand}</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-black text-slate-700">Reading age<select value={ageBand} onChange={(event) => setAgeBand(event.target.value)} className="mt-2 w-full rounded-xl border-2 border-indigo-100 bg-white px-3 py-3 font-black">{STORYBOOK_AGE_BANDS.map((band) => <option key={band} value={band}>Ages {band.replace('-', '–')}</option>)}</select><span className="mt-1 block text-xs font-bold text-slate-500">Suggested for {selectedChild?.displayName || 'this reader'}: {selectedChild?.ageBand || '5-6'}</span></label></div>
            {seriesOptions.length > 0 && <label className="mt-4 block text-sm font-black text-slate-700">Story friends<select value={seriesId} onChange={(event) => { const next = event.target.value; setSeriesId(next); const selected = seriesOptions.find((item) => item.id === next); if (selected?.visualStyle) setStyle(selected.visualStyle); }} className="mt-2 w-full rounded-xl border-2 border-indigo-100 bg-white px-3 py-3 font-black"><option value="">A brand-new story</option>{seriesOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><span className="mt-1 block text-xs font-bold text-slate-500">{selectedSeries ? `Continue with ${selectedSeries.name} and familiar places.` : 'Choose saved characters to see them in a new adventure.'}</span></label>}
            </details>
            <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800"><BookOpen className="mr-1 inline" size={15} /> {ageBand === '3-4' ? 'Six short pages' : 'Ten pages'}, with a picture and read-aloud voice on each page. Connect to the internet to make a new story.</p>
            </>}
            {(error || dailyLimitReached) && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700" role="alert">{dailyLimitReached ? 'Today’s story-making limit has been reached. Please try again tomorrow.' : error}</p>}
            <div className="mt-5 flex gap-3"><button type="button" onClick={onClose} className="flex-1 rounded-2xl border-2 border-slate-200 px-4 py-3 font-black text-slate-600">{savedDraft ? 'Close' : 'Cancel'}</button>{savedDraft
              ? <button type="button" onClick={onShelf} className="flex-[1.5] rounded-2xl bg-indigo-700 px-4 py-3 font-black text-white">Go to saved story</button>
              : <button type="submit" disabled={recording || !topic.trim() || dailyLimitReached} className="flex-[1.5] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-3 font-black text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-50"><Sparkles size={18} /> {error ? 'Try making the story again' : 'Create story'}</button>}</div>
        </form>}
      </section>
    </div>
  );
};

export default StorybookCreator;
