import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Camera, Heart, Image as ImageIcon, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GameBackButton } from '../../shared/Navigation.jsx';
import { useSteadyTaps } from '../../shared/useSteadyTaps.js';
import { keepVoices } from '../../../data/keepVoices.js';
import { useTalk } from '../dinos/useTalk.js';
import DiceArt from '../memory/DiceArt.jsx';
import FaceAlbum from './FaceAlbum.jsx';
import FaceMaker from './FaceMaker.jsx';
import { picture } from './facePictures.js';
import { ANIMALS } from './facesPlan.js';
import { FACE_LINES, NAMES } from './faceWords.js';
import { useFaces } from './useFaces.js';
import { useMirror } from './useMirror.js';
import './faces.css';

const PLAYING = new Set(['copy', 'snack']);

function Snack({ ask, onAgain }) {
  const { plan, at } = ask,
    step = plan.steps[Math.min(at, plan.need - 1)];
  return (
    <button type="button" className="ff-ask ff-ask--snack" data-kind={plan.kind} onClick={onAgain} aria-label="Hear it again">
      {plan.kind === 'food' ? (
        <img src={picture(`food-${plan.food}`)} alt={plan.food} draggable={false} />
      ) : (
        <span className="ff-sum">
          {step.ask.map((v, i) => (
            <b key={i}>{v}</b>
          ))}
          {plan.kind === 'sum' && <b>=</b>}
          <b className="ff-what">?</b>
        </span>
      )}
      <ol aria-label={`${at} of ${plan.need}`}>
        {Array.from({ length: plan.need }, (_, i) => (
          <li key={i} data-on={i < at || undefined} />
        ))}
      </ol>
    </button>
  );
}
// Where the two badges go: above their own heads, and never on top of each other.
const APART = 20;
function badgesAt(places) {
  const [left, right] = places[0] <= places[1] ? [0, 1] : [1, 0],
    at = places.map((v) => Math.min(88, Math.max(12, v))),
    more = (APART - (at[right] - at[left])) / 2;
  if (more > 0) {
    const mid = Math.min(88 - APART / 2, Math.max(12 + APART / 2, (at[left] + at[right]) / 2));
    at[left] = mid - APART / 2;
    at[right] = mid + APART / 2;
  }
  return at;
}

