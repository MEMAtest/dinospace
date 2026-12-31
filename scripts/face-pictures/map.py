"""Writes src/components/games/faces/faceMap.js from the face model: python3 -I map.py public/face/face.task <where to write>"""
import struct
import sys
import zipfile

data = zipfile.ZipFile(sys.argv[1]).read('geometry_pipeline_metadata_landmarks.binarypb')


def number(i):
    shift = value = 0
    while True:
        byte = data[i]
        i += 1
        value |= (byte & 127) << shift
        shift += 7
        if byte < 128:
            return value, i


_, i = number(0)
length, i = number(i)
end, points, corners = i + length, [], []
while i < end:
    tag, i = number(i)
    if tag & 7 == 0:
        value, i = number(i)
        if tag >> 3 == 4:
            corners.append(value)
    else:
        if tag >> 3 == 3:
            points.append(struct.unpack('<f', data[i : i + 4])[0])
        i += 4
flat = ','.join(str(round(points[k * 5 + n] * 100)) for k in range(468) for n in range(3))
open(sys.argv[2], 'w').write(f"""// Written by scripts/face-pictures/map.py. The surface of a face, from Google's MediaPipe face model (Apache 2.0,
// public/licenses/mediapipe.txt): 468 points in hundredths of a centimetre, and the triangles between them.
// x to the right, y up, z towards who is looking.
const points =
  '{flat}';
const corners =
  '{','.join(map(str, corners))}';
const numbers = (text) => text.split(',').map(Number);
export const MARKS = 468;
export const facePoints = () => Float32Array.from(numbers(points), (v) => v / 100);
export const faceCorners = () => Uint16Array.from(numbers(corners));
""")
