import {useEffect,useRef,useState} from 'react';
import {Mic} from 'lucide-react';
import {MAX_STORY_TOPIC_LENGTH} from '../../data/storybookValidation.js';

export default function StoryIdea({topic,update,recording,setRecording}) {
  const active=useRef(null);
  const [notice,setNotice]=useState('');
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  useEffect(()=>()=>{
    const mic=active.current;
    active.current=null;
    mic?.abort();
  },[]);
  function listen(){
    if (active.current) { active.current.stop(); return; }
    try {
      const mic=new Recognition();
      mic.lang='en-GB';
      mic.continuous=false;
      mic.interimResults=false;
      active.current=mic;
      setRecording(true);
      setNotice('Listening…');
      let heard=false;
      const finish=message=>{
        if (active.current!==mic) return;
        active.current=null;
        setRecording(false);
        setNotice(message);
      };
      mic.onresult=e=>{
        if (active.current!==mic) return;
        const phrase=e.results[e.resultIndex]?.[0]?.transcript?.trim();
        if (!phrase) return;
        heard=true;
        update([topic.trim(),phrase].filter(Boolean).join(' ').slice(0,MAX_STORY_TOPIC_LENGTH));
      };
      mic.onerror=()=>finish('Microphone unavailable. Type your idea instead.');
      mic.onend=()=>finish(heard?'Check your words before you create.':'No words heard. Try again or type.');
      mic.start();
    } catch {
      active.current=null;
      setRecording(false);
      setNotice('Type your idea instead.');
    }
  }
  return <>
    <div className="idea-prompt">
      <label htmlFor="storybook-topic">What happens?</label>
      {Recognition && <button type="button" onClick={listen} disabled={!recording && topic.length>=MAX_STORY_TOPIC_LENGTH}><Mic size={17}/>{recording?'Stop listening':'Speak idea'}</button>}
    </div>
    <textarea id="storybook-topic" value={topic} readOnly={recording} onChange={e=>update(e.target.value)}
      maxLength={MAX_STORY_TOPIC_LENGTH} rows={2} placeholder="A little dinosaur learns to write…" required/>
    <small role="status">{notice || (Recognition?'Your browser may send speech for recognition.':'Type here or use your keyboard microphone.')}</small>
  </>;
}
