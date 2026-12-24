import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../components/shared/Navigation.jsx';
import { speakGuide, stopGuide } from '../data/guideVoice.js';
import './miniComputerDesk.css';

const THEMES = [
  { id: 'space', label: '🪐 Space' },
  { id: 'dino', label: '🦕 Dino' },
  { id: 'rainbow', label: '🌈 Rainbow' },
  { id: 'lined', label: '📓 Lined' },
];

const INKS = [
  { id: '#1e1b4b', name: 'Navy' },
  { id: '#7c3aed', name: 'Purple' },
  { id: '#2563eb', name: 'Blue' },
  { id: '#15803d', name: 'Green' },
  { id: '#dc2626', name: 'Red' },
  { id: '#ea580c', name: 'Orange' },
];

const STICKERS = ['🦕', '🚀', '⭐', '🪐', '🦖', '🌈', '🏆', '❤️', '🏎️', '🎈', '🦋', '🌟'];
const MAGIC_WORDS = [
  { word: 'dino', emoji: '🦖' },
  { word: 'rocket', emoji: '🚀' },
  { word: 'train', emoji: '🚂' },
  { word: 'castle', emoji: '🏰' },
  { word: 'cake', emoji: '🎂' },
  { word: 'egg', emoji: '🥚' },
  { word: 'star', emoji: '⭐' },
  { word: 'rainbow', emoji: '🌈' },
  { word: 'sun', emoji: '☀️' },
  { word: 'car', emoji: '🏎️' },
];
const STARTERS = ['The dino ', 'jumps ', 'flies ', 'on the moon ', 'with a rocket ', 'and a cake!'];
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '!', '?'],
];

const storageKey = (player) => `${player || 'amari'}_minidesk_v1`;

const blankDoc = (kind = 'postcard') => ({
  id: `doc-${Date.now().toString(36)}`,
  kind,
  title: kind === 'postcard' ? 'Hello from DinoSpace!' : 'My DinoSpace Story',
  body: '',
  theme: kind === 'postcard' ? 'space' : 'lined',
  ink: '#1e1b4b',
  size: 'big',
  stickers: kind === 'postcard' ? ['🚀', '⭐'] : ['🦕'],
  updatedAt: Date.now(),
});

function readDesk(player) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(player)));
    if (Array.isArray(raw) && raw.length) return raw;
  } catch { /* ignore */ }
  return [blankDoc('postcard')];
}

function writeDesk(player, docs) {
  try { localStorage.setItem(storageKey(player), JSON.stringify(docs.slice(0, 24))); } catch { /* ignore */ }
}

