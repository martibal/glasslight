"""Writes manifest.json for creative/p3-r2: SHA-256 and byte size of every file except the manifest."""
import hashlib, json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
files = []
for d, _, fs in os.walk(ROOT):
    for f in sorted(fs):
        p = os.path.join(d, f); rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
        if rel == 'manifest.json': continue
        b = open(p, 'rb').read(); files.append({'file': rel, 'bytes': len(b), 'sha256': hashlib.sha256(b).hexdigest()})
files.sort(key=lambda x: x['file'])
m = {'package': 'glasslight-p3-creative', 'version': '2.0.0-r2-opus', 'baseCommit': '67226596ded8c01b94d9c58ab170e690d09d98a1',
     'supersedes': 'creative/p3 1.0.0-gpt (slot by slot, see docs/SLOT-MAPPING.md)', 'externalVisualOrAudioAssets': 0,
     'generatedBy': 'tools/gen_diorama.py, gen_textures.py, make_lite.py, gen_icons.py, gen_audio.py', 'fileCount': len(files),
     'totalBytes': sum(f['bytes'] for f in files), 'files': files}
json.dump(m, open(os.path.join(ROOT, 'manifest.json'), 'w'), indent=1)
print(len(files), 'files,', m['totalBytes'], 'bytes')
