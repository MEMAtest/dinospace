import { useRef, useState } from 'react';
import { Download, Undo2, Upload } from 'lucide-react';
import { canUndo, handOver, prepareCopy, putBack, undoPutBack } from '../../data/familyFile.js';

const SAID = {
  shared: 'Saved. Keep that file somewhere safe.',
  downloaded: 'Saved to this tablet’s Downloads. Email it to yourself so it’s safe if the tablet breaks.',
  cancelled: 'Not saved this time.',
};

export default function SaveCopy() {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [undo, setUndo] = useState(canUndo);
  const picker = useRef(null);
  const run = async (work) => {
    setBusy(true); setSaid('');
    try { setSaid(await work()); } catch (error) { setSaid(error?.message || 'That did not work. Please try again.'); }
    setBusy(false);
  };
  const save = () => run(async () => {
    const { file, left } = await prepareCopy();
    const how = await handOver(file);
    return `${SAID[how]}${how !== 'cancelled' && left ? ` ${left} unfinished ${left === 1 ? 'story was' : 'stories were'} left out.` : ''}`;
  });
  const open = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) run(async () => {
      const { savedAt, changed, added, storyProblem } = await putBack(file);
      setUndo(canUndo());
      const day = savedAt ? new Date(savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : 'that day';
      if (!changed && !added) return `Everything from ${day} is already here.${storyProblem ? ' Their own stories could not be read.' : ''}`;
      return `Everything from ${day} is back. Nothing newer was lost.${storyProblem ? ' Their own stories could not be read.' : ''}`;
    });
  };
  return <section className="gu-card" aria-label="Keep it safe">
    <h2>Keep it safe</h2>
    <p>Stars, railways, songs and stories, for both boys. The file works on another tablet too.</p>
    <div className="gu-save">
      <button type="button" className="gu-go" disabled={busy} onClick={save}><Download size={24} aria-hidden="true" /> Save a copy</button>
      <button type="button" disabled={busy} onClick={() => picker.current.click()}><Upload size={24} aria-hidden="true" /> Put it back</button>
      {undo && <button type="button" disabled={busy} onClick={() => run(async () => { undoPutBack(); setUndo(false); return 'Undone. It is as it was before.'; })}><Undo2 size={22} aria-hidden="true" /> Undo</button>}
      <input ref={picker} type="file" accept=".txt,.json,text/plain,application/json" onChange={open} hidden aria-label="Choose a saved copy" />
    </div>
    <p role="status" className="gu-said">{busy ? 'One moment…' : said}</p>
  </section>;
}