export default function MiniComputerDesk({
  player = 'amari', playSfx, soundOn = true, onToggleSound, onBack, onCelebrate, onPhaseChange, cancelNarration,
}) {
  const [docs, setDocs] = useState(() => readDesk(player));
  const [activeId, setActiveId] = useState(() => readDesk(player)[0].id);
  const [tab, setTab] = useState('write'); // 'write' | 'binder'
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [caps, setCaps] = useState(true);
  const [savedToast, setSavedToast] = useState('');
  const [sending, setSending] = useState(false);
  const [replyText, setReplyText] = useState('');

  const textRef = useRef(null);
  const soundRef = useRef(soundOn);
  useEffect(() => { soundRef.current = soundOn; }, [soundOn]);
  useEffect(() => { onPhaseChange?.('play'); }, [onPhaseChange]);

  const speak = useCallback((line) => speakGuide(line, { soundOn: soundRef.current }), []);
  useEffect(() => () => stopGuide(), []);

  const doc = docs.find((d) => d.id === activeId) ?? docs[0];

  const updateDoc = useCallback((patch) => {
    setDocs((prev) => {
      const next = prev.map((item) => (item.id === doc.id ? { ...item, ...patch, updatedAt: Date.now() } : item));
      writeDesk(player, next);
      return next;
    });
  }, [doc.id, player]);

  const createNew = (kind) => {
    playSfx?.('pop');
    const created = blankDoc(kind);
    setDocs((prev) => {
      const next = [created, ...prev];
      writeDesk(player, next);
      return next;
    });
    setActiveId(created.id);
    setTab('write');
    setCaps(true);
    speak(kind === 'postcard' ? 'New postcard! Pick your scene and type a note.' : 'New journal page! Pick stickers and write your story.');
  };

  const handleKeyTap = (ch) => {
    playSfx?.('click');
    const nextChar = caps ? ch.toUpperCase() : ch.toLowerCase();
    const nextBody = `${doc.body}${nextChar}`;
    updateDoc({ body: nextBody });
    if (caps && /[A-Z]/.test(ch)) setCaps(false);
    textRef.current?.focus();
  };

  const handleBackspace = () => {
    playSfx?.('tap');
    updateDoc({ body: doc.body.slice(0, -1) });
  };

  const handleSpace = () => {
    playSfx?.('click');
    updateDoc({ body: `${doc.body} ` });
  };

  const handleEnter = () => {
    playSfx?.('tap');
    updateDoc({ body: `${doc.body}\n` });
    setCaps(true);
  };

  const handleSaveCelebrate = () => {
    playSfx?.('sparkle');
    writeDesk(player, docs);
    setSavedToast('★ Saved to My Binder!');
    setTimeout(() => setSavedToast(''), 2200);
    if (doc.body.trim().split(/\s+/).length >= 3) {
      onCelebrate?.('Great writing!', 2, 0, 'writingdesk', { quiet: true });
    }
  };

  const handleReadAloud = () => {
    const full = `${doc.title}. ${doc.body}`.trim();
    if (full) speak(full);
  };

  const handleSendRocketMail = () => {
    playSfx?.('launch');
    writeDesk(player, docs);
    setSending(true);
    setReplyText('');
    speak('Blast off! Sending your letter by Rocket Mail!');
    setTimeout(() => {
      setSending(false);
      const reply = '🦖 Rex says: Awesome letter! I loved reading it!';
      setReplyText(reply);
      playSfx?.('complete');
      speak('Rex says, Awesome letter! I loved reading it!');
      if (doc.body.trim().split(/\s+/).length >= 2) {
        onCelebrate?.('Rocket Mail delivered!', 2, 0, 'writingdesk', { quiet: true });
      }
      setTimeout(() => setReplyText(''), 4200);
    }, 1150);
  };

  const lower = `${doc.title} ${doc.body}`.toLowerCase();
  const stageActors = MAGIC_WORDS.filter((m) => lower.includes(m.word));
  const stageSky = lower.includes('moon') || lower.includes('space') || doc.theme === 'space'
    ? 'moon'
    : lower.includes('rainbow') || doc.theme === 'rainbow'
      ? 'rainbow'
      : 'day';
  const actorAction = sending ? 'is-send' : lower.includes('fly') || lower.includes('flies') || lower.includes('zoom') ? 'is-fly' : lower.includes('jump') || lower.includes('hop') ? 'is-jump' : '';

  const fontSizePx = doc.size === 'big' ? 22 : doc.size === 'med' ? 18 : 16;

  return (
    <div className="mc-desk">
      <header className="mc-topbar">
        <GameBackButton label="Back" onClick={() => { cancelNarration?.(); stopGuide(); onBack?.(); }} />
        <div className="mc-apps" role="tablist" aria-label="Writing Desk apps">
          <button type="button" role="tab" className="mc-app-tab" aria-selected={tab === 'write' && doc.kind === 'postcard'} onClick={() => { if (doc.kind !== 'postcard') createNew('postcard'); else setTab('write'); }}>
            ✉️ <span>Postcard</span>
          </button>
          <button type="button" role="tab" className="mc-app-tab" aria-selected={tab === 'write' && doc.kind === 'journal'} onClick={() => { if (doc.kind !== 'journal') createNew('journal'); else setTab('write'); }}>
            📓 <span>Journal</span>
          </button>
          <button type="button" role="tab" className="mc-app-tab" aria-selected={tab === 'binder'} onClick={() => { playSfx?.('tap'); setTab('binder'); }}>
            📁 <span>My Binder ({docs.length})</span>
          </button>
        </div>
        <div className="mc-apps">
          <button
            type="button"
            className="mc-app-tab"
            aria-pressed={showKeyboard}
            aria-label="Toggle on-screen keyboard"
            onClick={() => { playSfx?.('tap'); setShowKeyboard((v) => !v); }}
          >
            <Keyboard size={18} /> <span>Keys</span>
          </button>
          <button type="button" className="bb-sound" aria-label={soundOn ? 'Mute sound' : 'Turn sound on'} onClick={onToggleSound}>
            {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <main className="mc-body">
        <div className="mc-monitor">
          <div className="mc-bezel-top">
            <div className="mc-leds">
              <i style={{ background: '#ef4444' }} />
              <i style={{ background: '#facc15' }} />
              <i style={{ background: '#22c55e' }} />
              <span style={{ marginLeft: 6 }}>DinoSpace Mini Computer</span>
            </div>
            <span>{savedToast || (tab === 'binder' ? 'My Saved Work' : 'Ready to type!')}</span>
          </div>

          <div className="mc-screen">
            {tab === 'binder' ? (
              <div className="mc-binder">
                <button type="button" className="mc-doc-card" style={{ alignItems: 'center', justifyContent: 'center', background: '#f5f3ff', borderColor: '#c4b5fd' }} onClick={() => createNew('postcard')}>
                  <span style={{ fontSize: 32 }}>➕</span>
                  <h3>New Postcard</h3>
                </button>
                <button type="button" className="mc-doc-card" style={{ alignItems: 'center', justifyContent: 'center', background: '#ecfdf5', borderColor: '#86efac' }} onClick={() => createNew('journal')}>
                  <span style={{ fontSize: 32 }}>📓</span>
                  <h3>New Journal</h3>
                </button>
                {docs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="mc-doc-card"
                    onClick={() => { setActiveId(item.id); setTab('write'); playSfx?.('tap'); }}
                  >
                    <div>{item.stickers.slice(0, 5).join(' ')}</div>
                    <h3>{item.title || 'Untitled'}</h3>
                    <p>{item.body || 'Tap to keep writing...'}</p>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="mc-ribbon">
                  <div className="mc-group" aria-label="Paper themes">
                    {THEMES.map((t) => (
                      <button key={t.id} type="button" className="mc-pill" aria-pressed={doc.theme === t.id} onClick={() => { playSfx?.('tap'); updateDoc({ theme: t.id }); }}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="mc-group" aria-label="Ink colours">
                    {INKS.map((ink) => (
                      <button key={ink.id} type="button" className="mc-dot" style={{ background: ink.id }} aria-label={ink.name} aria-pressed={doc.ink === ink.id} onClick={() => { playSfx?.('tap'); updateDoc({ ink: ink.id }); }} />
                    ))}
                    <button type="button" className="mc-pill" onClick={() => updateDoc({ size: doc.size === 'big' ? 'med' : 'big' })}>
                      {doc.size === 'big' ? 'Aa Big' : 'Aa Neat'}
                    </button>
                    <button type="button" className="mc-pill" style={{ background: '#e0f2fe', borderColor: '#38bdf8' }} onClick={handleReadAloud}>
                      🔊 Read
                    </button>
                    <button type="button" className="mc-pill" style={{ background: '#dcfce7', borderColor: '#22c55e' }} onClick={handleSaveCelebrate}>
                      💾 Save
                    </button>
                    <button type="button" className="mc-pill" style={{ background: '#fef08a', borderColor: '#eab308', color: '#422006' }} onClick={handleSendRocketMail}>
                      🚀 Send Mail!
                    </button>
                  </div>
                </div>

                {/* Live Magic Word-to-Picture Stage: type words and watch them come alive! */}
                <div className="mc-magic-stage" data-sky={stageSky} aria-live="polite">
                  {replyText && <div className="mc-reply-bubble">{replyText}</div>}
                  <span className="mc-magic-hint">✨ Type: dino, rocket, moon, jump, fly, cake!</span>
                  {stageActors.length > 0 ? (
                    stageActors.map((a) => (
                      <span key={a.word} className={`mc-magic-actor ${actorAction}`}>{a.emoji}</span>
                    ))
                  ) : (
                    <span className={`mc-magic-actor ${actorAction}`}>🦕</span>
                  )}
                </div>

                <div className="mc-paper-wrap" data-theme={doc.theme} style={{ color: doc.ink }}>
                  <input
                    className="mc-title-input"
                    aria-label="Title"
                    value={doc.title}
                    placeholder="Give your page a title..."
                    onChange={(e) => updateDoc({ title: e.target.value })}
                  />
                  {doc.stickers.length > 0 && (
                    <div className="mc-stickers-bar" aria-label="Placed stickers">
                      {doc.stickers.map((st, idx) => (
                        <button
                          key={`${st}-${idx}`}
                          type="button"
                          className="mc-placed-sticker"
                          title="Tap to remove sticker"
                          onClick={() => { playSfx?.('pop'); updateDoc({ stickers: doc.stickers.filter((_, i) => i !== idx) }); }}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    ref={textRef}
                    className="mc-textarea"
                    aria-label="Your writing"
                    style={{ fontSize: `${fontSizePx}px` }}
                    value={doc.body}
                    placeholder="Tap the colourful keys below (or your keyboard) to write..."
                    onChange={(e) => updateDoc({ body: e.target.value })}
                  />
                </div>

                <div className="mc-starters" aria-label="Word starters">
                  {STARTERS.map((phrase) => (
                    <button
                      key={phrase}
                      type="button"
                      className="mc-starter-chip"
                      onClick={() => { playSfx?.('pop'); updateDoc({ body: `${doc.body}${phrase}` }); textRef.current?.focus(); }}
                    >
                      + {phrase.trim()}
                    </button>
                  ))}
                </div>

                <div className="mc-sticker-tray" aria-label="Add stickers">
                  <b style={{ fontSize: 12, color: '#4c1d95', flex: 'none' }}>Stickers:</b>
                  {STICKERS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className="mc-sticker-btn"
                      onClick={() => { playSfx?.('pop'); updateDoc({ stickers: [...doc.stickers.slice(-11), st] }); }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {tab === 'write' && showKeyboard && (
          <section className="mc-keyboard" aria-label="Mini Computer Keyboard">
            {KEY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="mc-key-row">
                {row.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    className={`mc-key ${VOWELS.has(letter) ? 'is-vowel' : ''}`}
                    onClick={() => handleKeyTap(letter)}
                  >
                    {caps ? letter : letter.toLowerCase()}
                  </button>
                ))}
                {rIdx === 2 && (
                  <button type="button" className="mc-key is-wide" onClick={handleBackspace}>⌫ Back</button>
                )}
              </div>
            ))}
            <div className="mc-key-row">
              <button type="button" className="mc-key is-wide" style={{ background: caps ? '#fef08a' : '#f1f5f9', borderColor: '#cbd5e1', color: '#1e293b' }} onClick={() => setCaps((c) => !c)}>
                {caps ? '⬆ ABC' : '⬇ abc'}
              </button>
              <button type="button" className="mc-key is-space" onClick={handleSpace}>SPACE</button>
              <button type="button" className="mc-key is-enter" onClick={handleEnter}>↵ New Line</button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
