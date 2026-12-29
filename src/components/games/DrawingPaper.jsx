import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import ColouringPicture from './ColouringPicture.jsx';
import { drawMarks, drawStamps, inkPoint, makeInkSurface, pictureFrame, stampAt } from './creativeInk.js';
import { loadStickers } from './art/stickerArt.js';
import { MAX_POINTS, MAX_STAMPS, MAX_STROKES, PAPER_HEIGHT, PAPER_WIDTH } from '../../data/creativeCanvasState.js';

// A slow tablet gets a smaller bitmap rather than a slow brush.
const MAX_PIXELS = 1_200_000;
const TAP_SLOP = 10;
const KEYS = { ArrowLeft: [-.025, 0], ArrowRight: [.025, 0], ArrowUp: [0, -.025], ArrowDown: [0, .025] };
const limit = (value) => Math.max(0, Math.min(1, value));
const positionIn = (event, box) => ({ x: limit((event.clientX - box.left) / box.width), y: limit((event.clientY - box.top) / box.height) });
const appendedOnly = (before, after) => after.length === before.length + 1 && before.every((stroke, i) => stroke === after[i]);

export default function DrawingPaper({ sheet, picture, tool, colour, material, size, stamp, stampScale, glow, ground, fills, onChange, onRegion, onStamp }) {
  const paper = useRef(null);
  const canvas = useRef(null);
  const stampCanvas = useRef(null);
  const ring = useRef(null);
  const active = useRef(null);
  const base = useRef(null);
  const sheetRef = useRef(sheet);
  const keyboard = useRef({ x: .5, y: .5 });

  // The visible ink is the saved strokes plus whatever is under the finger.
  const show = useCallback(() => {
    const context = canvas.current.getContext('2d');
    const bitmap = base.current?.bitmap;
    if (!context || !bitmap) return;
    context.resetTransform();
    context.clearRect(0, 0, canvas.current.width, canvas.current.height);
    context.drawImage(bitmap, 0, 0);
    if (active.current) drawMarks(context, base.current, [active.current.mark]);
  }, []);

  const render = useCallback(() => {
    const element = canvas.current;
    const { width, height } = paper.current.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(MAX_PIXELS / (width * height)));
    const pixels = [Math.round(width * density), Math.round(height * density)];
    const previous = base.current;
    const same = previous && previous.picture === picture && previous.width === width && previous.height === height && previous.density === density;
    const saved = sheetRef.current;
    let surface = previous;
    if (!same) {
      const bitmap = previous?.bitmap || document.createElement('canvas');
      [bitmap.width, bitmap.height] = [element.width, element.height] = [stampCanvas.current.width, stampCanvas.current.height] = pixels;
      const svg = paper.current.querySelector('[data-colouring-source]');
      let frame;
      const bounds = svg?.getBBox();
      if (bounds?.width && bounds.height) {
        frame = pictureFrame(width, height, bounds);
        const { left, top, scale } = frame;
        svg.setAttribute('viewBox', [-left / scale, -top / scale, width / scale, height / scale].join(' '));
      }
      surface = base.current = { ...makeInkSurface(width, height, density, picture, frame), bitmap, picture };
    }
    const ink = surface.bitmap.getContext('2d');
    if (!ink) return;
    if (same && surface.strokes !== saved.strokes && appendedOnly(surface.strokes, saved.strokes)) {
      drawMarks(ink, surface, [saved.strokes.at(-1)]);
    } else if (!same || surface.strokes !== saved.strokes) {
      ink.resetTransform();
      ink.clearRect(0, 0, surface.bitmap.width, surface.bitmap.height);
      drawMarks(ink, surface, saved.strokes);
    }
    surface.strokes = saved.strokes;
    if (!same || surface.stamps !== saved.stamps) {
      const stamps = stampCanvas.current.getContext('2d');
      stamps.resetTransform();
      stamps.clearRect(0, 0, stampCanvas.current.width, stampCanvas.current.height);
      drawStamps(stamps, surface, saved.stamps);
      surface.stamps = saved.stamps;
    }
    show();
  }, [picture, show]);

  useLayoutEffect(() => {
    sheetRef.current = sheet;
    render();
  }, [sheet, render]);
  // Painted stickers are drawn again once their pictures have arrived.
  useEffect(() => {
    let live = true;
    loadStickers(sheet.stamps).then(() => {
      if (!live || !base.current) return;
      base.current.stamps = null;
      render();
    });
    return () => { live = false; };
  }, [sheet.stamps, render]);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(render);
    observer.observe(paper.current);
    return () => observer.disconnect();
  }, [render]);

  // A splash of paint where the finger was.
  const splash = ({ x, y }) => {
    const drop = document.createElement('i');
    drop.className = 'studio-splash';
    drop.style.cssText = `left:${x * 100}%;top:${y * 100}%;--ink:${colour}`;
    drop.addEventListener('animationend', () => drop.remove());
    paper.current?.append(drop);
  };

  const placeStamp = (position) => {
    onStamp?.();
    const now = sheetRef.current;
    const placed = {
      kind: stamp, colour, point: inkPoint(base.current, position, Boolean(picture)), scale: stampScale,
      ...(material === 'smooth' ? {} : { material }), ...(picture ? { artSpace: true } : {}),
    };
    onChange(sheetRef.current = { ...now, stamps: [...now.stamps, placed].slice(-MAX_STAMPS) });
  };

  // A saved point as a share of the paper, which is what stamp hits use.
  const onPaper = ([x, y], artSpace) => {
    const { left, top, scale, width, height } = base.current;
    return artSpace ? { x: (left + x * scale) / width, y: (top + y * scale) / height } : { x: x / PAPER_WIDTH, y: y / PAPER_HEIGHT };
  };

  const commit = () => {
    const stroke = active.current;
    if (!stroke) return;
    active.current = null;
    if (ring.current) ring.current.hidden = true;
    const now = sheetRef.current;
    const { mark, region, moved } = stroke;
    // In a wish, scribbling in a part paints that part: the smallest hands never tap quite still.
    const tapped = region && (!moved || (fills && !mark.erasing));
    if (mark.erasing) {
      // Rubbing over a stamp lifts it; tapping a coloured area empties it.
      const stamps = now.stamps.filter((item) => !mark.points.some((point) => stampAt(base.current, [item], onPaper(point, mark.artSpace), stroke.region) === 0));
      const lifted = stamps.length !== now.stamps.length;
      const inked = now.strokes.some((item) => !item.erasing);
      if (tapped && !lifted && (now.colours[region] || now.textures[region])) {
        show();
        onRegion(region, true);
        return;
      }
      if (!lifted && !inked) { show(); return; }
      const rubbed = inked && !(lifted && !moved);
      if (!rubbed) show();
      onChange(sheetRef.current = { ...now, stamps, strokes: rubbed ? [...now.strokes, mark].slice(-MAX_STROKES) : now.strokes });
      return;
    }
    if (tapped) {
      show();
      splash({ x: (stroke.x - stroke.box.left) / stroke.box.width, y: (stroke.y - stroke.box.top) / stroke.box.height });
      onRegion(region);
      return;
    }
    onChange(sheetRef.current = { ...now, strokes: [...now.strokes, mark].slice(-MAX_STROKES) });
  };

  const start = (event) => {
    if (event.button !== 0 || !base.current) return;
    // A resting second finger is ignored; a lost lift must not block drawing.
    if (active.current) {
      if (!event.isPrimary) return;
      commit();
    }
    event.preventDefault();
    const box = paper.current.getBoundingClientRect();
    const position = positionIn(event, box);
    if (tool === 'stamp') { placeStamp(position); return; }
    const region = event.target.closest?.('[data-canvas-region]')?.getAttribute('data-canvas-region') || undefined;
    try { paper.current.setPointerCapture(event.pointerId); } catch { /* The finger has already gone. */ }
    const erasing = tool === 'eraser';
    const artSpace = Boolean(picture);
    active.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, region, box, drawn: 1,
      mark: {
        colour, erasing, size, points: [inkPoint(base.current, position, artSpace)],
        ...(!erasing && material !== 'smooth' ? { material } : {}),
        // Paint that starts inside an outline stays inside it.
        ...(!erasing && region ? { region } : {}), ...(artSpace ? { artSpace: true } : {}),
      },
    };
    const context = canvas.current.getContext('2d');
    drawMarks(context, base.current, [active.current.mark]);
    moveRing(event, box);
  };

  const moveRing = (event, box) => {
    const element = ring.current;
    if (!element) return;
    element.hidden = false;
    element.style.transform = `translate(${event.clientX - box.left - size / 2}px, ${event.clientY - box.top - size / 2}px)`;
  };

  const move = (event) => {
    const stroke = active.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    const coalesced = event.nativeEvent.getCoalescedEvents?.();
    const samples = coalesced?.length ? coalesced : [event];
    const { mark } = stroke;
    for (const sample of samples) {
      if (Math.hypot(sample.clientX - stroke.x, sample.clientY - stroke.y) > TAP_SLOP) stroke.moved = true;
      const point = inkPoint(base.current, positionIn(sample, stroke.box), mark.artSpace);
      const last = mark.points.at(-1);
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) < 2) continue;
      if (mark.points.length >= MAX_POINTS) {
        mark.points = mark.points.filter((_, i, points) => i % 2 === 0 || i === points.length - 1);
        stroke.drawn = mark.points.length;
      }
      mark.points.push(point);
    }
    // Only the new piece is painted, never the whole sheet.
    if (mark.points.length > stroke.drawn) {
      drawMarks(canvas.current.getContext('2d'), base.current, [{ ...mark, points: mark.points.slice(Math.max(0, stroke.drawn - 2)) }]);
      stroke.drawn = mark.points.length;
    }
    if (mark.erasing) moveRing(event, stroke.box);
  };

  const finish = (event) => {
    if (active.current?.id !== event.pointerId) return;
    if (event.type === 'pointerup') move(event);
    commit();
  };

  const handleKey = (event) => {
    if (event.target !== paper.current || !base.current || active.current) return;
    const direction = KEYS[event.key];
    const press = event.key === ' ' || event.key === 'Enter';
    if (!direction && !press) return;
    event.preventDefault();
    const from = keyboard.current;
    const next = direction ? { x: limit(from.x + direction[0]), y: limit(from.y + direction[1]) } : from;
    keyboard.current = next;
    if (tool === 'stamp') { if (press && !event.repeat) placeStamp(next); return; }
    if (!press && !event.shiftKey) return;
    const artSpace = Boolean(picture);
    const points = (press ? [next] : [from, next]).map((at) => inkPoint(base.current, at, artSpace));
    const now = sheetRef.current;
    onChange(sheetRef.current = { ...now, strokes: [...now.strokes, {
      colour, erasing: tool === 'eraser', size, points, ...(material === 'smooth' ? {} : { material }), ...(artSpace ? { artSpace } : {}),
    }].slice(-MAX_STROKES) });
  };

  return <div ref={paper} className="studio-sheet" data-paper="" data-ground={picture ? ground : undefined} style={picture ? undefined : { backgroundColor: sheet.fill }}
    role="application" aria-label={picture ? `${picture.label} canvas` : 'Blank drawing canvas'} tabIndex={0}
    onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onContextMenu={(event) => event.preventDefault()} onKeyDown={handleKey}>
    {picture && <ColouringPicture picture={picture} colours={sheet.colours} textures={sheet.textures}
      tool={tool === 'brush' ? 'fill' : tool} glow={glow} onRegion={(id) => onRegion(id, tool === 'eraser')}/>}
    <canvas ref={stampCanvas} data-stamp-ink aria-hidden="true"/>
    <canvas ref={canvas} data-brush-ink aria-hidden="true"/>
    {tool === 'eraser' && <span ref={ring} hidden aria-hidden="true" data-eraser-cursor style={{ width: size, height: size }}/>}
  </div>;
}
