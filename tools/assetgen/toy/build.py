"""Rebuild the offline WebP library with Python, NumPy, Pillow and a C++17 compiler."""
import json
import prizes, friends, produce, props, rides, scenery, indoors, outdoors, mart, garden, attractions, sky, festival
from studio import ROOT, OUT, compile_renderer

def manifest():
    # Traveler sheets have a frame layout. Large sets load on scene entry.
    keys = sorted(p.stem for p in OUT.glob('*.webp')
                  if not p.stem.startswith(('traveler-', 'scene-', 'march-')))
    dest = ROOT / 'src/game/toyImages.json'
    dest.write_text(json.dumps(keys, indent=2) + '\n')

if __name__ == '__main__':
    compile_renderer()
    for group in (friends, prizes, produce, rides, props, scenery, outdoors, indoors, mart, garden, attractions, sky, festival):
        print('Rendering', group.__name__, flush=True)
        group.render()
    manifest()
