"""Give the Blue Marble Earth sunlit oceans.

The NASA mosaic stores deep water as near-black. That is right for a map, but
on a small lit globe it reads as a dark ball. Coastlines, land and ice keep
their shapes; only the water colour and the overall exposure change.
Usage: python3 scripts/solar/brighten_earth.py  (needs numpy and Pillow)
"""
import hashlib, io, json, struct
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
src, out = root / 'public/models/solar-v2', root / 'public/models/solar-v3'
out.mkdir(exist_ok=True)

def brighten(rgb):
    a = rgb.astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Water is the only thing on the map where blue clearly leads red.
    water = np.clip((b - r - 14) / 26, 0, 1) * np.clip((b - g * .9 + 6) / 14, 0, 1) * np.clip((190 - r) / 60, 0, 1)
    depth = np.clip((g + (b - 53) * .5) / 190, 0, 1)[..., None]
    sea = np.array([20, 92, 196]) * (1 - depth) + np.array([74, 205, 232]) * depth
    land = 255 * (a / 255) ** .8
    w = water[..., None]
    return np.clip(sea * w + land * (1 - w), 0, 255).astype(np.uint8)

data = (src / 'earth.glb').read_bytes()
size = struct.unpack('<I', data[12:16])[0]
doc = json.loads(data[20:20 + size])
blob = data[28 + size:]
view = doc['images'][0]['bufferView']
chunks, offset = [], 0
for index, part in enumerate(doc['bufferViews']):
    start = part.get('byteOffset', 0)
    piece = blob[start:start + part['byteLength']]
    if index == view:
        picture = Image.open(io.BytesIO(piece)).convert('RGB')
        buffer = io.BytesIO()
        Image.fromarray(brighten(np.asarray(picture))).save(buffer, 'JPEG', quality=84, optimize=True)
        piece = buffer.getvalue()
    part['byteOffset'], part['byteLength'] = offset, len(piece)
    piece += b'\0' * (-len(piece) % 4)
    chunks.append(piece)
    offset += len(piece)
body = b''.join(chunks)
doc['buffers'][0]['byteLength'] = len(body)
head = json.dumps(doc, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
glb = struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(body)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(body), b'BIN\0') + body
(out / 'earth.glb').write_bytes(glb)

still = np.asarray(Image.open(src / 'earth.png').convert('RGBA'))
Image.fromarray(np.dstack([brighten(still[..., :3]), still[..., 3]])).save(out / 'earth.png', optimize=True)
(out / 'provenance.json').write_text(json.dumps({
    'source': 'NASA Earth Observatory Blue Marble',
    'sourceUrl': json.loads((src / 'provenance.json').read_text())['sourceUrl'],
    'change': 'Solar v2 sphere with sunlit ocean colour and lifted exposure. Coastlines unchanged. See scripts/solar/brighten_earth.py.',
    'bytes': len(glb), 'sha256': hashlib.sha256(glb).hexdigest()}, indent=2) + '\n')
