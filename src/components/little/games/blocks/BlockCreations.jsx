import { useCallback, useEffect, useMemo, useState } from 'react';
import { PLAYERS, isLittleExplorer } from '../../../../data/players.js';
import { GRID } from './blockCatalog.js';
import { fits } from './blockLogic.js';
import { renamed } from './blockNames.js';
import { centred } from './blockPlans.js';
import * as shelfOf from './blockStore.js';
import { SAY } from './blockWords.js';
import BlockGallery from './BlockGallery.jsx';
import BlockViewer from './BlockViewer.jsx';

const NONE = {};
const gridOf = (id) => (isLittleExplorer(id) ? GRID.little : GRID.big);

// My creations: everything both boys have made, and one of them close up. What his brother made he can look at, play with
// and copy, but never change.
export default function BlockCreations({
  playerId,
  save,
  store, // ({ ...changes }): keeps them
  boardRef, // the 3D board behind this page draws the pictures
  full, // there is no room for another one
  playSfx,
  say,
  onNew,
  onOpen, // (id): goes on building it
  onBegin, // (blocks, world): a new one that starts with these
  onRoom, // there is room again
  onDrive, // (item): takes it to the test track
  onCode, // (id): takes it to Code Cadets
  onClose,
}) {
  const [owner, setOwner] = useState(playerId);
  const [kind, setKind] = useState('all');
  const [looking, setLooking] = useState(null);
  const [thumbs, setThumbs] = useState(NONE);
  const mine = owner === playerId;
  const other = useMemo(() => {
    const id = PLAYERS.find((p) => p.id !== playerId).id,
      his = shelfOf.readSave(id, gridOf(id));
    return { ...his, ...shelfOf.withNames(his) };
  }, [playerId]);
  const shelf = mine ? save : other;

  // Each one gets its name the first time it is seen here, and keeps it.
  useEffect(() => {
    const next = shelfOf.withNames(save);
    if (next.items !== save.items) store(next);
  }, [save, store]);

  const draw = useCallback(
    (from, whose) => {
      const list = shelfOf.onShelf(from),
        urls = boardRef.current?.pictures(
          list.map((item) => item.blocks),
          320,
          list.map((item) => item.cover?.a),
        );
      if (urls) setThumbs((had) => ({ ...had, ...Object.fromEntries(list.map(({ id }, i) => [`${whose}:${id}`, urls[i]])) }));
    },
    [boardRef],
  );
  const drawn = Object.keys(thumbs).some((key) => key.startsWith(`${owner}:`));
  useEffect(() => {
    if (drawn) return undefined;
    const frame = requestAnimationFrame(() => draw(shelf, owner));
    return () => cancelAnimationFrame(frame);
  }, [drawn, draw, shelf, owner]);

  const tap = (sound = 'tap') => playSfx?.(sound);
  const change = (id, extra) => store(shelfOf.withExtra(save, id, extra));
  const loved = (id) => {
    tap(save.items[id].heart ? 'tap' : 'sparkle');
    change(id, { heart: !save.items[id].heart });
  };
  const gone = (id) => {
    tap('whoosh');
    setLooking(null);
    store(shelfOf.without(save, id));
    onRoom();
  };
  const arm = () => {
    tap();
    say(SAY.bin);
  };

  const item = looking && shelf.items[looking];
  if (item) {
    const size = gridOf(playerId),
      here = centred(item.blocks, size);
    return (
      <BlockViewer
        key={`${owner}:${looking}`}
        item={item}
        owner={owner}
        mine={mine}
        size={gridOf(owner)}
        canCopy={here.every((b) => fits([], b, size))}
        playSfx={playSfx}
        onBack={() => {
          tap();
          setLooking(null);
        }}
        onBuild={(blocks) => {
          if (!blocks) onOpen(looking);
          else if (!onBegin(centred(blocks, size), item.world)) {
            // No room: back to his own shelf, where the bins are.
            setLooking(null);
            setKind('all');
            setOwner(playerId);
          }
        }}
        onName={() => {
          tap('pop');
          store({ items: renamed(save.items, looking) });
        }}
        onHeart={() => loved(looking)}
        onPhoto={(cover) => {
          change(looking, { cover });
          const [url] = boardRef.current?.pictures([item.blocks], 320, [cover.a]) ?? [];
          if (url) setThumbs((had) => ({ ...had, [`${owner}:${looking}`]: url }));
        }}
        onBin={() => gone(looking)}
        onArm={arm}
        onCode={() => onCode(looking)}
        onDrive={() => onDrive({ id: `${owner}-${looking}`, ...item })}
      />
    );
  }
  return (
    <BlockGallery
      {...{ playerId, owner, shelf, thumbs, kind, onNew, onClose }}
      full={full && mine}
      onKind={(id) => {
        tap();
        setKind(id);
      }}
      onOwner={(id) => {
        tap('pop');
        setKind('all');
        setOwner(id);
      }}
      onLook={(id) => {
        tap('pop');
        setLooking(id);
      }}
      onGo={onOpen}
      onHeart={loved}
      onBin={gone}
      onArm={arm}
    />
  );
}
