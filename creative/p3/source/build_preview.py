from pathlib import Path
import base64,json,mimetypes
R=Path(__file__).resolve().parents[1];s=(R/'source/prototype.template.html').read_text();assets={}
for p in (R/'assets').rglob('*'):
 if p.suffix not in ['.svg','.ogg','.m4a'] or p.stem=='demo_the_quay':continue
 mime={'.svg':'image/svg+xml','.ogg':'audio/ogg','.m4a':'audio/mp4'}[p.suffix];assets[p.relative_to(R).as_posix()]='data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
board=json.loads((R/'source/boards.json').read_text());s=s.replace('__BOARDS__',json.dumps(board,separators=(',',':'))).replace('__ASSETS__',json.dumps(assets,separators=(',',':')));(R/'preview/Glasslight_P3.html').write_text(s)