function Game(props) {
  const { playerId, bigKid, soundOn, onToggleSound, playSfx, cancelNarration, onBack, onCelebrate, onGameEvent, onPhaseChange } =
      props,
    little = !bigKid,
    reduced = useMemo(() => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), []);
  const host = useRef(null),
    file = useRef(null),
    tickRef = useRef(null),
    shutRef = useRef(null),
    finger = useRef(null);
  const talk = useTalk(soundOn),
    onShut = useCallback(() => shutRef.current?.(), []),
    mirror = useMirror({ host, reduced, tickRef, onShut }),
    { ui, act } = useFaces({ playerId, little, mirror, tickRef, talk, playSfx, onCelebrate, onGameEvent }),
    { ready, broken } = mirror;
  useEffect(() => {
    shutRef.current = act.shutNow;
  }, [act.shutNow]);
  // Only the two games can be lost by leaving: the mirror lets him go without a question.
  const doing = ui.phase === 'copy' || ui.phase === 'snack' ? 'play' : ui.phase === 'end' ? 'finish' : 'intro';
  useEffect(() => {
    onPhaseChange?.(doing);
  }, [doing, onPhaseChange]);
  useEffect(() => keepVoices(FACE_LINES), []);
  const { again } = act,
    atDoor = ready && ui.phase === 'door';
  const first = useRef(true);
  useEffect(() => {
    if (!atDoor || !first.current) return undefined;
    const job = setTimeout(() => {
      first.current = false;
      again();
    }, 700);
    return () => clearTimeout(job);
  }, [again, atDoor]);

  // Without a camera his finger moves the head, and while it is down the mouth is open.
  const toy = ui.source === 'toy' && ui.phase !== 'opening',
    [down, setDown] = useState(false);
  const steer = (event, on) => {
    if (!toy) return;
    const box = host.current.getBoundingClientRect();
    mirror.steer(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1, on);
    setDown(on);
  };
  const hold = {
    onPointerDown: (event) => {
      if (event.target.closest('button, .ff-panel') || ui.phase === 'door') return;
      // With two in the mirror he can touch his own face.
      if (!toy && ui.phase === 'mirror' && ui.two) {
        const box = host.current.getBoundingClientRect(),
          at = ((event.clientX - box.left) / box.width) * 100;
        act.choose(Math.abs(at - ui.places[0]) <= Math.abs(at - ui.places[1]) ? 0 : 1);
        return;
      }
      finger.current = event.pointerId;
      steer(event, true);
    },
    onPointerMove: (event) => {
      if (finger.current === event.pointerId) steer(event, true);
    },
    onPointerUp: (event) => {
      if (finger.current !== event.pointerId) return;
      finger.current = null;
      mirror.steer(null, null, false);
      setDown(false);
    },
  };
  hold.onPointerCancel = hold.onPointerUp;
  const steady = useSteadyTaps(ui.phase),
    { phase, ask } = ui,
    playing = PLAYING.has(phase),
    inside = !['door', 'opening', 'shut'].includes(phase),
    back =
      phase === 'door' || phase === 'mirror' || !ready
        ? onBack
        : phase === 'opening' || phase === 'shut'
          ? act.toDoor
          : () => act.toMirror(),
    badges = badgesAt(ui.places),
    face = (i) => {
      const who = ui.save.who[i];
      return picture(`who-${who}`) ?? ui.mine[Object.values(ui.worn[i]).join('-')] ?? picture('who-lion');
    };

  return (
    <div
      className="ff-game"
      data-board-focus=""
      data-phase={phase}
      data-source={ui.source}
      data-ready-game={ready || undefined}
      {...steady}
    >
      <header className="little-focus-header game-back-bar">
        <GameBackButton onClick={back} label="Back" />
        <h1 className="sr-only">Funny Faces</h1>
        <button
          type="button"
          className="ff-round"
          onClick={() => {
            cancelNarration?.();
            onToggleSound?.();
            if (soundOn) setTimeout(again, 60);
          }}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      {!soundOn && talk.words && <p className="ff-words">{talk.words}</p>}
      <main
        ref={host}
        className="ff-stage"
        data-down={down || undefined}
        aria-label="The mirror"
        {...hold}
        onContextMenu={(event) => event.preventDefault()}
      >
        {broken && (
          <p className="ff-broken" role="alert">
            The mirror does not work just now. Go back and try again.
          </p>
        )}

        {(phase === 'door' || phase === 'opening') && ready && !broken && (
          <div className="ff-door">
            <button
              type="button"
              className="ff-open"
              data-busy={phase === 'opening' || undefined}
              disabled={phase === 'opening'}
              onClick={act.openCamera}
              aria-label="Open the camera"
            >
              <Camera aria-hidden="true" />
            </button>
          </div>
        )}
        {phase === 'shut' && (
          <div className="ff-shut ff-panel">
            <p>
              <strong>For grown-ups:</strong>{' '}
              {ui.why === 'files'
                ? 'a part of this game did not load. The first time it needs the internet, after that it works without. Check the Wi-Fi and try again.'
                : 'the camera did not open. Allow the camera for Dinospace in the tablet’s settings. In the Dinospace app you may need the newest version from the Grown-ups page. Faces are only followed on this tablet; nothing is sent anywhere.'}
            </p>
            <div>
              <button type="button" className="ff-way" onClick={act.openCamera} aria-label="Try the camera again">
                <RotateCcw aria-hidden="true" />
                <Camera aria-hidden="true" />
              </button>
              <button type="button" className="ff-way" onClick={() => file.current?.click()} aria-label="Use a photo">
                <ImageIcon aria-hidden="true" />
              </button>
              <button type="button" className="ff-way" onClick={act.openToy} aria-label="Play with a toy head">
                <img src={picture('who-lion')} alt="" draggable={false} />
              </button>
            </div>
          </div>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          capture="user"
          hidden
          onChange={(event) => {
            act.openPhoto(event.target.files?.[0]);
            event.target.value = '';
          }}
        />

        {inside && ui.away && phase !== 'album' && phase !== 'end' && (
          <p className="ff-away" aria-label="I cannot see your face">
            <img src={picture('do-smile')} alt="" draggable={false} />
          </p>
        )}
        {phase === 'mirror' && (
          <>
            {ui.two && (
              <div className="ff-who" role="group" aria-label="Who changes?">
                {[0, 1].map((i) => (
                  <button
                    key={i}
                    type="button"
                    style={{ left: `${badges[i]}%` }}
                    aria-pressed={ui.chosen === i}
                    onClick={() => act.choose(i)}
                    aria-label={`Player ${i + 1}`}
                  >
                    <img src={face(i)} alt="" draggable={false} />
                  </button>
                ))}
              </div>
            )}
            <div className="ff-side ff-games">
              {ui.source !== 'photo' && (
                <>
                  {ui.source === 'camera' && (
                    <button type="button" onClick={act.toCopy} aria-label="Do what I do">
                      <img src={picture('do-roar')} alt="" draggable={false} />
                    </button>
                  )}
                  <button type="button" onClick={act.toSnack} aria-label="Snack time">
                    <img src={picture('food-meat')} alt="" draggable={false} />
                    <img src={picture('food-banana')} alt="" draggable={false} />
                  </button>
                </>
              )}
            </div>
            <div className="ff-side ff-shoot">
              <button type="button" className="ff-snap" onClick={act.snap} disabled={ui.count > 0} aria-label="Take a photo">
                <Camera aria-hidden="true" />
              </button>
              <button type="button" className="ff-photos" onClick={act.toAlbum} aria-label="My photos">
                {ui.photos[0] ? (
                  <img key={ui.photos[0].id} src={ui.photos[0].src} alt="" draggable={false} />
                ) : (
                  <ImageIcon aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="ff-strip" role="group" aria-label="Who do you want to be?">
              {ANIMALS.map(({ id }) => (
                <button
                  key={id}
                  type="button"
                  data-id={id}
                  aria-pressed={ui.save.who[ui.chosen] === id}
                  onClick={() => act.wear(id)}
                  aria-label={NAMES[id]}
                >
                  <img src={picture(`who-${id}`)} alt="" draggable={false} />
                </button>
              ))}
              <button type="button" className="ff-mix" onClick={() => act.toMaker(false)} aria-label="Make your own creature">
                <img src={picture('top-bunny')} alt="" draggable={false} />
                <img src={picture('nose-elephant')} alt="" draggable={false} />
                <img src={picture('extra-crown')} alt="" draggable={false} />
              </button>
              <button type="button" className="ff-dice" onClick={() => act.toMaker(true)} aria-label="Surprise me">
                <DiceArt />
              </button>
            </div>
          </>
        )}
        {phase === 'maker' && ui.two && (
          <p className="ff-who" aria-hidden="true">
            <span style={{ left: `${badges[ui.chosen]}%` }}>
              <Heart />
            </span>
          </p>
        )}
        {phase === 'maker' && ui.mix && (
          <FaceMaker
            mix={ui.mix}
            mine={ui.save.mine}
            pictures={ui.mine}
            onPut={act.put}
            onRoll={act.roll}
            onKeep={act.keep}
            onMine={act.wearMine}
          />
        )}
        {phase === 'copy' && ask && (
          <button
            type="button"
            className="ff-ask ff-ask--copy"
            data-good={ask.good || undefined}
            onClick={again}
            aria-label="Hear it again"
            style={{ '--held': ask.good ? 1 : ui.held }}
          >
            <span>
              <img key={ask.look} src={picture(`do-${ask.look}`)} alt="" draggable={false} />
            </span>
            <ol aria-label={`${ask.at + 1} of ${ask.of}`}>
              {Array.from({ length: ask.of }, (_, i) => (
                <li key={i} data-on={i < ask.at || (i === ask.at && ask.good) || undefined} />
              ))}
            </ol>
          </button>
        )}
        {phase === 'snack' && ask && <Snack ask={ask} onAgain={again} />}
        {ui.count > 0 && (
          <p key={`count-${ui.count}`} className="ff-count" aria-hidden="true">
            {ui.count}
          </p>
        )}
        {ui.flash > 0 && inside && <i key={`flash-${ui.flash}`} className="ff-flash" aria-hidden="true" />}
        {phase === 'end' && (
          <div className="ff-end" data-strip={Boolean(ui.strip) || undefined}>
            {ui.strip && (
              <figure>
                <img src={ui.strip.src} alt="Your funny faces" draggable={false} />
              </figure>
            )}
            <div>
              {ui.strip && (
                <button
                  type="button"
                  className="ff-love"
                  data-on={ui.strip.kept || undefined}
                  onClick={act.keepStrip}
                  aria-label={ui.strip.kept ? 'It is in your album' : 'Put it in my album'}
                >
                  <Heart aria-hidden="true" />
                </button>
              )}
              <button type="button" className="ff-go" data-keep-going="round" onClick={() => act.toMirror()} aria-label="Go on">
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        {phase === 'album' && <FaceAlbum photos={ui.photos} onDrop={act.drop} />}
      </main>
      <span className="sr-only" aria-live="polite">
        {playing && ask ? `${ask.at} of ${ask.of}` : ''}
      </span>
    </div>
  );
}
export default function FunnyFaces(props) {
  return <Game key={props.playerId} {...props} />;
}
