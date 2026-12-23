import {useEffect,useRef,useState} from 'react';
import {ArrowLeft, ArrowRight, Star} from 'lucide-react';
import {blankCard,cardWords,loadCreative,planets,saveCreative,validCards} from '../data/creativeDraft.js';
import './postcards.css';

const colours = {Earth:'#1167a5',Mars:'#ad4026',Saturn:'#764aa9'};
const image = name => name==='Earth'?'/models/solar-v3/earth.png':'/models/solar-v1/'+name.toLowerCase()+'.png';

export default function Postcards({player,registerDirty,onPhaseChange,more}) {
  const key='postcards_v1:'+encodeURIComponent(player);
  const [album,setAlbum]=useState(()=>loadCreative(key,{at:0,cards:[blankCard(0)]},validCards));
  const field=useRef(null);
  const {at,cards}=album.value;
  const {planet,message,stamped}=cards[at];
  const words=cardWords(message);
  const save=value=>setAlbum(saveCreative(key,album,value));
  const edit=patch=>save({at,cards:cards.map((c,i)=>i===at?{...c,...patch}:c)});
  const turn=i=>save({at:i,cards:i===cards.length?[...cards,blankCard(i)]:cards});
  useEffect(()=>{onPhaseChange?.('play')},[onPhaseChange]);
  useEffect(()=>{
    const clear=registerDirty?.(()=>!!album.failed);
    return ()=>{if (clear) clear(); else registerDirty?.(null)};
  },[album.failed,registerDirty]);

  return <section className="postcard-play" style={{'--sky':colours[planet]}}>
    <header><strong>Space postcard · {at+1}</strong><button disabled={album.failed} onClick={more}>More writing</button></header>
    <div className="mail-paper">
      <div className="mail-sky">
        <h1>Greetings from {planet}!</h1>
        <img src={image(planet)} alt={planet} key={planet}/>
        {!stamped && <div aria-label="Choose a planet">{planets.map(name=>
          <button key={name} aria-pressed={name===planet} disabled={album.blocked} onClick={()=>edit({planet:name})}>
            <img src={image(name)} alt=""/>{name}
          </button>)}</div>}
      </div>
      <div className="mail-note">
        {stamped ? <><div className="mail-seal"><Star fill="#ffd342"/> Stamped</div><p>{message}</p></> :
          <><label htmlFor="mail-message">What can you see?</label>
            <textarea id="mail-message" aria-label="Message" ref={field} disabled={album.blocked} value={message} maxLength={220}
              placeholder="Write a note to a friend…" onChange={e=>edit({message:e.target.value})}/>
            {!message && !album.blocked && <button onClick={()=>{edit({message:'I can see '});field.current.focus()}}>Start a sentence</button>}
          </>}
        <small role="status">{album.blocked?'Your saved cards could not open. They are unchanged.':album.failed?'Not saved. Copy your message before leaving.':stamped?'Saved on this device':(words<4?'Add '+(4-words)+' more '+(words===3?'word':'words'):'Ready to stamp!')+(album.raw?' · Saved':'')}</small>
      </div>
    </div>
    <footer>
      {at>0 && <button aria-label="Previous card" onClick={()=>turn(at-1)}><ArrowLeft/></button>}
      {stamped && <button onClick={()=>edit({stamped:false})}>Edit card</button>}
      {stamped || at+1<cards.length ? <button className="mail-go" onClick={()=>turn(at+1)}>Next card <ArrowRight/></button>:null}
      {!stamped && <button className="mail-go" disabled={words<4 || album.blocked} onClick={()=>edit({stamped:true})}>Stamp it <Star/></button>}
    </footer>
  </section>
}
